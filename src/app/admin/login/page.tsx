"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck, Loader2, AlertCircle, Sun, Moon, Globe } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { useTheme } from "@/components/ThemeProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { getAdminTranslations } from "@/lib/admin-i18n";

export default function AdminLoginPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { lang, setLang } = useLanguage();
  const at = getAdminTranslations(lang);

  const [checkingSetup, setCheckingSetup] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/setup", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: { setupRequired?: boolean; defaultEmail?: string }) => {
        if (!active) return;
        const required = Boolean(data?.setupRequired);
        setSetupRequired(required);
        if (required && data?.defaultEmail) {
          setEmail((prev) => prev || data.defaultEmail || "");
        }
      })
      .catch(() => {
        if (!active) return;
        setSetupRequired(false);
      })
      .finally(() => {
        if (active) setCheckingSetup(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (setupRequired) {
      if (password.length < 10) {
        setError(at.login.passwordTooShort);
        return;
      }
      if (password !== confirmPassword) {
        setError(at.login.passwordMismatch);
        return;
      }
    }

    setLoading(true);

    try {
      const endpoint = setupRequired ? "/api/admin/setup" : "/api/admin/login";
      const payload = setupRequired
        ? { email, password, confirmPassword }
        : { email, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.ok) {
        setError(json?.error || at.login.errorFallback);
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError(at.login.networkError);
      setLoading(false);
    }
  };

  return (
    <section className="relative flex min-h-screen flex-col items-center justify-center bg-[#f6f6f8] px-4 py-12 text-[#09090b] dark:bg-[#050507] dark:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,77,0,0.12),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(255,77,0,0.2),transparent_55%)]"
      />

      {/* Focused admin utilities only (Theme & Language) — no unrelated public links */}
      <div className="relative mb-6 flex w-full max-w-md items-center justify-end gap-2">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={theme === "dark" ? at.lightMode : at.darkMode}
          title={theme === "dark" ? at.lightMode : at.darkMode}
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-300 bg-white text-zinc-700 transition-colors hover:border-[#ff4d00]/60 hover:text-[#ff4d00] dark:border-white/15 dark:bg-[#0b0c10] dark:text-zinc-200 dark:hover:text-[#ff7b3b]"
        >
          {theme === "dark" ? (
            <Sun className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Moon className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
        <div
          role="group"
          aria-label="Language switcher"
          className="inline-flex items-center gap-0.5 rounded-lg border border-zinc-300 bg-white p-0.5 text-[11px] font-semibold dark:border-white/15 dark:bg-[#0b0c10]"
        >
          <Globe className="ml-2 mr-0.5 h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setLang("en")}
            aria-pressed={lang === "en"}
            className={`rounded-md px-2.5 py-1 transition-colors ${
              lang === "en"
                ? "bg-[#09090b] text-white dark:bg-white dark:text-[#09090b]"
                : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => setLang("am")}
            aria-pressed={lang === "am"}
            className={`rounded-md px-2.5 py-1 transition-colors ${
              lang === "am"
                ? "bg-[#ff4d00] text-white"
                : "text-zinc-600 hover:text-[#09090b] dark:text-zinc-400 dark:hover:text-white"
            }`}
          >
            አማ
          </button>
        </div>
      </div>

      <div className="relative w-full max-w-md rounded-2xl border border-zinc-200 bg-white p-8 shadow-xl dark:border-white/15 dark:bg-[#0b0c10]">
        <div className="flex items-center gap-3">
          <BrandMark size="md" tone={theme} />
          <div>
            <p className="text-xs font-semibold text-[#ff4d00] dark:text-[#ff7b3b]">
              {at.login.badge}
            </p>
            <h1 className="font-display text-xl font-semibold text-[#09090b] dark:text-white">
              {setupRequired ? at.login.setupTitle : at.login.title}
            </h1>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          {setupRequired ? at.login.setupSubtitle : at.login.subtitle}
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500 dark:text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        {checkingSetup ? (
          <div className="flex items-center justify-center py-12 text-zinc-500 dark:text-zinc-400">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {at.login.emailLabel}
              </label>
              <input
                id="admin-email"
                type="email"
                required
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={at.login.emailPlaceholder}
                className="mt-1.5 block w-full rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-[#09090b] placeholder:text-zinc-400 focus:border-[#ff4d00] focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:placeholder:text-zinc-500"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
              >
                {at.login.passwordLabel}
              </label>
              <input
                id="admin-password"
                type="password"
                required
                minLength={setupRequired ? 10 : undefined}
                autoComplete={setupRequired ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="mt-1.5 block w-full rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-[#09090b] placeholder:text-zinc-400 focus:border-[#ff4d00] focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:placeholder:text-zinc-500"
              />
              {setupRequired && (
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  {at.login.passwordHint}
                </p>
              )}
            </div>

            {setupRequired && (
              <div>
                <label
                  htmlFor="admin-confirm-password"
                  className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300"
                >
                  {at.login.confirmPasswordLabel}
                </label>
                <input
                  id="admin-confirm-password"
                  type="password"
                  required
                  minLength={10}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  className="mt-1.5 block w-full rounded-xl border border-zinc-300 bg-zinc-50 px-4 py-3 text-sm text-[#09090b] placeholder:text-zinc-400 focus:border-[#ff4d00] focus:outline-none dark:border-white/15 dark:bg-[#050507] dark:text-white dark:placeholder:text-zinc-500"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#ff4d00] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(255,77,0,0.28)] transition-all hover:bg-[#ff621f] disabled:opacity-60"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  <span>{setupRequired ? at.login.settingUp : at.login.signingIn}</span>
                </>
              ) : setupRequired ? (
                <>
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{at.login.setupBtn}</span>
                </>
              ) : (
                <>
                  <Lock className="h-4 w-4" aria-hidden="true" />
                  <span>{at.login.signInBtn}</span>
                </>
              )}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
