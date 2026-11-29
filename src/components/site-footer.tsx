import { Link } from "@tanstack/react-router";

import { BANK_SERVICES, NAV, SITE } from "@/lib/site-data";

export function SiteFooter() {
  return (
    <footer className="bg-[#1B2746] text-white border-t border-white/10">
      <div className="container-page grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0E8A8C] text-white font-display font-extrabold">
              $
            </span>
            <span className="font-display text-lg font-bold tracking-tight lowercase">
              summit bank
            </span>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-white/70">
            {SITE.tagline}. Secure digital banking for individuals, families, and businesses.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7BE0DC]">Navigation</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            {NAV.map((item) => (
              <li key={item.to}>
                <Link to={item.to} className="hover:text-white transition-colors">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <Link to="/banking" className="hover:text-white transition-colors">
                ONLINE BANKING
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7BE0DC]">Products</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            {BANK_SERVICES.map((s) => (
              <li key={s.slug}>
                <Link to="/services" hash={s.slug} className="hover:text-white transition-colors">
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7BE0DC]">Headquarters</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-white/75">
            <li>{SITE.address}</li>
            <li>
              <a className="hover:text-white" href={`tel:${SITE.phone.replace(/[^+\d]/g, "")}`}>
                {SITE.phone}
              </a>
            </li>
            <li>
              <a className="hover:text-white" href={`mailto:${SITE.email}`}>
                {SITE.email}
              </a>
            </li>
            <li>24/7 Lost Card Hotline: {SITE.supportPhone}</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-3 py-6 text-xs text-white/60 md:flex-row md:items-center md:justify-between">
          <p>
            &copy; {new Date().getFullYear()} {SITE.name}. All rights reserved.
          </p>
          <p className="max-w-2xl md:text-right">
            Protected with 2FA authentication, real-time AML/fraud screening, and a reconciled double-entry financial ledger.
          </p>
        </div>
      </div>
    </footer>
  );
}
