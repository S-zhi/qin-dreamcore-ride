import * as THREE from 'three';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2D(ix, iy, seed = 1337) {
  let n = Math.imul(ix, 374761393) + Math.imul(iy, 668265263) + Math.imul(seed, 1442695041);
  n = (n ^ (n >>> 13)) | 0;
  n = Math.imul(n, 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function smoothstep(t) {
  return t * t * (3 - 2 * t);
}

function tileableValueNoise(u, v, periodX, periodY, seed = 101) {
  const x = u * periodX;
  const y = v * periodY;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smoothstep(x - x0);
  const fy = smoothstep(y - y0);

  const ix0 = ((x0 % periodX) + periodX) % periodX;
  const iy0 = ((y0 % periodY) + periodY) % periodY;
  const ix1 = (ix0 + 1) % periodX;
  const iy1 = (iy0 + 1) % periodY;

  const v00 = hash2D(ix0, iy0, seed);
  const v10 = hash2D(ix1, iy0, seed);
  const v01 = hash2D(ix0, iy1, seed);
  const v11 = hash2D(ix1, iy1, seed);

  const vx0 = v00 + (v10 - v00) * fx;
  const vx1 = v01 + (v11 - v01) * fx;
  return vx0 + (vx1 - vx0) * fy;
}

function fbmTileable(u, v, basePeriod = 8, octaves = 5, seed = 101) {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  let px = basePeriod;
  let py = basePeriod;
  for (let i = 0; i < octaves; i++) {
    sum += amp * tileableValueNoise(u, v, px, py, seed + i * 97);
    norm += amp;
    amp *= 0.5;
    px *= 2;
    py *= 2;
  }
  return sum / norm;
}

function heightToNormalTexture(heightField, width, height, strength = 2.5, repeatX = 1, repeatY = 1) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const ym = (y - 1 + height) % height;
    const yp = (y + 1) % height;
    for (let x = 0; x < width; x++) {
      const xm = (x - 1 + width) % width;
      const xp = (x + 1) % width;

      const tl = heightField[ym * width + xm];
      const t = heightField[ym * width + x];
      const tr = heightField[ym * width + xp];
      const l = heightField[y * width + xm];
      const r = heightField[y * width + xp];
      const bl = heightField[yp * width + xm];
      const b = heightField[yp * width + x];
      const br = heightField[yp * width + xp];

      const dX = tr + 2 * r + br - (tl + 2 * l + bl);
      const dY = bl + 2 * b + br - (tl + 2 * t + tr);

      let nx = -dX * strength;
      let ny = -dY * strength;
      let nz = 1.0;
      const invLen = 1.0 / Math.hypot(nx, ny, nz);
      nx *= invLen;
      ny *= invLen;
      nz *= invLen;

      const idx = (y * width + x) * 4;
      data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      data[idx + 3] = 255;
    }
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function scalarFieldToDataTexture(field, width, height, repeatX = 1, repeatY = 1) {
  const data = new Uint8Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const v = Math.max(0, Math.min(255, Math.round(field[i] * 255)));
    const idx = i * 4;
    data[idx] = v;
    data[idx + 1] = v;
    data[idx + 2] = v;
    data[idx + 3] = 255;
  }
  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function canvasToTexture(canvas, isSRGB = true, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  tex.colorSpace = isSRGB ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawQinCloudScroll(ctx, cx, cy, scale, strokeColor, lineWidth = 2.4) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Archaic Qin Kui-dragon / cloud-thunder spiral motif
  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(10, -16, 30, -18, 36, -4);
    ctx.bezierCurveTo(40, 8, 26, 18, 16, 10);
    ctx.bezierCurveTo(10, 5, 14, -4, 22, -3);
    ctx.stroke();

    // Angular Qin geometric hook extension
    ctx.beginPath();
    ctx.moveTo(8, 12);
    ctx.lineTo(26, 24);
    ctx.lineTo(44, 12);
    ctx.lineTo(38, -14);
    ctx.stroke();
    ctx.restore();
  }

  // Central lozenge eye
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(9, 0);
  ctx.lineTo(0, 10);
  ctx.lineTo(-9, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawTwelveSymbolMedallion(ctx, cx, cy, r, variant) {
  ctx.save();
  ctx.translate(cx, cy);

  // Outer gold ring with archaic dots
  ctx.strokeStyle = '#d9ad52';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#a83324';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  ctx.stroke();

  const kind = variant % 4;
  if (kind === 0) {
    // Coiled Qin Dragon + Constellation (星辰 + 龙章)
    ctx.strokeStyle = '#e7be67';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let a = 0; a < Math.PI * 3.1; a += 0.15) {
      const rad = r * 0.65 * (1 - a / (Math.PI * 4.2));
      const x = Math.cos(a) * rad;
      const y = Math.sin(a) * rad;
      if (a === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.fillStyle = '#f2d388';
    for (let i = 0; i < 5; i++) {
      const ang = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * r * 0.56, Math.sin(ang) * r * 0.56, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === 1) {
    // Sacred Mountain + Cloud (山章)
    ctx.fillStyle = '#c8983c';
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, r * 0.35);
    ctx.lineTo(-r * 0.26, -r * 0.18);
    ctx.lineTo(-r * 0.08, r * 0.14);
    ctx.lineTo(0, -r * 0.52);
    ctx.lineTo(r * 0.12, r * 0.14);
    ctx.lineTo(r * 0.3, -r * 0.18);
    ctx.lineTo(r * 0.55, r * 0.35);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 2) {
    // Imperial Fire & Sun Crow Emblem (火章 / 日月)
    ctx.strokeStyle = '#e69b3a';
    ctx.lineWidth = 2.2;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 6, r * 0.42);
      ctx.bezierCurveTo(i * 10 - 8, 0, i * 10 + 8, -r * 0.25, i * 4, -r * 0.55);
      ctx.stroke();
    }
  } else {
    // Fu-bi Axe & Symmetrical Fret (黼黻章)
    ctx.strokeStyle = '#dfc070';
    ctx.lineWidth = 2.6;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 5, -r * 0.48);
      ctx.lineTo(s * 5, r * 0.48);
      ctx.moveTo(s * 5, -r * 0.32);
      ctx.lineTo(s * r * 0.46, -r * 0.32);
      ctx.lineTo(s * r * 0.46, 0);
      ctx.moveTo(s * 5, r * 0.32);
      ctx.lineTo(s * r * 0.46, r * 0.32);
      ctx.lineTo(s * r * 0.46, 0.12 * r);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * 1. Qin Imperial Black Silk Brocade (玄衣织锦 - 十二章纹与秦夔龙菱格暗纹)
 */
function createImperialBlackBrocade() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Deep 玄黑 charcoal-obsidian silk base
  ctx.fillStyle = '#0f1014';
  ctx.fillRect(0, 0, size, size);

  // Subtle woven silk twill threads & dark indigo-crimson warp sheen
  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  const heightField = new Float32Array(size * size);
  const roughField = new Float32Array(size * size);
  const metalField = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      // Fine silk jacquard twill weave
      const twill = Math.sin((x * 1.5 + y * 0.75) * 0.9) * 0.5 + 0.5;
      const crossWeave = Math.sin((x * 0.4 - y * 1.6) * 1.1) * 0.5 + 0.5;
      // Subtle woven diamond lattice in dark silk
      const lozX = Math.abs(((x % 64) - 32) / 32);
      const lozY = Math.abs(((y % 64) - 32) / 32);
      const lozenge = 1.0 - Math.min(1, Math.abs(lozX + lozY - 1.0) * 9.0);
      const noise = fbmTileable(u, v, 12, 4, 211);

      const baseLum = 13 + twill * 5 + crossWeave * 3 + lozenge * 9 + noise * 5;
      const idx = (y * size + x) * 4;
      d[idx] = Math.round(baseLum * 1.04);
      d[idx + 1] = Math.round(baseLum * 0.98);
      d[idx + 2] = Math.round(baseLum * 1.12);
      d[idx + 3] = 255;

      const p = y * size + x;
      heightField[p] = twill * 0.16 + lozenge * 0.28 + noise * 0.08;
      roughField[p] = 0.52 - lozenge * 0.12 + twill * 0.08;
      metalField[p] = 0.04;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Overlay Gold & Cinnabar Embroidered Qin Lozenge Grid + Twelve Imperial Symbols
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = size;
  maskCanvas.height = size;
  const mctx = maskCanvas.getContext('2d');
  mctx.fillStyle = '#000';
  mctx.fillRect(0, 0, size, size);

  const step = 256;
  for (let gy = 0; gy <= size; gy += step) {
    for (let gx = 0; gx <= size; gx += step) {
      // Interlocking Qin geometric diamond frames in muted dark crimson & bronze-gold
      ctx.strokeStyle = 'rgba(138, 36, 26, 0.65)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 118);
      ctx.lineTo(gx + 118, gy);
      ctx.lineTo(gx, gy + 118);
      ctx.lineTo(gx - 118, gy);
      ctx.closePath();
      ctx.stroke();

      ctx.strokeStyle = 'rgba(212, 168, 79, 0.78)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(gx, gy - 108);
      ctx.lineTo(gx + 108, gy);
      ctx.lineTo(gx, gy + 108);
      ctx.lineTo(gx - 108, gy);
      ctx.closePath();
      ctx.stroke();

      mctx.strokeStyle = '#fff';
      mctx.lineWidth = 4;
      mctx.beginPath();
      mctx.moveTo(gx, gy - 112);
      mctx.lineTo(gx + 112, gy);
      mctx.lineTo(gx, gy + 112);
      mctx.lineTo(gx - 112, gy);
      mctx.closePath();
      mctx.stroke();

      const variant = Math.floor(gx / step) + Math.floor(gy / step) * 2;
      drawTwelveSymbolMedallion(ctx, gx, gy, 44, variant);
      drawTwelveSymbolMedallion(mctx, gx, gy, 44, variant);

      drawQinCloudScroll(ctx, gx + step * 0.5, gy + step * 0.5, 1.15, '#cfa24a', 2.4);
      drawQinCloudScroll(mctx, gx + step * 0.5, gy + step * 0.5, 1.15, '#ffffff', 3.0);
    }
  }

  // Bake embroidery height, low roughness & gold metallic response
  const maskData = mctx.getImageData(0, 0, size, size).data;
  for (let i = 0; i < size * size; i++) {
    const emb = maskData[i * 4] / 255;
    if (emb > 0.05) {
      const threadRipple = Math.sin((i % size) * 1.9) * 0.08;
      heightField[i] = Math.min(1, heightField[i] + emb * 0.55 + threadRipple);
      roughField[i] = roughField[i] * (1 - emb) + 0.24 * emb;
      metalField[i] = metalField[i] * (1 - emb) + 0.85 * emb;
    }
  }

  return {
    map: canvasToTexture(canvas, true, 2, 2),
    normalMap: heightToNormalTexture(heightField, size, size, 2.8, 2, 2),
    roughnessMap: scalarFieldToDataTexture(roughField, size, size, 2, 2),
    metalnessMap: scalarFieldToDataTexture(metalField, size, size, 2, 2),
  };
}

/**
 * 2. Qin Imperial Crimson & Gold Collar / Hem Brocade (纁朱金绣夔龙云雷缘边)
 */
function createImperialCrimsonBorder() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#6b1412';
  ctx.fillRect(0, 0, size, size);

  const heightField = new Float32Array(size * size);
  const roughField = new Float32Array(size * size);
  const metalField = new Float32Array(size * size);

  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const weave = Math.sin(x * 1.4) * Math.cos(y * 1.4) * 0.5 + 0.5;
      const n = fbmTileable(u, v, 10, 4, 307);
      const idx = (y * size + x) * 4;
      d[idx] = Math.min(255, Math.round(108 + weave * 20 + n * 18));
      d[idx + 1] = Math.min(255, Math.round(18 + weave * 6 + n * 5));
      d[idx + 2] = Math.min(255, Math.round(16 + weave * 5 + n * 5));
      d[idx + 3] = 255;

      const p = y * size + x;
      heightField[p] = weave * 0.2 + n * 0.1;
      roughField[p] = 0.46 + weave * 0.08;
      metalField[p] = 0.05;
    }
  }
  ctx.putImageData(img, 0, 0);

  const mCanvas = document.createElement('canvas');
  mCanvas.width = size;
  mCanvas.height = size;
  const mctx = mCanvas.getContext('2d');
  mctx.fillStyle = '#000';
  mctx.fillRect(0, 0, size, size);

  // Gold Qin Meander / Fret Borders (回纹 + 夔龙纹)
  const drawFretBand = (targetCtx, yBase, color) => {
    targetCtx.strokeStyle = color;
    targetCtx.lineWidth = 3.2;
    for (let x = 0; x < size; x += 32) {
      targetCtx.beginPath();
      targetCtx.moveTo(x, yBase + 22);
      targetCtx.lineTo(x, yBase);
      targetCtx.lineTo(x + 24, yBase);
      targetCtx.lineTo(x + 24, yBase + 16);
      targetCtx.lineTo(x + 8, yBase + 16);
      targetCtx.lineTo(x + 8, yBase + 8);
      targetCtx.lineTo(x + 16, yBase + 8);
      targetCtx.stroke();
    }
  };

  for (const yb of [20, 236, 468]) {
    drawFretBand(ctx, yb, '#e5bd62');
    drawFretBand(mctx, yb, '#ffffff');
  }

  for (let y = 128; y < size; y += 256) {
    for (let x = 64; x < size; x += 128) {
      drawQinCloudScroll(ctx, x, y, 1.1, '#ecc76e', 2.8);
      drawQinCloudScroll(mctx, x, y, 1.1, '#ffffff', 3.2);
    }
  }

  const mData = mctx.getImageData(0, 0, size, size).data;
  for (let i = 0; i < size * size; i++) {
    const emb = mData[i * 4] / 255;
    if (emb > 0.05) {
      heightField[i] = Math.min(1, heightField[i] + emb * 0.6);
      roughField[i] = 0.22 * emb + roughField[i] * (1 - emb);
      metalField[i] = 0.88 * emb + metalField[i] * (1 - emb);
    }
  }

  return {
    map: canvasToTexture(canvas, true, 2, 2),
    normalMap: heightToNormalTexture(heightField, size, size, 2.6, 2, 2),
    roughnessMap: scalarFieldToDataTexture(roughField, size, size, 2, 2),
    metalnessMap: scalarFieldToDataTexture(metalField, size, size, 2, 2),
  };
}

