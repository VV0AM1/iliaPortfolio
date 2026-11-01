"use client";

import { createContext, ReactNode, useContext, useEffect, useState } from "react";
import Lenis from "lenis";
import { MotionConfig } from "framer-motion";

interface AppState {
  lenis: Lenis | null;
  introDone: boolean;
  finishIntro: () => void;
}

const AppContext = createContext<AppState>({
  lenis: null,
  introDone: true,
  finishIntro: () => {},
});

export const useLenis = () => useContext(AppContext).lenis;
export const useIntro = () => {
  const { introDone, finishIntro } = useContext(AppContext);
  return { introDone, finishIntro };
};

/**
 * Lenis smooth scrolling + shared intro state (the preloader flips `introDone`,
 * hero entrance animations wait on it). Disabled for reduced-motion users.
 */
export default function SmoothScroll({ children }: { children: ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);
  const [introDone, setIntroDone] = useState(false);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const instance = new Lenis({
      duration: 1.15,
      autoRaf: true,
      anchors: true,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    });
    setLenis(instance);
    return () => instance.destroy();
  }, []);

  return (
    <AppContext.Provider value={{ lenis, introDone, finishIntro: () => setIntroDone(true) }}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </AppContext.Provider>
  );
}
