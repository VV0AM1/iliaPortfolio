import * as THREE from 'three';

/** One switch for the whole room: everything but the opened volume goes quiet while someone reads. */
export const DIM = { value: 0 };
/** Painted layers are drawn as they are: no lights, no tone mapping. `uNight` grades the evening room into night. */
const GRADE = `
uniform float uDim;
vec3 quiet(vec3 c, float keep) { return c * mix(vec3(1.), vec3(.05, .055, .09), uDim * (1. - keep)); }
vec3 grade(vec3 c, float n, float glow) {
  float l = dot(c, vec3(.3, .59, .11));
  vec3 night = mix(vec3(l), c, .45) * vec3(.34, .43, .66) + vec3(.004, .008, .02);
  return mix(c, night + c * glow, n);
}`;
const OUT = '\n#include <colorspace_fragment>\n';

/** `shelf` and `bay`: once the visitor stands at the shelf, stretched pieces of the drawing in front of the books are cleared away. */
export function paint(map: THREE.Texture, night: { value: number }, clear: { shelf: { value: THREE.Matrix4 }; bay: number; at: { value: number } }) {
  return new THREE.ShaderMaterial({
    transparent: true, uniforms: { map: { value: map }, uNight: night, uDim: DIM, uShelf: clear.shelf, uBay: { value: clear.bay }, uAt: clear.at },
    vertexShader: 'uniform mat4 uShelf; varying vec2 vUv; varying vec3 vS; void main() { vUv = uv; vS = (uShelf * modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float uNight, uBay, uAt; varying vec2 vUv; varying vec3 vS; ${GRADE}
      void main() { vec4 t = texture2D(map, vUv); t.a *= 1. - uAt * step(uBay, vS.x) * step(-.1, vS.z); if (t.a < .004) discard; gl_FragColor = vec4(quiet(grade(t.rgb, uNight, 0.), 0.), t.a); ${OUT} }`,
  });
}

/** Evening sky drifting into night. Mirrored at the seam so the drift never shows an edge. */
export function skyPaint(dusk: THREE.Texture, dark: THREE.Texture, night: { value: number }, time: { value: number }) {
  for (const t of [dusk, dark]) t.wrapS = THREE.MirroredRepeatWrapping;
  return new THREE.ShaderMaterial({
    depthWrite: false, uniforms: { a: { value: dusk }, b: { value: dark }, uNight: night, uDim: DIM, uTime: time },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D a, b; uniform float uNight, uTime, uDim; varying vec2 vUv;
      void main() { float up = vUv.y; vec3 d = texture2D(a, vec2(vUv.x + uTime * (.0016 + .0012 * up), up)).rgb; vec3 n = texture2D(b, vec2(vUv.x * .9 + uTime * .0004, up)).rgb;
        float k = smoothstep(0., 1., uNight * 1.5 - (1. - up) * .5); vec3 c = mix(d * mix(1., .55, uNight), n, k); gl_FragColor = vec4(c * mix(vec3(1.), vec3(.07, .075, .11), uDim), 1.); ${OUT} }`,
  });
}

