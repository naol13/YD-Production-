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
  Sun,
  Moon,
  Globe,
} from "lucide-react";
import { BrandMark } from "./BrandMark";
import { useTheme } from "./ThemeProvider";
import { useLanguage } from "./LanguageProvider";
import { getAdminTranslations } from "@/lib/admin-i18n";

export interface ClientDeliverableView {
  id: string;
  file_name: string;
  mime_type: string;
  media_type: "image" | "video" | "other";
  storage_mode: "local" | "external" | "supabase";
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
  expiresAt?: string | null;
  initialDeliverables: ClientDeliverableView[];
  initialRevisions: ClientRevisionView[];
}

export function ClientDeliveryView({
  token,
  projectTitle,
  eventType,
  eventDate,
  deliveredAt,
  expiresAt,
  initialDeliverables,
  initialRevisions,
}: ClientDeliveryViewProps) {
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const at = getAdminTranslations(lang);
  const dt = at.delivery;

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
        setRevError(json?.error || dt.networkError);
        return;
      }

      setRevisions((prev) => [json.revision, ...prev]);
      setDescription("");
      setExplanation("");
      setSelectedFileId("");
      setRevSuccess(json.message);
    } catch {
      setRevError(dt.networkError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f6f8] text-[#09090b] dark:bg-[#050507] dark:text-white">
      {/* Private Gallery Header */}
      <section className="border-b border-zinc-200 bg-white py-10 dark:border-white/10 dark:bg-[#0b0c10]">
        <div className="yd-container flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <BrandMark size="md" tone={theme} />
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ff4d00] dark:text-[#ff7b3b]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{dt.privateBadge}</span>
              </div>
              <h1 className="font-display mt-1 text-2xl font-semibold text-[#09090b] dark:text-white sm:text-4xl">
                {projectTitle}
              </h1>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                {eventType} · {eventDate}
                {deliveredAt ? ` · ${dt.delivered}` : ""}
                {expiresAt
                  ? ` · ${dt.availableUntil} ${new Date(expiresAt).toLocaleDateString(
                      lang === "am" ? "en-US" : "en-US",
                      { year: "numeric", month: "short", day: "numeric" }
                    )}`
                  : ""}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? at.lightMode : at.darkMode}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-300 bg-zinc-50 text-zinc-700 hover:border-[#ff4d00]/60 dark:border-white/15 dark:bg-[#050507] dark:text-zinc-200"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <div className="inline-flex items-center gap-0.5 rounded-lg border border-zinc-300 bg-zinc-50 p-0.5 text-[11px] font-semibold dark:border-white/15 dark:bg-[#050507]">
              <Globe className="ml-2 mr-0.5 h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-md px-2 py-1 ${
                  lang === "en"
                    ? "bg-[#09090b] text-white dark:bg-white dark:text-[#09090b]"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("am")}
                className={`rounded-md px-2 py-1 ${
                  lang === "am"
                    ? "bg-[#ff4d00] text-white"
                    : "text-zinc-600 dark:text-zinc-400"
                }`}
              >
                አማ
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Deliverables Grid */}
      <section className="yd-container py-12">
        <h2 className="font-display text-xl font-semibold text-[#09090b] dark:text-white">
          {dt.deliverablesHeading} ({initialDeliverables.length})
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
                  className="flex flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-white/10 dark:bg-[#0b0c10]"
                >
                  <div className="relative aspect-[4/3] w-full bg-zinc-900">
                    {file.allow_preview ? (
                      file.media_type === "image" ? (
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
                        <div className="flex h-full items-center justify-center text-zinc-400">
                          <FileText className="h-10 w-10" />
                        </div>
                      )
                    ) : (
                      <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-zinc-400">
                        <Eye className="h-5 w-5" />
                        <span>{dt.previewDisabled}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-5">
                    <div>
                      <p className="truncate text-sm font-semibold text-[#09090b] dark:text-white">
                        {file.file_name}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {dt.version} {file.version}
                      </p>
                    </div>

                    <div className="mt-4">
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
                          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#ff4d00] px-4 py-2 text-xs font-semibold text-white hover:bg-[#ff621f]"
                        >
                          <Download className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{dt.download}</span>
                        </a>
                      ) : (
                        <span className="block w-full rounded-lg border border-zinc-200 py-2 text-center text-xs text-zinc-500 dark:border-white/10">
                          {dt.downloadDisabled}
                        </span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500 dark:border-white/10 dark:bg-[#0b0c10] dark:text-zinc-400">
            {dt.emptyFiles}
          </div>
        )}
      </section>

      {/* Customer Revision Request Section */}
      <section className="border-t border-zinc-200 bg-white py-12 dark:border-white/10 dark:bg-[#0b0c10]">
        <div className="yd-container grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="font-display text-xl font-semibold text-[#09090b] dark:text-white">
              {dt.revisionHeading}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
              {dt.revisionHint}
            </p>

            {revError && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{revError}</span>
              </div>
            )}

            {revSuccess && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-200">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{revSuccess}</span>
              </div>
            )}

            <form onSubmit={handleRevisionSubmit} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {dt.relatedFile}
                </label>
                <select
                  value={selectedFileId}
                  onChange={(e) => setSelectedFileId(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2.5 text-xs text-[#09090b] focus:border-[#ff4d00] focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white"
                >
                  <option value="">{dt.generalProject}</option>
                  {initialDeliverables.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.file_name} (v{f.version})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {dt.changeLabel} *
                </label>
                <textarea
                  required
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder={dt.changePlaceholder}
                  className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-zinc-50 p-3 text-xs text-[#09090b] placeholder:text-zinc-400 focus:border-[#ff4d00] focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                  {dt.notesLabel}
                </label>
                <input
                  type="text"
                  value={explanation}
                  onChange={(e) => setExplanation(e.target.value)}
                  placeholder={dt.notesPlaceholder}
                  className="mt-1.5 w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3 py-2.5 text-xs text-[#09090b] placeholder:text-zinc-400 focus:border-[#ff4d00] focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:placeholder:text-zinc-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-lg bg-[#ff4d00] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#ff621f] disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{submitting ? dt.submitting : dt.submitRevision}</span>
              </button>
            </form>
          </div>

          <div className="lg:col-span-6">
            <h3 className="font-display text-lg font-semibold text-[#09090b] dark:text-white">
              {dt.historyHeading}
            </h3>
            <div className="mt-4 space-y-3">
              {revisions.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-xs dark:border-white/10 dark:bg-[#050507]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#ff4d00] dark:text-[#ff7b3b]">
                      {r.file_name_snapshot || dt.generalProject}
                    </span>
                    <span className="font-medium text-zinc-600 dark:text-zinc-300">
                      {at.revisions.statuses[r.decision]}
                    </span>
                  </div>
                  <p className="mt-2 text-zinc-700 dark:text-zinc-300">
                    {r.customer_description}
                  </p>
                  {r.response_details && (
                    <p className="mt-2 border-t border-zinc-200 pt-2 text-zinc-500 dark:border-white/10 dark:text-zinc-400">
                      {dt.studioResponse}: {r.response_details}
                    </p>
                  )}
                </div>
              ))}
              {revisions.length === 0 && (
                <p className="text-xs text-zinc-500">{dt.noRevisions}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-zinc-200/80 py-6 text-center text-[11px] text-zinc-500 dark:border-white/10 dark:text-zinc-500">
        YD Production · {dt.privateBadge}
      </footer>
    </div>
  );
}