/**
 * 3. Realistic Craniofacial Human Skin Texture for Qin Shi Huang (非几何化写实肤色与毛孔微肌理)
 * Spherical UV mapping aligned with sculptEmperorHead (+Z face front -> u = 0.5, v = 0.5)
 */
function createEmperorSkinTextures() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const heightField = new Float32Array(size * size);
  const roughField = new Float32Array(size * size);

  // Base warm natural East Asian imperial complexion
  ctx.fillStyle = '#c99c78';
  ctx.fillRect(0, 0, size, size);

  const img = ctx.getImageData(0, 0, size, size);
  const d = img.data;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;
      const pores = fbmTileable(u, v, 64, 3, 509);
      const mottling = fbmTileable(u, v, 14, 4, 613);
      const microCrease = tileableValueNoise(u, v, 128, 96, 701);

      let r = 200 + (mottling - 0.5) * 16 + (pores - 0.5) * 6;
      let g = 152 + (mottling - 0.5) * 13 + (pores - 0.5) * 5;
      let b = 117 + (mottling - 0.5) * 11 + (pores - 0.5) * 4;

      // Subtle anatomical facial vascular zones around front UV (u ~ 0.5, v ~ 0.42..0.68)
      // Note: Canvas y=0 is top (v_uv = 1.0 in Three.js SphereGeometry)
      const uvV = 1.0 - v;
      const du = u - 0.5;

      // Cheek & nasal warmth
      const cheekDistL = Math.hypot((du + 0.075) * 1.4, (uvV - 0.49) * 1.8);
      const cheekDistR = Math.hypot((du - 0.075) * 1.4, (uvV - 0.49) * 1.8);
      const noseTipDist = Math.hypot(du * 2.5, (uvV - 0.475) * 2.2);
      const blush =
        Math.exp(-cheekDistL * cheekDistL * 95) * 0.45 +
        Math.exp(-cheekDistR * cheekDistR * 95) * 0.45 +
        Math.exp(-noseTipDist * noseTipDist * 140) * 0.4;

      r += blush * 20;
      g -= blush * 5;
      b -= blush * 6;

      // Eye socket / periorbital natural shadow depth
      const eyeDistL = Math.hypot((du + 0.056) * 2.1, (uvV - 0.555) * 2.8);
      const eyeDistR = Math.hypot((du - 0.056) * 2.1, (uvV - 0.555) * 2.8);
      const eyeShade = Math.exp(-eyeDistL * eyeDistL * 150) + Math.exp(-eyeDistR * eyeDistR * 150);
      r -= eyeShade * 24;
      g -= eyeShade * 22;
      b -= eyeShade * 18;

      // Natural lip vermilion tone around mouth zone (du ~ 0, uvV ~ 0.395)
      const lipDist = Math.hypot(du * 2.3, (uvV - 0.396) * 5.2);
      const lipFactor = Math.exp(-lipDist * lipDist * 130);
      r = r * (1 - lipFactor * 0.65) + 162 * (lipFactor * 0.65);
      g = g * (1 - lipFactor * 0.65) + 86 * (lipFactor * 0.65);
      b = b * (1 - lipFactor * 0.65) + 78 * (lipFactor * 0.65);

      // Subtle masculine jawline/chin beard follicle shadow
      const jawFollicle =
        Math.exp(-Math.pow((uvV - 0.35) * 4.2, 2)) * Math.exp(-Math.pow(du * 3.0, 2));
      r -= jawFollicle * 14;
      g -= jawFollicle * 11;
      b -= jawFollicle * 8;

      const idx = (y * size + x) * 4;
      d[idx] = Math.max(0, Math.min(255, Math.round(r)));
      d[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      d[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      d[idx + 3] = 255;

      const p = y * size + x;
      heightField[p] = pores * 0.45 + microCrease * 0.35 + mottling * 0.2;
      // Slightly oilier forehead/nose bridge (lower roughness ~0.38), softer matte cheeks (~0.56)
      const tZone =
        Math.exp(-Math.pow(du * 4.5, 2)) * Math.exp(-Math.pow((uvV - 0.55) * 3.0, 2));
      roughField[p] = Math.max(0.32, Math.min(0.66, 0.54 - tZone * 0.16 - lipFactor * 0.14 + (pores - 0.5) * 0.08));
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: canvasToTexture(canvas, true, 1, 1),
    normalMap: heightToNormalTexture(heightField, size, size, 1.15, 1, 1),
    roughnessMap: scalarFieldToDataTexture(roughField, size, size, 1, 1),
  };
}

