"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function CareersError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-white px-6 dark:bg-neutral-950">
      <div className="max-w-md text-center">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-neutral-100">
          Não foi possível carregar esta página
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-500 dark:text-neutral-400">
          O problema é do nosso lado, não da vaga. Tente novamente em instantes.
        </p>
        <Button className="mt-6" onClick={reset}>
          Tentar novamente
        </Button>
      </div>
    </div>
  );
}
