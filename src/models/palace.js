import * as THREE from 'three';

/**
 * Builds a traditional Qin/Han Dougong bracket cluster (一斗三升重拱斗拱)
 */
function buildDougongCluster(lacquerRedMat, blackLacquerMat, goldBronzeMat) {
  const group = new THREE.Group();

  // Lu-dou (栌斗 - large base cap block)
  const ludouBase = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.92), blackLacquerMat);
  ludouBase.position.y = 0.11;
  ludouBase.castShadow = true;
  ludouBase.receiveShadow = true;
  group.add(ludouBase);

  const ludouTop = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.14, 1.08), lacquerRedMat);
  ludouTop.position.y = 0.29;
  ludouTop.castShadow = true;
  group.add(ludouTop);

  // Cross Hua-gong & Nidao-gong arms (十字华拱与泥道拱)
  for (let tier = 0; tier < 2; tier++) {
    const span = 1.65 + tier * 0.62;
    const y = 0.44 + tier * 0.34;

    const armX = new THREE.Mesh(new THREE.BoxGeometry(span, 0.18, 0.26), lacquerRedMat);
    armX.position.y = y;
    armX.castShadow = true;
    group.add(armX);

    const armZ = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, span), lacquerRedMat);
    armZ.position.y = y;
    armZ.castShadow = true;
    group.add(armZ);

    // Three Sheng blocks (散斗/升斗) along each bracket arm
    for (const s of [-1, 0, 1]) {
      if (tier === 0 && s === 0) continue;
      const offset = s * (span * 0.42);
      const douX = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.3), blackLacquerMat);
      douX.position.set(offset, y + 0.17, 0);
      group.add(douX);

      if (s !== 0) {
        const douZ = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.26), blackLacquerMat);
        douZ.position.set(0, y + 0.17, offset);
        group.add(douZ);
      }
    }
  }

  // Ang-beak diagonal cantilever (秦汉斜昂耍头) with bronze cap
  for (const dir of [-1, 1]) {
    const ang = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 2.55), blackLacquerMat);
    ang.position.set(0, 0.72, dir * 0.15);
    ang.rotation.x = dir * 0.14;
    ang.castShadow = true;
    group.add(ang);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.12), goldBronzeMat);
    cap.position.set(0, 0.54, dir * 1.42);
    group.add(cap);
  }

  return group;
}

/**
 * Builds a monumental Qin Bronze Quadripod Fang-Ding (秦代青铜饕餮纹方鼎)
 */
function buildBronzeFangDing(bronzeMat, goldMat) {
  const ding = new THREE.Group();

  // Four sculpted兽足 cabriole legs
  const legPositions = [
    [-0.42, -0.32],
    [0.42, -0.32],
    [-0.42, 0.32],
    [0.42, 0.32],
  ];
  for (const [lx, lz] of legPositions) {
    const legPts = [
      new THREE.Vector2(0.085, 0.0),
      new THREE.Vector2(0.068, 0.22),
      new THREE.Vector2(0.075, 0.48),
      new THREE.Vector2(0.115, 0.72),
    ];
    const legGeo = new THREE.LatheGeometry(legPts, 18);
    const leg = new THREE.Mesh(legGeo, bronzeMat);
    leg.position.set(lx, 0, lz);
    leg.castShadow = true;
    leg.receiveShadow = true;
    ding.add(leg);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 12, 24), goldMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.set(lx, 0.55, lz);
    ding.add(ring);
  }

  // Rectangular cauldron belly with flanged corners (扉棱)
  const belly = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.66, 0.92), bronzeMat);
  belly.position.y = 1.02;
  belly.castShadow = true;
  belly.receiveShadow = true;
  ding.add(belly);

  // Everted rim (折沿)
  const rim = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.09, 1.06), bronzeMat);
  rim.position.y = 1.38;
  rim.castShadow = true;
  ding.add(rim);

  // Decorative corner bronze flanges (八道扉棱)
  for (const sx of [-1, 0, 1]) {
    for (const sz of [-1, 1]) {
      const flange = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.68, 0.06), goldMat);
      flange.position.set(sx * 0.59, 1.02, sz * 0.47);
      ding.add(flange);
    }
  }

  // Upright arched handles (双立耳)
  for (const sx of [-1, 1]) {
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.54, 1.4, -0.18),
      new THREE.Vector3(sx * 0.58, 1.68, -0.14),
      new THREE.Vector3(sx * 0.58, 1.68, 0.14),
      new THREE.Vector3(sx * 0.54, 1.4, 0.18),
    ]);
    const handle = new THREE.Mesh(new THREE.TubeGeometry(handleCurve, 24, 0.036, 12, false), bronzeMat);
    handle.castShadow = true;
    ding.add(handle);
  }

  return ding;
}

/**
 * Builds a tall Qin Multi-Branch Bronze Palace Lamp (连枝青铜宫灯) with flickering tallow flames
 */
