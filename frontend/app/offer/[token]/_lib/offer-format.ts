import type { PublicOfferView } from "@/types";

export const STATUS_LABELS: Record<string, { label: string; className: string }> = {
  draft: {
    label: "Rascunho",
    className: "bg-slate-100 text-slate-500 dark:bg-neutral-800 dark:text-neutral-400",
  },
  sent: {
    label: "Aguardando resposta",
    className: "bg-(--theme-color)/10 text-[var(--theme-color)]",
  },
  viewed: {
    label: "Aguardando resposta",
    className: "bg-(--theme-color)/10 text-[var(--theme-color)]",
  },
  accepted: {
    label: "Aceita",
    className: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/30 dark:text-emerald-400",
  },
  declined: {
    label: "Recusada",
    className: "bg-red-50 text-red-500 dark:bg-red-950/30 dark:text-red-400",
  },
  expired: {
    label: "Expirada",
    className: "bg-amber-50 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400",
  },
};

// Candidate facing wording, so not the dashboard labels
const EMPLOYMENT_LABELS: Record<string, string> = {
  full_time: "Tempo integral",
  part_time: "Meio período",
  contract: "Contrato",
  internship: "Estágio",
  freelance: "Freelance",
};

export function fmtCurrency(value: number | string | null): string {
  if (value == null) return "—";
  return Number(value).toLocaleString("pt-BR");
}

export function fmtDate(value: string | null): string {
  if (!value) return "—";
  return new Date(value).toLocaleDateString("pt-BR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

/** Date and time in the reader's time zone */
export function fmtDateTime(value: string): string {
  return new Date(value).toLocaleString("pt-BR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  });
}

/** Can the candidate still accept or decline */
export function canRespond(offer: PublicOfferView): boolean {
  return offer.status === "sent" || offer.status === "viewed";
}

/** The label and value rows shown in the details box */
export function offerDetails(offer: PublicOfferView): { label: string; value: string }[] {
  return [
    {
      label: "Salário",
      value: offer.currency
        ? `${offer.currency} ${fmtCurrency(offer.salary)}`
        : fmtCurrency(offer.salary),
    },
    {
      label: "Tipo de contrato",
      value: offer.employmentType
        ? (EMPLOYMENT_LABELS[offer.employmentType] ?? offer.employmentType)
        : "—",
    },
    { label: "Data de início", value: fmtDate(offer.startDate) },
    { label: "Gestor responsável", value: offer.reportingManager || "—" },
  ];
}
