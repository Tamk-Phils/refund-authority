import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, X, Mail, User, ArrowRight } from "lucide-react";

import { NAV } from "@/lib/site-data";
import { useBanking } from "@/lib/banking/store";

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const { currentUser } = useBanking();

  return (
    <header className="sticky top-0 z-50 bg-[#1B2746] text-white border-b border-white/10">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0E8A8C] text-white font-display font-extrabold text-sm">
              $
            </span>
            <span className="font-display text-lg font-bold tracking-tight lowercase">
              summit bank
            </span>
          </Link>

          <nav className="hidden lg:flex items-center gap-2">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                activeOptions={{ exact: item.to === "/" }}
                className="rounded-full px-4 py-1.5 text-xs font-semibold tracking-wider text-white/80 transition-all hover:text-white [&.active]:border [&.active]:border-white/50 [&.active]:text-white [&.active]:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="hidden lg:flex items-center gap-3">
          <Link
            to="/contact"
            aria-label="Contact us"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#244B9A] shadow-sm transition-transform hover:scale-105"
          >
            <Mail className="h-4 w-4" />
          </Link>

          {currentUser ? (
            <Link
              to="/banking"
              className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-[#244B9A] px-5 py-1.5 text-xs font-semibold tracking-wider text-white transition-colors hover:bg-[#1e3f82]"
            >
              <User className="h-3.5 w-3.5" />
              <span>PORTAL ({(currentUser.fullName.split(" ")[0] ?? "USER").toUpperCase()})</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-white px-5 py-1.5 text-xs font-bold tracking-wider text-[#244B9A] transition-colors hover:bg-white/90"
            >
              <User className="h-3.5 w-3.5" />
              <span>LOGIN</span>
            </Link>
          )}
        </div>

        <button
          type="button"
          aria-label="Toggle navigation"
          className="lg:hidden text-white"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 bg-[#244B9A] lg:hidden">
          <nav className="container-page flex flex-col py-3 gap-1">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-xs font-semibold tracking-wider text-white/90 hover:bg-white/10"
              >
                {item.label}
              </Link>
            ))}
            <div className="flex gap-2 pt-3 border-t border-white/15 mt-2">
              {currentUser ? (
                <Link
                  to="/banking"
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-full bg-white py-2 text-center text-xs font-bold text-[#244B9A]"
                >
                  ONLINE BANKING
                </Link>
              ) : (
                <>
                  <Link
                    to="/auth"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-full border border-white/50 py-2 text-center text-xs font-bold text-white"
                  >
                    LOGIN
                  </Link>
                  <Link
                    to="/auth"
                    search={{ mode: "register" }}
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-full bg-white py-2 text-center text-xs font-bold text-[#244B9A]"
                  >
                    OPEN ACCOUNT
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