function buildPalaceBronzeLamp(bronzeMat, goldMat, flameMat) {
  const lamp = new THREE.Group();
  const flames = [];

  // Sculpted dragon-tortoise / domed lotus base
  const basePts = [
    new THREE.Vector2(0.01, 0.0),
    new THREE.Vector2(0.36, 0.0),
    new THREE.Vector2(0.34, 0.08),
    new THREE.Vector2(0.24, 0.22),
    new THREE.Vector2(0.12, 0.36),
    new THREE.Vector2(0.06, 0.52),
  ];
  const base = new THREE.Mesh(new THREE.LatheGeometry(basePts, 32), bronzeMat);
  base.castShadow = true;
  base.receiveShadow = true;
  lamp.add(base);

  // Central bamboo-jointed bronze stem
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.052, 2.15, 20), bronzeMat);
  stem.position.y = 1.52;
  stem.castShadow = true;
  lamp.add(stem);

  for (let h = 0.75; h <= 2.45; h += 0.42) {
    const node = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.016, 12, 24), goldMat);
    node.rotation.x = Math.PI / 2;
    node.position.y = h;
    lamp.add(node);
  }

  const addLampDishAndFlame = (x, y, z) => {
    const dishPts = [
      new THREE.Vector2(0.01, 0),
      new THREE.Vector2(0.11, 0.02),
      new THREE.Vector2(0.14, 0.065),
      new THREE.Vector2(0.125, 0.07),
      new THREE.Vector2(0.03, 0.025),
    ];
    const dish = new THREE.Mesh(new THREE.LatheGeometry(dishPts, 20), goldMat);
    dish.position.set(x, y, z);
    dish.castShadow = true;
    lamp.add(dish);

    // Teardrop flame mesh
    const fPts = [
      new THREE.Vector2(0.002, 0.0),
      new THREE.Vector2(0.028, 0.03),
      new THREE.Vector2(0.022, 0.075),
      new THREE.Vector2(0.008, 0.12),
      new THREE.Vector2(0.0, 0.155),
    ];
    const flame = new THREE.Mesh(new THREE.LatheGeometry(fPts, 14), flameMat);
    flame.position.set(x, y + 0.035, z);
    lamp.add(flame);
    flames.push(flame);
  };

  // S-scroll bronze branches in two tiers
  const tiers = [
    { y: 1.55, r: 0.36, count: 4, rotOffset: 0 },
    { y: 2.12, r: 0.28, count: 4, rotOffset: Math.PI / 4 },
  ];
  for (const tier of tiers) {
    for (let i = 0; i < tier.count; i++) {
      const a = tier.rotOffset + (i / tier.count) * Math.PI * 2;
      const ex = Math.cos(a) * tier.r;
      const ez = Math.sin(a) * tier.r;
      const branchCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, tier.y - 0.16, 0),
        new THREE.Vector3(ex * 0.48, tier.y - 0.22, ez * 0.48),
        new THREE.Vector3(ex * 0.85, tier.y - 0.02, ez * 0.85),
        new THREE.Vector3(ex, tier.y + 0.06, ez),
      ]);
      const branch = new THREE.Mesh(new THREE.TubeGeometry(branchCurve, 20, 0.016, 10, false), bronzeMat);
      branch.castShadow = true;
      lamp.add(branch);
      addLampDishAndFlame(ex, tier.y + 0.06, ez);
    }
  }
  // Crown apex flame
  addLampDishAndFlame(0, 2.6, 0);

  return { group: lamp, flames };
}

/**
 * Builds a gilded Qin Boshan Incense Burner (错金博山炉)
 */
function buildBoshanBurner(bronzeMat, goldMat) {
  const group = new THREE.Group();
  const pts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(0.18, 0),
    new THREE.Vector2(0.15, 0.04),
    new THREE.Vector2(0.045, 0.12),
    new THREE.Vector2(0.038, 0.28),
    new THREE.Vector2(0.16, 0.38),
    new THREE.Vector2(0.19, 0.48),
    new THREE.Vector2(0.14, 0.58),
    new THREE.Vector2(0.08, 0.69),
    new THREE.Vector2(0.02, 0.78),
    new THREE.Vector2(0.0, 0.82),
  ];
  const body = new THREE.Mesh(new THREE.LatheGeometry(pts, 28), bronzeMat);
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);

  // Sculpted mountain peak reliefs around lid
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const peak = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.2, 6), goldMat);
    peak.position.set(Math.cos(a) * 0.11, 0.58 + (i % 2) * 0.05, Math.sin(a) * 0.11);
    peak.rotation.z = -Math.cos(a) * 0.18;
    peak.rotation.x = Math.sin(a) * 0.18;
    peak.castShadow = true;
    group.add(peak);
  }
  return group;
}

/**
 * Builds Qin-style balustrade segment (寻杖栏杆与望柱)
 */
