import * as THREE from 'three';

function gauss(x, sigma) {
  const t = x / sigma;
  return Math.exp(-t * t);
}

function gauss2(dx, dy, sx, sy) {
  return Math.exp(-((dx * dx) / (sx * sx) + (dy * dy) / (sy * sy)));
}

function smoothstepRange(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Generates realistic radially-fibrous dark amber-brown East Asian iris + sclera canvas texture
 */
function createRealisticEyeballTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  // Warm off-white human sclera with subtle vascularity near edges
  ctx.fillStyle = '#ebe5dc';
  ctx.fillRect(0, 0, size, size);

  // SphereGeometry rotated so +Z is front (u=0.5, v=0.5 -> canvas center 128, 128)
  const cx = 128;
  const cy = 128;

  const scleraGrad = ctx.createRadialGradient(cx, cy, 26, cx, cy, 95);
  scleraGrad.addColorStop(0, '#f3efe8');
  scleraGrad.addColorStop(0.65, '#e7dfd4');
  scleraGrad.addColorStop(1, '#cfb9b0');
  ctx.fillStyle = scleraGrad;
  ctx.fillRect(0, 0, size, size);

  // Dark limbal ring
  const irisR = 32;
  ctx.fillStyle = '#1d120c';
  ctx.beginPath();
  ctx.arc(cx, cy, irisR, 0, Math.PI * 2);
  ctx.fill();

  // Deep imperial amber-chestnut iris gradient
  const irisGrad = ctx.createRadialGradient(cx, cy, 8, cx, cy, irisR - 3);
  irisGrad.addColorStop(0, '#2a180f');
  irisGrad.addColorStop(0.55, '#4c2c19');
  irisGrad.addColorStop(1, '#20120a');
  ctx.fillStyle = irisGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, irisR - 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Fine radial iris stroma fibers
  ctx.strokeStyle = 'rgba(130, 82, 44, 0.35)';
  ctx.lineWidth = 1.0;
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11);
    ctx.lineTo(cx + Math.cos(a) * (irisR - 4), cy + Math.sin(a) * (irisR - 4));
    ctx.stroke();
  }

  // Deep black pupil
  ctx.fillStyle = '#050507';
  ctx.beginPath();
  ctx.arc(cx, cy, 12.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * HIGH-PRECISION NON-GEOMETRIC CRANIOFACIAL MESH SCULPTING (解剖学高精度秦始皇面部与颈部雕刻)
 * Over 20,000 vertices with continuous anatomical displacement fields + Laplacian relaxation.
 * Zero boxy/geometric primitives on the face!
 */
function sculptEmperorHeadGeometry() {
  const wSegs = 160;
  const hSegs = 128;
  const baseR = 0.106;
  const geo = new THREE.SphereGeometry(baseR, wSegs, hSegs);
  // Align UV (0.5, 0.5) cleanly to +Z (front of face) and seam to -Z (back of skull)
  geo.rotateY(-Math.PI / 2);

  const pos = geo.attributes.position;
  const count = pos.count;
  const v = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(pos, i);

    // Normalized spherical coordinates in [-1, 1]
    const nx = v.x / baseR;
    const ny = v.y / baseR;
    const nz = v.z / baseR;
    const absX = Math.abs(nx);
    const frontMask = smoothstepRange(-0.15, 0.45, nz);

    // 1. Overall Cranial & Facial Proportions (Northern Chinese Imperial Visage)
    // Elongate vertical head height slightly, narrow temples, deepen cranium front-to-back
    let x = v.x * 0.86;
    let y = v.y * 1.16;
    let z = v.z * 1.04;

    // Flatten back of skull slightly & narrow temporal fossa (太阳穴微收)
    const templeHollow = gauss2(absX - 0.78, ny - 0.22, 0.28, 0.26) * smoothstepRange(-0.1, 0.6, nz);
    x -= Math.sign(x) * templeHollow * 0.008;

    // 2. Seamless Anatomical Neck Extrusion from Lower Skull/Submental Region
    if (ny < -0.52) {
      const neckT = smoothstepRange(-0.52, -0.98, ny);
      const targetNeckR = 0.058;
      const angleXZ = Math.atan2(x, z - 0.012);
      const neckX = Math.sin(angleXZ) * targetNeckR * 0.94;
      const neckZ = Math.cos(angleXZ) * targetNeckR * 1.02 - 0.014;
      x = x * (1 - neckT) + neckX * neckT;
      z = z * (1 - neckT) + neckZ * neckT;
      y -= neckT * 0.068;

      // Sternocleidomastoid & Adam's apple (喉结与胸锁乳突肌)
      const adamsApple = gauss2(nx, ny + 0.84, 0.16, 0.09) * Math.max(0, nz);
      z += adamsApple * 0.0065;
    }

    // 3. Strong Masculine Jawline (下颌角), Chin Eminence (下巴颏隆突) & Cheekbones (颧骨)
    if (frontMask > 0.01) {
      // Prominent Zygomatic Arch & Malar Cheekbones (威严高颧骨)
      const malar = gauss2(absX - 0.52, ny - 0.04, 0.26, 0.2) * frontMask;
      x += Math.sign(x) * malar * 0.0095;
      z += malar * 0.0085;

      // Strong Gonial Jaw Angle (方阔下颌角)
      const jawAngle = gauss2(absX - 0.56, ny + 0.44, 0.24, 0.22) * smoothstepRange(-0.2, 0.5, nz);
      x += Math.sign(x) * jawAngle * 0.0085;
      y -= jawAngle * 0.004;

      // Sub-cheek buccal contour (颊部微收，凸显骨相立体感)
      const buccal = gauss2(absX - 0.48, ny + 0.24, 0.2, 0.18) * frontMask;
      x -= Math.sign(x) * buccal * 0.0042;
      z -= buccal * 0.003;

      // Dignified Projecting Chin (饱满方圆下颌颏)
      const chin = gauss2(nx, ny + 0.62, 0.24, 0.16) * frontMask;
      z += chin * 0.0135;
      y -= chin * 0.004;

      // Mentolabial Sulcus (下唇下方颏唇沟)
      const mentoSulcus = gauss2(nx, ny + 0.50, 0.22, 0.055) * frontMask;
      z -= mentoSulcus * 0.0045;

      // 4. Commanding Superciliary Brow Ridge (眉弓) & Glabellar Furrow (帝王威严眉心折痕)
      const browArchY = 0.28 + (absX - 0.15) * 0.11; // Slanted upward sword-brow bone!
      const browRidge = gauss2(absX - 0.34, ny - browArchY, 0.28, 0.085) * frontMask;
      z += browRidge * 0.0115;
      y += browRidge * 0.002;

      const glabella = gauss2(nx, ny - 0.27, 0.12, 0.08) * frontMask;
      z += glabella * 0.0075;
      // Subtle vertical frown creases (双川字微纹)
      const frownCrease = gauss2(absX - 0.055, ny - 0.28, 0.022, 0.075) * frontMask;
      z -= frownCrease * 0.0028;

      // 5. Recessed Orbital Eye Sockets & Sculpted Phoenix Eyelids (眼窝凹陷与丹凤眼上下眼睑)
      // Tilted palpebral axis: inner canthus at (0.19, 0.165), outer canthus at (0.49, 0.205)
      const eyeCenterX = 0.335;
      const eyeTilt = (absX - eyeCenterX) * 0.14;
      const eyeCenterY = 0.175 + eyeTilt;
      const dxEye = absX - eyeCenterX;
      const dyEye = ny - eyeCenterY;

      // Deep orbital socket recess so 3D eyeball sits naturally INSIDE the face
      const socket = gauss2(dxEye, dyEye, 0.165, 0.095) * frontMask;
      z -= socket * 0.0165;

      // Upper epicanthic / eyelid fold cushion (上眼睑褶与眉下肌理)
      const upperLidFold = gauss2(dxEye, dyEye - 0.046, 0.155, 0.026) * frontMask;
      z += upperLidFold * 0.0068;

      // Lower eyelid orbicularis roll (卧蚕/下睑缘) + subtle mature tear trough (眼袋微纹)
      const lowerLidRoll = gauss2(dxEye, dyEye + 0.038, 0.145, 0.022) * frontMask;
      z += lowerLidRoll * 0.0048;
      const tearTrough = gauss2(dxEye + 0.02, dyEye + 0.078, 0.15, 0.024) * frontMask;
      z -= tearTrough * 0.0026;

      // Deeper palpebral slit opening right across the center of the eye so eyeball corneas emerge cleanly!
      const slitMask = gauss2(dxEye, dyEye, 0.115, 0.024) * frontMask;
      z -= slitMask * 0.012;

      // 6. Sculpted Imperial Nose (山根、高挺鼻梁、饱满鼻准、两侧鼻翼与鼻孔凹陷)
      // Nasion root dip (山根微收)
      const nasion = gauss2(nx, ny - 0.19, 0.09, 0.055) * frontMask;
      z += nasion * 0.006;

      // Dorsum bridge (高直鼻梁 from ny = 0.18 down to -0.10)
      const bridgeYMask = smoothstepRange(0.22, 0.14, ny) * smoothstepRange(-0.16, -0.02, ny);
      const bridgeWidth = 0.068 + Math.max(0, 0.14 - ny) * 0.11;
      const nasalBridge = gauss(nx, bridgeWidth) * bridgeYMask * frontMask;
      z += nasalBridge * 0.0245;

      // Rounded Fleshy Nasal Tip (悬胆鼻准, ny ~ -0.115)
      const nasalTip = gauss2(nx, ny + 0.115, 0.088, 0.075) * frontMask;
      z += nasalTip * 0.0285;
      y -= nasalTip * 0.0035;

      // Left & Right Alar Wings (饱满鼻翼) + Alar-facial groove
      const alar = gauss2(absX - 0.115, ny + 0.135, 0.058, 0.055) * frontMask;
      z += alar * 0.0155;
      x += Math.sign(x) * alar * 0.0042;

      const alarGroove = gauss2(absX - 0.172, ny + 0.13, 0.025, 0.055) * frontMask;
      z -= alarGroove * 0.0038;

      // Recessed Nostril Cavities underneath nose (鼻孔自然内凹)
      const nostril = gauss2(absX - 0.068, ny + 0.168, 0.036, 0.022) * frontMask;
      z -= nostril * 0.0085;
      y += nostril * 0.0045;

      // 7. Philtrum (人中沟), Nasolabial Folds (法令纹) & Sculpted Lips (上下唇、唇峰、口裂)
      // Concave Philtrum & flanking ridges
      const philtrumGroove = gauss2(nx, ny + 0.245, 0.036, 0.055) * frontMask;
      z -= philtrumGroove * 0.0032;
      const philtrumRidge = gauss2(absX - 0.048, ny + 0.245, 0.022, 0.055) * frontMask;
      z += philtrumRidge * 0.0038;

      // Dignified Nasolabial Folds (威严法令纹 curving from alar wing to outside mouth corner)
      const foldLineX = 0.155 + Math.max(0, -ny - 0.14) * 0.42;
      const foldMaskY = smoothstepRange(-0.11, -0.16, ny) * smoothstepRange(-0.44, -0.34, ny);
      const nasolabial = gauss(absX - foldLineX, 0.028) * foldMaskY * frontMask;
      z -= nasolabial * 0.0038;
      // Subtle cheek pad overhang just lateral to nasolabial fold
      const nasoPad = gauss(absX - (foldLineX + 0.038), 0.04) * foldMaskY * frontMask;
      z += nasoPad * 0.0032;

      // Upper Lip with Cupid's Bow (上唇与M形唇峰, ny ~ -0.325)
      const cupidsDip = gauss(nx, 0.04) * 0.008;
      const upperLipY = -0.325 - cupidsDip;
      const upperLip = gauss2(nx, ny - upperLipY, 0.195, 0.036) * frontMask;
      z += upperLip * 0.0135;

      // Central Tubercle (上唇珠)
      const tubercle = gauss2(nx, ny + 0.342, 0.055, 0.024) * frontMask;
      z += tubercle * 0.0042;

      // Solemn Closed Mouth Fissure Crease & Tucked Oral Commissures (口裂与嘴角微收)
      const mouthLineY = -0.362 - absX * absX * 0.06;
      const oralSlit = gauss2(nx, ny - mouthLineY, 0.205, 0.014) * frontMask;
      z -= oralSlit * 0.0078;

      const mouthCorner = gauss2(absX - 0.205, ny + 0.368, 0.035, 0.028) * frontMask;
      z -= mouthCorner * 0.0048;

      // Full Sculpted Lower Lip (饱满下唇, ny ~ -0.402)
      const lowerLip = gauss2(nx, ny + 0.402, 0.175, 0.038) * frontMask;
      z += lowerLip * 0.0142;
    }

    pos.setXYZ(i, x, y, z);
  }

  // Gentle 1-pass Laplacian relaxation on interior grid rows to ensure silky-smooth organic skin transitions
  const rowStride = wSegs + 1;
  const temp = new Float32Array(pos.array.length);
  temp.set(pos.array);
  const relaxAlpha = 0.22;

  for (let iy = 2; iy < hSegs - 2; iy++) {
    for (let ix = 0; ix <= wSegs; ix++) {
      const idx = iy * rowStride + ix;
      const ixL = ix === 0 ? wSegs - 1 : ix - 1;
      const ixR = ix === wSegs ? 1 : ix + 1;

      const iUp = (iy - 1) * rowStride + ix;
      const iDn = (iy + 1) * rowStride + ix;
      const iLf = iy * rowStride + ixL;
      const iRt = iy * rowStride + ixR;

      for (let c = 0; c < 3; c++) {
        const avg = (temp[iUp * 3 + c] + temp[iDn * 3 + c] + temp[iLf * 3 + c] + temp[iRt * 3 + c]) * 0.25;
        pos.array[idx * 3 + c] = temp[idx * 3 + c] * (1 - relaxAlpha) + avg * relaxAlpha;
      }
    }
  }

  // Copy seam column (ix = wSegs) exact positions from ix = 0 so normals have zero seam
  for (let iy = 0; iy <= hSegs; iy++) {
    const i0 = iy * rowStride;
    const iEnd = iy * rowStride + wSegs;
    pos.setXYZ(iEnd, pos.getX(i0), pos.getY(i0), pos.getZ(i0));
  }

  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts an anatomical human ear (写实耳廓：耳轮、对耳轮、耳窝与饱满帝王垂珠大耳垂)
 */
function buildSculptedEarGeometry(side = 1) {
  const geo = new THREE.SphereGeometry(0.032, 32, 28);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const nx = v.x / 0.032;
    const ny = v.y / 0.032;
    const nz = v.z / 0.032;

    // Flatten into ear pinna shell, taller vertically with auspicious long earlobe (帝王垂珠耳)
    let x = v.x * 0.34;
    let y = v.y * (ny < 0 ? 1.28 : 1.08);
    let z = v.z * 0.68;

    // Outer C-shaped helix rim ridge (耳轮隆起)
    const radial = Math.hypot(ny * 0.85, nz);
    const helix = gauss(radial - 0.82, 0.18) * (side * nx > 0 ? 1 : 0.3);
    x += side * helix * 0.0055;

    // Concave concha bowl (耳甲腔凹陷)
    const concha = gauss2(ny + 0.05, nz + 0.08, 0.42, 0.38) * (side * nx > 0 ? 1 : 0);
    x -= side * concha * 0.0075;

    // Plump lower earlobe (饱满耳垂)
    const lobe = gauss2(ny + 0.82, nz - 0.05, 0.32, 0.35);
    x += side * lobe * 0.0035;
    z += lobe * 0.003;

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Generates tapered organic hair lock geometry along a 3D spline (非几何化单缕毛发建模)
 */
function buildTaperedHairStrandGeometry(points, baseRadius = 0.0032, segs = 14) {
  const curve = new THREE.CatmullRomCurve3(points);
  const radialSegs = 6;
  const frames = curve.computeFrenetFrames(segs, false);
  const positions = [];
  const indices = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];
    // Smooth root-to-tip taper
    const r = baseRadius * Math.sin(Math.min(1, t * 4.5) * Math.PI * 0.5) * Math.pow(1.0 - t, 0.78) + 0.00025;

    for (let j = 0; j <= radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      positions.push(
        pt.x + r * (cos * N.x + sin * B.x),
        pt.y + r * (cos * N.y + sin * B.y),
        pt.z + r * (cos * N.z + sin * B.z)
      );
    }
  }

  const stride = radialSegs + 1;
  for (let i = 0; i < segs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j;
      const b = (i + 1) * stride + j;
      const c = (i + 1) * stride + (j + 1);
      const d = i * stride + (j + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Merges an array of non-UV BufferGeometries into one single draw call for maximum performance
 */
function mergeSimpleGeometries(geometries) {
  let totalVerts = 0;
  let totalIndices = 0;
  for (const g of geometries) {
    totalVerts += g.attributes.position.count;
    totalIndices += g.index.count;
  }
  const positions = new Float32Array(totalVerts * 3);
  const normals = new Float32Array(totalVerts * 3);
  const indices = new Uint32Array(totalIndices);

  let vOffset = 0;
  let iOffset = 0;
  for (const g of geometries) {
    positions.set(g.attributes.position.array, vOffset * 3);
    normals.set(g.attributes.normal.array, vOffset * 3);
    const idxArr = g.index.array;
    for (let k = 0; k < idxArr.length; k++) {
      indices[iOffset + k] = idxArr[k] + vOffset;
    }
    vOffset += g.attributes.position.count;
    iOffset += idxArr.length;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  // Dummy UV so WebGLPathTracer attribute packer always finds valid UVs!
  merged.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(totalVerts * 2), 2));
  merged.setIndex(new THREE.BufferAttribute(indices, 1));
  return merged;
}

/**
 * Builds Draped Qin Imperial Wide Sleeve (垂胡广袖高模曲面 - 含重力垂坠袖袋与丝绸衣褶)
 */
function buildDrapedGuangxiuSleeveGeometry(shoulderPt, elbowPt, wristPt, side = 1) {
  const armCurve = new THREE.CatmullRomCurve3([shoulderPt, elbowPt, wristPt]);
  const uSegs = 48; // Along arm
  const vSegs = 40; // Around circumference
  const frames = armCurve.computeFrenetFrames(uSegs, false);

  const positions = [];
  const uvs = [];
  const indices = [];

  const worldDown = new THREE.Vector3(0, -1, 0);

  for (let iu = 0; iu <= uSegs; iu++) {
    const t = iu / uSegs; // 0 = shoulder, 1 = cuff near wrist
    const center = armCurve.getPointAt(t);
    const T = frames.tangents[iu];

    // Construct stable local cross-section basis where -localUp points toward gravity!
    const sideVec = new THREE.Vector3().crossVectors(T, worldDown);
    if (sideVec.lengthSq() < 1e-4) sideVec.set(1, 0, 0);
    sideVec.normalize();
    const downVec = new THREE.Vector3().crossVectors(sideVec, T).normalize();
    if (downVec.y > 0) downVec.negate();

    // Classic Qin Guangxiu profile: expands into a deep majestic hanging pouch (垂胡) around forearm, narrows slightly at cuff opening
    const baseR = 0.082 + Math.sin(t * Math.PI * 0.78) * 0.048;
    const pouchDrop = Math.pow(Math.sin(Math.min(1, t * 1.08) * Math.PI * 0.82), 1.35) * 0.26;

    for (let iv = 0; iv <= vSegs; iv++) {
      const tv = iv / vSegs;
      const theta = tv * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta); // sin > 0 points along downVec (hanging downward!)

      // Multi-harmonic silk drapery pleats & elbow crease harmonics
      const pleat =
        Math.sin(theta * 7 + t * 5.0 * side) * 0.0075 * t +
        Math.cos(theta * 12 - t * 8.0) * 0.0038 * Math.sin(t * Math.PI);

      const rx = (baseR + pleat) * 0.92;
      const ry = sin > 0 ? baseR + pouchDrop + pleat * 1.6 : (baseR + pleat) * 0.88;

      const px = center.x + sideVec.x * (cos * rx) + downVec.x * (sin * ry);
      const py = center.y + sideVec.y * (cos * rx) + downVec.y * (sin * ry);
      const pz = center.z + sideVec.z * (cos * rx) + downVec.z * (sin * ry);

      positions.push(px, py, pz);
      uvs.push(tv * 1.5, t * 1.5);
    }
  }

  const stride = vSegs + 1;
  for (let iu = 0; iu < uSegs; iu++) {
    for (let iv = 0; iv < vSegs; iv++) {
      const a = iu * stride + iv;
      const b = (iu + 1) * stride + iv;
      const c = (iu + 1) * stride + (iv + 1);
      const d = iu * stride + (iv + 1);
      indices.push(a, b, d, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds Sculpted Seated Imperial Lower Skirt (纁裳褶裙 — 自然覆盖座椅与双膝并垂落摇摇车两侧)
 */
function buildSeatedDrapedSkirtGeometry() {
  const vSegs = 44; // Waist (0) -> Knees/Sides -> Hem (1)
  const uSegs = 64; // Around hips
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let iv = 0; iv <= vSegs; iv++) {
    const t = iv / vSegs; // 0 at waist (y=0.14), 1 at lower hem (y=-0.20)
    for (let iu = 0; iu <= uSegs; iu++) {
      const tu = iu / uSegs;
      const phi = tu * Math.PI * 2; // 0 = +Z front, PI/2 = +X left, PI = -Z back

      const cosP = Math.cos(phi); // +1 front, -1 back
      const sinP = Math.sin(phi); // ±1 left/right

      // Base elliptical waist expanding over seated thighs & knees
      let rx = 0.165 + t * 0.155;
      let rz = 0.135 + (cosP > 0 ? Math.sin(t * Math.PI * 0.65) * 0.34 : t * 0.08);
      let y = 0.14 - t * 0.36;

      // Two seated thigh/knee domes pushing cloth up and forward at ±28 deg from front (+Z)
      if (cosP > 0.15) {
        const kneeL = gauss(phi - 0.44, 0.34);
        const kneeR = gauss(phi - (Math.PI * 2 - 0.44), 0.34);
        const kneeLift = (kneeL + kneeR) * Math.sin(Math.min(1, t * 1.45) * Math.PI);
        y += kneeLift * 0.095;
        rz += (kneeL + kneeR) * smoothstepRange(0.15, 0.72, t) * 0.085;
        // Natural dip of heavy silk between the two knees!
        const centerValley = gauss(Math.sin(phi * 0.5), 0.18) * cosP * t;
        y -= centerValley * 0.045;
      }

      // Crisp Qin ceremonial skirt pleats (裳幅十二片褶裥)
      const pleat = Math.sin(phi * 16.0) * 0.0085 * smoothstepRange(0.1, 0.9, t);
      rx += pleat;
      rz += pleat;

      const x = sinP * rx;
      const z = cosP * rz;

      positions.push(x, y, z);
      uvs.push(tu * 3.0, t * 1.5);
    }
  }

  const stride = uSegs + 1;
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu;
      const b = (iv + 1) * stride + iu;
      const c = (iv + 1) * stride + (iu + 1);
      const d = iv * stride + (iu + 1);
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds an articulated, organic 5-finger imperial hand gripping the steering wheel rim
 * Includesjade thumb ring (翠玉扳指) on right hand!
 */
function buildSculptedGrippingHand(skinMat, jadeMat, side = 1) {
  const hand = new THREE.Group();

  // Organic contoured palm + metacarpal knuckles
  const palmGeo = new THREE.SphereGeometry(0.042, 24, 20);
  palmGeo.scale(0.95, 0.42, 1.15);
  const palm = new THREE.Mesh(palmGeo, skinMat);
  palm.castShadow = true;
  hand.add(palm);

  // 4 curled fingers wrapping securely around the toy steering wheel rim
  const fingerLengths = [0.046, 0.052, 0.049, 0.04];
  const fingerX = [-0.026, -0.009, 0.009, 0.026];
  for (let f = 0; f < 4; f++) {
    const fx = fingerX[f] * side;
    const len = fingerLengths[f];
    const fCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(fx, 0.004, 0.036),
      new THREE.Vector3(fx * 0.96, 0.008, 0.036 + len * 0.48),
      new THREE.Vector3(fx * 0.92, -0.014, 0.036 + len * 0.62),
      new THREE.Vector3(fx * 0.9, -0.032, 0.032 + len * 0.25),
    ]);
    const fGeo = new THREE.TubeGeometry(fCurve, 14, 0.0076 - f * 0.0004, 10, false);
    const fMesh = new THREE.Mesh(fGeo, skinMat);
    fMesh.castShadow = true;
    hand.add(fMesh);
  }

  // Opposing curled thumb + Jade Archer's Thumb Ring (秦代帝王玉韘/扳指) on right hand
  const thumbCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-side * 0.032, -0.004, 0.005),
    new THREE.Vector3(-side * 0.044, -0.012, 0.028),
    new THREE.Vector3(-side * 0.032, -0.024, 0.046),
  ]);
  const thumbMesh = new THREE.Mesh(new THREE.TubeGeometry(thumbCurve, 12, 0.0092, 10, false), skinMat);
  thumbMesh.castShadow = true;
  hand.add(thumbMesh);

  if (side === 1) {
    const jadeRing = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0125, 0.014, 18, 1, false), jadeMat);
    jadeRing.position.set(-0.04, -0.01, 0.022);
    jadeRing.rotation.x = Math.PI / 2.4;
    jadeRing.rotation.z = 0.35;
    hand.add(jadeRing);
  }

  return hand;
}

