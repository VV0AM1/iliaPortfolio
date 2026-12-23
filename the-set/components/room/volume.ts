import * as THREE from 'three';
import { cel, leaf, type Surfaces } from './paint';

/** One book: hard cover on a hinge, a block of paper, and loose sheets that bend as they fall open. Everything moves on springs, so it can be interrupted at any point. */
export const BOOK = { h: 0.27, w: 0.18 };
const C = 0.003, SHEETS = 6, PW = BOOK.w - 0.007, PH = BOOK.h - 0.008, FLAT = 2.68, WIDE = 3.05, CURL = 1.17; // CURL: more than this and the open page sinks into its own cover
type Val = { value: number };
type Shared = { night: Val; shelf: { value: THREE.Matrix4 }; from: Surfaces };

export class Spring {
  x = 0; v = 0;
  constructor(public k: number, public c: number) {}
  to(t: number, dt: number) { this.v += (this.k * (t - this.x) - this.c * this.v) * dt; this.x += this.v * dt; return this.x; }
  /** a hard stop: gives back a little of the speed. Returns how hard it hit. */
  stop(min: number, max: number, bounce: number) { const o = this.x < min ? min : this.x > max ? max : null; if (o === null) return 0; const hit = Math.abs(this.v); this.x = o; this.v *= -bounce; return hit; }
  set(x: number) { this.x = x; this.v = 0; }
}

/** Neighbouring faces that share a material become one draw call. */
function pack(geo: THREE.BufferGeometry, mats: THREE.Material[]) {
  const was = geo.groups.map((g) => ({ ...g })), out: THREE.Material[] = []; geo.clearGroups(); let from = 0; mats.forEach((m, k) => { if (m !== mats[k + 1]) { geo.addGroup(was[from].start, was[k].start + was[k].count - was[from].start, out.length); out.push(m); from = k + 1; } }); return out;
}
/** The back of a bound book is slightly round: the middle of the spine stands out a few millimetres. */
function roundSpine(T: number, i: number, n: number) {
  const g = new THREE.BoxGeometry(T, BOOK.h, C, 10, 1, 1), p = g.attributes.position, uv = g.attributes.uv; for (let k = 0; k < p.count; k++) if (p.getZ(k) > 0) p.setZ(k, C / 2 + 0.0052 * (1 - (2 * p.getX(k) / T) ** 2));
  const f = g.groups[4], seen = new Set<number>(); for (let k = f.start; k < f.start + f.count; k++) seen.add(g.index!.getX(k)); for (const k of seen) uv.setX(k, (i + uv.getX(k)) / n); return g;
}
const PLAIN = new THREE.PlaneGeometry(PW, PH, 22, 1).translate(PW / 2, 0, 0);
type Sheet = { mesh: THREE.Mesh; mat: THREE.ShaderMaterial; root: Spring; tip: Spring };

