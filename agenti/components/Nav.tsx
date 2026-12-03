import Link from "next/link";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/crm", label: "Contatti" },
  { href: "/agenda", label: "Agenda" },
  { href: "/preventivi", label: "Preventivi" },
  { href: "/pagine", label: "Pagine" },
  { href: "/contenuti", label: "Contenuti" },
  { href: "/email", label: "Newsletter" },
  { href: "/numeri", label: "Numeri" },
  { href: "/collegamenti", label: "Collegamenti" },
  { href: "/profilo", label: "Profilo" },
];

export default function Nav({ current }: { current: string }) {
  return (
    <nav className="mx-auto flex max-w-6xl gap-4 overflow-x-auto whitespace-nowrap px-4 pt-6 text-sm">
      {links.map((l) => (
        <Link
          key={l.href}
          href={l.href}
          className={current === l.href ? "font-semibold underline underline-offset-4" : "text-neutral-500 hover:text-current"}
        >
          {l.label}
        </Link>
      ))}
    </nav>
  );
}
