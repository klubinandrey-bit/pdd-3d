import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function buildGrantaModel() {
  const carRoot = new THREE.Group();
  carRoot.name = 'Lada_Granta_FL';
  const PI = Math.PI, lerp = THREE.MathUtils.lerp;

  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'));
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };

  // Дешёвое «студийное» окружение: даёт металлику блики без доп. источников света
  const env = canvasTex(256, 128, x => {
    const g = x.createLinearGradient(0, 0, 0, 128);
    [[0, '#8fa3bd'], [0.42, '#e8eef5'], [0.5, '#ffffff'], [0.56, '#3a414d'], [1, '#14171d']].forEach(s => g.addColorStop(...s));
    x.fillStyle = g; x.fillRect(0, 0, 256, 128);
    x.fillStyle = '#fff'; [20, 90, 170, 225].forEach(p => x.fillRect(p, 24, 16, 10));
  });
  env.mapping = THREE.EquirectangularReflectionMapping;

  const mat = (color, roughness, metalness = 0, extra = {}) =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...extra });
  const paintMat = mat(0xf4f6f9, 0.22, 0.35, { envMap: env, envMapIntensity: 0.65 });
  const plastic = mat(0x14171d, 0.65, 0.1);
  const gloss = mat(0x07090d, 0.12, 0.4, { envMap: env });
  const chrome = mat(0xf1f5f9, 0.12, 0.95, { envMap: env });
  const glass = mat(0x9fc4d6, 0.05, 0.3, { envMap: env, transparent: true, opacity: 0.25, depthWrite: false });
  const trim = mat(0x252b36, 0.8);
  const fabric = mat(0x3d4554, 0.95);
  const rubber = mat(0x101113, 0.9);
  const alloy = mat(0xd7dde4, 0.25, 0.85, { envMap: env });
  const steel = mat(0x6b7078, 0.4, 0.85);
  const red = mat(0xb91c1c, 0.45, 0.3);
  const lensRed = mat(0x4a0b0b, 0.15, 0.3, { envMap: env });

  // Всё статичное складываем по материалам и склеиваем: мало draw calls
  const buckets = new Map();
  const put = (m, g) => {
    if (!buckets.has(m)) buckets.set(m, []);
    buckets.get(m).push(g.index ? g.toNonIndexed() : g);
  };
  const box = (m, w, h, d, x, y, z, rx = 0, r = 0) => {
    const g = r ? new RoundedBoxGeometry(w, h, d, 2, r) : new THREE.BoxGeometry(w, h, d);
    g.rotateX(rx); g.translate(x, y, z); put(m, g);
  };
  const bar = (m, a, b, r, r2 = r) => {
    const p = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(p), len = d.length();
    const g = new THREE.CylinderGeometry(r2, r, len, 8);
    g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
    p.addScaledVector(d, len / 2); g.translate(p.x, p.y, p.z); put(m, g);
  };
  const surf = (m, nu, nv, f) => {
    const g = new THREE.PlaneGeometry(1, 1, nu, nv), p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(uv.getX(i), uv.getY(i)));
    g.computeVertexNormals(); put(m, g);
  };
  const extrude = (shape, depth, bevel) => new THREE.ExtrudeGeometry(shape, {
    depth, curveSegments: 16, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2
  });

  // ───── Боковины: крылья и 4 двери с реальными зазорами ─────
  const panel = (s, draw) => {
    const sh = new THREE.Shape(); draw(sh);
    const g = extrude(sh, 0.028, 0.006);
    g.rotateY(-PI / 2); g.translate(s > 0 ? 0.834 : -0.806, 0, 0);
    put(paintMat, toCreasedNormals(g, 0.22));
  };
  const poly = pts => sh => { sh.moveTo(...pts[0]); pts.slice(1).forEach(p => sh.lineTo(...p)); };

  [1, -1].forEach(s => {
    panel(s, sh => { // переднее крыло
      sh.moveTo(0.78, 0.28); sh.lineTo(0.92, 0.28); sh.lineTo(0.92, 0.355);
      sh.absarc(1.32, 0.33, 0.4, PI, 0, true);
      sh.lineTo(1.72, 0.28); sh.lineTo(2.02, 0.3); sh.quadraticCurveTo(2.11, 0.55, 2.03, 0.79);
      sh.quadraticCurveTo(1.6, 0.91, 0.78, 0.975);
    });
    panel(s, sh => { // заднее крыло
      sh.moveTo(-0.832, 0.28); sh.lineTo(-0.86, 0.28); sh.lineTo(-0.86, 0.33);
      sh.absarc(-1.26, 0.33, 0.4, 0, PI, false);
      sh.lineTo(-1.66, 0.28); sh.lineTo(-2.0, 0.31); sh.quadraticCurveTo(-2.13, 0.6, -2.08, 0.99);
      sh.lineTo(-1.4, 1.046); sh.lineTo(-0.832, 1.01);
    });
    panel(s, poly([[-0.1, 0.28], [0.768, 0.28], [0.768, 0.974], [-0.1, 0.992]]));
    panel(s, poly([[-0.82, 0.28], [-0.112, 0.28], [-0.112, 0.992], [-0.82, 1.008]]));
    box(plastic, 0.016, 0.66, 1.68, s * 0.79, 0.63, -0.02);           // обивка и тень в зазорах

    [[0.33, 0.82], [-0.46, 0.66]].forEach(([z, len]) => {
      box(plastic, 0.025, 0.07, len, s * 0.846, 0.52, z, 0, 0.01);    // молдинг
      box(paintMat, 0.012, 0.018, len, s * 0.842, 0.81, z, 0, 0.005); // ребро штамповки
    });
    [0.04, -0.7].forEach(z => {                                        // ручки
      box(gloss, 0.008, 0.055, 0.17, s * 0.842, 0.885, z);
      box(paintMat, 0.03, 0.028, 0.13, s * 0.856, 0.89, z, 0, 0.012);
    });
    box(plastic, 0.05, 0.09, 1.6, s * 0.81, 0.29, 0.03, 0, 0.02);      // порог
    box(gloss, 0.03, 0.02, 1.84, s * 0.828, 0.995, -0.09, 0.019);      // уплотнитель стёкол

    [1.32, -1.26].forEach(z => {
      const arch = new THREE.TorusGeometry(0.4, 0.024, 6, 24, PI);
      arch.rotateY(PI / 2); arch.translate(s * 0.836, 0.33, z); put(paintMat, arch);
      const liner = new THREE.CylinderGeometry(0.392, 0.392, 0.28, 16, 1, true, 0, PI);
      liner.rotateZ(PI / 2); liner.translate(s * 0.69, 0.33, z); put(plastic, liner);
    });

    // Зеркала
    box(plastic, 0.1, 0.035, 0.05, s * 0.865, 1.01, 0.72);
    box(paintMat, 0.17, 0.12, 0.1, s * 0.96, 1.05, 0.72, 0, 0.04);
    box(chrome, 0.135, 0.085, 0.006, s * 0.96, 1.05, 0.668);
  });

  // ───── Стойки, стёкла, крыша ─────
  const roofY = z => 1.43 + 0.055 * Math.sin(PI * THREE.MathUtils.clamp((0.36 - z) / 1.16, 0, 1));
  const beltY = z => 0.975 + (0.82 - z) * 0.02;
  [1, -1].forEach(s => {
    const side = (m, b0, b1, t0, t1) => surf(m, 6, 1, (u, v) => {
      const zb = lerp(b0, b1, u), zt = lerp(t0, t1, u);
      return [s * lerp(0.822, 0.66, v), lerp(beltY(zb), roofY(zt), v), lerp(zb, zt, v)];
    });
    side(paintMat, 0.95, 0.82, 0.36, 0.29);
    side(glass, 0.82, -0.07, 0.29, -0.07);
    side(gloss, -0.07, -0.15, -0.07, -0.15);
    side(glass, -0.15, -1.02, -0.15, -0.69);
    side(paintMat, -1.02, -1.4, -0.69, -0.8);
  });

  const wind = (s, v) => [s * lerp(0.822, 0.66, v), lerp(0.975, 1.43, v) + 0.045 * (1 - s * s) * v,
    lerp(0.95, 0.36, v) + 0.05 * (1 - s * s) * (1 - v)];
  surf(glass, 12, 4, (u, v) => wind(2 * u - 1, v));
  surf(glass, 12, 4, (u, v) => {
    const s = 2 * u - 1, c = 1 - s * s;
    return [s * lerp(0.81, 0.66, v), lerp(1.04, 1.43, v) + c * (0.045 * v + 0.03 * (1 - v)), lerp(-1.4, -0.8, v)];
  });
  surf(paintMat, 14, 12, (u, v) => {
    const s = 2 * u - 1, z = 0.36 - 1.16 * v;
    return [s * 0.66, roofY(z) + 0.045 * (1 - s * s), z];
  });

  // ───── Капот с выштамповками и крышка багажника (уплотнённые стыки) ─────
  const fz = x => 2.2 - 0.14 * (x / 0.84) ** 2;
  const rz = x => -(2.18 - 0.1 * (x / 0.84) ** 2);
  surf(paintMat, 40, 12, (u, v) => {
    const s = 2 * u - 1, x = s * 0.836;
    const rib = 0.022 * Math.exp(-(((Math.abs(s) - (0.58 - 0.18 * v)) / 0.055) ** 2)) * Math.sin(PI * (0.08 + 0.84 * v));
    const wingY = (1 - v) * (1 - v) * 0.975 + 2 * (1 - v) * v * 0.91 + v * v * 0.795;
    return [x * 1.005, wingY + 0.042 * (1 - s * s) * (1 - 0.65 * v) + rib, lerp(0.95, fz(x) - 0.015, v)];
  });
  surf(paintMat, 16, 8, (u, v) => {
    const s = 2 * u - 1, x = s * 0.836;
    const rearWingY = lerp(1.044, 0.992, v);
    return [x, rearWingY + 0.028 * (1 - s * s) * (1 - 0.6 * v), lerp(-1.39, rz(x) + 0.012, v)];
  });
  box(plastic, 1.66, 0.03, 0.12, 0, 0.965, 0.96);
  // Боковые уплотнители под капотом и багажником, закрывающие просвет
  

  // ───── Бамперы и торцы кузова ─────
  const slab = (m, f, zIn, y0, y1) => {
    const w = 0.84, sh = new THREE.Shape();
    sh.moveTo(-w, zIn); sh.lineTo(-w, f(w)); sh.quadraticCurveTo(0, 2 * f(0) - f(w), w, f(w)); sh.lineTo(w, zIn);
    const g = extrude(sh, y1 - y0 - 0.05, 0.025);
    g.rotateX(PI / 2); g.translate(0, y1 - 0.025, 0);
    put(m, toCreasedNormals(g, 0.22));
  };
  slab(paintMat, fz, 1.86, 0.27, 0.6);
  slab(paintMat, fz, 1.94, 0.605, 0.805);
  slab(paintMat, rz, -1.86, 0.29, 0.66);
  slab(paintMat, rz, -1.96, 0.665, 0.99);

  // Накладка, повторяющая изгиб бампера
  const face = (m, b0, b1, t0, t1, y0, y1, f = fz, off = 0.006) => surf(m, 10, 1, (u, v) => {
    const x = lerp(lerp(b0, b1, u), lerp(t0, t1, u), v);
    return [x, lerp(y0, y1, v), f(x) + off];
  });
  face(gloss, -0.25, 0.25, -0.36, 0.36, 0.55, 0.7, fz, 0.015);
  face(plastic, -0.46, 0.46, -0.38, 0.38, 0.31, 0.48, fz, 0.015);
  [0.34, 0.38, 0.42].forEach(y => face(chrome, -0.36, 0.36, -0.36, 0.36, y, y + 0.006, fz, 0.019));
  [0.59, 0.64].forEach(y => face(chrome, -0.27, 0.27, -0.28, 0.28, y, y + 0.008, fz, 0.019));
  [1, -1].forEach(s => {
    face(gloss, s * 0.35, s * 0.76, s * 0.36, s * 0.8, 0.66, 0.785, fz, 0.015);             // корпус фары
    face(plastic, s * 0.52, s * 0.74, s * 0.48, s * 0.76, 0.36, 0.5, fz, 0.015);            // ниша ПТФ
    face(chrome, s * 0.48, s * 0.515, s * 0.35, s * 0.385, 0.33, 0.69, fz, 0.020); // «X»-дизайн
    face(lensRed, s * 0.42, s * 0.79, s * 0.42, s * 0.81, 0.73, 0.975, rz, -0.016);
  });
  face(plastic, -0.62, 0.62, -0.7, 0.7, 0.3, 0.4, rz, -0.016);
  [[0.755, fz(0) + 0.008], [0.9, rz(0) - 0.008]].forEach(([y, z]) => {           // эмблемы
    const g = new THREE.TorusGeometry(0.043, 0.007, 6, 20);
    g.scale(1.3, 0.85, 1); g.translate(0, y, z); put(chrome, g);
  });
  bar(chrome, [-0.52, 0.29, -2.0], [-0.52, 0.29, -2.19], 0.042);
  bar(gloss, [-0.52, 0.29, -2.1], [-0.52, 0.29, -2.194], 0.032);

  // Дворники, антенна
  const lift = p => [p[0], p[1] + 0.014, p[2] + 0.012];
  [[0.75, 0.05], [-0.02, -0.7]].forEach(([a, b]) => {
    bar(plastic, lift(wind(a, 0.02)), lift(wind(b, 0.13)), 0.008);
    bar(rubber, lift(wind(a - 0.12, 0.06)), lift(wind(b, 0.14)), 0.006);
  });
  box(plastic, 0.05, 0.025, 0.11, 0, 1.505, -0.65, 0, 0.01);
  bar(plastic, [0, 1.51, -0.66], [0, 1.69, -0.86], 0.006, 0.003);

  // Днище, моторный отсек, багажник
  box(plastic, 1.2, 0.03, 3.8, 0, 0.3, 0);
  box(plastic, 1.16, 0.4, 0.9, 0, 0.53, 1.42);
  box(plastic, 1.16, 0.4, 0.8, 0, 0.53, -1.45);

  // ───── Колёса ─────
  const tyreProfile = [[0.215, -0.1], [0.27, -0.115], [0.312, -0.106], [0.33, -0.082], [0.33, -0.048], [0.317, -0.04],
    [0.33, -0.032], [0.33, 0.032], [0.317, 0.04], [0.33, 0.048], [0.33, 0.082], [0.312, 0.106], [0.27, 0.115], [0.215, 0.1]]
    .map(p => new THREE.Vector2(...p));
  [1, -1].forEach(s => [1.32, -1.26].forEach(z => {
    const w = (m, g) => { g.rotateY(s * PI / 2); g.translate(s * 0.755, 0.33, z); put(m, g); };
    const disc = (m, r, h, pz, px = 0, py = 0, n = 20) => {
      const g = new THREE.CylinderGeometry(r, r, h, n); g.rotateX(PI / 2); g.translate(px, py, pz); w(m, g);
    };
    const tyre = new THREE.LatheGeometry(tyreProfile, 28); tyre.rotateX(PI / 2); w(rubber, tyre);
    const barrel = new THREE.CylinderGeometry(0.215, 0.215, 0.19, 24, 1, true); barrel.rotateX(PI / 2); w(steel, barrel);
    const lip = new THREE.TorusGeometry(0.213, 0.016, 6, 28); lip.translate(0, 0, 0.097); w(alloy, lip);
    disc(steel, 0.175, 0.02, 0.02);
    disc(alloy, 0.065, 0.04, 0.085);
    disc(gloss, 0.028, 0.012, 0.108);
    const cal = new THREE.BoxGeometry(0.065, 0.13, 0.05); cal.translate(-s * 0.145, 0.03, 0.04); w(red, cal);
    for (let i = 0; i < 5; i++) {
      const a = i * PI * 2 / 5;
      [-1, 1].forEach(k => {
        const sp = new THREE.BoxGeometry(0.022, 0.17, 0.028);
        sp.rotateZ(-k * 0.11); sp.translate(k * 0.027, 0.132, 0.088); sp.rotateZ(a); w(alloy, sp);
      });
      disc(steel, 0.009, 0.015, 0.11, Math.sin(a + 0.63) * 0.045, Math.cos(a + 0.63) * 0.045, 6);
    }
  }));

  // ───── Салон ─────
  box(trim, 1.56, 0.03, 2.3, 0, 0.345, -0.2);
  box(trim, 1.58, 0.6, 0.03, 0, 0.66, 0.92);
  box(trim, 1.58, 0.65, 0.02, 0, 0.68, -1.4);
  box(trim, 1.56, 0.03, 0.4, 0, 0.99, -1.2);
  box(trim, 1.56, 0.24, 0.38, 0, 0.855, 0.7, 0, 0.06);              // торпедо
  box(plastic, 0.38, 0.125, 0.07, 0.35, 1.025, 0.492, 0, 0.02);       // щиток приборов
  box(plastic, 0.40, 0.018, 0.12, 0.35, 1.095, 0.47, 0, 0.01);
  box(gloss, 0.25, 0.14, 0.02, 0, 0.9, 0.505, 0, 0.008);            // мультимедиа
  box(chrome, 0.62, 0.008, 0.006, -0.42, 0.855, 0.508);
  [0.68, 0.19, -0.19, -0.68].forEach(x => {
    const v = new THREE.TorusGeometry(0.038, 0.007, 6, 16); v.translate(x, 0.925, 0.507); put(chrome, v);
  });
  box(trim, 0.24, 0.2, 1.0, 0, 0.46, 0.05, 0, 0.05);                // тоннель
  bar(plastic, [0, 0.55, 0.22], [0, 0.6, 0.21], 0.05, 0.022);
  bar(chrome, [0, 0.58, 0.21], [0, 0.73, 0.18], 0.012);
  const knob = new THREE.SphereGeometry(0.035, 12, 8); knob.translate(0, 0.745, 0.177); put(plastic, knob);
  bar(plastic, [-0.04, 0.57, -0.14], [-0.04, 0.65, 0.04], 0.018);
  box(gloss, 0.2, 0.055, 0.025, 0, 1.38, 0.4, 0, 0.012);            // салонное зеркало

  // Руль
  const wheelPart = (m, g) => { g.rotateX(0.38); g.translate(0.35, 0.848, 0.3); put(m, g); };
  wheelPart(plastic, new THREE.TorusGeometry(0.17, 0.02, 10, 32));
  wheelPart(plastic, new RoundedBoxGeometry(0.33, 0.035, 0.025, 1, 0.01));
  wheelPart(plastic, new THREE.BoxGeometry(0.045, 0.16, 0.022).translate(0, -0.085, 0));
  wheelPart(trim, new RoundedBoxGeometry(0.12, 0.085, 0.05, 2, 0.025));
  wheelPart(chrome, new THREE.TorusGeometry(0.018, 0.004, 6, 14).translate(0, 0, -0.028));
  bar(plastic, [0.35, 0.848, 0.31], [0.35, 0.79, 0.53], 0.028);

  // Сиденья
  [0.36, -0.36].forEach(x => {
    box(fabric, 0.42, 0.13, 0.46, x, 0.52, -0.14, 0, 0.05);
    box(fabric, 0.34, 0.56, 0.11, x, 0.84, -0.37, -0.15, 0.05);
    [-0.2, 0.2].forEach(d => box(trim, 0.08, 0.46, 0.15, x + d, 0.82, -0.35, -0.15, 0.035));
    [-0.05, 0.05].forEach(d => bar(chrome, [x + d, 1.08, -0.41], [x + d, 1.18, -0.43], 0.007));
    box(fabric, 0.23, 0.15, 0.09, x, 1.2, -0.43, -0.1, 0.04);
    box(fabric, 0.23, 0.13, 0.08, x, 1.15, -1.12, -0.15, 0.035);    // задние подголовники
  });
  box(fabric, 1.34, 0.16, 0.46, 0, 0.55, -0.8, 0, 0.06);
  box(fabric, 1.34, 0.52, 0.12, 0, 0.84, -1.04, -0.2, 0.05);

  // Склейка статичной геометрии
  buckets.forEach((list, m) => {
    const mesh = new THREE.Mesh(mergeGeometries(list), m);
    list.forEach(g => g.dispose());
    if (m === paintMat) { // чтобы режим X-Ray из app.js корректно включал прозрачность
      let wire = false;
      mesh.onBeforeRender = () => {
        if (paintMat.wireframe !== wire) { wire = paintMat.wireframe; paintMat.needsUpdate = true; }
      };
    }
    carRoot.add(mesh);
  });

  // ───── Госномера и мягкая тень ─────
  const plateMat = new THREE.MeshStandardMaterial({ roughness: 0.4, map: canvasTex(512, 112, x => {
    x.fillStyle = '#f8fafc'; x.fillRect(0, 0, 512, 112);
    x.strokeStyle = x.fillStyle = '#0b0f17'; x.lineWidth = 7; x.strokeRect(4, 4, 504, 104); x.fillRect(380, 6, 5, 100);
    x.textAlign = 'center'; x.font = 'bold 66px monospace'; x.fillText('А 134 ПД', 194, 80, 350);
    x.font = 'bold 52px sans-serif'; x.fillText('134', 446, 60);
    x.font = 'bold 24px sans-serif'; x.fillText('RUS', 424, 94);
    ['#fff', '#1d4ed8', '#dc2626'].forEach((c, i) => { x.fillStyle = c; x.fillRect(458, 76 + i * 7, 32, 7); });
    x.lineWidth = 1; x.strokeRect(458, 76, 32, 21);
  }) });
  [[0.43, fz(0) + 0.024, 0], [0.78, rz(0) - 0.024, PI]].forEach(([y, z, ry]) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.11), plateMat);
    p.position.set(0, y, z); p.rotation.y = ry; carRoot.add(p);
  });

  const radial = canvasTex(64, 64, x => {
    const g = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5.4),
    new THREE.MeshBasicMaterial({ map: radial, color: 0x000000, transparent: true, depthWrite: false }));
  shadow.rotation.x = -PI / 2; shadow.position.y = 0.01; carRoot.add(shadow);

  // ───── Световые приборы ─────
  // Погашенные блики и конусы (opacity = 0) вообще не рисуются
  const cull = m => {
    let o = 0;
    Object.defineProperty(m, 'opacity', { get: () => o, set: v => { o = v; m.visible = v > 0; } });
    m.visible = false; return m;
  };
  const lamps = { drl: [], pos: [], low: [], high: [], fogF: [], fogR: [], brake: [], rev: [], left: [], right: [] };
  const shared = new Map();
  function addLamp(k, w, h, pos, baseHex, glowHex, size, ry = 0, round = false) {
    const id = k + glowHex;
    if (!shared.has(id)) shared.set(id, {
      mesh: new THREE.MeshStandardMaterial({ color: baseHex, roughness: 0.12, metalness: 0.3, envMap: env }),
      sprite: cull(new THREE.SpriteMaterial({ map: radial, color: glowHex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }))
    });
    const geo = round ? new THREE.CylinderGeometry(w / 2, w / 2, 0.03, 16).rotateX(PI / 2)
      : new RoundedBoxGeometry(w, h, 0.03, 1, Math.min(h, 0.028) * 0.45);
    const mesh = new THREE.Mesh(geo, shared.get(id).mesh);
    mesh.position.set(...pos); mesh.rotation.y = ry;
    const sprite = new THREE.Sprite(shared.get(id).sprite);
    sprite.scale.set(size, size, 1); sprite.position.set(pos[0], pos[1], pos[2] + Math.sign(pos[2]) * 0.045);
    carRoot.add(mesh, sprite);
    lamps[k].push({ mesh, sprite, glowHex });
  }

  [1, -1].forEach(s => {
    const turn = s > 0 ? 'left' : 'right'; // машина смотрит в +Z, левый борт = +X
    const F = (k, w, h, x, y, base, glow, size, round) =>
      addLamp(k, w, h, [s * x, y, fz(x) + 0.018], base, glow, size, s * Math.atan(0.397 * x), round);
    const R = (k, w, h, x, y, base, glow, size) =>
      addLamp(k, w, h, [s * x, y, rz(x) - 0.018], base, glow, size, -s * Math.atan(0.283 * x));
    F('high', 0.078, 0.078, 0.435, 0.73, 0x64748b, 0x38bdf8, 0.28, true);
    F('low', 0.088, 0.088, 0.575, 0.73, 0x94a3b8, 0xfef08a, 0.26, true);
    F('pos', 0.065, 0.026, 0.68, 0.762, 0xcbd5e1, 0xfed7aa, 0.16);
    F(turn, 0.085, 0.042, 0.725, 0.708, 0x9a5b13, 0xf59e0b, 0.26);
    F('drl', 0.27, 0.018, 0.53, 0.668, 0xe2e8f0, 0xffffff, 0.20);
    F('fogF', 0.085, 0.085, 0.625, 0.43, 0x94a3b8, 0xfacc15, 0.30, true);
    R('pos', 0.32, 0.036, 0.62, 0.945, 0x7f1d1d, 0xef4444, 0.35);
    R('brake', 0.24, 0.065, 0.61, 0.875, 0x991b1b, 0xff1e1e, 0.55);
    R(turn, 0.18, 0.048, 0.66, 0.808, 0x9a5b13, 0xf59e0b, 0.4);
    R('rev', 0.11, 0.048, 0.5, 0.808, 0xcbd5e1, 0xffffff, 0.4);
    addLamp(turn, 0.09, 0.025, [s * 0.98, 1.05, 0.772], 0x9a5b13, 0xf59e0b, 0.25); // повторитель на зеркале
  });
  addLamp('brake', 0.3, 0.025, [0, 1.45, -0.865], 0x7f1d1d, 0xff1e1e, 0.35);
  addLamp('fogR', 0.14, 0.05, [0.4, 0.47, rz(0.4) - 0.018], 0x7f1d1d, 0xff1e1e, 0.55);
  addLamp('pos', 0.16, 0.018, [0, 0.853, rz(0) - 0.018], 0xcbd5e1, 0xffffff, 0.2); // подсветка номера

  // ───── Прожекторы ─────
  // Реально освещает сцену только первый из пары: 4 источника вместо 7,
  // их число не меняется, поэтому нет перекомпиляции шейдеров при переключении.
  const spotGroup = (n, color, dist, angle, pos, target) => Array.from({ length: n }, (_, i) => {
    const l = new THREE.SpotLight(color, 0, dist, angle, 0.65, 1.1);
    l.position.set(...pos); l.target.position.set(...target);
    if (i === 0) carRoot.add(l, l.target);
    return l;
  });
  const spots = {
    low: spotGroup(2, 0xfff7ed, 24, 0.64, [0, 0.73, 2.27], [-0.7, 0, 11]),
    high: spotGroup(2, 0xe0f2fe, 45, 0.46, [0, 0.73, 2.27], [0, 0.5, 30]),
    fog: spotGroup(2, 0xfef3c7, 14, 0.98, [0, 0.43, 2.27], [0, 0, 7]),
    rev: spotGroup(1, 0xf8fafc, 9, 0.7, [0, 0.8, -2.27], [0, 0, -6.5])
  };

  const mkCone = (len, r, hex, pos, tilt) => {
    const g = new THREE.ConeGeometry(r, len, 16, 1, true); g.translate(0, -len / 2, 0);
    const p = g.attributes.position, col = [];
    for (let i = 0; i < p.count; i++) { const f = 1 + p.getY(i) / len * 0.95; col.push(f, f, f); } // затухание
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.rotateX(-PI / 2 + tilt);
    const m = new THREE.Mesh(g, cull(new THREE.MeshBasicMaterial({
      color: hex, vertexColors: true, transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
    })));
    m.position.set(...pos); carRoot.add(m); return m;
  };
  const pair = (len, r, hex, x, y, tilt) => [1, -1].map(s => mkCone(len, r, hex, [s * x, y, 2.24], tilt));
  const cones = {
    low: pair(8.2, 1.4, 0xfff3d6, 0.575, 0.728, 0.08),
    high: pair(17, 2, 0xdbeafe, 0.455, 0.728, 0.01),
    fog: pair(5.2, 1.5, 0xfde68a, 0.625, 0.43, 0.09)
  };

  // ───── Приборная панель ─────
  const cv = document.createElement('canvas'); cv.width = 768; cv.height = 256;
  const ctx = cv.getContext('2d'); ctx.scale(2, 2);
  const cTex = new THREE.CanvasTexture(cv); cTex.colorSpace = THREE.SRGBColorSpace;
  const cluster = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.11),
    new THREE.MeshBasicMaterial({ map: cTex, toneMapped: false }));
  cluster.position.set(0.35, 1.032, 0.452); cluster.rotation.y = PI; carRoot.add(cluster);

  let lastKey = '';
  function updateCluster(L, blink) {
    const left = !!((L.left || L.hazard) && blink), right = !!((L.right || L.hazard) && blink), haz = !!(L.hazard && blink);
    const key = [left, right, haz, L.pos, L.low, L.high, L.fogF, L.fogR].map(Number).join("");
    if (key === lastKey) return; lastKey = key;
    ctx.fillStyle = "#070a10"; ctx.fillRect(0, 0, 384, 128);
    const glow = L.pos ? "#f1f5f9" : "#64748b", ring = L.pos ? "#38bdf8" : "#1e293b";
    ctx.fillStyle = "#0c1322"; ctx.fillRect(156, 36, 72, 76); ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 1.5; ctx.strokeRect(156, 36, 72, 76);
    ctx.fillStyle = L.pos ? "#38bdf8" : "#64748b"; ctx.font = "bold 11px monospace"; ctx.textAlign = "center";
    ctx.fillText("12:55", 192, 52); ctx.fillText("+14°C", 192, 68);
    ctx.fillStyle = "#94a3b8"; ctx.font = "9px monospace"; ctx.fillText("ODO 014820", 192, 98);
    const dial = (cx, maxV, step, ang, unit) => {
      ctx.lineWidth = 3; ctx.strokeStyle = ring; ctx.beginPath(); ctx.arc(cx, 74, 46, 0, PI * 2); ctx.stroke();
      ctx.fillStyle = "#0a0f1a"; ctx.beginPath(); ctx.arc(cx, 74, 44, 0, PI * 2); ctx.fill();
      for (let i = 0; i <= maxV; i++) {
        const a = PI * (0.75 + (i / maxV) * 1.5), co = Math.cos(a), si = Math.sin(a);
        ctx.strokeStyle = (unit === "×1000" && i >= 6) ? "#ef4444" : glow; ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(cx + co * 36, 74 + si * 36); ctx.lineTo(cx + co * 42, 74 + si * 42); ctx.stroke();
        ctx.fillStyle = glow; ctx.font = "bold 8px sans-serif"; ctx.fillText(String(i * step), cx + co * 27, 74 + si * 27 + 2);
      }
      ctx.fillStyle = "#64748b"; ctx.font = "8px sans-serif"; ctx.fillText(unit, cx, 96);
      ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(cx, 74); ctx.lineTo(cx + Math.cos(ang) * 35, 74 + Math.sin(ang) * 35); ctx.stroke();
      ctx.fillStyle = "#e2e8f0"; ctx.beginPath(); ctx.arc(cx, 74, 4.5, 0, PI * 2); ctx.fill();
    };
    dial(82, 7, 1, PI * 0.92, "×1000"); dial(302, 10, 20, PI * 0.75, "км/ч");
    const icon = (x, y, tp, on, col) => {
      ctx.save(); ctx.translate(x, y); ctx.strokeStyle = ctx.fillStyle = on ? col : "#232d42"; ctx.lineWidth = 1.7;
      if (tp === "left" || tp === "right") {
        const d = tp === "left" ? -1 : 1;
        ctx.beginPath(); ctx.moveTo(d*8,0); ctx.lineTo(0,-5.5); ctx.lineTo(0,-2); ctx.lineTo(-d*7,-2); ctx.lineTo(-d*7,2); ctx.lineTo(0,2); ctx.lineTo(0,5.5); ctx.closePath(); ctx.fill();
      } else if (tp === "haz") {
        ctx.beginPath(); ctx.moveTo(0,-6); ctx.lineTo(7,5); ctx.lineTo(-7,5); ctx.closePath(); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0,-2.5); ctx.lineTo(3.5,3); ctx.lineTo(-3.5,3); ctx.closePath(); ctx.stroke();
      } else if (tp === "pos") {
        [-3.5, 3.5].forEach(dx => {
          ctx.beginPath(); ctx.arc(dx, 0, 3.2, dx<0?PI/2:-PI/2, dx<0?-PI/2:PI/2); ctx.stroke();
          for (let dy=-2.5; dy<=2.5; dy+=2.5) { ctx.beginPath(); ctx.moveTo(dx*1.8, dy); ctx.lineTo(dx*2.9, dy); ctx.stroke(); }
        });
      } else {
        const d = tp === "fogR" ? 1 : -1;
        ctx.beginPath(); ctx.arc(-d, 0, 4.8, d<0?-PI/2:PI/2, d<0?PI/2:-PI/2); ctx.closePath(); ctx.stroke();
        for (let dy=-3; dy<=3; dy+=3) { ctx.beginPath(); ctx.moveTo(d*2, dy); ctx.lineTo(d*8.5, dy + ((tp==="low"||tp==="fogF")?2.5:0)); ctx.stroke(); }
        if (tp === "fogF" || tp === "fogR") { ctx.beginPath(); ctx.moveTo(d*5,-4.5); ctx.lineTo(d*4,0); ctx.lineTo(d*6,4.5); ctx.stroke(); }
      }
      ctx.restore();
    };
    icon(28,16,"left",left,"#22c55e"); icon(82,16,"pos",L.pos,"#22c55e"); icon(124,16,"low",L.low,"#22c55e");
    icon(162,16,"high",L.high,"#3b82f6"); icon(192,16,"haz",haz,"#ef4444"); icon(222,16,"fogF",L.fogF,"#22c55e");
    icon(260,16,"fogR",L.fogR,"#f59e0b"); icon(356,16,"right",right,"#22c55e");
    cTex.needsUpdate = true;
  }
  updateCluster({}, false);

  return { carRoot, paintMat, lamps, spots, cones, updateCluster };
}
