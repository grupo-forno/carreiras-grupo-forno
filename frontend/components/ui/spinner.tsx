import { cn } from "@/lib/utils"

function Spinner({ className }: { className?: string }) {
  return (
    <div
      role="status"
      aria-label="Carregando"
      className={cn("size-4 animate-spin rounded-full border-2 border-current border-t-transparent", className)}
    />
  )
}

export { Spinner }
