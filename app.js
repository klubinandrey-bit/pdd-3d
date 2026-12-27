import { tickets, initExam } from './tickets.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildGrantaModel } from './car.js';

const state = {
  time: 'night',
  weather: 'clear',
  place: 'road', // 'road' (правая полоса) | 'shoulder' (обочина)
  xray: false,
  manualPos: false,
  hornUsed: false,
  lights: { drl:false, pos:false, low:false, high:false, fogF:false, fogR:false, brake:false, rev:false, left:false, right:false, hazard:false }
};

const LANE_ROAD_X = -1.875;     // Центр правой полосы (движение в +Z, правая сторона = -X)
const LANE_SHOULDER_X = -4.95;  // Центр правой обочины
let targetCarX = LANE_ROAD_X;
let camMode = 'free';

const vp = document.getElementById('viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b14);
scene.fog = new THREE.FogExp2(0x070b14, 0.014);

const camera = new THREE.PerspectiveCamera(42, vp.clientWidth / vp.clientHeight, 0.08, 160);
camera.position.set(LANE_ROAD_X + 4.3, 2.05, 4.9);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(vp.clientWidth, vp.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
vp.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 0.2; controls.maxDistance = 15;
controls.target.set(LANE_ROAD_X, 0.75, 0);

const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.65);
const dir = new THREE.DirectionalLight(0xfff7ed, 0.45);
dir.position.set(7, 14, 6);
scene.add(hemi, dir);

// ───── 5-слойное покрытие с процедурными текстурами: Трава — Обочина — Асфальт ─────
const ROAD_LEN = 120;
const makeSurfTex = (rx, ry, draw) => {
  const c = document.createElement("canvas"); c.width = 256; c.height = 256;
  draw(c.getContext("2d"));
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};

const asphaltTex = makeSurfTex(3, 48, x => {
  x.fillStyle = "#191d26"; x.fillRect(0, 0, 256, 256);
  // Лёгкие следы наката шин по обеим полосам
  [64, 192].forEach(cx => {
    const g = x.createLinearGradient(cx - 44, 0, cx + 44, 0);
    g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(0.5, "rgba(8,10,15,0.45)"); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(cx - 44, 0, 88, 256);
  });
  // Зернистая крошка щебня и битума
  for (let i = 0; i < 6500; i++) {
    const v = 18 + Math.floor(Math.random() * 36);
    x.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    x.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  // Тонкие продольные микротрещинки
  x.strokeStyle = "rgba(7,9,13,0.5)"; x.lineWidth = 1;
  for (let i = 0; i < 6; i++) {
    x.beginPath(); let px = Math.random() * 256, py = Math.random() * 256; x.moveTo(px, py);
    for (let s = 0; s < 5; s++) { px += (Math.random() - 0.5) * 14; py += 16; x.lineTo(px, py); }
    x.stroke();
  }
});

const shoulderTex = makeSurfTex(1, 48, x => {
  x.fillStyle = "#c99a42"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5500; i++) {
    const r = Math.random();
    x.fillStyle = r < 0.35 ? "#8c6826" : (r < 0.7 ? "#dfb45d" : "#5c4a32");
    const sz = r > 0.92 ? 2.6 : 1.4;
    x.fillRect(Math.random() * 256, Math.random() * 256, sz, sz);
  }
});

const grassTex = makeSurfTex(8, 48, x => {
  x.fillStyle = "#2b592e"; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) {
    x.fillStyle = Math.random() > 0.5 ? "#386e3b" : "#1f4422";
    x.fillRect(Math.random() * 256, Math.random() * 256, 2, 3);
  }
});

const addStrip = (w, x, y, tex, rough = 0.9) => {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, ROAD_LEN),
    new THREE.MeshStandardMaterial({ map: tex, roughness: rough, metalness: 0.05 })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y, 0);
  scene.add(m);
  return m;
};

const asphaltMat = addStrip(7.5, 0, 0.0, asphaltTex, 0.78).material;
const shoulderMatL = addStrip(2.4, 4.95, -0.002, shoulderTex, 0.95).material;
const shoulderMatR = addStrip(2.4, -4.95, -0.002, shoulderTex, 0.95).material;
const grassMatL = addStrip(22, 17.15, -0.005, grassTex, 0.98).material;
const grassMatR = addStrip(22, -17.15, -0.005, grassTex, 0.98).material;