/**
 * Builds Qin Imperial Upturned Double-Soled Shoe (秦制金丝玄色翘头舄)
 */
function buildQinImperialShoe(blackBrocadeMat, crimsonBorderMat, goldMat) {
  const shoe = new THREE.Group();

  // Double platform wooden/felt sole (复底舄)
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.024, 0.23), crimsonBorderMat);
  sole.position.set(0, 0.012, 0.03);
  sole.castShadow = true;
  shoe.add(sole);

  // Vamp upper
  const vampGeo = new THREE.SphereGeometry(0.052, 24, 18);
  vampGeo.scale(0.94, 0.65, 2.05);
  const vamp = new THREE.Mesh(vampGeo, blackBrocadeMat);
  vamp.position.set(0, 0.038, 0.025);
  vamp.castShadow = true;
  shoe.add(vamp);

  // Iconic Qin/Han Square Twin-Cloud Upturned Toe Crest (双云翘头履尖)
  const toeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, 0.125),
    new THREE.Vector3(0, 0.042, 0.155),
    new THREE.Vector3(0, 0.082, 0.162),
  ]);
  const toeUp = new THREE.Mesh(new THREE.TubeGeometry(toeCurve, 14, 0.032, 10, false), crimsonBorderMat);
  toeUp.scale.set(1.25, 1.0, 0.55);
  toeUp.castShadow = true;
  shoe.add(toeUp);

  const toeGoldCrest = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.032, 0.014), goldMat);
  toeGoldCrest.position.set(0, 0.082, 0.158);
  toeGoldCrest.rotation.x = -0.18;
  shoe.add(toeGoldCrest);

  return shoe;
}

