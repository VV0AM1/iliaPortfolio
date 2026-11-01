"use client";

import { FC, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import { SectionLabel } from "./ui/primitives";
import { testimonials } from "../data/testimonials";

const AUTOPLAY_MS = 7000;

const TestimonialCarousel: FC = () => {
  const [[index, direction], setState] = useState([0, 1]);
  const [paused, setPaused] = useState(false);
  const current = testimonials[index];

  const go = (dir: number) =>
    setState(([i]) => [(i + dir + testimonials.length) % testimonials.length, dir]);

  useEffect(() => {
    if (paused) return;
    const id = setTimeout(() => go(1), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [index, paused]);

  return (
    <section
      id="testimonials"
      data-core="0.75,-0.25,-2.5,0.5"
      data-core-mobile="-0.75,0.85,-3,0.3"
      className="relative py-24 md:py-40"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
    >
      <div className="shell">
        <div className="flex items-center justify-between">
          <SectionLabel index="06">Kind words</SectionLabel>
          <span className="eyebrow text-muted tabular-nums">
            <span className="text-bone">{String(index + 1).padStart(2, "0")}</span> / {String(testimonials.length).padStart(2, "0")}
          </span>
        </div>

        <div className="relative mt-12 min-h-[22rem] md:mt-16 md:min-h-[26rem]">
          <span aria-hidden className="absolute -left-2 -top-10 font-serif text-[10rem] leading-none text-ember/30 md:-left-8 md:-top-16 md:text-[16rem]">
            &ldquo;
          </span>
          <AnimatePresence mode="wait" custom={direction}>
            <motion.figure
              key={index}
              custom={direction}
              initial={{ opacity: 0, x: direction * 60, filter: "blur(8px)" }}
              animate={{ opacity: 1, x: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, x: direction * -60, filter: "blur(8px)" }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="relative"
            >
              <blockquote className="max-w-5xl font-serif text-4xl leading-[1.12] text-bone md:text-6xl lg:text-7xl">
                {current.text}
              </blockquote>
              <figcaption className="mt-12 flex flex-wrap items-center gap-x-6 gap-y-3">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-bone font-serif text-xl italic text-ink">
                  {current.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                </span>
                <span>
                  <span className="block text-lg font-medium text-bone">{current.name}</span>
                  <span className="block text-sm text-muted">{current.role}</span>
                </span>
                <span className="flex gap-1" aria-label={`${current.rating} out of 5 stars`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      size={14}
                      className={i < current.rating ? "fill-ember text-ember" : "fill-transparent text-line"}
                    />
                  ))}
                </span>
              </figcaption>
            </motion.figure>
          </AnimatePresence>
        </div>

        <div className="mt-12 flex items-center gap-6">
          <button
            onClick={() => go(-1)}
            aria-label="Previous testimonial"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-line text-bone transition-colors hover:border-bone hover:bg-bone hover:text-ink"
          >
            <ArrowLeft size={20} />
          </button>
          <button
            onClick={() => go(1)}
            aria-label="Next testimonial"
            className="flex h-14 w-14 items-center justify-center rounded-full border border-line text-bone transition-colors hover:border-bone hover:bg-bone hover:text-ink"
          >
            <ArrowRight size={20} />
          </button>
          <div className="flex flex-1 gap-2">
            {testimonials.map((t, i) => (
              <button
                key={t.name}
                onClick={() => setState([i, i > index ? 1 : -1])}
                aria-label={`Show testimonial from ${t.name}`}
                className="relative h-8 flex-1"
              >
                <span className="absolute inset-x-0 top-1/2 h-px bg-line" />
                {i === index && (
                  <motion.span
                    key={`${index}-${paused}`}
                    className="absolute left-0 top-1/2 h-px origin-left bg-ember"
                    initial={{ width: paused ? "100%" : "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: paused ? 0 : AUTOPLAY_MS / 1000, ease: "linear" }}
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default TestimonialCarousel;
