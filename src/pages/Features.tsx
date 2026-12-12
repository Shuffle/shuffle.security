import { Box } from "@mui/material";
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { FeaturesSection } from "@/components/landing/FeaturesSection";
import { CTASection } from "@/components/landing/CTASection";
import { Footer } from "@/components/landing/Footer";

export default function Features() {
  return (
    <Box sx={{ minHeight: "100vh", background: "hsl(var(--background))" }}>
      <LandingNavbar />
      <Box component="main" sx={{ pt: 10 }}>
        <FeaturesSection />
        <CTASection />
      </Box>
      <Footer />
    </Box>
  );
}
