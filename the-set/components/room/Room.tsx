'use client';
import { useFrame, useThree } from '@react-three/fiber';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { WORK } from '@/content/work';
import { cel, DIM, ROW, paint, personPaint, skyPaint, townPaint } from './paint';
import { CUE, room } from './state';
import { BOOK, Volume } from './volume';

const ease = (x: number) => { const c = Math.min(1, Math.max(0, x)); return c * c * c * (c * (6 * c - 15) + 10); };
const span = (x: number, a: number, b: number) => Math.min(1, Math.max(0, (x - a) / (b - a)));
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

/** Everything that differs between the wide drawing and the phone drawing. Distances in metres, camera at the origin looking down -z. */
const SETS = {
  wide: { pre: '', cut: 1, end: 1, chin: 0.55, person: 1.5, aim: [-0.03, 0], wide: 1.02, thick: 0.063, rows: [13], neck: [0.655, 0.62] as [number, number], head: [0.597, 0.752, 0.107, 0.185] as [number, number, number, number], eyes: [0.5875, 0.719, 0.05, 0.041] as [number, number, number, number], shelf: V(1.36, 0, -2.0), turn: -0.36, stand: 0.98, back: V(0.08, 0.06, -0.12), from: V(-0.12, 0.05, -0.25), fromLook: V(-1.0, 0.68, -4), lens: 0.62, pane: V(-1.05, 0.62, -3), out: V(-1.1, 0.72, -4.6), book: V(-0.183, 0, -0.63) },
  tall: { pre: 'p-', cut: 1077 / 1088, end: 1.5, chin: 0.463, person: 1.25, aim: [-0.1, -0.05], wide: 0.6, thick: 0.074, rows: [5, 4, 4], neck: [0.72, 0.548] as [number, number], head: [0.6, 0.655, 0.21, 0.15] as [number, number, number, number], eyes: [0.568, 0.608, 0.098, 0.028] as [number, number, number, number], shelf: V(0.98, 0.06, -2.3), turn: -0.42, stand: 1.12, back: V(0.02, 0.06, 0), from: V(-0.03, 0.05, -0.2), fromLook: V(-0.3, 0.62, -4), lens: 0.66, pane: V(-0.1, 0.75, -3), out: V(-0.1, 0.8, -4.6), book: V(0, 0.2, -0.86) },
};

type Tex = Record<string, THREE.Texture>;
async function load(names: string[], gl: THREE.WebGLRenderer) {
  const L = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), out: Tex = {}, raw = ['wood', 'cloth', 'quiet'];
  await Promise.all(names.map(async (n) => {
    const t = new THREE.Texture(await L.loadAsync(`/room/${n}.webp`)); t.flipY = false; t.colorSpace = raw.includes(n) ? THREE.NoColorSpace : THREE.SRGBColorSpace; if (n === 'wood' || n === 'cloth') t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy()); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.needsUpdate = true; gl.initTexture(t); out[n] = t;
  }));
  return out;
}

/** The drawing laid over its measured depth, so moving the camera moves near things more than far things. */
function relief(buf: ArrayBuffer) {
  const f = new Float32Array(buf), c = f[0], r = f[1], tx = f[2], ty = (tx * r) / c, g = new THREE.BufferGeometry(), P = new Float32Array(c * r * 3), U = new Float32Array(c * r * 2), I: number[] = [], D = new Float32Array(c * r);
  for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) { let m = Infinity; for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) m = Math.min(m, f[3 + Math.min(r - 1, Math.max(0, j + y)) * c + Math.min(c - 1, Math.max(0, i + x))]); const own = f[3 + j * c + i]; D[j * c + i] = own - m > own * 0.04 ? m : own; }
  for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) {
    const k = j * c + i, u = i / (c - 1), v = 1 - j / (r - 1), d = D[k]; P.set([(u * 2 - 1) * tx * d, (v * 2 - 1) * ty * d * (j === 0 ? 2.2 : 1), -d], k * 3); U.set([u, j === 0 ? 1 - 1 / (r - 1) : v], k * 2);
    if (i < c - 1 && j < r - 1) I.push(k, k + c, k + 1, k + 1, k + c, k + c + 1);
  }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setIndex(I); return { g, tx, ty };
}

