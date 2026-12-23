import me from '@/content/ilia.json';
import { WORK } from '@/content/work';

const Panel = ({ src, alt, className }: { src: string; alt: string; className: string }) => <div className={`panel ${className}`}><div><img src={`/room/ink/${src}.webp`} alt={alt} loading="lazy" decoding="async" /></div></div>;
const when = (j: { from: string; to: string }) => `${j.from} to ${j.to === 'Present' ? 'now' : j.to}`;

/** About, laid out as one page of a manga: drawn panels, ink borders, and the text in the panels between them. */
export function About() {
  const [now, croc, okkam] = me.experience;
  return (
    <section id="about" className="manga" aria-labelledby="about-title">
      <Panel src="me" className="p-me" alt="Ink drawing of Ilia leaning on a balcony above the roofs of Barcelona" />
      <div className="p-hello"><h2 id="about-title">I’m Ilia.</h2>
        <p className="lead">I’m a full stack developer in Barcelona. I make interactive 3D and complete web products, from the interface to the database.</p>
        <p>I speak Russian, English and Spanish, and some Catalan. I use AI tools when I build, and I say so.</p></div>
      <Panel src="eyes" className="p-eyes" alt="" />

      <h3 className="p-where">Where I’ve worked</h3>
      <Panel src="hands" className="p-hands" alt="" />
      <article className="job p-now"><div><p className="date">{when(now)}</p><h4>{now.company}</h4><p className="role">{now.title}</p><ul>{now.work.map((w) => <li key={w}>{w}</li>)}</ul></div></article>
      <article className="job p-croc"><div><p className="date">{when(croc)}</p><h4>{croc.company}</h4><p className="role">{croc.title}</p><ul>{croc.work.slice(0, 4).map((w) => <li key={w}>{w}</li>)}</ul></div></article>
      <Panel src="chess" className="p-chess" alt="" />
      <article className="job p-okkam"><div><p className="date">{when(okkam)}</p><h4>{okkam.company}</h4><p className="role">{okkam.title}</p><ul>{okkam.work.map((w) => <li key={w}>{w}</li>)}</ul></div></article>

      <div className="p-facts">
        <div><h3>What I build with</h3><p>React, Next.js and TypeScript in front. Node.js, NestJS, PHP, PostgreSQL and MySQL behind. Three.js, GLSL, GSAP and Blender for 3D and motion.</p></div>
        <div><h3>What I’m studying</h3><p>Web application development at Institut Pedralbes in Barcelona, until May 2027. Before that, computer systems and networks at the same school.</p></div>
      </div>
    </section>
  );
}

/** Every website as a volume of the same series, the same size for all. The cover lifts to show the site inside. */
export function Volumes({ onWrite }: { onWrite: () => void }) {
  return (
    <section className="volumes" aria-labelledby="volumes-title">
      <div className="v-head"><h2 id="volumes-title">All {WORK.length} websites</h2><p>Eight are concept projects and NearNow is my own product. The others are work and personal projects.</p></div>
      <ul className="list">
        {WORK.map((w) => (
          <li key={w.slug}><a href={w.url} target="_blank" rel="noreferrer">
            <span className="vol" style={{ '--c': w.colour, '--p': `url(/room/books/${w.slug}-pages.webp)` } as React.CSSProperties} aria-hidden><i className="pg" /><span className="cv"><img src={`/room/books/${w.slug}-small.webp`} width={480} height={720} alt="" loading="lazy" decoding="async" /></span></span>
            <b>{w.name}</b><span>{w.kind}</span><span className="t">{w.tag}</span></a></li>
        ))}
        <li className="only-phone yours"><a href={`mailto:${me.email}`} onClick={(e) => { e.preventDefault(); onWrite(); }}><span className="vol">Yours?</span><b>The next one</b><span>Write to me</span></a></li>
      </ul>
    </section>
  );
}
