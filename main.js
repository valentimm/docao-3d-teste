// Viewer 3D de teste do Docão (skin Cheers) em terceira pessoa.
// Animações procedurais: cada osso recebe rotações em eixos do MUNDO do personagem
// (convertidas para o espaço local do osso a partir da pose rest salva) e faz blend com Quaternion.slerp.
// Eixos conferidos no .glb (Y-up, frente = +Z, esquerda do Docão = +X):
//   +X mundo: coxa vai p/ trás, joelho dobra p/ trás (canela vai p/ trás), braço vai p/ trás, tronco inclina p/ frente
//   -X mundo: coxa/braço vão p/ frente
//   +Z mundo: braço ESQUERDO sobe (lateral); -Z mundo: braço DIREITO sobe
//   +Y mundo: gira p/ a esquerda do Docão
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const DEG = Math.PI / 180;
const canvas = document.getElementById('c');

// ---------------------------------------------------------------- renderer
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping; renderer.toneMappingExposure = 1.0;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xbfe3f7);
scene.fog = new THREE.Fog(0xbfe3f7, 28, 70);

const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 200);

// ---------------------------------------------------------------- luzes
scene.add(new THREE.HemisphereLight(0xfff3e0, 0xd8b98a, 0.8));
const sun = new THREE.DirectionalLight(0xffe6c2, 2.3);
sun.position.set(5, 10, 4);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 40;
sun.shadow.camera.left = -9; sun.shadow.camera.right = 9;
sun.shadow.camera.top = 9; sun.shadow.camera.bottom = -9;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.02;
sun.shadow.radius = 4;
scene.add(sun);
scene.add(sun.target);
const fill = new THREE.DirectionalLight(0xffe8d2, 0.3);
fill.position.set(-6, 4, -5);
scene.add(fill);

// ---------------------------------------------------------------- cenário
function gridTexture() {
  const s = 256, cv = document.createElement('canvas');
  cv.width = cv.height = s;
  const g = cv.getContext('2d');
  g.fillStyle = '#8fd18a'; g.fillRect(0, 0, s, s);
  g.fillStyle = '#88ca83'; g.fillRect(0, 0, s / 2, s / 2); g.fillRect(s / 2, s / 2, s / 2, s / 2);
  g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = 4;
  g.strokeRect(0, 0, s, s);
  const t = new THREE.CanvasTexture(cv);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(40, 40);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return t;
}
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(160, 160),
  new THREE.MeshLambertMaterial({ map: gridTexture() })
);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const obstacles = []; // {x, z, r}
const props = new THREE.Group();
scene.add(props);
function addProp(mesh, x, z, r) {
  mesh.position.x = x; mesh.position.z = z;
  mesh.castShadow = true; mesh.receiveShadow = true;
  props.add(mesh);
  if (r) obstacles.push({ x, z, r });
}
const matBox = new THREE.MeshLambertMaterial({ color: 0xf2a541 });
const matBox2 = new THREE.MeshLambertMaterial({ color: 0xe4572e });
const matCone = new THREE.MeshLambertMaterial({ color: 0xff7b2c });
const matWhite = new THREE.MeshLambertMaterial({ color: 0xfafafa });
const matBlue = new THREE.MeshLambertMaterial({ color: 0x4c8bf5 });
const matPink = new THREE.MeshLambertMaterial({ color: 0xf29cb4 });

// blocos
[[3.2, -2.5, 1.0, matBox], [-3.6, -1.5, 0.8, matBox2], [4.5, 4.0, 1.3, matBlue], [-5.0, 4.5, 1.0, matBox],
 [0.0, -8.0, 1.1, matPink], [8.0, 0.0, 0.9, matBox2], [-8.5, -6.0, 1.2, matBlue], [6.5, -7.5, 0.7, matBox]].forEach(([x, z, s, m]) => {
  const b = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), m);
  b.position.y = s / 2; b.rotation.y = (x * 0.7 + z) % 1.2;
  addProp(b, x, z, s * 0.72);
});
// cones
[[1.8, 2.6], [-1.8, 3.2], [2.5, -5.5], [-3.0, -5.0], [7.0, 6.5], [-7.0, 1.0], [0.5, 7.5], [-10, 6]].forEach(([x, z]) => {
  const c = new THREE.Group();
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.75, 20), matCone); cone.position.y = 0.4; cone.castShadow = true;
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.06, 0.62), matCone); base.position.y = 0.03; base.castShadow = true;
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.225, 0.12, 20), matWhite); stripe.position.y = 0.42;
  c.add(cone, base, stripe);
  addProp(c, x, z, 0.36);
});
// postes marcadores (referência de distância)
for (let i = -5; i <= 5; i++) {
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.0, 10), i % 2 ? matWhite : matBox2);
    p.position.y = 0.5;
    addProp(p, side * 12, i * 4, 0.12);
  }
}
// faixas no chão a cada 2 m (noção de velocidade)
const stripeMat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.35 });
for (let i = -14; i <= 14; i++) {
  const st = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.12), stripeMat);
  st.rotation.x = -Math.PI / 2; st.position.set(0, 0.006, i * 2);
  scene.add(st);
}
// círculo de partida
const ring = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.45, 48), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
ring.rotation.x = -Math.PI / 2; ring.position.y = 0.008;
scene.add(ring);

// ---------------------------------------------------------------- personagem
const player = new THREE.Group(); // posição no mundo + giro (yaw)
scene.add(player);

const AXIS = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3();

class Rig {
  constructor(root) {
    this.root = root;
    this.bones = {};
    root.updateMatrixWorld(true);
    root.traverse((o) => {
      if (!o.isBone) return;
      o.matrixWorld.decompose(_p, _q, _s);
      this.bones[o.name] = {
        bone: o,
        restQ: o.quaternion.clone(),
        restP: o.position.clone(),
        restWQ: _q.clone(),
        invWQ: _q.clone().invert(),
        parentWS: _s.clone(),
        delta: new THREE.Quaternion(),
        target: new THREE.Quaternion(),
      };
    });
    this.hips = this.bones['Hips'];
  }
  clear() { for (const k in this.bones) this.bones[k].delta.identity(); }
  // rotação em eixo do MUNDO do personagem, em graus (compõe por cima das anteriores, igual rot_world do Blender)
  rot(name, axis, deg) {
    const b = this.bones[name];
    if (!b || Math.abs(deg) < 1e-4) return;
    _q.setFromAxisAngle(AXIS[axis], deg * DEG);
    b.delta.premultiply(_q);
  }
  setHipsDrop(dy) { this.hipsDrop = dy; }
  apply(alpha) {
    for (const k in this.bones) {
      const b = this.bones[k];
      // local = inv(restWorld) * deltaWorld * restWorld
      _q2.copy(b.invWQ).multiply(b.delta).multiply(b.restWQ);
      b.target.copy(b.restQ).multiply(_q2);
      b.bone.quaternion.slerp(b.target, alpha);
    }
    const h = this.hips;
    const targetY = h.restP.y + (this.hipsDrop || 0) / (h.parentWS.y || 1);
    h.bone.position.y += (targetY - h.bone.position.y) * alpha;
  }
}

