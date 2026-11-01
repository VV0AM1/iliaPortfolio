"use client";

import { FC, ReactNode, useEffect, useRef, useState } from "react";
import { motion, MotionValue, useMotionValue, useScroll, useSpring, useTransform } from "framer-motion";

const EASE = [0.16, 1, 0.3, 1] as const;

/** Fade + rise when scrolled into view. */
export const Reveal: FC<{ children: ReactNode; delay?: number; className?: string; y?: number }> = ({
  children,
  delay = 0,
  className,
  y = 40,
}) => (
  <motion.div
    className={className}
    initial={{ opacity: 0, y }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true, margin: "-10% 0px" }}
    transition={{ duration: 1, delay, ease: EASE }}
  >
    {children}
  </motion.div>
);

/**
 * Each line slides up from behind a mask. Pass lines as an array of nodes.
 * The in-view trigger sits on the wrapper: the masked lines start fully clipped,
 * and IntersectionObserver never reports a clipped element as visible.
 */
export const MaskLines: FC<{
  lines: ReactNode[];
  className?: string;
  lineClassName?: string;
  delay?: number;
  animateNow?: boolean;
}> = ({ lines, className, lineClassName, delay = 0, animateNow }) => (
  <motion.span
    className={`block ${className ?? ""}`}
    initial="hidden"
    {...(animateNow === undefined
      ? { whileInView: "visible", viewport: { once: true, margin: "-10% 0px" } }
      : { animate: animateNow ? "visible" : "hidden" })}
  >
    {lines.map((line, i) => (
      <span key={i} className={`block overflow-hidden pb-[0.08em] -mb-[0.08em] ${lineClassName ?? ""}`}>
        <motion.span
          className="block will-change-transform"
          variants={{
            hidden: { y: "110%" },
            visible: { y: "0%", transition: { duration: 1.1, delay: delay + i * 0.08, ease: EASE } },
          }}
        >
          {line}
        </motion.span>
      </span>
    ))}
  </motion.span>
);

/** "(01) — About" style section label. */
export const SectionLabel: FC<{ index: string; children: ReactNode; className?: string }> = ({
  index,
  children,
  className,
}) => (
  <div className={`flex items-center gap-3 eyebrow text-muted ${className ?? ""}`}>
    <span className="text-ember">({index})</span>
    <span className="h-px w-8 bg-line" />
    <span>{children}</span>
  </div>
);

/** Element that drifts toward the pointer while hovered. */
export const Magnetic: FC<{ children: ReactNode; strength?: number; className?: string }> = ({
  children,
  strength = 0.35,
  className,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const x = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 });
  const y = useSpring(useMotionValue(0), { stiffness: 200, damping: 15 });

  return (
    <motion.div
      ref={ref}
      className={`inline-block ${className ?? ""}`}
      style={{ x, y }}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - (r.left + r.width / 2)) * strength);
        y.set((e.clientY - (r.top + r.height / 2)) * strength);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
};

/** Paragraph whose words light up one by one as it scrolls through the viewport. */
export const ScrollWords: FC<{ text: string; className?: string; highlight?: string[] }> = ({
  text,
  className,
  highlight = [],
}) => {
  const ref = useRef<HTMLParagraphElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  const words = text.split(" ");

  return (
    <p ref={ref} className={className}>
      {words.map((word, i) => (
        <Word
          key={i}
          progress={scrollYProgress}
          range={[i / words.length, (i + 1) / words.length]}
          accent={highlight.includes(word.replace(/[^\w-]/g, ""))}
        >
          {word}
        </Word>
      ))}
    </p>
  );
};

const Word: FC<{ children: string; progress: MotionValue<number>; range: [number, number]; accent: boolean }> = ({
  children,
  progress,
  range,
  accent,
}) => {
  const opacity = useTransform(progress, range, [0.15, 1]);
  return (
    <motion.span
      style={{ opacity }}
      className={`inline-block mr-[0.25em] ${accent ? "font-serif italic text-ember" : ""}`}
    >
      {children}
    </motion.span>
  );
};

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const update = () => setMatches(mql.matches);
    update();
    mql.addEventListener("change", update);
    return () => mql.removeEventListener("change", update);
  }, [query]);
  return matches;
}

/** Live clock for Barcelona; renders nothing on the server to avoid hydration drift. */
export const LocalTime: FC<{ className?: string }> = ({ className }) => {
  const [time, setTime] = useState("");
  useEffect(() => {
    const fmt = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Europe/Madrid",
    });
    const update = () => setTime(fmt.format(new Date()));
    update();
    const id = setInterval(update, 15000);
    return () => clearInterval(id);
  }, []);
  return <span className={`tabular-nums ${className ?? ""}`}>{time || "--:--"} CET</span>;
};
