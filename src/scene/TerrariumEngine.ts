import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  CameraPreset,
  SpecimenFocus,
  TerrariumCallbacks,
  TerrariumSettings,
} from '../types/terrarium';
import { AstrolabeAssembly, createCentralAstrolabe } from './astrolabe';
import { ProceduralSoundscape } from './audio';
import { createProceduralFlora, FloraAssembly } from './flora';
import { createTerrariumMaterials, TerrariumMaterials } from './materials';
import { createTerrariumVessel, TerrariumVessel } from './terrain';
import { createProceduralTextures, ProceduralTextures } from './textures';
import { createWeatherSystem, WeatherSystem } from './weather';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: THREE.Vector3; target: THREE.Vector3 }
> = {
  overview: {
    pos: new THREE.Vector3(0.4, 3.35, 8.75),
    target: new THREE.Vector3(0, 1.55, 0),
  },
  astrolabe: {
    pos: new THREE.Vector3(1.55, 2.45, 3.15),
    target: new THREE.Vector3(0, 2.08, 0),
  },
  flora: {
    pos: new THREE.Vector3(-3.35, 1.85, 3.35),
    target: new THREE.Vector3(-0.75, 1.0, -0.25),
  },
  canopy: {
    pos: new THREE.Vector3(3.9, 4.55, 4.3),
    target: new THREE.Vector3(0.15, 1.2, 0.15),
  },
};

function detectSoftwareGl(): boolean {
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl2');
  if (!gl) return true;
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
  const gpu = String(gl.getParameter(param));
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
}

// Pre-allocated scratch colors to guarantee zero GC inside animation loop
const _skyNight = new THREE.Color(0x09101a);
const _skyDawn = new THREE.Color(0x523b47);
const _skyDay = new THREE.Color(0x6d8e9e);
const _skyDusk = new THREE.Color(0x47303d);
const _skyStorm = new THREE.Color(0x1f2830);
const _skyCurrent = new THREE.Color();

const _sunDayColor = new THREE.Color(0xfff1d6);
const _sunHorizonColor = new THREE.Color(0xff9b54);
const _moonColor = new THREE.Color(0x8bb4e8);
const _keyCurrent = new THREE.Color();

const _hemiSkyDay = new THREE.Color(0xaed4ea);
const _hemiSkyNight = new THREE.Color(0x284166);
const _hemiSkyCurrent = new THREE.Color();

const _hemiGroundDay = new THREE.Color(0x304528);
const _hemiGroundNight = new THREE.Color(0x0c1412);
const _hemiGroundCurrent = new THREE.Color();

const _pointerNdc = new THREE.Vector2();

export class TerrariumEngine {
  private container: HTMLElement;
  private callbacks: TerrariumCallbacks;
  private isSoftwareGl: boolean;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private controls!: OrbitControls;
  private envRT: THREE.WebGLRenderTarget | null = null;

  private textures!: ProceduralTextures;
  private materials!: TerrariumMaterials;
  private vessel!: TerrariumVessel;
  private astrolabe!: AstrolabeAssembly;
  private flora!: FloraAssembly;
  private weatherSys!: WeatherSystem;
  private soundscape = new ProceduralSoundscape();

  private keyLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private studioSoftbox: THREE.RectAreaLight | null = null;
  private celestialOrb!: THREE.Mesh;
  private celestialOrbMat!: THREE.MeshBasicMaterial;
  private fog!: THREE.FogExp2;

  private raycaster = new THREE.Raycaster();
  private pointerDownPos = new THREE.Vector2();
  private lastHoverCheck = 0;

  private settings: TerrariumSettings;
  private clock = new THREE.Clock();
  private elapsed = 0;
  private frameId = 0;
  private disposed = false;

  private transitionActive = false;
  private targetCamPos = new THREE.Vector3();
  private targetOrbit = new THREE.Vector3();
  private lastReportedTime = -1;

  constructor(
    container: HTMLElement,
    initialSettings: TerrariumSettings,
    callbacks: TerrariumCallbacks,
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    if (!this.initRenderer()) {
      callbacks.onWebGLUnavailable?.();
      return;
    }

    this.initScene();
    this.bindEvents();
    this.applyCameraPreset(initialSettings.cameraPreset, true);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.clock.start();
    this.tick();
  }

