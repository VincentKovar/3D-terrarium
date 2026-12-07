import * as THREE from 'three';
import { WeatherType } from '../types/terrarium';
import { ProceduralTextures } from './textures';

export interface WeatherSystem {
  group: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    weather: WeatherType,
    windIntensity: number,
    nightFactor: number,
  ) => { lightningFlash: number };
  dispose: () => void;
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function createWeatherSystem(textures: ProceduralTextures): WeatherSystem {
  const group = new THREE.Group();
  group.name = 'WeatherSystem';
  const rand = seededRandom(5201);

  // =========================================================================
  // 1. FALLING RAIN STREAKS (LineSegments around & over conservatory)
  // =========================================================================
  const rainCount = 720;
  const rainPositions = new Float32Array(rainCount * 6);
  const rainVel = new Float32Array(rainCount);
  const rainRadius = new Float32Array(rainCount);
  const rainAngle = new Float32Array(rainCount);

  for (let i = 0; i < rainCount; i++) {
    const r = 3.55 + rand() * 6.5;
    const a = rand() * Math.PI * 2;
    const y = -1.2 + rand() * 10.5;
    rainRadius[i] = r;
    rainAngle[i] = a;
    rainVel[i] = 11.5 + rand() * 5.0;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    rainPositions[i * 6] = x;
    rainPositions[i * 6 + 1] = y;
    rainPositions[i * 6 + 2] = z;
    rainPositions[i * 6 + 3] = x;
    rainPositions[i * 6 + 4] = y + 0.42;
    rainPositions[i * 6 + 5] = z;
  }

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: 0xc2dce8,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.frustumCulled = false;
  group.add(rainLines);

  // =========================================================================
  // 2. INTERIOR CONDENSATION / MIST WISPS (Soft Sprite Points)
  // =========================================================================
  const mistCount = 46;
  const mistPositions = new Float32Array(mistCount * 3);
  const mistSeeds: Array<{ r: number; a: number; y: number; speed: number }> = [];
  for (let i = 0; i < mistCount; i++) {
    const r = 0.55 + rand() * 2.2;
    const a = rand() * Math.PI * 2;
    const y = 0.35 + rand() * 1.1;
    mistSeeds.push({ r, a, y, speed: (rand() - 0.5) * 0.22 });
    mistPositions[i * 3] = Math.cos(a) * r;
    mistPositions[i * 3 + 1] = y;
    mistPositions[i * 3 + 2] = Math.sin(a) * r;
  }
  const mistGeo = new THREE.BufferGeometry();
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPositions, 3));
  const mistMat = new THREE.PointsMaterial({
    map: textures.mistSprite,
    size: 1.55,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    color: 0xdcecef,
  });
  const mistPoints = new THREE.Points(mistGeo, mistMat);
  mistPoints.renderOrder = 8;
  group.add(mistPoints);

  // =========================================================================
  // 3. FLOATING POLLEN MOTES (DAY) & FIREFLIES (NIGHT) INSIDE DOME
  // =========================================================================
  const moteCount = 65;
  const motePositions = new Float32Array(moteCount * 3);
  const moteSeeds: Array<{ r: number; a: number; y: number; phase: number }> = [];
  for (let i = 0; i < moteCount; i++) {
    const r = 0.5 + rand() * 2.3;
    const a = rand() * Math.PI * 2;
    const y = 0.45 + rand() * 2.8;
    moteSeeds.push({ r, a, y, phase: rand() * Math.PI * 2 });
    motePositions[i * 3] = Math.cos(a) * r;
    motePositions[i * 3 + 1] = y;
    motePositions[i * 3 + 2] = Math.sin(a) * r;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  const moteMat = new THREE.PointsMaterial({
    map: textures.softParticle,
    size: 0.14,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    color: 0xffdf88,
  });
  const motePoints = new THREE.Points(moteGeo, moteMat);
  motePoints.renderOrder = 9;
  group.add(motePoints);

  // =========================================================================
  // 4. EXTERIOR CELESTIAL STARFIELD DOME (Visible Dusk -> Night)
  // =========================================================================
  const starCount = 340;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(0.1 + rand() * 0.9); // Upper hemisphere
    const rad = 28 + rand() * 8;
    starPos[i * 3] = rad * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = rad * Math.cos(phi);
    starPos[i * 3 + 2] = rad * Math.sin(phi) * Math.sin(theta);
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    map: textures.softParticle,
    size: 0.24,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    color: 0xe6f0ff,
  });
  const starPoints = new THREE.Points(starGeo, starMat);
  group.add(starPoints);

  let rainOpacity = 0;
  let mistOpacity = 0;
  let nextLightningIn = 3.5;
  let lightningFlash = 0;

  const update = (
    dt: number,
    elapsed: number,
    weather: WeatherType,
    windIntensity: number,
    nightFactor: number,
  ) => {
    const targetRain = weather === 'rain' ? 0.52 : weather === 'storm' ? 0.78 : 0.0;
    const targetMist =
      weather === 'mist'
        ? 0.58
        : weather === 'rain'
          ? 0.22
          : weather === 'storm'
            ? 0.34
            : 0.05;

    rainOpacity = THREE.MathUtils.damp(rainOpacity, targetRain, 3.0, dt);
    mistOpacity = THREE.MathUtils.damp(mistOpacity, targetMist, 2.2, dt);

    rainMat.opacity = rainOpacity;
    rainLines.visible = rainOpacity > 0.01;

    if (rainLines.visible) {
      const posAttr = rainGeo.attributes.position as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const slantX = (0.12 + windIntensity * 0.38) * (weather === 'storm' ? 1.5 : 1.0);
      const speedMul = weather === 'storm' ? 1.35 : 1.0;

      for (let i = 0; i < rainCount; i++) {
        const idx = i * 6;
        arr[idx + 1] -= rainVel[i] * speedMul * dt;
        arr[idx] += slantX * rainVel[i] * 0.14 * dt;

        if (arr[idx + 1] < -1.3) {
          const r = rainRadius[i];
          const a = rainAngle[i];
          arr[idx] = Math.cos(a) * r;
          arr[idx + 1] = 8.8 + rand() * 1.5;
          arr[idx + 2] = Math.sin(a) * r;
        }
        arr[idx + 3] = arr[idx] - slantX * 0.24;
        arr[idx + 4] = arr[idx + 1] + (weather === 'storm' ? 0.58 : 0.4);
        arr[idx + 5] = arr[idx + 2];
      }
      posAttr.needsUpdate = true;
    }

    // Update interior mist sprites
    mistMat.opacity = mistOpacity;
    mistPoints.visible = mistOpacity > 0.01;
    if (mistPoints.visible) {
      const mAttr = mistGeo.attributes.position as THREE.BufferAttribute;
      const mArr = mAttr.array as Float32Array;
      for (let i = 0; i < mistCount; i++) {
        const s = mistSeeds[i];
        const a = s.a + elapsed * (s.speed + windIntensity * 0.08);
        mArr[i * 3] = Math.cos(a) * s.r;
        mArr[i * 3 + 1] = s.y + Math.sin(elapsed * 0.4 + i) * 0.12;
        mArr[i * 3 + 2] = Math.sin(a) * s.r;
      }
      mAttr.needsUpdate = true;
    }

    // Update fireflies / pollen motes
    const moteAttr = moteGeo.attributes.position as THREE.BufferAttribute;
    const moteArr = moteAttr.array as Float32Array;
    for (let i = 0; i < moteCount; i++) {
      const s = moteSeeds[i];
      const angle = s.a + elapsed * (0.14 + windIntensity * 0.2) * (i % 2 === 0 ? 1 : -1);
      moteArr[i * 3] = Math.cos(angle) * s.r;
      moteArr[i * 3 + 1] = s.y + Math.sin(elapsed * 0.9 + s.phase) * 0.18;
      moteArr[i * 3 + 2] = Math.sin(angle) * s.r;
    }
    moteAttr.needsUpdate = true;
    moteMat.size = THREE.MathUtils.lerp(0.09, 0.17, nightFactor);
    moteMat.opacity =
      weather === 'storm'
        ? 0.2
        : THREE.MathUtils.lerp(0.32, 0.85, nightFactor) * (0.8 + 0.2 * Math.sin(elapsed * 3.1));

    // Starfield visibility at night
    starMat.opacity = THREE.MathUtils.clamp((nightFactor - 0.35) * 1.4, 0, 0.85) *
      (weather === 'clear' ? 1.0 : weather === 'mist' ? 0.5 : 0.15);
    starPoints.visible = starMat.opacity > 0.02;
    starPoints.rotation.y = elapsed * 0.008;

    // Storm lightning pulse
    lightningFlash = Math.max(0, lightningFlash - dt * 4.5);
    if (weather === 'storm') {
      nextLightningIn -= dt;
      if (nextLightningIn <= 0) {
        lightningFlash = 0.85 + rand() * 0.35;
        nextLightningIn = 3.2 + rand() * 5.5;
      }
    }

    return { lightningFlash };
  };

  return {
    group,
    update,
    dispose: () => {
      rainGeo.dispose();
      rainMat.dispose();
      mistGeo.dispose();
      mistMat.dispose();
      moteGeo.dispose();
      moteMat.dispose();
      starGeo.dispose();
      starMat.dispose();
    },
  };
}
