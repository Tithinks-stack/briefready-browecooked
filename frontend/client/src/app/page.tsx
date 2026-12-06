import React from "react";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { BriefReadyExperience } from "@/components/landing/BriefReadyExperience";
import { ProductIntroSection } from "@/components/landing/ProductIntroSection";
import { FinalCtaSection } from "@/components/landing/FinalCtaSection";
import { LandingFooter } from "@/components/landing/LandingFooter";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#080D1B] text-white/90 overflow-x-clip selection:bg-[#7047C7]/40 selection:text-white">
      <LandingNavbar />
      <main>
        <BriefReadyExperience />
        <ProductIntroSection />
        <FinalCtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
