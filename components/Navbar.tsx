"use client";

import { FC, useEffect, useState } from "react";
import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { LocalTime } from "./ui/primitives";
import { useIntro, useLenis } from "./SmoothScroll";

const navItems = [
  { label: "About", href: "#about" },
  { label: "Services", href: "#services" },
  { label: "Work", href: "#projects" },
  { label: "Experience", href: "#experience" },
  { label: "Skills", href: "#skills" },
  { label: "Contact", href: "#contact" },
];

const Navbar: FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState("");
  const { scrollY } = useScroll();
  const { introDone } = useIntro();
  const lenis = useLenis();

  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 400 && !isOpen);
    setScrolled(y > 40);
  });

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setActive(`#${entry.target.id}`);
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    navItems.forEach(({ href }) => {
      const el = document.querySelector(href);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!lenis) return;
    if (isOpen) lenis.stop();
    else lenis.start();
  }, [isOpen, lenis]);

  return (
    <>
      <motion.header
        initial={{ y: -100, opacity: 0 }}
        animate={{ y: hidden ? -100 : 0, opacity: introDone ? 1 : 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="fixed inset-x-0 top-0 z-50"
      >
        <div className="shell flex items-center justify-between py-4 md:py-5">
          <a href="#top" className="group flex items-center gap-3" aria-label="Ilia Akimov — back to top">
            <span className="relative flex h-10 w-10 items-center justify-center overflow-hidden rounded-full border border-line font-serif text-lg italic text-bone transition-colors group-hover:border-ember">
              ia
              <span className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-ember" />
            </span>
            <span className="hidden flex-col leading-tight sm:flex">
              <span className="text-sm font-medium text-bone">Ilia Akimov</span>
              <span className="eyebrow text-[0.62rem] text-muted">
                Barcelona · <LocalTime />
              </span>
            </span>
          </a>

          <nav
            className={`hidden items-center gap-1 rounded-full border p-1.5 transition-all duration-500 lg:flex ${
              scrolled ? "border-line bg-ink/70 backdrop-blur-xl" : "border-transparent"
            }`}
          >
            {navItems.map((item) => {
              const isActive = active === item.href;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`relative rounded-full px-4 py-2 text-sm transition-colors ${
                    isActive ? "text-ink" : "text-bone/70 hover:text-bone"
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full bg-bone"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className="relative">{item.label}</span>
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="#contact"
              className="group hidden items-center gap-2 rounded-full bg-ember px-5 py-2.5 text-sm font-medium text-ink transition-colors hover:bg-bone md:inline-flex"
            >
              Let&apos;s talk
              <ArrowUpRight size={16} className="transition-transform group-hover:rotate-45" />
            </a>
            <button
              onClick={() => setIsOpen(!isOpen)}
              aria-expanded={isOpen}
              aria-label={isOpen ? "Close menu" : "Open menu"}
              className="relative flex h-11 w-11 items-center justify-center rounded-full border border-line bg-ink/60 backdrop-blur-xl lg:hidden"
            >
              <span
                className={`absolute h-px w-5 bg-bone transition-transform duration-300 ${
                  isOpen ? "rotate-45" : "-translate-y-[4px]"
                }`}
              />
              <span
                className={`absolute h-px w-5 bg-bone transition-transform duration-300 ${
                  isOpen ? "-rotate-45" : "translate-y-[4px]"
                }`}
              />
            </button>
          </div>
        </div>
      </motion.header>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ clipPath: "circle(0% at 100% 0%)" }}
            animate={{ clipPath: "circle(150% at 100% 0%)" }}
            exit={{ clipPath: "circle(0% at 100% 0%)" }}
            transition={{ duration: 0.7, ease: [0.76, 0, 0.24, 1] }}
            className="fixed inset-0 z-40 flex flex-col justify-between bg-ink-2 px-6 pb-10 pt-28 lg:hidden"
          >
            <nav className="flex flex-col">
              {navItems.map((item, i) => (
                <motion.a
                  key={item.href}
                  href={item.href}
                  onClick={() => setIsOpen(false)}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + i * 0.06, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                  className="flex items-baseline gap-4 border-b border-line py-4"
                >
                  <span className="eyebrow text-ember">0{i + 1}</span>
                  <span className="font-serif text-5xl italic text-bone">{item.label}</span>
                </motion.a>
              ))}
            </nav>
            <div className="flex items-end justify-between eyebrow text-muted">
              <span>serleb2000@gmail.com</span>
              <LocalTime />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default Navbar;
