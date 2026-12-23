'use client';
import dynamic from 'next/dynamic';
import { Component, type ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import me from '@/content/ilia.json';
import { WORK } from '@/content/work';
import { Letter, Reach } from './Letter';
import { About, Volumes } from './Pages';
import { CUE, room } from './room/state';

const scene3d = () => import('./room/RoomCanvas'), RoomCanvas = dynamic(scene3d, { ssr: false }); if (typeof window !== 'undefined') void scene3d();
/** The files of the opening view start loading with the page, not after the 3D code. */
const FIRST = { '(min-aspect-ratio: 17/20)': ['plate.webp', 'me.webp', 'side.webp', 'room.bin'], '(max-aspect-ratio: 1699/2000)': ['p-plate.webp', 'p-me.webp', 'p-side.webp', 'p-room.bin'] };
class Guard extends Component<{ children: ReactNode; onFail: () => void }> { state = { bad: false }; static getDerivedStateFromError() { return { bad: true }; } componentDidCatch() { this.props.onFail(); } render() { return this.state.bad ? null : this.props.children; } }
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
/** A slow, even glide that gives way the moment the visitor scrolls. */
let stopGlide = () => {};
function glide(top: number, now = false) {
  stopGlide(); const from = window.scrollY, way = top - from; if (now || reduced() || Math.abs(way) < 4) { window.scrollTo({ top, behavior: 'instant' }); return; }
  const time = Math.min(3000, 1000 + Math.abs(way) * 0.42), t0 = performance.now(), ends = ['wheel', 'touchstart', 'pointerdown', 'keydown']; let id = 0;
  stopGlide = () => { cancelAnimationFrame(id); ends.forEach((e) => window.removeEventListener(e, stopGlide)); }; const stop = stopGlide;
  const run = (t: number) => { const k = Math.min(1, Math.max(0, (t - t0) / time)), e = k * k * k * (k * (6 * k - 15) + 10); window.scrollTo({ top: from + way * e, behavior: 'instant' }); if (k < 1) id = requestAnimationFrame(run); else stop(); };
  id = requestAnimationFrame(run); setTimeout(() => ends.forEach((e) => { if (stop === stopGlide) window.addEventListener(e, stop, { passive: true }); }), 0);
}
type Scene = 'desk' | 'way' | 'shelf' | 'leave' | 'night';

/** Test switches, read in the browser so the page itself stays ready-made: ?at=0..1 starts along the story, ?pick=0..12 opens a volume, ?still freezes motion. */
function switches() {
  const q = new URLSearchParams(location.search), num = (k: string, max: number) => { const v = Number(q.get(k)); return q.get(k) && v >= 0 && v <= max ? v : undefined; }, pick = num('pick', WORK.length - 1);
  return { at: num('at', 1), pick: pick === undefined ? undefined : Math.round(pick), frozen: q.has('still') };
}

export function Home() {
  const reel = useRef<HTMLElement>(null), pages = useRef<HTMLDivElement>(null), sheet = useRef<HTMLDivElement>(null), from = useRef<HTMLElement | null>(null);
  const [ready, setReady] = useState(false), [tall, setTall] = useState<boolean | null>(null), [flat, setFlat] = useState(false), [scene, setScene] = useState<Scene>('desk'), [picked, setPicked] = useState(-1), [shown, setShown] = useState(0), [paper, setPaper] = useState(false), [awake, setAwake] = useState(true);
  const book = WORK[shown], open = picked >= 0;

  // the last screen of the scroll belongs to the paper page sliding over the night. The picture's height is used, not the
  // window's: that one changes when a phone's address bar slides away, and the story would jump
  const length = () => reel.current!.offsetHeight - 2 * (reel.current!.firstElementChild as HTMLElement).offsetHeight;
  const go = useCallback((s: number, now = false) => glide(reel.current!.offsetTop + s * length(), now), []);
  const arrived = useCallback(() => { setReady(true); document.documentElement.dataset.set = 'ready'; }, []);

  const noScene = useCallback(() => { setFlat(true); arrived(); }, [arrived]);

  useEffect(() => {
    const { at, pick, frozen } = switches();
    const quiet = matchMedia('(prefers-reduced-motion: reduce)'), still = () => { room.still = quiet.matches || frozen; }; still(); quiet.addEventListener('change', still);
    const fit = () => setTall(window.innerWidth / window.innerHeight < 0.85); fit();
    const read = () => { const s = Math.max(0, Math.min(1, (window.scrollY - reel.current!.offsetTop) / length())); room.scroll = room.still ? (s < 0.24 ? 0 : s < 0.72 ? 0.5 : 1) : s; const top = pages.current!.getBoundingClientRect().top; setPaper(top < 30); setAwake(top > -60); setScene(s < 0.13 ? 'desk' : s < CUE.shelf - 0.07 ? 'way' : s < CUE.shelfTo + 0.05 ? 'shelf' : s < 0.86 ? 'leave' : 'night'); };
    if (at !== undefined) go(at, true); read(); if (pick !== undefined) { setShown(pick); setPicked(pick); }
    window.addEventListener('scroll', read, { passive: true }); window.addEventListener('resize', read); window.addEventListener('resize', fit);
    return () => { quiet.removeEventListener('change', still); window.removeEventListener('scroll', read); window.removeEventListener('resize', read); window.removeEventListener('resize', fit); };
  }, [go]);

  const about = () => glide(document.getElementById('about')!.getBoundingClientRect().top + window.scrollY - 40);
  const onward = () => { if (scene === 'desk') go((CUE.shelf + CUE.shelfTo) / 2); else if (scene === 'shelf') go(1); else about(); };
  const take = useCallback((i: number) => { from.current = document.activeElement as HTMLElement; setShown(i); setPicked(i); go((CUE.shelf + CUE.shelfTo) / 2); }, [go]);
  const back = useCallback(() => { setPicked(-1); from.current?.focus?.({ preventScroll: true }); }, []);
  useEffect(() => { room.picked = picked; if (picked >= 0 && switches().pick === undefined) sheet.current?.focus({ preventScroll: true }); }, [picked]);
  useEffect(() => { if (scene !== 'shelf') setPicked((p) => (p >= 0 && performance.now() > 0 && Math.abs(room.scroll - 0.5) > 0.16 ? -1 : p)); }, [scene]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (picked < 0) return; if (e.key === 'Escape') back(); if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const n = (picked + (e.key === 'ArrowRight' ? 1 : -1) + WORK.length) % WORK.length; setShown(n); setPicked(n); } };
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key);
  }, [picked, back]);
  const step = (d: number) => { const n = (picked + d + WORK.length) % WORK.length; setShown(n); setPicked(n); };

  // the letter: on the desk of the night scene where there is room, otherwise on a sheet of its own
  const box = useRef<HTMLDialogElement>(null), [writing, setWriting] = useState(false), [turn, setTurn] = useState(0);
  const write = useCallback(() => { setWriting(true); box.current?.showModal(); }, []);

  return (
    <main data-paper={paper || undefined} data-ready={ready || undefined} data-scene={scene} data-open={open || undefined}>
      {Object.entries(FIRST).flatMap(([media, files]) => files.map((f) => <link key={f} rel="preload" as="fetch" crossOrigin="anonymous" href={`/room/${f}`} media={media} />))}
      <header className="bar"><a href="#top" onClick={(e) => { e.preventDefault(); back(); go(0); }}>Ilia Akimov</a>
        <nav aria-label="Main"><button onClick={() => { back(); go((CUE.shelf + CUE.shelfTo) / 2); }}>Websites</button><a href="#about" onClick={(e) => { e.preventDefault(); back(); about(); }}>About</a><a href="#contact" onClick={(e) => { e.preventDefault(); back(); go(1); }}>Contact</a></nav></header>

      <section id="top" ref={reel} className="reel" aria-label="My room">
        <div className="view" onPointerMove={(e) => { if (e.pointerType === 'mouse') { room.x = (e.clientX / window.innerWidth) * 2 - 1; room.y = 1 - (e.clientY / window.innerHeight) * 2; } }}>
          {flat ? <picture className="flat"><source media="(max-aspect-ratio: 17/20)" srcSet="/room/still-phone.webp" /><img src="/room/still.webp" alt="" /></picture> : tall !== null && <Guard onFail={noScene}><RoomCanvas awake={awake} tall={tall} onReady={arrived} onPick={take} /></Guard>}
          <i className="shade" aria-hidden />

          <div className="title" inert={scene !== 'desk'}><h1>Ilia<br />Akimov</h1><p>Full stack developer, Barcelona</p></div>

          <div className="line" aria-live="polite">
            <p data-on={scene === 'desk' || undefined} aria-hidden={scene !== 'desk'}><span className="only-phone">Full stack developer in Barcelona.</span>I build websites, front and back.</p>
            <p data-on={(scene === 'shelf' && !open) || undefined} aria-hidden={scene !== 'shelf' || open}><span className="only-wide">Everything I’ve made is on this shelf. Take one.</span><span className="only-phone">I made all of these. Take one.</span></p>
            <p data-on={scene === 'night' || undefined} aria-hidden={scene !== 'night'}>The next one could be yours.</p>
          </div>

          <button className="next" inert={scene !== 'desk'} onClick={() => go((CUE.shelf + CUE.shelfTo) / 2)}>See my websites</button>

          <button className="more" inert={open || scene === 'way' || scene === 'leave'} onClick={onward}>Scroll<svg viewBox="0 0 22 12" aria-hidden><path d="M2 1l9 9 9-9" /></svg></button>

          <ul className="take" inert={scene !== 'shelf' || open} aria-label="Websites on the shelf">{WORK.map((w, i) => <li key={w.slug}><button onFocus={() => { room.hover = i; }} onBlur={() => { room.hover = -1; }} onClick={() => take(i)}>Open {w.name}</button></li>)}</ul>

          <div ref={sheet} className="sheet" role="region" aria-label={book.name} tabIndex={-1} inert={!open}>
            <div key={book.slug} className="in">
              <p className="tag">{book.kind}. {book.tag}.</p><h2>{book.name}</h2><p>{book.line}</p>
              {book.hard && <><h3>The hard part</h3><p>{book.hard}</p></>}
              <h3>Built with</h3><p>{book.built.join(', ')}</p>
            </div>
            <div className="acts"><a className="act main" href={book.url} target="_blank" rel="noreferrer">Visit website</a><button className="act" onClick={back}>Put it back</button></div>
            <div className="turns"><button onClick={() => step(-1)}>Previous</button><button onClick={() => step(1)}>Next</button></div>
          </div>

          <div id="contact" className="contact" inert={scene !== 'night'}><h2>Write to me.</h2><Reach /></div>
          <div className="desk" inert={scene !== 'night'}><Letter key={turn} /></div>
          <button className="next write" inert={scene !== 'night'} onClick={write}>Write a letter</button>
        </div>
      </section>

      <div ref={pages} className="paper"><About /><Volumes onWrite={write} /></div>
      <footer className="end"><h2>Write to me.</h2><Reach /><button className="act main" onClick={write}>Write a letter</button></footer>

      <dialog ref={box} className="box" aria-label="Write to me" onClose={() => { setWriting(false); setTurn((n) => n + 1); }} onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}>
        {writing && <div className="hold"><button className="shut" onClick={() => box.current?.close()}>Close</button><Letter /></div>}
      </dialog>
    </main>
  );
}
