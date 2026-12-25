import * as THREE from 'three';

export function createBlueprintPlateTexture(
  accentColor: string,
  layerTitle: string,
  layerEnglish: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  // Translucent dark architectural plate fill
  const fillGrad = ctx.createRadialGradient(cx, cy, size * 0.06, cx, cy, size * 0.49);
  fillGrad.addColorStop(0, hexToRgba(accentColor, 0.08));
  fillGrad.addColorStop(0.75, 'rgba(13, 22, 38, 0.42)');
  fillGrad.addColorStop(1, 'rgba(13, 22, 38, 0.14)');
  ctx.fillStyle = fillGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  // Concentric technical rings
  const ringFracs = [0.478, 0.42, 0.30, 0.17];
  ringFracs.forEach((frac, idx) => {
    ctx.beginPath();
    ctx.arc(cx, cy, size * frac, 0, Math.PI * 2);
    ctx.strokeStyle =
      idx === 0 ? hexToRgba(accentColor, 0.46) : 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = idx === 0 ? 3 : 1.5;
    if (idx === 2) ctx.setLineDash([8, 10]);
    else ctx.setLineDash([]);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  // Fine radial ticks around outer bezel
  ctx.strokeStyle = hexToRgba(accentColor, 0.35);
  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * Math.PI * 2;
    const isMajor = i % 6 === 0;
    const r0 = size * (isMajor ? 0.448 : 0.463);
    const r1 = size * 0.476;
    ctx.lineWidth = isMajor ? 2.5 : 1.2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(angle) * r0, cy + Math.sin(angle) * r0);
    ctx.lineTo(cx + Math.cos(angle) * r1, cy + Math.sin(angle) * r1);
    ctx.stroke();
  }

  // Orthogonal crosshairs
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.44, cy);
  ctx.lineTo(cx + size * 0.44, cy);
  ctx.moveTo(cx, cy - size * 0.44);
  ctx.lineTo(cx, cy + size * 0.44);
  ctx.stroke();

  // Subtle etched plate label on front rim
  ctx.save();
  ctx.fillStyle = hexToRgba(accentColor, 0.85);
  ctx.font = '600 28px "Noto Sans SC", "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`${layerTitle}`, cx, cy + size * 0.39);
  ctx.fillStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.fillText(layerEnglish.toUpperCase(), cx, cy + size * 0.422);
  ctx.restore();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  texture.needsUpdate = true;
  return texture;
}

export function createBrushedMetalBumpTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  // Deterministic pseudo-random streaks for anodized brushed metal micro-relief
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let y = 0; y < size; y++) {
    const shade = Math.floor(110 + rand() * 36);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = Math.min(4, Math.max(1, maxAnisotropy));
  tex.needsUpdate = true;
  return tex;
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const num = parseInt(clean, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
