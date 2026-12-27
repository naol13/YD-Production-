import type { Metadata } from "next";
import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";
import { getDeliveryBundleByToken } from "@/lib/admin-repository";
import { ClientDeliveryView } from "@/components/ClientDeliveryView";

export const metadata: Metadata = {
  title: "Private Client Delivery",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DeliveryPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const bundle = await getDeliveryBundleByToken(token);

  if (bundle.status !== "valid" || !bundle.gallery || !bundle.deliverables) {
    const reasonText =
      bundle.status === "revoked"
        ? "This private delivery link has been revoked by YD Production."
        : bundle.status === "expired"
        ? "This private delivery link has expired."
        : "This private delivery link is invalid or unavailable.";

    return (
      <section className="flex min-h-[70vh] items-center justify-center bg-[#050507] px-4 py-20 text-white">
        <div className="max-w-md rounded-3xl border border-white/15 bg-[#0b0c10] p-8 text-center">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/15 text-rose-400">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-semibold text-white">
            Delivery Link Unavailable
          </h1>
          <p className="mt-2 text-sm text-zinc-400">{reasonText}</p>
          <p className="mt-2 text-xs text-zinc-500">
            Contact YD Production at 0916445202 or 0910893008 if you need a new
            private link.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#ff621f]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Return Home</span>
          </Link>
        </div>
      </section>
    );
  }

  const safeDeliverables = bundle.deliverables.map((d) => ({
    id: d.id,
    file_name: d.file_name,
    mime_type: d.mime_type,
    media_type: d.media_type,
    storage_mode: d.storage_mode,
    external_url: d.allow_preview || d.allow_download ? d.external_url : null,
    allow_preview: d.allow_preview,
    allow_download: d.allow_download,
    version: d.version,
  }));

  return (
    <ClientDeliveryView
      token={token}
      projectTitle={bundle.projectTitle || "YD Production Delivery"}
      eventType={bundle.eventType || "Event"}
      eventDate={bundle.eventDate || ""}
      deliveredAt={bundle.gallery.delivered_at}
      initialDeliverables={safeDeliverables}
      initialRevisions={bundle.revisions || []}
    />
  );
}
