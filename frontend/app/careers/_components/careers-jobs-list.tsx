"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  ArrowRight01Icon,
  ArrowUpRight01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ALL,
  NO_FILTERS,
  departmentNames,
  employmentLabel,
  employmentTypesIn,
  filterJobs,
  groupByDepartment,
  hasActiveFilters,
  locationsIn,
  postedLabel,
  safeWebsite,
  shortDescription,
  type CareerJobRow,
  type JobFilters,
} from "../_lib/careers-utils";

// The search is the main control here, so a little taller than the dashboard filters
const fieldCls =
  "h-12! text-base! border border-slate-300 bg-white text-slate-900 shadow-none placeholder:text-slate-400 focus-visible:border-neutral-900 focus-visible:ring-0 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100 dark:placeholder:text-neutral-500 dark:focus-visible:border-neutral-300";

/** The width everything on the page lines up to */
export const pageWidth = "mx-auto w-full max-w-[1200px] px-6 sm:px-8";

function JobRow({
  job,
  now,
  nested,
}: {
  job: CareerJobRow;
  now: number;
  // Under a department heading, so one level lower
  nested: boolean;
}) {
  const Title = nested ? "h4" : "h3";

  return (
    <li>
      {/* Whole card is the link. Fixed columns, so roles can be compared down the page */}
      <Link
        href={`/careers/${job.id}`}
        className="group grid gap-x-6 rounded-lg border border-slate-200 bg-white px-6 py-5 transition-colors duration-150 hover:border-theme focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-900 motion-reduce:transition-none sm:grid-cols-[minmax(0,1fr)_16rem_8rem_1.25rem] sm:items-center dark:border-neutral-800 dark:bg-neutral-900 dark:hover:border-neutral-500 dark:focus-visible:outline-neutral-100"
      >
        <div className="min-w-0">
          <Title className="text-lg font-semibold leading-snug text-slate-900 transition-colors duration-150 group-hover:text-theme motion-reduce:transition-none dark:text-neutral-100 dark:group-hover:text-neutral-100">
            {job.title}
          </Title>
          <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">
            {postedLabel(job.createdAt, now)}
          </p>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-3 gap-y-0.5 text-base text-slate-700 sm:contents dark:text-neutral-300">
          <span className="min-w-0">{job.location}</span>
          <span>{employmentLabel(job.employmentType)}</span>
        </div>
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          aria-hidden
          className="hidden size-5 text-slate-400 transition-colors duration-150 group-hover:text-theme motion-reduce:transition-none sm:block dark:text-neutral-500 dark:group-hover:text-neutral-200"
          strokeWidth={1.75}
        />
      </Link>
    </li>
  );
}

export type CareersBrand = {
  name: string;
  logoUrl: string | null;
  description: string | null;
  website: string | null;
} | null;

/** Plain text from Settings, any length; keep the line breaks it was written with. */
function CompanyDescription({ text }: { text: string }) {
  const [expanded, setExpanded] = useState(false);
  const short = shortDescription(text);

  return (
    <p className="mt-3 max-w-5xl whitespace-pre-line text-[17px] leading-relaxed text-slate-600 dark:text-neutral-400">
      {expanded || !short ? text : short}
      {short && (
        <>
          {" "}
          <button
            type="button"
            aria-expanded={expanded}
            onClick={() => setExpanded((open) => !open)}
            className="cursor-pointer font-medium text-slate-800 underline underline-offset-4 hover:text-slate-950 dark:text-neutral-200 dark:hover:text-white"
          >
            {expanded ? "Ver menos" : "Ver mais"}
          </button>
        </>
      )}
    </p>
  );
}

/** Brand bar on top of every careers page */
export function CareersNav({ website }: { website?: string | null }) {
  return (
  <nav className="border-b border-slate-200 bg-white">
    <div className={`${pageWidth} flex h-16 items-center justify-between`}>
      <Link href="/careers" aria-label="Início">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/grupo-forno-logo.jpg" alt="Grupo Forno" className="h-10 w-auto" />
      </Link>
      {website && (
        <a
          href={website}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-sm font-medium text-slate-600 hover:text-theme"
        >
          Visitar site
          <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-4" strokeWidth={1.75} />
        </a>
      )}
    </div>
  </nav>
  );
}

/** Who the company is and what the page is, edge to edge */
export function CareersHeader({ brand }: { brand: CareersBrand }) {
  const website = safeWebsite(brand?.website);
  return (
    <>
      <CareersNav website={website} />
      <header className="relative overflow-hidden border-b border-slate-200 bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assets/grupo-forno-icone.jpg"
          alt=""
          aria-hidden
          className="pointer-events-none absolute -right-48 top-6 hidden h-[160%] w-auto opacity-10 mix-blend-multiply [clip-path:inset(0_0_42%_0)] md:block"
        />
        <div className={`${pageWidth} relative py-12 sm:py-16`}>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-theme">Trabalhe conosco</p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold leading-tight tracking-tight text-slate-900 sm:text-5xl">
            Venha fazer parte do <span className="text-theme">{brand?.name ?? "Grupo Forno"}</span>
          </h1>
          {brand?.description ? (
            <CompanyDescription text={brand.description} />
          ) : (
            <p className="mt-4 max-w-2xl text-lg text-slate-600">
              Confira as vagas abertas nas nossas filiais e candidate-se em poucos minutos, direto pelo celular.
            </p>
          )}
          <a
            href="#vagas"
            className="mt-8 inline-flex h-12 items-center rounded-full bg-theme px-7 text-base font-semibold text-white hover:bg-theme-hover"
          >
            Ver vagas abertas
          </a>
        </div>
      </header>
    </>
  );
}