/**
 * 4. Weathered Cheap Fiberglass / Blow-Molded Kiddie Ride Plastic (劣质做旧塑料与褪色贴纸)
 */
function createWeatheredPlasticSuite() {
  const size = 1024;

  const makePlasticVariant = (baseHex, sunFadeHex, seedOffset, withStickers = false) => {
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const baseCol = new THREE.Color(baseHex);
    const fadeCol = new THREE.Color(sunFadeHex);

    const heightField = new Float32Array(size * size);
    const roughField = new Float32Array(size * size);

    const img = ctx.createImageData(size, size);
    const d = img.data;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;

        // Cheap fiberglass / blow-molded orange-peel dimples
        const orangePeel = fbmTileable(u, v, 36, 3, 811 + seedOffset);
        // Sun-bleaching & dirty grime accumulation in lower/crevice zones
        const uvFade = fbmTileable(u, v, 5, 4, 919 + seedOffset);
        const grimePatch = fbmTileable(u, v, 9, 5, 1031 + seedOffset);
        const bottomGrime = Math.pow(Math.max(0, v - 0.45) / 0.55, 1.7) * grimePatch;

        // Mold parting seam line running along u = 0.5
        const seam = Math.exp(-Math.pow((u - 0.5) * 180, 2));

        const c = baseCol.clone().lerp(fadeCol, uvFade * 0.55);
        // Yellowing aging tint
        c.r = Math.min(1, c.r + uvFade * 0.05);
        c.g = Math.min(1, c.g + uvFade * 0.035);
        c.b = Math.max(0, c.b - uvFade * 0.04);

        // Dirty gray-brown oxidation & street dust smudges
        const dirt = Math.max(0, grimePatch - 0.56) * 0.65 + bottomGrime * 0.48;
        c.lerp(new THREE.Color('#4a4236'), Math.min(0.65, dirt));

        const idx = (y * size + x) * 4;
        d[idx] = Math.round(c.r * 255);
        d[idx + 1] = Math.round(c.g * 255);
        d[idx + 2] = Math.round(c.b * 255);
        d[idx + 3] = 255;

        const p = y * size + x;
        heightField[p] = orangePeel * 0.35 + seam * 0.45 - dirt * 0.15;
        // Cheap glossy gelcoat scuffed into dull chalky patches
        roughField[p] = Math.min(0.88, Math.max(0.16, 0.24 + dirt * 0.58 + (orangePeel - 0.5) * 0.12));
      }
    }
    ctx.putImageData(img, 0, 0);

    // Scratches, shoe scuffs & peeling nostalgic 2000s stickers
    const rng = mulberry32(4099 + seedOffset);
    for (let i = 0; i < 140; i++) {
      const sx = rng() * size;
      const sy = rng() * size;
      const len = 8 + rng() * 48;
      const ang = (rng() - 0.5) * 1.4;
      ctx.strokeStyle = rng() > 0.4 ? 'rgba(245,242,230,0.32)' : 'rgba(65,58,48,0.28)';
      ctx.lineWidth = 0.8 + rng() * 1.8;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len);
      ctx.stroke();
    }

    if (withStickers) {
      const drawWornSticker = (cx, cy, w, h, rot, bg, borderCol, title, sub) => {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(rot);

        // Peeling white paper backing corner
        ctx.fillStyle = '#dcd7c9';
        ctx.fillRect(-w / 2 - 2, -h / 2 - 2, w + 4, h + 4);

        // Faded CMYK sticker ink
        ctx.fillStyle = bg;
        ctx.fillRect(-w / 2, -h / 2, w, h);

        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 4;
        ctx.strokeRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10);

        ctx.fillStyle = '#fff8dc';
        ctx.font = 'bold 34px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(title, 0, -10);

        ctx.fillStyle = '#ffe66d';
        ctx.font = 'bold 20px "PingFang SC", "Microsoft YaHei", sans-serif';
        ctx.fillText(sub, 0, 22);

        // Torn/peeled corner revealing adhesive grime
        ctx.fillStyle = '#cfc7b4';
        ctx.beginPath();
        ctx.moveTo(w / 2 - 26, -h / 2);
        ctx.lineTo(w / 2, -h / 2);
        ctx.lineTo(w / 2, -h / 2 + 26);
        ctx.closePath();
        ctx.fill();

        // Scratches across sticker
        ctx.strokeStyle = 'rgba(235,230,218,0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-w * 0.35, -h * 0.3);
        ctx.lineTo(w * 0.2, h * 0.35);
        ctx.stroke();
        ctx.restore();
      };

      drawWornSticker(175, 512, 220, 92, Math.PI / 2 - 0.04, '#d94b64', '#ffd84d', '喜羊羊号', '★ 快乐摇摇车 ★');
      drawWornSticker(849, 512, 220, 92, -Math.PI / 2 + 0.03, '#3b8ec2', '#ffd84d', '每次一元', '儿童乘玩 · 大人陪同');

      // Half-torn street mini-sticker ("牛皮癣" faded remnant for authentic Chinese 2000s realism)
      ctx.save();
      ctx.translate(512, 740);
      ctx.rotate(0.08);
      ctx.fillStyle = 'rgba(226, 220, 206, 0.78)';
      ctx.beginPath();
      ctx.moveTo(-58, -22);
      ctx.lineTo(48, -20);
      ctx.lineTo(35, 16);
      ctx.lineTo(-42, 22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(60, 62, 68, 0.52)';
      ctx.font = 'bold 14px monospace';
      ctx.fillText('维修电话 138****', -46, 2);
      ctx.restore();
    }

    return {
      map: canvasToTexture(canvas, true, 1, 1),
      normalMap: heightToNormalTexture(heightField, size, size, 1.45, 1, 1),
      roughnessMap: scalarFieldToDataTexture(roughField, size, size, 1, 1),
    };
  };

  const creamWoolPlastic = makePlasticVariant('#efe9d5', '#dfd2ad', 0, false);
  const skyBlueBodyPlastic = makePlasticVariant('#6ab4dc', '#90bfd1', 37, true);
  const pastelPinkBase = makePlasticVariant('#d97896', '#c997a3', 73, false);
  const redSeatPlastic = makePlasticVariant('#cf4430', '#df7859', 115, false);
  const hornPlastic = makePlasticVariant('#d49b4b', '#b87f34', 163, false);

  return {
    creamWoolPlastic,
    skyBlueBodyPlastic,
    pastelPinkBase,
    redSeatPlastic,
    hornPlastic,
  };
}

