import * as THREE from 'three';
import { TerrariumMaterials } from './materials';
import { groundHeightAt } from './terrain';

export interface AstrolabeAssembly {
  group: THREE.Group;
  colliderMesh: THREE.Mesh;
  coreLight: THREE.PointLight;
  update: (timeOfDay: number, elapsed: number, dt: number, speedMultiplier: number) => void;
  disposables: THREE.BufferGeometry[];
}

function createRingBandGeometry(
  outerR: number,
  innerR: number,
  depth: number,
  bevel = 0.012,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
  shape.holes.push(hole);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 64,
  });
  geo.center();
  return geo;
}

function createAlidadeGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-1.05, -0.018);
  shape.lineTo(-0.32, -0.048);
  shape.lineTo(-0.14, -0.095);
  shape.lineTo(0.14, -0.095);
  shape.lineTo(0.32, -0.048);
  shape.lineTo(1.05, -0.018);
  shape.lineTo(1.13, 0.0);
  shape.lineTo(1.05, 0.018);
  shape.lineTo(0.32, 0.048);
  shape.lineTo(0.14, 0.095);
  shape.lineTo(-0.14, 0.095);
  shape.lineTo(-0.32, 0.048);
  shape.lineTo(-1.05, 0.018);
  shape.lineTo(-1.13, 0.0);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.022,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  geo.center();
  return geo;
}