function seeded(s: number) { return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

export function Room({ tall, onReady, onPick }: { tall: boolean; onReady: () => void; onPick: (i: number) => void }) {
  const { gl, size, camera, setDpr } = useThree(), S = tall ? SETS.tall : SETS.wide;
  const [set, setSet] = useState<{ tex: Tex; back: ReturnType<typeof relief> } | null>(null);
  const night = useMemo(() => ({ value: 0 }), []), at = useMemo(() => ({ value: 0 }), []), time = useMemo(() => ({ value: 0 }), []), head = useMemo(() => ({ value: null as unknown as THREE.Texture }), []), inv = useMemo(() => ({ value: new THREE.Matrix4() }), []);
  const live = useRef({ s: 0, v: 0, x: 0, y: 0, t: 0, face: 'side', mix: 1, blink: 6.5, turn: 0, frames: 0, slow: 0 }).current;

  useEffect(() => {
    let off = false; const p = S.pre;
    // first the pictures of the opening view, the rest while the camera is still on the sky
    Promise.all([load([`${p}plate`, `${p}me`, `${p}side`, 'sky', 'city', 'spines-small', 'wood', 'cloth', 'quiet', ...(p ? [`${p}more`] : [])], gl), fetch(`/room/${p}room.bin`).then((r) => r.arrayBuffer())]).then(([tex, b]) => { if (off) return; setSet({ tex, back: relief(b) });
      (async () => { for (const n of [`${p}mid`, `${p}shut`, `${p}half`, 'night', 'spines']) { Object.assign(tex, await load([n], gl)); await new Promise((r) => setTimeout(r, 60)); } })(); });
    return () => { off = true; };
  }, [S, gl]);
  useEffect(() => { if (set) { const id = requestAnimationFrame(() => { live.t = 0; room.ready = true; onReady(); }); return () => cancelAnimationFrame(id); } }, [set, onReady, live]);

  const scene = useMemo(() => {
    if (!set) return null; const { tex, back } = set, p = S.pre; head.value = tex[`${p}side`];
    const mats = { plate: paint(tex[`${p}plate`], night, { shelf: inv, bay: tall ? -S.wide / 2 - 0.03 : 99, at }), sky: skyPaint(tex.sky, tex.sky, night, time), town: townPaint(tex.city, night), me: personPaint(tex[`${p}me`], head, night, time, { neck: S.neck, head: S.head, chin: S.chin, from: 0, to: S.cut }) }, more = tex[`${p}more`] ? personPaint(tex[`${p}more`], head, night, time, { neck: S.neck, head: S.head, chin: S.chin, from: S.cut, to: S.end }) : null;

    // shelf
    const shelf = new THREE.Group(); shelf.position.copy(S.shelf); shelf.rotation.y = S.turn; shelf.updateMatrixWorld(); inv.value.copy(shelf.matrixWorld).invert();
    const from = { wood: tex.wood, cloth: tex.cloth, quiet: tex.quiet }, spines = { value: tex['spines-small'] }, wood = cel({ color: '#6b5148', skin: 'along', from, night, shelf: inv }), post = cel({ color: '#6b5148', skin: 'up', from, night, shelf: inv }), dark = cel({ color: '#4a3b3b', skin: 'back', from, night, shelf: inv }), ink = new THREE.LineBasicMaterial({ color: '#14121a' });
    const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => { const g = new THREE.BoxGeometry(w, h, d), o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), ink)); shelf.add(o); };
    const IN = S.wide, PITCH = ROW.pitch, rows = [-4, -3, -2, -1, 0, 1, 2, 3, 4], floor = ROW.floor;
    for (const r of rows) box(IN, ROW.board, 0.25, 0, floor - ROW.board / 2 + r * PITCH, -0.125, wood);
    box(0.03, PITCH * 9, 0.26, -IN / 2 - 0.015, 0.06, -0.125, post); box(0.03, PITCH * 9, 0.26, IN / 2 + 0.015, 0.06, -0.125, post); box(IN, PITCH * 9, 0.01, 0, 0.06, -0.25, dark);

    const wall = new THREE.Mesh(new THREE.PlaneGeometry(5, 7), cel({ color: '#7d8496', skin: 'wall', from, night, shelf: inv })); wall.position.set(IN / 2 + 2.3, 0, -0.262); shelf.add(wall);

    // quiet books on the other rows
    const top = (S.rows.length - 1) / 2, rnd = seeded(77), hues = ['#d9d3c7', '#c8c3bb', '#8f2a30', '#34415f', '#b9b3ae', '#5d6a80', '#e2dccf', '#6b2c33', '#9aa3ad', '#2b3044'], spots: [number, number, number, number, number, string][] = [];
    for (const r of rows) { let x = -IN / 2 + 0.006, hue = 0, left = 0; const own = S.rows[top - r]; if (own) x = S.rows.length === 1 ? 1e9 : -IN / 2 + 0.012 + own * (S.thick + 0.0025) + 0.004; while (x < IN / 2 - 0.05) { if (left-- <= 0) { hue = Math.floor(rnd() * hues.length); left = 2 + Math.floor(rnd() * 6); } const w = 0.03 + rnd() * 0.012; if (rnd() > 0.965) { x += 0.05; continue; } const h = 0.235 + (hue % 4) * 0.011; spots.push([x + w / 2, floor + r * PITCH + h / 2, w, h, 0.17 + (hue % 3) * 0.008, hues[hue]]); x += w + 0.0012; } }
    // a few lying flat at the end of the row
    const own = spots.length; if (!tall) for (let k = 0; k < 3; k++) spots.push([IN / 2 - 0.09 - k * 0.004, floor + 0.017 + k * 0.034, 0.17, 0.034, 0.2, ['#34415f', '#d9d3c7', '#8f2a30'][k]]);
    // all quiet books are one draw call: colour and foil design travel with each copy. The first 16 designs carry the names of my tools; the upper rows lie behind the menu, so they get no names and nothing in the middle
    const one = new THREE.BoxGeometry(1, 1, 1), M = new THREE.Matrix4(), rc = seeded(31), C3 = new THREE.Color(), book = new Float32Array(spots.length * 4), im = new THREE.InstancedMesh(one, cel({ skin: 'quiet', from, night, shelf: inv }), spots.length); let name = 3, design = 0, was = '';
    spots.forEach(([x, y, w, h, d, hue], i) => { if (hue !== was) { was = hue; design = Math.floor(rc() * 16); design = 16 + (y < PITCH / 2 ? design : [0, 1, 6, 8, 12, 13, 14, 15][design >> 1]); } const flat = i >= own; C3.set(hue).multiplyScalar(0.93 + rc() * 0.13).toArray(book, i * 4); book[i * 4 + 3] = flat || (rc() > 0.5 && y < PITCH / 2) ? (name = (name + 5) % 16) : design;
      im.setMatrixAt(i, flat ? M.makeRotationZ(Math.PI / 2).scale(new THREE.Vector3(h, w, d)).setPosition(x, y, -0.022 - d / 2) : M.makeScale(w, h, d).setPosition(x, y, -0.022 - d / 2)); });
    one.setAttribute('aBook', new THREE.InstancedBufferAttribute(book, 4)); im.frustumCulled = false; shelf.add(im);
    const e = new THREE.EdgesGeometry(one).attributes.position.array, L = new Float32Array(spots.length * e.length); spots.forEach(([x, y, w, h, d], i) => { for (let k = 0; k < e.length; k += 3) L.set([x + e[k] * w, y + e[k + 1] * h, -0.022 - d / 2 + e[k + 2] * d], i * e.length + k); });
    const lines = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(L, 3)), ink); lines.frustumCulled = false; shelf.add(lines);

    // one volume per website, all the same size
    const n = WORK.length, T = S.thick, gap = 0.0025, first = S.rows.map((_, r) => S.rows.slice(0, r).reduce((a, b) => a + b, 0));
    const rowOf = WORK.map((_, i) => first.findLastIndex((f) => i >= f)), books = WORK.map((w, i) => { const r = rowOf[i], b = new Volume(i, n, V(-IN / 2 + 0.012 + T / 2 + (i - first[r]) * (T + gap), (top - r) * PITCH, 0), T, w.colour, spines, { night, shelf: inv, from }, ink); shelf.add(b.g); return b; });
    // dust in the evening light
    const D = 90, dust = new Float32Array(D * 3), rd = seeded(5); for (let i = 0; i < D; i++) dust.set([rd() * 3 - 1.4, rd() * 1.6 - 0.8, -0.8 - rd() * 1.8], i * 3);
    const motes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(dust, 3)), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: time, uNight: night },
      vertexShader: 'uniform float uTime; varying float a; void main() { vec3 p = position; float s = p.x * 17. + p.y * 9.; p += vec3(sin(uTime * .11 + s) * .12, mod(p.y + uTime * .008 + .8, 1.6) - .8 - p.y, cos(uTime * .09 + s) * .1); a = .5 + .5 * sin(uTime * .8 + s * 3.); vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = 5.5 / -v.z; }',
      fragmentShader: 'uniform float uNight; varying float a; void main() { float d = length(gl_PointCoord - .5); gl_FragColor = vec4(vec3(1., .82, .55) * smoothstep(.5, .1, d) * a * .5 * (1. - uNight), 1.); }' })); motes.frustumCulled = false;
    // ink lines and dust must never catch the pointer, only the solid books do
    for (const o of [shelf, motes]) o.traverse((c) => { if (c instanceof THREE.LineSegments || c instanceof THREE.Points) c.raycast = () => {}; });
    return { mats, more, shelf, books, rowOf, motes, ink, spines };
  }, [set, S, tall, night, at, time, head, inv]);

  // covers and spreads are fetched one by one while the visitor walks to the shelf, or at once when a volume is touched
  const fetchBook = useCallback((i: number) => {
    const b = scene?.books[i]; if (!b || b.loaded) return Promise.resolve(); b.loaded = true; const slug = WORK[i].slug;
    return load([`books/${slug}-cover`, `books/${slug}-pages`], gl).then((t) => b.dress(t[`books/${slug}-cover`], t[`books/${slug}-pages`]));
  }, [scene, set, gl]);
  useEffect(() => {
    if (!scene) return; let off = false;
    (async () => { while (!off && !set!.tex.night) await new Promise((r) => setTimeout(r, 100)); if (off) return; await fetchBook(0); gl.compile(scene.shelf, camera); while (!off && live.s < 0.12) await new Promise((r) => setTimeout(r, 300)); if (!tall) for (let i = 1; i < WORK.length && !off; i++) { await fetchBook(i); await new Promise((r) => setTimeout(r, 120)); } })();
    return () => { off = true; };
  }, [scene, fetchBook, gl, camera, tall, live]);

  const path = useMemo(() => {
    const n = V(Math.sin(S.turn), 0, Math.cos(S.turn)), side = V(Math.cos(S.turn), 0, -Math.sin(S.turn)), look = S.shelf.clone().addScaledVector(side, S.aim[0]).add(V(0, S.aim[1], 0)), at = look.clone().addScaledVector(n, S.stand);
    const out = new THREE.CatmullRomCurve3([at, S.back, V(S.pane.x * 0.55, S.pane.y * 0.95, -1.35), S.pane.clone(), S.out.clone()], false, 'centripetal');
    return { at, look, out, away: S.out.clone().add(V(0, -0.12, -6)) };
  }, [S]);
  const tmp = useMemo(() => ({ p: V(0, 0, 0), l: V(0, 0, 0), q: new THREE.Quaternion(), q2: new THREE.Quaternion(), m: new THREE.Matrix4(), e: new THREE.Euler(), v: V(0, 0, 0), up: V(0, 1, 0), right: V(1, 0, 0), top: V(0, 1, 0) }), []);

  useFrame((_, raw) => {
    if (!scene || !set) return;
    // a device that cannot keep up gets fewer pixels, never a slower story
    if (live.t > 1 && raw < 0.3) { live.frames++; live.slow += raw; if (live.frames === 50) { const px = gl.getPixelRatio(); if (live.slow / 50 > 0.021 && px > 1) setDpr(Math.max(1, px - 0.35)); live.frames = live.slow = 0; } }
    const dt = Math.min(raw, 0.05), damp = (k: number) => (room.still ? 1 : 1 - Math.exp(-dt * k)); live.t += dt; time.value = room.still ? 3 : live.t;
    if (room.still) live.s = room.scroll; else for (let q = 0; q < 2; q++) { live.v += (30 * (room.scroll - live.s) - 11 * live.v) * dt * 0.5; live.s += live.v * dt * 0.5; } live.x += (room.x - live.x) * damp(2); live.y += (room.y - live.y) * damp(2); const s = live.s, cam = camera as THREE.PerspectiveCamera;
    const { tx, ty } = set.back, aspect = size.width / size.height, a = room.still ? 1 : ease(live.t / 5.2), zoom = 0.955 * (S.lens + (1 - S.lens) * a); cam.fov = (Math.atan(Math.min(ty, tx / aspect) * zoom) * 360) / Math.PI;

    // camera: pull back from the window on arrival, walk to the shelf, then out through the window
    const k1 = ease(span(s, CUE.shelfFrom, CUE.shelf)), k2 = ease(span(s, CUE.shelfTo, CUE.window)); const { p, l } = tmp;
    p.copy(S.from).multiplyScalar(1 - a); l.copy(S.fromLook).lerp(V(0, 0, -4), a);
    if (k1 > 0) { const w = ease(span(s, CUE.shelfFrom + 0.05, CUE.shelf)); p.lerp(path.at, w); p.x += Math.sin(w * Math.PI) * 0.16; p.z += Math.sin(w * Math.PI) * 0.1; l.lerp(path.look, ease(span(s, CUE.shelfFrom, CUE.shelf - 0.1))); }
    if (k2 > 0) { path.out.getPoint(k2, p); l.copy(path.look).lerp(path.away, ease(Math.min(1, k2 * 1.7))); l.y += Math.sin(Math.min(1, k2 * 1.05) * Math.PI) ** 2 * (tall ? 0.95 : 0.8); }
    tmp.m.lookAt(p, l, tmp.up); cam.quaternion.setFromRotationMatrix(tmp.m); const sway = room.still ? 0 : 1; p.x += live.x * 0.035 * sway + Math.sin(live.t * 0.31) * 0.004 * sway; p.y += live.y * 0.02 * sway + Math.sin(live.t * 0.43) * 0.003 * sway; cam.position.copy(p); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    at.value = ease(span(s, 0.24, 0.32)) * (1 - ease(span(s, CUE.shelfTo + 0.02, CUE.shelfTo + 0.09)));
    night.value = ease(span(s, CUE.shelfTo + 0.06, CUE.window));

    // drawn frames: looks at the screens, turns round on a blink, then blinks now and then
    const T = set.tex, P = S.pre, t = live.t; let face = 'me';
    if (T.night && scene.mats.sky.uniforms.b.value !== T.night) { T.night.wrapS = THREE.MirroredRepeatWrapping; T.night.needsUpdate = true; scene.mats.sky.uniforms.b.value = T.night; }
    if (T.spines) scene.spines.value = T.spines;
    if (!live.turn && t > 3.5 && T[`${P}half`]) { live.turn = t; live.blink = t + 3; } const q = live.turn ? t - live.turn : -1;
    if (!room.still) { if (q < 0) face = 'side'; else if (q < 0.17) face = 'mid'; else if (q < 0.33) face = 'shut'; else if (q < 0.45) face = 'half'; else { if (t > live.blink + 0.3) live.blink = t + 2.4 + ((t * 7.3) % 3.4); const b = t - live.blink; if (b > 0) face = b < 0.07 ? 'half' : b < 0.19 ? 'shut' : 'half'; } }

    const mu = scene.mats.me.uniforms; if (face !== live.face) { mu.headPrev.value = head.value; mu.uHeadB.value.copy(mu.uHead.value); mu.uEyesB.value = mu.uEyes.value; live.face = face; live.mix = 0; }
    live.mix = room.still ? 1 : Math.min(1, live.mix + dt / 0.11); mu.uMix.value = live.mix * live.mix * (3 - 2 * live.mix);
    head.value = T[`${P}${face}`]; const r = face === 'half' || face === 'shut' ? S.eyes : S.head; mu.uHead.value.set(...r); mu.uEyes.value = r === S.eyes ? 1 : 0;

    DIM.value += ((room.picked >= 0 ? 1 : 0) - DIM.value) * damp(2.2);
    // only one volume is ever off the shelf: the next one waits until the last is back. The chosen one floats in front of the camera; its neighbours lean into the gap and are pushed upright when it comes back
    const { books, rowOf, shelf } = scene, u = tmp; u.v.copy(S.book); if (!room.still) u.v.y += Math.sin(live.t * 0.9) * 0.0022; u.v.applyMatrix4(cam.matrixWorld); shelf.worldToLocal(u.v);
    u.q.copy(shelf.quaternion).invert().multiply(cam.quaternion); u.right.set(1, 0, 0).applyQuaternion(u.q); u.top.set(0, 1, 0).applyQuaternion(u.q); u.q2.setFromEuler(u.e.set(0.02 - live.y * 0.05 * sway, -Math.PI / 2 + live.x * 0.09 * sway, 0)); u.q2.premultiply(u.q);
    if (room.picked >= 0) { fetchBook(room.picked); if (tall && books[room.picked].fly.x > 0.9) { fetchBook((room.picked + 1) % books.length); fetchBook((room.picked + books.length - 1) % books.length); } } else if (room.hover >= 0) fetchBook(room.hover);
    for (let i = 0; i < books.length; i++) {
      const free = (k: number) => k >= 0 && k < books.length && rowOf[k] === rowOf[i] && books[k].slide.x > 0.55, on = room.picked === i && books[i].sheets.length > 0 && !books.some((b, k) => k !== i && b.out), hurry = room.picked >= 0 && room.picked !== i && books[i].away ? 1.55 + 0.75 * (1 - Math.min(1, books[i].fly.x / 0.6)) : 1, lean = books[i].away ? 0 : free(i - 1) ? 0.085 : free(i + 1) ? -0.085 : 0;
      const hit = books[i].step(dt * hurry, on, room.hover === i && room.picked < 0, room.still, lean, u.v, u.q2, u.right, u.top);
      if (hit > 0.25) for (const k of [i - 1, i + 1]) if (books[k] && rowOf[k] === rowOf[i]) books[k].lean.v += (k < i ? 1 : -1) * Math.min(1, hit) * 0.5;
    }
  }, 0);

  if (!scene || !set) return null; const { back } = set, d = S.person, w = back.tx * d * 2, h = back.ty * d * 2;
  return (
    <>
      <mesh material={scene.mats.sky} position={[0, 7.5, -42]} renderOrder={-5}><planeGeometry args={[110, 46]} /></mesh>
      <mesh material={scene.mats.town} position={[-1, tall ? -1.1 : -0.55, -17]} renderOrder={-4}><planeGeometry args={[34, 34 * (832 / 1920)]} /></mesh>
      <mesh geometry={back.g} material={scene.mats.plate} renderOrder={-3} />
      <mesh material={scene.mats.me} position={[(S.cut - 1) * w / 2, 0, -d]} renderOrder={2}><planeGeometry args={[w * S.cut, h]} /></mesh>
      {scene.more && <mesh material={scene.more} position={[((S.cut + S.end - 1) * w) / 2, 0, -d]} renderOrder={2}><planeGeometry args={[w * (S.end - S.cut), h]} /></mesh>}
      <primitive object={scene.motes} renderOrder={1} />
      <primitive object={scene.shelf}
        onPointerMove={(e: { stopPropagation(): void; object: THREE.Object3D }) => { e.stopPropagation(); const i = e.object.userData.book ?? -1; const ok = i >= 0 && live.s > CUE.shelf - 0.12 && live.s < CUE.shelfTo + 0.05; room.hover = ok ? i : -1; gl.domElement.style.cursor = ok ? 'pointer' : ''; }}
        onPointerOut={() => { room.hover = -1; gl.domElement.style.cursor = ''; }}
        onClick={(e: { stopPropagation(): void; object: THREE.Object3D; delta: number }) => { e.stopPropagation(); const i = e.object.userData.book; if (i !== undefined && e.delta < 8 && live.s > CUE.shelf - 0.12 && live.s < CUE.shelfTo + 0.05) onPick(i); }} />
    </>
  );
}
