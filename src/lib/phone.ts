/** נרמול וולידציה של מספרי טלפון ישראליים (נייד וקווי). */
export function normalizePhone(input: string): string | null {
  let d = (input || "").replace(/[\s\-().]/g, "");
  if (!/^\+?\d+$/.test(d)) return null;
  if (d.startsWith("+972")) d = "0" + d.slice(4);
  else if (d.startsWith("00972")) d = "0" + d.slice(5);
  else if (d.startsWith("972")) d = "0" + d.slice(3);
  d = d.replace(/^\+/, "");
  if (/^05\d{8}$/.test(d)) return d; // נייד
  if (/^0(?:[23489]|7\d)\d{7}$/.test(d)) return d; // קווי / 07x
  return null;
}

export function formatPhone(n: string): string {
  if (/^05\d{8}$/.test(n)) return `${n.slice(0, 3)}-${n.slice(3)}`;
  if (/^07\d{8}$/.test(n)) return `${n.slice(0, 3)}-${n.slice(3)}`;
  if (/^0\d{8}$/.test(n)) return `${n.slice(0, 2)}-${n.slice(2)}`;
  return n;
}
