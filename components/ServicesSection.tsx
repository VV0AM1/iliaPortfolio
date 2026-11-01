"use client";

import { FC } from "react";
import { motion } from "framer-motion";
import { MaskLines, Reveal, SectionLabel } from "./ui/primitives";
import { services } from "../data/services";

const ServicesSection: FC = () => (
  <section
    id="services"
    data-core="-0.82,-0.55,-2.5,0.55"
    data-core-mobile="-0.75,0.85,-3,0.35"
    className="relative py-24 md:py-40"
  >
    <div className="shell grid gap-14 lg:grid-cols-12">
      <div className="lg:col-span-4">
        <div className="lg:sticky lg:top-32">
          <SectionLabel index="02">Services</SectionLabel>
          <h2 className="mt-8 text-5xl font-semibold leading-[0.95] tracking-[-0.04em] text-bone md:text-7xl">
            <MaskLines
              lines={[
                "What I",
                <span key="i" className="font-serif font-normal italic">
                  do best<span className="text-ember">.</span>
                </span>,
              ]}
            />
          </h2>
          <Reveal delay={0.2}>
            <p className="mt-8 max-w-sm leading-relaxed text-bone/60">
              From the first wireframe to production — interfaces that load fast, feel alive and stay
              maintainable as the product grows.
            </p>
          </Reveal>
        </div>
      </div>

      <ul className="border-t border-line lg:col-span-8">
        {services.map((service, i) => (
          <motion.li
            key={service.title}
            initial={{ opacity: 0, y: 40 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10% 0px" }}
            transition={{ duration: 0.9, delay: i * 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="group relative overflow-hidden border-b border-line"
          >
            {/* Ember fill that rises on hover */}
            <span className="absolute inset-0 origin-bottom scale-y-0 bg-ember transition-transform duration-500 ease-out-expo group-hover:scale-y-100" />

            <div className="relative grid grid-cols-12 items-start gap-4 px-2 py-8 transition-colors duration-500 group-hover:text-ink md:px-6 md:py-10">
              <span className="col-span-2 eyebrow pt-2 text-muted transition-colors group-hover:text-ink/70 md:col-span-1">
                0{i + 1}
              </span>
              <div className="col-span-10 md:col-span-6">
                <h3 className="text-2xl font-medium tracking-tight text-bone transition-colors group-hover:text-ink md:text-4xl">
                  {service.title}
                </h3>
                <p className="mt-3 max-w-md text-sm leading-relaxed text-bone/55 transition-colors group-hover:text-ink/80 md:text-base">
                  {service.description}
                </p>
              </div>
              <div className="col-span-10 col-start-3 flex flex-wrap gap-2 md:col-span-4 md:col-start-auto md:justify-end md:pt-1">
                {service.items.map((item) => (
                  <span
                    key={item}
                    className="rounded-full border border-line px-3 py-1 text-xs text-bone/70 transition-colors group-hover:border-ink/25 group-hover:text-ink"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </motion.li>
        ))}
      </ul>
    </div>
  </section>
);

export default ServicesSection;
