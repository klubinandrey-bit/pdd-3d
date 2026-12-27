import { tickets, initExam } from './tickets.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildGrantaModel } from './car.js';

const state = {
  time: 'night', weather: 'clear', xray: false, manualPos: false,
  lights: { drl:false, pos:false, low:false, high:false, fogF:false, fogR:false, brake:false, rev:false, left:false, right:false, hazard:false }
};

const vp = document.getElementById('viewport');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b14);
scene.fog = new THREE.FogExp2(0x070b14, 0.014);

const camera = new THREE.PerspectiveCamera(42, vp.clientWidth / vp.clientHeight, 0.08, 140);
camera.position.set(4.3, 2.05, 4.9);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(vp.clientWidth, vp.clientHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
vp.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.07;
controls.maxPolarAngle = Math.PI * 0.49; controls.minDistance = 0.2; controls.maxDistance = 15;
controls.target.set(0, 0.75, 0);

const hemi = new THREE.HemisphereLight(0x93c5fd, 0x1e293b, 0.65);
const dir = new THREE.DirectionalLight(0xfff7ed, 0.45);
dir.position.set(7, 14, 6);
scene.add(hemi, dir);

const road = new THREE.Mesh(new THREE.PlaneGeometry(36, 80), new THREE.MeshStandardMaterial({ color: 0x161a22, roughness: 0.82 }));
road.rotation.x = -1.5708; scene.add(road);

const markMat = new THREE.MeshBasicMaterial({ color: 0xdbeafe });
for (let z = -34; z <= 34; z += 4.2) {
  const d = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 1.9), markMat);
  d.rotation.x = -1.5708; d.position.set(-2.2, 0.004, z); scene.add(d);
}
[-4.4, 4.4].forEach(x => {
  const l = new THREE.Mesh(new THREE.PlaneGeometry(0.15, 80), markMat);
  l.rotation.x = -1.5708; l.position.set(x, 0.004, 0); scene.add(l);
});

const { carRoot, paintMat, lamps, spots, cones, updateCluster } = buildGrantaModel();
scene.add(carRoot);
const pCount = 1100, pGeo = new THREE.BufferGeometry(), pArr = new Float32Array(pCount * 3);
for (let i = 0; i < pCount; i++) {
  pArr[i*3] = (Math.random()-0.5)*26; pArr[i*3+1] = Math.random()*11; pArr[i*3+2] = (Math.random()-0.5)*30;
}
pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
const pMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.08, transparent: true, opacity: 0.72 });
const particles = new THREE.Points(pGeo, pMat); particles.visible = false; scene.add(particles);

let actx = null, o1 = null, o2 = null, gn = null;
function startHorn() {
  state.hornUsed = true;
  if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
  if (o1) return;
  gn = actx.createGain(); gn.gain.setValueAtTime(0.001, actx.currentTime);
  gn.gain.exponentialRampToValueAtTime(0.16, actx.currentTime + 0.04);
  o1 = actx.createOscillator(); o2 = actx.createOscillator();
  o1.type = o2.type = 'sawtooth'; o1.frequency.value = 415; o2.frequency.value = 515;
  const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1350;
  o1.connect(f); o2.connect(f); f.connect(gn); gn.connect(actx.destination);
  o1.start(); o2.start(); document.getElementById('btn-horn').classList.add('on-amber');
}
function stopHorn() {
  if (!o1) return;
  gn.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.05);
  const a = o1, b = o2; setTimeout(() => { a.stop(); b.stop(); }, 60);
  o1 = o2 = null; document.getElementById('btn-horn').classList.remove('on-amber');
}

