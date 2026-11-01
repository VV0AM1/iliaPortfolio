"use client";

import { FC, useEffect, useRef, useState } from "react";
import Image from "next/image";
import { animate, motion, useInView, useScroll, useTransform } from "framer-motion";
import { ArrowDown } from "lucide-react";
import { Reveal, ScrollWords, SectionLabel } from "./ui/primitives";
import { projects } from "../data/projects";

const softSkills = [
  { name: "Strategic Thinking", percent: 85 },
  { name: "Technical Leadership", percent: 80 },
  { name: "Agile Methodology", percent: 90 },
  { name: "Problem Solving", percent: 95 },
];

const stats = [
  { value: 2, suffix: "+", label: "Years building for the web" },
  { value: projects.length, suffix: "", label: "Projects shipped & in progress", pad: true },
  { value: 18, suffix: "%", prefix: "−", label: "Page load cut at CROC" },
];

const Counter: FC<{ value: number; prefix?: string; suffix?: string; pad?: boolean }> = ({
  value,
  prefix = "",
  suffix = "",
  pad,
}) => {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;
    const controls = animate(0, value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => setDisplay(Math.round(v)),
    });
    return () => controls.stop();
  }, [inView, value]);

  return (
    <span ref={ref} className="tabular-nums">
      {prefix}
      {pad ? String(display).padStart(2, "0") : display}
      <span className="text-ember">{suffix}</span>
    </span>
  );
};

const SkillLine: FC<{ name: string; percent: number; index: number }> = ({ name, percent, index }) => (
  <div className="group border-b border-line py-5">
    <div className="mb-3 flex items-baseline justify-between">
      <span className="flex items-baseline gap-4">
        <span className="eyebrow text-muted">0{index + 1}</span>
        <span className="text-lg text-bone md:text-xl">{name}</span>
      </span>
      <span className="font-serif text-2xl italic text-bone/80">{percent}%</span>
    </div>
    <div className="h-px w-full bg-line">
      <motion.div
        className="h-px origin-left bg-ember"
        initial={{ scaleX: 0 }}
        whileInView={{ scaleX: percent / 100 }}
        viewport={{ once: true }}
        transition={{ duration: 1.6, delay: index * 0.1, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  </div>
);

const About: FC = () => {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });

  // Portrait layers drift at different speeds.
  const imageY = useTransform(scrollYProgress, [0, 1], ["-10%", "10%"]);
  const frameY = useTransform(scrollYProgress, [0, 1], [80, -80]);
  const badgeY = useTransform(scrollYProgress, [0, 1], [160, -200]);
  const badgeRotate = useTransform(scrollYProgress, [0, 1], [0, 360]);

  return (
    <section
      id="about"
      ref={ref}
      data-core="0.86,0.72,-1.5,0.42"
      data-core-mobile="0.75,0.82,-3,0.35"
      className="relative py-24 md:py-40"
    >
      <div className="shell grid gap-16 lg:grid-cols-12 lg:gap-12">
        {/* Portrait */}
        <div className="relative lg:col-span-5">
          <div className="relative mx-auto max-w-[460px] lg:sticky lg:top-28">
            <motion.div
              aria-hidden
              style={{ y: frameY }}
              className="absolute -left-4 -top-4 h-full w-full rounded-[2rem] border border-ember/50 md:-left-6 md:-top-6"
            />
            <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] bg-ink-3">
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_35%,rgba(255,90,31,0.35),transparent_60%)]" />
              <motion.div style={{ y: imageY }} className="absolute inset-[-10%_0]">
                <Image
                  src="/images/portfolio.png"
                  alt="Portrait of Ilia Akimov"
                  fill
                  sizes="(min-width: 1024px) 460px, 90vw"
                  className="object-contain object-bottom"
                  priority={false}
                />
              </motion.div>
              <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between eyebrow text-bone/80">
                <span>Ilia Akimov</span>
                <span>Barcelona, ES</span>
              </div>
            </div>

            {/* Rotating badge */}
            <motion.div
              style={{ y: badgeY }}
              className="absolute -right-4 top-10 h-32 w-32 md:-right-12 md:h-36 md:w-36"
            >
              <motion.svg viewBox="0 0 100 100" style={{ rotate: badgeRotate }} className="h-full w-full">
                <defs>
                  <path id="badge-circle" d="M50,50 m-38,0 a38,38 0 1,1 76,0 a38,38 0 1,1 -76,0" />
                </defs>
                <circle cx="50" cy="50" r="49" fill="#0b0b0d" stroke="rgba(236,230,218,0.15)" />
                <text fill="#ece6da" fontSize="7.6" fontFamily="var(--font-mono)" textLength="236" lengthAdjust="spacing">
                  <textPath href="#badge-circle">FRONT-END DEVELOPER • OPEN TO WORK •</textPath>
                </text>
              </motion.svg>
              <span className="absolute inset-0 m-auto flex h-11 w-11 items-center justify-center rounded-full bg-ember text-ink">
                <ArrowDown size={18} />
              </span>
            </motion.div>
          </div>
        </div>

        {/* Story */}
        <div className="lg:col-span-7 lg:pl-8">
          <SectionLabel index="01">About</SectionLabel>

          <ScrollWords
            className="mt-8 text-3xl font-medium leading-[1.15] tracking-tight text-bone md:text-5xl"
            text="I turn sophisticated designs into fast, accessible, tactile interfaces. While hard skills build the product, soft skills build the team — clear communication, proactive leadership and adaptive problem-solving."
            highlight={["tactile", "team"]}
          />

          <div className="mt-16 grid grid-cols-3 gap-4 border-y border-line py-8 md:gap-8">
            {stats.map((stat) => (
              <Reveal key={stat.label}>
                <div className="text-4xl font-semibold tracking-tight text-bone md:text-6xl">
                  <Counter value={stat.value} prefix={stat.prefix} suffix={stat.suffix} pad={stat.pad} />
                </div>
                <p className="mt-2 text-xs leading-snug text-muted md:text-sm">{stat.label}</p>
              </Reveal>
            ))}
          </div>

          <div className="mt-16">
            <h3 className="eyebrow mb-4 text-muted">Beyond the code</h3>
            {softSkills.map((skill, i) => (
              <SkillLine key={skill.name} {...skill} index={i} />
            ))}
          </div>

          <Reveal className="mt-12">
            <a
              href="/images/resume.pdf"
              download
              className="group inline-flex items-center gap-4 text-lg text-bone"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-line transition-all group-hover:border-ember group-hover:bg-ember group-hover:text-ink">
                <ArrowDown size={20} />
              </span>
              <span className="border-b border-line pb-1 transition-colors group-hover:border-ember">
                Download résumé
              </span>
            </a>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default About;