/**
 * 5. Qin Palace Dark Chiselled Stone Floor with Damp Reflections (咸阳宫潮湿黑青秦砖)
 */
function createQinFloorStone() {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  const heightField = new Float32Array(size * size);
  const roughField = new Float32Array(size * size);

  const img = ctx.createImageData(size, size);
  const d = img.data;

  const tilesX = 4;
  const tilesY = 4;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const v = y / size;

      const row = Math.floor(v * tilesY);
      const staggerU = (u + (row % 2) * 0.5 / tilesX) % 1.0;
      const col = Math.floor(staggerU * tilesX);

      const localX = (staggerU * tilesX) - col;
      const localY = (v * tilesY) - row;

      // Recessed mortar bevels
      const edgeX = Math.min(localX, 1 - localX);
      const edgeY = Math.min(localY, 1 - localY);
      const edge = Math.min(edgeX, edgeY);
      const mortar = smoothstep(Math.min(1, edge / 0.032));

      const tileTone = (hash2D(col, row, 991) - 0.5) * 10;
      const grain = fbmTileable(u, v, 24, 5, 1201);
      const chisel = Math.sin((localX * 42 + grain * 4) * Math.PI) * 0.04;
      // Liminal damp floor sheen puddles (Chinese Dreamcore humid underground/palace feel)
      const dampNoise = fbmTileable(u, v, 4, 4, 1453);
      const isDamp = smoothstep(Math.max(0, Math.min(1, (dampNoise - 0.44) / 0.24)));

      let base = (24 + tileTone + grain * 16) * (0.45 + 0.55 * mortar);
      // Damp stone appears darker and richer
      base *= 1.0 - isDamp * 0.28;

      const idx = (y * size + x) * 4;
      d[idx] = Math.max(6, Math.min(255, Math.round(base * 0.94)));
      d[idx + 1] = Math.max(7, Math.min(255, Math.round(base * 1.0)));
      d[idx + 2] = Math.max(9, Math.min(255, Math.round(base * 1.1)));
      d[idx + 3] = 255;

      const p = y * size + x;
      heightField[p] = mortar * (0.72 + grain * 0.22 + chisel);
      // Damp patches drop roughness down to 0.12 so rainbow LEDs mirror softly on the floor!
      const dryRough = 0.58 + grain * 0.18 + (1 - mortar) * 0.25;
      roughField[p] = dryRough * (1 - isDamp) + 0.12 * isDamp;
    }
  }
  ctx.putImageData(img, 0, 0);

  return {
    map: canvasToTexture(canvas, true, 10, 10),
    normalMap: heightToNormalTexture(heightField, size, size, 3.2, 10, 10),
    roughnessMap: scalarFieldToDataTexture(roughField, size, size, 10, 10),
  };
}

