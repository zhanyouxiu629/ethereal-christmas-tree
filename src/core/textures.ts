import * as THREE from 'three';

/**
 * Soft radial bokeh glow texture for ethereal stardust particles.
 */
export function createGlowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const center = size / 2;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
  gradient.addColorStop(0.18, 'rgba(240, 250, 255, 0.85)');
  gradient.addColorStop(0.45, 'rgba(180, 225, 255, 0.28)');
  gradient.addColorStop(1.0, 'rgba(0, 0, 0, 0.0)');

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Delicate 4-point star flare texture for tree topper and sparkling accents.
 */
export function createStarflareTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  // Soft core halo
  const halo = ctx.createRadialGradient(c, c, 0, c, c, c * 0.7);
  halo.addColorStop(0, 'rgba(255, 255, 255, 1)');
  halo.addColorStop(0.2, 'rgba(225, 245, 255, 0.75)');
  halo.addColorStop(0.5, 'rgba(150, 210, 255, 0.18)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Horizontal & vertical light rays
  const drawRay = (angle: number, length: number, width: number, alpha: number) => {
    ctx.save();
    ctx.translate(c, c);
    ctx.rotate(angle);
    const grad = ctx.createLinearGradient(-length, 0, length, 0);
    grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
    grad.addColorStop(0.5, `rgba(255, 255, 255, ${alpha})`);
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, length, width, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  drawRay(0, c * 0.96, 4.5, 0.9);
  drawRay(Math.PI / 2, c * 0.96, 4.5, 0.9);
  drawRay(Math.PI / 4, c * 0.55, 2.2, 0.45);
  drawRay(-Math.PI / 4, c * 0.55, 2.2, 0.45);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Six-arm crystal snowflake texture for floating snow and tree ornaments.
 */
export function createSnowflakeTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  ctx.translate(c, c);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(180, 235, 255, 0.9)';
  ctx.shadowBlur = 8;

  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -44);
    ctx.stroke();

    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, -20);
    ctx.lineTo(-10, -30);
    ctx.moveTo(0, -20);
    ctx.lineTo(10, -30);
    ctx.moveTo(0, -33);
    ctx.lineTo(-7, -40);
    ctx.moveTo(0, -33);
    ctx.lineTo(7, -40);
    ctx.stroke();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Delicate glowing golden bell / lantern ornament texture.
 */
export function createBellLanternTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  // Soft warm golden halo
  const halo = ctx.createRadialGradient(c, c, 4, c, c, c * 0.85);
  halo.addColorStop(0, 'rgba(255, 244, 200, 0.85)');
  halo.addColorStop(0.4, 'rgba(253, 210, 110, 0.32)');
  halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  // Hanging ring
  ctx.strokeStyle = 'rgba(255, 240, 195, 0.95)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(c, 26, 6, 0, Math.PI * 2);
  ctx.stroke();

  // Bell / lantern silhouette
  ctx.fillStyle = 'rgba(255, 232, 165, 0.92)';
  ctx.beginPath();
  ctx.moveTo(c - 12, 34);
  ctx.quadraticCurveTo(c, 28, c + 12, 34);
  ctx.quadraticCurveTo(c + 18, 62, c + 26, 78);
  ctx.lineTo(c - 26, 78);
  ctx.quadraticCurveTo(c - 18, 62, c - 12, 34);
  ctx.closePath();
  ctx.fill();

  // Inner lantern highlight ribs
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(c, 34);
  ctx.lineTo(c, 78);
  ctx.stroke();

  // Bell clapper
  ctx.fillStyle = 'rgba(255, 245, 215, 0.95)';
  ctx.beginPath();
  ctx.arc(c, 84, 5, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

/**
 * Small luminous jewel bauble ornament texture.
 */
export function createJewelBaubleTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const c = size / 2;

  // Soft outer glow
  const glow = ctx.createRadialGradient(c, c + 4, 8, c, c + 4, c * 0.75);
  glow.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
  glow.addColorStop(0.45, 'rgba(255, 255, 255, 0.45)');
  glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, size, size);

  // Tiny ornament cap
  ctx.fillStyle = 'rgba(255, 245, 220, 0.9)';
  ctx.fillRect(c - 6, 26, 12, 8);

  // Glossy sphere body
  const sphere = ctx.createRadialGradient(c - 8, c - 4, 4, c, c + 6, 28);
  sphere.addColorStop(0, 'rgba(255, 255, 255, 1)');
  sphere.addColorStop(0.35, 'rgba(255, 255, 255, 0.85)');
  sphere.addColorStop(1, 'rgba(255, 255, 255, 0.45)');
  ctx.fillStyle = sphere;
  ctx.beginPath();
  ctx.arc(c, c + 6, 26, 0, Math.PI * 2);
  ctx.fill();

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

const DEFAULT_CARDS = [
  { title: 'Aurora Night', subtitle: '星河落雪，万物温柔', colors: ['#1e3a5f', '#4ea8de', '#c77dff'] },
  { title: 'Winter Wish', subtitle: '愿你岁岁常欢愉', colors: ['#1b2845', '#64dfdf', '#e0aaff'] },
  { title: 'Silver Frost', subtitle: '极光下的冬日来信', colors: ['#102542', '#72efdd', '#90e0ef'] },
  { title: 'Starlight', subtitle: '所念皆星河', colors: ['#241b4b', '#a855f7', '#60a5fa'] },
  { title: 'Snowfall', subtitle: '初雪与你，如约而至', colors: ['#162447', '#7dd3fc', '#fbcfe8'] },
  { title: 'Miracle', subtitle: 'Merry Christmas', colors: ['#1d2d50', '#38bdf8', '#fde68a'] },
];

/**
 * Generates an aesthetic Polaroid-style default card texture before user uploads photos.
 */
export function createDefaultPhotoTexture(index: number): THREE.CanvasTexture {
  const card = DEFAULT_CARDS[index % DEFAULT_CARDS.length];
  const w = 360;
  const h = 440;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Frosted Polaroid frame
  ctx.fillStyle = 'rgba(248, 252, 255, 0.94)';
  ctx.beginPath();
  ctx.roundRect(0, 0, w, h, 18);
  ctx.fill();

  // Inner artwork area
  const pad = 22;
  const artW = w - pad * 2;
  const artH = 310;
  const grad = ctx.createLinearGradient(pad, pad, pad + artW, pad + artH);
  grad.addColorStop(0, card.colors[0]);
  grad.addColorStop(0.55, card.colors[1]);
  grad.addColorStop(1, card.colors[2]);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(pad, pad, artW, artH, 10);
  ctx.fill();

  // Subtle stars inside card
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  for (let i = 0; i < 24; i++) {
    const sx = pad + ((i * 73 + index * 31) % artW);
    const sy = pad + ((i * 53 + index * 19) % artH);
    const sr = (i % 3) * 0.8 + 0.8;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Title inside artwork
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.font = 'italic 34px "Great Vibes", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(card.title, w / 2, pad + artH / 2 + 10);

  // Caption on Polaroid bottom
  ctx.fillStyle = '#334155';
  ctx.font = '400 20px "Noto Serif SC", serif';
  ctx.fillText(card.subtitle, w / 2, h - 42);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
