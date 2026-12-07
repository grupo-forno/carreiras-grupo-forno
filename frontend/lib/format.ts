import type { JobDetail } from "@/types";

// Shared formats for the dashboard, so a date reads the same on every page

const PAY_FREQUENCY: Record<string, string> = {
  hourly: "hora",
  daily: "dia",
  weekly: "semana",
  monthly: "mês",
  yearly: "ano",
};

/** ex.: "há 5 min", "há 3 h", "há 2 dias" */
export function timeAgo(value: string): string {
  const diff = Date.now() - new Date(value).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "agora mesmo";
  if (mins < 60) return `há ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `há ${hours} h`;
  const days = Math.floor(hours / 24);
  return `há ${days} ${days === 1 ? "dia" : "dias"}`;
}

/** ex.: "14/10/2026", ou um traço quando não há data */
export function formatDate(value: string | null | undefined): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

/** ex.: "14/10/2026, 14:30" */
export function formatDateTime(value: string): string {
  return new Date(value).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** ex.: "14:30", ou vazio quando não há horário */
export function formatTime(value: string | null | undefined): string {
  if (!value) return "";
  return new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

/** ex.: "BRL 2.500 – 3.000/mês", ou null quando a vaga não tem salário */
export function formatSalary(job: JobDetail): string | null {
  if (!job.salaryType) return null;
  const fmt = (n: string | null) => (n ? Number(n).toLocaleString("pt-BR") : "");
  const freq = job.payFrequency ? `/${PAY_FREQUENCY[job.payFrequency] ?? job.payFrequency}` : "";
  if (job.salaryType === "fixed") return `${job.currency} ${fmt(job.salaryFixed)}${freq}`;
  return `${job.currency} ${fmt(job.salaryMin)} – ${fmt(job.salaryMax)}${freq}`;
}
