import type { Metadata } from "next";
import { PricingPageContent } from "@/components/PricingPageContent";

export const metadata: Metadata = {
  title: "Pricing & Packages (ETB)",
  description:
    "Explore YD Production photography and video packages in Ethiopian Birr (ETB) or request a custom quote in Dilla, Ethiopia.",
};

export const dynamic = "force-dynamic";

export default function PricingPage() {
  return <PricingPageContent />;
}
