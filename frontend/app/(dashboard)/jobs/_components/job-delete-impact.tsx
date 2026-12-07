"use client";

import { useJobDeleteSummary } from "@/hooks/queries/use-jobs";

const plural = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`;

/** Says what else goes with the jobs: deleting one deletes its candidates and offers */
export function JobDeleteImpact({ ids, enabled }: { ids: number[]; enabled: boolean }) {
  const { data, isPending, isError } = useJobDeleteSummary(ids, enabled);

  let text = "Todos os candidatos, currículos e propostas dela também serão excluídos.";
  if (!isError && isPending) text = "Contando o que será excluído junto com ela…";
  if (data) {
    const { candidates, offers } = data.data;
    text =
      candidates === 0 && offers === 0
        ? "Nenhum candidato ou proposta será excluído junto com ela."
        : `Isso também exclui ${plural(candidates, "candidato", "candidatos")}, com currículos e histórico, e ${plural(offers, "proposta", "propostas")}.`;
  }

  return (
    <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
      {text}
    </p>
  );
}