const models = {};
let activeRig = null;
let activeName = 'cheers';

function prepareModel(gltf) {
  const root = gltf.scene;
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      o.frustumCulled = false;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((m) => { m.side = THREE.FrontSide; if (m.map) { m.map.anisotropy = 4; } });
    }
  });
  return root;
}

const loader = new GLTFLoader();
const loadGLB = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

async function loadModels() {
  const [cheers, base, dancesGltf] = await Promise.all([
    loadGLB('./models/docao-cheers.glb'),
    loadGLB('./models/docao-base.glb').catch(() => null),
    loadGLB('./models/docao-anims.glb').catch((e) => { console.warn('animações indisponíveis', e); return null; }),
  ]);
  const rc = prepareModel(cheers);
  models.cheers = { root: rc, rig: new Rig(rc) };
  player.add(rc);
  if (base) {
    const rb = prepareModel(base);
    rb.visible = false;
    models.base = { root: rb, rig: new Rig(rb) };
    player.add(rb);
  }
  activeRig = models.cheers.rig;
  setupDances(dancesGltf);
}

function setSkin(name) {
  if (!models[name]) return;
  activeName = name;
  for (const k in models) models[k].root.visible = (k === name);
  activeRig = models[name].rig;
  document.querySelectorAll('#skinToggle button').forEach((b) => b.classList.toggle('active', b.dataset.skin === name));
}

// ---------------------------------------------------------------- entrada
const input = {
  joyX: 0, joyY: 0,           // joystick (-1..1), joyY>0 = frente
  keys: new Set(),
  runToggle: false, crouchToggle: false, arms: false, aim: false,
  jumpQueued: false,
};
const keys = input.keys;

window.addEventListener('keydown', (e) => {
  if (e.repeat) { return; }
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === ' ') { input.jumpQueued = true; stopDance(); e.preventDefault(); }
  if (k === 'c') { input.crouchToggle = !input.crouchToggle; stopDance(); }
  if (k === 'e') { input.arms = !input.arms; if (input.arms) input.aim = false; stopDance(); }
  if (k === 'f') { input.aim = !input.aim; if (input.aim) input.arms = false; stopDance(); }
  if (['1', '2', '3', '4'].includes(k)) { const d = DANCES[+k - 1]; if (d) toggleDance(d.clip); }
  if (k === '0') stopDance();
  if (k === 'r') recenterCamera(true);
});
window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
window.addEventListener('blur', () => keys.clear());

// joystick
const joyZone = document.getElementById('joyZone');
const joyBase = document.getElementById('joyBase');
const joyKnob = document.getElementById('joyKnob');
let joyId = null, joyCX = 0, joyCY = 0;
const JOY_R = 52;
function joyStart(e) {
  if (joyId !== null) return;
  joyId = e.pointerId;
  const r = joyBase.getBoundingClientRect();
  joyCX = r.left + r.width / 2; joyCY = r.top + r.height / 2;
  // base flutuante: se tocar longe da base, move a base para o dedo
  const dx = e.clientX - joyCX, dy = e.clientY - joyCY;
  if (Math.hypot(dx, dy) > r.width * 0.75) {
    const zr = joyZone.getBoundingClientRect();
    joyBase.style.left = (e.clientX - zr.left - r.width / 2) + 'px';
    joyBase.style.top = (e.clientY - zr.top - r.height / 2) + 'px';
    joyBase.style.bottom = 'auto';
    joyCX = e.clientX; joyCY = e.clientY;
  }
  joyMove(e);
  try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}
  e.preventDefault();
}
function joyMove(e) {
  if (e.pointerId !== joyId) return;
  let dx = e.clientX - joyCX, dy = e.clientY - joyCY;
  const len = Math.hypot(dx, dy);
  if (len > JOY_R) { dx *= JOY_R / len; dy *= JOY_R / len; }
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
  input.joyX = dx / JOY_R; input.joyY = -dy / JOY_R;
  e.preventDefault();
}
function joyEnd(e) {
  if (e.pointerId !== joyId) return;
  joyId = null; input.joyX = 0; input.joyY = 0;
  joyKnob.style.transform = 'translate(0px, 0px)';
  joyBase.style.left = ''; joyBase.style.top = ''; joyBase.style.bottom = '';
}
joyZone.addEventListener('pointerdown', joyStart);
joyZone.addEventListener('pointermove', joyMove);
joyZone.addEventListener('pointerup', joyEnd);
joyZone.addEventListener('pointercancel', joyEnd);
joyZone.addEventListener('lostpointercapture', joyEnd);

// botões
function bindHold(id, onDown, onUp) {
  const el = document.getElementById(id);
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); onDown(); });
  if (onUp) {
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onUp);
  }
}
let runHeld = false;
bindHold('btnRun', () => { input.runToggle = !input.runToggle; });
bindHold('btnJump', () => { input.jumpQueued = true; stopDance(); });
bindHold('btnCrouch', () => { input.crouchToggle = !input.crouchToggle; stopDance(); });
bindHold('btnArms', () => { input.arms = !input.arms; if (input.arms) input.aim = false; stopDance(); });
bindHold('btnAim', () => { input.aim = !input.aim; if (input.aim) input.arms = false; stopDance(); });
document.getElementById('btnCam').addEventListener('click', () => recenterCamera(true));
document.getElementById('btnReset').addEventListener('click', () => {
  player.position.set(0, 0, 0); player.rotation.y = 0; vel.set(0, 0, 0); vy = 0;
  input.arms = input.aim = input.crouchToggle = input.runToggle = false;
  stopDance(true);
  recenterCamera(true);
});
document.querySelectorAll('#skinToggle button').forEach((b) => b.addEventListener('click', () => setSkin(b.dataset.skin)));

