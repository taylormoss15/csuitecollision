import { Nav } from "@/components/sections/Nav";
import { Hero } from "@/components/sections/Hero";
import { IndustryContext } from "@/components/sections/IndustryContext";
import { ExecutiveTools } from "@/components/sections/ExecutiveTools";
import { Onboarding } from "@/components/sections/Onboarding";
import { ProductShowcase } from "@/components/sections/ProductShowcase";
import { Accountability } from "@/components/sections/Accountability";
import { WhoUsesIt } from "@/components/sections/WhoUsesIt";
import { MultiLocation } from "@/components/sections/MultiLocation";
import { Benchmarking } from "@/components/sections/Benchmarking";
import { Pricing } from "@/components/sections/Pricing";
import { NotFor } from "@/components/sections/NotFor";
import { Team } from "@/components/sections/Team";
import { FAQ } from "@/components/sections/FAQ";
import { FinalCTA } from "@/components/sections/FinalCTA";
import { Footer } from "@/components/sections/Footer";

/**
 * The page reads like a sales walkthrough:
 * promise → problem → solution → how it works → who uses it → levels → pricing → who it's not for → proof → ask.
 */
export default function Home() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <IndustryContext />
        <ExecutiveTools />
        <Onboarding />
        <ProductShowcase />
        <Accountability />
        <WhoUsesIt />
        <MultiLocation />
        <Benchmarking />
        <Pricing />
        <NotFor />
        <Team />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
