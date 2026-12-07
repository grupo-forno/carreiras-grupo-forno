/** Below this many seconds the clock turns red. */
export const LOW_TIME_SECONDS = 120;

export function formatTime(secs: number): string {
  const safe = Math.max(0, secs);
  const m = Math.floor(safe / 60)
    .toString()
    .padStart(2, "0");
  const s = (safe % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

/** "45 minutos", "1 hora", "1 hora e 30 minutos". */
export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  const h = hours > 0 ? `${hours} ${hours === 1 ? "hora" : "horas"}` : "";
  const m = rest > 0 || hours === 0 ? `${rest} ${rest === 1 ? "minuto" : "minutos"}` : "";
  return [h, m].filter(Boolean).join(" e ");
}