/**
 * 6. Qin Black-Lacquer & Gold Coiled-Dragon Throne Screen + Stone Dragon Ramp
 */
function createQinDragonScreenAndRamp() {
  // A) Black-Lacquer & Gold-Inlaid Coiled Dragon Screen Panel (黑漆描金蟠龙屏风)
  const w = 512;
  const h = 1024;
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = w;
  screenCanvas.height = h;
  const sctx = screenCanvas.getContext('2d');

  sctx.fillStyle = '#09090c';
  sctx.fillRect(0, 0, w, h);

  // Subtle cinnabar-black lacquer depth gradient
  const grad = sctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, 'rgba(48, 12, 12, 0.35)');
  grad.addColorStop(0.5, 'rgba(10, 10, 14, 0.1)');
  grad.addColorStop(1, 'rgba(38, 10, 10, 0.4)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, w, h);

  const screenMask = document.createElement('canvas');
  screenMask.width = w;
  screenMask.height = h;
  const smctx = screenMask.getContext('2d');
  smctx.fillStyle = '#000';
  smctx.fillRect(0, 0, w, h);

  const drawScreenPanelArt = (targetCtx, goldPrimary, redAccent) => {
    // Outer double Qin geometric frame
    targetCtx.strokeStyle = goldPrimary;
    targetCtx.lineWidth = 6;
    targetCtx.strokeRect(22, 22, w - 44, h - 44);
    targetCtx.strokeStyle = redAccent;
    targetCtx.lineWidth = 3;
    targetCtx.strokeRect(36, 36, w - 72, h - 72);

    // Ascending S-curve Qin Coiled Dragon Spine
    targetCtx.strokeStyle = goldPrimary;
    targetCtx.lineWidth = 14;
    targetCtx.lineCap = 'round';
    targetCtx.beginPath();
    targetCtx.moveTo(w * 0.5, h * 0.86);
    targetCtx.bezierCurveTo(w * 0.12, h * 0.72, w * 0.88, h * 0.56, w * 0.48, h * 0.42);
    targetCtx.bezierCurveTo(w * 0.14, h * 0.30, w * 0.82, h * 0.20, w * 0.5, h * 0.14);
    targetCtx.stroke();

    // Inner crimson dragon dorsal line
    targetCtx.strokeStyle = redAccent;
    targetCtx.lineWidth = 4;
    targetCtx.stroke();

    //Surrounding archaic cloud scrolls
    for (let cy = 150; cy <= 880; cy += 145) {
      drawQinCloudScroll(targetCtx, w * 0.26, cy, 1.35, goldPrimary, 3.0);
      drawQinCloudScroll(targetCtx, w * 0.74, cy + 55, 1.35, goldPrimary, 3.0);
    }

    // Top solar pearl / bi-disc emblem
    targetCtx.strokeStyle = goldPrimary;
    targetCtx.lineWidth = 5;
    targetCtx.beginPath();
    targetCtx.arc(w * 0.5, 110, 34, 0, Math.PI * 2);
    targetCtx.stroke();
  };

  drawScreenPanelArt(sctx, '#e2b857', '#9e281e');
  drawScreenPanelArt(smctx, '#ffffff', '#b0b0b0');

  const sHeight = new Float32Array(w * h);
  const sRough = new Float32Array(w * h);
  const sMetal = new Float32Array(w * h);
  const smData = smctx.getImageData(0, 0, w, h).data;
  for (let i = 0; i < w * h; i++) {
    const g = smData[i * 4] / 255;
    sHeight[i] = g * 0.65;
    // Mirror-polished black lacquer (~0.14) with satin gold inlay (~0.24)
    sRough[i] = 0.15 * (1 - g) + 0.25 * g;
    sMetal[i] = 0.06 * (1 - g) + 0.92 * g;
  }

  // B) Carved Stone Imperial Dragon Ramp (御道螭龙石陛浮雕)
  const rSize = 512;
  const rampCanvas = document.createElement('canvas');
  rampCanvas.width = rSize;
  rampCanvas.height = rSize;
  const rctx = rampCanvas.getContext('2d');
  rctx.fillStyle = '#25282e';
  rctx.fillRect(0, 0, rSize, rSize);

  const rHeight = new Float32Array(rSize * rSize);
  const rMask = document.createElement('canvas');
  rMask.width = rSize;
  rMask.height = rSize;
  const rmctx = rMask.getContext('2d');
  rmctx.fillStyle = '#202020';
  rmctx.fillRect(0, 0, rSize, rSize);

  rmctx.strokeStyle = '#d8d8d8';
  rmctx.lineWidth = 10;
  rmctx.strokeRect(20, 20, rSize - 40, rSize - 40);
  for (let y = 90; y < rSize - 60; y += 110) {
    drawQinCloudScroll(rmctx, rSize * 0.5, y, 2.2, '#f0f0f0', 4.2);
    drawQinCloudScroll(rctx, rSize * 0.5, y, 2.2, '#3a3f48', 4.2);
  }
  const rmData = rmctx.getImageData(0, 0, rSize, rSize).data;
  for (let i = 0; i < rSize * rSize; i++) {
    const u = (i % rSize) / rSize;
    const v = Math.floor(i / rSize) / rSize;
    const stoneN = fbmTileable(u, v, 18, 4, 1777);
    rHeight[i] = (rmData[i * 4] / 255) * 0.75 + stoneN * 0.25;
  }

  return {
    screen: {
      map: canvasToTexture(screenCanvas, true, 1, 1),
      normalMap: heightToNormalTexture(sHeight, w, h, 2.6, 1, 1),
      roughnessMap: scalarFieldToDataTexture(sRough, w, h, 1, 1),
      metalnessMap: scalarFieldToDataTexture(sMetal, w, h, 1, 1),
    },
    stoneRamp: {
      map: canvasToTexture(rampCanvas, true, 1, 2),
      normalMap: heightToNormalTexture(rHeight, rSize, rSize, 4.2, 1, 2),
    },
  };
}

