"use client";

import { CSSProperties, FC, useRef } from "react";
import Image from "next/image";
import { motion, MotionValue, useSpring } from "framer-motion";
import { ArrowUpRight, Github } from "lucide-react";
import { Project } from "../../types";

interface ProjectCardProps {
  project: Project;
  index: number;
  total: number;
  /** Horizontal drift for the image inside its frame (parallax). */
  imageX?: MotionValue<string>;
  className?: string;
  style?: CSSProperties;
}

const splitTitle = (title: string) => {
  const [name, ...rest] = title.split(" - ");
  return { name, tagline: rest.join(" - ") };
};

const ProjectCard: FC<ProjectCardProps> = ({ project, index, total, imageX, className, style }) => {
  const ref = useRef<HTMLElement>(null);
  const rotateX = useSpring(0, { stiffness: 150, damping: 18 });
  const rotateY = useSpring(0, { stiffness: 150, damping: 18 });
  const { name, tagline } = splitTitle(project.title);

  return (
    <motion.article
      ref={ref}
      style={{ ...style, rotateX, rotateY, transformPerspective: 1400 }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        rotateY.set(((e.clientX - r.left) / r.width - 0.5) * 7);
        rotateX.set(-((e.clientY - r.top) / r.height - 0.5) * 7);
      }}
      onPointerLeave={() => {
        rotateX.set(0);
        rotateY.set(0);
      }}
      className={`group relative flex flex-col overflow-hidden rounded-[1.75rem] border border-line bg-ink-2 ${className ?? ""}`}
    >
      <a
        href={project.url}
        target="_blank"
        rel="noopener noreferrer"
        data-cursor="Visit"
        aria-label={`Visit ${name}`}
        className="relative block aspect-[16/10] overflow-hidden bg-ink-3"
      >
        <motion.div style={{ x: imageX }} className={`absolute inset-y-0 ${imageX ? "-inset-x-[8%]" : "inset-x-0"}`}>
          <Image
            src={project.image}
            alt={project.title}
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            className={`object-cover object-top transition-transform duration-[1200ms] ease-out-expo group-hover:scale-[1.06] ${
              project.wip ? "grayscale-[60%]" : ""
            }`}
          />
        </motion.div>
        <div className="absolute inset-0 bg-gradient-to-t from-ink-2 via-transparent to-transparent opacity-90" />
        <div className="absolute left-5 top-5 flex items-center gap-2">
          <span className="rounded-full bg-ink/70 px-3 py-1 eyebrow text-bone backdrop-blur-md">
            {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
          </span>
          {project.wip && (
            <span className="rounded-full bg-ember px-3 py-1 eyebrow text-ink">In progress</span>
          )}
        </div>
      </a>

      <div className="flex flex-1 flex-col gap-5 p-6 md:p-8">
        <div className="flex items-start justify-between gap-6">
          <div>
            <h3 className="text-3xl font-semibold tracking-tight text-bone md:text-4xl">{name}</h3>
            {tagline && <p className="mt-1 font-serif text-xl italic text-bone/60">{tagline}</p>}
          </div>
          <div className="flex shrink-0 gap-2">
            {project.repo && (
              <a
                href={project.repo}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${name} source code`}
                className="flex h-12 w-12 items-center justify-center rounded-full border border-line text-bone transition-colors hover:border-bone"
              >
                <Github size={18} />
              </a>
            )}
            <a
              href={project.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Open ${name}`}
              className="flex h-12 w-12 items-center justify-center rounded-full bg-bone text-ink transition-all group-hover:bg-ember"
            >
              <ArrowUpRight size={20} className="transition-transform duration-500 group-hover:rotate-45" />
            </a>
          </div>
        </div>
        <p className="max-w-xl text-sm leading-relaxed text-bone/60 md:text-base">{project.description}</p>
        <div className="mt-auto flex flex-wrap gap-2 border-t border-line pt-5">
          {project.tags.map((tag) => (
            <span key={tag} className="eyebrow rounded-full border border-line px-3 py-1 text-[0.65rem] text-bone/70">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </motion.article>
  );
};

export default ProjectCard;