// Сплошные краевые линии разметки на x = -3.75 и x = +3.75
const markMat = new THREE.MeshBasicMaterial({ color: 0xf1f5f9 });
[-3.75, 3.75].forEach(x => {
  const l = new THREE.Mesh(new THREE.PlaneGeometry(0.15, ROAD_LEN), markMat);
  l.rotation.x = -Math.PI / 2;
  l.position.set(x, 0.004, 0);
  scene.add(l);
});

// Подвижная осевая прерывистая разметка (строго по центру x = 0) + детали на обочине для ощущения скорости
const dashGroup = new THREE.Group();
const DASH_STEP = 4.5;
const DASH_COUNT = 26;
for (let i = 0; i < DASH_COUNT; i++) {
  const z = -54 + i * DASH_STEP;
  const d = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 2.0), markMat);
  d.rotation.x = -Math.PI / 2;
  d.position.set(0, 0.004, z);
  dashGroup.add(d);

  // Небольшие столбики/метки вдоль обочин для чёткого восприятия динамики движения
  [-6.25, 6.25].forEach(px => {
    const post = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.55, 0.08),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 })
    );
    post.position.set(px, 0.275, z);
    dashGroup.add(post);
  });
}
scene.add(dashGroup);

// ───── Свод тоннеля и освещение внутри него ─────
const tunnelGroup = new THREE.Group();
tunnelGroup.visible = false;
const tunnelArch = new THREE.Mesh(
  new THREE.CylinderGeometry(6.8, 6.8, ROAD_LEN, 28, 1, true, 0, Math.PI),
  new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.85, side: THREE.BackSide })
);
tunnelArch.rotation.z = Math.PI / 2;
tunnelArch.rotation.y = Math.PI / 2;
tunnelArch.position.set(0, 0, 0);
tunnelGroup.add(tunnelArch);

const tunnelLampsGroup = new THREE.Group();
const tLampMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
for (let i = 0; i < 14; i++) {
  const z = -52 + i * 8;
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.28), tLampMat);
  lamp.position.set(0, 6.55, z);
  tunnelLampsGroup.add(lamp);
}
tunnelGroup.add(tunnelLampsGroup);
const tunnelLight = new THREE.PointLight(0xfbbf24, 1.4, 35);
tunnelLight.position.set(0, 5.5, 2);
tunnelGroup.add(tunnelLight);
scene.add(tunnelGroup);

const { carRoot, paintMat, lamps, spots, cones, updateCluster } = buildGrantaModel();
carRoot.position.x = LANE_ROAD_X;
scene.add(carRoot);

const pCount = 1100, pGeo = new THREE.BufferGeometry(), pArr = new Float32Array(pCount * 3);
for (let i = 0; i < pCount; i++) {
  pArr[i*3] = (Math.random()-0.5)*26; pArr[i*3+1] = Math.random()*11; pArr[i*3+2] = (Math.random()-0.5)*30;
}
pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
const pMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.72 });
const particles = new THREE.Points(pGeo, pMat); particles.visible = false; scene.add(particles);

let actx = null, o1 = null, o2 = null, gn = null;
let onExamAction = null;

function notifyExam() {
  if (typeof onExamAction === 'function') onExamAction();
}

function startHorn() {
  state.hornUsed = true;
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (!o1) {
    gn = actx.createGain(); gn.gain.setValueAtTime(0.001, actx.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.16, actx.currentTime + 0.04);
    o1 = actx.createOscillator(); o2 = actx.createOscillator();
    o1.type = o2.type = 'sawtooth'; o1.frequency.value = 415; o2.frequency.value = 515;
    const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1350;
    o1.connect(f); o2.connect(f); f.connect(gn); gn.connect(actx.destination);
    o1.start(); o2.start();
  }
  document.getElementById('btn-horn').classList.add('on-amber');
  notifyExam();
}
function stopHorn() {
  if (!o1) return;
  gn.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.05);
  const a = o1, b = o2; setTimeout(() => { a.stop(); b.stop(); }, 60);
  o1 = o2 = null; document.getElementById('btn-horn').classList.remove('on-amber');
}

