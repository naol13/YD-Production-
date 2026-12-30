import type { Metadata } from "next";
import { BookingPageContent } from "@/components/BookingPageContent";

export const metadata: Metadata = {
  title: "Request a Booking",
  description: "Submit a booking request to YD Production in Dilla, Ethiopia.",
};

interface BookingPageProps {
  searchParams: Promise<{ service?: string; package?: string }>;
}

export default async function BookingPage({ searchParams }: BookingPageProps) {
  const params = await searchParams;
  return (
    <BookingPageContent
      initialService={params.service}
      initialPackage={params.package}
    />
  );
}
