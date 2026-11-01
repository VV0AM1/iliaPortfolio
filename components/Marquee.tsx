"use client";

import { FC, ReactNode, useRef } from "react";
import {
  motion,
  useAnimationFrame,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
} from "framer-motion";

/** Infinite row whose speed and direction react to scroll velocity. */
const VelocityRow: FC<{ children: ReactNode; baseVelocity: number }> = ({ children, baseVelocity }) => {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const factor = useTransform(velocity, [0, 1000], [0, 4], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);
  const direction = useRef(1);

  useAnimationFrame((_, delta) => {
    let move = direction.current * baseVelocity * (delta / 1000);
    if (factor.get() < 0) direction.current = -1;
    else if (factor.get() > 0) direction.current = 1;
    move += direction.current * move * factor.get();
    baseX.set(baseX.get() + move);
  });

  return (
    <div className="flex overflow-hidden whitespace-nowrap">
      <motion.div className="flex shrink-0" style={{ x }}>
        {children}
        {children}
      </motion.div>
    </div>
  );
};

const stack = ["React", "Next.js", "TypeScript", "Three.js", "Framer Motion", "Tailwind", "NestJS", "PostgreSQL", "Prisma", "Docker"];
const words = ["Design", "Develop", "Animate", "Optimise", "Ship"];

const Marquee: FC = () => (
  <section aria-label="Tech stack" className="relative overflow-hidden py-16 md:py-24">
    <div className="-rotate-2 border-y border-line bg-ink/80 py-5 backdrop-blur-sm">
      <VelocityRow baseVelocity={-2.5}>
        {stack.map((item) => (
          <span key={item} className="flex items-center gap-8 pr-8 text-4xl font-semibold uppercase tracking-tight text-bone md:text-6xl">
            {item}
            <span className="text-2xl text-ember md:text-4xl">✦</span>
          </span>
        ))}
      </VelocityRow>
    </div>
    <div className="mt-4 rotate-1 py-2">
      <VelocityRow baseVelocity={2}>
        {words.map((item) => (
          <span key={item} className="flex items-center gap-8 pr-8 font-serif text-4xl italic text-outline md:text-6xl">
            {item}
            <span className="h-2 w-2 rounded-full bg-ember/70" />
          </span>
        ))}
      </VelocityRow>
    </div>
  </section>
);

export default Marquee;
