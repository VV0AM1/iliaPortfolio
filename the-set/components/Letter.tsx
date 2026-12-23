'use client';
import { type FormEvent, useEffect, useId, useRef, useState } from 'react';
import me from '@/content/ilia.json';
import { type Errors, KINDS, type Letter as Draft, MAX, readLetter } from '@/lib/letter';

const EMPTY: Draft = { name: '', email: '', message: '', kind: '' };
/** What was written so far. It survives closing the letter and opening it somewhere else on the page. */
let kept = EMPTY;
const PROBLEM: Record<string, string> = { limit: 'That is a lot of letters in one hour. Please write to me from your own email instead.' };

export function Letter() {
  const id = useId(), form = useRef<HTMLFormElement>(null), thanks = useRef<HTMLDivElement>(null), trap = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(kept), [errors, setErrors] = useState<Errors>({}), [tried, setTried] = useState(false), [problem, setProblem] = useState(''), [stage, setStage] = useState<'write' | 'sending' | 'folding' | 'sent'>('write'), [to, setTo] = useState(EMPTY);

  const change = (part: Partial<Draft>) => { const next = { ...draft, ...part }; kept = next; setDraft(next); if (tried) setErrors(readLetter(next).errors); };
  const show = (found: Errors) => { setErrors(found); setTried(true); const first = (['message', 'name', 'email'] as const).find((k) => found[k]); if (first) form.current!.querySelector<HTMLElement>(`[name=${first}]`)?.focus(); };
  useEffect(() => { if (stage === 'sent') thanks.current?.focus({ preventScroll: true }); }, [stage]);

  async function send(e: FormEvent) {
    e.preventDefault(); if (stage !== 'write') return;
    const { letter, errors: found } = readLetter(draft); if (Object.keys(found).length) return show(found);
    setProblem(''); setStage('sending');
    let answer: { ok: boolean; reason?: string; errors?: Errors };
    try { const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...letter, extra: trap.current!.value }), signal: AbortSignal.timeout(28_000) }); answer = await r.json(); } catch { answer = { ok: false }; }
    if (!answer.ok) { setStage('write'); if (answer.errors) show(answer.errors); else setProblem(PROBLEM[answer.reason ?? ''] ?? 'Your letter did not go out, but it is still here. Try again, or write to me from your own email.'); return; }
    kept = EMPTY; setTo(letter);
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      // the thank-you waits for take-off, but never longer than four seconds: it matters more than the plane
      const flight = import('./plane').then(({ fly }) => new Promise<void>((away, fail) => { if (form.current) fly(form.current, () => setStage('folding'), away).then(away, fail); else away(); })).catch(() => {});
      await Promise.race([flight, new Promise((r) => setTimeout(r, 4000))]);
    }
    setStage('sent'); setDraft(EMPTY); setTried(false); setErrors({});
  }

  const field = (k: 'message' | 'name' | 'email') => ({ id: `${id}${k}`, name: k, value: draft[k], maxLength: MAX[k] + (k === 'message' ? 200 : 0), required: true, 'aria-invalid': !!errors[k], 'aria-describedby': errors[k] ? `${id}${k}-e` : undefined, onChange: (e: { target: { value: string } }) => change({ [k]: e.target.value }), 'data-ink': true });
  const wrong = (k: 'message' | 'name' | 'email') => errors[k] && <span id={`${id}${k}-e`} className="wrong">{errors[k]}</span>;

  if (stage === 'sent') return <div ref={thanks} className="thanks" tabIndex={-1} role="status"><h3>It’s on its way.</h3><p>Thank you, {to.name}. I’ll reply to {to.email}.</p><button className="act" onClick={() => setStage('write')}>Write another</button></div>;
  return (
    <form ref={form} className="letter" data-stage={stage} onSubmit={send} onFocus={() => { void import('./plane'); }} noValidate aria-busy={stage === 'sending'} aria-label="A letter to Ilia">
      <p className="dear" data-ink>Dear Ilia,</p>
      <img className="stamp" src="/room/stamp.webp" alt="" width={144} height={176} data-ink />
      <div className="field grow"><label data-ink htmlFor={`${id}message`}>Your message</label><textarea {...field('message')} rows={5} />{wrong('message')}</div>
      <fieldset><legend><b data-ink>It’s about</b> <span data-ink>(optional)</span></legend><div>{KINDS.map((k) => <label key={k}><input type="radio" name="kind" value={k} checked={draft.kind === k} onChange={() => change({ kind: k })} onClick={() => { if (draft.kind === k) change({ kind: '' }); }} /><span data-ink="box">{k}</span></label>)}</div></fieldset>
      <div className="two">
        <div className="field"><label data-ink htmlFor={`${id}name`}>Your name</label><input {...field('name')} type="text" autoComplete="name" />{wrong('name')}</div>
        <div className="field"><label data-ink htmlFor={`${id}email`}>Your email</label><input {...field('email')} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} />{wrong('email')}</div>
      </div>
      <div className="extra" aria-hidden><label>Leave this empty<input ref={trap} type="text" name="extra" tabIndex={-1} autoComplete="off" /></label></div>
      <div role="alert">{problem && <p className="wrong">{problem} <a href={`mailto:${me.email}`}>{me.email}</a></p>}</div>
      <div className="post"><button className="act main" data-ink="box" type="submit" aria-disabled={stage !== 'write'}>{stage === 'write' ? 'Send the letter' : 'Sending…'}</button><p data-ink>It goes to my inbox. This site keeps no copy.</p></div>
    </form>
  );
}

/** The address with a copy button, the other ways to reach me, and the time where I am. */
export function Reach() {
  const [copied, setCopied] = useState(false), [time, setTime] = useState('');
  useEffect(() => { const f = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: me.timeZone }), tick = () => setTime(f.format(new Date())); tick(); const n = setInterval(tick, 10_000); return () => clearInterval(n); }, []);
  useEffect(() => { if (!copied) return; const n = setTimeout(() => setCopied(false), 2400); return () => clearTimeout(n); }, [copied]);
  return <>
    <p className="address"><a className="mail" href={`mailto:${me.email}`}>{me.email}</a><button onClick={() => { navigator.clipboard?.writeText(me.email).then(() => setCopied(true), () => {}); }}><span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span></button></p>
    <p className="ways"><a href={me.phone.href}>{me.phone.display}</a><a href={me.links.github} target="_blank" rel="noreferrer">GitHub</a><a href={me.links.linkedin} target="_blank" rel="noreferrer">LinkedIn</a></p>
    <p className="clock">{time ? `It’s ${time} in Barcelona.` : '\u00a0'}</p>
  </>;
}
