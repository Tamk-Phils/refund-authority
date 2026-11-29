import type { ReactNode } from "react";

import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export function PageShell({
  children,
  hideHeader = false,
}: {
  children: ReactNode;
  hideHeader?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      {!hideHeader && <SiteHeader />}
      <main className="flex-1">{children}</main>
      <SiteFooter />
    </div>
  );
}

export function PageHero({
  eyebrow,
  title,
  intro,
  image,
  alt,
}: {
  eyebrow: string;
  title: string;
  intro: string;
  image?: string;
  alt?: string;
}) {
  return (
    <section className="relative overflow-hidden bg-[#1B2746] px-4 py-10 md:py-14">
      {/* Subtle geometric accents matching the main aesthetic */}
      <div className="pointer-events-none absolute -top-12 right-16 h-40 w-40 rounded-full bg-[#8E82C6]/25" />
      <div className="pointer-events-none absolute -bottom-12 left-16 h-32 w-32 rounded-full bg-[#0E8A8C]/20" />

      <div className="container-page">
        <div className="relative overflow-hidden rounded-2xl bg-white shadow-2xl grid lg:grid-cols-12">
          <div className="relative z-10 bg-[#244B9A] text-white p-8 md:p-12 lg:col-span-8">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#7BE0DC]">{eyebrow}</p>
            <h1 className="mt-3 text-3xl leading-tight md:text-4xl lg:text-5xl font-bold">{title}</h1>
            <p className="mt-4 max-w-2xl text-sm md:text-base leading-relaxed text-white/80">
              {intro}
            </p>
          </div>
          <div className="relative bg-white p-6 flex items-center justify-center lg:col-span-4">
            {image ? (
              <img
                src={image}
                alt={alt || title}
                className="h-44 w-full rounded-xl object-cover shadow-md border border-border"
              />
            ) : (
              <div className="h-32 w-32 rounded-full bg-[#0E8A8C]/10 flex items-center justify-center text-[#0E8A8C] font-display text-4xl font-extrabold">
                $
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
