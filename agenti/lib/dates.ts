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
