import * as THREE from 'three';
import { TerrariumMaterials } from './materials';
import { groundHeightAt, POND_CENTER, POND_RADIUS, TERRARIUM_RADIUS } from './terrain';

export interface FloraAssembly {
  group: THREE.Group;
  colliders: THREE.Mesh[];
  update: (elapsed: number, windStrength: number, nightFactor: number) => void;
  disposables: THREE.BufferGeometry[];
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function createLeafBladeGeometry(width = 0.08, length = 0.22): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width, length * 0.35, 0, length);
  shape.quadraticCurveTo(-width, length * 0.35, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 5);
  // Subtle organic arch
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = y / length;
    pos.setZ(i, Math.sin(t * Math.PI) * 0.025);
  }
  geo.computeVertexNormals();
  return geo;
}

function createGrassBladeGeometry(): THREE.BufferGeometry {
  const geo = new THREE.BufferGeometry();
  const verts = new Float32Array([
    -0.014, 0, 0,
     0.014, 0, 0,
    -0.01, 0.09, 0.008,
     0.01, 0.09, 0.008,
     0.0, 0.2, 0.032,
  ]);
  const indices = [0, 1, 2, 1, 3, 2, 2, 3, 4];
  geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

interface SwayTarget {
  obj: THREE.Object3D;
  baseRotX: number;
  baseRotZ: number;
  phase: number;
  freq: number;
  amp: number;
}

export function createProceduralFlora(materials: TerrariumMaterials): FloraAssembly {
  const group = new THREE.Group();
  group.name = 'ProceduralFlora';
  const rand = seededRandom(8842);
  const disposables: THREE.BufferGeometry[] = [];
  const colliders: THREE.Mesh[] = [];
  const swayTargets: SwayTarget[] = [];

  const leafGeo = createLeafBladeGeometry(0.085, 0.22);
  const pinnaGeo = createLeafBladeGeometry(0.038, 0.16);
  const grassGeo = createGrassBladeGeometry();
  disposables.push(leafGeo, pinnaGeo, grassGeo);

  // Collect leaf canopy positions for a single batched InstancedMesh across all bonsai trees
  const canopyMatrices: THREE.Matrix4[] = [];
  const canopyColors: THREE.Color[] = [];
  const dummy = new THREE.Object3D();
  const leafPalette = [
    new THREE.Color(0x2f6b32),
    new THREE.Color(0x3f823a),
    new THREE.Color(0x519645),
    new THREE.Color(0x27572b),
    new THREE.Color(0x64a34c),
  ];

  // =========================================================================
  // 1. TWO SCULPTURAL BONSAI / CONSERVATORY TREES (Composite Trunk + Branches + Canopy)
  // =========================================================================
  const buildBonsaiTree = (
    tx: number,
    tz: number,
    scale: number,
    leanX: number,
    leanZ: number,
  ) => {
    const treeGroup = new THREE.Group();
    const ty = groundHeightAt(tx, tz) - 0.03;
    treeGroup.position.set(tx, ty, tz);

    // Sinuous main trunk
    const trunkPts = [
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(leanX * 0.22, 0.45 * scale, leanZ * 0.2),
      new THREE.Vector3(-leanX * 0.18, 0.98 * scale, leanZ * 0.45),
      new THREE.Vector3(leanX * 0.35, 1.52 * scale, leanZ * 0.15),
      new THREE.Vector3(leanX * 0.52, 1.95 * scale, -leanZ * 0.12),
    ];
    const trunkCurve = new THREE.CatmullRomCurve3(trunkPts);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 22, 0.11 * scale, 10, false);
    // Taper trunk radius upward
    const tPos = trunkGeo.attributes.position;
    const tmp = new THREE.Vector3();
    for (let i = 0; i < tPos.count; i++) {
      tmp.fromBufferAttribute(tPos, i);
      const tNorm = THREE.MathUtils.clamp(tmp.y / (1.95 * scale), 0, 1);
      const center = trunkCurve.getPoint(tNorm);
      tmp.sub(center).multiplyScalar(1 - tNorm * 0.62).add(center);
      tPos.setXYZ(i, tmp.x, tmp.y, tmp.z);
    }
    trunkGeo.computeVertexNormals();
    const trunkMesh = new THREE.Mesh(trunkGeo, materials.barkMat);
    trunkMesh.castShadow = true;
    trunkMesh.receiveShadow = true;
    treeGroup.add(trunkMesh);
    disposables.push(trunkGeo);

    // 3 Root Flares anchored into moss
    for (let r = 0; r < 3; r++) {
      const ra = (r / 3) * Math.PI * 2 + 0.4;
      const rootCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.16 * scale, 0),
        new THREE.Vector3(Math.cos(ra) * 0.22 * scale, 0.05 * scale, Math.sin(ra) * 0.22 * scale),
        new THREE.Vector3(Math.cos(ra) * 0.38 * scale, -0.06, Math.sin(ra) * 0.38 * scale),
      ]);
      const rootGeo = new THREE.TubeGeometry(rootCurve, 8, 0.045 * scale, 7, false);
      const rootMesh = new THREE.Mesh(rootGeo, materials.barkMat);
      rootMesh.castShadow = true;
      treeGroup.add(rootMesh);
      disposables.push(rootGeo);
    }

    // 4 Spreading Primary Limbs + Leaf Pad Clusters
    const limbTargets = [
      new THREE.Vector3(0.55 * scale, 1.45 * scale, 0.38 * scale),
      new THREE.Vector3(-0.48 * scale, 1.62 * scale, 0.42 * scale),
      new THREE.Vector3(0.35 * scale, 1.88 * scale, -0.45 * scale),
      new THREE.Vector3(leanX * 0.68, 2.15 * scale, -leanZ * 0.05),
    ];

    limbTargets.forEach((endPt, idx) => {
      const startT = 0.55 + idx * 0.11;
      const startPt = trunkCurve.getPoint(Math.min(startT, 0.95));
      const midPt = startPt.clone().lerp(endPt, 0.5).add(new THREE.Vector3(0, 0.12 * scale, 0));
      const branchCurve = new THREE.CatmullRomCurve3([startPt, midPt, endPt]);
      const branchGeo = new THREE.TubeGeometry(branchCurve, 10, 0.036 * scale, 7, false);
      const branchMesh = new THREE.Mesh(branchGeo, materials.barkMat);
      branchMesh.castShadow = true;
      treeGroup.add(branchMesh);
      disposables.push(branchGeo);

      // Populate leaf pad around endPt in world coordinates
      const leafCount = 38;
      for (let l = 0; l < leafCount; l++) {
        const phi = rand() * Math.PI * 2;
        const rad = Math.pow(rand(), 0.6) * 0.42 * scale;
        const ly = (rand() - 0.35) * 0.18 * scale;
        dummy.position.set(
          tx + endPt.x + Math.cos(phi) * rad,
          ty + endPt.y + ly,
          tz + endPt.z + Math.sin(phi) * rad,
        );
        dummy.rotation.set(
          (rand() - 0.5) * 1.1 + Math.PI * 0.35,
          rand() * Math.PI * 2,
          (rand() - 0.5) * 0.8,
        );
        const s = (0.75 + rand() * 0.55) * scale;
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        canopyMatrices.push(dummy.matrix.clone());
        canopyColors.push(leafPalette[Math.floor(rand() * leafPalette.length)]);
      }
    });

    swayTargets.push({
      obj: treeGroup,
      baseRotX: 0,
      baseRotZ: 0,
      phase: rand() * Math.PI * 2,
      freq: 0.9,
      amp: 0.015,
    });

    group.add(treeGroup);
  };

  buildBonsaiTree(-1.68, -1.18, 1.08, 0.36, 0.18);
  buildBonsaiTree(1.75, -1.42, 0.86, -0.28, 0.22);

  // Batch all bonsai canopy leaves into a single InstancedMesh
  const canopyInstanced = new THREE.InstancedMesh(
    leafGeo,
    materials.foliageLeaf,
    canopyMatrices.length,
  );
  canopyInstanced.castShadow = true;
  canopyInstanced.receiveShadow = true;
  canopyMatrices.forEach((mat, i) => {
    canopyInstanced.setMatrixAt(i, mat);
    canopyInstanced.setColorAt(i, canopyColors[i]);
  });
  canopyInstanced.instanceMatrix.needsUpdate = true;
  if (canopyInstanced.instanceColor) canopyInstanced.instanceColor.needsUpdate = true;
  canopyInstanced.computeBoundingSphere();
  group.add(canopyInstanced);

  // =========================================================================
  // 2. SIX MULTI-PART TREE & WOODLAND FERNS
  // =========================================================================
  const fernSpots = [
    { x: -1.85, z: 0.95, scale: 1.05, fronds: 9 },
    { x: -0.95, z: 1.98, scale: 0.88, fronds: 8 },
    { x: 0.42, z: -2.05, scale: 0.95, fronds: 8 },
    { x: 2.15, z: -0.15, scale: 0.9, fronds: 8 },
    { x: -2.28, z: -0.18, scale: 0.78, fronds: 7 },
    { x: 0.45, z: 2.15, scale: 0.82, fronds: 7 },
  ];

  const crownGeo = new THREE.SphereGeometry(0.11, 10, 8);
  crownGeo.scale(1, 0.65, 1);
  disposables.push(crownGeo);

  fernSpots.forEach((spot, fIdx) => {
    const fernGroup = new THREE.Group();
    const fy = groundHeightAt(spot.x, spot.z) - 0.015;
    fernGroup.position.set(spot.x, fy, spot.z);

    const crown = new THREE.Mesh(crownGeo, materials.barkMat);
    crown.scale.setScalar(spot.scale);
    crown.castShadow = true;
    fernGroup.add(crown);

    for (let i = 0; i < spot.fronds; i++) {
      const frondGroup = new THREE.Group();
      const angle = (i / spot.fronds) * Math.PI * 2 + (rand() - 0.5) * 0.25;
      frondGroup.rotation.y = angle;

      const len = (0.58 + rand() * 0.22) * spot.scale;
      const archH = (0.38 + rand() * 0.14) * spot.scale;
      const rachisCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.02, 0),
        new THREE.Vector3(len * 0.38, archH, 0),
        new THREE.Vector3(len * 0.78, archH * 0.72, 0),
        new THREE.Vector3(len, archH * 0.18, 0),
      ]);
      const rachisGeo = new THREE.TubeGeometry(rachisCurve, 12, 0.01 * spot.scale, 5, false);
      const rachisMesh = new THREE.Mesh(rachisGeo, materials.fernFrond);
      rachisMesh.castShadow = true;
      frondGroup.add(rachisMesh);
      disposables.push(rachisGeo);

      // Pinnate leaflets along the rachis
      const leafletPairs = 7;
      for (let p = 1; p <= leafletPairs; p++) {
        const t = p / (leafletPairs + 1);
        const pt = rachisCurve.getPoint(t);
        const taper = 1 - Math.abs(t - 0.4) * 0.85;
        for (const side of [-1, 1]) {
          const pinna = new THREE.Mesh(pinnaGeo, materials.fernFrond);
          pinna.position.copy(pt);
          pinna.rotation.set(side * 0.45, side * 0.95, -Math.PI * 0.38);
          pinna.scale.setScalar(spot.scale * taper);
          pinna.castShadow = true;
          frondGroup.add(pinna);
        }
      }

      swayTargets.push({
        obj: frondGroup,
        baseRotX: 0,
        baseRotZ: 0,
        phase: fIdx * 1.1 + i * 0.6,
        freq: 1.45,
        amp: 0.045,
      });

      fernGroup.add(frondGroup);
    }

    group.add(fernGroup);
  });

  // =========================================================================
  // 3. PHYLLOTAXIS SUCCULENT ROSETTES & BROMELIADS
  // =========================================================================
  const succulentSpots = [
    { x: -1.18, z: 1.25, scale: 0.95 },
    { x: 1.98, z: 0.62, scale: 0.85 },
    { x: -0.45, z: -1.55, scale: 0.78 },
    { x: 1.12, z: -1.68, scale: 0.88 },
  ];
  const goldenAngle = THREE.MathUtils.degToRad(137.508);

  succulentSpots.forEach((spot) => {
    const rosGroup = new THREE.Group();
    rosGroup.position.set(spot.x, groundHeightAt(spot.x, spot.z) - 0.01, spot.z);

    for (let i = 0; i < 16; i++) {
      const a = i * goldenAngle;
      const tier = i / 16;
      const petal = new THREE.Mesh(leafGeo, materials.succulentMat);
      const r = 0.02 + tier * 0.08 * spot.scale;
      petal.position.set(Math.cos(a) * r, 0.02, Math.sin(a) * r);
      petal.rotation.order = 'YXZ';
      petal.rotation.y = -a + Math.PI / 2;
      petal.rotation.x = 0.35 + tier * 0.78;
      const s = (0.45 + tier * 0.48) * spot.scale;
      petal.scale.set(s * 1.15, s, s);
      petal.castShadow = true;
      rosGroup.add(petal);
    }
    group.add(rosGroup);
  });

  // =========================================================================
  // 4. BIOLUMINESCENT WOODLAND MUSHROOM CLUSTERS
  // =========================================================================
  const mushroomSpots = [
    { x: -1.35, z: -0.62 },
    { x: 0.82, z: 1.72 },
    { x: 1.25, z: -0.88 },
  ];

  const capProfile = [
    new THREE.Vector2(0.0, 0.045),
    new THREE.Vector2(0.032, 0.042),
    new THREE.Vector2(0.068, 0.024),
    new THREE.Vector2(0.075, 0.0),
    new THREE.Vector2(0.015, 0.0),
  ];
  const capGeo = new THREE.LatheGeometry(capProfile, 16);
  capGeo.computeVertexNormals();
  const stalkGeo = new THREE.CylinderGeometry(0.01, 0.016, 0.14, 10);
  disposables.push(capGeo, stalkGeo);

  mushroomSpots.forEach((spot) => {
    const cluster = new THREE.Group();
    const cy = groundHeightAt(spot.x, spot.z) - 0.01;
    cluster.position.set(spot.x, cy, spot.z);

    for (let m = 0; m < 4; m++) {
      const mx = (rand() - 0.5) * 0.22;
      const mz = (rand() - 0.5) * 0.22;
      const sc = 0.65 + rand() * 0.75;
      const mush = new THREE.Group();
      mush.position.set(mx, 0, mz);
      mush.rotation.set((rand() - 0.5) * 0.24, rand() * Math.PI, (rand() - 0.5) * 0.24);
      mush.scale.setScalar(sc);

      const stalk = new THREE.Mesh(stalkGeo, materials.mushroomStem);
      stalk.position.y = 0.07;
      stalk.castShadow = true;
      mush.add(stalk);

      const cap = new THREE.Mesh(capGeo, materials.mushroomCap);
      cap.position.y = 0.13;
      cap.castShadow = true;
      mush.add(cap);

      cluster.add(mush);
    }
    group.add(cluster);
  });

  // =========================================================================
  // 5. INSTANCED RIVER STONES, QUARTZ CRYSTALS & SWAYING GRASS BLADES
  // =========================================================================
  const stoneGeo = new THREE.IcosahedronGeometry(0.11, 1);
  stoneGeo.scale(1.25, 0.68, 0.95);
  disposables.push(stoneGeo);

  const stoneCount = 42;
  const stoneInstanced = new THREE.InstancedMesh(stoneGeo, materials.riverStone, stoneCount);
  stoneInstanced.castShadow = true;
  stoneInstanced.receiveShadow = true;
  const stonePalette = [
    new THREE.Color(0x464b52),
    new THREE.Color(0x5b6066),
    new THREE.Color(0x3a3e44),
    new THREE.Color(0x6e6a61),
  ];

  for (let i = 0; i < stoneCount; i++) {
    let sx = 0;
    let sz = 0;
    if (i < 16) {
      // Ring stones around the pond basin
      const a = (i / 16) * Math.PI * 2 + rand() * 0.2;
      const rad = POND_RADIUS * (0.82 + rand() * 0.22);
      sx = POND_CENTER.x + Math.cos(a) * rad;
      sz = POND_CENTER.y + Math.sin(a) * rad;
    } else {
      const a = rand() * Math.PI * 2;
      const rad = 1.1 + rand() * (TERRARIUM_RADIUS - 1.45);
      sx = Math.cos(a) * rad;
      sz = Math.sin(a) * rad;
    }
    const sy = groundHeightAt(sx, sz) - 0.015;
    dummy.position.set(sx, sy, sz);
    dummy.rotation.set(rand() * 0.3, rand() * Math.PI * 2, rand() * 0.3);
    const sc = 0.55 + rand() * 1.15;
    dummy.scale.set(sc, sc * (0.65 + rand() * 0.4), sc);
    dummy.updateMatrix();
    stoneInstanced.setMatrixAt(i, dummy.matrix);
    stoneInstanced.setColorAt(i, stonePalette[Math.floor(rand() * stonePalette.length)]);
  }
  stoneInstanced.instanceMatrix.needsUpdate = true;
  if (stoneInstanced.instanceColor) stoneInstanced.instanceColor.needsUpdate = true;
  stoneInstanced.computeBoundingSphere();
  group.add(stoneInstanced);

  // Two Quartz Crystal Outcrops
  const crystalGeo = new THREE.CylinderGeometry(0.0, 0.055, 0.28, 6);
  disposables.push(crystalGeo);
  const crystalSpots = [
    { x: 0.72, z: 0.92 },
    { x: -1.12, z: -1.78 },
  ];
  crystalSpots.forEach((spot) => {
    const cg = new THREE.Group();
    cg.position.set(spot.x, groundHeightAt(spot.x, spot.z) - 0.02, spot.z);
    for (let k = 0; k < 5; k++) {
      const spire = new THREE.Mesh(crystalGeo, materials.quartzCrystal);
      spire.position.set((rand() - 0.5) * 0.1, 0.09, (rand() - 0.5) * 0.1);
      spire.rotation.set((rand() - 0.5) * 0.55, rand() * Math.PI, (rand() - 0.5) * 0.55);
      spire.scale.setScalar(0.55 + rand() * 0.75);
      cg.add(spire);
    }
    group.add(cg);
  });

  // Instanced Grass & Moss Tufts (~520 blades)
  const grassCount = 520;
  const grassInstanced = new THREE.InstancedMesh(grassGeo, materials.foliageLeaf, grassCount);
  grassInstanced.receiveShadow = true;

  interface GrassData {
    x: number;
    y: number;
    z: number;
    rotY: number;
    scale: number;
    phase: number;
  }
  const grassData: GrassData[] = [];
  let placed = 0;
  let guard = 0;
  while (placed < grassCount && guard < 2500) {
    guard++;
    const a = rand() * Math.PI * 2;
    const r = 0.96 + Math.sqrt(rand()) * (TERRARIUM_RADIUS - 1.15);
    const gx = Math.cos(a) * r;
    const gz = Math.sin(a) * r;
    const dPond = Math.hypot(gx - POND_CENTER.x, gz - POND_CENTER.y);
    if (dPond < POND_RADIUS * 0.88) continue;

    const gy = groundHeightAt(gx, gz) - 0.01;
    const rotY = rand() * Math.PI * 2;
    const sc = 0.65 + rand() * 0.85;
    grassData.push({ x: gx, y: gy, z: gz, rotY, scale: sc, phase: gx * 1.7 + gz * 1.3 });

    dummy.position.set(gx, gy, gz);
    dummy.rotation.set(0, rotY, 0);
    dummy.scale.setScalar(sc);
    dummy.updateMatrix();
    grassInstanced.setMatrixAt(placed, dummy.matrix);
    grassInstanced.setColorAt(placed, leafPalette[Math.floor(rand() * leafPalette.length)]);
    placed++;
  }
  grassInstanced.count = placed;
  grassInstanced.instanceMatrix.needsUpdate = true;
  if (grassInstanced.instanceColor) grassInstanced.instanceColor.needsUpdate = true;
  grassInstanced.computeBoundingSphere();
  group.add(grassInstanced);

  // =========================================================================
  // 6. SIMPLIFIED RAYCAST PROXY COLLIDERS (Layer 1)
  // =========================================================================
  const groveColliderGeo = new THREE.SphereGeometry(0.95, 12, 10);
  const colliderMat = new THREE.MeshBasicMaterial({ visible: false });
  const groveCollider = new THREE.Mesh(groveColliderGeo, colliderMat);
  groveCollider.position.set(-1.68, 1.35, -1.18);
  groveCollider.layers.set(1);
  groveCollider.userData = {
    specimenId: 'flora',
    name: 'Canopy Ficus & Woodland Ferns',
    subtitle: 'Sinuous bonsai grove, pinnate fronds & bioluminescent fungi',
  };
  group.add(groveCollider);
  colliders.push(groveCollider);
  disposables.push(groveColliderGeo);

  const update = (elapsed: number, windStrength: number, nightFactor: number) => {
    // Sway trees and fern fronds smoothly
    const w = 0.25 + windStrength * 1.45;
    for (let i = 0; i < swayTargets.length; i++) {
      const s = swayTargets[i];
      const wave = Math.sin(elapsed * s.freq + s.phase) * s.amp * w;
      const wave2 = Math.cos(elapsed * (s.freq * 0.72) + s.phase) * s.amp * 0.6 * w;
      s.obj.rotation.x = s.baseRotX + wave;
      s.obj.rotation.z = s.baseRotZ + wave2;
    }

    // Sway grass blades subtly
    for (let i = 0; i < placed; i++) {
      const g = grassData[i];
      const bend = Math.sin(elapsed * (1.8 + windStrength * 2.2) + g.phase) * (0.08 + windStrength * 0.24);
      dummy.position.set(g.x, g.y, g.z);
      dummy.rotation.set(bend, g.rotY, bend * 0.45);
      dummy.scale.setScalar(g.scale);
      dummy.updateMatrix();
      grassInstanced.setMatrixAt(i, dummy.matrix);
    }
    grassInstanced.instanceMatrix.needsUpdate = true;

    // Nighttime bioluminescence on mushroom caps & subtle quartz glow
    materials.mushroomCap.emissiveIntensity = THREE.MathUtils.lerp(0.12, 1.45, nightFactor);
    materials.quartzCrystal.emissiveIntensity = THREE.MathUtils.lerp(0.08, 0.55, nightFactor);
  };

  return {
    group,
    colliders,
    update,
    disposables,
  };
}