/**
 * Builds Hanging Multi-Piece Qin Jade Pendant Assembly (双组玉佩：珩、璜、琚、瑀、冲牙)
 */
function buildJadePendantAssembly(whiteJadeMat, greenJadeMat, goldMat) {
  const pivot = new THREE.Group();

  const silkCordMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#8c1d19'),
    roughness: 0.6,
  });

  // Top Bi-disc (白玉璧)
  const biDisc = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.0085, 14, 28), whiteJadeMat);
  biDisc.position.y = -0.045;
  biDisc.rotation.y = Math.PI / 2;
  pivot.add(biDisc);

  // Arched Jade Heng crossbar (玉珩)
  const heng = new THREE.Mesh(
    new THREE.TorusGeometry(0.044, 0.007, 12, 24, Math.PI * 0.78),
    greenJadeMat
  );
  heng.position.y = -0.105;
  heng.rotation.y = Math.PI / 2;
  heng.rotation.z = Math.PI * 0.11;
  pivot.add(heng);

  // Three hanging silk tassels with jade beads & bottom crescent Chong-ya (冲牙)
  for (const zOff of [-0.032, 0, 0.032]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.22, 8), silkCordMat);
    cord.position.set(0, -0.11, zOff);
    pivot.add(cord);

    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.008, 12, 12), zOff === 0 ? goldMat : whiteJadeMat);
    bead.position.set(0, -0.165, zOff);
    pivot.add(bead);
  }

  const chongYa = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.006, 10, 20, Math.PI * 0.85),
    whiteJadeMat
  );
  chongYa.position.y = -0.225;
  chongYa.rotation.y = Math.PI / 2;
  chongYa.rotation.z = -Math.PI * 0.92;
  pivot.add(chongYa);

  return pivot;
}

