"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowUpRight01Icon, Search01Icon } from "@hugeicons/core-free-icons";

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
  COMPANIES,
  NO_FILTERS,
  employmentLabel,
  filterJobs,
  hasActiveFilters,
  newestFirst,
  postedLabel,
  safeWebsite,
  type CareerJobRow,
  type JobFilters,
} from "../_lib/careers-utils";

// The search is the main control here, so a little taller than the dashboard filters
const fieldCls =
  "h-12! text-base! border border-slate-300 bg-white text-slate-900 shadow-none placeholder:text-slate-400 focus-visible:border-neutral-900 focus-visible:ring-0";

/** The width everything on the page lines up to */
export const pageWidth = "mx-auto w-full max-w-[1200px] px-5 sm:px-8";

function JobRow({ job, now }: { job: CareerJobRow; now: number }) {
  // One link per card. On phones the grid is one column and `order` sets the reading order
  // (title, company, place and type, date, "Ver vaga"); from sm up the left block holds
  // title, company and date, then place, type and "Ver vaga" in their own columns.
  return (
    <li>
      <Link
        href={`/careers/${job.id}`}
        className="group grid grid-cols-1 gap-y-1 rounded-lg border border-slate-200 bg-white px-5 py-5 transition-colors duration-150 hover:border-theme focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme motion-reduce:transition-none sm:grid-cols-[minmax(0,1fr)_12rem_8.5rem_auto] sm:items-center sm:gap-x-6 sm:px-6"
      >
        <div className="contents sm:block sm:min-w-0">
          <h3 className="order-1 text-lg font-semibold leading-snug text-slate-900 group-hover:text-theme">
            {job.title}
          </h3>
          {job.company && (
            <p className="order-2 text-[15px] font-medium text-slate-700 sm:mt-0.5">{job.company}</p>
          )}
          <p className="order-4 text-sm text-slate-500 sm:mt-1">{postedLabel(job.createdAt, now)}</p>
        </div>
        <div className="order-3 mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-[15px] text-slate-700 sm:contents">
          <span className="min-w-0">{job.location}</span>
          <span>{employmentLabel(job.employmentType)}</span>
        </div>
        <span className="order-5 mt-2 text-[15px] font-semibold text-theme sm:mt-0 sm:whitespace-nowrap">
          Ver vaga <span aria-hidden>→</span>
        </span>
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

/** Brand bar on top of every careers page */
export function CareersNav({ website }: { website?: string | null }) {
  return (
    <nav className="border-b border-slate-200 bg-white">
      <div className={`${pageWidth} flex h-16 items-center justify-between gap-3`}>
        <Link href="/careers" aria-label="Início" className="shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/email/grupo-forno.png" alt="Grupo Forno" className="h-auto w-[150px] sm:h-8 sm:w-auto" />
        </Link>
        {website && (
          <a
            href={website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 whitespace-nowrap text-[13px] font-medium text-slate-600 hover:text-theme sm:text-sm"
          >
            Site do Grupo Forno
            <HugeiconsIcon icon={ArrowUpRight01Icon} className="size-3.5 sm:size-4" strokeWidth={1.75} />
          </a>
        )}
      </div>
    </nav>
  );
}

/** Nav and the photo opening */
export function CareersHeader({ brand }: { brand: CareersBrand }) {
  return (
    <>
      <CareersNav website={safeWebsite(brand?.website)} />
      <header className="relative isolate overflow-hidden bg-[#120606]">
        {/* Phones: the photo as its own band, zoomed onto the faces so less ceiling shows */}
        <div className="relative h-56 overflow-hidden min-[380px]:h-64 md:hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/careers/equipe.webp"
            alt="Equipe do Grupo Forno"
            className="size-full origin-[60%_60%] scale-[1.3] object-cover object-[60%_50%]"
          />
          <div className="absolute inset-x-0 bottom-0 h-14 bg-linear-to-t from-[#120606] to-transparent" />
        </div>
        {/* Wide screens: the photo fills the right part, darkened only where it meets the text */}
        <div className="absolute inset-y-0 right-0 -z-10 hidden w-[66%] md:block lg:w-[62%]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/careers/equipe.webp"
            alt="Equipe do Grupo Forno"
            className="size-full object-cover object-[60%_35%]"
          />
          <div className="absolute inset-y-0 left-0 w-2/5 bg-linear-to-r from-[#120606] to-transparent" />
        </div>
        <div className={`${pageWidth} pb-8 pt-1 md:flex md:min-h-[500px] md:flex-col md:justify-center md:py-20`}>
          <h1 className="max-w-md text-[34px] font-bold leading-tight tracking-tight text-white md:text-[44px] lg:text-[52px]">
            Trabalhe no Grupo Forno
          </h1>
          <p className="mt-3 max-w-sm text-base leading-relaxed text-white/85 md:mt-5 md:text-lg lg:max-w-md">
            Confira as vagas do Grupo Forno, da Forno Paulista e da Forno Trattoria e candidate-se pelo celular.
          </p>
          <div className="mt-6 flex items-center gap-6 md:mt-8">
            <a
              href="#vagas"
              className="inline-flex h-12 w-full items-center justify-center rounded-full bg-theme px-7 text-base font-semibold text-white hover:bg-theme-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:w-auto"
            >
              Ver vagas abertas
            </a>
            <a
              href="#empresas"
              className="hidden text-base font-semibold text-white underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:inline"
            >
              Conheça o grupo
            </a>
          </div>
        </div>
      </header>
    </>
  );
}

const SITE = "https://www.grupofornopaulista.com";
const GROUP: { name: string; note?: string; src: string; href: string }[] = [
  { name: "Grupo Forno", note: "Holding", src: "/icon.png", href: `${SITE}/` },
  { name: "Forno Paulista", src: "/assets/careers/forno-paulista.png", href: `${SITE}/fornopaulista` },
  { name: "Forno Trattoria", src: "/assets/careers/forno-trattoria.png", href: `${SITE}/fornotrattoria` },
];

/** Where people can work: the holding and its two brands */
export function CareersCompanies() {
  return (
    <section id="empresas" className="relative scroll-mt-4 overflow-hidden border-t border-slate-200 bg-[#faf7f3]">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/icon.png"
        alt=""
        aria-hidden
        className="pointer-events-none absolute -bottom-10 -right-24 hidden h-[110%] w-auto opacity-[0.12] mix-blend-multiply md:block"
      />
      <div className={`${pageWidth} relative py-12 md:py-20`}>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 md:text-3xl">Onde você pode trabalhar</h2>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-600 md:text-[17px]">
          O Grupo Forno reúne a holding, a Forno Paulista e a Forno Trattoria. A empresa contratante é indicada em
          cada vaga.
        </p>
        <ul className="mt-6 grid gap-3 md:mt-8 md:grid-cols-3 md:gap-5">
          {GROUP.map((c) => (
            <li key={c.name}>
              <a
                href={c.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${c.name}: site oficial (abre em nova aba)`}
                className="group flex h-full items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 transition-colors hover:border-theme focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-theme md:flex-col md:justify-center md:gap-5 md:px-6 md:py-8"
              >
              <div className="flex h-12 w-20 shrink-0 items-center justify-center md:h-24 md:w-40">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={c.src} alt="" aria-hidden className="max-h-full max-w-full object-contain" />
              </div>
              <div className="md:text-center">
                <p className="text-base font-semibold text-slate-900 group-hover:text-theme">{c.name}</p>
                {c.note && <p className="text-sm text-slate-500">{c.note}</p>}
              </div>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Same footer under every careers page */
export function CareersFooter() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className={`${pageWidth} flex flex-col items-center gap-4 py-8 text-sm text-slate-500 sm:flex-row sm:justify-between`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/email/grupo-forno.png" alt="Grupo Forno" className="h-7 w-auto" />
        <p>© {new Date().getFullYear()} Grupo Forno. Todos os direitos reservados.</p>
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
      <SelectTrigger aria-label={label} className={`${fieldCls} w-full px-4 sm:w-60`}>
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

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

export function CareersJobsList({ jobs, brand }: { jobs: CareerJobRow[]; brand: CareersBrand }) {
  const [filters, setFilters] = useState<JobFilters>(NO_FILTERS);
  const [now] = useState(() => Date.now());
  const set = <K extends keyof JobFilters>(key: K, value: JobFilters[K]) =>
    setFilters((prev) => ({ ...prev, [key]: value }));

  const filtered = useMemo(() => newestFirst(filterJobs(jobs, filters)), [jobs, filters]);
  const isFiltered = hasActiveFilters(filters);

  return (
    <div>
      <CareersHeader brand={brand} />

      <main className={`${pageWidth} pb-16 pt-8 md:pb-24 md:pt-12`}>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h2 id="vagas" className="scroll-mt-4 text-2xl font-semibold text-slate-900">
            Vagas abertas
          </h2>
          <p aria-live="polite" className="text-[15px] text-slate-500">
            {isFiltered
              ? plural(filtered.length, "resultado", "resultados")
              : plural(jobs.length, "vaga aberta", "vagas abertas")}
            {isFiltered && (
              <>
                {" · "}
                <button
                  type="button"
                  onClick={() => setFilters(NO_FILTERS)}
                  className="cursor-pointer font-medium text-slate-800 underline underline-offset-4 hover:text-slate-950"
                >
                  Limpar filtros
                </button>
              </>
            )}
          </p>
        </div>

        {jobs.length > 1 && (
          <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:flex-1">
              <HugeiconsIcon
                icon={Search01Icon}
                className="pointer-events-none absolute left-4 top-1/2 z-10 size-5 -translate-y-1/2 text-slate-400"
              />
              <Input
                aria-label="Buscar vagas"
                placeholder="Buscar vagas"
                value={filters.search}
                onChange={(e) => set("search", e.target.value)}
                className={`${fieldCls} pl-11`}
              />
            </div>
            <FilterSelect
              label="Empresa"
              allLabel="Todas as empresas"
              options={COMPANIES.map((c) => ({ value: c, label: c }))}
              value={filters.company}
              onChange={(v) => set("company", v)}
            />
          </div>
        )}

        {filtered.length === 0 ? (
          <p className="mt-6 rounded-xl border border-dashed border-slate-300 px-6 py-12 text-center text-[15px] text-slate-500">
            Nenhuma vaga encontrada
          </p>
        ) : (
          <ul className="mt-5 space-y-3">
            {filtered.map((job) => (
              <JobRow key={job.id} job={job} now={now} />
            ))}
          </ul>
        )}
      </main>
      <CareersCompanies />
      <CareersFooter />
    </div>
  );
}
