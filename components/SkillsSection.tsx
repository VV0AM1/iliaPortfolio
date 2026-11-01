"use client";

import { FC, ReactElement, useEffect, useRef } from "react";
import {
  SiDocker,
  SiExpress,
  SiFigma,
  SiFramer,
  SiGit,
  SiGithub,
  SiJavascript,
  SiMongodb,
  SiNestjs,
  SiNextdotjs,
  SiNodedotjs,
  SiPostgresql,
  SiPostman,
  SiPrisma,
  SiReact,
  SiSocketdotio,
  SiTailwindcss,
  SiTypescript,
} from "react-icons/si";
import { MaskLines, Reveal, SectionLabel } from "./ui/primitives";

type Skill = { name: string; icon: ReactElement };

const groups: { title: string; skills: Skill[] }[] = [
  {
    title: "Frontend Engineering",
    skills: [
      { name: "React", icon: <SiReact /> },
      { name: "Next.js", icon: <SiNextdotjs /> },
      { name: "TypeScript", icon: <SiTypescript /> },
      { name: "Tailwind CSS", icon: <SiTailwindcss /> },
      { name: "Framer Motion", icon: <SiFramer /> },
      { name: "JavaScript", icon: <SiJavascript /> },
    ],
  },
  {
    title: "Backend & Infrastructure",
    skills: [
      { name: "Node.js", icon: <SiNodedotjs /> },
      { name: "NestJS", icon: <SiNestjs /> },
      { name: "Express", icon: <SiExpress /> },
      { name: "Prisma ORM", icon: <SiPrisma /> },
      { name: "PostgreSQL", icon: <SiPostgresql /> },
      { name: "MongoDB", icon: <SiMongodb /> },
      { name: "Socket.io", icon: <SiSocketdotio /> },
      { name: "Docker", icon: <SiDocker /> },
    ],
  },
  {
    title: "Tools & Workflow",
    skills: [
      { name: "Git", icon: <SiGit /> },
      { name: "GitHub", icon: <SiGithub /> },
      { name: "Figma", icon: <SiFigma /> },
      { name: "Postman", icon: <SiPostman /> },
    ],
  },
];

const sphereWords = [
  ...groups.flatMap((g) => g.skills.map((s) => s.name)),
  "Three.js",
  "WebGL",
  "SEO",
  "Core Web Vitals",
  "Accessibility",
  "REST",
  "Jest",
  "WordPress",
  "Design Systems",
  "PWA",
];

/**
 * Words placed on a Fibonacci sphere and rotated in JS — the 3D projection is
 * written straight to each element's style, so React never re-renders per frame.
 * Pointer position steers the spin; it idles slowly otherwise.
 */
const TagSphere: FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<(HTMLSpanElement | null)[]>([]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const n = sphereWords.length;
    const points = sphereWords.map((_, i) => {
      const y = 1 - (i / (n - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      const theta = Math.PI * (3 - Math.sqrt(5)) * i;
      return { x: Math.cos(theta) * r, y, z: Math.sin(theta) * r };
    });

    let ax = 0.0018;
    let ay = 0.0032;
    let targetX = ax;
    let targetY = ay;
    let visible = true;
    let raf = 0;

    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      targetY = ((e.clientX - rect.left) / rect.width - 0.5) * 0.03;
      targetX = -((e.clientY - rect.top) / rect.height - 0.5) * 0.03;
    };
    const onLeave = () => {
      targetX = 0.0018;
      targetY = 0.0032;
    };

    const render = () => {
      const radius = container.offsetWidth * 0.4;
      ax += (targetX - ax) * 0.05;
      ay += (targetY - ay) * 0.05;
      const cx = Math.cos(ax), sx = Math.sin(ax), cy = Math.cos(ay), sy = Math.sin(ay);
      points.forEach((p, i) => {
        // Rotate around X, then Y.
        const y1 = p.y * cx - p.z * sx;
        const z1 = p.y * sx + p.z * cx;
        const x2 = p.x * cy + z1 * sy;
        const z2 = -p.x * sy + z1 * cy;
        p.x = x2;
        p.y = y1;
        p.z = z2;
        const el = itemRefs.current[i];
        if (!el) return;
        const scale = (z2 + 2) / 3;
        el.style.transform = `translate(-50%, -50%) translate3d(${x2 * radius}px, ${y1 * radius}px, 0) scale(${scale})`;
        el.style.opacity = String(0.15 + ((z2 + 1) / 2) * 0.85);
        el.style.zIndex = String(Math.round(z2 * 100) + 100);
        el.style.color = z2 > 0.75 ? "#ff5a1f" : "";
      });
      if (visible && !reduced) raf = requestAnimationFrame(render);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) raf = requestAnimationFrame(render);
    });
    io.observe(container);
    render();
    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      data-cursor="Spin"
      className="relative mx-auto aspect-square w-full max-w-[560px] select-none"
      aria-hidden
    >
      <div className="absolute inset-[12%] rounded-full border border-line" />
      <div className="absolute inset-[30%] rounded-full bg-ember/10 blur-3xl" />
      {sphereWords.map((word, i) => (
        <span
          key={word}
          ref={(el) => {
            itemRefs.current[i] = el;
          }}
          className="absolute left-1/2 top-1/2 whitespace-nowrap text-sm font-medium text-bone transition-colors duration-300 will-change-transform md:text-lg"
        >
          {word}
        </span>
      ))}
    </div>
  );
};

const SkillsSection: FC = () => (
  <section
    id="skills"
    data-core="0.5,-0.04,-3,0.55"
    data-core-mobile="0,-1.8,-4,0.3"
    className="relative py-24 md:py-40"
  >
    <div className="shell">
      <SectionLabel index="05">Expertise</SectionLabel>
      <div className="mt-8 grid gap-16 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <h2 className="text-5xl font-semibold leading-[0.95] tracking-[-0.04em] text-bone md:text-7xl">
            <MaskLines
              lines={[
                "Tech",
                <span key="e" className="font-serif font-normal italic">
                  ecosystem<span className="text-ember">.</span>
                </span>,
              ]}
            />
          </h2>
          <Reveal delay={0.15}>
            <p className="mt-6 max-w-md leading-relaxed text-bone/60">
              A robust stack of modern technologies tailored for scalable, high-performance web applications.
            </p>
          </Reveal>
          <div className="mt-12 lg:hidden">
            <TagSphere />
          </div>
          <div className="mt-12 space-y-10">
            {groups.map((group, gi) => (
              <Reveal key={group.title} delay={gi * 0.08}>
                <h3 className="mb-4 flex items-center justify-between border-b border-line pb-3 eyebrow text-muted">
                  {group.title}
                  <span className="text-ember">{String(group.skills.length).padStart(2, "0")}</span>
                </h3>
                <ul className="flex flex-wrap gap-2">
                  {group.skills.map((skill) => (
                    <li
                      key={skill.name}
                      className="group flex items-center gap-2.5 rounded-full border border-line bg-ink/40 px-4 py-2 text-sm text-bone/80 backdrop-blur-sm transition-all hover:-translate-y-0.5 hover:border-ember hover:text-bone"
                    >
                      <span className="text-base text-muted transition-colors group-hover:text-ember">{skill.icon}</span>
                      {skill.name}
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>
        <div className="hidden lg:col-span-6 lg:block">
          <TagSphere />
        </div>
      </div>
    </div>
  </section>
);

export default SkillsSection;
