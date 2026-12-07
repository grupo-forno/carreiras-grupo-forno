import { CopyButton } from "./copy-button";

interface WebsiteIntegrationCardProps {
  embedSnippet: string;
  jobsApiUrl: string;
  jobApiUrl: string;
}

function Block({ children }: { children: React.ReactNode }) {
  return (
    <pre className="overflow-x-auto rounded-md border border-slate-300 bg-slate-100 px-4 py-3 font-mono text-[13px] leading-relaxed text-slate-900 dark:border-neutral-600 dark:bg-neutral-800 dark:text-neutral-100">
      {children}
    </pre>
  );
}

function ApiRow({ label, url, note }: { label: string; url: string; note: string }) {
  return (
    <div>
      <p className="text-sm font-medium text-slate-800 dark:text-neutral-200">{label}</p>
      <div className="mt-1.5 flex items-center gap-2">
        <div className="flex h-9 min-w-0 flex-1 items-center gap-2.5 rounded-md border border-slate-300 bg-gray-100 px-3 dark:border-neutral-600 dark:bg-neutral-800">
          <span className="shrink-0 rounded border border-emerald-300 bg-emerald-50 px-1.5 py-px font-mono text-[11px] font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-300">
            GET
          </span>
          <code className="truncate font-mono text-sm text-slate-900 dark:text-neutral-100">{url}</code>
        </div>
        <CopyButton text={url} label={`endereço da API (${label.toLowerCase()})`} />
      </div>
      <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">{note}</p>
    </div>
  );
}

/** Embed snippet or API */
export function WebsiteIntegrationCard({ embedSnippet, jobsApiUrl, jobApiUrl }: WebsiteIntegrationCardProps) {
  return (
    <section className="rounded-lg border border-slate-300 bg-white p-5 sm:p-6 dark:border-neutral-700 dark:bg-neutral-900">
      <h2 className="text-base font-semibold text-slate-900 dark:text-neutral-100">
        Exiba as vagas no seu próprio site
      </h2>
      <p className="mt-1 text-sm text-slate-600 dark:text-neutral-400">
        Cole isto onde a lista de vagas deve aparecer. O site precisa estar na lista de sites permitidos.
      </p>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 className="text-sm font-medium text-slate-800 dark:text-neutral-200">Código de incorporação</h3>
          <CopyButton text={embedSnippet} label="código de incorporação" withText />
        </div>
        <Block>{embedSnippet}</Block>
      </div>

      <details className="group mt-5 border-t border-slate-300 pt-4 dark:border-neutral-700">
        <summary className="cursor-pointer text-sm font-medium text-slate-800 select-none marker:text-slate-500 dark:text-neutral-200">
          Vai criar o seu próprio design? Use a API
        </summary>
        <div className="mt-4 space-y-4">
          <p className="text-sm text-slate-600 dark:text-neutral-400">
            Não é preciso entrar na conta. Toda resposta tem o formato{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs dark:bg-neutral-800">
              {'{ "data": … }'}
            </code>
            .
          </p>
          <ApiRow label="Todas as vagas publicadas" url={jobsApiUrl} note="Retorna todas as vagas publicadas." />
          <ApiRow label="Uma vaga" url={jobApiUrl} note="Troque 42 pelo ID de uma vaga publicada." />
        </div>
      </details>
    </section>
  );
}
