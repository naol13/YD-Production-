import type { Metadata } from "next";
import { AboutContent } from "@/components/AboutContent";

export const metadata: Metadata = {
  title: "About",
  description: "About YD Production — Photography & Video in Dilla, Ethiopia.",
};

export default function AboutPage() {
  return <AboutContent />;
}