// câmera: arrastar / pinça / scroll
const cam = { yaw: 0, pitch: 0.22, dist: 4.6, targetDist: 4.6, autoT: 0 };
const pointers = new Map();
let pinchD = 0;
canvas.addEventListener('pointerdown', (e) => {
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    pinchD = Math.hypot(a.x - b.x, a.y - b.y);
  }
  document.getElementById('hint').classList.add('hide');
});
canvas.addEventListener('pointermove', (e) => {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 1) {
    cam.yaw -= dx * 0.0062;
    cam.pitch = THREE.MathUtils.clamp(cam.pitch + dy * 0.0048, -0.25, 1.15);
    cam.autoT = 0;
  } else if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y);
    if (pinchD > 0) cam.targetDist = THREE.MathUtils.clamp(cam.targetDist * (pinchD / d), 2.0, 10);
    pinchD = d;
  }
});
function ptrUp(e) { pointers.delete(e.pointerId); pinchD = 0; }
canvas.addEventListener('pointerup', ptrUp);
canvas.addEventListener('pointercancel', ptrUp);
canvas.addEventListener('wheel', (e) => {
  e.preventDefault();
  cam.targetDist = THREE.MathUtils.clamp(cam.targetDist * (1 + Math.sign(e.deltaY) * 0.1), 2.0, 10);
}, { passive: false });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.body.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

let camSnap = false;
function recenterCamera(snap) {
  cam.yawTarget = player.rotation.y;
  cam.recentering = true;
  cam.pitchTarget = 0.22;
  if (snap) camSnap = true;
}

// ---------------------------------------------------------------- estado do personagem
const vel = new THREE.Vector3();
let vy = 0, grounded = true, airTime = 0, landTimer = 0;
let phase = 0, time = 0;
// ciclo de passo: gaitW = peso da locomoção nas pernas/braços (0 = pose neutra, dois pés no chão)
let gaitW = 0, finishingStep = false, stepPlanted = true, finishFrom = 0, finishTarget = 0, finishT = 0, wasLocomoting = false;
const FINISH_DUR = 0.2;  // tempo máx. para completar a passada até o ponto neutro
const HALF = Math.PI;
function nextNeutralPhase(p) {
  // pontos neutros: cos(phase) = 0  ->  phase = PI/2 + k*PI (pernas juntas, joelhos retos)
  const k = Math.ceil((p - HALF / 2) / HALF - 1e-6);
  return HALF / 2 + k * HALF;
}
let moveAmt = 0, runAmt = 0, crouchAmt = 0, airAmt = 0, armsAmt = 0, aimAmt = 0, landAmt = 0;
let hipsDropSmooth = 0;
const WALK_SPEED = 2.1, RUN_SPEED = 4.8, CROUCH_SPEED = 1.15;
const GRAVITY = 20, JUMP_V = 6.8;
const RADIUS = 0.42;

const damp = (cur, target, lambda, dt) => cur + (target - cur) * (1 - Math.exp(-lambda * dt));
function lerpAngle(a, b, t) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
}

function readMove() {
  let x = input.joyX, y = input.joyY;
  if (keys.has('a') || keys.has('arrowleft')) x -= 1;
  if (keys.has('d') || keys.has('arrowright')) x += 1;
  if (keys.has('w') || keys.has('arrowup')) y += 1;
  if (keys.has('s') || keys.has('arrowdown')) y -= 1;
  const len = Math.hypot(x, y);
  if (len > 1) { x /= len; y /= len; }
  return { x, y, len: Math.min(1, len) };
}

function collide(pos) {
  for (const o of obstacles) {
    const dx = pos.x - o.x, dz = pos.z - o.z;
    const d = Math.hypot(dx, dz), min = o.r + RADIUS;
    if (d < min && d > 1e-5) { pos.x = o.x + dx / d * min; pos.z = o.z + dz / d * min; }
  }
  const lim = 70;
  pos.x = THREE.MathUtils.clamp(pos.x, -lim, lim);
  pos.z = THREE.MathUtils.clamp(pos.z, -lim, lim);
}

