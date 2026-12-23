import * as THREE from 'three';

/**
 * The sent letter. A sheet of paper lies exactly over the form, folds along the real creases of a paper plane and flies
 * away over the city. One unit is one pixel on the plane of the page.
 */
const DEPTH = 5600, FOLD = 1.55, TIME = 4.4;
const ease = (t: number, a: number, b: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * k * (k * (6 * k - 15) + 10); };

type Piece = { points: [number, number][]; flap: boolean; wing: boolean };
type Fold = { corner: number; body: number; wing: number };

/** One half of the sheet, cut along its creases. x runs from the middle to the right edge, y from the bottom up. */
function half(w: number, h: number) {
  const k = w * 0.34, q = (k * w) / h, nose: [number, number] = [0, h], side: [number, number] = [w, h - w], turn: [number, number] = [w, h - q];
  const pieces: Piece[] = [
    { points: [[0, 0], [k, 0], nose], flap: false, wing: false }, { points: [[k, 0], [w, 0], side, nose], flap: false, wing: true },
    { points: [nose, turn, [w, h]], flap: true, wing: false }, { points: [nose, side, turn], flap: true, wing: true },
  ];
  const at = new THREE.Vector3(0, h, 0), corner = new THREE.Vector3(1, -1, 0).normalize(), crease = new THREE.Vector3(k, -h, 0).normalize(), v = new THREE.Vector3();
  const bend = ([x, y]: [number, number], { flap, wing }: Piece, f: Fold, mirror: number) => {
    v.set(x, y, 0).sub(at); if (flap) { v.applyAxisAngle(corner, f.corner * Math.PI * 0.99); v.z += f.corner * 1.2; }
    if (wing) v.applyAxisAngle(crease, -f.wing); v.add(at);
    const c = Math.cos(f.body), s = Math.sin(f.body), X = v.x * c - v.z * s, Z = v.x * s + v.z * c; return v.set(X * mirror, v.y - h / 2, Z);
  };
  return { pieces, bend };
}

