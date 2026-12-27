import type { Metadata } from "next";
import { PortfolioPageContent } from "@/components/PortfolioPageContent";

export const metadata: Metadata = {
  title: "Portfolio",
  description: "YD Production photography and video portfolio.",
};

interface PortfolioPageProps {
  searchParams: Promise<{ category?: string }>;
}

export default async function PortfolioPage({ searchParams }: PortfolioPageProps) {
  const params = await searchParams;
  return <PortfolioPageContent category={params.category} />;
}
