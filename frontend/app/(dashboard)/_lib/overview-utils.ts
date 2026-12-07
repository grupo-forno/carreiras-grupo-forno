import type { AnalyticsReport } from "@/types";

export type Period = "7d" | "30d" | "90d";
export type Tone = "good" | "bad" | "neutral";

export const PERIODS: { value: Period; label: string; days: number }[] = [
  { value: "7d", label: "Últimos 7 dias", days: 7 },
  { value: "30d", label: "Últimos 30 dias", days: 30 },
  { value: "90d", label: "Últimos 90 dias", days: 90 },
];

export const periodOf = (value: Period) => PERIODS.find((p) => p.value === value) ?? PERIODS[0];

export interface Delta {
  text: string;
  tone: Tone;
}

export interface Kpi {
  key: "applications" | "positions" | "timeToHire" | "offerRate";
  label: string;
  /** The figure, or "—" when there is no data to show. */
  value: string;
  unit?: string;
  /** Change from the previous period */
  delta: Delta | null;
  /** One line under the figure saying what it counts. */
  hint: string;
}

/** Drop a trailing ".0" */
const trim = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1).replace(".", ","));

/** e.g. "+12,5%" or "Sem alteração" */
export function percentDelta(pct: number | null): Delta | null {
  if (pct === null) return null;
  if (pct === 0) return { text: "Sem alteração", tone: "neutral" };
  return { text: `${pct > 0 ? "+" : "-"}${trim(Math.abs(pct))}%`, tone: pct > 0 ? "good" : "bad" };
}

/** Percentage points */
export function pointsDelta(points: number | null): Delta | null {
  if (points === null) return null;
  if (points === 0) return { text: "Sem alteração", tone: "neutral" };
  return {
    text: `${points > 0 ? "+" : "-"}${trim(Math.abs(points))} pts`,
    tone: points > 0 ? "good" : "bad",
  };
}

/** Fewer days is better */
export function fasterDelta(days: number | null): Delta | null {
  if (days === null) return null;
  if (days === 0) return { text: "Sem alteração", tone: "neutral" };
  const n = trim(Math.abs(days));
  const unit = Math.abs(days) === 1 ? "dia" : "dias";
  return days > 0 ? { text: `${n} ${unit} mais rápido`, tone: "good" } : { text: `${n} ${unit} mais lento`, tone: "bad" };
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function buildKpis(summary: AnalyticsReport["summary"]): Kpi[] {
  const s = summary;
  return [
    {
      key: "applications",
      label: "Novas candidaturas",
      value: String(s.newCandidates),
      delta: percentDelta(s.totalCandidatesDeltaPct),
      hint: `${plural(s.totalCandidates, "candidato", "candidatos")} no total`,
    },
    {
      key: "positions",
      label: "Vagas abertas",
      value: String(s.openPositions),
      delta: null,
      hint: "Vagas abertas neste momento",
    },
    {
      key: "timeToHire",
      label: "Tempo para contratar",
      value: s.avgTimeToHireDays === null ? "—" : trim(s.avgTimeToHireDays),
      unit: s.avgTimeToHireDays === null ? undefined : s.avgTimeToHireDays === 1 ? "dia" : "dias",
      delta: fasterDelta(s.avgTimeToHireDeltaDays),
      hint:
        s.avgTimeToHireDays === null
          ? "Nenhuma proposta foi aceita neste período"
          : "Da candidatura até a proposta aceita",
    },
    {
      key: "offerRate",
      label: "Aceitação de propostas",
      value: s.offerAcceptanceRate === null ? "—" : `${trim(s.offerAcceptanceRate)}%`,
      delta: pointsDelta(s.offerAcceptanceRateDeltaPct),
      hint:
        s.offersSent === 0
          ? "Nenhuma proposta foi enviada neste período"
          : `${plural(s.offersSent, "proposta enviada", "propostas enviadas")} neste período`,
    },
  ];
}

/** e.g. "hoje", "23 dias" */
export function ageLabel(days: number): string {
  if (days <= 0) return "hoje";
  return plural(days, "dia", "dias");
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** e.g. "Hoje, 14:30" in the viewer's time zone */
export function interviewWhen(iso: string, now: number): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const time = date.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  const today = new Date(now);
  const tomorrow = new Date(now);
  tomorrow.setDate(today.getDate() + 1);
  if (sameDay(date, today)) return `Hoje, ${time}`;
  if (sameDay(date, tomorrow)) return `Amanhã, ${time}`;
  const day = date.toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "short" });
  return `${day}, ${time}`;
}

/** Whole days between an ISO date and now. */
export function daysAgo(iso: string, now: number): number {
  return Math.max(0, Math.floor((now - new Date(iso).getTime()) / 86_400_000));
}