function updateCharacter(dt) {
  const mv = readMove();
  if (dance.clip && mv.len > 0.05) stopDance();
  const running = (input.runToggle || keys.has('shift')) && !input.crouchToggle;
  const crouch = input.crouchToggle;
  let speed = crouch ? CROUCH_SPEED : (running ? RUN_SPEED : WALK_SPEED);
  // em modo braços pra cima anda mais devagar (pose de exibição)
  if (input.arms) speed *= 0.7;

  // direção relativa à câmera
  const fwd = new THREE.Vector3(Math.sin(cam.yaw), 0, Math.cos(cam.yaw));
  const right = new THREE.Vector3(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw));
  const wish = new THREE.Vector3().addScaledVector(fwd, mv.y).addScaledVector(right, mv.x);
  if (wish.lengthSq() > 1) wish.normalize();
  const wishSpeed = wish.length() * speed;
  const targetVel = wish.clone().multiplyScalar(speed);

  const accel = grounded ? (mv.len > 0.05 ? 14 : 22) : 5;
  vel.x = damp(vel.x, targetVel.x, accel, dt);
  vel.z = damp(vel.z, targetVel.z, accel, dt);
  player.position.x += vel.x * dt;
  player.position.z += vel.z * dt;
  collide(player.position);

  const horizSpeed = Math.hypot(vel.x, vel.z);

  // giro do corpo: mira -> encara a direção da câmera; senão -> direção do movimento
  if (input.aim) {
    player.rotation.y = lerpAngle(player.rotation.y, cam.yaw, 1 - Math.exp(-12 * dt));
  } else if (horizSpeed > 0.15 && wish.lengthSq() > 0.001) {
    const targetYaw = Math.atan2(vel.x, vel.z);
    player.rotation.y = lerpAngle(player.rotation.y, targetYaw, 1 - Math.exp(-11 * dt));
  }

  // pulo
  if (input.jumpQueued) {
    input.jumpQueued = false;
    if (grounded) {
      vy = JUMP_V; grounded = false; airTime = 0;
      if (crouch) input.crouchToggle = false;
    }
  }
  if (!grounded) {
    vy -= GRAVITY * dt;
    player.position.y += vy * dt;
    airTime += dt;
    if (player.position.y <= 0) {
      player.position.y = 0; grounded = true;
      landTimer = 0.28;
      vy = 0;
    }
  }
  landTimer = Math.max(0, landTimer - dt);

  // fase do ciclo de passos acompanha a velocidade
  const stride = running ? 1.7 : (crouch ? 0.8 : 1.15);
  const inputMoving = mv.len > 0.05;
  const locomoting = grounded && inputMoving;
  if (locomoting) {
    // cadência acompanha a velocidade real, com mínimo para o 1º passo sair logo
    const cadenceSpeed = Math.max(horizSpeed, 0.45 * speed);
    phase += (cadenceSpeed / stride) * Math.PI * dt;
    finishingStep = false;
    stepPlanted = false;
  } else if (grounded) {
    // soltou o controle: COMPLETA a passada até o próximo ponto neutro (pernas juntas, dois pés no chão)
    if (!stepPlanted && !finishingStep) {
      const target = nextNeutralPhase(phase);
      if (target - phase > 0.02 && gaitW > 0.02) {
        finishingStep = true; finishFrom = phase; finishTarget = target; finishT = 0;
      } else {
        phase = target; stepPlanted = true;
      }
    }
    if (finishingStep) {
      finishT += dt;
      const u = Math.min(1, finishT / FINISH_DUR);
      const e = u * u * (3 - 2 * u); // smoothstep
      phase = finishFrom + (finishTarget - finishFrom) * e;
      if (u >= 1) { phase = finishTarget; finishingStep = false; stepPlanted = true; }
    }
  } else {
    finishingStep = false; stepPlanted = false; // no ar: a pose de pulo assume as pernas
  }
  // peso da passada: sobe ao andar; depois de completar a passada de parada volta rápido à pose neutra
  const gaitTarget = (!grounded) ? gaitW : ((locomoting || finishingStep) ? 1 : 0);
  gaitW = damp(gaitW, gaitTarget, gaitTarget > gaitW ? 14 : 26, dt);
  if (gaitTarget === 0 && gaitW < 0.004) gaitW = 0;
  time += dt;

  // parâmetros suavizados de blend
  const moving = THREE.MathUtils.clamp(horizSpeed / WALK_SPEED, 0, 1);
  moveAmt = damp(moveAmt, grounded ? moving : moving * 0.6, 10, dt);
  runAmt = damp(runAmt, (running && horizSpeed > WALK_SPEED * 0.9) ? THREE.MathUtils.clamp((horizSpeed - WALK_SPEED * 0.6) / (RUN_SPEED - WALK_SPEED * 0.6), 0, 1) : 0, 7, dt);
  crouchAmt = damp(crouchAmt, crouch ? 1 : 0, 9, dt);
  airAmt = damp(airAmt, grounded ? 0 : 1, 10, dt);
  armsAmt = damp(armsAmt, input.arms ? 1 : 0, 8, dt);
  aimAmt = damp(aimAmt, input.aim ? 1 : 0, 9, dt);
  landAmt = landTimer > 0 ? Math.sin((landTimer / 0.28) * Math.PI) : 0;

  return { horizSpeed, running, crouch };
}

