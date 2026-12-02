import "@fontsource/kalam/400.css";
import Link from "next/link";
import Logo from "@/components/sito/Logo";
import { CONTACT_EMAIL } from "@/lib/site";

const links = [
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
      <header className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link href="/" aria-label="Clarillo, pagina iniziale">
          <Logo />
        </Link>
        <nav aria-label="Principale" className="flex items-center gap-1 text-[15px] sm:gap-2">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hidden rounded-md px-3 py-2 text-grafite hover:text-biro md:inline-block">
              {l.label}
            </Link>
          ))}
          <Link href="/auth/login" className="rounded-md px-3 py-2 text-grafite hover:text-biro">
            Accedi
          </Link>
          <Link href="/#candidati" className="rounded-lg bg-biro px-4 py-2 font-semibold text-white hover:bg-biro-scuro">
            Prova gratis
          </Link>
        </nav>
      </header>

      <main id="contenuto">{children}</main>

      <footer className="mt-24 border-t-2 border-inchiostro/10 bg-carta">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 text-[15px] text-grafite sm:flex-row sm:items-end sm:justify-between sm:px-6">
          <div>
            <Logo />
            <p className="mt-3 max-w-sm">Risponde ai tuoi clienti su WhatsApp mentre tu lavori.</p>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <a href={`mailto:${CONTACT_EMAIL}`} className="hover:text-biro">{CONTACT_EMAIL}</a>
            <Link href="/privacy" className="hover:text-biro">Privacy</Link>
            <Link href="/auth/login" className="hover:text-biro">Accedi</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
