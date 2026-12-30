import type { Metadata } from "next";
import { ShieldAlert } from "lucide-react";
import { getDeliveryBundleByToken } from "@/lib/admin-repository";
import { getPublicSiteContent } from "@/lib/public-content";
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
  const [bundle, content] = await Promise.all([
    getDeliveryBundleByToken(token),
    getPublicSiteContent(),
  ]);

  if (bundle.status !== "valid" || !bundle.gallery || !bundle.deliverables) {
    const reasonText =
      bundle.status === "revoked"
        ? "This private delivery link has been revoked by YD Production."
        : bundle.status === "expired"
        ? "This private delivery link has expired."
        : "This private delivery link is invalid or unavailable.";
    const phoneText = content.contacts.phones.map((p) => p.display).join(" or ");

    return (
      <section className="flex min-h-screen items-center justify-center bg-[#f6f6f8] px-4 py-20 text-[#09090b] dark:bg-[#050507] dark:text-white">
        <div className="max-w-md rounded-3xl border border-zinc-200 bg-white p-8 text-center shadow-sm dark:border-white/15 dark:bg-[#0b0c10] dark:shadow-none">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-red-500/12 text-red-600 dark:text-red-400">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="font-display mt-4 text-2xl font-semibold text-[#09090b] dark:text-white">
            Delivery Link Unavailable
          </h1>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{reasonText}</p>
          <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">
            Contact YD Production at {phoneText} if you need a new private link.
          </p>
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
      expiresAt={bundle.gallery.expires_at}
      initialDeliverables={safeDeliverables}
      initialRevisions={bundle.revisions || []}
    />
  );
}