// ---------------------------------------------------------------- poses procedurais
function poseRig(rig, dt) {
  if ((dance.poseOn || dance.locoReady) && !dance.snapshot) { poseDanceExtras(rig, dt); return; }
  rig.clear();
  const m = moveAmt * (1 - airAmt);          // locomoção no chão (tronco/braços/orelhas)
  const g = gaitW * (1 - airAmt);            // peso da passada nas pernas (0 = neutro, pés no chão)
  const r = runAmt;
  const c = crouchAmt;
  const a = airAmt;
  const s = Math.sin(phase), co = Math.cos(phase);

  // ---------- pernas: ciclo de caminhada / corrida ----------
  const ampThigh = THREE.MathUtils.lerp(30, 44, r) * (1 - 0.45 * c) * g;
  const ampKnee = THREE.MathUtils.lerp(52, 80, r) * (1 - 0.2 * c) * g;
  // coxa esquerda: -X = frente. Na fase 0 a perna esquerda está à frente.
  const thighL = -ampThigh * co;
  const thighR = ampThigh * co;
  // joelho dobra (+X) principalmente quando a perna balança para frente (fase ~0.75)
  const swingL = Math.max(0, Math.sin(phase - Math.PI * 0.42));
  const swingR = Math.max(0, Math.sin(phase + Math.PI * 0.58));
  const kneeBase = (5 + 10 * r) * g;
  let kneeL = kneeBase + ampKnee * Math.pow(swingL, 1.3);
  let kneeR = kneeBase + ampKnee * Math.pow(swingR, 1.3);
  let upL = thighL, upR = thighR;

  // ---------- braços ----------
  const ampArm = THREE.MathUtils.lerp(24, 40, r);
  // braço esquerdo em contrafase com a perna esquerda: quando perna esquerda à frente (cos>0), braço esquerdo atrás (+X)
  let armL_x = ampArm * co * (1 - 0.5 * c) * g;
  let armR_x = -ampArm * co * (1 - 0.5 * c) * g;
  let armL_z = 7 + 3 * r, armR_z = -(7 + 3 * r);  // leve abertura lateral
  let foreL_x = -(12 + 58 * r) * (0.55 + 0.45 * Math.max(0, co)) * Math.max(g, 0) ;
  let foreR_x = -(12 + 58 * r) * (0.55 + 0.45 * Math.max(0, -co)) * Math.max(g, 0);
  let foreL_z = 0, foreR_z = 0;
  let shL_z = 0, shR_z = 0;

  // ---------- tronco ----------
  let spineX = THREE.MathUtils.lerp(3, 15, r) * m;
  let spine1X = THREE.MathUtils.lerp(1, 5, r) * m;
  const breathe = Math.sin(time * 1.9);
  spineX += breathe * 1.3 * (1 - m);
  spine1X += breathe * 0.9 * (1 - m);
  let neckX = -spineX * 0.5;
  let hipsDrop = 0;
  let hipsBob = 0;

  // bounce do quadril (dois por ciclo)
  hipsBob = -(0.03 + 0.035 * r) * g * (0.5 + 0.5 * Math.cos(phase * 2));
  // respiração leve
  hipsBob += breathe * 0.004 * (1 - m);

  // ---------- agachar ----------
  if (c > 0.001) {
    // pose_crouch65: Hips -0.36, UpLeg -110, Leg +135, Foot -25, Spine 25/18/12, Neck -20
    upL = THREE.MathUtils.lerp(upL, -78, c) + (upL * 0) ;
    upR = THREE.MathUtils.lerp(upR, -78, c);
    // mantém o ciclo de passos por cima do agachado
    upL += thighL * c * 0.0; upR += thighR * c * 0.0;
    kneeL = THREE.MathUtils.lerp(kneeL, 104 + (kneeL - kneeBase) * 0.5, c);
    kneeR = THREE.MathUtils.lerp(kneeR, 104 + (kneeR - kneeBase) * 0.5, c);
    spineX = THREE.MathUtils.lerp(spineX, 20, c);
    spine1X = THREE.MathUtils.lerp(spine1X, 12, c);
    neckX = THREE.MathUtils.lerp(neckX, -16, c);
    hipsDrop += -0.30 * c;
    armL_x = THREE.MathUtils.lerp(armL_x, -22 + armL_x * 0.5, c);
    armR_x = THREE.MathUtils.lerp(armR_x, -22 + armR_x * 0.5, c);
    foreL_x = THREE.MathUtils.lerp(foreL_x, -40, c);
    foreR_x = THREE.MathUtils.lerp(foreR_x, -40, c);
  }

  // ---------- no ar (pulo) ----------
  if (a > 0.001) {
    const rising = vy > 0 ? 1 : 0;
    upL = THREE.MathUtils.lerp(upL, -38, a);
    upR = THREE.MathUtils.lerp(upR, -22, a);
    kneeL = THREE.MathUtils.lerp(kneeL, 62, a);
    kneeR = THREE.MathUtils.lerp(kneeR, 48, a);
    armL_z = THREE.MathUtils.lerp(armL_z, 62 + 10 * rising, a);
    armR_z = THREE.MathUtils.lerp(armR_z, -(62 + 10 * rising), a);
    armL_x = THREE.MathUtils.lerp(armL_x, -10, a);
    armR_x = THREE.MathUtils.lerp(armR_x, -10, a);
    foreL_x = THREE.MathUtils.lerp(foreL_x, -12, a);
    foreR_x = THREE.MathUtils.lerp(foreR_x, -12, a);
    spineX = THREE.MathUtils.lerp(spineX, -4, a);
  }

  // ---------- aterrissagem ----------
  if (landAmt > 0.001) {
    const L = landAmt * (1 - c);
    upL += -22 * L; upR += -22 * L;
    kneeL += 34 * L; kneeR += 34 * L;
    hipsDrop += -0.09 * L;
    spineX += 8 * L;
  }

  // ---------- pés: compensam para ficarem mais retos ----------
  let footL = -(upL + kneeL) * 0.55;
  let footR = -(upR + kneeR) * 0.55;
  if (a > 0.001) { footL = THREE.MathUtils.lerp(footL, 18, a); footR = THREE.MathUtils.lerp(footR, 18, a); }

  // ---------- poses de teste ----------
  if (armsAmt > 0.001) {
    // pose_arms_up: ombros +Z 20 / -20, braços +Z 95 / -95
    shL_z = THREE.MathUtils.lerp(shL_z, 20, armsAmt);
    shR_z = THREE.MathUtils.lerp(shR_z, -20, armsAmt);
    armL_z = THREE.MathUtils.lerp(armL_z, 95, armsAmt);
    armR_z = THREE.MathUtils.lerp(armR_z, -95, armsAmt);
    armL_x = THREE.MathUtils.lerp(armL_x, 0, armsAmt);
    armR_x = THREE.MathUtils.lerp(armR_x, 0, armsAmt);
    foreL_x = THREE.MathUtils.lerp(foreL_x, 0, armsAmt);
    foreR_x = THREE.MathUtils.lerp(foreR_x, 0, armsAmt);
  }
  if (aimAmt > 0.001) {
    // pose_aim: braços -X 75, braços Y -25/+25, antebraços Y -35/+35
    armL_x = THREE.MathUtils.lerp(armL_x, -75, aimAmt);
    armR_x = THREE.MathUtils.lerp(armR_x, -75, aimAmt);
    armL_z = THREE.MathUtils.lerp(armL_z, 4, aimAmt);
    armR_z = THREE.MathUtils.lerp(armR_z, -4, aimAmt);
    foreL_x = THREE.MathUtils.lerp(foreL_x, 0, aimAmt);
    foreR_x = THREE.MathUtils.lerp(foreR_x, 0, aimAmt);
    foreL_z = THREE.MathUtils.lerp(foreL_z, -35, aimAmt);
    foreR_z = THREE.MathUtils.lerp(foreR_z, 35, aimAmt);
  }

  // ---------- aplicar pernas ----------
  rig.rot('LeftUpLeg', 'x', upL);
  rig.rot('RightUpLeg', 'x', upR);
  rig.rot('LeftLeg', 'x', kneeL);
  rig.rot('RightLeg', 'x', kneeR);
  rig.rot('LeftFoot', 'x', footL);
  rig.rot('RightFoot', 'x', footR);
  if (c > 0.001) { rig.rot('LeftFoot', 'x', -25 * c * 0 + 0); }
  // leve abertura lateral das pernas agachado
  rig.rot('LeftUpLeg', 'z', 5 * c);
  rig.rot('RightUpLeg', 'z', -5 * c);

  // ---------- coluna ----------
  rig.rot('Spine', 'x', spineX);
  rig.rot('Spine1', 'x', spine1X + (c * 4));
  rig.rot('Spine2', 'x', c * 6 + r * 2 * m);
  // giro leve do tronco acompanhando os passos
  const twist = 6 * g * co * (1 - aimAmt);
  rig.rot('Spine1', 'y', twist);
  rig.rot('Spine2', 'y', twist * 0.6);
  rig.rot('Neck', 'x', neckX - twist * 0.0);
  rig.rot('Head', 'y', -twist * 0.8);
  if (aimAmt > 0.001) rig.rot('Head', 'x', -4 * aimAmt);

  // ---------- braços ----------
  rig.rot('LeftShoulder', 'z', shL_z);
  rig.rot('RightShoulder', 'z', shR_z);
  rig.rot('LeftArm', 'x', armL_x);
  rig.rot('RightArm', 'x', armR_x);
  if (aimAmt > 0.001) {
    rig.rot('LeftArm', 'y', -25 * aimAmt);
    rig.rot('RightArm', 'y', 25 * aimAmt);
  }
  rig.rot('LeftArm', 'z', armL_z);
  rig.rot('RightArm', 'z', armR_z);
  rig.rot('LeftForeArm', 'x', foreL_x);
  rig.rot('RightForeArm', 'x', foreR_x);
  rig.rot('LeftForeArm', 'y', foreL_z);
  rig.rot('RightForeArm', 'y', foreR_z);
  // mãos acompanham
  rig.rot('LeftHand', 'y', foreL_z * 0.3);
  rig.rot('RightHand', 'y', foreR_z * 0.3);

  // ---------- orelhas e rabinho ----------
  const flop = (0.5 + moveAmt * 0.9 + runAmt * 0.8);
  const earIdle = Math.sin(time * 2.3) * 4;
  const earStep = Math.sin(phase * 2 + 0.6) * 7 * g;
  let earL = earIdle + earStep + 10 * m * (0.4 + r);
  let earR = -(earIdle + earStep + 10 * m * (0.4 + r)) * 1.0;
  // no ar as orelhas sobem
  earL += 22 * a; earR -= 22 * a;
  earL -= 10 * landAmt; earR += 10 * landAmt;
  rig.rot('Ear_L', 'z', earL * flop / Math.max(flop, 0.5));
  rig.rot('Ear_R', 'z', earR * flop / Math.max(flop, 0.5));
  rig.rot('Ear_L', 'x', -6 * a + 4 * m);
  rig.rot('Ear_R', 'x', -6 * a + 4 * m);

  const wag = Math.sin(time * 5.5) * (10 + 4 * (1 - m)) + Math.sin(phase * 2) * 12 * m;
  rig.rot('Tail_01', 'y', wag);
  rig.rot('Tail_02', 'y', Math.sin(time * 5.5 - 0.7) * 14 + Math.sin(phase * 2 - 0.7) * 12 * m);
  rig.rot('Tail_01', 'x', -8 * m - 14 * a + 6 * c);
  rig.rot('Tail_02', 'x', -6 * m - 10 * a);

  // ---------- quadril ----------
  hipsDropSmooth = damp(hipsDropSmooth, hipsDrop + hipsBob, 18, dt);
  rig.setHipsDrop(hipsDropSmooth);
  // balanço lateral sutil do quadril
  rig.rot('Hips', 'y', -4 * g * co);
  rig.rot('Hips', 'z', 3.5 * g * s);   // transferência de peso para a perna de apoio

  const alpha = 1 - Math.exp(-16 * dt);
  rig.apply(alpha);
}


