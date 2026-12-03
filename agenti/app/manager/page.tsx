import { redirect } from "next/navigation";
import { getSession } from "@/lib/supabase/server";
import Nav from "@/components/Nav";
import Chat from "@/components/Chat";

export const metadata = { title: "Manager" };

/** La chat con il Manager a tutta pagina: sul telefono è la scheda principale. */
export default async function Manager() {
  const { user, business } = await getSession();
  if (!user) redirect("/auth/login");
  if (!business) redirect("/onboarding");
  return (
    <>
      <Nav current="/manager" />
      <main className="mx-auto flex h-[calc(100dvh-5.5rem-env(safe-area-inset-bottom))] max-w-3xl flex-col px-3 pb-3 pt-3 md:h-[calc(100dvh-4rem)] md:px-4 md:pt-6">
        <Chat pieno />
      </main>
    </>
  );
}
