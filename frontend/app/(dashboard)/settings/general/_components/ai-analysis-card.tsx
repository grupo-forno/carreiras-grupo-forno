"use client";

import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { useAiSettings, useUpdateAiSettings } from "@/hooks/queries/use-settings";
import { useRole } from "@/hooks/use-role";
import { SettingsSection } from "./settings-section";

/** AI CV analysis switch. Off by default since CVs go to a third party */
export function AiAnalysisCard() {
  const { isSuperAdmin } = useRole();
  const { data, isPending, isError } = useAiSettings();
  const update = useUpdateAiSettings();

  const settings = data?.data;
  const configured = settings?.geminiConfigured ?? false;
  // On only when enabled and the server has a key
  const on = settings?.active ?? false;

  const handleChange = (next: boolean) =>
    update.mutate(next, {
      onSuccess: () => toast.success(next ? "Análise de currículo por IA ativada" : "Análise de currículo por IA desativada"),
      onError: (error) => toast.error(error.message || "Não foi possível alterar a configuração"),
    });

  return (
    <SettingsSection
      title="Análise de currículo por IA"
      description={
        <span id="ai-cv-analysis-note">
          Envia os currículos dos candidatos ao Google Gemini, que escreve um resumo curto com pontos fortes e
          lacunas de cada um.
        </span>
      }
    >
      <div className="flex items-start justify-between gap-6">
        <div className="min-w-0">
          <p className="text-sm leading-relaxed text-slate-800 dark:text-neutral-200">
            {isPending ? (
              "Verificando…"
            ) : isError ? (
              <span className="text-red-700 dark:text-red-400">Não foi possível carregar esta configuração. Tente atualizar a página.</span>
            ) : !configured ? (
              <span className="font-medium text-amber-800 dark:text-amber-300">
                Adicione uma chave de API do Gemini para usar este recurso.{" "}
                <span className="font-normal text-slate-600 dark:text-neutral-400">
                  Defina <code className="rounded bg-slate-100 px-1 py-0.5 text-[13px] dark:bg-neutral-800">GEMINI_API_KEY</code>{" "}
                  no backend e reinicie-o.
                </span>
              </span>
            ) : on ? (
              "Ativada. O currículo é analisado quando o candidato se candidata ou quando o currículo é substituído. As observações não fazem parte da pontuação do candidato."
            ) : (
              "Desativada. Nenhum currículo é enviado a lugar nenhum. As análises feitas antes são mantidas, mas ficam ocultas."
            )}
          </p>

          {!isSuperAdmin && !isPending && !isError && configured && (
            <p className="mt-2 text-xs text-slate-500 dark:text-neutral-400">
              Somente um administrador pode alterar isto.
            </p>
          )}
        </div>
        <Switch
          aria-label="Análise de currículo por IA"
          aria-describedby="ai-cv-analysis-note"
          checked={on}
          disabled={isPending || isError || !configured || !isSuperAdmin || update.isPending}
          onCheckedChange={handleChange}
          className="mt-0.5 shrink-0 data-checked:bg-theme"
        />
      </div>
    </SettingsSection>
  );
}
