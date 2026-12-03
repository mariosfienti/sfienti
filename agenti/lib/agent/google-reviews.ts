import { createAdminClient } from "@/lib/supabase/admin";
import { listGoogleReviews, reviewsToAnswer, starsToNumber } from "@/lib/channels/google";
import { draftPublicReply } from "./social";
import { notifyApprovalLater } from "@/lib/push";

/** Giro del mattino: per ogni recensione Google nuova prepara la risposta da approvare. */
export async function proposeGoogleReviewReplies(businessId: string) {
  const db = createAdminClient();
  const reviews = await listGoogleReviews(businessId);
  const { data: seenRows } = await db.from("google_reviews_seen").select("review_id").eq("business_id", businessId);
  const todo = reviewsToAnswer(reviews, new Set((seenRows ?? []).map((r) => r.review_id))).slice(0, 10);

  let n = 0;
  for (const r of todo) {
    // Segnata come vista prima di tutto: se la bozza fallisce non la riproponiamo all'infinito.
    await db.from("google_reviews_seen").insert({ business_id: businessId, review_id: r.reviewId });
    const stars = starsToNumber(r.starRating);
    const text = r.comment?.trim() || `(recensione con ${stars ?? "?"} stelle, senza testo)`;
    const reply = await draftPublicReply(businessId, { where: "Recensione su Google", author: r.reviewer?.displayName, text, rating: stars });
    if (!reply) continue;
    await db.from("pending_actions").insert({
      business_id: businessId,
      agent: "google_business",
      type: "reply_review",
      title: `Rispondi alla recensione${stars ? ` da ${stars} stelle` : ""} di ${r.reviewer?.displayName ?? "un cliente"}`,
      payload: { review_id: r.reviewId, text: reply, original: text.slice(0, 500), stars },
    });
    notifyApprovalLater(businessId, `Recensione Google di ${r.reviewer?.displayName ?? "un cliente"}: la risposta è pronta.`);
    n++;
  }
  return n;
}
