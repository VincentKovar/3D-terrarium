import * as THREE from 'three';
import { TerrariumMaterials } from './materials';
import { ProceduralTextures } from './textures';

export const TERRARIUM_RADIUS = 3.22;
export const POND_CENTER = new THREE.Vector2(1.48, 1.32);
export const POND_RADIUS = 0.88;
export const WATER_LEVEL = 0.03;

/**
 * Deterministic terrain height function inside the terrarium.
 * Center plateau sits cleanly at y = 0.24 for the central astrolabe plinth.
 */
export function groundHeightAt(x: number, z: number): number {
  const r = Math.hypot(x, z);

  // Base gentle dome of moss soil
  let h = 0.22 + Math.cos(Math.min(r / TERRARIUM_RADIUS, 1) * Math.PI * 0.5) * 0.06;

  // Flat central dais for the astrolabe plinth
  const centerFlat = 1 - THREE.MathUtils.smoothstep(r, 0.72, 1.25);

  // Rolling organic hillocks around the perimeter
  const hillBackLeft =
    Math.exp(-((x + 1.55) * (x + 1.55) + (z + 1.15) * (z + 1.15)) / 1.45) * 0.28;
  const hillBackRight =
    Math.exp(-((x - 1.65) * (x - 1.65) + (z + 1.45) * (z + 1.45)) / 1.2) * 0.19;
  const hillFrontLeft =
    Math.exp(-((x + 1.7) * (x + 1.7) + (z - 1.2) * (z - 1.2)) / 1.35) * 0.16;
  const microUndulation =
    (Math.sin(x * 2.4 + 0.5) * Math.cos(z * 2.1 - 0.3) + Math.sin((x + z) * 3.1)) * 0.025;

  h += (hillBackLeft + hillBackRight + hillFrontLeft + microUndulation) * (1 - centerFlat);

  // Blend central plateau to exact 0.24
  h = THREE.MathUtils.lerp(h, 0.24, centerFlat);

  // Carve sunken pond basin
  const dPond = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.y);
  const pondDip = 1 - THREE.MathUtils.smoothstep(dPond, 0.25, POND_RADIUS);
  h -= pondDip * 0.38;

  // Taper cleanly at the glass rim
  const edgeFade = THREE.MathUtils.smoothstep(r, TERRARIUM_RADIUS - 0.38, TERRARIUM_RADIUS);
  h = THREE.MathUtils.lerp(h, 0.02, edgeFade);

  return h;
}

export interface TerrariumVessel {
  group: THREE.Group;
  glassDomeGroup: THREE.Group;
  glassPanels: THREE.Mesh[];
  disposables: THREE.BufferGeometry[];
}