function buildBalustradeSegment(p1, p2, lacquerRedMat, blackLacquerMat, goldBronzeMat) {
  const group = new THREE.Group();
  const dir = new THREE.Vector3().subVectors(p2, p1);
  const len = dir.length();
  const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
  const angle = Math.atan2(dir.x, dir.z);

  // End posts (望柱)
  for (const pt of [p1, p2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.78, 0.13), blackLacquerMat);
    post.position.set(pt.x, pt.y + 0.39, pt.z);
    post.castShadow = true;
    group.add(post);

    const finial = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.085, 0.14, 16), goldBronzeMat);
    finial.position.set(pt.x, pt.y + 0.85, pt.z);
    group.add(finial);
  }

  // Horizontal rails (寻杖、华板、地栿)
  const railGroup = new THREE.Group();
  railGroup.position.copy(mid);
  railGroup.rotation.y = angle;

  const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, len, 16), lacquerRedMat);
  topRail.rotation.x = Math.PI / 2;
  topRail.position.y = 0.68;
  topRail.castShadow = true;
  railGroup.add(topRail);

  const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, len), blackLacquerMat);
  midRail.position.y = 0.44;
  railGroup.add(midRail);

  const bottomCurb = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, len), blackLacquerMat);
  bottomCurb.position.y = 0.06;
  railGroup.add(bottomCurb);

  // Lattice struts (蜀柱与云拱净瓶)
  const count = Math.max(2, Math.floor(len / 0.48));
  for (let i = 1; i < count; i++) {
    const zOff = -len * 0.5 + (i / count) * len;
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.58, 0.055), lacquerRedMat);
    strut.position.set(0, 0.36, zOff);
    railGroup.add(strut);
  }

  group.add(railGroup);
  return group;
}

/**
 * Creates the full Qin Dynasty Xianyang Palace Grand Hall + Chinese Dreamcore Uncanny Props
 */
