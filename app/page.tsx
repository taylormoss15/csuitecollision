import { Nav } from "@/components/sections/Nav";
import { Hero } from "@/components/sections/Hero";
import { ExecutiveTools } from "@/components/sections/ExecutiveTools";
import { IndustryContext } from "@/components/sections/IndustryContext";
import { ProductShowcase } from "@/components/sections/ProductShowcase";
import { Benchmarking } from "@/components/sections/Benchmarking";
import { MikeAnderson } from "@/components/sections/MikeAnderson";
import { Pricing } from "@/components/sections/Pricing";
import { Onboarding } from "@/components/sections/Onboarding";
import { FAQ } from "@/components/sections/FAQ";
import { FinalCTA } from "@/components/sections/FinalCTA";
import { Footer } from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <Nav />
      <main id="main">
        <Hero />
        <ExecutiveTools />
        <IndustryContext />
        <div className="border-t border-line" />
        <ProductShowcase />
        <Benchmarking />
        <MikeAnderson />
        <Pricing />
        <Onboarding />
        <FAQ />
        <FinalCTA />
      </main>
      <Footer />
    </>
  );
}
