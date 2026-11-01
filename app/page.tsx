import HomeHero from "@/components/HomeHero";
import Marquee from "@/components/Marquee";
import About from "@/components/About";
import ServicesSection from "@/components/ServicesSection";
import ProjectShowcase from "@/components/ProjectShowcase";
import ExperienceTimeline from "@/components/ExperienceTimeline";
import SkillsSection from "@/components/SkillsSection";
import TestimonialCarousel from "@/components/TestimonialCarousel";
import ContactSection from "@/components/ContactSection";
import Footer from "@/components/Footer";

export default function Home() {
  return (
    <>
      <HomeHero />
      <Marquee />
      <About />
      <ServicesSection />
      <ProjectShowcase />
      <ExperienceTimeline />
      <SkillsSection />
      <TestimonialCarousel />
      <ContactSection />
      <Footer />
    </>
  );
}