export class Volume {
  g = new THREE.Group(); hinge = new THREE.Group(); lift: Val = { value: 0 }; sheets: Sheet[] = []; right: Sheet | null = null; front: THREE.Mesh; loaded = false;
  hover = new Spring(120, 15); slide = new Spring(52, 12.5); fly = new Spring(15, 7.4); cover = new Spring(17, 6.4); lean = new Spring(70, 9);
  private tint: THREE.ShaderMaterial; private dark: THREE.ShaderMaterial;
  constructor(public i: number, n: number, public home: THREE.Vector3, private T: number, colour: string, spines: { value: THREE.Texture }, private env: Shared, private ink: THREE.LineBasicMaterial) {
    const o = { ...env, lift: this.lift }, { g, hinge } = this, skin = cel({ map: spines, skin: 'cloth', ...o }), tint = (this.tint = cel({ color: colour, skin: 'cloth', ...o })), dark = (this.dark = cel({ color: new THREE.Color(colour).multiplyScalar(0.62).getStyle(), skin: 'cloth', ...o })), paper = cel({ color: '#f1ece1', ...o }), cut = cel({ color: '#ece6da', edge: true, ...o }), red = cel({ color: '#a8262f', ...o });
    const lines: number[] = [], add = (geo: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x: number, y: number, z: number, to: THREE.Object3D = g) => { const q = new THREE.Mesh(geo, Array.isArray(m) ? pack(geo, m) : m), e = new THREE.EdgesGeometry(geo, 30); q.position.set(x, y, z); if (to === g) { const a = e.attributes.position.array; for (let k = 0; k < a.length; k += 3) lines.push(a[k] + x, a[k + 1] + y, a[k + 2] + z); } else q.add(new THREE.LineSegments(e, ink)); q.userData.book = i; to.add(q); return q; };
    add(roundSpine(T, i, n), [tint, tint, tint, tint, skin, dark], 0, 0, -C / 2);
    const loose = 0.001 * SHEETS, bt = T - C * 2 - loose; add(new THREE.BoxGeometry(bt, PH, PW), [paper, paper, cut, cut, paper, cut], -loose / 2, 0, -C - PW / 2);
    for (const s of [1, -1]) add(new THREE.BoxGeometry(bt, 0.0035, 0.0035), red, -loose / 2, s * (PH / 2 + 0.0004), -C - 0.002);
    add(new THREE.BoxGeometry(C, BOOK.h, BOOK.w), [dark, tint, tint, tint, tint, tint], -T / 2 + C / 2, 0, -C - BOOK.w / 2);
    hinge.position.set(T / 2 - C / 2, 0, -C); g.add(hinge); this.front = add(new THREE.BoxGeometry(C, BOOK.h, BOOK.w), [tint, dark, tint, tint, tint, tint], 0, 0, -BOOK.w / 2, hinge);
    g.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lines, 3)), ink)); g.position.copy(home);
  }

  /** the printed cover, the opened spread, and the ink pages that flutter past */
  dress(cover: THREE.Texture, spread: THREE.Texture) {
    (this.front.material as THREE.Material[])[0] = cel({ map: { value: cover }, sheen: true, ...this.env, lift: this.lift });
    const mk = (f: boolean, b: boolean) => { const mat = leaf(cover, spread, f, b, { ...this.env, lift: this.lift }), mesh = new THREE.Mesh(PLAIN, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.raycast = () => {}; this.g.add(mesh); return { mesh, mat, root: new Spring(34, 7.6), tip: new Spring(95, 8.5) }; };
    this.sheets = Array.from({ length: SHEETS }, (_, k) => mk(true, k < SHEETS - 1)); this.right = mk(false, true);
  }

  /** still in the way of another volume: true until it is upright in its own gap and mostly pushed in */
  get out() { return this.slide.x > 0.42 || this.fly.x > 0.03; }
  get away() { return this.slide.x > 0.004 || this.fly.x > 0.004; }

  /** `at`/`turn`: where an opened book floats, in shelf space. Returns the force of a landing back on the shelf. */
  step(dt: number, on: boolean, near: boolean, still: boolean, lean: number, at: THREE.Vector3, turn: THREE.Quaternion, right: THREE.Vector3, up: THREE.Vector3) {
    const { slide, fly, cover, hover, sheets, g, T } = this, last = sheets[SHEETS - 1]; let hit = 0;
    if (still) { slide.set(+on); fly.set(+on); cover.set(on ? WIDE : 0); hover.set(0); this.lean.set(0); sheets.forEach((s) => { s.root.set(on ? FLAT : 0); s.tip.set(on ? FLAT * CURL : 0); }); }
    else for (let q = 0; q < 2; q++) { const h = dt / 2, shut = cover.x < 0.12;
      hover.to(near && !on ? 1 : 0, h); this.lean.to(lean, h);
      slide.to(on || fly.x > 0.1 ? 1 : 0, h); hit = Math.max(hit, slide.stop(0, 2, 0.24)); fly.to(on ? (slide.x > 0.72 ? 1 : 0) : shut ? 0 : 1, h); fly.stop(0, 2, 0);
      cover.to(on ? (fly.x > 0.5 ? WIDE : 0) : !last || sheets[0].root.x < 1.75 ? 0 : WIDE, h); cover.stop(0, WIDE, 0.2);
      sheets.forEach((s, k) => { const go = on ? cover.x > 1 + k * 0.24 && (k === 0 || sheets[k - 1].root.x > 0.42) : !(k === SHEETS - 1 || sheets[k + 1].root.x < 2.35);
        s.root.to(go ? FLAT : 0, h); s.root.stop(0, Math.min(FLAT + 0.05, Math.max(0.02, cover.x - 0.1)), 0.12); s.tip.to(s.root.x * CURL, h); s.tip.stop(-0.05, Math.max(0.02, cover.x + 0.14), 0.15);
        // paper is solid: a sheet never gets ahead of the one it lies on
        const u = sheets[k - 1]; if (u) for (const [m, n] of [[s.root, u.root], [s.tip, u.tip]]) if (m.x > n.x) { m.x = n.x; m.v = Math.min(m.v, n.v); } });
    }
    // on the shelf: leaning into a neighbour's gap, or tipped out by the head of the spine
    const l = this.lean.x, tip = hover.x * 0.13 * (1 - Math.min(1, fly.x)) + Math.min(1, Math.max(0, slide.x)) * (1 - Math.min(1, slide.x)) * 0.34, H = BOOK.h / 2, f = fly.x, open = Math.min(1, cover.x / WIDE);
    P.set(this.home.x - Math.sin(l) * H, this.home.y + (Math.cos(l) - 1) * H + Math.abs(Math.sin(l)) * T * 0.5, this.home.z + slide.x * 0.235 + Math.sin(tip) * H);
    E.set(tip, 0, l); Q.setFromEuler(E);
    if (f > 0.0005) { V.copy(at).addScaledVector(right, -BOOK.w * 0.5 * (1 - open)).addScaledVector(up, Math.sin(Math.min(1, f) * Math.PI) * 0.035); P.lerp(V, f); Q.slerp(turn, Math.min(1, f)); E.set(0, cover.v * 0.018, -fly.v * 0.05); Q.multiply(Q2.setFromEuler(E)); }
    g.position.copy(P); g.quaternion.copy(Q); this.hinge.rotation.y = -cover.x; this.lift.value = Math.max(hover.x * 0.3, Math.min(1, f * 1.2));
    const show = cover.x > 0.01; for (const [k, s] of sheets.entries()) { s.mesh.visible = show; const t = s.root.x / Math.PI; s.mesh.position.set(T / 2 - C - 0.0008 - k * 0.0009 * (1 - t) + k * 0.0012 * t, 0, -C); s.mat.uniforms.uRoot.value = s.root.x; s.mat.uniforms.uTip.value = s.tip.x; }
    if (this.right) { const r = this.right, w = Math.min(1, Math.max(0, (cover.x - 0.6) / 2)); r.mesh.visible = show; r.mesh.position.set(T / 2 - C - 0.0009 * SHEETS - 0.0002, 0, -C); r.mat.uniforms.uRoot.value = 0.42 * w; r.mat.uniforms.uTip.value = -0.045 * w; }
    return hit;
  }
}
const P = new THREE.Vector3(), V = new THREE.Vector3(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E = new THREE.Euler();