export function createCentralAstrolabe(materials: TerrariumMaterials): AstrolabeAssembly {
  const group = new THREE.Group();
  group.name = 'CentralAstrolabe';
  const baseY = groundHeightAt(0, 0);
  group.position.set(0, baseY - 0.03, 0);

  const disposables: THREE.BufferGeometry[] = [];

  // 1. Stepped Carved Slate & Bronze Plinth (bottom-center pivot at y=0)
  const plinthProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.94, 0.0),
    new THREE.Vector2(0.94, 0.08),
    new THREE.Vector2(0.84, 0.14),
    new THREE.Vector2(0.82, 0.24),
    new THREE.Vector2(0.72, 0.29),
    new THREE.Vector2(0.72, 0.37),
    new THREE.Vector2(0.0, 0.37),
  ];
  const plinthGeo = new THREE.LatheGeometry(plinthProfile, 48);
  plinthGeo.computeVertexNormals();
  const plinthMesh = new THREE.Mesh(plinthGeo, materials.slateStone);
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  group.add(plinthMesh);
  disposables.push(plinthGeo);

  // Brass plinth collar ring
  const plinthCollarGeo = new THREE.TorusGeometry(0.74, 0.025, 12, 48);
  const plinthCollar = new THREE.Mesh(plinthCollarGeo, materials.brassBrushed);
  plinthCollar.rotation.x = Math.PI / 2;
  plinthCollar.position.y = 0.29;
  group.add(plinthCollar);
  disposables.push(plinthCollarGeo);

  // 2. Engraved Compass Rose Deck atop Plinth
  const compassGeo = new THREE.CircleGeometry(0.68, 48);
  compassGeo.rotateX(-Math.PI / 2);
  const compassMesh = new THREE.Mesh(compassGeo, materials.compassDialMat);
  compassMesh.position.y = 0.374;
  compassMesh.receiveShadow = true;
  group.add(compassMesh);
  disposables.push(compassGeo);

  // 3. Four Turned Support Pillars & Horizon Ring (y = 0.37 to 0.62)
  const pillarProfile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.06, 0.0),
    new THREE.Vector2(0.04, 0.04),
    new THREE.Vector2(0.028, 0.14),
    new THREE.Vector2(0.048, 0.2),
    new THREE.Vector2(0.036, 0.24),
    new THREE.Vector2(0.0, 0.24),
  ];
  const pillarGeo = new THREE.LatheGeometry(pillarProfile, 16);
  pillarGeo.computeVertexNormals();
  disposables.push(pillarGeo);

  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2 + Math.PI / 4;
    const pillar = new THREE.Mesh(pillarGeo, materials.brassBrushed);
    pillar.position.set(Math.cos(a) * 0.54, 0.37, Math.sin(a) * 0.54);
    pillar.castShadow = true;
    group.add(pillar);
  }

  // Horizon Ring Table
  const horizonGeo = createRingBandGeometry(0.72, 0.58, 0.035, 0.01);
  horizonGeo.rotateX(Math.PI / 2);
  const horizonRing = new THREE.Mesh(horizonGeo, materials.bronzeAged);
  horizonRing.position.y = 0.61;
  horizonRing.castShadow = true;
  horizonRing.receiveShadow = true;
  group.add(horizonRing);
  disposables.push(horizonGeo);

  // 4. Vertical Meridian Cradle Yoke (Center at y = 1.92)
  const centerY = 1.92;
  const cradleGroup = new THREE.Group();
  cradleGroup.position.y = centerY;
  group.add(cradleGroup);

  // Outer Meridian Cradle Ring
  const cradleRingGeo = new THREE.TorusGeometry(1.24, 0.042, 18, 84);
  const cradleRing = new THREE.Mesh(cradleRingGeo, materials.bronzeAged);
  cradleRing.castShadow = true;
  cradleGroup.add(cradleRing);
  disposables.push(cradleRingGeo);

  // Support Stem connecting Horizon Ring to Cradle Bottom
  const stemProfile = [
    new THREE.Vector2(0.0, -0.05),
    new THREE.Vector2(0.14, -0.05),
    new THREE.Vector2(0.075, 0.04),
    new THREE.Vector2(0.055, 0.14),
    new THREE.Vector2(0.09, 0.22),
    new THREE.Vector2(0.0, 0.22),
  ];
  const stemGeo = new THREE.LatheGeometry(stemProfile, 24);
  const stemMesh = new THREE.Mesh(stemGeo, materials.brassBright);
  stemMesh.position.y = 0.55;
  stemMesh.castShadow = true;
  group.add(stemMesh);
  disposables.push(stemGeo);

  // 5. Top Throne & Suspension Ring atop Meridian Cradle
  const throneShape = new THREE.Shape();
  throneShape.moveTo(-0.26, 0);
  throneShape.quadraticCurveTo(-0.18, 0.24, 0, 0.34);
  throneShape.quadraticCurveTo(0.18, 0.24, 0.26, 0);
  throneShape.closePath();
  const throneGeo = new THREE.ExtrudeGeometry(throneShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  throneGeo.center();
  const throneMesh = new THREE.Mesh(throneGeo, materials.brassBrushed);
  throneMesh.position.y = 1.36;
  throneMesh.castShadow = true;
  cradleGroup.add(throneMesh);
  disposables.push(throneGeo);

  const shackleGeo = new THREE.TorusGeometry(0.12, 0.022, 12, 32);
  const shackleMesh = new THREE.Mesh(shackleGeo, materials.brassBright);
  shackleMesh.position.y = 1.6;
  shackleMesh.castShadow = true;
  cradleGroup.add(shackleMesh);
  disposables.push(shackleGeo);

  // 6. Outer Mater Ring & Engraved Tympan Face (slow yaw assembly)
  const materAssembly = new THREE.Group();
  cradleGroup.add(materAssembly);

  const materRingGeo = createRingBandGeometry(1.13, 0.96, 0.055, 0.014);
  const materRing = new THREE.Mesh(materRingGeo, materials.brassBright);
  materRing.castShadow = true;
  materRing.receiveShadow = true;
  materAssembly.add(materRing);
  disposables.push(materRingGeo);

  // Engraved Dial Ring Face (front & back with polygonOffset)
  const dialFaceGeo = new THREE.RingGeometry(0.96, 1.12, 64);
  const dialFront = new THREE.Mesh(dialFaceGeo, materials.astrolabeDialMat);
  dialFront.position.z = 0.043;
  materAssembly.add(dialFront);

  const dialBack = new THREE.Mesh(dialFaceGeo, materials.astrolabeDialMat);
  dialBack.rotation.y = Math.PI;
  dialBack.position.z = -0.043;
  materAssembly.add(dialBack);
  disposables.push(dialFaceGeo);

  // 12 Copper Rivets on Mater Ring (InstancedMesh? 12 is <= 20, or use 24 for degree studs!)
  const studGeo = new THREE.SphereGeometry(0.016, 10, 10);
  const studCount = 24;
  const studsInstanced = new THREE.InstancedMesh(studGeo, materials.copperRivet, studCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < studCount; i++) {
    const a = (i / studCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * 1.045, Math.sin(a) * 1.045, 0.045);
    dummy.updateMatrix();
    studsInstanced.setMatrixAt(i, dummy.matrix);
  }
  studsInstanced.instanceMatrix.needsUpdate = true;
  studsInstanced.computeBoundingSphere();
  materAssembly.add(studsInstanced);
  disposables.push(studGeo);

  // 7. Equatorial Gimbal Ring (Blued Steel + Brass trim)
  const equatorialGroup = new THREE.Group();
  materAssembly.add(equatorialGroup);

  const eqRingGeo = new THREE.TorusGeometry(0.91, 0.028, 14, 72);
  const eqRing = new THREE.Mesh(eqRingGeo, materials.bluedSteel);
  eqRing.castShadow = true;
  equatorialGroup.add(eqRing);
  disposables.push(eqRingGeo);

  // Axis pivot pins connecting Mater to Equatorial
  const pinGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.14, 12);
  const topPin = new THREE.Mesh(pinGeo, materials.copperRivet);
  topPin.position.y = 0.94;
  materAssembly.add(topPin);
  const botPin = new THREE.Mesh(pinGeo, materials.copperRivet);
  botPin.position.y = -0.94;
  materAssembly.add(botPin);
  disposables.push(pinGeo);

  // 8. Ecliptic Zodiac Ring (Tilted 23.4° inside Equatorial)
  const eclipticGroup = new THREE.Group();
  eclipticGroup.rotation.z = THREE.MathUtils.degToRad(23.4);
  equatorialGroup.add(eclipticGroup);

  const eclipticGeo = createRingBandGeometry(0.84, 0.72, 0.036, 0.009);
  const eclipticMesh = new THREE.Mesh(eclipticGeo, materials.brassBrushed);
  eclipticMesh.castShadow = true;
  eclipticGroup.add(eclipticMesh);
  disposables.push(eclipticGeo);

  // Inner Rete Star-Map Filigree Arcs
  const reteGroup = new THREE.Group();
  eclipticGroup.add(reteGroup);

  const offsetArcGeo = new THREE.TorusGeometry(0.46, 0.018, 10, 48);
  const offsetArc = new THREE.Mesh(offsetArcGeo, materials.brassBright);
  offsetArc.position.set(0.14, 0.16, 0);
  offsetArc.castShadow = true;
  reteGroup.add(offsetArc);
  disposables.push(offsetArcGeo);

  const crossBarGeo = new THREE.CylinderGeometry(0.014, 0.014, 1.44, 10);
  const crossBar1 = new THREE.Mesh(crossBarGeo, materials.bronzeAged);
  reteGroup.add(crossBar1);
  const crossBar2 = new THREE.Mesh(crossBarGeo, materials.bronzeAged);
  crossBar2.rotation.z = Math.PI / 2;
  reteGroup.add(crossBar2);
  disposables.push(crossBarGeo);

  // 8 Curved Star Pointers with glowing star jewel tips
  const pointerGeo = new THREE.ConeGeometry(0.022, 0.14, 6);
  const jewelGeo = new THREE.OctahedronGeometry(0.024, 0);
  disposables.push(pointerGeo, jewelGeo);

  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.3;
    const rad = i % 2 === 0 ? 0.65 : 0.48;
    const pointer = new THREE.Mesh(pointerGeo, materials.brassBright);
    pointer.position.set(Math.cos(a) * rad, Math.sin(a) * rad, 0.018);
    pointer.rotation.z = a - Math.PI / 2;
    reteGroup.add(pointer);

    const jewel = new THREE.Mesh(jewelGeo, materials.starJewel);
    jewel.position.set(Math.cos(a) * (rad + 0.07), Math.sin(a) * (rad + 0.07), 0.018);
    reteGroup.add(jewel);
  }

  // 9. Rotating Alidade Sighting Rule (tracks Time of Day)
  const alidadeGroup = new THREE.Group();
  alidadeGroup.position.z = 0.068;
  materAssembly.add(alidadeGroup);

  const alidadeGeo = createAlidadeGeometry();
  const alidadeMesh = new THREE.Mesh(alidadeGeo, materials.brassBright);
  alidadeMesh.castShadow = true;
  alidadeGroup.add(alidadeMesh);
  disposables.push(alidadeGeo);

  // Twin Sighting Vanes on Alidade
  const vaneGeo = new THREE.BoxGeometry(0.025, 0.09, 0.08);
  const vaneLeft = new THREE.Mesh(vaneGeo, materials.bluedSteel);
  vaneLeft.position.set(-0.78, 0, 0.045);
  alidadeGroup.add(vaneLeft);
  const vaneRight = new THREE.Mesh(vaneGeo, materials.bluedSteel);
  vaneRight.position.set(0.78, 0, 0.045);
  alidadeGroup.add(vaneRight);
  disposables.push(vaneGeo);

  // Central Boss Axle
  const bossGeo = new THREE.CylinderGeometry(0.07, 0.085, 0.18, 24);
  bossGeo.rotateX(Math.PI / 2);
  const bossMesh = new THREE.Mesh(bossGeo, materials.copperRivet);
  materAssembly.add(bossMesh);
  disposables.push(bossGeo);

  // 10. Central Celestial Sun/Orrery Core + Orbiting Silver Moon
  const orreryGroup = new THREE.Group();
  cradleGroup.add(orreryGroup);

  const coreGeo = new THREE.IcosahedronGeometry(0.18, 1);
  const coreMesh = new THREE.Mesh(coreGeo, materials.astrolabeCore);
  orreryGroup.add(coreMesh);
  disposables.push(coreGeo);

  const gyroGeo = new THREE.TorusGeometry(0.28, 0.014, 10, 40);
  const gyro1 = new THREE.Mesh(gyroGeo, materials.brassBright);
  gyro1.rotation.x = Math.PI / 3;
  orreryGroup.add(gyro1);
  const gyro2 = new THREE.Mesh(gyroGeo, materials.bluedSteel);
  gyro2.rotation.y = Math.PI / 3;
  orreryGroup.add(gyro2);
  disposables.push(gyroGeo);

  const moonPivot = new THREE.Group();
  orreryGroup.add(moonPivot);
  const moonGeo = new THREE.SphereGeometry(0.058, 18, 18);
  const moonMesh = new THREE.Mesh(moonGeo, materials.lunarSilver);
  moonMesh.position.set(0.37, 0.05, 0);
  moonPivot.add(moonMesh);
  disposables.push(moonGeo);

  // Warm interior PointLight radiating from the celestial core
  const coreLight = new THREE.PointLight(0xffb454, 1.2, 6.5, 1.8);
  coreLight.position.set(0, 0, 0);
  cradleGroup.add(coreLight);

  // 11. Simplified Invisible Raycast Collider (Layer 1)
  const colliderGeo = new THREE.CylinderGeometry(1.3, 1.3, 3.2, 16);
  const colliderMat = new THREE.MeshBasicMaterial({ visible: false });
  const colliderMesh = new THREE.Mesh(colliderGeo, colliderMat);
  colliderMesh.position.y = 1.75;
  colliderMesh.layers.set(1);
  colliderMesh.userData = {
    specimenId: 'astrolabe',
    name: 'Celestial Brass Astrolabe',
    subtitle: 'Planispheric rete, ecliptic zodiac band & solar alidade',
  };
  group.add(colliderMesh);
  disposables.push(colliderGeo);

  // Smooth state variables for animation
  let spinAccum = 0;

  const update = (
    timeOfDay: number,
    elapsed: number,
    dt: number,
    speedMultiplier: number,
  ) => {
    spinAccum += dt * speedMultiplier;

    // Alidade follows solar hour angle smoothly (noon = straight up)
    const solarAngle = ((timeOfDay - 12) / 24) * Math.PI * 2;
    alidadeGroup.rotation.z = THREE.MathUtils.damp(
      alidadeGroup.rotation.z,
      -solarAngle + Math.PI / 2,
      5.5,
      dt,
    );

    // Gentle gimbal precession
    materAssembly.rotation.y = Math.sin(spinAccum * 0.22) * 0.25;
    equatorialGroup.rotation.x = spinAccum * 0.34;
    eclipticGroup.rotation.y = spinAccum * 0.52;
    reteGroup.rotation.z = -spinAccum * 0.28;

    // Orrery core & moon orbit
    coreMesh.rotation.y = elapsed * 0.6;
    coreMesh.rotation.x = elapsed * 0.35;
    gyro1.rotation.y = spinAccum * 0.9;
    gyro2.rotation.x = spinAccum * 1.15;
    moonPivot.rotation.y = spinAccum * 1.45;
    moonPivot.rotation.z = Math.sin(spinAccum * 0.4) * 0.25;
  };

  return {
    group,
    colliderMesh,
    coreLight,
    update,
    disposables,
  };
}
