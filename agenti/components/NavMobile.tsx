"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Voce = { href: string; label: string };

const ICONE: Record<string, React.ReactNode> = {
  "/manager": <path d="M4 5h16v11H9l-5 4z" />,
  "/approvare": <path d="M5 12l4 4 10-10" />,
  "/agenda": <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  "/crm": <><circle cx="12" cy="8" r="4" /><path d="M4 20c1.5-4 4.5-6 8-6s6.5 2 8 6" /></>,
  altro: <><circle cx="5" cy="12" r="1.4" /><circle cx="12" cy="12" r="1.4" /><circle cx="19" cy="12" r="1.4" /></>,
};

const SCHEDE: Voce[] = [
  { href: "/manager", label: "Manager" },
  { href: "/approvare", label: "Da approvare" },
  { href: "/agenda", label: "Agenda" },
  { href: "/crm", label: "Contatti" },
];

/** Barra in basso per il telefono: le quattro cose di ogni giorno, il resto in «Altro». */
export default function NavMobile({ current, inAttesa, altri }: { current: string; inAttesa: number; altri: Voce[] }) {
  const [aperto, setAperto] = useState(false);
  const altroAttivo = altri.some((l) => l.href === current);

  useEffect(() => {
    if (!aperto) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setAperto(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [aperto]);

  const icona = (k: string) => (
    <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONE[k]}
    </svg>
  );

  return (
    <>
      {aperto && (
        <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Altre sezioni">
          <button className="absolute inset-0 bg-black/40" aria-label="Chiudi" onClick={() => setAperto(false)} />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] shadow-2xl dark:bg-neutral-900">
            <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-neutral-300 dark:bg-neutral-700" aria-hidden="true" />
            <ul className="grid grid-cols-2 gap-2">
              {altri.map((l) => (
                <li key={l.href}>
                  <Link
                    href={l.href}
                    onClick={() => setAperto(false)}
                    aria-current={current === l.href ? "page" : undefined}
                    className={`block rounded-xl border px-4 py-3 text-[15px] ${current === l.href ? "border-neutral-900 font-semibold dark:border-white" : "border-neutral-200 dark:border-neutral-800"}`}
                  >
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      <nav
        className="barra-mobile fixed inset-x-0 bottom-0 z-50 border-t border-neutral-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/95 md:hidden"
        aria-label="Menu"
      >
        <ul className="grid grid-cols-5">
          {SCHEDE.map((s) => {
            const on = current === s.href;
            return (
              <li key={s.href}>
                <Link
                  href={s.href}
                  aria-current={on ? "page" : undefined}
                  className={`relative flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] ${on ? "font-semibold text-neutral-900 dark:text-white" : "text-neutral-500"}`}
                >
                  {icona(s.href)}
                  {s.label}
                  {s.href === "/approvare" && inAttesa > 0 && (
                    <span className="absolute left-1/2 top-1.5 ml-1.5 min-w-5 rounded-full bg-amber-400 px-1 text-center text-[11px] font-bold leading-5 text-neutral-900">
                      {inAttesa > 99 ? "99+" : inAttesa}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
          <li>
            <button
              onClick={() => setAperto(!aperto)}
              aria-expanded={aperto}
              className={`flex h-16 w-full flex-col items-center justify-center gap-0.5 text-[11px] ${altroAttivo || aperto ? "font-semibold text-neutral-900 dark:text-white" : "text-neutral-500"}`}
            >
              {icona("altro")}
              Altro
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