/**
 * 7. Oxidized Qin Bronze & Cinnabar Column Lacquer & Small-Seal Silk Banner
 */
function createPalaceDetailMaterials() {
  // A) Oxidized Qin Bronze with Taotie/Kui relief & turquoise patina
  const bSize = 512;
  const bCanvas = document.createElement('canvas');
  bCanvas.width = bSize;
  bCanvas.height = bSize;
  const bctx = bCanvas.getContext('2d');

  const bHeight = new Float32Array(bSize * bSize);
  const bRough = new Float32Array(bSize * bSize);
  const bMetal = new Float32Array(bSize * bSize);

  const patMask = document.createElement('canvas');
  patMask.width = bSize;
  patMask.height = bSize;
  const pctx = patMask.getContext('2d');
  pctx.fillStyle = '#000';
  pctx.fillRect(0, 0, bSize, bSize);
  for (let y = 64; y < bSize; y += 128) {
    for (let x = 64; x < bSize; x += 128) {
      drawQinCloudScroll(pctx, x, y, 1.15, '#fff', 3.4);
    }
  }
  const pData = pctx.getImageData(0, 0, bSize, bSize).data;
  const bImg = bctx.createImageData(bSize, bSize);
  const bd = bImg.data;

  for (let i = 0; i < bSize * bSize; i++) {
    const u = (i % bSize) / bSize;
    const v = Math.floor(i / bSize) / bSize;
    const n = fbmTileable(u, v, 16, 4, 2003);
    const relief = pData[i * 4] / 255;
    // Verdigris patina collects in recessed areas around relief
    const patina = Math.max(0, (1 - relief) * (n - 0.52) * 2.2);

    const baseCol = new THREE.Color('#4a3b24').lerp(new THREE.Color('#b68f46'), relief * 0.78);
    baseCol.lerp(new THREE.Color('#2f6d5d'), Math.min(0.7, patina));

    const idx = i * 4;
    bd[idx] = Math.round(baseCol.r * 255);
    bd[idx + 1] = Math.round(baseCol.g * 255);
    bd[idx + 2] = Math.round(baseCol.b * 255);
    bd[idx + 3] = 255;

    bHeight[i] = relief * 0.7 + n * 0.2;
    bRough[i] = Math.min(0.85, 0.28 + (1 - relief) * 0.22 + patina * 0.42);
    bMetal[i] = Math.max(0.2, 0.88 - patina * 0.65);
  }
  bctx.putImageData(bImg, 0, 0);

  // B) Cinnabar-Red Lacquered Palace Column (朱漆大柱纹理)
  const cSize = 512;
  const cCanvas = document.createElement('canvas');
  cCanvas.width = cSize;
  cCanvas.height = cSize;
  const cctx = cCanvas.getContext('2d');
  const cImg = cctx.createImageData(cSize, cSize);
  const cd = cImg.data;
  const cRough = new Float32Array(cSize * cSize);
  const cHeight = new Float32Array(cSize * cSize);

  for (let y = 0; y < cSize; y++) {
    for (let x = 0; x < cSize; x++) {
      const u = x / cSize;
      const v = y / cSize;
      const woodGrain = fbmTileable(u * 3.0, v * 0.5, 16, 4, 2311);
      const dampBase = Math.pow(Math.max(0, v - 0.72) / 0.28, 1.8);
      const col = new THREE.Color('#6e1714').lerp(new THREE.Color('#89201a'), woodGrain);
      col.lerp(new THREE.Color('#181110'), dampBase * 0.65);

      const idx = (y * cSize + x) * 4;
      cd[idx] = Math.round(col.r * 255);
      cd[idx + 1] = Math.round(col.g * 255);
      cd[idx + 2] = Math.round(col.b * 255);
      cd[idx + 3] = 255;

      const p = y * cSize + x;
      cHeight[p] = woodGrain * 0.35;
      cRough[p] = 0.2 + woodGrain * 0.14 + dampBase * 0.25;
    }
  }
  cctx.putImageData(cImg, 0, 0);

  // C) Qin Small Seal Script Ceremonial Silk Banner (玄色秦小篆旌旗)
  const bw = 256;
  const bh = 1024;
  const banCanvas = document.createElement('canvas');
  banCanvas.width = bw;
  banCanvas.height = bh;
  const bnctx = banCanvas.getContext('2d');
  bnctx.fillStyle = '#111116';
  bnctx.fillRect(0, 0, bw, bh);

  // Crimson & gold borders
  bnctx.fillStyle = '#6e1614';
  bnctx.fillRect(0, 0, 26, bh);
  bnctx.fillRect(bw - 26, 0, 26, bh);
  bnctx.strokeStyle = '#d4aa50';
  bnctx.lineWidth = 3;
  bnctx.strokeRect(28, 24, bw - 56, bh - 48);

  // Stylized elongated Qin Small-Seal calligraphic glyphs (小篆铁线笔意)
  bnctx.strokeStyle = '#dec078';
  bnctx.lineWidth = 4.2;
  bnctx.lineCap = 'round';
  const sealCenters = [170, 340, 510, 680, 850];
  sealCenters.forEach((cy, idx) => {
    bnctx.save();
    bnctx.translate(bw / 2, cy);
    // Symmetrical vertical elongated seal-script structure
    bnctx.beginPath();
    bnctx.moveTo(0, -56);
    bnctx.lineTo(0, 56);
    bnctx.moveTo(-36, -42);
    bnctx.bezierCurveTo(-36, -64, 36, -64, 36, -42);
    bnctx.lineTo(36, 18);
    bnctx.bezierCurveTo(36, 48, 12, 54, 18, 62);
    bnctx.moveTo(-36, -42);
    bnctx.lineTo(-36, 18);
    bnctx.bezierCurveTo(-36, 48, -12, 54, -18, 62);
    bnctx.moveTo(-28, -14 + (idx % 2) * 8);
    bnctx.lineTo(28, -14 + (idx % 2) * 8);
    bnctx.moveTo(-24, 14);
    bnctx.bezierCurveTo(-10, 4, 10, 4, 24, 14);
    bnctx.stroke();
    bnctx.restore();
  });

  return {
    bronze: {
      map: canvasToTexture(bCanvas, true, 2, 2),
      normalMap: heightToNormalTexture(bHeight, bSize, bSize, 3.0, 2, 2),
      roughnessMap: scalarFieldToDataTexture(bRough, bSize, bSize, 2, 2),
      metalnessMap: scalarFieldToDataTexture(bMetal, bSize, bSize, 2, 2),
    },
    columnLacquer: {
      map: canvasToTexture(cCanvas, true, 1, 2),
      normalMap: heightToNormalTexture(cHeight, cSize, cSize, 1.2, 1, 2),
      roughnessMap: scalarFieldToDataTexture(cRough, cSize, cSize, 1, 2),
    },
    bannerMap: canvasToTexture(banCanvas, true, 1, 1),
  };
}