/** The town: at night the walls go blue and only the lit windows stay warm. */
export function townPaint(map: THREE.Texture, night: { value: number }) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: map }, uNight: night, uDim: DIM },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map; uniform float uNight; varying vec2 vUv; ${GRADE}
      void main() { vec4 t = texture2D(map, vUv); float warm = smoothstep(.16, .42, t.r - t.b) * smoothstep(.45, .75, t.r); gl_FragColor = vec4(quiet(grade(t.rgb, uNight, warm * 1.1), 0.), t.a); ${OUT} }`,
  });
}

/**
 * The drawn person. Body always comes from the main drawing; only the head is swapped between drawings, on held frames like cel animation.
 * `from`/`to`: which part of the drawing's width this layer covers; the phone figure continues past the picture edge in a second drawing.
 * Breathing, a small head sway and loose hair are bent in the picture itself.
 */
export function personPaint(main: THREE.Texture, head: { value: THREE.Texture }, night: { value: number }, time: { value: number }, box: { neck: [number, number]; head: [number, number, number, number]; chin: number; from: number; to: number }) {
  return new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { map: { value: main }, headMap: head, headPrev: { value: head.value }, uMix: { value: 1 }, uHeadB: { value: new THREE.Vector4(...box.head) }, uEyesB: { value: 0 }, uNight: night, uDim: DIM, uTime: time, uNeck: { value: new THREE.Vector2(...box.neck) }, uSkull: { value: new THREE.Vector4(...box.head) }, uHead: { value: new THREE.Vector4(...box.head) }, uEyes: { value: 0 }, uChin: { value: box.chin }, uSpan: { value: new THREE.Vector2(box.from, box.to - box.from) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `uniform sampler2D map, headMap, headPrev; uniform float uNight, uTime, uMix; uniform vec2 uNeck; uniform vec4 uHead, uHeadB, uSkull; uniform float uEyes, uEyesB, uChin; uniform vec2 uSpan; varying vec2 vUv; ${GRADE}
      float mask(vec2 p, vec4 b, float eyes) { float m = 1. - smoothstep(1.12, 1.28, length((p - b.xy) / b.zw)); return eyes < .5 ? m * smoothstep(uChin, uChin + .025, p.y) : m; }
      void main() {
        vec2 p = vec2(uSpan.x + vUv.x * uSpan.y, vUv.y); float up = smoothstep(uNeck.y - .42, uNeck.y + .02, p.y);
        float breath = sin(uTime * 1.35); p.y -= breath * .0021 * up; p.x += breath * .0006 * up;
        float h = smoothstep(uNeck.y - .015, uNeck.y + .09, p.y); vec2 q = p - uNeck; float r = sin(uTime * .5) * .006 * h; p = uNeck + vec2(q.x * cos(r) - q.y * sin(r), q.x * sin(r) + q.y * cos(r));
        vec2 hc = (p - uSkull.xy) / uSkull.zw; float rim = smoothstep(.55, 1.05, length(hc)) * smoothstep(-.75, -.2, hc.y + .25);
        p.x += rim * h * (sin(uTime * 1.7 + p.y * 38.) * .0016 + sin(uTime * 2.9 + p.y * 71.) * .0007);
        vec4 t = texture2D(map, uSpan.x > 0. ? vec2((p.x - uSpan.x) / uSpan.y, p.y) : p);
        if (uSpan.x == 0.) { vec4 n = mix(t, texture2D(headMap, p), mask(p, uHead, uEyes)); t = uMix > .995 ? n : mix(mix(t, texture2D(headPrev, p), mask(p, uHeadB, uEyesB)), n, uMix); }
        if (t.a < .004) discard; gl_FragColor = vec4(quiet(grade(t.rgb, uNight * .86, 0.), 0.), t.a); ${OUT} }`,
  });
}

/** Pictures every surface on the shelf shares: wood grain, book cloth, and the foil stamped on the quiet books. */
export type Surfaces = { wood: THREE.Texture; cloth: THREE.Texture; quiet: THREE.Texture };
/** Rows of the shelf in shelf space: top of a board, distance to the next, thickness of a board. */
export const ROW = { floor: -0.135, pitch: 0.355, board: 0.022 };
/** cloth: book covers. along/up: boards with the grain lying or standing. back: standing planks. quiet: a whole small book drawn on one box. */
type Skin = 'cloth' | 'along' | 'up' | 'back' | 'quiet' | 'wall';

/** Books and shelf boards: drawn colour with its own surface, one hard-edged shadow step, and the evening window light lying across them. */
export function cel(opts: { map?: { value: THREE.Texture }; color?: string; edge?: boolean; skin?: Skin; sheen?: boolean; from?: Surfaces; night: { value: number }; lift?: { value: number }; shelf: { value: THREE.Matrix4 } }) {
  const { skin, from } = opts, wood = skin === 'along' || skin === 'up' || skin === 'back', f = (x: number) => x.toFixed(4);
  return new THREE.ShaderMaterial({
    defines: { ...(opts.map ? { MAP: '' } : {}), ...(opts.edge ? { EDGE: '' } : {}), ...(opts.sheen ? { SHEEN: '' } : {}), ...(wood ? { WOOD: '' } : {}), ...(skin ? { [skin.toUpperCase()]: '' } : {}), ...(skin === 'cloth' || skin === 'quiet' ? { WEAVE: '' } : {}) },
    uniforms: { map: opts.map ?? { value: null }, tSkin: { value: from ? (wood ? from.wood : from.cloth) : null }, tFoil: { value: from?.quiet ?? null }, color: { value: new THREE.Color(opts.color ?? '#fff') }, uNight: opts.night, uDim: DIM, uLift: opts.lift ?? { value: 0 }, uShelf: opts.shelf },
    vertexShader: `uniform mat4 uShelf; varying vec2 vUv; varying vec3 vN, vP, vO, vL, vEye;
      #ifdef QUIET
      attribute vec4 aBook; varying vec4 vBook;
      #endif
      void main() { vUv = uv; vL = normal; vec4 p = vec4(position, 1.); vec3 n = normal;
      #ifdef USE_INSTANCING
      p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
      #endif
      #ifdef QUIET
      vBook = aBook;
      #endif
      vO = p.xyz; vec4 w = modelMatrix * p; vP = (uShelf * w).xyz; vEye = (uShelf * vec4(cameraPosition, 1.)).xyz; vN = normalize(mat3(uShelf) * mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform sampler2D map, tSkin, tFoil; uniform vec3 color; uniform float uNight, uLift; varying vec2 vUv; varying vec3 vN, vP, vO, vL, vEye; ${GRADE}
      #ifdef QUIET
      varying vec4 vBook;
      #endif
      float sheets(float x) { float w = fwidth(x), a = abs(fract(x) - .5) * 2., b = abs(fract(x * .37 + .2) - .5) * 2.; return 1. - .2 * smoothstep(.55, .9, a) * (1. - smoothstep(.25, .6, w)) - .13 * smoothstep(.8, .97, b) * (1. - smoothstep(.6, 1.4, w)); }
      float round_(float x) { return 1. - .42 * smoothstep(.34, .5, abs(x - .5)) + .13 * smoothstep(.2, .0, abs(x - .33)); }
      void main() { vec3 c = color; vec3 look = normalize(vEye - vP); float ry = mod(vP.y - (${f(ROW.floor)}), ${f(ROW.pitch)}), under = ${f(ROW.pitch - ROW.board)} - ry, home = (1. - uLift) * (1. - smoothstep(.0, .03, vP.z)), glint = 0.;
        #ifdef QUIET
        c = vBook.rgb; float dk = 1. - smoothstep(.3, .36, dot(c, vec3(.3, .59, .11)));
        if (vL.z > .5) { float cell = vBook.a, row = floor(cell / 16.); float mark = texture2D(tFoil, vec2((cell - row * 16. + vUv.x) / 16., (1. - row + vUv.y) * .5)).r;
          glint = smoothstep(.55, 1., sin((vP.x + vEye.x * .8 - vP.y * .5) * 9.) * .5 + .5); vec3 foil = mix(vec3(.05, .045, .07), vec3(.66, .44, .17) * (1. + glint * .7), dk); c = mix(c, foil, mark * .92); c *= round_(vUv.x); }
        else if (vL.y > .5) { float in_ = step(.09, vUv.x) * step(vUv.x, .91) * step(.045, vUv.y); c = in_ > .5 ? vec3(.8, .74, .62) * sheets(vUv.x * 26.) * mix(.6, 1., smoothstep(.09, .17, vUv.x) * smoothstep(.91, .83, vUv.x)) : c * 1.12; if (in_ > .5 && vUv.y < .075) c = vec3(.42, .06, .07); }
        #endif
        #ifdef MAP
        c *= texture2D(map, vUv).rgb;
        #endif
        #ifdef EDGE
        c *= sheets(vUv.x * 34.) * (.95 + .05 * sin(vUv.x * 61.));
        #endif
        #ifdef WEAVE
        vec3 an = abs(vL); vec2 wv = an.x > .7 ? vO.zy : an.y > .7 ? vO.xz : vO.xy; c *= 1. + (texture2D(tSkin, wv * 5.2).r - .5) * 1.15;
        #endif
        #ifdef WALL
        c *= 1. + (texture2D(tSkin, vP.xy * .8).r - .5) * .9;
        #endif
        #ifdef WOOD
        float board = floor((vP.y - (${f(ROW.floor)})) / ${f(ROW.pitch)} + .5); vec3 a = abs(vL); vec2 g = vec2(vP.x, a.y > .5 ? vP.z : vP.y) + vec2(board * .37, board * .113);
        #ifdef UP
        g = vec2(vP.y, a.x > .5 ? vP.z : vP.x + .07);
        #endif
        #ifdef BACK
        float pk = vP.x / .118 + .3, id = floor(pk), gp = fract(pk); g = vec2(vP.y + id * .41, vP.x + id * .173);
        #endif
        float gr = texture2D(tSkin, g * vec2(1.55, 3.1)).r; c *= 1. + (gr - .56) * 1.75; c = mix(c, c * vec3(1.1, .96, .84), smoothstep(.5, .68, gr));
        #ifdef BACK
        c *= .9 + .2 * fract(sin(id * 12.9) * 43.7); float gw = fwidth(pk) * .8 + .012; c *= 1. - .62 * (1. - smoothstep(gw * .6, gw, min(gp, 1. - gp))); c *= 1. + .3 * (1. - smoothstep(gw, gw * 2.2, gp)) * step(gw, gp);
        #else
        if (a.z > .5) {
        #ifdef UP
        float e = vUv.x;
        #else
        float e = vUv.y;
        #endif
        c *= 1. + .42 * smoothstep(.84, .9, e) - .34 * (1. - smoothstep(.06, .16, e)); }
        #endif
        #endif
        vec2 s = vec2(vP.x + vP.z * .5, vP.y + vP.x * .42 - vP.z * .3); float bars = smoothstep(.0, .012, abs(fract(s.x * 1.9 + .18) - .5) - .07);
        float patchy = bars * smoothstep(-.3, -.29, s.y) * (1. - smoothstep(.27, .28, s.y)); float face = smoothstep(.2, .22, vN.z + vN.x * -.35 + vN.y * .3); float deep = smoothstep(-.2, -.02, vP.z);
        vec3 shade = vec3(.47, .5, .62) * mix(.55, 1., deep), sun = vec3(1.13, .98, .8); float lit = max(patchy * face * (1. - uNight), uLift);
        #if defined(WEAVE) || defined(MAP) || defined(EDGE) || defined(BACK)
        // the board above throws a shadow, and things stand on the one below
        float above = 1. - smoothstep(.0, .004, under - .03 - vP.z * -.42); lit *= 1. - above * home; c *= mix(1., mix(.66, 1., smoothstep(.0, .016, ry)) * mix(.74, 1., smoothstep(.0, .075, under)), home);
        #endif
        c *= mix(shade * mix(.72, 1., face), mix(sun, vec3(1.), uLift), lit);
        #ifdef SHEEN
        vec3 rf = reflect(-look, vN); float sp = smoothstep(.72, 1., dot(rf, normalize(vec3(-.45, .5, .74)))); c += (vec3(1.) - c) * sp * .2;
        #endif
        gl_FragColor = vec4(quiet(grade(c, uNight * (1. - uLift), 0.), uLift), 1.); ${OUT} }`,
  });
}

/**
 * A loose sheet of paper. Its angle runs from `uRoot` at the spine to `uTip` at the outer edge, so it arches out of the gutter and trails when it turns.
 * Front shows the right half of the opened spread, back shows the left half; an ink side shows panels of the volume's own cover drawing instead.
 */
export function leaf(cover: THREE.Texture, spread: THREE.Texture, inkFront: boolean, inkBack: boolean, opts: { night: { value: number }; lift: { value: number } }) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide, uniforms: { a: { value: spread }, uCover: { value: cover }, uInk: { value: new THREE.Vector2(+inkFront, +inkBack) }, uRoot: { value: 0 }, uTip: { value: 0 }, uNight: opts.night, uDim: DIM, uLift: opts.lift },
    vertexShader: `uniform float uRoot, uTip; varying vec2 vUv; varying float vA;
      float bend(float u) { float q = 1. - u; return uTip + (uRoot - uTip) * q * q * q; }
      void main() { vUv = uv; float len = position.x, d = len / 16.; vec2 p = vec2(0.); for (int i = 0; i < 16; i++) { float a = bend((float(i) + .5) / 16. * uv.x); p += vec2(sin(a), -cos(a)) * d; } vA = bend(uv.x); gl_Position = projectionMatrix * modelViewMatrix * vec4(p.x, position.y, p.y, 1.); }`,
    fragmentShader: `uniform sampler2D a, uCover; uniform vec2 uInk; uniform float uNight, uLift; varying vec2 vUv; varying float vA; ${GRADE}
      // r: the panel on the page (left, bottom, right, top); o: the piece of the cover drawing inside it
      void panel(inout vec3 c, vec2 p, vec4 r, vec4 o) { vec2 q = (p - r.xy) / (r.zw - r.xy), w = fwidth(p) * .75 + .0028, d = min(p - r.xy, r.zw - p); if (min(d.x, d.y) < 0.) return; vec2 k = (o.zw - o.xy) / (r.zw - r.xy);
        vec3 t = textureGrad(uCover, mix(o.xy, o.zw, q), dFdx(p) * k, dFdy(p) * k).rgb; float l = smoothstep(.06, .8, pow(dot(t, vec3(.3, .59, .11)), .85)); c = d.x < w.x * 1.5 || d.y < w.y ? vec3(.08, .07, .1) : mix(vec3(.09, .08, .11), vec3(.96, .93, .88), l); }
      vec3 ink(vec2 p, bool f) { vec3 c = vec3(.953, .925, .878);
        if (f) { panel(c, p, vec4(.08, .5, .92, .94), vec4(0., .1, 1., .62)); panel(c, p, vec4(.08, .06, .5, .47), vec4(.3, .12, .78, .57)); panel(c, p, vec4(.54, .06, .92, .47), vec4(.52, .34, .84, .67)); }
        else { panel(c, p, vec4(.08, .68, .92, .94), vec4(.08, .34, .92, .6)); panel(c, p, vec4(.08, .06, .92, .65), vec4(.02, .03, .98, .7)); } return c; }
      void main() { bool f = gl_FrontFacing; vec3 c = texture2D(a, vec2(.5 + (f ? .5 : -.5) * vUv.x, vUv.y)).rgb; if ((f ? uInk.x : uInk.y) > .5) c = ink(vec2(f ? vUv.x : 1. - vUv.x, vUv.y), f);
        float face = abs(cos(vA)); c *= mix(.6, 1., smoothstep(.0, .95, face)) * mix(.8, 1., smoothstep(0., .13, vUv.x)); if (!f) c *= mix(.86, 1., smoothstep(.75, 1., face));
        vec2 e = min(vUv, 1. - vUv) / max(fwidth(vUv), 1e-5); float line = 1. - smoothstep(.7, 1.7, min(e.x + (vUv.x < .5 ? 9. : 0.), e.y)); c = mix(c, vec3(.08, .07, .1), line * .8);
        gl_FragColor = vec4(quiet(grade(c, uNight * (1. - uLift), 0.), uLift), 1.); ${OUT} }`,
  });
}