function setLamps(k, on, power = 2.6) {
  const n = state.time !== 'day';
  lamps[k].forEach(it => {
    it.mesh.material.emissive.setHex(on ? it.glowHex : 0);
    it.mesh.material.emissiveIntensity = on ? power : 0;
    if (it.sprite) it.sprite.material.opacity = on ? (n ? 0.85 : 0.45) : 0;
  });
}

function updateLights(blink = false) {
  const L = state.lights;
  if (L.low || L.high) L.pos = true;
  setLamps('drl', L.drl, 2.2); setLamps('pos', L.pos, 1.8);
  setLamps('low', L.low, 2.8); setLamps('high', L.high, 3.6);
  setLamps('fogF', L.fogF, 2.4); setLamps('fogR', L.fogR, 3.0);
  setLamps('brake', L.brake, 3.0); setLamps('rev', L.rev, 2.4);
  setLamps('left', (L.left || L.hazard) && blink, 2.8);
  setLamps('right', (L.right || L.hazard) && blink, 2.8);

  const m = state.time !== 'day' ? 1.0 : 0.25;
  spots.low.forEach(s => s.intensity = L.low ? 22 * m : 0);
  spots.high.forEach(s => s.intensity = L.high ? 40 * m : 0);
  spots.fog.forEach(s => s.intensity = L.fogF ? 16 * m : 0);
  spots.rev[0].intensity = L.rev ? 12 * m : 0;

  const a = state.weather === 'fog' ? 0.22 : (state.time !== 'day' ? 0.13 : 0.035);
  cones.low.forEach(c => c.material.opacity = L.low ? a : 0);
  cones.high.forEach(c => c.material.opacity = L.high ? a * 1.35 : 0);
  cones.fog.forEach(c => c.material.opacity = L.fogF ? a * 1.1 : 0);

  updateCluster(L, blink);
  syncUI(); checkPDD();
}

function syncUI() {
  const L = state.lights;
  [['btn-drl','on-green',L.drl],['btn-pos','on-green',L.pos],['btn-low','on-green',L.low],['btn-high','on-blue',L.high],['btn-fog-f','on-amber',L.fogF],['btn-fog-r','on-red',L.fogR],['btn-brake','on-red',L.brake],['btn-rev','on-amber',L.rev],['btn-left','on-amber',L.left],['btn-right','on-amber',L.right],['btn-hazard','on-red',L.hazard]].forEach(([id, cls, v]) => document.getElementById(id).classList.toggle(cls, v));
}

function checkPDD() {
  const L = state.lights, bad = state.weather !== 'clear', n = state.time !== 'day', isTunnel = state.time === 'tunnel';
  const isShoulder = state.place === 'shoulder';
  const bar = document.getElementById('pdd-bar'), msg = document.getElementById('pdd-msg');
  let st = 'ok', tx = 'Режим световых приборов соответствует Разделу 19 ПДД РФ.';

  if (L.fogR && !bad) {
    st = 'danger'; tx = 'Нарушение п. 19.7 ПДД: Задний ПТФ разрешён только при недостаточной видимости (туман, дождь, снег).';
  } else if (isShoulder) {
    if ((n || bad) && !L.pos && !L.hazard) {
      st = 'danger'; tx = 'Нарушение п. 19.3 ПДД: При стоянке на обочине в темноте или непогоду обязательны габаритные огни.';
    } else if (L.high) {
      st = 'danger'; tx = 'Нарушение п. 19.3 ПДД: На стоянке дальний свет запрещён — оставьте габаритные огни.';
    } else {
      st = 'ok'; tx = 'Пункт 19.3 ПДД: Стоянка на обочине обозначена правильно.';
    }
  } else if (L.high && (state.weather === 'fog' || state.weather === 'snow')) {
    st = 'warn'; tx = 'Совет: в туман или снегопад дальний свет слепит отражением. Включите ближний или ПТФ.';
  } else if ((n || bad) && !L.low && !L.high) {
    st = 'danger'; tx = isTunnel
      ? 'Нарушение п. 19.1 ПДД: В тоннеле (даже освещённом) обязателен ближний или дальний свет фар.'
      : 'Нарушение п. 19.1 ПДД: В тёмное время суток и непогоду обязателен ближний или дальний свет фар.';
  } else if (!n && !bad && !L.low && !L.drl && !L.fogF) {
    st = 'warn'; tx = 'Пункт 19.5 ПДД: Днём при движении должны гореть ДХО, ближний свет или передние ПТФ.';
  } else if (L.fogF && !L.low && !L.high && (n || bad)) {
    st = 'danger'; tx = 'Нарушение п. 19.4 ПДД: Ночью, в тоннеле и в непогоду передние ПТФ включаются только вместе с ближним или дальним светом.';
  } else if (L.high && n) {
    st = 'warn'; tx = 'Пункт 19.2 ПДД: Дальний свет включён. Переключитесь на ближний за 150 м до встречного авто.';
  }
  bar.className = `pdd-bar ${st}`; msg.textContent = tx;
}

