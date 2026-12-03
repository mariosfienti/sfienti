import crypto from "node:crypto";
import { cookies } from "next/headers";

/**
 * Protezione del ritorno dai login di Facebook e Google (parametro "state"):
 * un valore a caso salvato in un cookie, che deve tornare identico.
 */
export async function newOAuthState(provider: string) {
  const state = crypto.randomBytes(24).toString("hex");
  (await cookies()).set(`oauth_${provider}`, state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/" });
  return state;
}

export async function checkOAuthState(provider: string, state: string | null) {
  const jar = await cookies();
  const saved = jar.get(`oauth_${provider}`)?.value;
  jar.delete(`oauth_${provider}`);
  if (!saved || !state || saved.length !== state.length) return false;
  return crypto.timingSafeEqual(Buffer.from(saved), Buffer.from(state));
}
