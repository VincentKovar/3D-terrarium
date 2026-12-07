import * as THREE from 'three';
import { ProceduralTextures } from './textures';

export interface TerrariumMaterials {
  brassBright: THREE.MeshPhysicalMaterial;
  brassBrushed: THREE.MeshPhysicalMaterial;
  bronzeAged: THREE.MeshStandardMaterial;
  bluedSteel: THREE.MeshPhysicalMaterial;
  copperRivet: THREE.MeshStandardMaterial;
  astrolabeDialMat: THREE.MeshStandardMaterial;
  compassDialMat: THREE.MeshStandardMaterial;
  astrolabeCore: THREE.MeshPhysicalMaterial;
  lunarSilver: THREE.MeshStandardMaterial;
  starJewel: THREE.MeshStandardMaterial;
  walnutWood: THREE.MeshStandardMaterial;
  slateStone: THREE.MeshStandardMaterial;
  mossTerrain: THREE.MeshStandardMaterial;
  soilStrata: THREE.MeshStandardMaterial;
  waterPool: THREE.MeshPhysicalMaterial;
  waterUniforms: { uTime: { value: number }; uRainBoost: { value: number } };
  glassDome: THREE.MeshPhysicalMaterial;
  glassDomeUniforms: { uCondensation: { value: number } };
  barkMat: THREE.MeshStandardMaterial;
  foliageLeaf: THREE.MeshStandardMaterial;
  fernFrond: THREE.MeshStandardMaterial;
  succulentMat: THREE.MeshStandardMaterial;
  mushroomStem: THREE.MeshStandardMaterial;
  mushroomCap: THREE.MeshStandardMaterial;
  riverStone: THREE.MeshStandardMaterial;
  quartzCrystal: THREE.MeshPhysicalMaterial;
  studioTable: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createTerrariumMaterials(
  textures: ProceduralTextures,
  isSoftwareGl: boolean,
): TerrariumMaterials {
  const brassBright = new THREE.MeshPhysicalMaterial({
    color: 0xd9b366,
    metalness: 0.94,
    roughness: 0.16,
    clearcoat: 0.35,
    clearcoatRoughness: 0.18,
    anisotropy: 0.75,
    anisotropyRotation: 0.4,
    roughnessMap: textures.brushedMetal,
  });

  const brassBrushed = new THREE.MeshPhysicalMaterial({
    color: 0xc29848,
    metalness: 0.88,
    roughness: 0.3,
    anisotropy: 0.85,
    roughnessMap: textures.brushedMetal,
    bumpMap: textures.brushedMetal,
    bumpScale: 0.004,
  });

  const bronzeAged = new THREE.MeshStandardMaterial({
    color: 0x5c462e,
    metalness: 0.74,
    roughness: 0.52,
    bumpMap: textures.brushedMetal,
    bumpScale: 0.006,
  });

  const bluedSteel = new THREE.MeshPhysicalMaterial({
    color: 0x263b54,
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.5,
    clearcoatRoughness: 0.15,
  });

  const copperRivet = new THREE.MeshStandardMaterial({
    color: 0xb86d46,
    metalness: 0.88,
    roughness: 0.28,
  });

  const astrolabeDialMat = new THREE.MeshStandardMaterial({
    map: textures.astrolabeDial,
    metalness: 0.78,
    roughness: 0.32,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const compassDialMat = new THREE.MeshStandardMaterial({
    map: textures.compassRose,
    metalness: 0.42,
    roughness: 0.48,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const astrolabeCore = new THREE.MeshPhysicalMaterial({
    color: 0xffd27a,
    emissive: new THREE.Color(0xff9d2e),
    emissiveIntensity: 0.7,
    metalness: 0.15,
    roughness: 0.12,
    clearcoat: 1.0,
    ior: 1.8,
  });

  const lunarSilver = new THREE.MeshStandardMaterial({
    color: 0xd9e4ec,
    metalness: 0.85,
    roughness: 0.22,
    emissive: new THREE.Color(0x4a6b8a),
    emissiveIntensity: 0.18,
  });

  const starJewel = new THREE.MeshStandardMaterial({
    color: 0xffe49e,
    emissive: new THREE.Color(0xffb84d),
    emissiveIntensity: 0.9,
    metalness: 0.2,
    roughness: 0.15,
  });

  const walnutWood = new THREE.MeshStandardMaterial({
    map: textures.walnutWood,
    roughness: 0.46,
    metalness: 0.04,
  });

  const slateStone = new THREE.MeshStandardMaterial({
    color: 0x282d33,
    roughness: 0.78,
    metalness: 0.08,
    bumpMap: textures.mossBump,
    bumpScale: 0.015,
  });

  const mossTerrain = new THREE.MeshStandardMaterial({
    map: textures.mossAlbedo,
    bumpMap: textures.mossBump,
    bumpScale: 0.055,
    roughness: 0.92,
    metalness: 0.0,
    vertexColors: true,
  });

  const soilStrata = new THREE.MeshStandardMaterial({
    map: textures.soilStrata,
    bumpMap: textures.mossBump,
    bumpScale: 0.03,
    roughness: 0.95,
    metalness: 0.0,
  });

  const waterUniforms = {
    uTime: { value: 0 },
    uRainBoost: { value: 0 },
  };

  const waterPool = new THREE.MeshPhysicalMaterial({
    color: 0x1e4a47,
    metalness: 0.1,
    roughness: 0.08,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    transparent: true,
    opacity: 0.86,
  });

  waterPool.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = waterUniforms.uTime;
    shader.uniforms.uRainBoost = waterUniforms.uRainBoost;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
      uniform float uTime;
      uniform float uRainBoost;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      float d1 = length(position.xz);
      float d2 = length(position.xz - vec2(0.32, -0.18));
      float amp = 0.006 + uRainBoost * 0.014;
      transformed.y += sin(d1 * 18.0 - uTime * 3.2) * amp;
      transformed.y += cos(d2 * 26.0 - uTime * 4.6) * amp * 0.65;`,
    );
  };

  const glassDomeUniforms = {
    uCondensation: { value: 0.08 },
  };

  const glassDome = new THREE.MeshPhysicalMaterial({
    color: 0xdff2ee,
    metalness: 0.0,
    roughness: 0.06,
    transmission: isSoftwareGl ? 0 : 0.88,
    transparent: true,
    opacity: isSoftwareGl ? 0.2 : 0.96,
    ior: 1.5,
    thickness: 0.35,
    attenuationColor: new THREE.Color(0xcde8e3),
    attenuationDistance: 8.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    bumpMap: textures.glassDroplets,
    bumpScale: 0.002,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const barkMat = new THREE.MeshStandardMaterial({
    color: 0x4b382a,
    roughness: 0.88,
    metalness: 0.02,
    bumpMap: textures.mossBump,
    bumpScale: 0.04,
  });

  const foliageLeaf = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.62,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const fernFrond = new THREE.MeshStandardMaterial({
    color: 0x3b7a38,
    roughness: 0.58,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const succulentMat = new THREE.MeshStandardMaterial({
    color: 0x5c8b6e,
    roughness: 0.42,
    metalness: 0.04,
  });

  const mushroomStem = new THREE.MeshStandardMaterial({
    color: 0xe6dfd1,
    roughness: 0.72,
    metalness: 0.0,
  });

  const mushroomCap = new THREE.MeshStandardMaterial({
    color: 0x5da99d,
    emissive: new THREE.Color(0x2cd4be),
    emissiveIntensity: 0.15,
    roughness: 0.35,
    metalness: 0.05,
  });

  const riverStone = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.76,
    metalness: 0.05,
    bumpMap: textures.mossBump,
    bumpScale: 0.018,
  });

  const quartzCrystal = new THREE.MeshPhysicalMaterial({
    color: 0xd6eef5,
    emissive: new THREE.Color(0x24556b),
    emissiveIntensity: 0.12,
    roughness: 0.12,
    metalness: 0.05,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.88,
  });

  const studioTable = new THREE.MeshStandardMaterial({
    color: 0x161b1f,
    roughness: 0.85,
    metalness: 0.08,
  });

  const allMaterials: THREE.Material[] = [
    brassBright,
    brassBrushed,
    bronzeAged,
    bluedSteel,
    copperRivet,
    astrolabeDialMat,
    compassDialMat,
    astrolabeCore,
    lunarSilver,
    starJewel,
    walnutWood,
    slateStone,
    mossTerrain,
    soilStrata,
    waterPool,
    glassDome,
    barkMat,
    foliageLeaf,
    fernFrond,
    succulentMat,
    mushroomStem,
    mushroomCap,
    riverStone,
    quartzCrystal,
    studioTable,
  ];

  return {
    brassBright,
    brassBrushed,
    bronzeAged,
    bluedSteel,
    copperRivet,
    astrolabeDialMat,
    compassDialMat,
    astrolabeCore,
    lunarSilver,
    starJewel,
    walnutWood,
    slateStone,
    mossTerrain,
    soilStrata,
    waterPool,
    waterUniforms,
    glassDome,
    glassDomeUniforms,
    barkMat,
    foliageLeaf,
    fernFrond,
    succulentMat,
    mushroomStem,
    mushroomCap,
    riverStone,
    quartzCrystal,
    studioTable,
    dispose: () => {
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
