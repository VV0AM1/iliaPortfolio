"use client";

import { FC, FormEvent, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Check, Copy, Github, Globe, Linkedin, Mail, MapPin, Phone } from "lucide-react";
import { Magnetic, MaskLines, Reveal, SectionLabel } from "./ui/primitives";

const EMAIL = "serleb2000@gmail.com";

const details = [
  { label: "Email", value: EMAIL, href: `mailto:${EMAIL}`, icon: Mail },
  { label: "Phone", value: "+34 65 86 84 091", href: "tel:+34658684091", icon: Phone },
  { label: "Website", value: "iliaakimov.netlify.app", href: "https://iliaakimov.netlify.app", icon: Globe },
  { label: "Location", value: "Barcelona, Spain", icon: MapPin },
];

const socials = [
  { label: "GitHub", icon: Github, url: "https://github.com/VV0AM1" },
  {
    label: "LinkedIn",
    icon: Linkedin,
    url: "https://www.linkedin.com/in/ilia-akimov-74889133b?utm_source=share&utm_campaign=share_via&utm_content=profile&utm_medium=android_app",
  },
];

type Status = "idle" | "sending" | "sent" | "error";

const Field: FC<{ label: string; name: string; type?: string; textarea?: boolean; placeholder: string }> = ({
  label,
  name,
  type = "text",
  textarea,
  placeholder,
}) => {
  const className =
    "peer w-full border-b border-line bg-transparent pb-3 pt-2 text-lg text-bone placeholder:text-bone/25 focus:border-ember focus:outline-none transition-colors";
  return (
    <label className="block">
      <span className="eyebrow text-muted">{label}</span>
      {textarea ? (
        <textarea name={name} required placeholder={placeholder} rows={4} className={`${className} resize-none`} />
      ) : (
        <input name={name} type={type} required placeholder={placeholder} className={className} />
      )}
    </label>
  );
};

const ContactSection: FC = () => {
  const [status, setStatus] = useState<Status>("idle");
  const [copied, setCopied] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    setStatus("sending");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  };

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  };

  return (
    <section
      id="contact"
      data-core="0.62,0.4,-1,0.8"
      data-core-mobile="0.65,0.82,-3,0.4"
      className="relative py-24 md:py-40"
    >
      <div className="shell">
        <SectionLabel index="07">Contact</SectionLabel>

        <div className="relative mt-10">
          <h2 className="text-[clamp(3.2rem,9vw,9rem)] font-semibold leading-[0.88] tracking-[-0.05em] text-bone">
            <MaskLines
              lines={[
                "Have a project",
                "in mind?",
                <span key="b" className="font-serif font-normal italic text-bone/90">
                  Let&apos;s build it<span className="text-ember">.</span>
                </span>,
              ]}
            />
          </h2>

          <div className="mt-10 md:absolute md:bottom-4 md:right-0 md:mt-0">
            <Magnetic strength={0.4}>
              <a
                href={`mailto:${EMAIL}`}
                className="group flex h-40 w-40 flex-col items-center justify-center gap-2 rounded-full bg-ember text-ink transition-colors hover:bg-bone md:h-48 md:w-48"
              >
                <ArrowUpRight size={30} className="transition-transform duration-500 group-hover:rotate-45" />
                <span className="text-sm font-medium">Get in touch</span>
              </a>
            </Magnetic>
          </div>
        </div>

        <div className="mt-20 grid gap-16 border-t border-line pt-16 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <ul>
              {details.map(({ label, value, href, icon: Icon }, i) => (
                <Reveal key={label} delay={i * 0.06}>
                  <li className="flex items-center justify-between gap-4 border-b border-line py-5">
                    <span className="flex items-center gap-4">
                      <Icon size={18} className="text-ember" />
                      <span>
                        <span className="block eyebrow text-[0.62rem] text-muted">{label}</span>
                        {href ? (
                          <a
                            href={href}
                            target={href.startsWith("http") ? "_blank" : undefined}
                            rel="noopener noreferrer"
                            className="text-lg text-bone transition-colors hover:text-ember"
                          >
                            {value}
                          </a>
                        ) : (
                          <span className="text-lg text-bone">{value}</span>
                        )}
                      </span>
                    </span>
                    {label === "Email" && (
                      <button
                        onClick={copyEmail}
                        aria-label="Copy email address"
                        className="flex h-10 w-10 items-center justify-center rounded-full border border-line text-bone/70 transition-colors hover:border-ember hover:text-ember"
                      >
                        {copied ? <Check size={16} /> : <Copy size={16} />}
                      </button>
                    )}
                  </li>
                </Reveal>
              ))}
            </ul>

            <div className="mt-10 flex items-center gap-3">
              {socials.map(({ label, icon: Icon, url }) => (
                <a
                  key={label}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center gap-2 rounded-full border border-line px-5 py-3 text-sm text-bone transition-colors hover:border-bone hover:bg-bone hover:text-ink"
                >
                  <Icon size={16} />
                  {label}
                </a>
              ))}
            </div>
          </div>

          <Reveal className="lg:col-span-6 lg:col-start-7">
            <form
              onSubmit={handleSubmit}
              className="space-y-8 rounded-[1.75rem] border border-line bg-ink-2/70 p-6 backdrop-blur-xl md:p-10"
            >
              <div className="grid gap-8 md:grid-cols-2">
                <Field label="Your name" name="name" placeholder="John Doe" />
                <Field label="Email address" name="email" type="email" placeholder="john@example.com" />
              </div>
              <Field label="Subject" name="subject" placeholder="Project inquiry" />
              <Field label="Message" name="message" textarea placeholder="Tell me about your project…" />

              <div className="flex flex-wrap items-center justify-between gap-4">
                <AnimatePresence mode="wait">
                  {status === "sent" && (
                    <motion.p key="sent" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm text-bone">
                      Message sent — I&apos;ll get back to you soon.
                    </motion.p>
                  )}
                  {status === "error" && (
                    <motion.p key="error" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-sm text-ember-soft">
                      Couldn&apos;t send right now — email me at {EMAIL}.
                    </motion.p>
                  )}
                </AnimatePresence>
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="group ml-auto flex items-center gap-3 rounded-full bg-bone py-2 pl-6 pr-2 font-medium text-ink transition-colors hover:bg-ember disabled:opacity-60"
                >
                  {status === "sending" ? "Sending…" : "Send message"}
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-ink text-bone transition-transform group-hover:rotate-45">
                    <ArrowUpRight size={18} />
                  </span>
                </button>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default ContactSection;
