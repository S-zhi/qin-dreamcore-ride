import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { WebGLPathTracer } from 'three-gpu-pathtracer';

import { createPBRTextureLibrary } from './textures/pbrTextures.js';
import { createQinPalaceScene } from './models/palace.js';
import { createPleasantGoatKiddieRide } from './models/kiddieRide.js';
import { createQinShiHuang } from './models/qinShiHuang.js';
import { DreamcoreKiddieAudio } from './audio/dreamcoreAudio.js';

// Custom Chinese Dreamcore Filmic Color Grading, Chromatic Aberration, Halation & Micro-Grain Shader
const DreamcorePostShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uIntensity: { value: 0.58 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uIntensity;
    varying vec2 vUv;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 centered = vUv - 0.5;
      float dist = length(centered);

      // Subtle nostalgic lens chromatic dispersion toward frame edges
      vec2 caOffset = centered * dist * 0.0045 * uIntensity;
      float r = texture2D(tDiffuse, vUv + caOffset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - caOffset).b;
      vec3 col = vec3(r, g, b);

      // Liminal Chinese Dreamcore grade: cool cyan-indigo shadow nostalgia + warm halation in highlights
      float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = vec3(0.012, 0.024, 0.038) * (1.0 - smoothstep(0.0, 0.35, lum));
      vec3 highlightWarm = vec3(0.035, 0.014, 0.022) * smoothstep(0.45, 1.0, lum);
      col += (shadowTint + highlightWarm) * uIntensity;

      // Subtle analog VHS/film micro-grain
      float grain = (hash12(vUv * vec2(1280.0, 720.0) + fract(uTime * 13.7)) - 0.5) * 0.032 * uIntensity;
      col += grain;

      // Atmospheric liminal vignette
      float vig = 1.0 - smoothstep(0.42, 0.96, dist) * 0.38 * (0.4 + 0.6 * uIntensity);
      col *= vig;

      gl_FragColor = vec4(max(col, vec3(0.0)), 1.0);
    }
  `,
};

async function initApp() {
  const container = document.getElementById('canvas-container');
  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingStatus = document.getElementById('loading-status');

  const setStatus = (msg) => {
    if (loadingStatus) loadingStatus.textContent = msg;
  };

  // Give UI one paint frame before heavy procedural sculpting & texture synthesis
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 30)));

  // 1. WebGLRenderer Setup
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#090d14');
  scene.fog = new THREE.FogExp2('#0b111b', 0.038);

  const camera = new THREE.PerspectiveCamera(
    42,
    window.innerWidth / window.innerHeight,
    0.08,
    65
  );
  camera.position.set(2.55, 2.38, 3.55);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 0.55;
  controls.maxDistance = 14.5;
  controls.target.set(0, 1.84, 0.12);
  controls.update();

  // 2. Generate High-Resolution 1024px Procedural PBR Textures & HDRI
  setStatus('正在织造秦制玄衣十二章锦纹、做旧塑料贴纸与咸阳宫 HDR 环境光...');
  await new Promise((r) => setTimeout(r, 20));
  const textures = createPBRTextureLibrary();
  scene.environment = textures.envMap;
  scene.environmentIntensity = 0.92;

  // 3. Build Qin Dynasty Xianyang Palace Architecture & Dreamcore Props
  setStatus('正在筑造秦咸阳宫三重丹墀、蟠龙屏风、斗拱巨柱与青铜礼器...');
  await new Promise((r) => setTimeout(r, 20));
  const palace = createQinPalaceScene(textures);
  scene.add(palace.group);

  // 4. Sculpt Weathered Pleasant Goat Kiddie Ride + Flashing LEDs
  setStatus('正在塑形做旧喜羊羊玻璃钢摇摇车、偏心弹簧连杆与五彩跑马灯...');
  await new Promise((r) => setTimeout(r, 20));
  const ride = createPleasantGoatKiddieRide(textures);
  // Place right at the Imperial Throne position on top of the three-tier Dais!
  ride.group.position.set(0, palace.daisTopY + 0.018, 0.14);
  scene.add(ride.group);

  // 5. Sculpt Non-Geometric Qin Shi Huang + 24-Strand Jade Crown + Draped Guangxiu Robes
  setStatus('正在雕刻秦始皇写实骨相五官、二十四旒冕冠与垂胡广袖玉佩...');
  await new Promise((r) => setTimeout(r, 20));
  const emperor = createQinShiHuang(textures, ride.anchors);
  ride.rockerPivot.add(emperor.group);

  // 6. Cinematic Palace & Dreamcore Lighting Rig (Real-Time Shadows + GPU Path Tracer Physical Lights)
  // High Clerestory Misty Twilight Key Spotlight
  const keySpot = new THREE.SpotLight(0xa6d6ff, 58, 22, 0.52, 0.72, 1.6);
  keySpot.position.set(-4.6, 7.2, 4.8);
  keySpot.target.position.set(0, 1.65, 0.15);
  keySpot.castShadow = true;
  keySpot.shadow.mapSize.set(2048, 2048);
  keySpot.shadow.camera.near = 2.0;
  keySpot.shadow.camera.far = 18.0;
  keySpot.shadow.bias = -0.00025;
  scene.add(keySpot);
  scene.add(keySpot.target);

  // Warm Imperial Palace Lantern Rim/Sculpting Spotlight
  const warmRimSpot = new THREE.SpotLight(0xffad58, 38, 18, 0.58, 0.78, 1.6);
  warmRimSpot.position.set(4.4, 4.8, 2.6);
  warmRimSpot.target.position.set(0, 1.7, 0.12);
  warmRimSpot.castShadow = true;
  warmRimSpot.shadow.mapSize.set(2048, 2048);
  warmRimSpot.shadow.camera.near = 1.5;
  warmRimSpot.shadow.camera.far = 15.0;
  warmRimSpot.shadow.bias = -0.0003;
  scene.add(warmRimSpot);
  scene.add(warmRimSpot.target);

  // Gentle Frontal Craniofacial & Brocade Detail Fill Light
  const faceFillLight = new THREE.DirectionalLight(0xffe9d6, 0.95);
  faceFillLight.position.set(0.6, 2.6, 5.2);
  scene.add(faceFillLight);

  // Subtle Eerie Cyan Back-Rim separating black crown & robes from dark dragon screen
  const screenBackRim = new THREE.SpotLight(0x52b8ff, 22, 9, 0.7, 0.85, 1.7);
  screenBackRim.position.set(0, 3.8, -1.15);
  screenBackRim.target.position.set(0, 1.65, 0.2);
  scene.add(screenBackRim);
  scene.add(screenBackRim.target);

  // 7. Real-Time Post-Processing Pipeline: RenderPass -> GTAOPass -> UnrealBloomPass -> DreamcoreShaderPass -> OutputPass
  const renderTarget = new THREE.WebGLRenderTarget(window.innerWidth, window.innerHeight, {
    type: THREE.HalfFloatType,
    samples: 4,
  });
  const composer = new EffectComposer(renderer, renderTarget);

  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);

  const gtaoPass = new GTAOPass(scene, camera, window.innerWidth, window.innerHeight);
  gtaoPass.output = GTAOPass.OUTPUT.Default;
  gtaoPass.blendIntensity = 0.85;
  gtaoPass.updateGtaoMaterial({
    radius: 0.28,
    distanceExponent: 1.5,
    thickness: 0.65,
    scale: 1.0,
    samples: 16,
  });

  // Hide additive volumetric cones & smoke ribbons during GTAO depth/normal G-buffer generation
  const origGtaoRender = gtaoPass.render.bind(gtaoPass);
  gtaoPass.render = function (r, writeBuffer, readBuffer, deltaTime, maskActive) {
    for (const obj of palace.realtimeOnlyObjects) obj.visible = false;
    origGtaoRender(r, writeBuffer, readBuffer, deltaTime, maskActive);
    for (const obj of palace.realtimeOnlyObjects) obj.visible = true;
  };
  composer.addPass(gtaoPass);

  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.34,
    0.48,
    1.35
  );
  composer.addPass(bloomPass);

  const dreamcorePass = new ShaderPass(DreamcorePostShader);
  composer.addPass(dreamcorePass);

  const outputPass = new OutputPass();
  composer.addPass(outputPass);

  // Overhead soft area GI diffuser inside canopy for crisp, well-lit GPU Path Tracing inside enclosed palace
  const ptAreaLightPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 5.2),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#dceeff'),
      emissive: new THREE.Color('#bfdfff'),
      emissiveIntensity: 6.5,
      roughness: 1.0,
      side: THREE.DoubleSide,
    })
  );
  ptAreaLightPanel.rotation.x = Math.PI / 2;
  ptAreaLightPanel.position.set(0, 5.55, 0.8);
  ptAreaLightPanel.visible = false;
  scene.add(ptAreaLightPanel);

  const ptFrontBouncePanel = new THREE.Mesh(
    new THREE.PlaneGeometry(4.5, 3.2),
    new THREE.MeshStandardMaterial({
      color: new THREE.Color('#ffe5c4'),
      emissive: new THREE.Color('#ffd6a6'),
      emissiveIntensity: 3.8,
      roughness: 1.0,
    })
  );
  ptFrontBouncePanel.position.set(0, 2.8, 5.8);
  ptFrontBouncePanel.rotation.y = Math.PI;
  ptFrontBouncePanel.visible = false;
  scene.add(ptFrontBouncePanel);

  // 8. GPU Progressive Path Tracer Engine (three-gpu-pathtracer)
  let pathTracer = null;
  let isPathTracing = false;
  let isBuildingBVH = false;

  async function enablePathTracingMode(enable) {
    if (enable === isPathTracing || isBuildingBVH) return;

    const ptBadge = document.getElementById('pt-badge');
    const modeBtnRealtime = document.getElementById('btn-mode-realtime');
    const modeBtnPathtrace = document.getElementById('btn-mode-pathtrace');

    if (enable) {
      isBuildingBVH = true;
      if (ptBadge) {
        ptBadge.classList.remove('hidden');
        ptBadge.textContent = '正在构建 BVH 光追加速结构...';
      }

      // Hide fake volumetric meshes & enable physical area softboxes for enclosed interior GI
      for (const obj of palace.realtimeOnlyObjects) obj.visible = false;
      ptAreaLightPanel.visible = true;
      ptFrontBouncePanel.visible = true;
      scene.fog = null;

      await new Promise((r) => setTimeout(r, 40));

      try {
        if (!pathTracer) {
          pathTracer = new WebGLPathTracer(renderer);
          pathTracer.bounces = 3;
          pathTracer.transmissiveBounces = 2;
          pathTracer.filterGlossyFactor = 0.65;
          pathTracer.renderScale = 0.68;
          pathTracer.lowResScale = 0.3;
          pathTracer.dynamicLowRes = true;
          pathTracer.synchronizeRenderSize = true;
          pathTracer.tiles.set(2, 2);
        }
        scene.updateMatrixWorld(true);
        pathTracer.setScene(scene, camera);
        isPathTracing = true;
        modeBtnRealtime?.classList.remove('active-pill');
        modeBtnPathtrace?.classList.add('active-pill');
      } catch (err) {
        console.error('PathTracer initialization error:', err);
        for (const obj of palace.realtimeOnlyObjects) obj.visible = true;
        ptAreaLightPanel.visible = false;
        ptFrontBouncePanel.visible = false;
        scene.fog = new THREE.FogExp2('#0b111b', 0.038);
        if (ptBadge) ptBadge.textContent = '光追初始化回退至实时PBR';
      } finally {
        isBuildingBVH = false;
      }
    } else {
      isPathTracing = false;
      for (const obj of palace.realtimeOnlyObjects) obj.visible = true;
      ptAreaLightPanel.visible = false;
      ptFrontBouncePanel.visible = false;
      scene.fog = new THREE.FogExp2('#0b111b', 0.038);
      if (ptBadge) ptBadge.classList.add('hidden');
      modeBtnPathtrace?.classList.remove('active-pill');
      modeBtnRealtime?.classList.add('active-pill');
    }
  }

  controls.addEventListener('change', () => {
    if (isPathTracing && pathTracer) {
      pathTracer.updateCamera();
    }
  });

  // 9. Nonlinear Eccentric Crank-Rocker Kinematics & Inertial Lag State
  const physicsState = {
    rockSpeed: 1.0,
    phase: 0,
    prevPitch: 0,
    prevVel: 0,
    delayedPitch: 0,
    delayedPitchVel: 0,
    headPitchLag: 0,
    headPitchVel: 0,
    delayedRoll: 0,
    coinSecondsLeft: 59,
    coinAccum: 0,
  };

  function stepNonlinearKinematics(dt, elapsed) {
    const safeDt = Math.min(0.05, Math.max(0.001, dt));
    const omega = 2.65 * physicsState.rockSpeed;
    physicsState.phase += safeDt * omega;
    const wt = physicsState.phase;

    // Nonlinear crank-rocker mapping: motor labors slower on backward up-tilt under Emperor's weight,
    // dips forward briskly, and rebounds off the front coil spring!
    const warpedPhase = wt + 0.26 * Math.sin(wt) - 0.085 * Math.cos(2.0 * wt);
    const mainPitch = Math.sin(warpedPhase) * 0.205 + 0.024;
    const springBounce = Math.sin(3.0 * wt + 0.7) * 0.014 * Math.max(0, -Math.sin(wt));
    const pitch = (mainPitch + springBounce) * Math.min(1.3, physicsState.rockSpeed > 0.01 ? 1.0 : 0.0);

    // Loose worn supermarket ride bearing lateral wobble + vertical crank heave + 26Hz AC motor buzz
    const roll =
      (Math.sin(wt * 0.5 + 0.4) * 0.024 + Math.cos(wt * 1.5) * 0.011) *
      (physicsState.rockSpeed > 0.01 ? 1.0 : 0.0);
    const heave =
      (Math.cos(warpedPhase * 2.0) * 0.018 + Math.sin(warpedPhase) * 0.015) *
      (physicsState.rockSpeed > 0.01 ? 1.0 : 0.0);
    const motorBuzz =
      physicsState.rockSpeed > 0.05 ? Math.sin(elapsed * 165.0) * 0.0009 : 0;

    const pitchVel = (pitch - physicsState.prevPitch) / safeDt;
    const pitchAccel = (pitchVel - physicsState.prevVel) / safeDt;
    physicsState.prevPitch = pitch;
    physicsState.prevVel = pitchVel;

    // Second-order underdamped inertial follow-through for Emperor's spine & head ("前仰后合")
    const spineAcc =
      (pitch * 1.18 - physicsState.delayedPitch) * 22.0 - physicsState.delayedPitchVel * 4.2;
    physicsState.delayedPitchVel += spineAcc * safeDt;
    physicsState.delayedPitch += physicsState.delayedPitchVel * safeDt;

    const headAcc =
      (physicsState.delayedPitch * 1.12 - physicsState.headPitchLag) * 18.0 -
      physicsState.headPitchVel * 3.8;
    physicsState.headPitchVel += headAcc * safeDt;
    physicsState.headPitchLag += physicsState.headPitchVel * safeDt;

    physicsState.delayedRoll += (roll - physicsState.delayedRoll) * Math.min(1, safeDt * 7.5);

    return {
      pitch,
      roll,
      heave,
      motorBuzz,
      pitchVel: THREE.MathUtils.clamp(pitchVel, -3, 3),
      pitchAccel: THREE.MathUtils.clamp(pitchAccel, -15, 15),
      delayedPitch: physicsState.delayedPitch,
      headPitchLag: physicsState.headPitchLag,
      delayedRoll: physicsState.delayedRoll,
    };
  }

  // 10. Camera Presets & Smooth Cinematic Transitions
  const CAMERA_PRESETS = [
    {
      name: '全景·咸阳梦核',
      pos: new THREE.Vector3(2.55, 2.38, 3.55),
      target: new THREE.Vector3(0, 1.84, 0.12),
    },
    {
      name: '近景·始皇乘羊',
      pos: new THREE.Vector3(1.58, 2.08, 1.95),
      target: new THREE.Vector3(0, 1.82, 0.12),
    },
    {
      name: '特写·帝王冕颜',
      pos: new THREE.Vector3(0.62, 2.36, 0.68),
      target: new THREE.Vector3(0, 2.22, -0.18),
    },
    {
      name: '特写·做旧喜羊羊',
      pos: new THREE.Vector3(-0.98, 1.82, 1.72),
      target: new THREE.Vector3(0, 1.66, 0.48),
    },
    {
      name: '仰视·丹墀龙屏',
      pos: new THREE.Vector3(0.0, 0.88, 4.55),
      target: new THREE.Vector3(0, 1.98, 0.05),
    },
  ];

  let activeCamTween = null;
  let autoOrbit = false;

  function flyToPreset(idx) {
    const p = CAMERA_PRESETS[idx];
    if (!p) return;
    activeCamTween = {
      startPos: camera.position.clone(),
      endPos: p.pos.clone(),
      startTarget: controls.target.clone(),
      endTarget: p.target.clone(),
      t: 0,
    };
    document.querySelectorAll('[data-cam]').forEach((el) => {
      el.classList.toggle('active-pill', Number(el.dataset.cam) === idx);
    });
  }

  // 11. Audio & UI Wiring
  const audio = new DreamcoreKiddieAudio();

  const btnAudio = document.getElementById('btn-audio');
  const btnCoin = document.getElementById('btn-coin');
  const selectTrack = document.getElementById('select-track');
  const sliderRock = document.getElementById('slider-rock');
  const sliderDream = document.getElementById('slider-dream');
  const toggleAo = document.getElementById('toggle-ao');
  const btnAutoOrbit = document.getElementById('btn-orbit');
  const entryToast = document.getElementById('dreamcore-toast');

  const syncAudioButtonUI = () => {
    if (!btnAudio) return;
    btnAudio.textContent = audio.isPlaying ? '🔊 儿歌播放中' : '🔇 开启摇摇车儿歌';
    btnAudio.classList.toggle('active-pill', audio.isPlaying);
  };

  btnAudio?.addEventListener('click', () => {
    audio.toggle();
    syncAudioButtonUI();
    entryToast?.classList.add('opacity-0', 'pointer-events-none');
  });

  btnCoin?.addEventListener('click', async () => {
    physicsState.coinSecondsLeft = 99;
    if (physicsState.rockSpeed < 0.2) {
      physicsState.rockSpeed = 1.0;
      if (sliderRock) sliderRock.value = '1.0';
    }
    await audio.playCoinInsert();
    syncAudioButtonUI();
    entryToast?.classList.add('opacity-0', 'pointer-events-none');
  });

  entryToast?.addEventListener('click', async () => {
    await audio.playCoinInsert();
    syncAudioButtonUI();
    entryToast.classList.add('opacity-0', 'pointer-events-none');
  });

  selectTrack?.addEventListener('change', (e) => {
    audio.setTrack(Number(e.target.value));
    if (!audio.isPlaying) {
      audio.start();
      syncAudioButtonUI();
    }
  });

  sliderRock?.addEventListener('input', (e) => {
    physicsState.rockSpeed = parseFloat(e.target.value);
  });

  sliderDream?.addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    dreamcorePass.uniforms.uIntensity.value = val;
    bloomPass.strength = 0.22 + val * 0.34;
    audio.setDreamcoreAmount(val);
  });

  toggleAo?.addEventListener('change', (e) => {
    gtaoPass.enabled = e.target.checked;
  });

  btnAutoOrbit?.addEventListener('click', () => {
    autoOrbit = !autoOrbit;
    controls.autoRotate = autoOrbit;
    controls.autoRotateSpeed = 0.85;
    btnAutoOrbit.classList.toggle('active-pill', autoOrbit);
  });

  document.getElementById('btn-mode-realtime')?.addEventListener('click', () => {
    enablePathTracingMode(false);
  });
  document.getElementById('btn-mode-pathtrace')?.addEventListener('click', () => {
    enablePathTracingMode(true);
  });

  document.querySelectorAll('[data-cam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      flyToPreset(Number(btn.dataset.cam));
    });
  });

  // Resize Handler
  window.addEventListener('resize', () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    gtaoPass.setSize(w, h);
    bloomPass.resolution.set(w, h);
    if (isPathTracing && pathTracer) {
      pathTracer.updateCamera();
    }
  });

  // Hide Loading Screen
  if (loadingOverlay) {
    loadingOverlay.style.opacity = '0';
    setTimeout(() => loadingOverlay.remove(), 550);
  }

  // Expose debug handle for automated verification & inspection
  window.__QIN_DREAMCORE__ = {
    scene,
    camera,
    controls,
    flyToPreset,
    enablePathTracingMode,
    getSamples: () => (pathTracer ? Math.floor(pathTracer.samples) : 0),
    isPathTracing: () => isPathTracing,
  };

  // 12. Main Render & Animation Loop
  const clock = new THREE.Clock();
  const ptBadge = document.getElementById('pt-badge');
  const perfReadout = document.getElementById('perf-readout');
  let frameCounter = 0;
  let fpsTimer = 0;

  function animate() {
    requestAnimationFrame(animate);

    const dt = clock.getDelta();
    const elapsed = clock.elapsedTime;

    // Smooth camera preset tweening
    if (activeCamTween) {
      activeCamTween.t = Math.min(1, activeCamTween.t + dt * 1.85);
      const ease = 1 - Math.pow(1 - activeCamTween.t, 3);
      camera.position.lerpVectors(activeCamTween.startPos, activeCamTween.endPos, ease);
      controls.target.lerpVectors(activeCamTween.startTarget, activeCamTween.endTarget, ease);
      if (activeCamTween.t >= 1) activeCamTween = null;
      if (isPathTracing && pathTracer) pathTracer.updateCamera();
    }

    controls.update();

    if (isPathTracing && pathTracer && !isBuildingBVH) {
      // Progressive GPU Monte Carlo Path Tracing accumulation!
      pathTracer.renderSample();
      const spp = Math.floor(pathTracer.samples);
      if (ptBadge) {
        ptBadge.textContent = `GPU 路径追踪采样中 · ${spp} SPP (拖动视角实时重采样)`;
      }
      if (perfReadout) {
        perfReadout.textContent = `PATH TRACER · ${spp} SPP`;
      }
      return;
    }

    // Countdown LED display tick
    physicsState.coinAccum += dt;
    if (physicsState.coinAccum >= 1.0) {
      physicsState.coinAccum -= 1.0;
      physicsState.coinSecondsLeft =
        physicsState.coinSecondsLeft > 1 ? physicsState.coinSecondsLeft - 1 : 59;
    }

    // Step nonlinear crank-rocker & Emperor secondary overlapping motion ("前仰后合")
    const rockState = stepNonlinearKinematics(dt, elapsed);
    ride.updateRide(elapsed, rockState, physicsState.coinSecondsLeft);
    emperor.updateEmperor(elapsed, dt, rockState);
    palace.updatePalace(elapsed);

    dreamcorePass.uniforms.uTime.value = elapsed;

    composer.render();

    frameCounter++;
    fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      const fps = Math.round(frameCounter / fpsTimer);
      if (perfReadout) {
        perfReadout.textContent = `PBR + GTAO · ${fps} FPS`;
      }
      frameCounter = 0;
      fpsTimer = 0;
    }
  }

  animate();
}

initApp();
