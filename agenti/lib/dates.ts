/** Data di oggi in Italia, "YYYY-MM-DD". */
export function todayInRome() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
}

/**
 * Limite per "da ricontattare": tutto ciò che scade entro la fine di oggi.
 * Le date di ricontatto sono salvate a mezzogiorno UTC del giorno scelto.
 */
export function endOfTodayIso() {
  return `${todayInRome()}T23:59:59Z`;
}

const ROME = "Europe/Rome";

/** "Mercoledì 3 dicembre 2026": per dare all'agente il giorno della settimana. */
export function todayLongInRome(d = new Date()) {
  return new Intl.DateTimeFormat("it-IT", { timeZone: ROME, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(d);
}

/** Converte un giorno e un'ora italiani ("2026-12-04", "09:30") nell'istante UTC giusto, ora legale compresa. */
export function romeToIso(date: string, time: string) {
  const guess = new Date(`${date}T${time}:00Z`);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: ROME, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(guess).map((p) => [p.type, p.value]),
  );
  const asRome = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute);
  return new Date(guess.getTime() - (asRome - guess.getTime())).toISOString();
}

/** Giorno ("2026-12-04") e ora ("09:30") italiani di un istante. */
export function isoToRome(iso: string) {
  const d = new Date(iso);
  return {
    date: new Intl.DateTimeFormat("en-CA", { timeZone: ROME }).format(d),
    time: new Intl.DateTimeFormat("it-IT", { timeZone: ROME, hour: "2-digit", minute: "2-digit" }).format(d),
  };
}

/** "ven 4 dic, 09:30" */
export function formatRome(iso: string, opts: Intl.DateTimeFormatOptions = { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) {
  return new Intl.DateTimeFormat("it-IT", { timeZone: ROME, ...opts }).format(new Date(iso));
}

/** Aggiunge giorni a una data "YYYY-MM-DD". */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