function applyPlace(immediate = false) {
  targetCarX = state.place === 'shoulder' ? LANE_SHOULDER_X : LANE_ROAD_X;
  document.querySelectorAll('#pos-seg button').forEach(b => b.classList.toggle('active', b.dataset.val === state.place));
  if (immediate) {
    const dx = targetCarX - carRoot.position.x;
    carRoot.position.x = targetCarX;
    camera.position.x += dx;
    controls.target.x += dx;
  }
}

function applyEnv() {
  const isTunnel = state.time === 'tunnel';
  const n = state.time !== 'day';
  let bg = n ? 0x131c31 : 0x7dd3fc, fd = 0.014;
  particles.visible = false;
  tunnelGroup.visible = isTunnel;

  if (isTunnel) {
    bg = 0x090d16; fd = 0.022;
    hemi.intensity = 0.65; dir.intensity = 0.15;
  } else {
    if (state.weather === 'fog') { bg = n ? 0x1e293b : 0xcbd5e1; fd = 0.078; }
    else if (state.weather === 'rain') { bg = n ? 0x0b1120 : 0x64748b; fd = 0.032; particles.visible = true; pMat.size = 0.06; pMat.color.setHex(0x93c5fd); }
    else if (state.weather === 'snow') { bg = n ? 0x172033 : 0x94a3b8; fd = 0.038; particles.visible = true; pMat.size = 0.12; pMat.color.setHex(0xffffff); }
    hemi.intensity = n ? 1.15 : 1.85; dir.intensity = n ? 0.85 : 2.1;
  }

  scene.background.setHex(bg); scene.fog.color.setHex(bg); scene.fog.density = fd;
  applyPlace();
  updateLights();
}

document.querySelectorAll('#time-seg button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#time-seg button').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); state.time = b.dataset.val; applyEnv();
});
document.querySelectorAll('#weather-seg button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#weather-seg button').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); state.weather = b.dataset.val; applyEnv();
});
document.querySelectorAll('#pos-seg button').forEach(b => b.onclick = () => {
  state.place = b.dataset.val; applyPlace(); checkPDD();
});

const cams = {
  free:  { p:[4.3, 2.05, 4.9], t:[0, 0.75, 0] },
  cabin: { p:[0.35, 1.27, -0.15], t:[0.35, 1.258, -0.135] },
  front: { p:[0, 1.08, 5.1], t:[0, 0.72, 1.5] },
  rear:  { p:[0, 1.18, -5.1], t:[0, 0.78, -1.5] }
};
document.querySelectorAll('#cam-seg button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#cam-seg button').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); camMode = b.dataset.val;
  const cx = carRoot.position.x, c = cams[camMode];
  if (camMode === 'cabin') {
    controls.minDistance = 0.01; controls.maxDistance = 0.02;
    controls.minAzimuthAngle = Math.PI - 1.25; controls.maxAzimuthAngle = Math.PI + 1.25;
    controls.minPolarAngle = 1.15; controls.maxPolarAngle = 2.05;
  } else {
    controls.minDistance = 2.2; controls.maxDistance = 15;
    controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0.05; controls.maxPolarAngle = Math.PI * 0.49;
  }
  camera.position.set(cx + c.p[0], c.p[1], c.p[2]);
  controls.target.set(cx + c.t[0], c.t[1], c.t[2]);
  controls.update();
});

document.getElementById('btn-xray').onclick = e => {
  state.xray = !state.xray; e.currentTarget.classList.toggle('active', state.xray);
  paintMat.transparent = state.xray; paintMat.opacity = state.xray ? 0.25 : 1.0; paintMat.wireframe = state.xray;
};