/**
 * Builds the Iconic Extra-Long Qin Imperial Bronze Sword in Black-Gold Lacquered Scabbard (秦王定秦长剑)
 */
function buildQinImperialSword(blackLacquerMat, goldMat, whiteJadeMat, crimsonMat) {
  const sword = new THREE.Group();

  // Long tapered octagonal-profile lacquered scabbard (~0.98m)
  const scabbard = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.052, 0.84), blackLacquerMat);
  scabbard.position.z = -0.16;
  scabbard.castShadow = true;
  sword.add(scabbard);

  // Gold filigree bands & chape (玉珌 / 金鞘饰)
  for (const sz of [-0.54, -0.28, 0.06, 0.24]) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.058, 0.028), goldMat);
    band.position.z = sz;
    sword.add(band);
  }

  // Carved White Nephrite Jade Scabbard Slide (玉璏) on outer face
  const jadeSlide = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.028, 0.095), whiteJadeMat);
  jadeSlide.position.set(-0.018, 0.008, 0.08);
  sword.add(jadeSlide);

  // Jade Sword Guard (玉剑格)
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.086, 0.024), whiteJadeMat);
  guard.position.z = 0.275;
  sword.add(guard);

  // Silk-cord wrapped hilt (丝缑剑茎) + Double rings + Round Jade Pommel (玉剑首)
  const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.016, 0.19, 16), crimsonMat);
  hilt.rotation.x = Math.PI / 2;
  hilt.position.z = 0.38;
  sword.add(hilt);

  for (const rz of [0.335, 0.415]) {
    const hiltRing = new THREE.Mesh(new THREE.TorusGeometry(0.017, 0.004, 10, 20), goldMat);
    hiltRing.position.z = rz;
    sword.add(hiltRing);
  }

  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 0.018, 24), whiteJadeMat);
  pommel.rotation.x = Math.PI / 2;
  pommel.position.z = 0.482;
  sword.add(pommel);

  return sword;
}

/**
 * Main Factory: Creates Realistic Qin Shi Huang Seated on the Kiddie Ride with Full Articulated Hierarchy
 */
