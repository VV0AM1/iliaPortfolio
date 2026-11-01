"use client";

import { FC, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useIntro, useLenis } from "./SmoothScroll";

const DURATION = 1400;

const Preloader: FC = () => {
  const { finishIntro } = useIntro();
  const lenis = useLenis();
  const [count, setCount] = useState(0);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setVisible(false);
      finishIntro();
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / DURATION);
      setCount(Math.round((1 - Math.pow(1 - p, 3)) * 100));
      if (p < 1) raf = requestAnimationFrame(tick);
      else {
        setVisible(false);
        finishIntro();
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!lenis) return;
    if (visible) lenis.stop();
    else lenis.start();
  }, [lenis, visible]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="preloader"
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-ink p-6 md:p-10"
          exit={{ clipPath: "inset(0 0 100% 0)" }}
          initial={{ clipPath: "inset(0 0 0% 0)" }}
          transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
        >
          <div className="flex justify-between eyebrow text-muted">
            <span>Ilia Akimov</span>
            <span>Portfolio — {new Date().getFullYear()}</span>
          </div>
          <div className="flex items-end justify-between">
            <p className="font-serif italic text-3xl md:text-5xl text-bone/80">
              Crafting interfaces<span className="text-ember">.</span>
            </p>
            <span className="font-sans font-semibold tabular-nums leading-none tracking-[-0.06em] text-[22vw] md:text-[14vw] text-bone">
              {count}
            </span>
          </div>
          <div className="h-px w-full bg-line">
            <div className="h-px bg-ember" style={{ width: `${count}%` }} />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default Preloader;
