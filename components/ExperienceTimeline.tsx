"use client";

import { FC, useRef } from "react";
import { motion, useScroll, useSpring } from "framer-motion";
import { MaskLines, Reveal, SectionLabel } from "./ui/primitives";
import { experiences } from "../data/experience";

// Most recent role first.
const timeline = [...experiences].reverse();

const ExperienceTimeline: FC = () => {
  const listRef = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 0.7", "end 0.6"] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  return (
    <section
      id="experience"
      data-core="0.82,0.25,-2,0.6"
      data-core-mobile="0.75,0.85,-3,0.32"
      className="relative py-24 md:py-40"
    >
      <div className="shell">
        <div className="grid gap-8 md:grid-cols-12 md:items-end">
          <div className="md:col-span-8">
            <SectionLabel index="04">Experience</SectionLabel>
            <h2 className="mt-8 text-5xl font-semibold leading-[0.95] tracking-[-0.04em] text-bone md:text-7xl">
              <MaskLines
                lines={[
                  "Where I've",
                  <span key="w" className="font-serif font-normal italic">
                    made an impact<span className="text-ember">.</span>
                  </span>,
                ]}
              />
            </h2>
          </div>
          <Reveal className="md:col-span-4">
            <p className="leading-relaxed text-bone/60">
              From agency internships to e-commerce in Barcelona — shipping production code for real users.
            </p>
          </Reveal>
        </div>

        <ol ref={listRef} className="relative mt-20 md:mt-28">
          {/* Track + scroll-linked fill */}
          <span aria-hidden className="absolute bottom-0 left-[7px] top-0 w-px bg-line md:left-[calc(25%+7px)]" />
          <motion.span
            aria-hidden
            style={{ scaleY: progress }}
            className="absolute bottom-0 left-[7px] top-0 w-px origin-top bg-ember md:left-[calc(25%+7px)]"
          />

          {timeline.map((exp, i) => (
            <li key={exp.company} className="relative grid gap-4 pb-20 pl-10 last:pb-0 md:grid-cols-4 md:gap-0 md:pl-0">
              <motion.span
                aria-hidden
                initial={{ scale: 0 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true, margin: "-30% 0px" }}
                transition={{ type: "spring", stiffness: 300, damping: 18 }}
                className="absolute left-0 top-1.5 flex h-[15px] w-[15px] items-center justify-center rounded-full border border-ember bg-ink md:left-[25%]"
              >
                <span className="h-[5px] w-[5px] rounded-full bg-ember" />
              </motion.span>

              <Reveal className="md:pr-12">
                <p className="eyebrow text-ember">{exp.date}</p>
                <p className="mt-2 text-sm text-muted">{exp.company}</p>
              </Reveal>

              <Reveal delay={0.1} className="md:col-span-3 md:pl-16">
                <div className="flex items-start gap-4">
                  <span className="mt-1 hidden h-10 w-10 shrink-0 items-center justify-center rounded-full border border-line text-bone/70 md:flex">
                    {exp.icon}
                  </span>
                  <div className="flex-1">
                    <h3 className="text-3xl font-medium tracking-tight text-bone md:text-4xl">
                      {exp.title}
                      {i === 0 && (
                        <span className="ml-3 inline-block translate-y-[-0.4em] rounded-full bg-ember/15 px-2.5 py-1 align-middle eyebrow text-[0.6rem] text-ember">
                          Now
                        </span>
                      )}
                    </h3>
                    <ul className="mt-6 space-y-3">
                      {exp.description.map((line) => (
                        <li key={line} className="flex gap-4 leading-relaxed text-bone/65">
                          <span className="mt-[0.7em] h-px w-4 shrink-0 bg-ember" />
                          {line}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-6 flex flex-wrap gap-2">
                      {exp.tech.map((tech) => (
                        <span key={tech} className="eyebrow rounded-full border border-line px-3 py-1 text-[0.65rem] text-bone/70">
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default ExperienceTimeline;
