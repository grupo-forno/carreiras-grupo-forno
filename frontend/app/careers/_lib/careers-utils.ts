import type { Job } from "@/types";

export type CareerJobRow = {
  id: number;
  slug: string;
  title: string;
  employmentType: Job["employmentType"];
  location: string | null;
  departmentName: string;
  /** The hiring company, when the job has one recorded. Never guessed from title or city. */
  company?: string | null;
  createdAt: string;
};

/** The companies people can be hired by, in the order the filter lists them */
export const COMPANIES = ["Grupo Forno", "Forno Paulista", "Forno Trattoria"] as const;

export const EMPLOYMENT_LABELS: Record<Job["employmentType"], string> = {
  full_time: "Tempo integral",
  part_time: "Meio período",
  contract: "Contrato",
  internship: "Estágio",
  freelance: "Freelancer",
};

export function employmentLabel(type: Job["employmentType"]) {
  return EMPLOYMENT_LABELS[type] ?? type;
}

const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** e.g. "Posted 3 days ago" */
export function postedLabel(createdAt: string, now: number): string | null {
  const created = new Date(createdAt).getTime();
  if (Number.isNaN(created)) return null;

  const days = Math.round((startOfDay(now) - startOfDay(created)) / 86_400_000);
  if (days <= 0) return "Publicada hoje";
  if (days === 1) return "Publicada ontem";
  if (days < 7) return `Publicada há ${days} dias`;
  if (days < 30) {
    const weeks = Math.floor(days / 7);
    return `Publicada há ${weeks} ${weeks === 1 ? "semana" : "semanas"}`;
  }
  return `Publicada em ${new Date(created).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  })}`;
}

export const ALL = "all";

export interface JobFilters {
  search: string;
  company: string;
}

export const NO_FILTERS: JobFilters = { search: "", company: ALL };

export function hasActiveFilters(filters: JobFilters) {
  return filters.search.trim() !== "" || filters.company !== ALL;
}

export function filterJobs(jobs: CareerJobRow[], filters: JobFilters) {
  const q = filters.search.trim().toLowerCase();
  return jobs.filter((job) => {
    const matchesSearch =
      !q ||
      job.title.toLowerCase().includes(q) ||
      (job.location ?? "").toLowerCase().includes(q) ||
      (job.company ?? "").toLowerCase().includes(q) ||
      employmentLabel(job.employmentType).toLowerCase().includes(q);
    return matchesSearch && (filters.company === ALL || job.company === filters.company);
  });
}

/** Newest role first */
export function newestFirst(jobs: CareerJobRow[]) {
  return [...jobs].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id,
  );
}

export interface DepartmentGroup {
  department: string;
  jobs: CareerJobRow[];
}

/** Departments A to Z; inside each, the newest role first. */
export function groupByDepartment(jobs: CareerJobRow[]): DepartmentGroup[] {
  const groups = new Map<string, CareerJobRow[]>();
  for (const job of jobs) {
    const list = groups.get(job.departmentName) ?? [];
    list.push(job);
    groups.set(job.departmentName, list);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([department, list]) => ({
      department,
      jobs: [...list].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime() || b.id - a.id,
      ),
    }));
}

export function departmentNames(jobs: CareerJobRow[]) {
  return [...new Set(jobs.map((j) => j.departmentName))].sort((a, b) => a.localeCompare(b));
}

/** Job types in a fixed order */
export function employmentTypesIn(jobs: CareerJobRow[]): Job["employmentType"][] {
  const order = Object.keys(EMPLOYMENT_LABELS) as Job["employmentType"][];
  const present = new Set(jobs.map((j) => j.employmentType));
  return order.filter((type) => present.has(type));
}

export function locationsIn(jobs: CareerJobRow[]) {
  return [...new Set(jobs.map((j) => j.location).filter((l): l is string => Boolean(l)))].sort(
    (a, b) => a.localeCompare(b),
  );
}

/** The company website as a link, only when it is http(s); anything else is not shown */
export function safeWebsite(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const { protocol } = new URL(url);
    return protocol === "http:" || protocol === "https:" ? url : null;
  } catch {
    return null;
  }
}

const DESCRIPTION_CHARS = 360;
const DESCRIPTION_LINES = 3;

/** The start of a long description, cut at a word; null when the whole of it fits */
export function shortDescription(text: string): string | null {
  const whole = text.trim();
  let cut = whole.split("\n").slice(0, DESCRIPTION_LINES).join("\n");
  if (cut.length > DESCRIPTION_CHARS) {
    cut = cut.slice(0, DESCRIPTION_CHARS);
    const lastSpace = cut.lastIndexOf(" ");
    if (lastSpace > 0) cut = cut.slice(0, lastSpace);
  }
  return cut.length === whole.length ? null : `${cut.trimEnd()}…`;
}