[['btn-drl','drl'],['btn-pos','pos'],['btn-low','low'],['btn-high','high'],['btn-fog-f','fogF'],['btn-fog-r','fogR'],['btn-rev','rev'],['btn-hazard','hazard']].forEach(([id,k]) => {
  document.getElementById(id).onclick = () => {
    state.lights[k] = !state.lights[k];
    if (k === 'pos') {
      state.manualPos = state.lights.pos;
      if (!state.lights.pos) state.lights.low = state.lights.high = false;
    }
    if (k === 'high' && state.lights.high) state.lights.low = false;
    if (k === 'low' && state.lights.low) state.lights.high = false;
    if ((k === 'low' || k === 'high') && !state.lights.low && !state.lights.high && !state.manualPos) {
      state.lights.pos = false;
    }
    updateLights();
    notifyExam();
  };
});

// Стоп-сигнал: загорается пока держишь кнопку, гаснет при отпускании
const btnBrake = document.getElementById('btn-brake');
const setBrake = (v) => {
  if (state.lights.brake === v) return;
  state.lights.brake = v;
  updateLights();
  if (v) notifyExam();
};
btnBrake.onpointerdown = (e) => { e.preventDefault(); setBrake(true); };
btnBrake.onpointerleave = () => setBrake(false);

document.getElementById('btn-left').onclick = () => {
  state.lights.left = !state.lights.left;
  if (state.lights.left) state.lights.right = false;
  updateLights(); notifyExam();
};
document.getElementById('btn-right').onclick = () => {
  state.lights.right = !state.lights.right;
  if (state.lights.right) state.lights.left = false;
  updateLights(); notifyExam();
};

document.getElementById('btn-horn').onpointerdown = (e) => { e.preventDefault(); startHorn(); };
window.addEventListener('pointerup', () => { stopHorn(); setBrake(false); });
window.addEventListener('pointercancel', () => { stopHorn(); setBrake(false); });

function updateScale() {
  const pr = vp.clientWidth > 800 ? 1.1 : Math.min(window.devicePixelRatio, 1.5);
  renderer.setPixelRatio(pr);
  camera.aspect = vp.clientWidth / vp.clientHeight; camera.updateProjectionMatrix();
  renderer.setSize(vp.clientWidth, vp.clientHeight);
}
window.addEventListener('resize', updateScale); updateScale();

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.getElapsedTime(), blink = Math.floor(t * 3) % 2 === 0;

  // Плавное перестроение автомобиля между правой полосой и обочиной (вместе с камерой)
  if (Math.abs(targetCarX - carRoot.position.x) > 0.002) {
    const step = (targetCarX - carRoot.position.x) * Math.min(1, dt * 6);
    carRoot.position.x += step;
    camera.position.x += step;
    controls.target.x += step;
  }

  // Динамика движения: разметка и столбики бегут навстречу, пока авто движется по полосе
  const isMoving = state.place === 'road' && !state.lights.brake;
  if (isMoving) {
    const speed = 13.5 * dt; // ~50 км/ч визуально
    const uvShift = (speed / ROAD_LEN) * 48;
    asphaltTex.offset.y += uvShift;
    shoulderTex.offset.y += uvShift;
    grassTex.offset.y += uvShift;
    dashGroup.children.forEach(obj => {
      obj.position.z -= speed;
      if (obj.position.z < -58) obj.position.z += DASH_COUNT * DASH_STEP;
    });
    if (tunnelGroup.visible) {
      tunnelLampsGroup.children.forEach(lamp => {
        lamp.position.z -= speed;
        if (lamp.position.z < -56) lamp.position.z += 14 * 8;
      });
    }
  }

  if (state.lights.left || state.lights.right || state.lights.hazard) {
    setLamps('left', (state.lights.left || state.lights.hazard) && blink, 2.8);
    setLamps('right', (state.lights.right || state.lights.hazard) && blink, 2.8);
    updateCluster(state.lights, blink);
  }
  if (particles.visible) {
    const a = particles.geometry.attributes.position.array, vy = state.weather === 'rain' ? 0.34 : 0.055;
    for (let i = 0; i < pCount; i++) { a[i*3+1] -= vy; if (a[i*3+1] < 0) a[i*3+1] = 11; }
    particles.geometry.attributes.position.needsUpdate = true;
  }
  controls.update(); renderer.render(scene, camera);
}

onExamAction = initExam(state, applyEnv, checkPDD);
applyPlace(true);
applyEnv();
animate();
