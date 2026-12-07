import * as THREE from 'three';

export interface ProceduralTextures {
  astrolabeDial: THREE.CanvasTexture;
  compassRose: THREE.CanvasTexture;
  brushedMetal: THREE.CanvasTexture;
  mossAlbedo: THREE.CanvasTexture;
  mossBump: THREE.CanvasTexture;
  soilStrata: THREE.CanvasTexture;
  walnutWood: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  softParticle: THREE.CanvasTexture;
  mistSprite: THREE.CanvasTexture;
  glassDroplets: THREE.CanvasTexture;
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

function createAstrolabeDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#c59d52';
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric brushed gradient
  const grad = ctx.createRadialGradient(cx, cy, 40, cx, cy, size * 0.5);
  grad.addColorStop(0, '#dfc07c');
  grad.addColorStop(0.55, '#bd9347');
  grad.addColorStop(0.85, '#9d7634');
  grad.addColorStop(1, '#785722');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Concentric engraved rings
  const radii = [470, 440, 390, 355, 290, 220, 150];
  ctx.strokeStyle = '#3b2b12';
  radii.forEach((r, idx) => {
    ctx.lineWidth = idx === 0 || idx === 2 ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 360-degree graduation ticks
  for (let deg = 0; deg < 360; deg += 2) {
    const rad = (deg * Math.PI) / 180;
    const isMajor = deg % 30 === 0;
    const isMid = deg % 10 === 0;
    const rOuter = 470;
    const rInner = isMajor ? 426 : isMid ? 444 : 456;
    ctx.lineWidth = isMajor ? 3 : isMid ? 1.8 : 1;
    ctx.strokeStyle = isMajor ? '#241808' : '#4a3616';
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * rInner, cy + Math.sin(rad) * rInner);
    ctx.lineTo(cx + Math.cos(rad) * rOuter, cy + Math.sin(rad) * rOuter);
    ctx.stroke();
  }

  // Roman numerals for 12 celestial hours
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  ctx.fillStyle = '#241808';
  ctx.font = '600 28px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  numerals.forEach((num, i) => {
    const angle = (i * 30 - 90) * (Math.PI / 180);
    const rx = cx + Math.cos(angle) * 414;
    const ry = cy + Math.sin(angle) * 414;
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(angle + Math.PI / 2);
    ctx.fillText(num, 0, 0);
    ctx.restore();
  });

  // Stereographic projection arcs (almucantars & azimuth lines)
  ctx.strokeStyle = 'rgba(42, 29, 10, 0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 150, cy + Math.sin(a) * 150);
    ctx.lineTo(cx + Math.cos(a) * 355, cy + Math.sin(a) * 355);
    ctx.stroke();
  }
  for (let offset = -90; offset <= 90; offset += 45) {
    ctx.beginPath();
    ctx.arc(cx, cy + offset * 0.6, 260 - Math.abs(offset) * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createCompassRoseTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.fillStyle = '#25292d';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 250);
  grad.addColorStop(0, '#373d42');
  grad.addColorStop(0.75, '#25292d');
  grad.addColorStop(1, '#1a1d20');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Brass inlay rings
  ctx.strokeStyle = '#c8a256';
  [236, 218, 170, 90].forEach((r, i) => {
    ctx.lineWidth = i % 2 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Degree ticks
  for (let i = 0; i < 72; i++) {
    const a = (i * 5 * Math.PI) / 180;
    const major = i % 6 === 0;
    ctx.strokeStyle = major ? '#e3c072' : 'rgba(200, 162, 86, 0.55)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (major ? 202 : 210), cy + Math.sin(a) * (major ? 202 : 210));
    ctx.lineTo(cx + Math.cos(a) * 218, cy + Math.sin(a) * 218);
    ctx.stroke();
  }

  // 8-point compass star
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const len = i % 2 === 0 ? 158 : 112;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);

    ctx.fillStyle = '#d3ac5e';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(14, -22);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#785a26';
    ctx.beginPath();
    ctx.moveTo(0, -len);
    ctx.lineTo(-14, -22);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Cardinal labels
  ctx.fillStyle = '#ebd08f';
  ctx.font = '600 22px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels = [
    { t: 'N', x: cx, y: cy - 186 },
    { t: 'E', x: cx + 186, y: cy },
    { t: 'S', x: cx, y: cy + 186 },
    { t: 'W', x: cx - 186, y: cy },
  ];
  labels.forEach((l) => ctx.fillText(l.t, l.x, l.y));

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createBrushedMetalTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(4211);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const v = Math.floor(110 + rand() * 38);
    ctx.fillStyle = `rgb(${v},${v},${v})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.needsUpdate = true;
  return tex;
}

function createMossTextures(maxAnisotropy: number): {
  albedo: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const aCtx = albedoCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(9931);

  aCtx.fillStyle = '#294423';
  aCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#6e6e6e';
  bCtx.fillRect(0, 0, size, size);

  // Organic mossy patches
  for (let i = 0; i < 4200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.5 + rand() * 6.5;
    const tone = rand();
    if (tone < 0.35) {
      aCtx.fillStyle = 'rgba(34, 62, 27, 0.45)';
      bCtx.fillStyle = 'rgba(85, 85, 85, 0.38)';
    } else if (tone < 0.78) {
      aCtx.fillStyle = 'rgba(68, 110, 44, 0.45)';
      bCtx.fillStyle = 'rgba(165, 165, 165, 0.4)';
    } else {
      aCtx.fillStyle = 'rgba(102, 138, 58, 0.38)';
      bCtx.fillStyle = 'rgba(220, 220, 220, 0.36)';
    }
    aCtx.beginPath();
    aCtx.arc(x, y, r, 0, Math.PI * 2);
    aCtx.fill();

    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  // Fine moss speckles
  for (let i = 0; i < 2400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const v = 130 + Math.floor(rand() * 110);
    bCtx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    bCtx.fillRect(x, y, 2, 2);
  }

  const albedo = new THREE.CanvasTexture(albedoCanvas);
  albedo.colorSpace = THREE.SRGBColorSpace;
  albedo.wrapS = THREE.RepeatWrapping;
  albedo.wrapT = THREE.RepeatWrapping;
  albedo.repeat.set(3, 3);
  albedo.anisotropy = maxAnisotropy;
  albedo.needsUpdate = true;

  const bump = new THREE.CanvasTexture(bumpCanvas);
  bump.wrapS = THREE.RepeatWrapping;
  bump.wrapT = THREE.RepeatWrapping;
  bump.repeat.set(3, 3);
  bump.anisotropy = maxAnisotropy;
  bump.needsUpdate = true;

  return { albedo, bump };
}

function createSoilStrataTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(5512);

  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0.0, '#2a2017'); // Top humus
  grad.addColorStop(0.32, '#3c2c1f'); // Loam
  grad.addColorStop(0.45, '#1b1d20'); // Activated charcoal band
  grad.addColorStop(0.58, '#2d2824'); // River grit
  grad.addColorStop(1.0, '#1e2126'); // Basalt drainage pebbles
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Pebbles and organic specks in cross-section
  for (let i = 0; i < 1600; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const isBottom = y > h * 0.56;
    const rx = isBottom ? 3 + rand() * 7 : 1 + rand() * 3;
    const ry = isBottom ? 2 + rand() * 4 : 1 + rand() * 2;
    const shade = isBottom ? 35 + Math.floor(rand() * 55) : 30 + Math.floor(rand() * 35);
    ctx.fillStyle = `rgba(${shade + 6}, ${shade + 2}, ${shade - 2}, 0.55)`;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.repeat.set(4, 1);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createWalnutWoodTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(7741);

  ctx.fillStyle = '#2d1c13';
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const wave = Math.sin(y * 0.08) * 10 + Math.sin(y * 0.023) * 18;
    const tone = Math.floor(32 + Math.sin((y + wave) * 0.14) * 14 + rand() * 6);
    ctx.fillStyle = `rgb(${tone + 14}, ${Math.max(12, tone)}, ${Math.max(8, Math.floor(tone * 0.65))})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 1);
  tex.anisotropy = maxAnisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createRadialTexture(
  stops: Array<[number, string]>,
  size = 256,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;
  const grad = ctx.createRadialGradient(c, c, 0, c, c, c);
  stops.forEach(([pos, color]) => grad.addColorStop(pos, color));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createGlassDropletsTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(3108);

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1.2 + rand() * 4.2;
    const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.7, '#b5b5b5');
    grad.addColorStop(1, '#808080');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.78, r * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextures {
  const maxAnisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const moss = createMossTextures(maxAnisotropy);
  const astrolabeDial = createAstrolabeDialTexture(maxAnisotropy);
  const compassRose = createCompassRoseTexture(maxAnisotropy);
  const brushedMetal = createBrushedMetalTexture();
  const soilStrata = createSoilStrataTexture(maxAnisotropy);
  const walnutWood = createWalnutWoodTexture(maxAnisotropy);
  const contactShadow = createRadialTexture([
    [0, 'rgba(0, 0, 0, 0.72)'],
    [0.55, 'rgba(0, 0, 0, 0.34)'],
    [0.85, 'rgba(0, 0, 0, 0.08)'],
    [1, 'rgba(0, 0, 0, 0)'],
  ]);
  const softParticle = createRadialTexture(
    [
      [0, 'rgba(255, 255, 255, 1)'],
      [0.3, 'rgba(255, 244, 210, 0.7)'],
      [0.7, 'rgba(255, 220, 140, 0.16)'],
      [1, 'rgba(255, 220, 140, 0)'],
    ],
    128,
  );
  const mistSprite = createRadialTexture(
    [
      [0, 'rgba(235, 245, 248, 0.45)'],
      [0.45, 'rgba(220, 236, 240, 0.22)'],
      [0.8, 'rgba(200, 220, 228, 0.06)'],
      [1, 'rgba(200, 220, 228, 0)'],
    ],
    256,
  );
  const glassDroplets = createGlassDropletsTexture();

  return {
    astrolabeDial,
    compassRose,
    brushedMetal,
    mossAlbedo: moss.albedo,
    mossBump: moss.bump,
    soilStrata,
    walnutWood,
    contactShadow,
    softParticle,
    mistSprite,
    glassDroplets,
    dispose: () => {
      astrolabeDial.dispose();
      compassRose.dispose();
      brushedMetal.dispose();
      moss.albedo.dispose();
      moss.bump.dispose();
      soilStrata.dispose();
      walnutWood.dispose();
      contactShadow.dispose();
      softParticle.dispose();
      mistSprite.dispose();
      glassDroplets.dispose();
    },
  };
}
