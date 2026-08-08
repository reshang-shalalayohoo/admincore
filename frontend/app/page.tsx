import type { Metadata } from "next";
import Navbar              from "@/components/landing/Navbar";
import HeroSection         from "@/components/landing/HeroSection";
import AboutSection        from "@/components/landing/AboutSection";
import FeaturesSection     from "@/components/landing/FeaturesSection";
import ModulesSection      from "@/components/landing/ModulesSection";
import StatsSection        from "@/components/landing/StatsSection";
import WorkflowSection     from "@/components/landing/WorkflowSection";
import FAQSection          from "@/components/landing/FAQSection";
import ContactSection      from "@/components/landing/ContactSection";
import Footer              from "@/components/landing/Footer";
import AnimatedBackground  from "@/components/landing/AnimatedBackground";
import CustomCursor        from "@/components/landing/CustomCursor";
import LoginModal          from "@/components/auth/LoginModal";
import RegisterModal       from "@/components/auth/RegisterModal";

export const metadata: Metadata = {
  title: "AdminCore — Deep Blue Administrative Management",
  description:
    "AdminCore is a production-ready Administrative Management Information System for Administrator Officers. Manage employees, attendance, payroll, leave, and more.",
};

export default function LandingPage() {
  return (
    <main className="landing-page relative selection:bg-cyan-500/30 selection:text-cyan-50 bg-[#021224] text-white min-h-screen">
      <CustomCursor />
      <AnimatedBackground />
      <LoginModal />
      <RegisterModal />
      
      <Navbar />
      <HeroSection />
      <FeaturesSection />
      <ModulesSection />
      <WorkflowSection />
      <StatsSection />
      <AboutSection />
      <FAQSection />
      <ContactSection />
      <Footer />
    </main>
  );
}
