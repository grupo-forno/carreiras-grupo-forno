"use client";

import { CheckmarkCircle02Icon } from "@hugeicons/core-free-icons";
import type { AttemptData } from "../../_lib/assessment-types";
import { MessageScreen } from "./message-screen";

interface SubmittedScreenProps {
  attempt: AttemptData | null;
  total: number;
  answered: number;
}

export function SubmittedScreen({ attempt, total, answered }: SubmittedScreenProps) {
  return (
    <MessageScreen icon={CheckmarkCircle02Icon} tone="success" title="Avaliação enviada">
      <p>
        Obrigado(a){attempt ? `, ${attempt.candidate.firstName}` : ""}. Suas respostas
        {attempt ? ` de ${attempt.assessment.title}` : ""} foram recebidas.
      </p>
      <p className="rounded-md border border-slate-300 px-4 py-3 text-slate-900 dark:border-neutral-700 dark:text-neutral-100">
        Você respondeu <span className="font-semibold">{answered}</span> de{" "}
        <span className="font-semibold">{total}</span> {total === 1 ? "questão" : "questões"}.
      </p>
      <p>
        A equipe de contratação vai analisar seu resultado e entrar em contato sobre os próximos passos.
        {attempt && <> Enviamos uma confirmação para {attempt.candidate.email}.</>}
      </p>
      <p className="text-sm">Você já pode fechar esta página.</p>
    </MessageScreen>
  );
}
