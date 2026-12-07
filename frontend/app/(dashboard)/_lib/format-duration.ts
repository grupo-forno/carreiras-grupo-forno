/** e.g. "45 minutos", "1 hora", "1,5 hora" */
export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} minutos`;
  const hours = minutes / 60;
  return hours === 1 ? "1 hora" : `${String(hours).replace(".", ",")} horas`;
}
