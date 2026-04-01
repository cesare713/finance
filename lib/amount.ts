export function parseDartAmount(raw: string | undefined | null): number | null {
  if (raw == null || typeof raw !== "string") return null;
  const t = raw.trim();
  if (t === "" || t === "-") return null;
  const n = Number(t.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

export function formatKrw(n: number): string {
  return new Intl.NumberFormat("ko-KR", { maximumFractionDigits: 0 }).format(n);
}