// ---------------------------------------------------------------- animações Mixamo (locomoção + danças no rig do Docão)
const DANCES = [
  { clip: 'samba_pocoto', label: 'Samba' },
  { clip: 'macarena', label: 'Macarena' },
  { clip: 'hiphop_runningman', label: 'Hip Hop' },
  { clip: 'silly_twist', label: 'Twist' },
];
const LOCO_CLIPS = ['idle', 'walk', 'run'];
const dance = {
  ready: false, locoReady: false, clip: null, poseOn: false, time: 0, menuOpen: false, snapshot: false,
  locoClip: 'idle', activeClip: null, manualBlend: 0,
  mixers: {},          // por modelo: { mixer, actions: {clip: action} }
};
const _dq = new THREE.Quaternion(), _dp = new THREE.Vector3();

function setupDances(gltf) {
  if (!gltf || !gltf.animations.length) { const b = document.getElementById('btnDance'); if (b) b.disabled = true; return; }
  for (const k in models) {
    const root = models[k].root;
    const mixer = new THREE.AnimationMixer(root);
    const actions = {};
    for (const clip of gltf.animations) {
      const ok = clip.tracks.every((t) => root.getObjectByName(THREE.PropertyBinding.parseTrackName(t.name).nodeName));
      if (!ok) { console.warn('clipe com ossos faltando', clip.name, k); continue; }
      const a = mixer.clipAction(clip);
      a.setLoop(THREE.LoopRepeat, Infinity);
      actions[clip.name] = a;
    }
    dance.mixers[k] = { mixer, actions };
  }
  const sample = dance.mixers[activeName]?.actions || {};
  dance.ready = DANCES.some((d) => !!sample[d.clip]);
  dance.locoReady = LOCO_CLIPS.every((n) => !!sample[n]);
  if (dance.locoReady) {
    switchMixerClip('idle', 0);
  }
  buildDanceMenu();
}

function switchMixerClip(nextName, fadeDur = 0.18) {
  if (dance.activeClip === nextName) return;
  const prevName = dance.activeClip;
  for (const k in dance.mixers) {
    const { actions } = dance.mixers[k];
    const nextA = actions[nextName];
    if (!nextA) continue;
    const prevA = prevName ? actions[prevName] : null;
    nextA.enabled = true;
    nextA.reset();
    nextA.setEffectiveWeight(1);
    nextA.play();
    if (prevA && prevA !== nextA && fadeDur > 0) {
      prevA.crossFadeTo(nextA, fadeDur, false);
    } else {
      for (const n in actions) if (n !== nextName) actions[n].stop();
    }
  }
  dance.activeClip = nextName;
}

function startDance(clip) {
  if (!dance.ready || !DANCES.some((d) => d.clip === clip)) return;
  dance.clip = clip;
  dance.poseOn = true;
  dance.time = 0;
  switchMixerClip(clip, 0.22);
  updateDanceButtons();
}

function stopDance(immediate) {
  if (!dance.clip) return;
  dance.clip = null;
  dance.poseOn = false;
  if (dance.locoReady) {
    switchMixerClip(dance.locoClip || 'idle', immediate ? 0 : 0.20);
  } else {
    for (const k in dance.mixers) dance.mixers[k].mixer.stopAllAction();
    dance.activeClip = null;
  }
  updateDanceButtons();
}
function toggleDance(clip) { if (dance.clip === clip) stopDance(); else startDance(clip); }

function updateDance(dt, st) {
  if (!dance.ready && !dance.locoReady) return;
  dance.time += dt;

  // Escolhe o clipe de locomoção quando não está dançando
  if (!dance.clip && dance.locoReady && st) {
    let targetLoco = 'idle';
    let ts = 1.0;
    if (st.horizSpeed > 0.15) {
      if (runAmt > 0.45) {
        targetLoco = 'run';
        ts = THREE.MathUtils.clamp(st.horizSpeed / 5.8, 0.75, 1.55);
      } else {
        targetLoco = 'walk';
        ts = THREE.MathUtils.clamp(st.horizSpeed / 2.4, 0.55, 1.65);
      }
    }
    dance.locoClip = targetLoco;
    switchMixerClip(targetLoco, 0.18);
    for (const k in dance.mixers) {
      const a = dance.mixers[k].actions[targetLoco];
      if (a) a.timeScale = ts;
    }
  } else if (dance.clip) {
    for (const k in dance.mixers) {
      const a = dance.mixers[k].actions[dance.clip];
      if (a) a.timeScale = 1.0;
    }
  }

  for (const k in dance.mixers) dance.mixers[k].mixer.update(dt);

  // Peso do blend para poses procedurais manuais (Pular, Agachar, Braços ↑, Mira)
  const needsManual = !dance.clip && (!grounded || crouchAmt > 0.03 || armsAmt > 0.03 || aimAmt > 0.03 || landAmt > 0.08);
  const manualTarget = needsManual ? 1 : 0;
  dance.manualBlend = damp(dance.manualBlend, manualTarget, manualTarget > dance.manualBlend ? 16 : 12, dt);
  if (dance.manualBlend < 0.004 && manualTarget === 0) dance.manualBlend = 0;
}