/**
 * 8. Equirectangular Float HDR Environment Map for Both Real-Time IBL & GPU Path Tracer
 * Simulates cavernous Xianyang Palace gloom + eerie teal clerestory windows + warm bronze firelight
 */
function createDreamcoreEnvironmentHDR() {
  const width = 512;
  const height = 256;
  const data = new Float32Array(width * height * 4);

  for (let y = 0; y < height; y++) {
    const v = y / (height - 1);
    // Equirectangular: v=1 is zenith (+Y), v=0 is nadir (-Y) in FloatType DataTexture
    const theta = (1.0 - v) * Math.PI;
    const cosTheta = Math.cos(theta);
    const sinTheta = Math.sin(theta);

    for (let x = 0; x < width; x++) {
      const u = x / width;
      const phi = u * Math.PI * 2.0;

      // Ambient dark teal-indigo palace atmosphere
      let r = 0.035;
      let g = 0.048;
      let b = 0.068;

      // Upper coffered ceiling bounce vs damp floor bounce
      if (cosTheta > 0) {
        r += 0.025 * cosTheta;
        g += 0.035 * cosTheta;
        b += 0.055 * cosTheta;
      } else {
        r += 0.015 * -cosTheta;
        g += 0.018 * -cosTheta;
        b += 0.024 * -cosTheta;
      }

      // Clerestory window glow bands (cool misty Chinese Dreamcore overcast twilight)
      const elevWindow = Math.exp(-Math.pow((cosTheta - 0.42) * 5.5, 2));
      const sideWindows = Math.pow(Math.abs(Math.sin(phi * 2.0)), 6.0);
      const windowGlow = elevWindow * sideWindows * 2.4;
      r += windowGlow * 0.48;
      g += windowGlow * 0.72;
      b += windowGlow * 0.98;

      // Warm bronze lamp ambient hotspots
      const warmSpot1 =
        Math.exp(-Math.pow((cosTheta - 0.12) * 6.0, 2)) *
        Math.exp(-Math.pow(Math.sin((phi - 1.1) * 0.5) * 4.5, 2));
      const warmSpot2 =
        Math.exp(-Math.pow((cosTheta - 0.12) * 6.0, 2)) *
        Math.exp(-Math.pow(Math.sin((phi - 5.18) * 0.5) * 4.5, 2));
      const warm = (warmSpot1 + warmSpot2) * 1.8;
      r += warm * 1.35;
      g += warm * 0.72;
      b += warm * 0.25;

      // Subtle dreamcore magenta-cyan bounce near horizon front
      const frontRim =
        Math.exp(-Math.pow((cosTheta - 0.05) * 7.0, 2)) *
        Math.exp(-Math.pow(Math.sin((phi - Math.PI) * 0.5) * 4.0, 2));
      r += frontRim * 0.45;
      g += frontRim * 0.22;
      b += frontRim * 0.55;

      const idx = (y * width + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = 1.0;
    }
  }

  const envTex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat, THREE.FloatType);
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  envTex.magFilter = THREE.LinearFilter;
  envTex.minFilter = THREE.LinearFilter;
  envTex.needsUpdate = true;
  return envTex;
}