  private initRenderer(): boolean {
    try {
      this.renderer = new THREE.WebGLRenderer({
        antialias: !this.isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return false;
    }

    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(
      this.container.clientWidth || window.innerWidth,
      this.container.clientHeight || window.innerHeight,
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);
    return true;
  }

  private initScene(): void {
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0x18252d, 0.024);
    this.scene.fog = this.fog;
    this.scene.background = new THREE.Color(0x18252d);

    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 120);

    // Zero-dependency procedural studio environment reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Controls
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.minDistance = 2.6;
    this.controls.maxDistance = 15.5;
    this.controls.minPolarAngle = 0.18;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.enablePan = true;

    this.controls.addEventListener('start', () => {
      if (this.transitionActive) {
        this.transitionActive = false;
        this.callbacks.onCameraPresetCleared?.();
      }
    });

    // Lighting Rig: Warm Directional Key + Cool Hemisphere Fill + Rim Backlight
    this.keyLight = new THREE.DirectionalLight(0xfff1d6, 2.6);
    this.keyLight.position.set(7, 10, 6);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.near = 1;
    this.keyLight.shadow.camera.far = 30;
    const d = 5.4;
    this.keyLight.shadow.camera.left = -d;
    this.keyLight.shadow.camera.right = d;
    this.keyLight.shadow.camera.top = d;
    this.keyLight.shadow.camera.bottom = -d;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.02;
    this.scene.add(this.keyLight);

    this.hemiLight = new THREE.HemisphereLight(0xaed4ea, 0x304528, 0.95);
    this.scene.add(this.hemiLight);

    this.rimLight = new THREE.DirectionalLight(0x8bbad9, 0.85);
    this.rimLight.position.set(-7, 6, -8);
    this.scene.add(this.rimLight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      this.studioSoftbox = new THREE.RectAreaLight(0xfff8ed, 2.2, 5.5, 3.2);
      this.studioSoftbox.position.set(-4.8, 4.6, 5.2);
      this.studioSoftbox.lookAt(0, 1.8, 0);
      this.scene.add(this.studioSoftbox);
    }

    // Distant Solar/Lunar Orb
    const orbGeo = new THREE.SphereGeometry(0.95, 24, 24);
    this.celestialOrbMat = new THREE.MeshBasicMaterial({
      color: 0xffe4a8,
      fog: false,
    });
    this.celestialOrb = new THREE.Mesh(orbGeo, this.celestialOrbMat);
    this.scene.add(this.celestialOrb);

    // Procedural Assets & Assemblies
    this.textures = createProceduralTextures(this.renderer);
    this.materials = createTerrariumMaterials(this.textures, this.isSoftwareGl);

    this.vessel = createTerrariumVessel(this.materials, this.textures);
    this.scene.add(this.vessel.group);

    this.astrolabe = createCentralAstrolabe(this.materials);
    this.scene.add(this.astrolabe.group);

    this.flora = createProceduralFlora(this.materials);
    this.scene.add(this.flora.group);

    this.weatherSys = createWeatherSystem(this.textures);
    this.scene.add(this.weatherSys.group);

    this.raycaster.layers.set(1);
    this.vessel.glassDomeGroup.visible = this.settings.glassVisible;
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResize);
    const canvas = this.renderer.domElement;
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('webglcontextlost', this.onContextLost);
    canvas.addEventListener('webglcontextrestored', this.onContextRestored);
  }

  private onContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private onContextRestored = (): void => {
    this.clock.start();
    this.tick();
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private onPointerDown = (e: PointerEvent): void => {
    this.pointerDownPos.set(e.clientX, e.clientY);
  };

  private onPointerMove = (e: PointerEvent): void => {
    const now = performance.now();
    if (now - this.lastHoverCheck < 65) return;
    this.lastHoverCheck = now;

    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const targets = [this.astrolabe.colliderMesh, ...this.flora.colliders];
    const hits = this.raycaster.intersectObjects(targets, false);
    this.renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  };

  private onPointerUp = (e: PointerEvent): void => {
    const dist = Math.hypot(
      e.clientX - this.pointerDownPos.x,
      e.clientY - this.pointerDownPos.y,
    );
    if (dist > 6) return; // Ignore orbit drag

    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(_pointerNdc, this.camera);
    const targets = [this.astrolabe.colliderMesh, ...this.flora.colliders];
    const hits = this.raycaster.intersectObjects(targets, false);
    if (hits.length > 0) {
      const data = hits[0].object.userData as {
        specimenId: CameraPreset;
        name: string;
        subtitle: string;
      };
      const focus: SpecimenFocus = {
        id: data.specimenId,
        name: data.name,
        subtitle: data.subtitle,
      };
      this.callbacks.onFocusChange?.(focus);
      if (data.specimenId === 'astrolabe' || data.specimenId === 'flora') {
        this.applyCameraPreset(data.specimenId, false);
      }
    } else {
      this.callbacks.onFocusChange?.(null);
    }
  };

  public updateSettings(next: Partial<TerrariumSettings>): void {
    const prevPreset = this.settings.cameraPreset;
    const prevSound = this.settings.soundEnabled;
    this.settings = { ...this.settings, ...next };

    if (next.glassVisible !== undefined) {
      this.vessel.glassDomeGroup.visible = next.glassVisible;
    }

    if (next.cameraPreset && next.cameraPreset !== prevPreset) {
      this.applyCameraPreset(next.cameraPreset, false);
    }

    if (next.soundEnabled !== undefined && next.soundEnabled !== prevSound) {
      this.soundscape.setEnabled(next.soundEnabled);
    }

    this.soundscape.update(this.settings.weather, this.settings.windIntensity);
  }

  public applyCameraPreset(preset: CameraPreset, immediate: boolean): void {
    const cfg = CAMERA_PRESETS[preset];
    if (!cfg) return;
    if (immediate) {
      this.camera.position.copy(cfg.pos);
      this.controls.target.copy(cfg.target);
      this.controls.update();
      this.transitionActive = false;
    } else {
      this.targetCamPos.copy(cfg.pos);
      this.targetOrbit.copy(cfg.target);
      this.transitionActive = true;
    }
  }

  private updateDayNightRig(timeOfDay: number, lightningFlash: number): number {
    // 6:00 sunrise (0), 12:00 noon (PI/2), 18:00 sunset (PI), 24:00 midnight (3PI/2)
    const sunAngle = ((timeOfDay - 6) / 24) * Math.PI * 2;
    const sunY = Math.sin(sunAngle);
    const sunX = Math.cos(sunAngle);

    const dayFactor = THREE.MathUtils.smoothstep(sunY, -0.18, 0.32);
    const nightFactor = 1 - dayFactor;
    const twilightFactor = Math.exp(-Math.pow(sunY * 4.2, 2));

    const isWeatherOvercast =
      this.settings.weather === 'rain' || this.settings.weather === 'storm';
    const stormDarkness =
      this.settings.weather === 'storm'
        ? 0.55
        : this.settings.weather === 'rain'
          ? 0.35
          : this.settings.weather === 'mist'
            ? 0.16
            : 0.0;

    // Sky & Fog Color Blend
    if (sunY >= 0) {
      _skyCurrent.copy(_skyDawn).lerp(_skyDay, THREE.MathUtils.clamp(sunY * 2.2, 0, 1));
    } else {
      _skyCurrent.copy(_skyDusk).lerp(_skyNight, THREE.MathUtils.clamp(-sunY * 2.6, 0, 1));
    }
    if (twilightFactor > 0.2 && sunX < 0) {
      _skyCurrent.lerp(_skyDusk, twilightFactor * 0.45);
    }
    _skyCurrent.lerp(_skyStorm, stormDarkness);

    if (lightningFlash > 0.01) {
      _skyCurrent.lerp(new THREE.Color(0x9fb8d4), Math.min(0.45, lightningFlash * 0.4));
    }

    (this.scene.background as THREE.Color).copy(_skyCurrent);
    this.fog.color.copy(_skyCurrent);
    this.fog.density =
      this.settings.weather === 'mist'
        ? 0.042
        : this.settings.weather === 'storm'
          ? 0.036
          : 0.022;

    // Position Sun/Moon Key Light & Distant Celestial Orb
    const isDayLight = sunY > -0.08;
    const activeX = isDayLight ? sunX : -sunX;
    const activeY = Math.max(0.22, Math.abs(sunY)) * 11.5;
    const activeZ = isDayLight ? 5.2 : -4.8;
    this.keyLight.position.set(activeX * 10.5, activeY, activeZ);

    this.celestialOrb.position.set(sunX * 26, sunY * 22, -14);
    this.celestialOrb.visible = sunY > -0.25 || nightFactor > 0.3;
    if (sunY > -0.05) {
      this.celestialOrbMat.color.copy(_sunHorizonColor).lerp(_sunDayColor, dayFactor);
    } else {
      this.celestialOrb.position.set(-sunX * 26, Math.abs(sunY) * 20, -14);
      this.celestialOrbMat.color.copy(_moonColor);
    }
    if (isWeatherOvercast) {
      this.celestialOrb.visible = false;
    }

    // Key Light Color & Intensity
    _keyCurrent.copy(_sunHorizonColor).lerp(_sunDayColor, THREE.MathUtils.clamp(sunY * 2.2, 0, 1));
    _keyCurrent.lerp(_moonColor, nightFactor);
    this.keyLight.color.copy(_keyCurrent);

    const baseKeyIntensity = THREE.MathUtils.lerp(0.85, 2.85, dayFactor) * (1 - stormDarkness * 0.6);
    this.keyLight.intensity = baseKeyIntensity + lightningFlash * 3.8;

    // Hemisphere Sky/Ground Fill
    _hemiSkyCurrent.copy(_hemiSkyNight).lerp(_hemiSkyDay, dayFactor);
    _hemiGroundCurrent.copy(_hemiGroundNight).lerp(_hemiGroundDay, dayFactor);
    this.hemiLight.color.copy(_hemiSkyCurrent);
    this.hemiLight.groundColor.copy(_hemiGroundCurrent);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.42, 1.05, dayFactor) + lightningFlash * 1.1;

    // Rim Light & Softbox balance
    this.rimLight.intensity = THREE.MathUtils.lerp(0.65, 0.9, dayFactor);
    if (this.studioSoftbox) {
      this.studioSoftbox.intensity = THREE.MathUtils.lerp(0.85, 2.2, dayFactor);
    }

    // Interior Astrolabe Core Glow strengthens warmly at Dusk/Night
    this.astrolabe.coreLight.intensity = THREE.MathUtils.lerp(0.55, 2.85, nightFactor);
    this.materials.astrolabeCore.emissiveIntensity = THREE.MathUtils.lerp(0.45, 1.6, nightFactor);
    this.materials.starJewel.emissiveIntensity = THREE.MathUtils.lerp(0.35, 1.5, nightFactor);
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.52, 1.05, dayFactor);

    // Glass condensation & water rain ripples
    const rainBoost =
      this.settings.weather === 'storm'
        ? 1.0
        : this.settings.weather === 'rain'
          ? 0.72
          : this.settings.weather === 'mist'
            ? 0.35
            : 0.0;
    this.materials.waterUniforms.uRainBoost.value = rainBoost;
    this.materials.glassDome.bumpScale = 0.001 + rainBoost * 0.011;
    this.materials.glassDome.roughness = 0.05 + (this.settings.weather === 'mist' ? 0.12 : rainBoost * 0.06);

    return nightFactor;
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.disposed) return;

    const dt = Math.min(this.clock.getDelta(), 0.1);
    this.elapsed += dt;

    // Optional Auto-Cycle of 24-hour clock
    if (this.settings.autoCycle) {
      this.settings.timeOfDay = (this.settings.timeOfDay + dt * 0.45) % 24;
      if (Math.abs(this.settings.timeOfDay - this.lastReportedTime) > 0.05) {
        this.lastReportedTime = this.settings.timeOfDay;
        this.callbacks.onTimeUpdate?.(this.settings.timeOfDay);
      }
    }

    // Smooth camera preset damping
    if (this.transitionActive) {
      const k = 4.8;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, this.targetCamPos.x, k, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, this.targetCamPos.y, k, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, this.targetCamPos.z, k, dt);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, this.targetOrbit.x, k, dt);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, this.targetOrbit.y, k, dt);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, this.targetOrbit.z, k, dt);

      if (
        this.camera.position.distanceTo(this.targetCamPos) < 0.03 &&
        this.controls.target.distanceTo(this.targetOrbit) < 0.03
      ) {
        this.transitionActive = false;
      }
    }

    this.controls.update();

    // Update water ripples, weather, day/night rig, astrolabe, and flora
    this.materials.waterUniforms.uTime.value = this.elapsed;

    const prelimNight = 1 - THREE.MathUtils.smoothstep(
      Math.sin(((this.settings.timeOfDay - 6) / 24) * Math.PI * 2),
      -0.18,
      0.32,
    );

    const { lightningFlash } = this.weatherSys.update(
      dt,
      this.elapsed,
      this.settings.weather,
      this.settings.windIntensity,
      prelimNight,
    );

    const nightFactor = this.updateDayNightRig(this.settings.timeOfDay, lightningFlash);

    this.astrolabe.update(
      this.settings.timeOfDay,
      this.elapsed,
      dt,
      this.settings.astrolabeSpeed,
    );

    const effectiveWind =
      this.settings.windIntensity +
      (this.settings.weather === 'storm' ? 0.65 : this.settings.weather === 'rain' ? 0.25 : 0);
    this.flora.update(this.elapsed, effectiveWind, nightFactor);

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.onResize);
    if (this.renderer?.domElement) {
      const canvas = this.renderer.domElement;
      canvas.removeEventListener('pointerdown', this.onPointerDown);
      canvas.removeEventListener('pointerup', this.onPointerUp);
      canvas.removeEventListener('pointermove', this.onPointerMove);
      canvas.removeEventListener('webglcontextlost', this.onContextLost);
      canvas.removeEventListener('webglcontextrestored', this.onContextRestored);
    }

    this.soundscape.dispose();
    this.controls?.dispose();
    this.weatherSys?.dispose();
    this.vessel?.disposables.forEach((g) => g.dispose());
    this.astrolabe?.disposables.forEach((g) => g.dispose());
    this.flora?.disposables.forEach((g) => g.dispose());
    this.materials?.dispose();
    this.textures?.dispose();
    this.envRT?.dispose();
    this.renderer?.dispose();

    if (this.renderer?.domElement && this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
