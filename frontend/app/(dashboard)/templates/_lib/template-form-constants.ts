export const INPUT_CLASS =
  "h-9 bg-gray-100 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-600 shadow-none rounded-md text-sm placeholder:text-slate-400 dark:placeholder:text-neutral-500 text-slate-900 dark:text-neutral-100 focus-visible:border-theme focus-visible:ring-0 aria-invalid:border-red-500";

export const TEXTAREA_CLASS =
  "w-full bg-gray-100 dark:bg-neutral-800 border border-slate-300 dark:border-neutral-600 shadow-none rounded-md px-3 py-2 text-sm text-slate-900 dark:text-neutral-100 placeholder:text-slate-400 dark:placeholder:text-neutral-500 resize-none focus-visible:ring-0 focus-visible:border-theme focus:outline-none";

// Keep in sync with backend/src/services/variable.service.ts
export const VARS = [
  "candidate_name",
  "job_title",
  "company_name",
  "start_date",
  "salary",
  "currency",
  "employment_type",
  "reporting_manager",
  "benefits",
  "offer_review_url",
];

/** Only available for offers */
export const OFFER_ONLY_VARS = new Set([
  "start_date",
  "salary",
  "currency",
  "reporting_manager",
  "benefits",
  "offer_review_url",
]);

export const SAMPLE: Record<string, string> = {
  candidate_name: "Rafael Almeida",
  job_title: "Pizzaiolo",
  company_name: "Forno Paulista",
  start_date: "18 de agosto de 2026",
  salary: "3.500,00",
  currency: "BRL",
  employment_type: "Tempo integral",
  reporting_manager: "Juliana Ribeiro",
  benefits: "Vale-refeição, vale-transporte, plano de saúde",
  offer_review_url: "https://vagas.grupoforno.com.br/offer/preview-token",
};
