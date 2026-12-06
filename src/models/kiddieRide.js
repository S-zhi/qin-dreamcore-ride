import * as THREE from 'three';
import { createCoinTimerDisplay } from '../textures/pbrTextures.js';

/**
 * Generates high-resolution cartoon eye decal texture for Xi Yangyang (with slight UV yellowing & micro scratches)
 */
function createSheepEyeTexture(isRight = false) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  //Slightly aged milky-white plastic sclera
  ctx.fillStyle = '#f4f0e2';
  ctx.fillRect(0, 0, size, size);

  // Outer painted dark-brown cartoon eye outline
  ctx.strokeStyle = '#241c18';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.ellipse(128, 128, 108, 116, 0, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle yellowed plastic edge vignette
  const grad = ctx.createRadialGradient(128, 128, 55, 128, 128, 124);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(198,176,120,0.32)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Expressive large black pupil shifted slightly inward (classic Xi Yangyang cheerful gaze)
  const px = isRight ? 114 : 142;
  const py = 132;
  ctx.fillStyle = '#141316';
  ctx.beginPath();
  ctx.ellipse(px, py, 44, 54, 0, 0, Math.PI * 2);
  ctx.fill();

  // Classic cartoon catchlights
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(px - 14, py - 18, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(px + 14, py + 16, 6.5, 0, Math.PI * 2);
  ctx.fill();

  // Arched thin eyebrow line above eye
  ctx.strokeStyle = '#2b2019';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(128, 86, 68, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();

  // Plastic surface micro-scratches
  ctx.strokeStyle = 'rgba(255,252,240,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(68, 90);
  ctx.lineTo(158, 165);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates striped horn albedo texture (黄褐横条纹羊角贴图)
 */
function createStripedHornTexture(baseHornTex) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.drawImage(baseHornTex.image, 0, 0, size, size);

  // Dark brown painted fiberglass horn stripes along V
  for (let y = 0; y < size; y += 22) {
    ctx.fillStyle = 'rgba(78, 44, 18, 0.72)';
    ctx.fillRect(0, y, size, 8);
    ctx.fillStyle = 'rgba(242, 202, 128, 0.25)';
    ctx.fillRect(0, y + 9, size, 4);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Custom swept ridged ram horn geometry (螺旋弯羊角高模，带环形凹凸棱)
 */
function buildCurvedRamHornGeometry(side = 1) {
  const radialSegs = 28;
  const tubularSegs = 56;
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(side * 0.14, 0.21, 0.02),
    new THREE.Vector3(side * 0.25, 0.29, -0.02),
    new THREE.Vector3(side * 0.34, 0.24, -0.10),
    new THREE.Vector3(side * 0.35, 0.12, -0.15),
    new THREE.Vector3(side * 0.28, 0.04, -0.11),
    new THREE.Vector3(side * 0.23, 0.08, -0.04),
  ]);

  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const pt = curve.getPointAt(t);
    const N = frames.normals[i];
    const B = frames.binormals[i];

    // Taper from thick base (0.068) to rounded tip (0.012) + annular horn rings
    const ridge = 1.0 + Math.sin(t * Math.PI * 24.0) * 0.075 * (1 - t * 0.5);
    const radius = (0.068 * Math.pow(1.0 - t, 0.68) + 0.01) * ridge;

    for (let j = 0; j <= radialSegs; j++) {
      const v = j / radialSegs;
      const theta = v * Math.PI * 2;
      const cos = Math.cos(theta);
      const sin = Math.sin(theta);

      const vx = pt.x + radius * (cos * N.x + sin * B.x);
      const vy = pt.y + radius * (cos * N.y + sin * B.y);
      const vz = pt.z + radius * (cos * N.z + sin * B.z);

      positions.push(vx, vy, vz);
      uvs.push(v, t * 2.5);
    }
  }

  const rowStride = radialSegs + 1;
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * rowStride + j;
      const b = (i + 1) * rowStride + j;
      const c = (i + 1) * rowStride + (j + 1);
      const d = i * rowStride + (j + 1);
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
 * Sculpts the organic molded fiberglass Pleasant Goat Car Hull (流线型一体成型做旧玻璃钢车身)
 *Scooped side entry, rounded fenders, raised front cowling & rear curved backrest
 */
function buildSculptedFiberglassHullGeometry() {
  const zSegs = 64;
  const uSegs = 56;
  const positions = [];
  const uvs = [];
  const indices = [];

  // U goes across the hull profile from inside-left -> up over left rim -> down outer left wall -> across bottom -> outer right -> over right rim -> inside-right
  for (let iz = 0; iz <= zSegs; iz++) {
    const tz = iz / zSegs; // 0 = rear (-0.64), 1 = front (+0.62)
    const z = -0.64 + tz * 1.26;

    // Width envelope tapers smoothly at rear & front neck, wider at fenders
    const fenderBulge =
      Math.exp(-Math.pow((tz - 0.18) * 5.2, 2)) * 0.045 +
      Math.exp(-Math.pow((tz - 0.8) * 5.2, 2)) * 0.045;
    const endTaper = Math.sin(Math.pow(tz, 0.85) * Math.PI * 0.94 + 0.09);
    const halfWidth = (0.29 + 0.08 * endTaper + fenderBulge) * (tz > 0.92 ? 1 - (tz - 0.92) * 2.2 : 1);

    // Side rim height: high at rear backrest (tz ~ 0), scooped dip in middle cockpit (tz ~ 0.45) for easy child/emperor entry, raised at front dashboard (tz ~ 0.85)
    const rearRise = Math.exp(-Math.pow(tz * 3.6, 2)) * 0.28;
    const frontRise = Math.exp(-Math.pow((tz - 0.86) * 4.2, 2)) * 0.22;
    const midDip = Math.exp(-Math.pow((tz - 0.46) * 3.8, 2)) * 0.13;
    const rimHeight = Math.max(0.18, 0.34 + rearRise + frontRise - midDip);

    const wallThick = 0.055;
    const floorY = 0.06;

    for (let iu = 0; iu <= uSegs; iu++) {
      const tu = iu / uSegs; // 0..1 symmetric cross-section
      // Map tu in [-1, 1] from inner cockpit center (0) -> left (-1) / right (+1)
      const s = (tu - 0.5) * 2.0; // -1 .. +1
      const absS = Math.abs(s);
      const sign = s < 0 ? -1 : 1;

      let x = 0;
      let y = floorY;

      if (absS < 0.32) {
        // Inner cockpit floor (raised slightly at front dashboard & rear seat base)
        const innerT = absS / 0.32;
        x = sign * innerT * (halfWidth - wallThick);
        const cowlDeck = tz > 0.72 ? smoothstep((tz - 0.72) / 0.24) * (rimHeight - floorY - 0.02) : 0;
        const rearDeck = tz < 0.18 ? smoothstep((0.18 - tz) / 0.18) * (rimHeight - floorY - 0.03) : 0;
        y = floorY + 0.015 * innerT * innerT + Math.max(cowlDeck, rearDeck);
      } else if (absS < 0.56) {
        // Inner cockpit wall rising up to rounded gunwale rim
        const wt = (absS - 0.32) / 0.24;
        const cowlDeck = tz > 0.72 ? smoothstep((tz - 0.72) / 0.24) * (rimHeight - floorY - 0.02) : 0;
        const rearDeck = tz < 0.18 ? smoothstep((0.18 - tz) / 0.18) * (rimHeight - floorY - 0.03) : 0;
        const startY = floorY + 0.015 + Math.max(cowlDeck, rearDeck);
        x = sign * (halfWidth - wallThick + wt * wallThick * 0.55);
        y = startY + (rimHeight - startY) * Math.sin(wt * Math.PI * 0.5);
      } else if (absS < 0.88) {
        // Rounded outer fiberglass flank curving down to lower skirt
        const ot = (absS - 0.56) / 0.32;
        const bulge = Math.sin(ot * Math.PI) * 0.038;
        x = sign * (halfWidth - wallThick * 0.45 + ot * wallThick * 0.45 + bulge);
        y = rimHeight * Math.cos(ot * Math.PI * 0.48) + 0.02;
      } else {
        // Underbody tuck closing cleanly at bottom center
        const bt = (absS - 0.88) / 0.12;
        x = sign * halfWidth * (1.0 - bt);
        y = 0.03 * (1.0 - bt * 0.2);
      }

      positions.push(x, y, z);
      uvs.push(tu, tz);
    }
  }

  function smoothstep(v) {
    const c = Math.max(0, Math.min(1, v));
    return c * c * (3 - 2 * c);
  }

  const stride = uSegs + 1;
  for (let iz = 0; iz < zSegs; iz++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iz * stride + iu;
      const b = (iz + 1) * stride + iu;
      const c = (iz + 1) * stride + (iu + 1);
      const d = iz * stride + (iu + 1);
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
 * Sculpts the organic non-boxy Xi Yangyang fiberglass head (有机曲面喜羊羊头部雕刻)
 */
function buildSculptedSheepHeadGeometry() {
  const geo = new THREE.SphereGeometry(0.255, 84, 64);
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();

  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    // Normalize coords roughly in [-1, 1]
    const nx = v.x / 0.255;
    const ny = v.y / 0.255;
    const nz = v.z / 0.255;

    // Slightly wider cute chubby lower cheeks (经典喜羊羊圆润脸颊)
    const cheekPuff = Math.exp(-Math.pow((ny + 0.22) * 2.2, 2)) * Math.max(0, nz + 0.2) * 0.042;
    v.x *= 1.08 + cheekPuff * 1.8;
    v.y *= 0.96;
    v.z *= 0.98;

    // Gentle forward snout/muzzle roundness
    const muzzle = Math.exp(-(nx * nx * 3.8 + Math.pow(ny + 0.18, 2) * 4.5)) * Math.max(0, nz);
    v.z += muzzle * 0.048;

    // Recessed smiling open mouth pocket (笑口微凹槽)
    if (nz > 0.45) {
      const smileCurveY = -0.34 + nx * nx * 0.28;
      const dyMouth = ny - smileCurveY;
      const mouthMask =
        Math.exp(-Math.pow(nx * 2.6, 2)) * Math.exp(-Math.pow(dyMouth * 7.5, 2));
      v.z -= mouthMask * 0.036;
      v.y -= mouthMask * 0.01;
    }

    // Subtle flattenings for the two big oval cartoon eye sockets
    for (const sx of [-1, 1]) {
      const ex = (nx - sx * 0.34) * 2.8;
      const ey = (ny - 0.16) * 2.3;
      const eyeSocket = Math.exp(-(ex * ex + ey * ey)) * Math.max(0, nz);
      v.z -= eyeSocket * 0.014;
    }

    pos.setXYZ(i, v.x, v.y, v.z);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds coiled steel spring geometry that can scale along Y dynamically
 */
function buildHelicalSpringGeometry(radius = 0.058, wireRadius = 0.011, turns = 6.5, height = 0.22) {
  const pts = [];
  const steps = 140;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const angle = t * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(Math.cos(angle) * radius, t * height, Math.sin(angle) * radius));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, 140, wireRadius, 10, false);
}

/**
 * Main factory: Creates the Pleasant Goat Kiddie Ride + Flashing LEDs + Articulated Anchors
 */
export function createPleasantGoatKiddieRide(textures) {
  const rideRoot = new THREE.Group();

  // Materials — Weathered Cheap Fiberglass & Plastic (劣质塑料质感 + 做旧磨损)
  const skyBodyMat = new THREE.MeshPhysicalMaterial({
    map: textures.plastics.skyBlueBodyPlastic.map,
    normalMap: textures.plastics.skyBlueBodyPlastic.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.plastics.skyBlueBodyPlastic.roughnessMap,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.58,
    clearcoatRoughness: 0.36,
  });

  const woolPlasticMat = new THREE.MeshPhysicalMaterial({
    map: textures.plastics.creamWoolPlastic.map,
    normalMap: textures.plastics.creamWoolPlastic.normalMap,
    normalScale: new THREE.Vector2(0.75, 0.75),
    roughnessMap: textures.plastics.creamWoolPlastic.roughnessMap,
    roughness: 0.48,
    metalness: 0.01,
    clearcoat: 0.45,
    clearcoatRoughness: 0.38,
  });

  const sheepFaceMat = new THREE.MeshPhysicalMaterial({
    map: textures.plastics.creamWoolPlastic.map,
    normalMap: textures.plastics.creamWoolPlastic.normalMap,
    color: new THREE.Color('#f6dfc4'),
    roughness: 0.36,
    metalness: 0.01,
    clearcoat: 0.52,
    clearcoatRoughness: 0.28,
  });

  const basePinkMat = new THREE.MeshPhysicalMaterial({
    map: textures.plastics.pastelPinkBase.map,
    normalMap: textures.plastics.pastelPinkBase.normalMap,
    roughnessMap: textures.plastics.pastelPinkBase.roughnessMap,
    roughness: 0.5,
    metalness: 0.04,
    clearcoat: 0.4,
    clearcoatRoughness: 0.42,
  });

  const seatRedMat = new THREE.MeshPhysicalMaterial({
    map: textures.plastics.redSeatPlastic.map,
    normalMap: textures.plastics.redSeatPlastic.normalMap,
    roughnessMap: textures.plastics.redSeatPlastic.roughnessMap,
    roughness: 0.44,
    metalness: 0.02,
    clearcoat: 0.35,
    clearcoatRoughness: 0.4,
  });

  const stripedHornTex = createStripedHornTexture(textures.plastics.hornPlastic.map);
  const hornMat = new THREE.MeshPhysicalMaterial({
    map: stripedHornTex,
    normalMap: textures.plastics.hornPlastic.normalMap,
    roughnessMap: textures.plastics.hornPlastic.roughnessMap,
    roughness: 0.38,
    metalness: 0.02,
    clearcoat: 0.5,
    clearcoatRoughness: 0.32,
  });

  const rustySteelMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#4a4d52'),
    roughness: 0.55,
    metalness: 0.78,
  });

  const darkRubberMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#1c1d20'),
    roughness: 0.78,
    metalness: 0.05,
  });

  const cheapGoldBellMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#e6b83a'),
    roughness: 0.28,
    metalness: 0.85,
    clearcoat: 0.5,
    clearcoatRoughness: 0.25,
  });

  // =========================================================
  // 1. STATIONARY BASE CHASSIS & EXPOSED ROCKER SPRING MECHANISM
  // =========================================================
  const baseGroup = new THREE.Group();
  rideRoot.add(baseGroup);

  // Rubber floor bumper rim
  const baseSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.036, 1.44), darkRubberMat);
  baseSkirt.position.y = 0.018;
  baseSkirt.castShadow = true;
  baseSkirt.receiveShadow = true;
  baseGroup.add(baseSkirt);

  // Faded pink fiberglass/metal lower housing
  const baseBox = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.145, 1.38), basePinkMat);
  baseBox.position.y = 0.105;
  baseBox.castShadow = true;
  baseBox.receiveShadow = true;
  baseGroup.add(baseBox);

  // Anti-slip metal step plates on left & right of base
  for (const sx of [-1, 1]) {
    const stepPlate = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.62), rustySteelMat);
    stepPlate.position.set(sx * 0.33, 0.182, -0.05);
    stepPlate.receiveShadow = true;
    baseGroup.add(stepPlate);
  }

  // Central Rubber Accordion Boot + Heavy Coiled Steel Springs & Linkage Arms
  const bellowsPts = [];
  for (let i = 0; i <= 14; i++) {
    const t = i / 14;
    const r = i % 2 === 0 ? 0.115 : 0.088;
    bellowsPts.push(new THREE.Vector2(r, t * 0.18));
  }
  const bellowsMesh = new THREE.Mesh(new THREE.LatheGeometry(bellowsPts, 24), darkRubberMat);
  bellowsMesh.position.set(0, 0.17, -0.05);
  baseGroup.add(bellowsMesh);

  const springGeo = buildHelicalSpringGeometry(0.052, 0.0095, 6.0, 0.19);
  const frontSpring = new THREE.Mesh(springGeo, rustySteelMat);
  frontSpring.position.set(0, 0.17, 0.28);
  frontSpring.castShadow = true;
  baseGroup.add(frontSpring);

  const rearSpring = new THREE.Mesh(springGeo, rustySteelMat);
  rearSpring.position.set(0, 0.17, -0.38);
  rearSpring.castShadow = true;
  baseGroup.add(rearSpring);

  // =========================================================
  // 2. ROCKING FIBERGLASS CARRIAGE (rockerPivot)
  // =========================================================
  const rockerPivot = new THREE.Group();
  rockerPivot.position.set(0, 0.31, -0.04);
  rideRoot.add(rockerPivot);

  // Sculpted Fiberglass Car Hull
  const hullGeo = buildSculptedFiberglassHullGeometry();
  const hullMesh = new THREE.Mesh(hullGeo, skyBodyMat);
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  rockerPivot.add(hullMesh);

  // White/Cream fiberglass fender trim arches & side decorative wheels
  const wheelTireGeo = new THREE.TorusGeometry(0.095, 0.042, 16, 28);
  const wheelHubGeo = new THREE.CylinderGeometry(0.082, 0.082, 0.045, 20);
  const hubYellowMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e5be3c'),
    roughness: 0.45,
    metalness: 0.05,
  });

  for (const sx of [-1, 1]) {
    for (const wz of [-0.36, 0.34]) {
      const wheelGrp = new THREE.Group();
      wheelGrp.position.set(sx * 0.365, 0.095, wz);

      const tire = new THREE.Mesh(wheelTireGeo, darkRubberMat);
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      wheelGrp.add(tire);

      const hub = new THREE.Mesh(wheelHubGeo, hubYellowMat);
      hub.rotation.z = Math.PI / 2;
      wheelGrp.add(hub);

      const capBolt = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 12), seatRedMat);
      capBolt.position.x = sx * 0.024;
      wheelGrp.add(capBolt);

      rockerPivot.add(wheelGrp);
    }
  }

  // Molded Red-Orange Plastic Saddle Seat (where Qin Shi Huang sits!)
  const seatGroup = new THREE.Group();
  seatGroup.position.set(0, 0.22, -0.24);
  rockerPivot.add(seatGroup);

  const seatPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 24), woolPlasticMat);
  seatPedestal.position.y = -0.06;
  seatGroup.add(seatPedestal);

  // Ergonomic contoured child saddle cushion
  const saddleGeo = new THREE.SphereGeometry(0.22, 36, 24);
  saddleGeo.scale(1.05, 0.32, 1.25);
  const saddleMesh = new THREE.Mesh(saddleGeo, seatRedMat);
  saddleMesh.position.y = 0.03;
  saddleMesh.castShadow = true;
  saddleMesh.receiveShadow = true;
  seatGroup.add(saddleMesh);

  // Scuffed Footwell Floor Ribs (where Emperor's upturned shoes plant!)
  for (const sx of [-1, 1]) {
    for (let r = 0; r < 5; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.012, 0.02), darkRubberMat);
      rib.position.set(sx * 0.155, 0.08, 0.02 + r * 0.048);
      rockerPivot.add(rib);
    }
  }

  // =========================================================
  // 3. SCULPTED XI YANGYANG (PLEASANT GOAT) HEAD, WOOL, HORNS, EARS & BELL
  // =========================================================
  const goatHeadGroup = new THREE.Group();
  goatHeadGroup.position.set(0, 0.45, 0.58);
  goatHeadGroup.rotation.x = 0.06;
  rockerPivot.add(goatHeadGroup);

  // Neck & Blue Collar with Big Gold Jingle Bell on Front Chest
  const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.23, 0.22, 28), woolPlasticMat);
  neckMesh.position.set(0, -0.17, -0.04);
  neckMesh.castShadow = true;
  goatHeadGroup.add(neckMesh);

  const blueCollarMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#276ec2'),
    roughness: 0.38,
    metalness: 0.05,
  });
  const collarTorus = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.032, 16, 32), blueCollarMat);
  collarTorus.rotation.x = Math.PI / 2 + 0.18;
  collarTorus.position.set(0, -0.15, 0.01);
  goatHeadGroup.add(collarTorus);

  // Iconic Gold Bell (金色铃铛)
  const bellGroup = new THREE.Group();
  bellGroup.position.set(0, -0.185, 0.215);
  const bellSphere = new THREE.Mesh(new THREE.SphereGeometry(0.064, 28, 24), cheapGoldBellMat);
  bellSphere.castShadow = true;
  bellGroup.add(bellSphere);
  const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.009, 12, 24), cheapGoldBellMat);
  bellRim.rotation.x = 0.2;
  bellGroup.add(bellRim);
  const bellSlot = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.055, 0.03), darkRubberMat);
  bellSlot.position.set(0, -0.025, 0.048);
  bellGroup.add(bellSlot);
  goatHeadGroup.add(bellGroup);

  // Organic Sculpted Sheep Face
  const sheepFaceGeo = buildSculptedSheepHeadGeometry();
  const sheepFaceMesh = new THREE.Mesh(sheepFaceGeo, sheepFaceMat);
  sheepFaceMesh.castShadow = true;
  sheepFaceMesh.receiveShadow = true;
  goatHeadGroup.add(sheepFaceMesh);

  // Cute Sheep Nose & Smiling Pink Mouth Cavity
  const noseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d98d7c'),
    roughness: 0.42,
  });
  const noseBean = new THREE.Mesh(new THREE.SphereGeometry(0.022, 18, 14), noseMat);
  noseBean.scale.set(1.35, 0.75, 0.8);
  noseBean.position.set(0, -0.015, 0.268);
  goatHeadGroup.add(noseBean);

  // Smiling pink inner mouth + tongue inside sculpted mouth pocket
  const mouthMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b83c48'),
    roughness: 0.55,
  });
  const tongueMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#f07e8c'),
    roughness: 0.4,
  });
  const mouthSmile = new THREE.Mesh(new THREE.SphereGeometry(0.058, 24, 18), mouthMat);
  mouthSmile.scale.set(1.35, 0.68, 0.45);
  mouthSmile.position.set(0, -0.095, 0.228);
  goatHeadGroup.add(mouthSmile);

  const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.038, 18, 14), tongueMat);
  tongue.scale.set(1.2, 0.55, 0.55);
  tongue.position.set(0, -0.108, 0.242);
  goatHeadGroup.add(tongue);

  // Big Glossy Cartoon Eyes (with painted catchlights & protective acrylic sheen)
  const leftEyeTex = createSheepEyeTexture(false);
  const rightEyeTex = createSheepEyeTexture(true);

  for (const [sx, eyeTex] of [
    [-1, leftEyeTex],
    [1, rightEyeTex],
  ]) {
    const eyeMat = new THREE.MeshPhysicalMaterial({
      map: eyeTex,
      roughness: 0.14,
      metalness: 0.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const eyeGeo = new THREE.SphereGeometry(0.072, 28, 24);
    eyeGeo.scale(0.95, 1.15, 0.36);
    const eyeMesh = new THREE.Mesh(eyeGeo, eyeMat);
    eyeMesh.position.set(sx * 0.088, 0.042, 0.236);
    eyeMesh.rotation.y = sx * 0.24;
    eyeMesh.rotation.x = -0.08;
    // SphereGeometry default UV front is +X; rotate UV orientation so +Z displays the painted pupil cleanly
    eyeGeo.rotateY(-Math.PI / 2);
    goatHeadGroup.add(eyeMesh);
  }

  // Lush Fluffy Cloud-Tuft Wool Crown (18 overlapping sculpted wool puffs + iconic forehead swirl!)
  const woolPuffs = [
    // Top crown dome puffs
    [0, 0.23, 0.02, 0.125],
    [-0.1, 0.215, 0.04, 0.108],
    [0.1, 0.215, 0.04, 0.108],
    [0, 0.2, 0.13, 0.102],
    [-0.085, 0.185, 0.135, 0.088],
    [0.085, 0.185, 0.135, 0.088],
    // Iconic central forehead curl tuft!
    [0.01, 0.148, 0.205, 0.072],
    [-0.035, 0.135, 0.222, 0.048],
    // Side & back wool puffs wrapping around head
    [-0.175, 0.165, -0.02, 0.105],
    [0.175, 0.165, -0.02, 0.105],
    [-0.19, 0.08, -0.08, 0.098],
    [0.19, 0.08, -0.08, 0.098],
    [-0.12, 0.19, -0.13, 0.115],
    [0.12, 0.19, -0.13, 0.115],
    [0, 0.21, -0.14, 0.122],
    [0, 0.11, -0.2, 0.125],
    [-0.11, 0.07, -0.18, 0.105],
    [0.11, 0.07, -0.18, 0.105],
  ];
  const basePuffGeo = new THREE.SphereGeometry(1, 24, 20);
  for (const [px, py, pz, pr] of woolPuffs) {
    const puff = new THREE.Mesh(basePuffGeo, woolPlasticMat);
    puff.position.set(px, py, pz);
    puff.scale.set(pr * 1.08, pr * 0.94, pr * 1.04);
    puff.castShadow = true;
    puff.receiveShadow = true;
    goatHeadGroup.add(puff);
  }

  // Pair of Curved Striped Golden-Brown Ram Horns (喜羊羊标志性横纹弯羊角)
  for (const sx of [-1, 1]) {
    const hornGeo = buildCurvedRamHornGeometry(sx);
    const hornMesh = new THREE.Mesh(hornGeo, hornMat);
    hornMesh.castShadow = true;
    hornMesh.receiveShadow = true;
    goatHeadGroup.add(hornMesh);

    // Drooping Sheep Ears beneath horns
    const earGroup = new THREE.Group();
    earGroup.position.set(sx * 0.245, 0.035, 0.01);
    earGroup.rotation.z = sx * -0.45;
    earGroup.rotation.y = sx * 0.22;

    const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.068, 20, 16), sheepFaceMat);
    earOuter.scale.set(1.35, 0.46, 0.72);
    earOuter.position.x = sx * 0.045;
    earOuter.castShadow = true;
    earGroup.add(earOuter);

    const earInner = new THREE.Mesh(new THREE.SphereGeometry(0.046, 16, 12), tongueMat);
    earInner.scale.set(1.25, 0.28, 0.55);
    earInner.position.set(sx * 0.048, -0.01, 0.018);
    earGroup.add(earInner);

    goatHeadGroup.add(earGroup);
  }

  // =========================================================
  // 4. DASHBOARD, COIN SLOT, 7-SEGMENT TIMER & TOY STEERING WHEEL
  // =========================================================
  const dashGroup = new THREE.Group();
  dashGroup.position.set(0, 0.35, 0.25);
  rockerPivot.add(dashGroup);

  // Molded dashboard console pod
  const dashPod = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.22), woolPlasticMat);
  dashPod.rotation.x = -0.35;
  dashPod.castShadow = true;
  dashGroup.add(dashPod);

  // Stainless steel coin acceptor plate ("投币口 1元")
  const coinPlate = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.105, 0.016), rustySteelMat);
  coinPlate.position.set(0.145, 0.03, -0.095);
  coinPlate.rotation.x = -0.35;
  dashGroup.add(coinPlate);

  const coinSlotHole = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.034, 0.018), darkRubberMat);
  coinSlotHole.position.set(0.13, 0.04, -0.1);
  coinSlotHole.rotation.x = -0.35;
  dashGroup.add(coinSlotHole);

  const coinReturnBtn = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.018), seatRedMat);
  coinReturnBtn.position.set(0.162, 0.02, -0.102);
  coinReturnBtn.rotation.x = -0.35;
  dashGroup.add(coinReturnBtn);

  // Glowing 7-Segment Red LED Digital Timer Display
  const coinTimer = createCoinTimerDisplay();
  const timerBezel = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.052, 0.014), darkRubberMat);
  timerBezel.position.set(-0.14, 0.042, -0.092);
  timerBezel.rotation.x = -0.35;
  dashGroup.add(timerBezel);

  const timerScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.078, 0.038),
    new THREE.MeshStandardMaterial({
      map: coinTimer.texture,
      emissiveMap: coinTimer.texture,
      emissive: new THREE.Color('#ff3824'),
      emissiveIntensity: 2.6,
      roughness: 0.2,
    })
  );
  timerScreen.position.set(-0.14, 0.044, -0.099);
  timerScreen.rotation.y = Math.PI;
  timerScreen.rotation.x = 0.35;
  dashGroup.add(timerScreen);

  // Three Colorful Chunky Arcade Sound Buttons ("儿歌", "机枪", "喇叭")
  const btnColors = ['#f03a3a', '#f5c722', '#26c95a'];
  btnColors.forEach((hex, idx) => {
    const btn = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.021, 0.018, 16),
      new THREE.MeshStandardMaterial({ color: hex, roughness: 0.32 })
    );
    btn.position.set(-0.045 + idx * 0.045, 0.068, -0.055);
    btn.rotation.x = -0.35;
    dashGroup.add(btn);
  });

  // Tilted Toy Steering Column & Colorful Plastic Steering Wheel
  const steeringWheelCenter = new THREE.Vector3(0, 0.51, 0.14);
  const steeringGroup = new THREE.Group();
  steeringGroup.position.copy(steeringWheelCenter);
  steeringGroup.rotation.x = 0.52; // Tilted toward the seated Emperor
  rockerPivot.add(steeringGroup);

  const columnShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.22, 16), rustySteelMat);
  columnShaft.position.y = -0.11;
  steeringGroup.add(columnShaft);

  const wheelRadius = 0.125;
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius, 0.019, 16, 36), seatRedMat);
  wheelRim.rotation.x = Math.PI / 2;
  wheelRim.castShadow = true;
  steeringGroup.add(wheelRim);

  // Three plastic spokes + yellow horn cap
  for (let s = 0; s < 3; s++) {
    const ang = (s / 3) * Math.PI * 2;
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, wheelRadius, 12), seatRedMat);
    spoke.rotation.z = Math.PI / 2;
    spoke.rotation.y = ang;
    spoke.position.set(Math.cos(ang) * wheelRadius * 0.5, 0, -Math.sin(ang) * wheelRadius * 0.5);
    steeringGroup.add(spoke);
  }
  const hornCap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.045, 0.026, 20), hubYellowMat);
  hornCap.position.y = 0.008;
  steeringGroup.add(hornCap);

  // =========================================================
  // 5. REAR RAINBOW LIGHT ARCH & 38 FLASHING MULTI-COLOR LED BULBS
  // =========================================================
  const archCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.31, 0.36, -0.53),
    new THREE.Vector3(-0.33, 0.68, -0.56),
    new THREE.Vector3(-0.19, 0.91, -0.58),
    new THREE.Vector3(0.0, 0.98, -0.59),
    new THREE.Vector3(0.19, 0.91, -0.58),
    new THREE.Vector3(0.33, 0.68, -0.56),
    new THREE.Vector3(0.31, 0.36, -0.53),
  ]);
  const archTube = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 44, 0.028, 14, false), basePinkMat);
  archTube.castShadow = true;
  rockerPivot.add(archTube);

  // Create 12 interleaved LED material banks (6 vivid fairground colors × 2 chase phases)
  // Using Physical jelly-plastic cabochon look + strong emissive for bloom & GPU Path Tracer GI!
  const ledPalette = [
    '#ff2448', // Ruby Red
    '#ffd21f', // Sunny Yellow
    '#1f9bff', // Electric Blue
    '#24f068', // Emerald Green
    '#d938ff', // Neon Magenta
    '#18f2e6', // Aqua Cyan
  ];

  const ledMaterials = [];
  for (let bank = 0; bank < 12; bank++) {
    const col = new THREE.Color(ledPalette[bank % 6]);
    const mat = new THREE.MeshPhysicalMaterial({
      color: col,
      emissive: col.clone(),
      emissiveIntensity: 3.5,
      roughness: 0.18,
      metalness: 0.0,
      transmission: 0.35,
      thickness: 0.02,
      clearcoat: 0.9,
    });
    ledMaterials.push({ mat, baseColor: col, bank });
  }

  const bulbCapGeo = new THREE.SphereGeometry(0.021, 14, 12);
  const bulbBaseGeo = new THREE.CylinderGeometry(0.023, 0.025, 0.012, 12);
  let bulbIndex = 0;

  const placeLedBulb = (pos, normalDir) => {
    const holder = new THREE.Group();
    holder.position.copy(pos);
    if (normalDir) {
      holder.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), normalDir.clone().normalize());
    }
    const socket = new THREE.Mesh(bulbBaseGeo, woolPlasticMat);
    holder.add(socket);

    const bankObj = ledMaterials[bulbIndex % ledMaterials.length];
    const dome = new THREE.Mesh(bulbCapGeo, bankObj.mat);
    dome.position.y = 0.012;
    holder.add(dome);
    rockerPivot.add(holder);
    bulbIndex++;
  };

  // A) 15 LEDs along the Rainbow Rear Arch
  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const pt = archCurve.getPointAt(t);
    pt.z += 0.026;
    placeLedBulb(pt, new THREE.Vector3(0, 0.15, 1));
  }

  // B) 16 LEDs along Left & Right Sculpted Side Fenders (8 per side)
  for (const sx of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const tz = -0.46 + (i / 7) * 0.92;
      const yWave = 0.22 + Math.sin((i / 7) * Math.PI) * 0.04;
      placeLedBulb(new THREE.Vector3(sx * 0.355, yWave, tz), new THREE.Vector3(sx, 0.25, 0));
    }
  }

  // C) 8 LEDs around Front Chest Collar / Headlight Rim & Dashboard
  for (let i = 0; i < 8; i++) {
    const ang = -0.95 + (i / 7) * 1.9;
    const px = Math.sin(ang) * 0.27;
    const pz = 0.46 + Math.cos(ang) * 0.16;
    placeLedBulb(new THREE.Vector3(px, 0.24, pz), new THREE.Vector3(Math.sin(ang) * 0.6, 0.35, Math.cos(ang)));
  }

  // Dynamic Colored Spill PointLights (cast real neon dreamcore bounce onto Emperor & Wet Floor!)
  const archSpillLight = new THREE.PointLight(0xff38a8, 2.6, 4.2, 1.8);
  archSpillLight.position.set(0, 0.88, -0.42);
  rockerPivot.add(archSpillLight);

  const frontSpillLight = new THREE.PointLight(0x28d8ff, 2.4, 4.2, 1.8);
  frontSpillLight.position.set(0, 0.32, 0.72);
  rockerPivot.add(frontSpillLight);

  const dashSpillLight = new THREE.PointLight(0xffbe28, 1.4, 1.8, 2.0);
  dashSpillLight.position.set(0, 0.48, 0.22);
  rockerPivot.add(dashSpillLight);

  // Calculate Exact Hand Grip Points on Steering Wheel in rockerPivot Local Space
  const leftGripLocal = new THREE.Vector3(-wheelRadius * 0.94, 0, 0.01)
    .applyEuler(steeringGroup.rotation)
    .add(steeringWheelCenter);
  const rightGripLocal = new THREE.Vector3(wheelRadius * 0.94, 0, 0.01)
    .applyEuler(steeringGroup.rotation)
    .add(steeringWheelCenter);

  // =========================================================
  // 6. NONLINEAR KINEMATICS & FAIRGROUND LED CHASE CONTROLLER
  // =========================================================
  function updateRide(elapsed, rockState, countdownSec = 58) {
    // Apply nonlinear crank-rocker motion to rockerPivot
    rockerPivot.rotation.x = rockState.pitch;
    rockerPivot.rotation.z = rockState.roll;
    rockerPivot.position.y = 0.31 + rockState.heave + rockState.motorBuzz;

    // Articulate underneath mechanical springs & rubber bellows in real time!
    const frontStretch = Math.max(0.45, (0.14 - Math.sin(rockState.pitch) * 0.32 + rockState.heave) / 0.19);
    const rearStretch = Math.max(0.45, (0.14 + Math.sin(rockState.pitch) * 0.34 + rockState.heave) / 0.19);
    const midStretch = Math.max(0.55, (0.14 + rockState.heave) / 0.18);

    frontSpring.scale.y = frontStretch;
    rearSpring.scale.y = rearStretch;
    bellowsMesh.scale.y = midStretch;

    // Subtle bell jingle swing on sheep's chest
    bellGroup.rotation.x = -rockState.pitch * 1.45 + Math.sin(elapsed * 9.5) * 0.08;
    bellGroup.rotation.z = rockState.roll * 1.8;

    // Multi-pattern 2000s Microcontroller Fairground LED Chase (跑马灯 + 呼吸频闪)
    const patternMode = Math.floor(elapsed / 4.5) % 3;
    const stepFast = elapsed * 8.5;

    for (let i = 0; i < ledMaterials.length; i++) {
      const item = ledMaterials[i];
      let onAmount = 0.2;
      if (patternMode === 0) {
        // Classic marquee chase wave
        const wave = Math.sin(stepFast - i * (Math.PI / 3));
        onAmount = wave > 0.1 ? 1.0 : 0.12;
      } else if (patternMode === 1) {
        // Alternating odd/even carnival blink
        const blink = Math.sin(elapsed * 11.0) > 0 ? 0 : 1;
        onAmount = i % 2 === blink ? 1.0 : 0.1;
      } else {
        // Fast rainbow sparkle burst
        const pulse = Math.sin(elapsed * 15.0 + i * 1.9) * 0.5 + 0.5;
        onAmount = Math.pow(pulse, 2.2);
      }
      item.mat.emissiveIntensity = 0.35 + onAmount * 5.2;
    }

    // Cycle dynamic neon bounce lights smoothly with the LEDs
    const hue1 = (elapsed * 0.32) % 1.0;
    const hue2 = (elapsed * 0.32 + 0.45) % 1.0;
    archSpillLight.color.setHSL(hue1, 0.95, 0.56);
    frontSpillLight.color.setHSL(hue2, 0.95, 0.56);
    archSpillLight.intensity = 2.1 + Math.sin(elapsed * 11.0) * 0.75;
    frontSpillLight.intensity = 2.0 + Math.cos(elapsed * 9.5) * 0.65;

    // Update 7-segment red LED display every second
    coinTimer.update(countdownSec);
  }

  return {
    group: rideRoot,
    rockerPivot,
    anchors: {
      seatTopLocal: new THREE.Vector3(0, 0.265, -0.24),
      leftFootLocal: new THREE.Vector3(-0.155, 0.088, 0.11),
      rightFootLocal: new THREE.Vector3(0.155, 0.088, 0.11),
      leftGripLocal,
      rightGripLocal,
      steeringWheelCenter,
    },
    updateRide,
  };
}