// por cima do AnimationMixer: balanço sutil e simpático nas orelhas e no rabinho + blend suave para poses manuais
const _wq = new THREE.Quaternion(), _lq = new THREE.Quaternion();
function addWorldRot(rig, name, axis, deg) {
  const b = rig.bones[name];
  if (!b || Math.abs(deg) < 1e-4) return;
  _wq.setFromAxisAngle(AXIS[axis], deg * DEG);
  _lq.copy(b.invWQ).multiply(_wq).multiply(b.restWQ);
  b.bone.quaternion.multiply(_lq);
}
function poseDanceExtras(rig, dt) {
  const t = dance.time;
  const moving = dance.clip ? 1.0 : moveAmt;
  const running = dance.clip ? 0.4 : runAmt;

  // Se estiver em pose manual de teste (Pular, Agachar, Braços ↑, Mira), mistura suavemente com a pose procedural
  if (!dance.clip && dance.manualBlend > 0.004) {
    const e = dance.manualBlend;
    const saved = [];
    for (const n in rig.bones) { const b = rig.bones[n].bone; saved.push([b, b.quaternion.clone(), b.position.clone()]); }
    dance.snapshot = true;
    rig.clear();
    poseRig(rig, 1e3);
    dance.snapshot = false;
    for (const [b, q, p] of saved) {
      _dq.copy(b.quaternion); b.quaternion.copy(q).slerp(_dq, e);
      _dp.copy(b.position); b.position.copy(p).lerp(_dp, e);
    }
    return;
  }

  // Balanço sutil e simpático nas orelhas e rabinho por cima do Mixamo
  const earFreq = dance.clip ? 6.0 : (2.4 + moving * 5.0 + running * 3.0);
  const earAmp  = dance.clip ? 6.0 : (3.5 + moving * 5.5 + running * 4.5);
  const earSway = Math.sin(t * earFreq) * earAmp;
  addWorldRot(rig, 'Ear_L', 'z', earSway);
  addWorldRot(rig, 'Ear_R', 'z', -earSway);

  const tailFreq = dance.clip ? 7.0 : (4.8 + moving * 3.5);
  const tailAmp  = dance.clip ? 12.0 : (9.0 + moving * 5.0);
  addWorldRot(rig, 'Tail_01', 'y', Math.sin(t * tailFreq) * tailAmp);
  addWorldRot(rig, 'Tail_02', 'y', Math.sin(t * tailFreq - 0.7) * (tailAmp * 1.15));
}

// ---------------------------------------------------------------- menu de danças (UI)
function updateDanceButtons() {
  document.querySelectorAll('#danceMenu button[data-dance]').forEach((b) => b.classList.toggle('on', b.dataset.dance === dance.clip));
}
function setDanceMenu(open) {
  dance.menuOpen = open;
  const m = document.getElementById('danceMenu');
  if (m) { m.classList.toggle('open', open); m.setAttribute('aria-hidden', open ? 'false' : 'true'); }
  const b = document.getElementById('btnDance');
  if (b) b.setAttribute('aria-expanded', open ? 'true' : 'false');
}
function buildDanceMenu() {
  const btn = document.getElementById('btnDance');
  const menu = document.getElementById('danceMenu');
  if (!btn || !menu) return;
  menu.innerHTML = '';
  DANCES.forEach((d, i) => {
    const b = document.createElement('button');
    b.dataset.dance = d.clip;
    b.innerHTML = '<small>' + (i + 1) + '</small>' + d.label;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); toggleDance(d.clip); });
    menu.appendChild(b);
  });
  const stop = document.createElement('button');
  stop.className = 'stop'; stop.textContent = 'Parar';
  stop.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); stopDance(); setDanceMenu(false); });
  menu.appendChild(stop);
  btn.addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (dance.menuOpen && dance.clip) { stopDance(); setDanceMenu(false); return; }
    setDanceMenu(!dance.menuOpen);
  });
}

// ---------------------------------------------------------------- câmera 3ª pessoa
const camTarget = new THREE.Vector3();
const camPos = new THREE.Vector3();
const raycaster = new THREE.Raycaster();
function updateCamera(dt, horizSpeed) {
  // recentraliza suavemente atrás do personagem quando ele anda (depois de um tempo sem mexer na câmera)
  if (cam.recentering) {
    cam.yaw = lerpAngle(cam.yaw, player.rotation.y, camSnap ? 1 : 1 - Math.exp(-7 * dt));
    cam.pitch = damp(cam.pitch, cam.pitchTarget ?? 0.22, camSnap ? 100 : 6, dt);
    let d = (player.rotation.y - cam.yaw) % (Math.PI * 2);
    if (Math.abs(d) < 0.01 && Math.abs(cam.pitch - (cam.pitchTarget ?? 0.22)) < 0.01) { cam.recentering = false; camSnap = false; }
  }

  const headY = 1.25 - 0.35 * crouchAmt;
  const desiredTarget = new THREE.Vector3(player.position.x, player.position.y + headY, player.position.z);
  if (camTarget.lengthSq() === 0) camTarget.copy(desiredTarget);
  camTarget.lerp(desiredTarget, 1 - Math.exp(-10 * dt));

  cam.dist = damp(cam.dist, cam.targetDist + runAmt * 0.5, 6, dt);
  const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
  const off = new THREE.Vector3(-Math.sin(cam.yaw) * cp, sp, -Math.cos(cam.yaw) * cp).multiplyScalar(cam.dist);
  // ombro: leve deslocamento lateral para ver melhor à frente (estilo 3ª pessoa)
  const shoulder = new THREE.Vector3(-Math.cos(cam.yaw), 0, Math.sin(cam.yaw)).multiplyScalar(0.0);
  const desired = camTarget.clone().add(off).add(shoulder);

  // evita câmera atravessar obstáculos: encurta a distância se algo bloquear
  const dir = desired.clone().sub(camTarget);
  const dist = dir.length();
  dir.normalize();
  raycaster.set(camTarget, dir);
  raycaster.far = dist;
  const hits = raycaster.intersectObjects(props.children, true);
  let finalDist = dist;
  if (hits.length) finalDist = Math.max(0.8, hits[0].distance - 0.25);
  const finalPos = camTarget.clone().addScaledVector(dir, finalDist);
  if (finalPos.y < 0.25) finalPos.y = 0.25;

  if (camPos.lengthSq() === 0) camPos.copy(finalPos);
  camPos.lerp(finalPos, hits.length ? 1 : 1 - Math.exp(-14 * dt));
  camera.position.copy(camPos);
  camera.lookAt(camTarget);

  // sombra acompanha o personagem
  sun.position.set(player.position.x + 5, 10, player.position.z + 4);
  sun.target.position.copy(player.position);
}