export function createTerrariumVessel(
  materials: TerrariumMaterials,
  textures: ProceduralTextures,
): TerrariumVessel {
  const group = new THREE.Group();
  group.name = 'TerrariumVessel';
  const disposables: THREE.BufferGeometry[] = [];

  // 1. Studio Table Plane & Soft Radial Contact Shadow
  const tableGeo = new THREE.CylinderGeometry(18, 18, 0.4, 64);
  const tableMesh = new THREE.Mesh(tableGeo, materials.studioTable);
  tableMesh.position.y = -1.45;
  tableMesh.receiveShadow = true;
  group.add(tableMesh);
  disposables.push(tableGeo);

  const shadowGeo = new THREE.PlaneGeometry(9.6, 9.6);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.65,
  });
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = -1.246;
  group.add(shadowPlane);
  disposables.push(shadowGeo);

  // 2. Turned Walnut & Slate Pedestal Base (LatheGeometry)
  const baseProfile = [
    new THREE.Vector2(0.0, -1.25),
    new THREE.Vector2(3.75, -1.25),
    new THREE.Vector2(3.75, -1.16),
    new THREE.Vector2(3.52, -1.08),
    new THREE.Vector2(3.48, -0.94),
    new THREE.Vector2(3.32, -0.78),
    new THREE.Vector2(3.42, -0.66),
    new THREE.Vector2(3.42, -0.55),
    new THREE.Vector2(3.18, -0.55),
    new THREE.Vector2(0.0, -0.55),
  ];
  const baseGeo = new THREE.LatheGeometry(baseProfile, 72);
  baseGeo.computeVertexNormals();
  const baseMesh = new THREE.Mesh(baseGeo, materials.walnutWood);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);
  disposables.push(baseGeo);

  // Brass inlay trim rings around pedestal
  const lowerTrimGeo = new THREE.TorusGeometry(3.53, 0.032, 14, 80);
  const lowerTrim = new THREE.Mesh(lowerTrimGeo, materials.brassBrushed);
  lowerTrim.rotation.x = Math.PI / 2;
  lowerTrim.position.y = -1.07;
  group.add(lowerTrim);
  disposables.push(lowerTrimGeo);

  const rimCollarGeo = new THREE.TorusGeometry(3.34, 0.055, 18, 84);
  const rimCollar = new THREE.Mesh(rimCollarGeo, materials.brassBright);
  rimCollar.rotation.x = Math.PI / 2;
  rimCollar.position.y = -0.55;
  rimCollar.castShadow = true;
  rimCollar.receiveShadow = true;
  group.add(rimCollar);
  disposables.push(rimCollarGeo);

  // 12 brass feet / rivets around the lower pedestal
  const footGeo = new THREE.CylinderGeometry(0.11, 0.14, 0.06, 16);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const foot = new THREE.Mesh(footGeo, materials.bronzeAged);
    foot.position.set(Math.cos(a) * 3.58, -1.22, Math.sin(a) * 3.58);
    foot.castShadow = true;
    group.add(foot);
  }
  disposables.push(footGeo);

  // 3. Geological Soil Strata Wall (visible through lower glass band)
  const strataGeo = new THREE.CylinderGeometry(
    TERRARIUM_RADIUS - 0.01,
    TERRARIUM_RADIUS - 0.01,
    0.58,
    72,
    1,
    true,
  );
  const strataMesh = new THREE.Mesh(strataGeo, materials.soilStrata);
  strataMesh.position.y = -0.26;
  strataMesh.receiveShadow = true;
  group.add(strataMesh);
  disposables.push(strataGeo);

  // 4. Sculpted Mossy Terrain Disc with Vertex Color Blending
  const radialSegs = 72;
  const ringSegs = 38;
  const terrainGeo = new THREE.BufferGeometry();
  const positions: number[] = [];
  const colors: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const colorMossRich = new THREE.Color(0x649449);
  const colorMossDeep = new THREE.Color(0x3a612d);
  const colorDampSoil = new THREE.Color(0x3d3224);
  const tempColor = new THREE.Color();

  // Center vertex
  const hCenter = groundHeightAt(0, 0);
  positions.push(0, hCenter, 0);
  uvs.push(0.5, 0.5);
  colors.push(colorMossRich.r, colorMossRich.g, colorMossRich.b);

  for (let ir = 1; ir <= ringSegs; ir++) {
    const tR = ir / ringSegs;
    const rad = tR * TERRARIUM_RADIUS;
    for (let ia = 0; ia <= radialSegs; ia++) {
      const ang = (ia / radialSegs) * Math.PI * 2;
      const x = Math.cos(ang) * rad;
      const z = Math.sin(ang) * rad;
      const y = groundHeightAt(x, z);

      positions.push(x, y, z);
      uvs.push(0.5 + (x / (TERRARIUM_RADIUS * 2)), 0.5 + (z / (TERRARIUM_RADIUS * 2)));

      const dPond = Math.hypot(x - POND_CENTER.x, z - POND_CENTER.y);
      const pondFactor = 1 - THREE.MathUtils.smoothstep(dPond, 0.35, POND_RADIUS + 0.12);
      const heightBlend = THREE.MathUtils.clamp((y - 0.15) * 2.5, 0, 1);

      tempColor.copy(colorMossDeep).lerp(colorMossRich, heightBlend);
      tempColor.lerp(colorDampSoil, pondFactor * 0.92);
      colors.push(tempColor.r, tempColor.g, tempColor.b);
    }
  }

  // Center fan triangles
  const stride = radialSegs + 1;
  for (let ia = 0; ia < radialSegs; ia++) {
    indices.push(0, 1 + ia + 1, 1 + ia);
  }

  // Ring quads
  for (let ir = 1; ir < ringSegs; ir++) {
    const row1 = 1 + (ir - 1) * stride;
    const row2 = 1 + ir * stride;
    for (let ia = 0; ia < radialSegs; ia++) {
      const a = row1 + ia;
      const b = row1 + ia + 1;
      const c = row2 + ia;
      const d = row2 + ia + 1;
      indices.push(a, b, d);
      indices.push(a, d, c);
    }
  }

  terrainGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  terrainGeo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  terrainGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  terrainGeo.setIndex(indices);
  terrainGeo.computeVertexNormals();

  const terrainMesh = new THREE.Mesh(terrainGeo, materials.mossTerrain);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  group.add(terrainMesh);
  disposables.push(terrainGeo);

  // 5. Reflecting Water Pool Surface in Basin
  const waterGeo = new THREE.CircleGeometry(POND_RADIUS * 0.84, 48);
  waterGeo.rotateX(-Math.PI / 2);
  // Subdivide radial rings slightly via Ring/Plane? Let's use a finely segmented disc for ripples:
  const poolGeo = new THREE.PlaneGeometry(POND_RADIUS * 1.65, POND_RADIUS * 1.65, 28, 28);
  poolGeo.rotateX(-Math.PI / 2);
  const posAttr = poolGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const px = posAttr.getX(i);
    const pz = posAttr.getZ(i);
    const dist = Math.hypot(px, pz);
    if (dist > POND_RADIUS * 0.82) {
      const scale = (POND_RADIUS * 0.82) / dist;
      posAttr.setX(i, px * scale);
      posAttr.setZ(i, pz * scale);
    }
  }
  poolGeo.computeVertexNormals();
  const waterMesh = new THREE.Mesh(poolGeo, materials.waterPool);
  waterMesh.position.set(POND_CENTER.x, WATER_LEVEL, POND_CENTER.y);
  waterMesh.receiveShadow = true;
  group.add(waterMesh);
  disposables.push(waterGeo, poolGeo);

  // 6. Architectural Wardian Glass Conservatory Dome & Brass Ribs
  const glassDomeGroup = new THREE.Group();
  glassDomeGroup.name = 'GlassConservatoryDome';
  const glassPanels: THREE.Mesh[] = [];

  // Glass vessel profile (LatheGeometry from y=-0.55 up cylinder to y=1.65, curving to crown y=4.9)
  const glassPoints: THREE.Vector2[] = [
    new THREE.Vector2(3.26, -0.54),
    new THREE.Vector2(3.26, 1.65),
  ];
  const domeSteps = 20;
  for (let i = 1; i <= domeSteps; i++) {
    const t = i / domeSteps;
    const angle = t * (Math.PI * 0.5);
    const rad = Math.max(0.46, Math.cos(angle) * 3.26);
    const y = 1.65 + Math.sin(angle) * 3.25;
    glassPoints.push(new THREE.Vector2(rad, y));
  }
  const glassGeo = new THREE.LatheGeometry(glassPoints, 64);
  const glassMesh = new THREE.Mesh(glassGeo, materials.glassDome);
  glassMesh.renderOrder = 12;
  glassDomeGroup.add(glassMesh);
  glassPanels.push(glassMesh);
  disposables.push(glassGeo);

  // Brass compression ring at shoulder (y = 1.65) and mid-dome ring (y = 3.55)
  const shoulderRingGeo = new THREE.TorusGeometry(3.28, 0.042, 16, 84);
  const shoulderRing = new THREE.Mesh(shoulderRingGeo, materials.brassBrushed);
  shoulderRing.rotation.x = Math.PI / 2;
  shoulderRing.position.y = 1.65;
  shoulderRing.castShadow = true;
  glassDomeGroup.add(shoulderRing);
  disposables.push(shoulderRingGeo);

  const upperRingGeo = new THREE.TorusGeometry(2.68, 0.028, 12, 72);
  const upperRing = new THREE.Mesh(upperRingGeo, materials.brassBrushed);
  upperRing.rotation.x = Math.PI / 2;
  upperRing.position.y = 3.52;
  glassDomeGroup.add(upperRing);
  disposables.push(upperRingGeo);

  // 8 Vertical & Arched Brass Conservatory Ribs (TubeGeometry)
  const ribCurvePoints: THREE.Vector3[] = [
    new THREE.Vector3(3.29, -0.55, 0),
    new THREE.Vector3(3.29, 1.65, 0),
  ];
  for (let i = 1; i <= 14; i++) {
    const t = i / 14;
    const a = t * (Math.PI * 0.5);
    ribCurvePoints.push(
      new THREE.Vector3(Math.max(0.47, Math.cos(a) * 3.29), 1.65 + Math.sin(a) * 3.26, 0),
    );
  }
  const ribCurve = new THREE.CatmullRomCurve3(ribCurvePoints);
  const ribGeo = new THREE.TubeGeometry(ribCurve, 36, 0.026, 8, false);
  disposables.push(ribGeo);

  for (let i = 0; i < 8; i++) {
    const rib = new THREE.Mesh(ribGeo, materials.bronzeAged);
    rib.rotation.y = (i / 8) * Math.PI * 2;
    rib.castShadow = true;
    glassDomeGroup.add(rib);
  }

  // Crown Vent Lantern & Finial Spire atop Dome (y = 4.88 to 5.55)
  const crownProfile = [
    new THREE.Vector2(0.56, 4.85),
    new THREE.Vector2(0.62, 4.92),
    new THREE.Vector2(0.48, 4.96),
    new THREE.Vector2(0.48, 5.14),
    new THREE.Vector2(0.56, 5.18),
    new THREE.Vector2(0.32, 5.26),
    new THREE.Vector2(0.11, 5.36),
    new THREE.Vector2(0.14, 5.42),
    new THREE.Vector2(0.03, 5.58),
    new THREE.Vector2(0.0, 5.62),
  ];
  const crownGeo = new THREE.LatheGeometry(crownProfile, 32);
  crownGeo.computeVertexNormals();
  const crownMesh = new THREE.Mesh(crownGeo, materials.brassBright);
  crownMesh.castShadow = true;
  glassDomeGroup.add(crownMesh);
  disposables.push(crownGeo);

  group.add(glassDomeGroup);

  return {
    group,
    glassDomeGroup,
    glassPanels,
    disposables,
  };
}
