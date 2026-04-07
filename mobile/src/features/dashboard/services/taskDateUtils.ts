/** Calendar helpers for YYYY-MM-DD task keys (UTC date slice consistent with existing code). */

export function addDaysToDateStr(dateStr: string, deltaDays: number): string {
  const d = new Date(dateStr + 'T12:00:00.000Z');
  d.setUTCDate(d.getUTCDate() + deltaDays);
  return d.toISOString().slice(0, 10);
}
