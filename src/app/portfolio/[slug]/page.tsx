import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, MapPin, ShieldCheck } from "lucide-react";
import { getPublicSiteContent } from "@/lib/public-content";
import { AnimatedHeadline, ScaleIn, Reveal } from "@/components/MotionPrimitives";
import { AnimatedLogoMark } from "@/components/AnimatedLogoMark";
import { BottomHorizonCta } from "@/components/BottomHorizonCta";

export const dynamic = "force-dynamic";

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const content = await getPublicSiteContent();
  const project = content.portfolioProjects.find((p) => p.slug === slug);

  if (!project) {
    return { title: "Project Not Found" };
  }

  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { slug } = await params;
  const content = await getPublicSiteContent();
  const project = content.portfolioProjects.find((p) => p.slug === slug);

  if (!project) {
    notFound();
  }

  return (
    <div>
      {/* DARK MEDIA SHOWCASE */}
      <section className="relative overflow-hidden bg-[#050507] py-14 text-white sm:py-20">
        <div
          aria-hidden="true"
          className="animate-flare-drift pointer-events-none absolute -right-24 -top-24 h-72 w-[500px] rounded-full bg-gradient-to-br from-[#ff4d00]/25 via-orange-500/10 to-transparent blur-3xl"
        />
        <div className="yd-container relative">
          <Link
            href={`/portfolio?category=${project.categoryId}`}
            className="inline-flex items-center gap-2 text-sm font-medium text-zinc-400 transition-colors hover:text-[#ff7b3b]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to {project.categoryLabel}</span>
          </Link>

          <div className="mt-6">
            <span className="text-xs font-bold uppercase tracking-[0.18em] text-[#ff7b3b]">
              {project.categoryLabel}
            </span>
            <AnimatedHeadline
              text={project.title}
              as="h1"
              className="font-display mt-2 text-3xl font-semibold text-white sm:text-5xl"
            />
          </div>

          <ScaleIn delayMs={120}>
            <div className="relative mt-8 flex justify-center overflow-hidden rounded-3xl border border-white/15 bg-[#0b0c10] p-2 shadow-2xl">
              {project.mediaType === "video" ? (
                <video
                  src={project.mediaUrl}
                  controls
                  playsInline
                  muted
                  className="max-h-[75vh] w-auto rounded-2xl"
                />
              ) : project.mediaUrl.includes("yd-banner-navy") ? (
                <div className="relative flex aspect-[16/9] max-h-[75vh] w-full items-center justify-center overflow-hidden rounded-2xl bg-[#050507] p-8 sm:p-14">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,77,0,0.18),transparent_65%)]"
                  />
                  <AnimatedLogoMark
                    variant="lockup"
                    ariaLabel={`${project.title} — click to snap shutter`}
                    className="relative z-10 h-auto w-full max-w-[520px] text-white"
                  />
                </div>
              ) : (
                <div className="relative aspect-[4/3] max-h-[75vh] w-full">
                  <Image
                    src={project.mediaUrl}
                    alt={project.mediaAlt}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 1024px"
                    className="object-contain"
                  />
                </div>
              )}
            </div>
          </ScaleIn>
        </div>
      </section>

      {/* DETAILS */}
      <section className="bg-white py-16 text-[#09090b] dark:bg-[#050507] dark:text-white sm:py-20">
        <div className="yd-container grid gap-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-8">
            <h2 className="font-display text-2xl font-semibold text-[#09090b] dark:text-white">
              Project Overview
            </h2>
            <p className="mt-4 text-base leading-relaxed text-zinc-600 dark:text-zinc-300">
              {project.description}
            </p>
          </Reveal>

          <Reveal delayMs={100} className="lg:col-span-4">
            <aside className="space-y-4 rounded-2xl border border-zinc-200 bg-[#fafafa] p-6 dark:border-white/10 dark:bg-[#0b0c10]">
              <div className="flex items-center gap-2.5 text-sm text-zinc-700 dark:text-zinc-300">
                <MapPin className="h-4 w-4 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                <span>{project.location}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm text-zinc-700 dark:text-zinc-300">
                <ShieldCheck className="h-4 w-4 text-[#ff4d00] dark:text-[#ff7b3b]" aria-hidden="true" />
                <span>{project.approvedAssetNote}</span>
              </div>

              <div className="border-t border-zinc-200 pt-4 dark:border-white/10">
                <Link
                  href="/booking"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-[#ff4d00] px-5 py-3 text-sm font-semibold text-white transition-all hover:-translate-y-0.5 hover:bg-[#ff621f]"
                >
                  <span>Request a Booking</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </aside>
          </Reveal>
        </div>
      </section>

      <BottomHorizonCta />
    </div>
  );
}