export function createQinPalaceScene(textures) {
  const palaceGroup = new THREE.Group();
  const realtimeOnlyObjects = [];
  const animatedFlames = [];
  const animatedBanners = [];
  const smokeWisps = [];

  const daisTopY = 0.96;

  // Core Materials
  const floorMat = new THREE.MeshStandardMaterial({
    map: textures.qinFloorStone.map,
    normalMap: textures.qinFloorStone.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: textures.qinFloorStone.roughnessMap,
    roughness: 1.0,
    metalness: 0.08,
  });

  const stoneDaisMat = new THREE.MeshStandardMaterial({
    map: textures.qinFloorStone.map,
    normalMap: textures.qinFloorStone.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    color: new THREE.Color('#8e949e'),
    roughness: 0.52,
    metalness: 0.08,
  });

  const dragonRampMat = new THREE.MeshStandardMaterial({
    map: textures.stoneRamp.map,
    normalMap: textures.stoneRamp.normalMap,
    normalScale: new THREE.Vector2(1.6, 1.6),
    roughness: 0.48,
    metalness: 0.1,
  });

  const columnLacquerMat = new THREE.MeshPhysicalMaterial({
    map: textures.columnLacquer.map,
    normalMap: textures.columnLacquer.normalMap,
    roughnessMap: textures.columnLacquer.roughnessMap,
    roughness: 0.28,
    metalness: 0.05,
    clearcoat: 0.65,
    clearcoatRoughness: 0.22,
  });

  const blackLacquerMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#121216'),
    roughness: 0.2,
    metalness: 0.08,
    clearcoat: 0.78,
    clearcoatRoughness: 0.16,
  });

  const bronzeMat = new THREE.MeshStandardMaterial({
    map: textures.bronze.map,
    normalMap: textures.bronze.normalMap,
    roughnessMap: textures.bronze.roughnessMap,
    metalnessMap: textures.bronze.metalnessMap,
    roughness: 0.65,
    metalness: 0.85,
  });

  const goldBronzeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d8ad4e'),
    roughness: 0.26,
    metalness: 0.92,
  });

  const screenPanelMat = new THREE.MeshPhysicalMaterial({
    map: textures.dragonScreen.map,
    normalMap: textures.dragonScreen.normalMap,
    roughnessMap: textures.dragonScreen.roughnessMap,
    metalnessMap: textures.dragonScreen.metalnessMap,
    roughness: 0.52,
    metalness: 0.78,
    clearcoat: 0.25,
    clearcoatRoughness: 0.32,
  });

  const flameMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#ffbd59'),
    emissive: new THREE.Color('#ff7b1c'),
    emissiveIntensity: 5.5,
    roughness: 0.2,
  });

  // 1. Vast Damp Qin Stone Floor
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(34, 34), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  palaceGroup.add(floor);

  // Ceremonial Imperial Approach Carpet along floor leading to dais
  const approachCarpetMat = new THREE.MeshStandardMaterial({
    map: textures.imperialCrimsonBorder.map,
    normalMap: textures.imperialCrimsonBorder.normalMap,
    roughnessMap: textures.imperialCrimsonBorder.roughnessMap,
    color: new THREE.Color('#5c1514'),
    roughness: 0.75,
    metalness: 0.15,
  });
  const floorRunner = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.014, 7.6), approachCarpetMat);
  floorRunner.position.set(0, 0.007, 8.35);
  floorRunner.receiveShadow = true;
  palaceGroup.add(floorRunner);

  // 2. Three-Tier Stepped Imperial Dais (三重丹墀高台陛阶)
  const tiers = [
    { w: 9.8, d: 6.8, h: 0.32, y: 0.0 },
    { w: 8.2, d: 5.6, h: 0.32, y: 0.32 },
    { w: 6.6, d: 4.5, h: 0.32, y: 0.64 },
  ];

  for (const t of tiers) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h - 0.05, t.d), stoneDaisMat);
    slab.position.set(0, t.y + (t.h - 0.05) * 0.5, 0);
    slab.castShadow = true;
    slab.receiveShadow = true;
    palaceGroup.add(slab);

    // Overhanging carved top cornice (枭混石线脚)
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.14, 0.055, t.d + 0.14), stoneDaisMat);
    cornice.position.set(0, t.y + t.h - 0.025, 0);
    cornice.castShadow = true;
    cornice.receiveShadow = true;
    palaceGroup.add(cornice);

    // Crimson & bronze waist trim band (束腰朱漆铜饰带)
    const trim = new THREE.Mesh(new THREE.BoxGeometry(t.w + 0.02, 0.05, t.d + 0.02), columnLacquerMat);
    trim.position.set(0, t.y + t.h * 0.52, 0);
    palaceGroup.add(trim);
  }

  // Front Stepped Approaches & Carved Dragon Stone Ramp (z: 2.25 -> 4.55)
  const rampLen = Math.hypot(2.3, daisTopY);
  const rampAngle = Math.atan2(daisTopY, 2.3);

  // Central Carved Dragon Imperial Ramp (螭龙丹陛)
  const dragonRamp = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.18, rampLen), dragonRampMat);
  dragonRamp.position.set(0, daisTopY * 0.5 - 0.04, 3.4);
  dragonRamp.rotation.x = rampAngle;
  dragonRamp.castShadow = true;
  dragonRamp.receiveShadow = true;
  palaceGroup.add(dragonRamp);

  // Left & Right Ceremonial Staircases (左右九级踏道)
  const numSteps = 9;
  for (const side of [-1, 1]) {
    const sx = side * 1.62;
    for (let i = 0; i < numSteps; i++) {
      const stepH = daisTopY / numSteps;
      const stepD = 2.3 / numSteps;
      const yTop = (i + 1) * stepH;
      const zPos = 4.55 - (i + 0.5) * stepD;
      const stepMesh = new THREE.Mesh(new THREE.BoxGeometry(1.18, yTop, stepD + 0.02), stoneDaisMat);
      stepMesh.position.set(sx, yTop * 0.5, zPos);
      stepMesh.castShadow = true;
      stepMesh.receiveShadow = true;
      palaceGroup.add(stepMesh);
    }

    // Sloped ramp balustrades
    palaceGroup.add(
      buildBalustradeSegment(
        new THREE.Vector3(side * 0.86, daisTopY, 2.25),
        new THREE.Vector3(side * 0.86, 0, 4.55),
        columnLacquerMat,
        blackLacquerMat,
        goldBronzeMat
      )
    );
    palaceGroup.add(
      buildBalustradeSegment(
        new THREE.Vector3(side * 2.24, daisTopY, 2.25),
        new THREE.Vector3(side * 2.24, 0, 4.55),
        columnLacquerMat,
        blackLacquerMat,
        goldBronzeMat
      )
    );
  }

  // Dais Perimeter Balustrades
  const bx = 3.22;
  const bz = 2.18;
  palaceGroup.add(
    buildBalustradeSegment(
      new THREE.Vector3(-bx, daisTopY, -bz),
      new THREE.Vector3(bx, daisTopY, -bz),
      columnLacquerMat,
      blackLacquerMat,
      goldBronzeMat
    )
  );
  for (const s of [-1, 1]) {
    palaceGroup.add(
      buildBalustradeSegment(
        new THREE.Vector3(s * bx, daisTopY, -bz),
        new THREE.Vector3(s * bx, daisTopY, bz),
        columnLacquerMat,
        blackLacquerMat,
        goldBronzeMat
      )
    );
    palaceGroup.add(
      buildBalustradeSegment(
        new THREE.Vector3(s * bx, daisTopY, bz),
        new THREE.Vector3(s * 2.24, daisTopY, bz),
        columnLacquerMat,
        blackLacquerMat,
        goldBronzeMat
      )
    );
  }

  // Imperial Woven Rush / Silk Throne Mat (秦代锦缘茵席 - where the throne SHOULD be!)
  const throneMatCarpet = new THREE.Mesh(
    new THREE.BoxGeometry(2.55, 0.018, 2.45),
    new THREE.MeshStandardMaterial({
      map: textures.imperialBlackBrocade.map,
      normalMap: textures.imperialBlackBrocade.normalMap,
      roughness: 0.62,
      metalness: 0.25,
    })
  );
  throneMatCarpet.position.set(0, daisTopY + 0.009, 0.05);
  throneMatCarpet.receiveShadow = true;
  palaceGroup.add(throneMatCarpet);

  const carpetBorder = new THREE.Mesh(new THREE.BoxGeometry(2.72, 0.012, 2.62), approachCarpetMat);
  carpetBorder.position.set(0, daisTopY + 0.006, 0.05);
  carpetBorder.receiveShadow = true;
  palaceGroup.add(carpetBorder);

  // 3. Nine-Panel Black-Lacquer & Gold Coiled-Dragon Throne Screen (九扇黑漆错金蟠龙御座屏风)
  const screenGroup = new THREE.Group();
  screenGroup.position.set(0, daisTopY, -1.52);
  const panelCount = 7;
  const panelW = 0.62;
  const panelH = 3.15;
  for (let i = 0; i < panelCount; i++) {
    const idxFromCenter = i - (panelCount - 1) / 2;
    const absIdx = Math.abs(idxFromCenter);
    const hScale = 1.0 - absIdx * 0.055;
    const ph = panelH * hScale;

    const pHolder = new THREE.Group();
    const angle = -idxFromCenter * 0.13;
    const px = idxFromCenter * (panelW * 0.96);
    const pz = Math.pow(absIdx, 1.7) * 0.085;
    pHolder.position.set(px, 0, pz);
    pHolder.rotation.y = angle;

    // Outer heavy black-lacquer timber frame
    const frame = new THREE.Mesh(new THREE.BoxGeometry(panelW, ph, 0.075), blackLacquerMat);
    frame.position.y = ph * 0.5 + 0.14;
    frame.castShadow = true;
    frame.receiveShadow = true;
    pHolder.add(frame);

    // Gold-inlaid coiled dragon lacquer panel insert
    const artPanel = new THREE.Mesh(new THREE.BoxGeometry(panelW - 0.08, ph - 0.12, 0.085), screenPanelMat);
    artPanel.position.y = ph * 0.5 + 0.14;
    pHolder.add(artPanel);

    // Bronze shoe base & top dragon crest
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(panelW * 0.85, 0.14, 0.24), bronzeMat);
    shoe.position.y = 0.07;
    shoe.castShadow = true;
    pHolder.add(shoe);

    const topCap = new THREE.Mesh(new THREE.BoxGeometry(panelW + 0.04, 0.08, 0.11), goldBronzeMat);
    topCap.position.y = ph + 0.18;
    pHolder.add(topCap);

    screenGroup.add(pHolder);
  }
  palaceGroup.add(screenGroup);

  // 4. Overhead Imperial Coffered Canopy (咸阳宫御座藻井华盖)
  const canopyGroup = new THREE.Group();
  canopyGroup.position.set(0, 5.85, -0.1);
  for (let c = 0; c < 4; c++) {
    const cw = 4.6 - c * 0.78;
    const tierBox = new THREE.Mesh(
      new THREE.BoxGeometry(cw, 0.22, cw * 0.88),
      c % 2 === 0 ? blackLacquerMat : columnLacquerMat
    );
    tierBox.position.y = c * 0.22;
    tierBox.rotation.y = c >= 2 ? Math.PI / 4 : 0;
    canopyGroup.add(tierBox);

    const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(cw + 0.06, 0.04, cw * 0.88 + 0.06), goldBronzeMat);
    goldTrim.position.y = c * 0.22 - 0.09;
    goldTrim.rotation.y = c >= 2 ? Math.PI / 4 : 0;
    canopyGroup.add(goldTrim);
  }
  palaceGroup.add(canopyGroup);

  // 5. Colossal Crimson-Lacquer Columns, Stone Plinths, Qin Dougong & Coffered Ceiling
  const colZList = [-5.6, -1.8, 2.0, 5.8, 9.6];
  const colXList = [-5.2, 5.2];
  const columnHeight = 7.4;

  for (const cz of colZList) {
    for (const cx of colXList) {
      const colUnit = new THREE.Group();
      colUnit.position.set(cx, 0, cz);

      // Carved stone plinth (覆盆柱础) + bronze band (铜釭)
      const plinthSq = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.16, 1.18), stoneDaisMat);
      plinthSq.position.y = 0.08;
      plinthSq.receiveShadow = true;
      colUnit.add(plinthSq);

      const plinthDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 0.26, 28), stoneDaisMat);
      plinthDrum.position.y = 0.29;
      plinthDrum.castShadow = true;
      plinthDrum.receiveShadow = true;
      colUnit.add(plinthDrum);

      const bronzeCollar = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 12, 28), goldBronzeMat);
      bronzeCollar.rotation.x = Math.PI / 2;
      bronzeCollar.position.y = 0.44;
      colUnit.add(bronzeCollar);

      // Tapered colossal cinnabar column (朱漆梭柱)
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.41, columnHeight, 32), columnLacquerMat);
      shaft.position.y = 0.42 + columnHeight * 0.5;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      colUnit.add(shaft);

      // Upper bronze astragal ring
      const upperRing = new THREE.Mesh(new THREE.TorusGeometry(0.37, 0.025, 12, 28), goldBronzeMat);
      upperRing.rotation.x = Math.PI / 2;
      upperRing.position.y = columnHeight + 0.1;
      colUnit.add(upperRing);

      // Qin Dougong bracket cluster
      const dougong = buildDougongCluster(columnLacquerMat, blackLacquerMat, goldBronzeMat);
      dougong.position.y = columnHeight + 0.36;
      colUnit.add(dougong);

      palaceGroup.add(colUnit);
    }

    // Transverse monumental black-and-red beam spanning across the nave
    const mainBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.46, 0.44), blackLacquerMat);
    mainBeam.position.set(0, columnHeight + 1.38, cz);
    mainBeam.castShadow = true;
    palaceGroup.add(mainBeam);

    const subBeam = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.32, 0.34), columnLacquerMat);
    subBeam.position.set(0, columnHeight + 1.05, cz);
    palaceGroup.add(subBeam);
  }

  // Longitudinal tie beams (额枋)
  for (const cx of colXList) {
    const tieBeam = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 18.0), columnLacquerMat);
    tieBeam.position.set(cx, columnHeight + 0.32, 2.0);
    palaceGroup.add(tieBeam);
  }

  // Dark Hall Perimeter Walls, Ceiling & Glowing Dreamcore Clerestory Lattice Windows
  const wallMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#14151b'),
    roughness: 0.82,
    metalness: 0.05,
  });

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(22, 10.5, 0.5), wallMat);
  backWall.position.set(0, 5.25, -7.8);
  backWall.receiveShadow = true;
  palaceGroup.add(backWall);

  // Decorative Qin dado crimson wainscotting on rear wall
  const rearDado = new THREE.Mesh(new THREE.BoxGeometry(21.6, 1.8, 0.55), columnLacquerMat);
  rearDado.position.set(0, 0.9, -7.78);
  palaceGroup.add(rearDado);

  for (const side of [-1, 1]) {
    const sideWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 10.5, 24), wallMat);
    sideWall.position.set(side * 10.2, 5.25, 3.0);
    sideWall.receiveShadow = true;
    palaceGroup.add(sideWall);

    // Glowing Clerestory Lattice Windows (直棂高窗 - misty cyan-blue twilight)
    const windowGlowMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#8ec8e8'),
      emissive: new THREE.Color('#5ea8d6'),
      emissiveIntensity: 2.2,
      roughness: 0.3,
    });

    for (const wz of [-3.6, 0.2, 4.0]) {
      const winGroup = new THREE.Group();
      winGroup.position.set(side * 9.9, 6.2, wz);
      winGroup.rotation.y = -side * (Math.PI / 2);

      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.55), windowGlowMat);
      winGroup.add(pane);

      // Vertical Qin mullion bars (直棂)
      for (let mx = -0.95; mx <= 0.96; mx += 0.19) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.6, 0.06), columnLacquerMat);
        bar.position.set(mx, 0, 0.03);
        winGroup.add(bar);
      }
      const frameTop = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.09, 0.09), blackLacquerMat);
      frameTop.position.set(0, 0.8, 0.03);
      winGroup.add(frameTop);
      const frameBot = frameTop.clone();
      frameBot.position.set(0, -0.8, 0.03);
      winGroup.add(frameBot);

      palaceGroup.add(winGroup);
    }
  }

  // Coffered Dark Palace Roof Ceiling
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(22, 24), blackLacquerMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 9.2, 3.0);
  palaceGroup.add(ceiling);

  // 6. Qin Ceremonial Bronzes & Hanging Small-Seal Banners
  for (const sx of [-1, 1]) {
    // Monumental Bronze Fang-Ding flanking front of dais
    const ding = buildBronzeFangDing(bronzeMat, goldBronzeMat);
    ding.position.set(sx * 3.35, 0, 4.35);
    ding.rotation.y = sx * -0.15;
    palaceGroup.add(ding);

    // Tall Multi-Branch Bronze Palace Lamps on the Imperial Dais
    const { group: lampGroup, flames } = buildPalaceBronzeLamp(bronzeMat, goldBronzeMat, flameMat);
    lampGroup.position.set(sx * 2.28, daisTopY, -0.45);
    palaceGroup.add(lampGroup);
    animatedFlames.push(...flames);

    // Warm physical point light for each bronze lamp
    const lampLight = new THREE.PointLight(0xff9436, 4.2, 9.5, 1.8);
    lampLight.position.set(sx * 2.28, daisTopY + 2.15, -0.45);
    palaceGroup.add(lampLight);

    // Boshan Incense Burners on Dais front corners
    const burner = buildBoshanBurner(bronzeMat, goldBronzeMat);
    burner.position.set(sx * 1.88, daisTopY, 1.38);
    palaceGroup.add(burner);

    // Curling Translucent Incense Smoke Ribbons (realtime only so path tracer rays aren't blocked)
    for (let w = 0; w < 3; w++) {
      const wispCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.06 * (w - 1), 0.35, 0.04),
        new THREE.Vector3(-0.08 * (w - 1), 0.78, -0.05),
        new THREE.Vector3(0.1 * (w - 1), 1.32, 0.06),
      ]);
      const wispGeo = new THREE.TubeGeometry(wispCurve, 24, 0.022 + w * 0.01, 8, false);
      const wispMat = new THREE.MeshBasicMaterial({
        color: 0xbfd0dc,
        transparent: true,
        opacity: 0.09,
        depthWrite: false,
      });
      const wisp = new THREE.Mesh(wispGeo, wispMat);
      wisp.position.set(sx * 1.88, daisTopY + 0.8, 1.38);
      palaceGroup.add(wisp);
      smokeWisps.push({ mesh: wisp, baseX: sx * 1.88, phase: w * 2.1 + sx });
      realtimeOnlyObjects.push(wisp);
    }

    // Hanging Qin Small-Seal Silk Banners beside inner pillars
    for (const bzPos of [-1.8, 2.0]) {
      const bannerPivot = new THREE.Group();
      bannerPivot.position.set(sx * 4.35, 6.2, bzPos);

      const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.95, 12), goldBronzeMat);
      crossbar.rotation.z = Math.PI / 2;
      bannerPivot.add(crossbar);

      const clothGeo = new THREE.PlaneGeometry(0.76, 3.6, 8, 28);
      clothGeo.translate(0, -1.8, 0);
      const clothMat = new THREE.MeshStandardMaterial({
        map: textures.bannerMap,
        roughness: 0.65,
        metalness: 0.15,
        side: THREE.DoubleSide,
      });
      const cloth = new THREE.Mesh(clothGeo, clothMat);
      cloth.castShadow = true;
      bannerPivot.add(cloth);
      palaceGroup.add(bannerPivot);

      animatedBanners.push({
        mesh: cloth,
        origPos: clothGeo.attributes.position.array.slice(),
        phase: bzPos * 0.7 + sx,
      });
    }
  }

  // 7. CHINESE DREAMCORE UNCANNY PROPS (中式梦核灵魂细节：咸阳宫丹墀上的老式公牛风插线板 + 塑料兑币筐!)
  const dreamcoreProps = new THREE.Group();

  // A) Cheap 2000s White & Blue Plastic Extension Power Strip (多孔插线板) on the Imperial Dais
  const stripGroup = new THREE.Group();
  stripGroup.position.set(1.08, daisTopY, -0.42);
  stripGroup.rotation.y = -0.42;

  const stripWhiteMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#dfddd2'),
    roughness: 0.42,
    metalness: 0.02,
  });
  const stripBlueMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#2c5e9e'),
    roughness: 0.45,
    metalness: 0.02,
  });
  const stripBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.032, 0.095), stripWhiteMat);
  stripBody.position.y = 0.016;
  stripBody.castShadow = true;
  stripBody.receiveShadow = true;
  stripGroup.add(stripBody);

  const stripTopFace = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.006, 0.075), stripBlueMat);
  stripTopFace.position.y = 0.033;
  stripGroup.add(stripTopFace);

  // Glowing red neon power rocker switch on the extension strip!
  const rockerSwitch = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.012, 0.014),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ff2b1c'),
      emissive: new THREE.Color('#ff2211'),
      emissiveIntensity: 4.5,
      roughness: 0.25,
    })
  );
  rockerSwitch.position.set(-0.095, 0.038, 0);
  stripGroup.add(rockerSwitch);

  // Black 3-prong plug plugged into the power strip
  const blackCordMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#191a1d'),
    roughness: 0.58,
    metalness: 0.05,
  });
  const plugHead = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.032, 0.038), blackCordMat);
  plugHead.position.set(0.03, 0.048, 0);
  plugHead.castShadow = true;
  stripGroup.add(plugHead);
  dreamcoreProps.add(stripGroup);

  // Tangled black rubber power cable snaking from Kiddie Ride rear (-Z) to Power Strip & off Dais
  const cordToRide = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, daisTopY + 0.08, -0.62),
    new THREE.Vector3(0.32, daisTopY + 0.014, -0.78),
    new THREE.Vector3(0.68, daisTopY + 0.014, -0.68),
    new THREE.Vector3(0.95, daisTopY + 0.016, -0.52),
    new THREE.Vector3(1.09, daisTopY + 0.055, -0.43),
  ]);
  const cordMesh1 = new THREE.Mesh(new THREE.TubeGeometry(cordToRide, 40, 0.009, 10, false), blackCordMat);
  cordMesh1.castShadow = true;
  dreamcoreProps.add(cordMesh1);

  const cordToWall = new THREE.CatmullRomCurve3([
    new THREE.Vector3(1.21, daisTopY + 0.016, -0.36),
    new THREE.Vector3(1.75, daisTopY + 0.014, -0.65),
    new THREE.Vector3(2.45, daisTopY + 0.014, -1.35),
    new THREE.Vector3(3.15, daisTopY + 0.014, -1.95),
  ]);
  const cordMesh2 = new THREE.Mesh(new THREE.TubeGeometry(cordToWall, 36, 0.009, 10, false), blackCordMat);
  cordMesh2.castShadow = true;
  dreamcoreProps.add(cordMesh2);

  // B) Cheap Red Plastic Coin Basket (超市门口同款红色塑料装币小筐 + 散落一元硬币)
  const basketGroup = new THREE.Group();
  basketGroup.position.set(-1.05, daisTopY, 0.58);
  basketGroup.rotation.y = 0.35;
  const basketPts = [
    new THREE.Vector2(0.005, 0.004),
    new THREE.Vector2(0.095, 0.004),
    new THREE.Vector2(0.125, 0.085),
    new THREE.Vector2(0.138, 0.088),
    new THREE.Vector2(0.118, 0.082),
    new THREE.Vector2(0.09, 0.012),
    new THREE.Vector2(0.005, 0.012),
  ];
  const basketMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cc2c2c'),
    roughness: 0.42,
    metalness: 0.02,
  });
  const basketMesh = new THREE.Mesh(new THREE.LatheGeometry(basketPts, 24), basketMat);
  basketMesh.castShadow = true;
  basketMesh.receiveShadow = true;
  basketGroup.add(basketMesh);

  const coinMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#d6dadf'),
    roughness: 0.22,
    metalness: 0.94,
  });
  const coinGeo = new THREE.CylinderGeometry(0.0125, 0.0125, 0.0022, 18);
  for (let c = 0; c < 26; c++) {
    const coin = new THREE.Mesh(coinGeo, coinMat);
    const rad = Math.random() * 0.072;
    const ang = Math.random() * Math.PI * 2;
    coin.position.set(Math.cos(ang) * rad, 0.014 + c * 0.0014, Math.sin(ang) * rad);
    coin.rotation.set((Math.random() - 0.5) * 0.35, Math.random() * Math.PI, (Math.random() - 0.5) * 0.35);
    basketGroup.add(coin);
  }
  dreamcoreProps.add(basketGroup);

  // Two stray 1-yuan coins dropped directly onto the imperial carpet
  for (const [cx, cz] of [
    [-0.82, 0.72],
    [-0.76, 0.66],
  ]) {
    const strayCoin = new THREE.Mesh(coinGeo, coinMat);
    strayCoin.position.set(cx, daisTopY + 0.02, cz);
    strayCoin.rotation.y = cx * 3.0;
    dreamcoreProps.add(strayCoin);
  }

  palaceGroup.add(dreamcoreProps);

  // 8. Diagonal Volumetric-Style Tyndall God-Ray Shafts from High Windows (丁达尔梦核光雾束)
  const godRayMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color('#77b9e6'),
    transparent: true,
    opacity: 0.036,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const gz of [-2.4, 0.6]) {
    const rayGeo = new THREE.ConeGeometry(2.4, 12.8, 24, 1, true);
    const ray = new THREE.Mesh(rayGeo, godRayMat);
    ray.position.set(-3.8, 3.6, gz);
    ray.rotation.z = -0.82;
    ray.rotation.x = 0.08;
    palaceGroup.add(ray);
    realtimeOnlyObjects.push(ray);
  }

  // Floating Liminal Dust Motes in the Palace Air
  const moteCount = 260;
  const motePositions = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePositions[i * 3] = (Math.random() - 0.5) * 11.0;
    motePositions[i * 3 + 1] = 0.4 + Math.random() * 6.0;
    motePositions[i * 3 + 2] = -3.0 + Math.random() * 9.5;
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  // Soft round bokeh sprite texture for floating palace dust motes
  const moteCanvas = document.createElement('canvas');
  moteCanvas.width = 32;
  moteCanvas.height = 32;
  const mctx = moteCanvas.getContext('2d');
  const mGrad = mctx.createRadialGradient(16, 16, 0, 16, 16, 16);
  mGrad.addColorStop(0, 'rgba(255,255,255,1)');
  mGrad.addColorStop(0.45, 'rgba(210,235,255,0.55)');
  mGrad.addColorStop(1, 'rgba(210,235,255,0)');
  mctx.fillStyle = mGrad;
  mctx.fillRect(0, 0, 32, 32);
  const moteTex = new THREE.CanvasTexture(moteCanvas);

  const moteMat = new THREE.PointsMaterial({
    color: 0xcbe4f8,
    map: moteTex,
    size: 0.048,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const dustMotes = new THREE.Points(moteGeo, moteMat);
  palaceGroup.add(dustMotes);
  realtimeOnlyObjects.push(dustMotes);

  // Update helper for subtle palace ambient life (flames, incense smoke, banners, motes)
  function updatePalace(elapsed) {
    for (let i = 0; i < animatedFlames.length; i++) {
      const f = animatedFlames[i];
      const flicker = 1.0 + Math.sin(elapsed * 11.3 + i * 1.7) * 0.12 + Math.cos(elapsed * 17.9 + i) * 0.07;
      f.scale.set(1.0, flicker, 1.0);
      f.rotation.z = Math.sin(elapsed * 6.4 + i * 2.3) * 0.08;
    }

    for (const w of smokeWisps) {
      w.mesh.rotation.y = elapsed * 0.35 + w.phase;
      w.mesh.position.x = w.baseX + Math.sin(elapsed * 0.9 + w.phase) * 0.025;
    }

    for (const b of animatedBanners) {
      const posAttr = b.mesh.geometry.attributes.position;
      const arr = posAttr.array;
      const orig = b.origPos;
      for (let k = 0; k < arr.length; k += 3) {
        const yFactor = Math.min(1, -orig[k + 1] / 3.6);
        arr[k + 2] =
          orig[k + 2] +
          Math.sin(elapsed * 1.25 + orig[k + 1] * 1.8 + b.phase) * 0.045 * yFactor * yFactor;
      }
      posAttr.needsUpdate = true;
      b.mesh.geometry.computeVertexNormals();
    }

    const mp = dustMotes.geometry.attributes.position.array;
    for (let i = 0; i < moteCount; i++) {
      mp[i * 3 + 1] += 0.0018;
      mp[i * 3] += Math.sin(elapsed * 0.5 + i) * 0.0008;
      if (mp[i * 3 + 1] > 6.4) mp[i * 3 + 1] = 0.4;
    }
    dustMotes.geometry.attributes.position.needsUpdate = true;
  }

  return {
    group: palaceGroup,
    daisTopY,
    realtimeOnlyObjects,
    updatePalace,
  };
}
