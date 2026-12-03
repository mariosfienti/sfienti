import { unsubscribe } from "@/lib/unsubscribe";

/** Disiscrizione con un clic dai programmi di posta (header List-Unsubscribe-Post). */
export async function POST(_: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const name = await unsubscribe(token);
  return new Response(name === null ? "Link non valido" : "Disiscrizione completata", { status: name === null ? 404 : 200 });
}