function setLamps(k, on, power = 2.6) {
  const n = state.time === 'night';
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

  const m = state.time === 'night' ? 1.0 : 0.25;
  spots.low.forEach(s => s.intensity = L.low ? 22 * m : 0);
  spots.high.forEach(s => s.intensity = L.high ? 40 * m : 0);
  spots.fog.forEach(s => s.intensity = L.fogF ? 16 * m : 0);
  spots.rev[0].intensity = L.rev ? 12 * m : 0;

  const a = state.weather === 'fog' ? 0.22 : (state.time === 'night' ? 0.13 : 0.035);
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
  const L = state.lights, bad = state.weather !== 'clear', n = state.time === 'night';
  const bar = document.getElementById('pdd-bar'), msg = document.getElementById('pdd-msg');
  let st = 'ok', tx = 'Режим световых приборов соответствует Разделу 19 ПДД РФ.';
  if (L.fogR && !bad) { st = 'danger'; tx = 'Нарушение п. 19.7 ПДД: Задний ПТФ разрешён только при недостаточной видимости (туман, дождь, снег).'; }
  else if (L.high && (state.weather === 'fog' || state.weather === 'snow')) { st = 'warn'; tx = 'Совет: в туман или снегопад дальний свет слепит отражением. Включите ближний или ПТФ.'; }
  else if ((n || bad) && !L.low && !L.high) { st = 'danger'; tx = 'Нарушение п. 19.1 ПДД: В тёмное время суток и непогоду обязателен ближний или дальний свет фар.'; }
  else if (!n && !bad && !L.low && !L.drl && !L.fogF) { st = 'warn'; tx = 'Пункт 19.5 ПДД: Днём при движении должны гореть ДХО, ближний свет или передние ПТФ.'; }
  else if (L.fogF && !L.low && !L.high && (n || bad)) { st = 'danger'; tx = 'Нарушение п. 19.4 ПДД: Ночью и в непогоду передние ПТФ включаются только вместе с ближним или дальним светом.'; }
  else if (L.high && n) { st = 'warn'; tx = 'Пункт 19.2 ПДД: Дальний свет включён. Переключитесь на ближний за 150 м до встречного авто.'; }
  bar.className = `pdd-bar ${st}`; msg.textContent = tx;
}

function applyEnv() {
  const n = state.time === 'night';
  let bg = n ? 0x131c31 : 0x7dd3fc, fd = 0.014;
  particles.visible = false;
  if (state.weather === 'fog') { bg = n ? 0x1e293b : 0xcbd5e1; fd = 0.078; }
  else if (state.weather === 'rain') { bg = n ? 0x0b1120 : 0x64748b; fd = 0.032; particles.visible = true; pMat.size = 0.06; pMat.color.setHex(0x93c5fd); }
  else if (state.weather === 'snow') { bg = n ? 0x172033 : 0x94a3b8; fd = 0.038; particles.visible = true; pMat.size = 0.12; pMat.color.setHex(0xffffff); }
  scene.background.setHex(bg); scene.fog.color.setHex(bg); scene.fog.density = fd;
  hemi.intensity = n ? 1.15 : 1.85; dir.intensity = n ? 0.85 : 2.1;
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

const cams = {
  free:  { p:[4.3,2.05,4.9], t:[0,0.75,0] },
  cabin: { p:[0.35,1.25,-0.16], t:[0.35,1.14,0.18] },
  front: { p:[0,1.08,5.1], t:[0,0.72,1.5] },
  rear:  { p:[0,1.18,-5.1], t:[0,0.78,-1.5] }
};
document.querySelectorAll('#cam-seg button').forEach(b => b.onclick = () => {
  document.querySelectorAll('#cam-seg button').forEach(x => x.classList.remove('active'));
  b.classList.add('active'); const mode = b.dataset.val, c = cams[mode];
  if (mode === 'cabin') {
    controls.minDistance = 0.01; controls.maxDistance = 0.02;
    controls.minAzimuthAngle = Math.PI - 1.25; controls.maxAzimuthAngle = Math.PI + 1.25;
    controls.minPolarAngle = 1.15; controls.maxPolarAngle = 2.05;
    camera.position.set(0.35, 1.27, -0.15); controls.target.set(0.35, 1.258, -0.135);
  } else {
    controls.minDistance = 2.2; controls.maxDistance = 15;
    controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
    controls.minPolarAngle = 0.05; controls.maxPolarAngle = Math.PI * 0.49;
    camera.position.set(...c.p); controls.target.set(...c.t);
  }
  controls.update();
});

document.getElementById('btn-xray').onclick = e => {
  state.xray = !state.xray; e.target.classList.toggle('active', state.xray);
  paintMat.transparent = state.xray; paintMat.opacity = state.xray ? 0.25 : 1.0; paintMat.wireframe = state.xray;
};

[['btn-drl','drl'],['btn-pos','pos'],['btn-low','low'],['btn-high','high'],['btn-fog-f','fogF'],['btn-fog-r','fogR'],['btn-brake','brake'],['btn-rev','rev'],['btn-hazard','hazard']].forEach(([id,k]) => {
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
  };
});
document.getElementById('btn-left').onclick = () => { state.lights.left = !state.lights.left; if (state.lights.left) state.lights.right = false; updateLights(); };
document.getElementById('btn-right').onclick = () => { state.lights.right = !state.lights.right; if (state.lights.right) state.lights.left = false; updateLights(); };
document.getElementById('btn-horn').onpointerdown = startHorn; window.onpointerup = stopHorn;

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
  const t = clock.getElapsedTime(), blink = Math.floor(t * 3) % 2 === 0;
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
initExam(state, applyEnv, checkPDD);
applyEnv(); animate();
