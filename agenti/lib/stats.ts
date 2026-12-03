import { createAdminClient } from "@/lib/supabase/admin";

/** Numeri di un periodo. Tutti conteggi: si confrontano con il periodo precedente della stessa durata. */
export type PeriodStats = {
  nuoviContatti: number;
  daPagine: number;
  messaggiClienti: number;
  conversazioni: number;
  preventiviCreati: number;
  preventiviAccettati: number;
  valoreAccettato: number;          // € IVA inclusa
  appuntamenti: number;
  azioniApprovate: number;
  azioniRifiutate: number;
  newsletterInviate: number;
};

/** Situazione di adesso, indipendente dal periodo. */
export type Snapshot = {
  pipeline: Record<string, number>;   // contatti per fase
  preventiviInAttesa: number;         // inviati da più di 5 giorni, non accettati
  nuoviSenzaRicontatto: number;       // "nuovo" da più di 2 giorni, senza data di ricontatto
  azioniFerme: number;                // da approvare da più di 2 giorni
  iscrittiNewsletter: number;
  ultimaNewsletterGiorni: number | null;
  paginePubblicate: number;
  haLinkRecensioni: boolean;
  sorgenti: Record<string, number>;   // da dove arrivano i contatti del periodo
};

export type Report = { days: number; current: PeriodStats; previous: PeriodStats; snapshot: Snapshot; consigli: string[] };

const DAY = 86_400_000;

/** Variazione percentuale arrotondata; null se prima era zero (non ha senso dire "+∞%"). */
export function delta(now: number, before: number) {
  if (!before) return null;
  return Math.round(((now - before) / before) * 100);
}

/** Tasso di accettazione dei preventivi, in percentuale intera. */
export const acceptRate = (s: PeriodStats) => (s.preventiviCreati ? Math.round((s.preventiviAccettati / s.preventiviCreati) * 100) : null);

/**
 * Consigli concreti dai numeri, al massimo tre, dal più urgente.
 * Sono regole semplici e spiegabili: il titolare deve capire subito perché glieli diamo.
 */
export function suggestions(cur: PeriodStats, prev: PeriodStats, s: Snapshot): string[] {
  const out: string[] = [];
  if (s.azioniFerme > 0)
    out.push(`${s.azioniFerme} ${s.azioniFerme === 1 ? "proposta aspetta" : "proposte aspettano"} il tuo ok da più di due giorni: aprile dalla Dashboard.`);
  if (s.preventiviInAttesa > 0)
    out.push(`${s.preventiviInAttesa} ${s.preventiviInAttesa === 1 ? "preventivo è senza risposta" : "preventivi sono senza risposta"} da più di 5 giorni. Chiedi al Manager di preparare un ricontatto.`);
  if (s.nuoviSenzaRicontatto > 0)
    out.push(`${s.nuoviSenzaRicontatto} ${s.nuoviSenzaRicontatto === 1 ? "contatto nuovo non ha" : "contatti nuovi non hanno"} un ricontatto programmato: rischi di perderli.`);
  const d = delta(cur.nuoviContatti, prev.nuoviContatti);
  if (d !== null && d <= -30 && prev.nuoviContatti >= 3)
    out.push(`Sono arrivati meno contatti del periodo prima (${d}%). Una landing page con un'offerta, o una newsletter ai clienti passati, può aiutare.`);
  if (cur.preventiviAccettati > 0 && !s.haLinkRecensioni)
    out.push("Hai chiuso dei lavori: aggiungi nel Profilo il link alle recensioni Google e Clarillo le chiederà ai clienti contenti.");
  if (s.iscrittiNewsletter >= 20 && (s.ultimaNewsletterGiorni === null || s.ultimaNewsletterGiorni > 30))
    out.push(`${s.iscrittiNewsletter} contatti vogliono le tue email, ma non ne mandi una da più di un mese.`);
  if (s.paginePubblicate === 0 && cur.nuoviContatti < 5)
    out.push("Non hai ancora una landing page pubblicata: chiedi al Manager di prepararne una per il servizio che rende di più.");
  return out.slice(0, 3);
}

async function count(q: PromiseLike<{ count: number | null; error: unknown }>) {
  const { count, error } = await q;
  if (error) throw error;
  return count ?? 0;
}