/** The page as it was written: paper, greeting, message, name and address, drawn where the form shows them. */
function print(el: HTMLElement, box: DOMRect) {
  const s = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'), g = c.getContext('2d')!; c.width = Math.round(box.width * s); c.height = Math.round(box.height * s); g.scale(s, s);
  g.fillStyle = getComputedStyle(el).backgroundColor; g.fillRect(0, 0, box.width, box.height); g.textBaseline = 'middle';
  for (const n of el.querySelectorAll<HTMLElement>('[data-ink]')) {
    const r = n.getBoundingClientRect(), css = getComputedStyle(n), x = r.left - box.left + parseFloat(css.paddingLeft), y = r.top - box.top, line = parseFloat(css.lineHeight) || 24, width = r.width - parseFloat(css.paddingLeft) - parseFloat(css.paddingRight);
    if (n instanceof HTMLImageElement) { if (n.complete && n.naturalWidth) g.drawImage(n, r.left - box.left, y, r.width, r.height); continue; }
    g.fillStyle = css.color; g.font = `${css.fontWeight} ${css.fontSize} ${css.fontFamily}`;
    const words = n instanceof HTMLInputElement || n instanceof HTMLTextAreaElement ? n.value : n.textContent ?? '';
    if (n.dataset.ink === 'box') { // a button or a choice: its frame, its fill and its word in the middle
      const left = r.left - box.left; g.save(); g.globalAlpha = Number(css.opacity); if (css.backgroundColor !== 'rgba(0, 0, 0, 0)') { g.fillStyle = css.backgroundColor; g.fillRect(left, y, r.width, r.height); } else { g.strokeStyle = css.color; g.lineWidth = 2; g.strokeRect(left + 1, y + 1, r.width - 2, r.height - 2); }
      g.fillStyle = css.color; g.textAlign = 'center'; g.fillText(words, left + r.width / 2, y + r.height / 2); g.restore(); continue;
    }
    if (n.tagName !== 'TEXTAREA') { g.fillText(words, x, y + r.height / 2, width); if (n.tagName === 'INPUT') g.fillRect(r.left - box.left, y + r.height - 2, r.width, 2); continue; }
    g.save(); g.beginPath(); g.rect(x, y, width, r.height); g.clip(); g.globalAlpha = 0.22; for (let k = line; k <= r.height; k += line) g.fillRect(x, y + k - 1, width, 1); g.globalAlpha = 1;
    let row = y + line / 2 - n.scrollTop; const put = (t: string) => { g.fillText(t, x, row); row += line; };
    for (const part of words.split('\n')) { let now = ''; for (const word of part.split(' ')) { const next = now ? `${now} ${word}` : word; if (now && g.measureText(next).width > width) { put(now); now = word; } else now = next; } put(now); }
    g.restore();
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map;
}

/** `onStart`: the sheet now covers the form. `onAway`: it has taken off. Resolves when it is out of sight. */
export function fly(el: HTMLElement, onStart: () => void, onAway: () => void) {
  const box = el.getBoundingClientRect(), W = window.innerWidth, H = window.innerHeight, w = box.width / 2, h = box.height, wide = W > H;
  const canvas = document.createElement('canvas'); canvas.className = 'flight'; canvas.setAttribute('aria-hidden', 'true');
  const gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true }); gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(W, H, false);
  const fov = 34, far = H / 2 / Math.tan((fov * Math.PI) / 360), camera = new THREE.PerspectiveCamera(fov, W / H, 60, DEPTH + far + 500); camera.position.z = far;

  const { pieces, bend } = half(w, h), map = print(el, box), scene = new THREE.Scene(), body = new THREE.Group(); scene.add(body);
  const corners: { p: [number, number]; piece: Piece; mirror: number }[] = [], uv: number[] = [];
  for (const mirror of [1, -1]) for (const piece of pieces) for (let k = 1; k < piece.points.length - 1; k++) {
    const three = [piece.points[0], piece.points[k], piece.points[k + 1]]; if (mirror < 0) three.reverse();
    for (const p of three) { corners.push({ p, piece, mirror }); uv.push(0.5 + (p[0] * mirror) / box.width, p[1] / h); }
  }
  const spot = new Float32Array(corners.length * 3), shade = new Float32Array(corners.length * 3), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(spot, 3)); geo.setAttribute('color', new THREE.BufferAttribute(shade, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const paper = { vertexColors: true, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }, front = new THREE.MeshBasicMaterial({ ...paper, map }), rear = new THREE.MeshBasicMaterial({ ...paper, color: getComputedStyle(el).backgroundColor, side: THREE.BackSide });
  body.add(new THREE.Mesh(geo, front), new THREE.Mesh(geo, rear));

  // ink: the outline is always there, a crease appears as it is folded
  const ends = (crease: boolean) => [1, -1].flatMap((mirror) => pieces.flatMap((piece) => piece.points.flatMap((a, k) => {
    const b = piece.points[(k + 1) % piece.points.length], isCrease = a[0] === 0 && a[1] === h && !(b[1] === h) || b[0] === 0 && b[1] === h && !(a[1] === h), inner = (piece.flap && !piece.wing && a[1] !== h && b[1] !== h && a[0] !== b[0]);
    return isCrease === crease && !inner ? [{ p: a, piece, mirror }, { p: b, piece, mirror }] : [];
  })));
  const pens = [ends(false), ends(true)].map((list) => { const g = new THREE.BufferGeometry(), pos = new THREE.BufferAttribute(new Float32Array(list.length * 3), 3); g.setAttribute('position', pos); const ink = new THREE.LineBasicMaterial({ color: '#15131b', transparent: true }); body.add(new THREE.LineSegments(g, ink)); return { list, pos, ink }; });
  body.traverse((o) => { o.frustumCulled = false; });

  const X = box.left + box.width / 2 - W / 2, Y = H / 2 - (box.top + h / 2), grow = (z: number) => (far - z) / far, z1 = -DEPTH * 0.16, z2 = -DEPTH * 0.55;
  const start = new THREE.Vector3(X, Y, 0), path = new THREE.CubicBezierCurve3(start, new THREE.Vector3(X * 0.9, Y + H * 0.02, z1), new THREE.Vector3((wide ? -0.1 : 0.2) * W * grow(z2), 0.3 * H * grow(z2), z2), new THREE.Vector3((wide ? 0.07 : -0.14) * W * grow(-DEPTH), 0.4 * H * grow(-DEPTH), -DEPTH));
  const small = Math.min(1, 300 / h), way = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3(), flat = new THREE.Quaternion(), aim = new THREE.Quaternion(), lift = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.55, 0.3, 0.2)), roll = new THREE.Quaternion(), forward = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), light = new THREE.Vector3(-0.35, 0.62, 0.7).normalize();

  const pose = (t: number) => {
    const f: Fold = { corner: ease(t, 0.1, 0.72), body: ease(t, 0.6, 1.15) * 1.36, wing: ease(t, 0.98, FOLD) * 1.24 }, k = Math.min(1, Math.max(0, (t - FOLD + 0.1) / (TIME - FOLD))), go = k * k * (1.9 - 0.9 * k);
    path.getPoint(go, body.position); body.position.x -= Math.sign(X) * ease(t, 0.2, 1.2) * (1 - go) * 40; body.position.y += ease(t, 0, 0.5) * 14 - Math.sin(ease(t, FOLD - 0.35, FOLD + 0.35) * Math.PI) * 16;
    path.getTangent(Math.max(0.02, go), way); up.set(-way.x * 1.5, 1, 0).normalize(); right.crossVectors(way, up).normalize(); up.crossVectors(right, way); aim.setFromRotationMatrix(m.makeBasis(right, way, up));
    body.quaternion.copy(flat).slerp(lift, ease(t, 0.15, 1.2)).slerp(aim, ease(t, FOLD - 0.4, FOLD + 0.75)).multiply(roll.setFromAxisAngle(forward, Math.sin(k * 7) * 0.22 * (1 - k)));
    body.scale.setScalar(1 + (small - 1) * ease(t, 0.25, FOLD + 0.1)); body.updateMatrixWorld();
    corners.forEach(({ p, piece, mirror }, n) => bend(p, piece, f, mirror).toArray(spot, n * 3));
    // each face keeps one flat tone, like the drawings; far away it takes the blue of the night
    const night = ease(k, 0.05, 0.7);
    for (let n = 0; n < spot.length; n += 9) { a.fromArray(spot, n); b.fromArray(spot, n + 3).sub(a); c.fromArray(spot, n + 6).sub(a); b.cross(c).normalize().applyQuaternion(body.quaternion); const tone = Math.min(1, 0.52 + 0.69 * Math.abs(b.dot(light))); for (let q = 0; q < 9; q += 3) { shade[n + q] = tone * (1 - 0.3 * night); shade[n + q + 1] = tone * (1 - 0.24 * night); shade[n + q + 2] = tone * (1 - 0.04 * night); } }
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true;
    for (const { list, pos } of pens) { list.forEach(({ p, piece, mirror }, n) => bend(p, piece, f, mirror).toArray(pos.array, n * 3)); pos.needsUpdate = true; }
    const seen = 1 - ease(k, 0.86, 1); front.opacity = rear.opacity = seen; pens[0].ink.opacity = seen; pens[1].ink.opacity = seen * f.corner * 0.8;
    gl.render(scene, camera);
  };

  (el.closest('dialog') ?? document.body).append(canvas);
  return new Promise<void>((done) => {
    let t0 = 0, away = false; const end = () => { geo.dispose(); map.dispose(); front.dispose(); rear.dispose(); pens.forEach((p) => p.ink.dispose()); gl.dispose(); gl.forceContextLoss(); canvas.remove(); done(); };
    const run = (now: number) => { if (!t0) { t0 = now; pose(0); onStart(); } const t = (now - t0) / 1000; if (t >= TIME) return end(); pose(t); if (!away && t > FOLD + 0.95) { away = true; onAway(); } requestAnimationFrame(run); }; requestAnimationFrame(run);
  });
}