/** Same footer under every careers page */
export function CareersFooter({ brand }: { brand: CareersBrand }) {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className={`${pageWidth} flex flex-wrap items-center justify-between gap-4 py-8 text-sm text-slate-500`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/grupo-forno-logo.jpg" alt="Grupo Forno" className="h-8 w-auto" />
        <p>© {new Date().getFullYear()} {brand?.name ?? "Grupo Forno"}. Todos os direitos reservados.</p>
      </div>
    </footer>
  );
}

function FilterSelect({
  label,
  allLabel,
  options,
  value,
  onChange,
}: {
  label: string;
  allLabel: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  const items = [{ value: ALL, label: allLabel }, ...options];
  return (
    <Select items={items} value={value} onValueChange={(v) => onChange(v ?? ALL)}>
      <SelectTrigger aria-label={label} className={`${fieldCls} w-full px-4 sm:w-52`}>
        <SelectValue placeholder={allLabel} />
      </SelectTrigger>
      <SelectContent>
        {items.map((item) => (
          <SelectItem key={item.value} value={item.value}>
            {item.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function CareersJobsList({
  jobs,
  brand,
}: {
  jobs: CareerJobRow[];
  brand: CareersBrand;
}) {
  const [filters, setFilters] = useState<JobFilters>(NO_FILTERS);
  const [now] = useState(() => Date.now());
  const set = <K extends keyof JobFilters>(key: K, value: JobFilters[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const departments = useMemo(() => departmentNames(jobs), [jobs]);
  const types = useMemo(() => employmentTypesIn(jobs), [jobs]);
  const locations = useMemo(() => locationsIn(jobs), [jobs]);

  const filtered = useMemo(() => filterJobs(jobs, filters), [jobs, filters]);
  const groups = useMemo(() => groupByDepartment(filtered), [filtered]);

  const isFiltered = hasActiveFilters(filters);
  // Only show dropdowns with real choices
  const showDepartment = departments.length > 1;
  const showType = types.length > 1;
  const showLocation = locations.length > 1;
  // Hide the department if there is only one
  const showDepartmentHeadings = departments.length > 1;

  return (
    <div>
      <CareersHeader brand={brand} />

      <main id="vagas" className={`${pageWidth} scroll-mt-4 pb-24 pt-10`}>
        <div className="flex items-baseline gap-2">
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-neutral-100">Vagas abertas</h2>
          <p aria-live="polite" className="text-sm text-slate-500 dark:text-neutral-400">
            {isFiltered ? `${filtered.length} de ${jobs.length}` : jobs.length}
            {isFiltered && (
              <>
                {" · "}
                <button
                  type="button"
                  onClick={() => setFilters(NO_FILTERS)}
                  className="cursor-pointer font-medium text-slate-800 underline underline-offset-4 hover:text-slate-950 dark:text-neutral-200 dark:hover:text-white"
                >
                  Limpar filtros
                </button>
              </>
            )}
          </p>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <div className="relative min-w-60 flex-1">
            <HugeiconsIcon
              icon={Search01Icon}
              className="pointer-events-none absolute left-4 top-1/2 z-10 size-5 -translate-y-1/2 text-slate-400 dark:text-neutral-500"
            />
            <Input
              aria-label="Buscar vagas"
              placeholder="Buscar vagas"
              value={filters.search}
              onChange={(e) => set("search", e.target.value)}
              className={`${fieldCls} pl-11`}
            />
          </div>

          {showDepartment && (
            <FilterSelect
              label="Filial"
              allLabel="Todas as filiais"
              options={departments.map((d) => ({ value: d, label: d }))}
              value={filters.department}
              onChange={(v) => set("department", v)}
            />
          )}
          {showType && (
            <FilterSelect
              label="Tipo de contrato"
              allLabel="Todos os tipos"
              options={types.map((t) => ({ value: t, label: employmentLabel(t) }))}
              value={filters.employmentType}
              onChange={(v) => set("employmentType", v)}
            />
          )}
          {showLocation && (
            <FilterSelect
              label="Localização"
              allLabel="Todas as localizações"
              options={locations.map((l) => ({ value: l, label: l }))}
              value={filters.location}
              onChange={(v) => set("location", v)}
            />
          )}
        </div>

        {filtered.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center text-[15px] text-slate-500 dark:border-neutral-700 dark:text-neutral-400">
            Nenhuma vaga encontrada para sua busca.
          </p>
        ) : (
          <div className="mt-5 space-y-10">
            {groups.map(({ department: name, jobs: deptJobs }) => (
              <section key={name} aria-label={showDepartmentHeadings ? name : "Vagas abertas"}>
                {showDepartmentHeadings && (
                  <h3 className="mb-3 flex items-baseline gap-2 text-base font-semibold text-slate-900 dark:text-neutral-100">
                    {name}
                    <span className="font-normal text-slate-500 dark:text-neutral-400">
                      {deptJobs.length}
                    </span>
                  </h3>
                )}
                <ul className="space-y-2">
                  {deptJobs.map((job) => (
                    <JobRow key={job.id} job={job} now={now} nested={showDepartmentHeadings} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>
      <CareersFooter brand={brand} />
    </div>
  );
}
