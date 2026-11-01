"use client";

import { FC, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowUp } from "lucide-react";
import { LocalTime } from "./ui/primitives";
import { useLenis } from "./SmoothScroll";

const links = [
  { label: "GitHub", url: "https://github.com/VV0AM1" },
  {
    label: "LinkedIn",
    url: "https://www.linkedin.com/in/ilia-akimov-74889133b?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app",
  },
  { label: "Website", url: "https://iliaakimov.netlify.app" },
  { label: "Résumé", url: "/images/resume.pdf" },
];

const Footer: FC = () => {
  const ref = useRef<HTMLElement>(null);
  const lenis = useLenis();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });
  const nameY = useTransform(scrollYProgress, [0, 1], ["60%", "0%"]);
  const nameOpacity = useTransform(scrollYProgress, [0, 1], [0.2, 1]);

  const toTop = () => {
    if (lenis) lenis.scrollTo(0, { duration: 2 });
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <footer
      ref={ref}
      data-core="0,-0.4,-7,1.4"
      data-core-mobile="0,-0.3,-6,0.8"
      className="relative overflow-hidden border-t border-line pt-16"
    >
      <div className="shell">
        <div className="grid gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-serif text-3xl italic leading-tight text-bone md:text-4xl">
              Open to freelance projects and full-time roles<span className="text-ember">.</span>
            </p>
          </div>
          <nav className="grid grid-cols-2 gap-3 md:col-span-4 md:col-start-7">
            {links.map((link) => (
              <a
                key={link.label}
                href={link.url}
                target={link.url.startsWith("http") ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="group flex items-center gap-2 text-bone/70 transition-colors hover:text-bone"
              >
                <span className="h-px w-4 bg-line transition-all group-hover:w-8 group-hover:bg-ember" />
                {link.label}
              </a>
            ))}
          </nav>
          <div className="flex md:col-span-2 md:justify-end">
            <button
              onClick={toTop}
              aria-label="Back to top"
              className="flex h-14 w-14 items-center justify-center rounded-full border border-line text-bone transition-colors hover:border-ember hover:bg-ember hover:text-ink"
            >
              <ArrowUp size={20} />
            </button>
          </div>
        </div>
      </div>

      <motion.div
        style={{ y: nameY, opacity: nameOpacity }}
        aria-hidden
        className="mt-16 select-none whitespace-nowrap text-center font-semibold uppercase leading-[0.78] tracking-[-0.06em] text-bone text-[15.5vw]"
      >
        Ilia <span className="font-serif font-normal normal-case italic tracking-[-0.03em] text-ember">Akimov</span>
      </motion.div>

      <div className="shell flex flex-col justify-between gap-2 border-t border-line py-6 eyebrow text-muted md:flex-row">
        <span>© {new Date().getFullYear()} Ilia Akimov. All rights reserved.</span>
        <span>Barcelona — <LocalTime /></span>
        <span>Designed &amp; built with Next.js + Three.js</span>
      </div>
    </footer>
  );
};

export default Footer;