export function createQinShiHuang(textures, anchors) {
  const emperorRoot = new THREE.Group();
  emperorRoot.position.copy(anchors.seatTopLocal);

  // =========================================================
  // MATERIALS
  // =========================================================
  const skinMat = new THREE.MeshPhysicalMaterial({
    map: textures.emperorSkin.map,
    normalMap: textures.emperorSkin.normalMap,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughnessMap: textures.emperorSkin.roughnessMap,
    roughness: 0.64,
    metalness: 0.0,
    sheen: 0.32,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color('#e8997e'),
  });

  const blackBrocadeMat = new THREE.MeshPhysicalMaterial({
    map: textures.imperialBlackBrocade.map,
    normalMap: textures.imperialBlackBrocade.normalMap,
    normalScale: new THREE.Vector2(0.68, 0.68),
    roughnessMap: textures.imperialBlackBrocade.roughnessMap,
    metalnessMap: textures.imperialBlackBrocade.metalnessMap,
    roughness: 0.68,
    metalness: 0.24,
    sheen: 0.35,
    sheenRoughness: 0.55,
    sheenColor: new THREE.Color('#2c2d3a'),
    side: THREE.DoubleSide,
  });

  const crimsonBorderMat = new THREE.MeshPhysicalMaterial({
    map: textures.imperialCrimsonBorder.map,
    normalMap: textures.imperialCrimsonBorder.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: textures.imperialCrimsonBorder.roughnessMap,
    metalnessMap: textures.imperialCrimsonBorder.metalnessMap,
    roughness: 0.46,
    metalness: 0.42,
    sheen: 0.5,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color('#b8382c'),
    side: THREE.DoubleSide,
  });

  const innerWhiteSilkMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e2dcd0'),
    roughness: 0.45,
    metalness: 0.02,
  });

  const hairMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#131215'),
    roughness: 0.36,
    metalness: 0.06,
    clearcoat: 0.28,
    clearcoatRoughness: 0.38,
  });

  const goldFiligreeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e5bb56'),
    roughness: 0.22,
    metalness: 0.95,
  });

  const crownBlackLacquerMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#0c0c10'),
    roughness: 0.18,
    metalness: 0.08,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  const crownCrimsonUnderMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#7d1614'),
    roughness: 0.26,
    metalness: 0.06,
    clearcoat: 0.65,
  });

  // Translucent Nephrite Jade & Carnelian Agate Materials (compatible with both Real-Time & Path Tracer!)
  const whiteJadeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e8efe4'),
    roughness: 0.16,
    metalness: 0.0,
    transmission: 0.48,
    thickness: 0.025,
    ior: 1.61,
    attenuationColor: new THREE.Color('#cfe3c8'),
    attenuationDistance: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.1,
  });

  const greenJadeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#3b8c66'),
    roughness: 0.18,
    metalness: 0.0,
    transmission: 0.45,
    thickness: 0.025,
    ior: 1.61,
    attenuationColor: new THREE.Color('#216b49'),
    attenuationDistance: 0.05,
    clearcoat: 0.85,
    clearcoatRoughness: 0.12,
  });

  const redAgateMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#c22e22'),
    roughness: 0.16,
    metalness: 0.0,
    transmission: 0.42,
    thickness: 0.02,
    ior: 1.54,
    clearcoat: 0.85,
  });

  // =========================================================
  // 1. LOWER BODY: DRAPED SKIRT (纁裳), FRONT APRON (蔽膝), SHOES (翘头舄), JADE PENDANTS & SWORD
  // =========================================================
  const pelvisGroup = new THREE.Group();
  emperorRoot.add(pelvisGroup);

  // Seated Draped Skirt spreading naturally across saddle & knees
  const skirtGeo = buildSeatedDrapedSkirtGeometry();
  const skirtMesh = new THREE.Mesh(skirtGeo, blackBrocadeMat);
  skirtMesh.castShadow = true;
  skirtMesh.receiveShadow = true;
  pelvisGroup.add(skirtMesh);

  // Lower crimson embroidered skirt hem band (纁色裳缘)
  const hemBandPts = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const rx = 0.32;
    const rz = 0.22 + (Math.cos(a) > 0 ? 0.25 : 0);
    hemBandPts.push(new THREE.Vector3(Math.sin(a) * rx, -0.21, Math.cos(a) * rz));
  }
  const hemTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hemBandPts, true), 64, 0.022, 10, true),
    crimsonBorderMat
  );
  pelvisGroup.add(hemTube);

  // Ceremonial Embroidered Front Apron (蔽膝 - draping over front between knees)
  const apronCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.14, 0.14),
    new THREE.Vector3(0, 0.05, 0.28),
    new THREE.Vector3(0, -0.08, 0.39),
    new THREE.Vector3(0, -0.24, 0.42),
  ]);
  const apronGeo = new THREE.TubeGeometry(apronCurve, 24, 0.085, 16, false);
  apronGeo.scale(1.35, 1.0, 0.22);
  const apronMesh = new THREE.Mesh(apronGeo, crimsonBorderMat);
  apronMesh.castShadow = true;
  pelvisGroup.add(apronMesh);

  // Lower Calves & Upturned Qin Imperial Shoes planted on the Kiddie Ride Footwells
  const seatOrigin = anchors.seatTopLocal;
  for (const [side, footTarget] of [
    [-1, anchors.leftFootLocal],
    [1, anchors.rightFootLocal],
  ]) {
    const relFoot = footTarget.clone().sub(seatOrigin);
    const shoe = buildQinImperialShoe(blackBrocadeMat, crimsonBorderMat, goldFiligreeMat);
    shoe.position.copy(relFoot);
    shoe.rotation.y = side * 0.14;
    pelvisGroup.add(shoe);

    // Lower silk trouser/leg column rising from ankle into draped skirt
    const shinCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(relFoot.x, relFoot.y + 0.04, relFoot.z + 0.01),
      new THREE.Vector3(side * 0.155, -0.02, 0.33),
      new THREE.Vector3(side * 0.135, 0.08, 0.24),
    ]);
    const shinMesh = new THREE.Mesh(
      new THREE.TubeGeometry(shinCurve, 16, 0.058, 14, false),
      crimsonBorderMat
    );
    shinMesh.castShadow = true;
    pelvisGroup.add(shinMesh);
  }

  // =========================================================
  // 2. SPINE / UPPER TORSO: XUANYI ROBE, CROSS-COLLAR (交领右衽), BELT HOOK, JADES & SWORD
  // =========================================================
  const spinePivot = new THREE.Group();
  spinePivot.position.set(0, 0.13, -0.02);
  pelvisGroup.add(spinePivot);

  // Sculpted Broad Imperial Torso (玄衣十二章织锦上衣)
  const torsoPts = [
    new THREE.Vector2(0.145, -0.03),
    new THREE.Vector2(0.152, 0.06),
    new THREE.Vector2(0.175, 0.22),
    new THREE.Vector2(0.205, 0.38),
    new THREE.Vector2(0.175, 0.47),
    new THREE.Vector2(0.085, 0.50),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 40);
  torsoGeo.scale(1.16, 1.0, 0.76);
  const torsoMesh = new THREE.Mesh(torsoGeo, blackBrocadeMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  spinePivot.add(torsoMesh);

  // Three-Layer Cross-Collar Right-Lapel (交领右衽：素白内领 + 朱红中单 + 金绣宽缘外襟)
  const innerWhiteCollarCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.072, 0.505, -0.02),
    new THREE.Vector3(-0.068, 0.455, 0.088),
    new THREE.Vector3(0.01, 0.34, 0.136),
    new THREE.Vector3(0.068, 0.455, 0.088),
    new THREE.Vector3(0.072, 0.505, -0.02),
  ]);
  spinePivot.add(
    new THREE.Mesh(new THREE.TubeGeometry(innerWhiteCollarCurve, 28, 0.015, 10, false), innerWhiteSilkMat)
  );

  // Left-over-right outer brocade cross-lapel (右衽大襟)
  const rightUnderLapel = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.088, 0.495, -0.01),
    new THREE.Vector3(0.082, 0.42, 0.108),
    new THREE.Vector3(-0.04, 0.26, 0.142),
  ]);
  const underLapelMesh = new THREE.Mesh(
    new THREE.TubeGeometry(rightUnderLapel, 24, 0.028, 12, false),
    crimsonBorderMat
  );
  underLapelMesh.scale.set(1.1, 1.0, 0.55);
  spinePivot.add(underLapelMesh);

  const leftOverRightLapel = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.092, 0.498, -0.02),
    new THREE.Vector3(-0.086, 0.42, 0.115),
    new THREE.Vector3(0.025, 0.285, 0.152),
    new THREE.Vector3(0.145, 0.12, 0.132),
    new THREE.Vector3(0.165, 0.01, 0.08),
  ]);
  const overLapelMesh = new THREE.Mesh(
    new THREE.TubeGeometry(leftOverRightLapel, 36, 0.032, 12, false),
    crimsonBorderMat
  );
  overLapelMesh.scale.set(1.15, 1.0, 0.55);
  overLapelMesh.castShadow = true;
  spinePivot.add(overLapelMesh);

  // Wide Imperial Silk Waist Sash (大带) + Gold-Inlaid Dragon Belt Hook (错金龙首带钩)
  const waistSash = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.158, 0.075, 36), crimsonBorderMat);
  waistSash.scale.set(1.15, 1.0, 0.79);
  waistSash.position.y = 0.035;
  waistSash.castShadow = true;
  spinePivot.add(waistSash);

  const goldBeltCord = new THREE.Mesh(new THREE.TorusGeometry(0.163, 0.009, 12, 36), goldFiligreeMat);
  goldBeltCord.rotation.x = Math.PI / 2;
  goldBeltCord.scale.set(1.15, 0.79, 1.0);
  goldBeltCord.position.y = 0.035;
  spinePivot.add(goldBeltCord);

  // Sculpted Dragon-Head Belt Hook Clasp at Center Waist
  const beltHookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.045, 0.035, 0.132),
    new THREE.Vector3(0.0, 0.042, 0.146),
    new THREE.Vector3(0.045, 0.035, 0.132),
  ]);
  const beltHook = new THREE.Mesh(
    new THREE.TubeGeometry(beltHookCurve, 16, 0.016, 12, false),
    goldFiligreeMat
  );
  spinePivot.add(beltHook);

  const beltJadeInlay = new THREE.Mesh(new THREE.SphereGeometry(0.016, 16, 14), whiteJadeMat);
  beltJadeInlay.scale.set(1.3, 0.9, 0.6);
  beltJadeInlay.position.set(0, 0.04, 0.152);
  spinePivot.add(beltJadeInlay);

  // Left & Right Hanging Jade Pendant Assemblies (双组玉佩)
  const jadePendants = [];
  for (const sx of [-1, 1]) {
    const pendant = buildJadePendantAssembly(whiteJadeMat, greenJadeMat, goldFiligreeMat);
    pendant.position.set(sx * 0.195, 0.02, 0.03);
    spinePivot.add(pendant);
    jadePendants.push({ group: pendant, side: sx });
  }

  // Iconic Extra-Long Qin Imperial Sword (定秦长剑) slung at Left Hip (+X anatomical left)
  const imperialSword = buildQinImperialSword(
    crownBlackLacquerMat,
    goldFiligreeMat,
    whiteJadeMat,
    crimsonBorderMat
  );
  imperialSword.position.set(0.225, 0.02, 0.04);
  imperialSword.rotation.x = 0.42; // Hilt angled forward-upward majestically!
  imperialSword.rotation.z = -0.16;
  imperialSword.rotation.y = 0.08;
  spinePivot.add(imperialSword);

  // =========================================================
  // 3. DRAPED WIDE GUANGXIU SLEEVES (垂胡广袖) & 5-FINGER HANDS GRIPPING STEERING WHEEL
  // =========================================================
  const spineWorldOffset = seatOrigin.clone().add(spinePivot.position);
  const sleeveGroups = [];

  for (const [side, gripLocal] of [
    [-1, anchors.rightGripLocal], // -X is Emperor's anatomical Right arm
    [1, anchors.leftGripLocal],   // +X is Emperor's anatomical Left arm
  ]) {
    const armHolder = new THREE.Group();
    spinePivot.add(armHolder);

    const shoulderPt = new THREE.Vector3(side * 0.21, 0.43, 0.01);
    const wristTarget = gripLocal.clone().sub(spineWorldOffset);
    // Natural bent elbow slightly outward & down
    const elbowPt = new THREE.Vector3(
      side * 0.265,
      0.23,
      (shoulderPt.z + wristTarget.z) * 0.46
    );
    const cuffEndPt = wristTarget.clone().lerp(elbowPt, 0.14);

    // Sculpted Draped Black Silk Guangxiu Sleeve
    const sleeveGeo = buildDrapedGuangxiuSleeveGeometry(shoulderPt, elbowPt, cuffEndPt, side);
    const sleeveMesh = new THREE.Mesh(sleeveGeo, blackBrocadeMat);
    sleeveMesh.castShadow = true;
    sleeveMesh.receiveShadow = true;
    armHolder.add(sleeveMesh);

    // Wide Crimson & Gold Embroidered Cuff Trim Band (祛袖锦缘)
    const cuffDir = new THREE.Vector3().subVectors(wristTarget, elbowPt).normalize();
    const cuffGroup = new THREE.Group();
    cuffGroup.position.copy(cuffEndPt);
    cuffGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cuffDir);

    // Draped oval cuff ring
    const cuffPts = [];
    for (let k = 0; k <= 32; k++) {
      const a = (k / 32) * Math.PI * 2;
      const rx = 0.088;
      const rz = Math.sin(a) > 0 ? 0.22 : 0.085;
      cuffPts.push(new THREE.Vector3(Math.cos(a) * rx, 0, Math.sin(a) * rz));
    }
    const cuffBorder = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cuffPts, true), 36, 0.02, 10, true),
      crimsonBorderMat
    );
    cuffBorder.position.y = -0.01;
    cuffGroup.add(cuffBorder);
    armHolder.add(cuffGroup);

    // Inner crimson forearm cuff sleeve + Sculpted 5-Finger Hand gripping the toy wheel!
    const wristSleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.048, 0.09, 16),
      crimsonBorderMat
    );
    wristSleeve.position.copy(cuffEndPt).lerp(wristTarget, 0.55);
    wristSleeve.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), cuffDir);
    armHolder.add(wristSleeve);

    const hand = buildSculptedGrippingHand(skinMat, greenJadeMat, -side);
    hand.position.copy(wristTarget);
    hand.rotation.x = 0.32;
    hand.rotation.y = -side * 0.28;
    hand.rotation.z = side * 0.38;
    armHolder.add(hand);

    sleeveGroups.push({ group: armHolder, side });
  }

  // =========================================================
  // 4. ORGANIC SCULPTED HEAD, EYES, FINE STRANDED FACIAL HAIR & 24-STRAND MIAN CROWN
  // =========================================================
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.56, 0.01);
  spinePivot.add(neckPivot);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.09, 0.01);
  neckPivot.add(headGroup);

  // A) High-Resolution Organic Craniofacial Sculpt Mesh
  const headGeo = sculptEmperorHeadGeometry();
  const headMesh = new THREE.Mesh(headGeo, skinMat);
  headMesh.castShadow = true;
  headMesh.receiveShadow = true;
  headGroup.add(headMesh);

  // B) Anatomical Sculpted Ears on Left & Right
  for (const sx of [-1, 1]) {
    const earGeo = buildSculptedEarGeometry(sx);
    const earMesh = new THREE.Mesh(earGeo, skinMat);
    earMesh.position.set(sx * 0.088, 0.008, -0.006);
    earMesh.rotation.y = -sx * 0.22;
    earMesh.rotation.z = -sx * 0.06;
    earMesh.castShadow = true;
    headGroup.add(earMesh);
  }

  // C) Realistic Wet Glossy Eyeballs recessed inside Sculpted Orbital Sockets!
  const eyeballTex = createRealisticEyeballTexture();
  const eyeballMat = new THREE.MeshPhysicalMaterial({
    map: eyeballTex,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    ior: 1.38,
  });

  for (const sx of [-1, 1]) {
    const eyeSphereGeo = new THREE.SphereGeometry(0.0152, 28, 24);
    eyeSphereGeo.rotateY(-Math.PI / 2); // Align iris (+Z) forward
    const eyeball = new THREE.Mesh(eyeSphereGeo, eyeballMat);
    eyeball.position.set(sx * 0.0355, 0.0205, 0.0825);
    // Subtle calm, focused imperial gaze straight ahead
    eyeball.rotation.y = -sx * 0.03;
    eyeball.rotation.x = 0.03;
    headGroup.add(eyeball);

    // Fine dark upper eyelash / lid-margin line hugging the sculpted upper eyelid crease
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.021, 0.0185, 0.094),
      new THREE.Vector3(sx * 0.035, 0.0245, 0.0985),
      new THREE.Vector3(sx * 0.050, 0.0235, 0.090),
    ]);
    const lashLine = new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 14, 0.0014, 6, false), hairMat);
    headGroup.add(lashLine);
  }

  // D) Non-Geometric Fine Stranded Facial Hair (斜飞剑眉 + 八字长须 + 三缕美髯)
  const staticHairGeos = [];
  const beardHairGeos = [];

  // 1) Sword Eyebrows (斜飞入鬓剑眉: 34 fine tapered hairs per side)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 34; i++) {
      const t = i / 33; // 0 = inner brow, 1 = outer sword tip
      const rootX = sx * (0.016 + t * 0.044);
      const rootY = 0.033 + t * 0.013 + Math.sin(t * Math.PI) * 0.0025;
      const rootZ = 0.104 - t * t * 0.018;
      const len = 0.012 + (1 - Math.abs(t - 0.6) * 0.7) * 0.006;

      const pts = [
        new THREE.Vector3(rootX, rootY - 0.0015, rootZ - 0.001),
        new THREE.Vector3(rootX + sx * len * 0.55, rootY + 0.0025, rootZ + 0.0022),
        new THREE.Vector3(rootX + sx * len, rootY + 0.0042 + t * 0.002, rootZ - 0.0015),
      ];
      staticHairGeos.push(buildTaperedHairStrandGeometry(pts, 0.0016, 8));
    }
  }

  // 2) Flowing Imperial Mustache (八字长须: 48 curved tapered locks sweeping past mouth corners)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 24; i++) {
      const t = i / 23; // 0 = near philtrum, 1 = outer upper lip
      const rx = sx * (0.005 + t * 0.024);
      const ry = -0.032 - t * 0.008;
      const rz = 0.108 - t * t * 0.012;
      const drop = 0.045 + t * 0.068;

      const pts = [
        new THREE.Vector3(rx, ry, rz - 0.002),
        new THREE.Vector3(rx + sx * (0.012 + t * 0.015), ry - 0.012, rz + 0.003),
        new THREE.Vector3(rx + sx * (0.024 + t * 0.022), ry - drop * 0.55, rz - 0.004),
        new THREE.Vector3(rx + sx * (0.028 + t * 0.028), ry - drop, rz - 0.012),
      ];
      staticHairGeos.push(buildTaperedHairStrandGeometry(pts, 0.0022, 12));
    }
  }

  // Sideburns & Hairline framing temples & back of skull
  const scalpCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.104, 36, 28, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  scalpCap.scale.set(0.88, 1.15, 1.05);
  scalpCap.position.set(0, 0.012, -0.008);
  scalpCap.rotation.x = -0.36;
  headGroup.add(scalpCap);

  for (const sx of [-1, 1]) {
    for (let s = 0; s < 10; s++) {
      const st = s / 9;
      const pts = [
        new THREE.Vector3(sx * 0.079, 0.048 - st * 0.022, 0.032 - st * 0.018),
        new THREE.Vector3(sx * 0.082, 0.012 - st * 0.025, 0.028 - st * 0.015),
        new THREE.Vector3(sx * 0.076, -0.035 - st * 0.02, 0.024 - st * 0.012),
      ];
      staticHairGeos.push(buildTaperedHairStrandGeometry(pts, 0.0028, 8));
    }
  }

  const staticHairMesh = new THREE.Mesh(mergeSimpleGeometries(staticHairGeos), hairMat);
  staticHairMesh.castShadow = true;
  headGroup.add(staticHairMesh);

  // 3) Articulated Flowing Three-Part Imperial Beard (三缕长髯 — 78 layered wavy hair locks)
  const beardPivot = new THREE.Group();
  beardPivot.position.set(0, -0.068, 0.088);
  headGroup.add(beardPivot);

  // Soul patch + Central long goatee + Left/Right jaw locks
  for (let i = 0; i < 78; i++) {
    const u = (i / 77) * 2 - 1; // -1 .. +1 across chin & jaw
    const absU = Math.abs(u);
    const layer = (i % 3) - 1;
    const rx = u * 0.044;
    const ry = absU * absU * 0.012 + layer * 0.004;
    const rz = -absU * absU * 0.036 + layer * 0.004;
    const len = (0.21 - absU * 0.065) * (0.9 + ((i * 7) % 5) * 0.04);
    const wave = Math.sin(i * 1.7) * 0.006;

    const pts = [
      new THREE.Vector3(rx, ry, rz),
      new THREE.Vector3(rx * 1.06 + wave, ry - len * 0.32, rz + 0.008),
      new THREE.Vector3(rx * 0.92 - wave, ry - len * 0.68, rz + 0.012),
      new THREE.Vector3(rx * 0.78 + wave * 0.5, ry - len, rz + 0.004),
    ];
    beardHairGeos.push(buildTaperedHairStrandGeometry(pts, 0.0028, 14));
  }
  const beardMesh = new THREE.Mesh(mergeSimpleGeometries(beardHairGeos), hairMat);
  beardMesh.castShadow = true;
  beardPivot.add(beardMesh);

  // =========================================================
  // 5. IMPERIAL TWELVE-STRAND MIAN CROWN (秦制十二旒玄表朱里平天冕冠)
  // =========================================================
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, 0.118, 0.0);
  headGroup.add(crownGroup);

  // Cylindrical Guan-wu crown cap (冠武) + Topknot + Pierced Gold Dragon Hairpin (金龙簪)
  const guanCap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.072, 0.078, 0.082, 32),
    crownBlackLacquerMat
  );
  guanCap.position.set(0, 0.015, -0.005);
  guanCap.castShadow = true;
  crownGroup.add(guanCap);

  const guanGoldBand = new THREE.Mesh(new THREE.TorusGeometry(0.079, 0.006, 12, 32), goldFiligreeMat);
  guanGoldBand.rotation.x = Math.PI / 2;
  guanGoldBand.position.set(0, -0.022, -0.005);
  crownGroup.add(guanGoldBand);

  const hairpin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0045, 0.0028, 0.25, 14),
    goldFiligreeMat
  );
  hairpin.rotation.z = Math.PI / 2;
  hairpin.position.set(0, 0.022, -0.005);
  crownGroup.add(hairpin);

  const pinFinial = new THREE.Mesh(new THREE.SphereGeometry(0.011, 14, 12), whiteJadeMat);
  pinFinial.position.set(-0.128, 0.022, -0.005);
  crownGroup.add(pinFinial);

  // Crimson Silk Chin-Ribbons (朱紘) & Hanging Jade Ear-Plugs (玉瑱/充耳)
  for (const sx of [-1, 1]) {
    const chinStrap = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.078, -0.02, -0.005),
      new THREE.Vector3(sx * 0.082, -0.11, 0.028),
      new THREE.Vector3(sx * 0.042, -0.195, 0.062),
      new THREE.Vector3(0, -0.215, 0.072),
    ]);
    crownGroup.add(
      new THREE.Mesh(new THREE.TubeGeometry(chinStrap, 20, 0.0042, 8, false), crimsonBorderMat)
    );

    // Hanging Jade Tian ear pendant right beside the ear!
    const tianCord = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0018, 0.0018, 0.095, 8),
      goldFiligreeMat
    );
    tianCord.position.set(sx * 0.098, -0.012, 0.005);
    crownGroup.add(tianCord);

    const tianJade = new THREE.Mesh(new THREE.SphereGeometry(0.0095, 14, 12), whiteJadeMat);
    tianJade.scale.set(0.85, 1.45, 0.85);
    tianJade.position.set(sx * 0.098, -0.065, 0.005);
    crownGroup.add(tianJade);
  }

  // Slightly Arched Yan-ban Mortarboard (延板 — 前圆后方/前低后高微俯仰，玄表朱里，金边嵌饰)
  const boardW = 0.25;
  const boardL = 0.44;
  const boardHolder = new THREE.Group();
  boardHolder.position.set(0, 0.062, 0.005);
  boardHolder.rotation.x = 0.055; // Ritual forward tilt ("前俛" symbolizing imperial humility & vigilance)
  crownGroup.add(boardHolder);

  const topBoard = new THREE.Mesh(new THREE.BoxGeometry(boardW, 0.009, boardL), crownBlackLacquerMat);
  topBoard.position.y = 0.005;
  topBoard.castShadow = true;
  boardHolder.add(topBoard);

  const underBoard = new THREE.Mesh(new THREE.BoxGeometry(boardW - 0.004, 0.006, boardL - 0.004), crownCrimsonUnderMat);
  underBoard.position.y = -0.002;
  boardHolder.add(underBoard);

  // Gold filigree trim around all 4 edges of the Yan-ban
  const trimFB = new THREE.BoxGeometry(boardW + 0.01, 0.016, 0.01);
  for (const sz of [-1, 1]) {
    const bar = new THREE.Mesh(trimFB, goldFiligreeMat);
    bar.position.set(0, 0.002, sz * (boardL * 0.5));
    boardHolder.add(bar);
  }
  const trimLR = new THREE.BoxGeometry(0.01, 0.016, boardL + 0.01);
  for (const sx of [-1, 1]) {
    const bar = new THREE.Mesh(trimLR, goldFiligreeMat);
    bar.position.set(sx * (boardW * 0.5), 0.002, 0);
    boardHolder.add(bar);
  }

  // 24 Articulated Multi-Bead Jade Mian-liu Strands (前后各十二旒 = 24串玉藻冕旒!)
  const mianStrands = [];
  const beadGeo = new THREE.SphereGeometry(0.0052, 12, 10);
  const beadMats = [whiteJadeMat, redAgateMat, greenJadeMat, goldFiligreeMat];

  for (const endDir of [1, -1]) {
    const zEdge = endDir * (boardL * 0.5 - 0.004);
    const strandLength = endDir === 1 ? 0.145 : 0.165;
    const numBeads = 9;

    for (let s = 0; s < 12; s++) {
      const tx = -0.5 + s / 11;
      const sxPos = tx * (boardW - 0.024);

      const strandPivot = new THREE.Group();
      strandPivot.position.set(sxPos, -0.004, zEdge);
      boardHolder.add(strandPivot);

      // Gold-silk cord
      const cord = new THREE.Mesh(
        new THREE.CylinderGeometry(0.0011, 0.0011, strandLength, 6),
        goldFiligreeMat
      );
      cord.position.y = -strandLength * 0.5;
      strandPivot.add(cord);

      // 9 ritual multi-colored jade beads along each strand
      for (let b = 0; b < numBeads; b++) {
        const by = -0.014 - (b / (numBeads - 1)) * (strandLength - 0.02);
        const bMat = beadMats[(b + s) % beadMats.length];
        const bead = new THREE.Mesh(beadGeo, bMat);
        bead.scale.set(0.92, 1.15, 0.92);
        bead.position.y = by;
        strandPivot.add(bead);
      }

      mianStrands.push({
        group: strandPivot,
        isFront: endDir === 1,
        index: s,
        normX: tx,
        velX: 0,
        velZ: 0,
        angleX: 0,
        angleZ: 0,
      });
    }
  }

  // =========================================================
  // 6. SECONDARY OVERLAPPING ACTION & INERTIAL BODY KINEMATICS (前仰后合 + 二十四旒摆动)
  // =========================================================
  function updateEmperor(elapsed, dt, rockState) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));

    // Emperor's spine & head rock forward and backward (前仰后合!) with inertial lag & solemn breathing
    const breath = Math.sin(elapsed * 1.9) * 0.012;

    // Spine lags behind the ride's rocking pitch and amplifies at extremes ("前仰后合")
    spinePivot.rotation.x = rockState.delayedPitch * 0.72 + rockState.pitchAccel * 0.045 + breath;
    spinePivot.rotation.z = -rockState.delayedRoll * 0.65;
    spinePivot.rotation.y = Math.sin(elapsed * 0.85) * 0.028;

    // Neck & Head exhibit whip-like secondary follow-through + slight dignified gaze compensation
    headGroup.rotation.x = rockState.headPitchLag * 0.68 - 0.04 + Math.sin(elapsed * 3.8) * 0.015;
    headGroup.rotation.z = -rockState.delayedRoll * 0.5 + Math.sin(elapsed * 1.3) * 0.02;
    headGroup.rotation.y = Math.sin(elapsed * 0.62) * 0.045;

    // Flowing Beard secondary inertia (prevents clipping into collar while swaying gently)
    beardPivot.rotation.x = Math.max(-0.08, -headGroup.rotation.x * 0.45 + rockState.pitchVel * 0.06);
    beardPivot.rotation.z = -rockState.roll * 0.8 + Math.sin(elapsed * 2.7) * 0.025;

    // Wide Guangxiu Sleeves sway slightly with lateral & pitching acceleration
    for (const sl of sleeveGroups) {
      sl.group.rotation.z = sl.side * (0.015 + Math.sin(elapsed * 2.4 + sl.side) * 0.018) - rockState.roll * 0.25;
      sl.group.rotation.x = -spinePivot.rotation.x * 0.55; // Keep hands near wheel as spine rocks!
    }

    // Waist Jade Pendants & Sword subtle oscillation
    for (const jp of jadePendants) {
      jp.group.rotation.x = -rockState.delayedPitch * 1.15 + Math.sin(elapsed * 4.2 + jp.side) * 0.05;
      jp.group.rotation.z = jp.side * 0.06 - rockState.roll * 1.4;
    }
    imperialSword.rotation.x = 0.42 - rockState.delayedPitch * 0.35;

    // Damped Pendulum Simulation for all 24 Jade Mian-liu Crown Strands!
    const totalHeadPitch = rockState.pitch + spinePivot.rotation.x + headGroup.rotation.x + 0.055;
    const totalHeadRoll = rockState.roll + spinePivot.rotation.z + headGroup.rotation.z;

    for (const st of mianStrands) {
      // Phase-varied spring-damper pendulum target so neighbor strands ripple organically!
      const ripple = Math.sin(elapsed * 5.6 + st.index * 0.55 + (st.isFront ? 0 : 1.8)) * 0.032;
      const targetX = -totalHeadPitch * 1.28 - rockState.pitchVel * 0.16 + ripple;
      const targetZ = -totalHeadRoll * 1.15 + st.normX * 0.035 + Math.cos(elapsed * 4.3 + st.index) * 0.02;

      // Prevent front strands from clipping backward into forehead/nose bridge
      const clampedTargetX = st.isFront ? Math.max(-0.12, targetX) : Math.min(0.16, targetX);

      const stiffness = 34.0;
      const damping = 5.8;
      const ax = (clampedTargetX - st.angleX) * stiffness - st.velX * damping;
      const az = (targetZ - st.angleZ) * stiffness - st.velZ * damping;

      st.velX += ax * safeDt;
      st.velZ += az * safeDt;
      st.angleX += st.velX * safeDt;
      st.angleZ += st.velZ * safeDt;

      st.group.rotation.x = st.angleX;
      st.group.rotation.z = st.angleZ;
    }
  }

  return {
    group: emperorRoot,
    headGroup,
    spinePivot,
    updateEmperor,
  };
}
