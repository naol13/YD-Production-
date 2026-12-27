"use client";

import { useState, type FormEvent } from "react";
import {
  Download,
  Eye,
  FileText,
  Lock,
  CheckCircle2,
  Send,
  AlertCircle,
} from "lucide-react";
import { BrandMark } from "./BrandMark";

export interface ClientDeliverableView {
  id: string;
  file_name: string;
  mime_type: string;
  media_type: "image" | "video" | "other";
  storage_mode: "local" | "external";
  external_url: string | null;
  allow_preview: boolean;
  allow_download: boolean;
  version: number;
}

export interface ClientRevisionView {
  id: string;
  file_name_snapshot: string | null;
  customer_description: string;
  decision: "PENDING" | "ACCEPTED" | "DECLINED" | "CLARIFICATION_REQUESTED";
  response_details: string | null;
  created_at: string;
}

interface ClientDeliveryViewProps {
  token: string;
  projectTitle: string;
  eventType: string;
  eventDate: string;
  deliveredAt: string | null;
  initialDeliverables: ClientDeliverableView[];
  initialRevisions: ClientRevisionView[];
}

export function ClientDeliveryView({
  token,
  projectTitle,
  eventType,
  eventDate,
  deliveredAt,
  initialDeliverables,
  initialRevisions,
}: ClientDeliveryViewProps) {
  const [revisions, setRevisions] = useState<ClientRevisionView[]>(initialRevisions);
  const [selectedFileId, setSelectedFileId] = useState<string>("");
  const [description, setDescription] = useState("");
  const [explanation, setExplanation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [revError, setRevError] = useState<string | null>(null);
  const [revSuccess, setRevSuccess] = useState<string | null>(null);

  const handleRevisionSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setRevError(null);
    setRevSuccess(null);
    setSubmitting(true);

    try {
      const res = await fetch(`/api/delivery/${token}/revisions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliverableId: selectedFileId || null,
          customerDescription: description,
          explanation,
        }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.ok) {
        setRevError(json?.error || "Could not submit revision request.");
        return;
      }

      setRevisions((prev) => [json.revision, ...prev]);
      setDescription("");
      setExplanation("");
      setSelectedFileId("");
      setRevSuccess(json.message);
    } catch {
      setRevError("Network error while sending revision request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050507] text-white">
      {/* Private Gallery Header */}
      <section className="border-b border-white/10 bg-[#0b0c10] py-12">
        <div className="yd-container flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandMark size="md" tone="dark" />
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.18em] text-[#ff7b3b]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Private Client Delivery</span>
              </div>
              <h1 className="font-display mt-1 text-2xl font-semibold text-white sm:text-4xl">
                {projectTitle}
              </h1>
              <p className="mt-1 text-xs text-zinc-400">
                {eventType} &bull; {eventDate}
                {deliveredAt ? ` • Delivered` : ""}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Deliverables Grid (CL-15 to CL-17) */}
      <section className="yd-container py-12">
        <h2 className="font-display text-xl font-semibold text-white">
          Your Deliverables ({initialDeliverables.length})
        </h2>

        {initialDeliverables.length > 0 ? (
          <div className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {initialDeliverables.map((file) => {
              const previewSrc =
                file.storage_mode === "external" && file.external_url
                  ? file.external_url
                  : `/api/delivery/${token}/files/${file.id}`;
              const downloadHref =
                file.storage_mode === "external" && file.external_url
                  ? file.external_url
                  : `/api/delivery/${token}/files/${file.id}?download=1`;

              return (
                <article
                  key={file.id}
                  className="flex flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#0b0c10]"
                >
                  <div className="relative aspect-[4/3] w-full bg-black">
                    {file.allow_preview ? (
                      file.media_type === "image" ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={previewSrc}
                          alt={file.file_name}
                          className="h-full w-full object-cover"
                        />
                      ) : file.media_type === "video" ? (
                        <video
                          src={previewSrc}
                          controls
                          playsInline
                          preload="metadata"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-zinc-500">
                          <FileText className="h-10 w-10" />
                        </div>
                      )
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-zinc-500">
                        <Eye className="h-5 w-5" />
                        <span>Preview disabled by studio</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="truncate text-sm font-semibold text-white">
                        {file.file_name}
                      </p>
                      <p className="mt-0.5 text-[11px] text-zinc-400">
                        Version {file.version}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      {file.allow_download ? (
                        <a
                          href={downloadHref}
                          download={file.file_name}
                          target={file.storage_mode === "external" ? "_blank" : undefined}
                          rel={
                            file.storage_mode === "external"
                              ? "noopener noreferrer"
                              : undefined
                          }
                          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Download</span>
                        </a>
                      ) : (
                        <span className="w-full rounded-full border border-white/10 py-2 text-center text-[11px] text-zinc-500">
                          Download disabled
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-3xl border border-white/10 bg-[#0b0c10] p-10 text-center text-sm text-zinc-400">
            No files have been published to this private gallery yet.
          </div>
        )}
      </section>

      {/* Customer Revision Request Section (CL-21 to CL-25) */}
      <section className="border-t border-white/10 bg-[#0b0c10] py-12">
        <div className="yd-container grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="font-display text-xl font-semibold text-white">
              Request a Revision
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Submitting a revision request notifies YD Production. Requests are
              reviewed according to your service agreement and are not automatically
              approved.
            </p>

            {revError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{revError}</span>
              </div>
            )}

            {revSuccess && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{revSuccess}</span>
              </div>
            )}

            <form onSubmit={handleRevisionSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-300">
                  Related File (Optional)
                </label>
                <select
                  value={selectedFileId}
                  onChange={(e) => setSelectedFileId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#050507] px-3 py-2.5 text-xs text-white focus:border-[#ff4d00] focus:outline-none"
                >
                  <option value="">General gallery / multiple files</option>
                  {initialDeliverables.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.file_name} (v{f.version})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300">
                  Requested Change *
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the edit or adjustment you are requesting..."
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#050507] p-3 text-xs text-white placeholder:text-zinc-500 focus:border-[#ff4d00] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-300">
                  Additional Explanation (Optional)
                </label>
                <input
                  type="text"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder="Timecode, color preference, etc."
                  className="mt-1.5 w-full rounded-xl border border-white/15 bg-[#050507] px-3 py-2.5 text-xs text-white placeholder:text-zinc-500 focus:border-[#ff4d00] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-full bg-[#ff4d00] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#ff621f] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{submitting ? "Sending..." : "Submit Revision Request"}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-6">
            <h3 className="font-display text-lg font-semibold text-white">
              Submitted Revision Requests
            </h3>
            <div className="mt-4 space-y-3">
              {revisions.map((r) => (
                <div
                  key={r.id}
                  className="rounded-2xl border border-white/10 bg-[#050507] p-4 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#ff7b3b]">
                      {r.file_name_snapshot || "General Request"}
                    </span>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      {r.decision.replaceAll("_", " ")}
                    </span>
                  </div>
                  <p className="mt-2 text-zinc-300">{r.customer_description}</p>
                  {r.response_details && (
                    <p className="mt-2 border-t border-white/10 pt-2 text-zinc-400">
                      Studio response: {r.response_details}
                    </p>
                  )}
                </div>
              ))}
              {revisions.length === 0 && (
                <p className="text-xs text-zinc-500">
                  No revision requests submitted yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
