"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  CheckCircle2,
  AlertCircle,
  Copy,
  Check,
  Loader2,
  Phone,
  Calendar,
  Send,
  MessageCircle,
} from "lucide-react";
import { useSiteContent } from "@/components/SiteContentProvider";
import {
  BookingRequestInput,
  createBookingSchema,
  getTodayInAddisAbaba,
  VALID_SERVICE_IDS,
} from "@/lib/booking-schema";
import {
  ETHIOPIAN_MONTHS_AM,
  ETHIOPIAN_MONTHS_EN,
  ethiopianToGregorianIso,
  formatEthiopianDate,
  getEthiopianMonthDays,
  gregorianIsoToEthiopian,
} from "@/lib/ethiopian-calendar";
import { useLanguage } from "./LanguageProvider";
import { eventTypeAmharicMap } from "@/lib/i18n";

interface BookingFormProps {
  initialService?: string;
  initialPackage?: string;
}

interface ConfirmationState {
  referenceNumber: string;
  customerName: string;
  eventType: string;
  eventDate: string;
  eventLocation: string;
  services: string[];
  message: string;
}

function makeClientRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildChannelUrl(baseUrl: string | null, fallbackBase: string, text: string): string {
  const target = baseUrl || fallbackBase;
  const separator = target.includes("?") ? "&" : "?";
  return `${target}${separator}text=${encodeURIComponent(text)}`;
}

