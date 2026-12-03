# Email di accesso (Supabase Auth)

Modelli da incollare su Supabase → **Authentication → Emails → Templates**.
Si modificano solo con l'SMTP personalizzato attivo (Brevo, mittente `accesso@clarillo.com`).

| Modello su Supabase | File | Oggetto |
|---|---|---|
| Magic link or OTP | `magic-link.html` | Il tuo link per entrare in Clarillo |
| Confirm sign up | `confirm-signup.html` | Conferma la tua email e inizia con Clarillo |
| Invite user | `invite-user.html` | Sei stato invitato su Clarillo |
| Change email address | `change-email.html` | Conferma il tuo nuovo indirizzo email |

Gli altri (Reset password, Reauthentication, notifiche di sicurezza) non servono: Clarillo entra solo con il link, senza password.

Per cambiare grafica o testi: modifica il generatore e rigenera tutti i file insieme, così restano coordinati.
L'accesso usa il flusso PKCE: il link funziona solo nel browser da cui è stato chiesto, per questo le email lo dicono.
