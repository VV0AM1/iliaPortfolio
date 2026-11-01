"use client";

import { FC, useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import ProjectCard from "./cards/ProjectCard";
import { MaskLines, Reveal, SectionLabel } from "./ui/primitives";
import { projects } from "../data/projects";

const Heading: FC = () => (
  <>
    <SectionLabel index="03">Selected work</SectionLabel>
    <h2 className="mt-8 text-6xl font-semibold leading-[0.9] tracking-[-0.05em] text-bone md:text-8xl">
      <MaskLines
        lines={[
          "Featured",
          <span key="p" className="font-serif font-normal italic">
            projects{" "}
            <span className="font-sans text-2xl not-italic tracking-normal text-ember md:text-3xl">({String(projects.length).padStart(2, "0")})</span>
          </span>,
        ]}
      />
    </h2>
  </>
);

const GithubCta: FC<{ className?: string }> = ({ className }) => (
  <a
    href="https://github.com/VV0AM1"
    target="_blank"
    rel="noopener noreferrer"
    className={`group flex flex-col items-center justify-center gap-4 rounded-full border border-line text-center transition-colors hover:border-ember hover:bg-ember hover:text-ink ${className ?? ""}`}
  >
    <ArrowUpRight size={36} className="transition-transform duration-500 group-hover:rotate-45" />
    <span className="font-serif text-3xl italic">More on GitHub</span>
  </a>
);

/** Desktop: the section pins and vertical scroll drives the cards sideways. */
const HorizontalTrack: FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const [distance, setDistance] = useState(0);

  useEffect(() => {
    const measure = () => {
      if (trackRef.current) setDistance(Math.max(0, trackRef.current.scrollWidth - window.innerWidth));
    };
    measure();
    const observer = new ResizeObserver(measure);
    if (trackRef.current) observer.observe(trackRef.current);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const x = useTransform(scrollYProgress, [0, 1], [0, -distance]);
  const imageX = useTransform(scrollYProgress, [0, 1], ["5%", "-5%"]);
  const ghostX = useTransform(scrollYProgress, [0, 1], ["10%", "-40%"]);

  return (
    <div ref={sectionRef} className="relative hidden lg:block" style={{ height: `calc(100vh + ${distance}px)` }}>
      <div className="sticky top-0 flex h-screen flex-col justify-center overflow-hidden">
        {/* Giant ghost word sliding slower than the cards */}
        <motion.span
          aria-hidden
          style={{ x: ghostX }}
          className="pointer-events-none absolute bottom-[4vh] left-0 select-none whitespace-nowrap text-[22vw] font-semibold uppercase leading-none tracking-[-0.06em] text-outline opacity-40"
        >
          Selected works
        </motion.span>

        <motion.div ref={trackRef} style={{ x }} className="relative flex items-stretch gap-8 px-[clamp(1rem,4vw,3.5rem)]">
          <div className="flex w-[34vw] max-w-[520px] shrink-0 flex-col justify-center pr-8">
            <Heading />
            <p className="mt-8 max-w-sm leading-relaxed text-bone/60">
              A mix of full-stack products, client sites and experiments — each one shipped with care for
              performance and detail.
            </p>
            <span className="mt-10 flex items-center gap-3 eyebrow text-muted">
              Keep scrolling <ArrowRight size={14} className="text-ember" />
            </span>
          </div>

          {projects.map((project, i) => (
            <ProjectCard
              key={project.title}
              project={project}
              index={i}
              total={projects.length}
              imageX={imageX}
              className="shrink-0"
              // Bounded by viewport height too, so the card never overflows short screens.
              style={{ width: "min(46vw, 700px, calc((100vh - 380px) * 1.6))" }}
            />
          ))}

          <div className="flex shrink-0 items-center pl-8 pr-[10vw]">
            <GithubCta className="h-[22rem] w-[22rem]" />
          </div>
        </motion.div>

        <div className="shell absolute inset-x-0 bottom-8 flex items-center gap-6">
          <span className="eyebrow text-muted">Progress</span>
          <div className="h-px flex-1 bg-line">
            <motion.div style={{ scaleX: scrollYProgress }} className="h-px origin-left bg-ember" />
          </div>
        </div>
      </div>
    </div>
  );
};

const VerticalList: FC = () => (
  <div className="shell py-24 lg:hidden">
    <Heading />
    <div className="mt-14 grid gap-8 md:grid-cols-2">
      {projects.map((project, i) => (
        <Reveal key={project.title} delay={(i % 2) * 0.1}>
          <ProjectCard project={project} index={i} total={projects.length} className="h-full" />
        </Reveal>
      ))}
    </div>
    <div className="mt-14 flex justify-center">
      <GithubCta className="h-56 w-56" />
    </div>
  </div>
);

const ProjectShowcase: FC = () => (
  <section id="projects" data-core="0.9,-0.78,-3.5,0.5" data-core-mobile="0,-1.8,-4,0.3" className="relative">
    <HorizontalTrack />
    <VerticalList />
  </section>
);

export default ProjectShowcase;