export function BookingForm({ initialService, initialPackage }: BookingFormProps) {
  const { lang, t } = useLanguage();
  const siteContent = useSiteContent();
  const preselected =
    initialService && VALID_SERVICE_IDS.includes(initialService)
      ? [initialService]
      : [];
  const defaultPackageMessage = initialPackage?.trim()
    ? lang === "am"
      ? `የጥቅል ጥያቄ፦ ${initialPackage.trim()}`
      : `Package inquiry: ${initialPackage.trim()}`
    : "";

  const todayMin = getTodayInAddisAbaba();
  const todayEth = useMemo(
    () => gregorianIsoToEthiopian(todayMin) || { year: 2019, month: 4, day: 13 },
    [todayMin]
  );

  const requestIdRef = useRef<string>(makeClientRequestId());

  const [calendarMode, setCalendarMode] = useState<"gregorian" | "ethiopian">("gregorian");
  const [ethDraft, setEthDraft] = useState<{ year: number; month: number; day: number }>(
    todayEth
  );
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmationState | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);

  const schema = createBookingSchema();

  const {
    register,
    handleSubmit,
    watch,
    reset,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<BookingRequestInput>({
    resolver: zodResolver(schema),
    defaultValues: {
      customer_name: "",
      phone_number: "",
      event_type: "",
      requested_services: preselected,
      event_date: "",
      event_location: "",
      message: defaultPackageMessage,
      privacy_acknowledged: false,
      client_request_id: requestIdRef.current,
      website: "",
    },
  });

  const messageValue = watch("message") || "";
  const selectedServices = watch("requested_services") || [];
  const eventDateValue = watch("event_date") || "";

  const activeEthFromGregorian = useMemo(
    () => (eventDateValue ? gregorianIsoToEthiopian(eventDateValue) : null),
    [eventDateValue]
  );

  const ethYears = useMemo(
    () => Array.from({ length: 6 }, (_, i) => todayEth.year + i),
    [todayEth.year]
  );

  const ethMaxDays = getEthiopianMonthDays(ethDraft.year, ethDraft.month);

  const handleGregorianChange = (iso: string) => {
    setValue("event_date", iso, { shouldValidate: true, shouldDirty: true });
    const converted = gregorianIsoToEthiopian(iso);
    if (converted) {
      setEthDraft(converted);
    }
  };

  const handleEthiopianPartChange = (
    part: "year" | "month" | "day",
    val: number
  ) => {
    const next = { ...ethDraft, [part]: val };
    const maxDay = getEthiopianMonthDays(next.year, next.month);
    if (next.day > maxDay) {
      next.day = maxDay;
    }
    setEthDraft(next);
    const iso = ethiopianToGregorianIso(next.year, next.month, next.day);
    if (iso) {
      setValue("event_date", iso, { shouldValidate: true, shouldDirty: true });
    }
  };

  const switchToEthiopian = () => {
    if (activeEthFromGregorian) {
      setEthDraft(activeEthFromGregorian);
    }
    setCalendarMode("ethiopian");
  };

  const onSubmit = async (values: BookingRequestInput) => {
    setServerError(null);

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...values,
          client_request_id: requestIdRef.current,
        }),
      });

      const payload = await response.json().catch(() => null);

      if (!response.ok || !payload?.ok) {
        if (payload?.fieldErrors && typeof payload.fieldErrors === "object") {
          for (const [field, msg] of Object.entries(payload.fieldErrors)) {
            if (typeof msg === "string") {
              setError(field as keyof BookingRequestInput, { message: msg });
            }
          }
        }

        setServerError(
          payload?.error ||
            "Your booking request could not be saved right now. Please try again or call 0916445202 / 0910893008."
        );
        return;
      }

      const serviceLabels = (values.requested_services || []).map(
        (id) =>
          t.servicesSection.items[id as keyof typeof t.servicesSection.items]?.title || id
      );

      setConfirmation({
        referenceNumber: payload.referenceNumber,
        customerName: values.customer_name,
        eventType: values.event_type,
        eventDate: values.event_date,
        eventLocation: values.event_location,
        services: serviceLabels,
        message: payload.message,
      });
    } catch {
      setServerError(
        "Network error. Please retry or call 0916445202 / 0910893008."
      );
    }
  };

  const handleCopyReference = async () => {
    if (!confirmation) return;
    try {
      await navigator.clipboard.writeText(confirmation.referenceNumber);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleNewRequest = () => {
    requestIdRef.current = makeClientRequestId();
    setConfirmation(null);
    setServerError(null);
    setEthDraft(todayEth);
    reset({
      customer_name: "",
      phone_number: "",
      event_type: "",
      requested_services: preselected,
      event_date: "",
      event_location: "",
      message: "",
      privacy_acknowledged: false,
      client_request_id: requestIdRef.current,
      website: "",
    });
  };

  if (confirmation) {
    const confirmedEth = gregorianIsoToEthiopian(confirmation.eventDate);
    const formattedConfirmedEth = confirmedEth
      ? formatEthiopianDate(confirmedEth, lang)
      : null;

    const handoffMessage =
      lang === "am"
        ? `ሰላም YD ፕሮዳክሽን! የቀጠሮ ጥያቄ ልኬያለሁ።\nመለያ ቁጥር: ${confirmation.referenceNumber}\nስም: ${confirmation.customerName}\nዝግጅት: ${eventTypeAmharicMap[confirmation.eventType] || confirmation.eventType}\nቀን: ${confirmation.eventDate}${formattedConfirmedEth ? ` (${formattedConfirmedEth})` : ""}\nቦታ: ${confirmation.eventLocation}\nአገልግሎቶች: ${confirmation.services.join(", ")}`
        : `Hello YD Production, I submitted a booking request.\nReference: ${confirmation.referenceNumber}\nName: ${confirmation.customerName}\nEvent: ${confirmation.eventType}\nDate: ${confirmation.eventDate}${formattedConfirmedEth ? ` (${formattedConfirmedEth})` : ""}\nLocation: ${confirmation.eventLocation}\nServices: ${confirmation.services.join(", ")}`;

    const telegramChannel = siteContent.contacts.socialChannels.find(
      (c) => c.id === "telegram"
    );
    const whatsappChannel = siteContent.contacts.socialChannels.find(
      (c) => c.id === "whatsapp"
    );

    const telegramHref = buildChannelUrl(
      telegramChannel?.url || null,
      "https://t.me/dillayd",
      handoffMessage
    );
    const whatsappHref = buildChannelUrl(
      whatsappChannel?.url || null,
      "https://wa.me/251916445202",
      handoffMessage
    );

    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-3xl border border-emerald-600/25 bg-white p-8 shadow-sm dark:border-emerald-500/30 dark:bg-[#0b0c10] sm:p-10"
      >
        <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-600/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>

        <h2 className="font-display mt-5 text-2xl font-bold text-[#09090b] dark:text-white sm:text-3xl">
          {t.booking.receivedTitle}
        </h2>

        <div className="mt-6 flex flex-col justify-between gap-4 rounded-2xl bg-[#0b0c10] p-6 text-white dark:border dark:border-white/10 dark:bg-[#12141c] sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#ff7b3b]">
              {t.booking.refHeading}
            </p>
            <p className="font-display mt-1 text-2xl font-bold tracking-wider text-white sm:text-3xl">
              {confirmation.referenceNumber}
            </p>
            <p className="mt-1 text-xs text-zinc-400">{t.booking.refStatus}</p>
          </div>

          <button
            type="button"
            onClick={handleCopyReference}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-white/20"
          >
            {copiedRef ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>{t.booking.copied}</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>{t.booking.copy}</span>
              </>
            )}
          </button>
        </div>

        {/* Instant Telegram / WhatsApp Reference Handoff */}
        <div className="mt-5 rounded-2xl border border-[#ff4d00]/25 bg-orange-50/60 p-5 dark:border-[#ff4d00]/30 dark:bg-[#ff4d00]/10">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#ff4d00] dark:text-[#ff7b3b]">
            {t.booking.handoffHeading}
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#229ED9] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-transform hover:-translate-y-0.5 hover:brightness-105"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{t.booking.sendTelegram}</span>
            </a>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-[#09090b] shadow-sm transition-transform hover:-translate-y-0.5 hover:brightness-105"
            >
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              <span>{t.booking.sendWhatsApp}</span>
            </a>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 rounded-2xl border border-zinc-200 bg-[#fafafa] p-5 text-sm dark:border-white/10 dark:bg-[#050507] sm:grid-cols-2">
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {t.booking.nameLabel}
            </dt>
            <dd className="mt-1 font-semibold text-[#09090b] dark:text-white">
              {confirmation.customerName}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {t.booking.eventTypeLabel}
            </dt>
            <dd className="mt-1 font-semibold text-[#09090b] dark:text-white">
              {lang === "am"
                ? eventTypeAmharicMap[confirmation.eventType] || confirmation.eventType
                : confirmation.eventType}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {t.booking.dateLabel}
            </dt>
            <dd className="mt-1 font-semibold text-[#09090b] dark:text-white">
              <span>{confirmation.eventDate}</span>
              {formattedConfirmedEth && (
                <span className="mt-0.5 block text-xs font-medium text-[#ff4d00] dark:text-[#ff7b3b]">
                  {formattedConfirmedEth}
                </span>
              )}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {t.booking.locationLabel}
            </dt>
            <dd className="mt-1 font-semibold text-[#09090b] dark:text-white">
              {confirmation.eventLocation}
            </dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-xs font-semibold uppercase tracking-wider text-zinc-500 dark:text-zinc-400">
              {t.booking.servicesLabel}
            </dt>
            <dd className="mt-1 font-semibold text-[#09090b] dark:text-white">
              {confirmation.services.join(", ")}
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleNewRequest}
            className="rounded-full bg-[#ff4d00] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#ff621f]"
          >
            {t.booking.another}
          </button>
          <Link
            href="/"
            className="rounded-full border border-zinc-300 px-5 py-2.5 text-sm font-semibold text-[#09090b] transition-colors hover:bg-zinc-100 dark:border-white/20 dark:text-white dark:hover:bg-white/10"
          >
            {t.booking.returnHome}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#0b0c10] sm:p-10"
    >
      <div className="border-b border-zinc-100 pb-5 dark:border-white/10">
        <h2 className="font-display text-2xl font-semibold text-[#09090b] dark:text-white">
          {t.booking.formTitle}
        </h2>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{t.booking.requiredHint}</p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 dark:border-rose-500/35 dark:bg-rose-500/10 dark:text-rose-200"
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-700 dark:text-rose-400" aria-hidden="true" />
            <div>
              <p className="font-semibold">{t.booking.errorHeading}</p>
              <p className="mt-1 leading-relaxed">{serverError}</p>
              <div className="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
                {siteContent.contacts.phones.map((phone) => (
                  <a
                    key={phone.display}
                    href={phone.href}
                    className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-rose-900 shadow-sm ring-1 ring-rose-200 hover:bg-rose-100 dark:bg-[#12141c] dark:text-rose-200 dark:ring-rose-500/30 dark:hover:bg-rose-500/20"
                  >
                    <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{phone.display}</span>
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hidden honeypot */}
      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input id="website" type="text" tabIndex={-1} autoComplete="off" {...register("website")} />
      </div>

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <div>
          <label
            htmlFor="customer_name"
            className="block text-sm font-semibold text-[#09090b] dark:text-zinc-100"
          >
            {t.booking.nameLabel} <span className="text-rose-700 dark:text-rose-400">*</span>
          </label>
          <input
            id="customer_name"
            type="text"
            autoComplete="name"
            placeholder={t.booking.namePlaceholder}
            aria-invalid={Boolean(errors.customer_name)}
            {...register("customer_name")}
            className="mt-2 block w-full rounded-xl border border-zinc-300 bg-[#fafafa] px-4 py-3 text-sm text-[#09090b] placeholder:text-zinc-400 focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#ff4d00] dark:focus:bg-[#0b0c10]"
          />
          {errors.customer_name && (
            <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
              {errors.customer_name.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="phone_number"
            className="block text-sm font-semibold text-[#09090b] dark:text-zinc-100"
          >
            {t.booking.phoneLabel} <span className="text-rose-700 dark:text-rose-400">*</span>
          </label>
          <input
            id="phone_number"
            type="tel"
            autoComplete="tel"
            placeholder={t.booking.phonePlaceholder}
            aria-invalid={Boolean(errors.phone_number)}
            {...register("phone_number")}
            className="mt-2 block w-full rounded-xl border border-zinc-300 bg-[#fafafa] px-4 py-3 text-sm text-[#09090b] placeholder:text-zinc-400 focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#ff4d00] dark:focus:bg-[#0b0c10]"
          />
          {errors.phone_number && (
            <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
              {errors.phone_number.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="event_type"
            className="block text-sm font-semibold text-[#09090b] dark:text-zinc-100"
          >
            {t.booking.eventTypeLabel} <span className="text-rose-700 dark:text-rose-400">*</span>
          </label>
          <select
            id="event_type"
            aria-invalid={Boolean(errors.event_type)}
            {...register("event_type")}
            className="mt-2 block w-full rounded-xl border border-zinc-300 bg-[#fafafa] px-4 py-3 text-sm text-[#09090b] focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:focus:border-[#ff4d00] dark:focus:bg-[#0b0c10]"
          >
            <option value="">{t.booking.eventTypePlaceholder}</option>
            {siteContent.eventTypes.map((type) => (
              <option key={type} value={type}>
                {lang === "am" ? eventTypeAmharicMap[type] || type : type}
              </option>
            ))}
          </select>
          {errors.event_type && (
            <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
              {errors.event_type.message}
            </p>
          )}
        </div>

        {/* Dual Ethiopian + Gregorian Date Picker */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="event_date"
              className="flex items-center gap-1.5 text-sm font-semibold text-[#09090b] dark:text-zinc-100"
            >
              <Calendar className="h-4 w-4 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
              <span>
                {t.booking.dateLabel} <span className="text-rose-700 dark:text-rose-400">*</span>
              </span>
            </label>

            <div
              role="group"
              aria-label="Calendar system"
              className="inline-flex rounded-full border border-zinc-200 bg-[#fafafa] p-0.5 text-[11px] font-semibold dark:border-white/15 dark:bg-[#050507]"
            >
              <button
                type="button"
                onClick={() => setCalendarMode("gregorian")}
                aria-pressed={calendarMode === "gregorian"}
                className={`rounded-full px-2.5 py-0.5 transition-colors ${
                  calendarMode === "gregorian"
                    ? "bg-[#09090b] text-white dark:bg-white dark:text-[#09090b]"
                    : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {t.booking.gregorianTab}
              </button>
              <button
                type="button"
                onClick={switchToEthiopian}
                aria-pressed={calendarMode === "ethiopian"}
                className={`rounded-full px-2.5 py-0.5 transition-colors ${
                  calendarMode === "ethiopian"
                    ? "bg-[#ff4d00] text-white"
                    : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
                }`}
              >
                {t.booking.ethiopianTab}
              </button>
            </div>
          </div>

          {calendarMode === "gregorian" ? (
            <input
              id="event_date"
              type="date"
              min={todayMin}
              aria-invalid={Boolean(errors.event_date)}
              {...register("event_date", {
                onChange: (e) => handleGregorianChange(e.target.value),
              })}
              className="mt-2 block w-full rounded-xl border border-zinc-300 bg-[#fafafa] px-4 py-3 text-sm text-[#09090b] focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:focus:border-[#ff4d00] dark:focus:bg-[#0b0c10]"
            />
          ) : (
            <div className="mt-2 grid grid-cols-3 gap-2">
              <select
                aria-label={t.booking.ethMonth}
                value={ethDraft.month}
                onChange={(e) =>
                  handleEthiopianPartChange("month", Number(e.target.value))
                }
                className="rounded-xl border border-zinc-300 bg-[#fafafa] px-2.5 py-3 text-xs font-medium text-[#09090b] focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:focus:border-[#ff4d00] dark:focus:bg-[#0b0c10] sm:text-sm"
              >
                {ETHIOPIAN_MONTHS_EN.map((mName, idx) => (
                  <option key={mName} value={idx + 1}>
                    {lang === "am" ? ETHIOPIAN_MONTHS_AM[idx] : mName}
                  </option>
                ))}
              </select>

              <select
                aria-label={t.booking.ethDay}
                value={ethDraft.day}
                onChange={(e) =>
                  handleEthiopianPartChange("day", Number(e.target.value))
                }
                className="rounded-xl border border-zinc-300 bg-[#fafafa] px-2.5 py-3 text-xs font-medium text-[#09090b] focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:focus:border-[#ff4d00] dark:focus:bg-[#0b0c10] sm:text-sm"
              >
                {Array.from({ length: ethMaxDays }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    {d}
                  </option>
                ))}
              </select>

              <select
                aria-label={t.booking.ethYear}
                value={ethDraft.year}
                onChange={(e) =>
                  handleEthiopianPartChange("year", Number(e.target.value))
                }
                className="rounded-xl border border-zinc-300 bg-[#fafafa] px-2.5 py-3 text-xs font-medium text-[#09090b] focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:focus:border-[#ff4d00] dark:focus:bg-[#0b0c10] sm:text-sm"
              >
                {ethYears.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Live Dual-Calendar Conversion Readout */}
          {eventDateValue && activeEthFromGregorian && (
            <p className="mt-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400">
              {calendarMode === "gregorian" ? (
                <>
                  {t.booking.ethEquivalent}{" "}
                  <span className="font-semibold text-[#ff4d00] dark:text-[#ff7b3b]">
                    {formatEthiopianDate(activeEthFromGregorian, lang)}
                  </span>
                </>
              ) : (
                <>
                  {t.booking.gregEquivalent}{" "}
                  <span className="font-semibold text-[#09090b] dark:text-white">{eventDateValue}</span>
                </>
              )}
            </p>
          )}

          {errors.event_date && (
            <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
              {errors.event_date.message}
            </p>
          )}
        </div>
      </div>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-[#09090b] dark:text-zinc-100">
          {t.booking.servicesLabel} <span className="text-rose-700 dark:text-rose-400">*</span>
        </legend>

        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {siteContent.services.map((service) => {
            const checked = selectedServices.includes(service.id);
            const svcCopy =
              t.servicesSection.items[
                service.id as keyof typeof t.servicesSection.items
              ];
            return (
              <label
                key={service.id}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 transition-colors ${
                  checked
                    ? "border-[#ff4d00] bg-orange-50/70 dark:bg-[#ff4d00]/12"
                    : "border-zinc-200 bg-[#fafafa] hover:border-zinc-300 dark:border-white/10 dark:bg-[#050507] dark:hover:border-white/25"
                }`}
              >
                <input
                  type="checkbox"
                  value={service.id}
                  {...register("requested_services")}
                  className="h-4 w-4 rounded border-zinc-300 text-[#ff4d00] accent-[#ff4d00] focus:ring-[#ff4d00] dark:border-white/25"
                />
                <span className="text-sm font-semibold text-[#09090b] dark:text-white">
                  {svcCopy ? svcCopy.title : service.title}
                </span>
              </label>
            );
          })}
        </div>
        {errors.requested_services && (
          <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-400">
            {errors.requested_services.message}
          </p>
        )}
      </fieldset>

      <div className="mt-6">
        <label
          htmlFor="event_location"
          className="block text-sm font-semibold text-[#09090b] dark:text-zinc-100"
        >
          {t.booking.locationLabel} <span className="text-rose-700 dark:text-rose-400">*</span>
        </label>
        <input
          id="event_location"
          type="text"
          placeholder={t.booking.locationPlaceholder}
          aria-invalid={Boolean(errors.event_location)}
          {...register("event_location")}
          className="mt-2 block w-full rounded-xl border border-zinc-300 bg-[#fafafa] px-4 py-3 text-sm text-[#09090b] placeholder:text-zinc-400 focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#ff4d00] dark:focus:bg-[#0b0c10]"
        />
        {errors.event_location && (
          <p className="mt-1 text-xs font-medium text-rose-700 dark:text-rose-400">
            {errors.event_location.message}
          </p>
        )}
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between">
          <label
            htmlFor="message"
            className="block text-sm font-semibold text-[#09090b] dark:text-zinc-100"
          >
            {t.booking.notesLabel}{" "}
            <span className="text-xs font-normal text-zinc-500 dark:text-zinc-400">
              {t.booking.optional}
            </span>
          </label>
          <span className="text-xs tabular-nums text-zinc-400">{messageValue.length} / 1000</span>
        </div>
        <textarea
          id="message"
          rows={3}
          maxLength={1000}
          placeholder={t.booking.notesPlaceholder}
          {...register("message")}
          className="mt-2 block w-full rounded-xl border border-zinc-300 bg-[#fafafa] px-4 py-3 text-sm text-[#09090b] placeholder:text-zinc-400 focus:border-[#ff4d00] focus:bg-white focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:placeholder:text-zinc-500 dark:focus:border-[#ff4d00] dark:focus:bg-[#0b0c10]"
        />
      </div>

      <div className="mt-6 rounded-2xl border border-zinc-200 bg-[#fafafa] p-4 dark:border-white/10 dark:bg-[#050507]">
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            {...register("privacy_acknowledged")}
            className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-[#ff4d00] accent-[#ff4d00] focus:ring-[#ff4d00] dark:border-white/25"
          />
          <span className="text-sm font-medium text-[#09090b] dark:text-zinc-200">
            {t.booking.privacyText} <span className="text-rose-700 dark:text-rose-400">*</span>
          </span>
        </label>
        {errors.privacy_acknowledged && (
          <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-400">
            {errors.privacy_acknowledged.message}
          </p>
        )}
      </div>

      <div className="mt-7 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">{t.booking.refNote}</p>
        <button
          type="submit"
          disabled={isSubmitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d00] px-8 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-[#ff621f] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
        >
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{t.booking.submitting}</span>
            </>
          ) : (
            <span>{t.booking.submit}</span>
          )}
        </button>
      </div>
    </form>
  );
}