async function period(businessId: string, from: string, to: string): Promise<PeriodStats> {
  const db = createAdminClient();
  const head = { count: "exact" as const, head: true };
  const between = <T extends { gte: (c: string, v: string) => T; lt: (c: string, v: string) => T }>(q: T, col = "created_at") => q.gte(col, from).lt(col, to);

  const [nuoviContatti, daPagine, messaggiClienti, preventiviCreati, appuntamenti, azioniApprovate, azioniRifiutate, newsletterInviate, accettati, convs] =
    await Promise.all([
      count(between(db.from("contacts").select("id", head).eq("business_id", businessId))),
      count(between(db.from("contacts").select("id", head).eq("business_id", businessId).like("source", "pagina:%"))),
      count(between(db.from("messages").select("id, conversations!inner(business_id)", head).eq("conversations.business_id", businessId).eq("role", "customer"))),
      count(between(db.from("quotes").select("id", head).eq("business_id", businessId))),
      count(between(db.from("appointments").select("id", head).eq("business_id", businessId).eq("status", "confermato"), "starts_at")),
      count(between(db.from("pending_actions").select("id", head).eq("business_id", businessId).eq("status", "done"), "decided_at")),
      count(between(db.from("pending_actions").select("id", head).eq("business_id", businessId).eq("status", "rejected"), "decided_at")),
      count(between(db.from("email_campaigns").select("id", head).eq("business_id", businessId).eq("status", "inviata"), "sent_at")),
      between(db.from("quotes").select("items").eq("business_id", businessId).eq("status", "accettato"), "accepted_at"),
      between(db.from("messages").select("conversation_id, conversations!inner(business_id)").eq("conversations.business_id", businessId).eq("role", "customer"))
        .limit(5000),
    ]);
  if (accettati.error) throw accettati.error;
  if (convs.error) throw convs.error;

  const valoreAccettato = (accettati.data ?? []).reduce(
    (sum, q) => sum + ((q.items ?? []) as { quantita: number; prezzo: number }[]).reduce((s, i) => s + (Number(i.quantita) || 0) * (Number(i.prezzo) || 0), 0),
    0,
  );
  return {
    nuoviContatti, daPagine, messaggiClienti,
    conversazioni: new Set((convs.data ?? []).map((m) => m.conversation_id)).size,
    preventiviCreati, preventiviAccettati: accettati.data?.length ?? 0, valoreAccettato: Math.round(valoreAccettato * 100) / 100,
    appuntamenti, azioniApprovate, azioniRifiutate, newsletterInviate,
  };
}

async function snapshot(businessId: string, from: string, to: string): Promise<Snapshot> {
  const db = createAdminClient();
  const head = { count: "exact" as const, head: true };
  const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString();

  const [stages, preventiviInAttesa, nuoviSenzaRicontatto, azioniFerme, iscritti, ultima, paginePubblicate, biz, fonti] = await Promise.all([
    db.from("contacts").select("stage").eq("business_id", businessId).limit(20000),
    count(db.from("quotes").select("id", head).eq("business_id", businessId).eq("status", "inviato").lt("created_at", ago(5))),
    count(db.from("contacts").select("id", head).eq("business_id", businessId).eq("stage", "nuovo").is("next_follow_up_at", null).lt("created_at", ago(2))),
    count(db.from("pending_actions").select("id", head).eq("business_id", businessId).eq("status", "pending").lt("created_at", ago(2))),
    count(db.from("contacts").select("id", head).eq("business_id", businessId).eq("marketing_consent", true).is("unsubscribed_at", null).not("email", "is", null)),
    db.from("email_campaigns").select("sent_at").eq("business_id", businessId).eq("status", "inviata").order("sent_at", { ascending: false }).limit(1).maybeSingle(),
    count(db.from("pages").select("id", head).eq("business_id", businessId).eq("published", true)),
    db.from("businesses").select("profile").eq("id", businessId).single(),
    db.from("contacts").select("source").eq("business_id", businessId).gte("created_at", from).lt("created_at", to).limit(5000),
  ]);

  const pipeline: Record<string, number> = { nuovo: 0, contattato: 0, preventivo: 0, vinto: 0, perso: 0 };
  for (const c of stages.data ?? []) pipeline[c.stage] = (pipeline[c.stage] ?? 0) + 1;
  const sorgenti: Record<string, number> = {};
  for (const c of fonti.data ?? []) {
    const k = sourceLabel(c.source);
    sorgenti[k] = (sorgenti[k] ?? 0) + 1;
  }
  const last = ultima.data?.sent_at as string | undefined;
  return {
    pipeline, preventiviInAttesa, nuoviSenzaRicontatto, azioniFerme,
    iscrittiNewsletter: iscritti,
    ultimaNewsletterGiorni: last ? Math.floor((Date.now() - new Date(last).getTime()) / DAY) : null,
    paginePubblicate,
    haLinkRecensioni: !!String((biz.data?.profile as Record<string, unknown> | null)?.review_link ?? "").trim(),
    sorgenti,
  };
}

/** Nome leggibile della provenienza di un contatto. */
export function sourceLabel(source: string | null) {
  if (!source) return "a mano";
  if (source.startsWith("pagina:")) return "landing page";
  if (source === "import") return "importati";
  return source;
}

/** Report completo: ultimi `days` giorni contro i `days` giorni prima. */
export async function buildReport(businessId: string, days = 7, now = new Date()): Promise<Report> {
  const to = now.toISOString();
  const from = new Date(now.getTime() - days * DAY).toISOString();
  const before = new Date(now.getTime() - 2 * days * DAY).toISOString();
  const [current, previous, snap] = await Promise.all([period(businessId, from, to), period(businessId, before, from), snapshot(businessId, from, to)]);
  return { days, current, previous, snapshot: snap, consigli: suggestions(current, previous, snap) };
}

/** Righe del report con confronto, usate sia nell'email sia nella pagina Numeri. */
export function reportRows(r: Report) {
  const c = r.current, p = r.previous;
  return [
    { label: "Contatti nuovi", now: c.nuoviContatti, before: p.nuoviContatti },
    { label: "Clienti che ti hanno scritto", now: c.conversazioni, before: p.conversazioni },
    { label: "Preventivi fatti", now: c.preventiviCreati, before: p.preventiviCreati },
    { label: "Preventivi accettati", now: c.preventiviAccettati, before: p.preventiviAccettati },
    { label: "Appuntamenti", now: c.appuntamenti, before: p.appuntamenti },
    { label: "Proposte approvate", now: c.azioniApprovate, before: p.azioniApprovate },
  ].map((row) => ({ ...row, delta: delta(row.now, row.before) }));
}
