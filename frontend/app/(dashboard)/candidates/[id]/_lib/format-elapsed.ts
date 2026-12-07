const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/** e.g. "35 minutos", "2 horas 10 minutos" */
export function formatElapsed(ms: number) {
  const minutes = Math.floor(ms / 60000);
  if (minutes < 1) return "Menos de um minuto";
  if (minutes < 60) return plural(minutes, "minuto");

  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    const rest = minutes % 60;
    return rest === 0
      ? plural(hours, "hora")
      : `${plural(hours, "hora")} ${plural(rest, "minuto")}`;
  }

  const days = Math.floor(hours / 24);
  const restHours = hours % 24;
  return restHours === 0
    ? plural(days, "dia")
    : `${plural(days, "dia")} ${plural(restHours, "hora")}`;
}
