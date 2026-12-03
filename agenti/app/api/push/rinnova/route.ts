import { getSession } from "@/lib/supabase/server";
import { deleteSubscription, saveSubscription, type SubInput } from "@/lib/push-subscriptions";

/** Il browser ha rinnovato l'iscrizione alle notifiche (chiamato dal service worker, con i cookie della sessione). */
export async function POST(req: Request) {
  const { user, business } = await getSession();
  if (!user || !business) return Response.json({ error: "Non autorizzato" }, { status: 401 });
  const body = (await req.json().catch(() => null)) as { old?: string | null; sub?: SubInput } | null;
  try {
    if (body?.old) await deleteSubscription(user.id, body.old);
    await saveSubscription(business.id, user.id, body?.sub ?? {});
  } catch {
    return Response.json({ error: "Iscrizione non valida" }, { status: 400 });
  }
  return Response.json({ ok: true });
}
