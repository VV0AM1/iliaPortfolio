"use client";

import { FC } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDownRight, ArrowUpRight, Github, Linkedin, Mail } from "lucide-react";
import { Magnetic, MaskLines } from "./ui/primitives";
import { useIntro } from "./SmoothScroll";

const socials = [
  { label: "GitHub", icon: Github, url: "https://github.com/VV0AM1" },
  {
    label: "LinkedIn",
    icon: Linkedin,
    url: "https://www.linkedin.com/in/ilia-akimov-74889133b?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app",
  },
  { label: "Email", icon: Mail, url: "mailto:serleb2000@gmail.com" },
];

const HomeHero: FC = () => {
  const { introDone } = useIntro();
  // Page scroll (not a measured target) so the server and first client render agree.
  const { scrollY } = useScroll();

  // Each layer moves at its own rate as the hero scrolls away.
  const firstLineX = useTransform(scrollY, [0, 900], ["0%", "-18%"]);
  const secondLineX = useTransform(scrollY, [0, 900], ["0%", "14%"]);
  const metaY = useTransform(scrollY, [0, 900], [0, -120]);
  const fade = useTransform(scrollY, [0, 520], [1, 0]);
  const glowScale = useTransform(scrollY, [0, 900], [1, 1.6]);

  return (
    <section
      id="top"
      data-core="0.56,0.02,0,1"
      data-core-mobile="0.3,0.6,-1,0.45"
      className="relative flex min-h-[100svh] flex-col overflow-hidden pt-28 md:pt-32"
    >
      {/* Ember glow sitting behind the 3D core */}
      <motion.div
        aria-hidden
        style={{ scale: glowScale }}
        className="pointer-events-none absolute right-[-10%] top-[10%] h-[70vh] w-[70vh] rounded-full bg-ember/20 blur-[140px] md:right-[8%]"
      />

      <div className="shell relative flex flex-1 flex-col">
        {/* Scroll-linked values live on wrappers; entrance animations on inner elements,
            otherwise the entrance tween would overwrite the shared `fade` value. */}
        <motion.div style={{ y: metaY, opacity: fade }}>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: introDone ? 1 : 0 }}
            transition={{ duration: 1, delay: 0.3 }}
            className="grid grid-cols-2 gap-6 eyebrow text-muted md:grid-cols-4"
          >
            <span className="flex items-center gap-2 text-bone">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-ember opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-ember" />
              </span>
              Available for work
            </span>
            <span className="hidden md:block">Freelance &amp; Full-time</span>
            <span className="hidden md:block">41.38° N, 2.17° E</span>
            <span className="text-right">Portfolio ©{new Date().getFullYear()}</span>
          </motion.div>
        </motion.div>

        <div className="mt-auto pb-8 md:pb-12">
          <h1 className="font-sans font-semibold uppercase leading-[0.82] tracking-[-0.055em] text-bone">
            <motion.span style={{ x: firstLineX }} className="block">
              <MaskLines
                animateNow={introDone}
                delay={0.1}
                lines={[
                  <span key="1" className="text-[clamp(4.5rem,17vw,17rem)]">
                    Ilia
                  </span>,
                ]}
              />
            </motion.span>
            <motion.span style={{ x: secondLineX }} className="block md:pl-[18vw]">
              <MaskLines
                animateNow={introDone}
                delay={0.22}
                lines={[
                  <span
                    key="2"
                    className="font-serif text-[clamp(4.5rem,17vw,17rem)] normal-case italic font-normal tracking-[-0.03em]"
                  >
                    Akimov<span className="text-ember">.</span>
                  </span>,
                ]}
              />
            </motion.span>
          </h1>

          <motion.div style={{ opacity: fade }}>
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={introDone ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 1, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="mt-10 grid gap-8 md:mt-14 md:grid-cols-12 md:items-end"
            >
              <p className="max-w-md text-lg leading-relaxed text-bone/70 md:col-span-5 md:text-xl">
                Senior Front-End Developer crafting{" "}
                <span className="font-serif text-2xl italic text-bone md:text-[1.6rem]">exceptional</span> digital
                experiences with Next.js, React, and modern web technologies.
              </p>

              <div className="flex flex-wrap items-center gap-4 md:col-span-4">
                <Magnetic>
                  <a
                    href="#projects"
                    className="group flex items-center gap-3 rounded-full bg-bone py-2 pl-6 pr-2 font-medium text-ink transition-colors hover:bg-ember"
                  >
                    View selected work
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-bone transition-transform group-hover:rotate-[-45deg]">
                      <ArrowDownRight size={18} />
                    </span>
                  </a>
                </Magnetic>
                <a
                  href="/images/resume.pdf"
                  download
                  className="group flex items-center gap-1.5 border-b border-line pb-1 text-sm text-bone/80 transition-colors hover:border-ember hover:text-bone"
                >
                  Résumé (PDF)
                  <ArrowUpRight
                    size={14}
                    className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </a>
              </div>

              <div className="flex items-center gap-2 md:col-span-3 md:justify-end">
                {socials.map(({ label, icon: Icon, url }) => (
                  <a
                    key={label}
                    href={url}
                    target={url.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    aria-label={label}
                    className="flex h-11 w-11 items-center justify-center rounded-full border border-line text-bone/70 transition-all hover:-translate-y-1 hover:border-ember hover:text-ember"
                  >
                    <Icon size={18} />
                  </a>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </div>

        <motion.div
          style={{ opacity: fade }}
          className="flex items-center justify-between border-t border-line py-5 eyebrow text-muted"
        >
          <span>Scroll to explore</span>
          <span className="relative h-8 w-px overflow-hidden bg-line">
            <motion.span
              className="absolute left-0 top-0 h-1/2 w-px bg-ember"
              animate={{ y: ["-100%", "200%"] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
            />
          </span>
          <span className="hidden sm:inline">Next.js · React · Motion</span>
        </motion.div>
      </div>
    </section>
  );
};

export default HomeHero;