// ---------------------------------------------------------------- HUD
const stateLabel = document.getElementById('stateLabel');
function updateHUD(st) {
  let label = 'Parado';
  if (!grounded) label = 'Pulando';
  else if (st.crouch && st.horizSpeed > 0.2) label = 'Andando agachado';
  else if (st.crouch) label = 'Agachado';
  else if (st.horizSpeed > 0.2 && runAmt > 0.45) label = 'Correndo';
  else if (st.horizSpeed > 0.2) label = 'Andando';
  if (input.arms) label += ' · Braços ↑';
  if (input.aim) label += ' · Mira';
  if (landTimer > 0.1 && grounded && st.horizSpeed < 0.2) label = 'Aterrissando';
  if (dance.clip) label = 'Dançando · ' + (DANCES.find((d) => d.clip === dance.clip) || {}).label;
  const bd = document.getElementById('btnDance');
  if (bd) bd.classList.toggle('on', !!dance.clip || dance.menuOpen);
  if (stateLabel.textContent !== label) stateLabel.textContent = label;
  document.getElementById('btnRun').classList.toggle('on', input.runToggle || keys.has('shift'));
  document.getElementById('btnCrouch').classList.toggle('on', input.crouchToggle);
  document.getElementById('btnArms').classList.toggle('on', input.arms);
  document.getElementById('btnAim').classList.toggle('on', input.aim);
}

// ---------------------------------------------------------------- resize / loop
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < h ? 64 : 55; // retrato (celular): campo um pouco maior
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 150));
resize();

const clock = new THREE.Clock();
let frames = 0;
function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (activeRig) {
    const st = updateCharacter(dt);
    updateDance(dt, st);
    // aplica a mesma pose nos dois modelos (troca de skin instantânea)
    for (const k in models) poseRig(models[k].rig, dt);
    updateCamera(dt, st.horizSpeed);
    updateHUD(st);
  }
  renderer.render(scene, camera);
  frames++;
}

// ---------------------------------------------------------------- debug/teste (usado pelos testes automatizados)
window.__docao = {
  get state() {
    return {
      pos: player.position.toArray(), yaw: player.rotation.y, grounded, vy,
      moveAmt, runAmt, crouchAmt, airAmt, armsAmt, aimAmt, phase, gaitW, finishingStep, skin: activeName, frames,
      cam: { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist },
      dance: dance.clip, locoClip: dance.locoClip, activeClip: dance.activeClip, dancePose: dance.poseOn, danceTime: dance.time, danceAvailable: dance.ready, locoAvailable: dance.locoReady,
    };
  },
  dance: (clip) => startDance(clip),
  stopDance: () => stopDance(),
  seekDance(t) {  // usado pelos testes: posiciona a dança atual no tempo t (s)
    if (!dance.poseOn) return null;
    for (const k in dance.mixers) { dance.mixers[k].mixer.setTime(t); }
    dance.time = t;
    for (const k in models) poseRig(models[k].rig, 0.016);
    player.updateMatrixWorld(true);
    return dance.time;
  },
  seekAnim(clipName, t) {  // usado pelos testes: ativa qualquer clipe (idle/walk/run/danças) no tempo exato t (s)
    if (!dance.mixers[activeName]?.actions[clipName]) return null;
    dance.clip = DANCES.some((d) => d.clip === clipName) ? clipName : null;
    dance.poseOn = !!dance.clip;
    if (!dance.clip) dance.locoClip = clipName;
    dance.manualBlend = 0;
    for (const k in dance.mixers) {
      const { mixer, actions } = dance.mixers[k];
      for (const n in actions) actions[n].stop();
      const a = actions[clipName];
      if (a) { a.enabled = true; a.reset(); a.setEffectiveWeight(1); a.timeScale = 1; a.play(); }
      mixer.setTime(t);
    }
    dance.activeClip = clipName;
    dance.time = t;
    for (const k in models) poseRig(models[k].rig, 0.016);
    player.updateMatrixWorld(true);
    return { clip: clipName, t };
  },
  footMinY() {  // menor Y (mundo) dos vértices das malhas do modelo ativo (sola do pé)
    const root = models[activeName].root;
    player.updateMatrixWorld(true);
    let min = Infinity; const v = new THREE.Vector3();
    root.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        v.fromBufferAttribute(pos, i); o.applyBoneTransform(i, v); o.localToWorld(v);
        if (v.y < min) min = v.y;
      }
    });
    return +min.toFixed(4);
  },
  input,
  bones() {
    const out = {};
    if (!activeRig) return out;
    player.updateMatrixWorld(true);
    for (const k in activeRig.bones) {
      const b = activeRig.bones[k].bone;
      const p = new THREE.Vector3(); b.getWorldPosition(p);
      out[k] = p.toArray().map((v) => +v.toFixed(4));
    }
    return out;
  },
  setCam(yaw, pitch, dist) { cam.yaw = yaw; cam.pitch = pitch; if (dist) { cam.dist = cam.targetDist = dist; } cam.recentering = false; camPos.set(0, 0, 0); camTarget.set(0, 0, 0); },
  teleport(x, z, yaw = 0) { player.position.set(x, 0, z); player.rotation.y = yaw; vel.set(0, 0, 0); },
  setSkin,
};

loadModels().then(() => {
  document.getElementById('loading').classList.add('hidden');
  stateLabel.textContent = 'Parado';
  setTimeout(() => document.getElementById('hint').classList.add('hide'), 7000);
  animate();
}).catch((err) => {
  console.error(err);
  document.querySelector('#loading div:last-child').textContent = 'Erro ao carregar o modelo: ' + (err && err.message ? err.message : err);
});
