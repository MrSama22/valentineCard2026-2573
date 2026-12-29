/**
 * Free plan rules, shared by the server and the browser so both show the same dates.
 * A free link works for FREE_LINK_DAYS and never dies before Feb 15 (the day after Valentine's).
 */
export const FREE_LINK_DAYS = 30;

/** Feb 15, 00:00 in Bogotá (UTC-5). If the card was created after that moment, it uses next year. */
function feb15After(createdAt: Date): Date {
  const bogota = new Date(createdAt.getTime() - 5 * 60 * 60 * 1000);
  const year = bogota.getUTCFullYear();
  const month = bogota.getUTCMonth(); // 0 = January
  const day = bogota.getUTCDate();
  const passedThisYear = month > 1 || (month === 1 && day > 15);
  return new Date(Date.UTC(passedThisYear ? year + 1 : year, 1, 15, 5, 0, 0));
}

/** The last moment a free (not unlocked) link stays visible. */
export function freeVisibleUntil(createdAt: Date): Date {
  const base = createdAt.getTime() + FREE_LINK_DAYS * 24 * 60 * 60 * 1000;
  return new Date(Math.max(base, feb15After(createdAt).getTime()));
}
