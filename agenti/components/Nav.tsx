import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import NavMobile from "./NavMobile";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/approvare", label: "Da approvare" },
  { href: "/crm", label: "Contatti" },
  { href: "/agenda", label: "Agenda" },
  { href: "/preventivi", label: "Preventivi" },
  { href: "/pagine", label: "Pagine" },
  { href: "/contenuti", label: "Contenuti" },
  { href: "/email", label: "Newsletter" },
  { href: "/numeri", label: "Numeri" },
  { href: "/collegamenti", label: "Collegamenti" },
  { href: "/notifiche", label: "Notifiche" },
  { href: "/profilo", label: "Profilo" },
];

/** Quante cose aspettano il «sì, fallo»: il numero sul menu. RLS limita alle attività dell'utente. */
async function inAttesa() {
  try {
    const supabase = await createClient();
    const { count } = await supabase.from("pending_actions").select("id", { count: "exact", head: true }).eq("status", "pending");
    return count ?? 0;
  } catch {
    return 0;
  }
}

export default async function Nav({ current }: { current: string }) {
  const n = await inAttesa();
  return (
    <>
      {/* Computer: la riga in alto */}
      <nav className="mx-auto hidden max-w-6xl flex-wrap gap-x-4 gap-y-2 px-4 pt-6 text-sm md:flex" aria-label="Menu">
        {links.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            aria-current={current === l.href ? "page" : undefined}
            className={current === l.href ? "font-semibold underline underline-offset-4" : "text-neutral-500 hover:text-current"}
          >
            {l.label}
            {l.href === "/approvare" && n > 0 && (
              <span className="ml-1 rounded-full bg-amber-400 px-1.5 text-xs font-semibold text-neutral-900">{n}</span>
            )}
          </Link>
        ))}
      </nav>
      {/* Telefono: la barra in basso */}
      <NavMobile current={current} inAttesa={n} altri={links.filter((l) => !["/manager", "/approvare", "/agenda", "/crm"].includes(l.href))} />
    </>
  );
}
