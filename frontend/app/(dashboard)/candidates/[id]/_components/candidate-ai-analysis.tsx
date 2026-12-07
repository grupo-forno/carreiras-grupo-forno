"use client";

import { Spinner } from "@/components/ui/spinner";
import type { CandidateCvAnalysisPayload } from "@/types";

const card =
  "rounded-md border border-slate-300 bg-white dark:border-neutral-700 dark:bg-neutral-900";

function Panel({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className={`${card} px-5 py-4`}>
      <h3 className="text-[15px] font-semibold text-slate-900 dark:text-neutral-100">
        {title}
      </h3>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function SkillGroup({
  title,
  skills,
  chip,
}: {
  title: string;
  skills: string[];
  chip: string;
}) {
  if (skills.length === 0) return null;
  return (
    <div>
      <h4 className="mb-2 text-sm font-medium text-slate-600 dark:text-neutral-400">
        {title} ({skills.length})
      </h4>
      <ul className="flex flex-wrap gap-2">
        {skills.map((skill) => (
          <li
            key={skill}
            className={`rounded-md border px-2.5 py-1 text-sm font-medium ${chip}`}
          >
            {skill}
          </li>
        ))}
      </ul>
    </div>
  );
}

function BulletList({ items }: { items: string[] }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-2.5">
          <span
            aria-hidden
            className="mt-2 size-1.5 shrink-0 rounded-full bg-slate-400 dark:bg-neutral-500"
          />
          <span className="text-[15px] leading-relaxed text-slate-800 dark:text-neutral-200">
            {item}
          </span>
        </li>
      ))}
    </ul>
  );
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-dashed border-slate-300 bg-slate-50/50 px-4 py-8 text-center dark:border-neutral-700 dark:bg-neutral-900/40">
      <p className="mx-auto max-w-md text-[15px] leading-relaxed text-slate-600 dark:text-neutral-400">
        {children}
      </p>
    </div>
  );
}

/** AI notes on the CV. No score on purpose */
export function CandidateAiAnalysis({
  hasResume,
  cv,
}: {
  hasResume: boolean;
  cv: CandidateCvAnalysisPayload | null;
}) {
  if (!hasResume) {
    return <Notice>Não há currículo cadastrado, então a IA não tem o que ler.</Notice>;
  }

  if (!cv) {
    return (
      <Notice>
        Não há análise por IA para este candidato. O currículo é analisado quando o candidato se candidata, ou quando
        o currículo é substituído, enquanto a análise de currículo por IA estiver ativada.
      </Notice>
    );
  }

  if (cv.status === "pending") {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-4 py-16 text-center">
        <Spinner className="size-8" />
        <div>
          <p className="text-[15px] font-semibold text-slate-900 dark:text-neutral-100">
            Lendo o currículo
          </p>
          <p className="mx-auto mt-1 max-w-[300px] text-sm text-slate-500 dark:text-neutral-400">
            Isso costuma levar alguns segundos.
          </p>
        </div>
      </div>
    );
  }

  if (cv.status === "failed") {
    return (
      <div
        role="alert"
        className="rounded-md border border-red-300 bg-red-50 px-4 py-4 dark:border-red-900/50 dark:bg-red-950/25"
      >
        <p className="text-[15px] font-semibold text-red-800 dark:text-red-300">
          Não foi possível analisar este currículo
        </p>
        <p className="mt-1 text-sm leading-relaxed text-red-800 dark:text-red-200/90">
          {cv.errorMessage ?? "Algo deu errado durante a leitura."}
        </p>
      </div>
    );
  }

  const summary = cv.aiSummary;
  const found = cv.matchedSkills ?? [];
  const notFound = cv.missingSkills ?? [];
  const strengths = summary?.strengths ?? [];
  const gaps = summary?.gaps ?? [];
  const hasNotes =
    !!summary?.quickSummary || strengths.length > 0 || gaps.length > 0 || found.length > 0 || notFound.length > 0;

  if (!hasNotes) {
    return <Notice>A IA leu este currículo, mas não tinha nada a anotar.</Notice>;
  }

  return (
    // Container queries for wide and narrow layouts
    <div className="@container space-y-4">
      {summary?.quickSummary && (
        <Panel title="Resumo">
          <p className="text-[15px] leading-relaxed text-slate-800 dark:text-neutral-200">
            {summary.quickSummary}
          </p>
        </Panel>
      )}

      {(strengths.length > 0 || gaps.length > 0) && (
        <div className="grid gap-4 @2xl:grid-cols-2">
          {strengths.length > 0 && (
            <Panel title="Pontos fortes">
              <BulletList items={strengths} />
            </Panel>
          )}
          {gaps.length > 0 && (
            <Panel title="Lacunas e pontos a verificar">
              <BulletList items={gaps} />
            </Panel>
          )}
        </div>
      )}

      {(found.length > 0 || notFound.length > 0) && (
        <Panel title="Habilidades que esta vaga pede">
          <div className="space-y-4">
            <SkillGroup
              title="Encontradas no currículo"
              skills={found}
              chip="border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
            />
            <SkillGroup
              title="Não encontradas no currículo"
              skills={notFound}
              chip="border-slate-300 bg-slate-50 text-slate-700 dark:border-neutral-700 dark:bg-neutral-800 dark:text-neutral-300"
            />
          </div>
        </Panel>
      )}

      <p className="text-sm text-slate-500 dark:text-neutral-400">
        Estas anotações podem estar erradas ou deixar coisas passarem. Leia o currículo você mesmo antes de decidir.
      </p>
    </div>
  );
}