/**
 * Dynamic 7-Segment Coin-Timer Canvas Texture ("01" / "88" LED readout)
 */
export function createCoinTimerDisplay() {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  function update(text = '88') {
    ctx.fillStyle = '#120304';
    ctx.fillRect(0, 0, 128, 64);

    // Dim ghost segments
    ctx.fillStyle = '#32080a';
    ctx.font = 'bold 44px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('88', 64, 34);

    // Bright red glowing LED digits
    ctx.shadowColor = '#ff2a1a';
    ctx.shadowBlur = 10;
    ctx.fillStyle = '#ff3b28';
    ctx.fillText(String(text).padStart(2, '0'), 64, 34);
    ctx.shadowBlur = 0;
    tex.needsUpdate = true;
  }

  update('08');
  return { texture: tex, update };
}

export function createPBRTextureLibrary() {
  const imperialBlackBrocade = createImperialBlackBrocade();
  const imperialCrimsonBorder = createImperialCrimsonBorder();
  const emperorSkin = createEmperorSkinTextures();
  const plastics = createWeatheredPlasticSuite();
  const qinFloorStone = createQinFloorStone();
  const screenAndRamp = createQinDragonScreenAndRamp();
  const palaceDetails = createPalaceDetailMaterials();
  const envMap = createDreamcoreEnvironmentHDR();

  return {
    imperialBlackBrocade,
    imperialCrimsonBorder,
    emperorSkin,
    plastics,
    qinFloorStone,
    dragonScreen: screenAndRamp.screen,
    stoneRamp: screenAndRamp.stoneRamp,
    bronze: palaceDetails.bronze,
    columnLacquer: palaceDetails.columnLacquer,
    bannerMap: palaceDetails.bannerMap,
    envMap,
  };
}
