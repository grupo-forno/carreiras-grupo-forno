export function ChartSkeleton() {
  return (
    <div
      role="status"
      aria-label="Carregando gráfico"
      className="h-56 w-full animate-pulse rounded-md bg-slate-100 dark:bg-neutral-800"
    />
  );
}
