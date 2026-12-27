import type { Metadata } from "next";
import { ContactContent } from "@/components/ContactContent";

export const metadata: Metadata = {
  title: "Contact",
  description: "Contact YD Production in Dilla, Ethiopia.",
};

export default function ContactPage() {
  return <ContactContent />;
}
