import Link from "next/link";
import Logo from "@/components/sito/Logo";
import { CONTACT_EMAIL } from "@/lib/site";

const links = [
  { href: "/#demo", label: "Demo" },
  { href: "/#come-funziona", label: "Come funziona" },
  { href: "/#prezzi", label: "Prezzi" },
  { href: "/#domande", label: "Domande" },
];

export default function SitoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="sito min-h-screen">
      <a href="#contenuto" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2">
        Vai al contenuto
      </a>
      <header className="sticky top-[env(safe-area-inset-top,0px)] z-40 h-[72px] border-b border-white/10 bg-notte/90 backdrop-blur-xl">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" aria-label="Clarillo, pagina iniziale">
            <Logo className="text-white" />
          </Link>
          <nav aria-label="Principale" className="flex items-center gap-1 text-[15px] sm:gap-2">
            {links.map((l) => (
              <Link key={l.href} href={l.href} className="hidden rounded-md px-3 py-2 text-white/70 hover:text-white md:inline-block">
                {l.label}
              </Link>
            ))}
            <Link href="/auth/login" className="rounded-md px-3 py-2 text-white/70 hover:text-white">
              Accedi
            </Link>
            <Link href="/#candidati" className="rounded-lg bg-white px-4 py-2 font-semibold text-notte hover:bg-white/90">
              Prova gratis
            </Link>
          </nav>
        </div>
      </header>

      <main id="contenuto">{children}</main>

      <footer className="border-t border-inchiostro/10 bg-luce">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 text-[15px] text-grafite sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <Logo className="text-inchiostro" />
            <p className="mt-3 max-w-sm">Agenti AI che rispondono ai tuoi clienti su WhatsApp mentre tu lavori.</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-inchiostro">{CONTACT_EMAIL}</a>
            <Link href="/privacy" className="hover:text-inchiostro">Privacy</Link>
            <Link href="/auth/login" className="hover:text-inchiostro">Accedi</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
