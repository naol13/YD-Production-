"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Lock, Loader2, ArrowLeft, AlertCircle } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json().catch(() => null);

      if (!res.ok || !json?.ok) {
        setError(json?.error || "Unable to sign in.");
        setLoading(false);
        return;
      }

      router.push("/admin");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
      setLoading(false);
    }
  };

  return (
    <section className="relative flex min-h-[calc(100svh-140px)] items-center justify-center bg-[#050507] px-4 py-16 text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,77,0,0.18),transparent_55%)]"
      />

      <div className="relative w-full max-w-md rounded-3xl border border-white/15 bg-[#0b0c10] p-8 shadow-2xl">
        <div className="flex items-center gap-3">
          <BrandMark size="md" tone="dark" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#ff7b3b]">
              YD Production
            </p>
            <h1 className="font-display text-xl font-semibold text-white">
              Administrator Sign In
            </h1>
          </div>
        </div>

        <p className="mt-3 text-xs leading-relaxed text-zinc-400">
          Authorized YD Production staff only. Customer booking inquiries, projects,
          and private delivery galleries are protected.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-email"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-300"
            >
              Administrator Email
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@ydproduction.local"
              className="mt-1.5 block w-full rounded-xl border border-white/15 bg-[#050507] px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d00] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="admin-password"
              className="block text-xs font-semibold uppercase tracking-wider text-zinc-300"
            >
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="mt-1.5 block w-full rounded-xl border border-white/15 bg-[#050507] px-4 py-3 text-sm text-white placeholder:text-zinc-500 focus:border-[#ff4d00] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d00] px-6 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(255,77,0,0.3)] transition-all hover:bg-[#ff621f] disabled:opacity-60"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Signing in...</span>
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" aria-hidden="true" />
                <span>Sign In to Dashboard</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 border-t border-white/10 pt-4 text-center">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Back to public website</span>
          </Link>
        </div>
      </div>
    </section>
  );
}
