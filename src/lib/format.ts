export function formatEventDate(date: string, time: string): string {
  if (!date && !time) return "";
  const parts: string[] = [];
  if (date) {
    const d = new Date(date + "T12:00:00");
    parts.push(
      isNaN(d.getTime())
        ? date
        : d.toLocaleDateString("he-IL", { weekday: "long", day: "numeric", month: "long", year: "numeric" })
    );
  }
  if (time) parts.push(`בשעה ${time}`);
  return parts.join(" · ");
}
