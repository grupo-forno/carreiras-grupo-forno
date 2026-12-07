import type { Job } from "@/types";

export const EMPLOYMENT_TYPE_LABELS: Record<Job["employmentType"], string> = {
  full_time: "Tempo integral",
  part_time: "Meio período",
  contract: "Contrato",
  internship: "Estágio",
  freelance: "Freelance",
};

export const STATUS_LABELS: Record<Job["status"], string> = {
  draft: "Rascunho",
  inactive: "Inativa",
  published: "Publicada",
  closed: "Encerrada",
  archived: "Arquivada",
};

export const PAY_FREQUENCY_LABELS: Record<string, string> = {
  hourly: "Por hora",
  monthly: "Mensal",
  yearly: "Anual",
};
