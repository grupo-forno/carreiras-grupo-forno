"use client";

import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Clock01Icon } from "@hugeicons/core-free-icons";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDeleteDialog } from "@/components/ui/confirm-delete-dialog";
import { LOW_TIME_SECONDS, formatTime } from "../../_lib/assessment-constants";
import type { Answer, AttemptData } from "../../_lib/assessment-types";
import { countAnswered } from "../../_lib/assessment-utils";
import { QuestionCard } from "./question-card";
import { QuestionNavigator } from "./question-navigator";
import { ReviewDialog } from "./review-dialog";

interface QuizScreenProps {
  attempt: AttemptData;
  currentQ: number;
  answers: Record<number, Answer>;
  timeLeft: number;
  submitting: boolean;
  submitError: string | null;
  /** True when the last attempt to save an answer failed. */
  saveFailed: boolean;
  onAnswerChange: (questionId: number, answer: Answer) => void;
  onAnswerCommit: (questionId: number, answer: Answer) => void;
  onNavigate: (direction: "prev" | "next") => void;
  onQuestionClick: (index: number) => void;
  onSubmit: () => void;
}

export function QuizScreen({
  attempt,
  currentQ,
  answers,
  timeLeft,
  submitting,
  submitError,
  saveFailed,
  onAnswerChange,
  onAnswerCommit,
  onNavigate,
  onQuestionClick,
  onSubmit,
}: QuizScreenProps) {
  // Review, then confirm
  const [reviewOpen, setReviewOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const questions = attempt.assessment.questions;
  const total = questions.length;
  const question = questions[currentQ];
  const answered = countAnswered(questions, answers);
  const unanswered = total - answered;
  const lowTime = timeLeft <= LOW_TIME_SECONDS;
  const isLast = currentQ === total - 1;

  if (!question) return null;

  const submitButton = (extra = "") => (
    <Button
      type="button"
      onClick={() => setReviewOpen(true)}
      disabled={submitting}
      className={`h-10 cursor-pointer rounded-md border-none bg-theme px-5 text-sm font-semibold text-white shadow-none hover:bg-theme-hover ${extra}`}
    >
      {submitting ? "Enviando" : "Enviar avaliação"}
    </Button>
  );

  return (
    <div className="flex min-h-dvh flex-col bg-white dark:bg-neutral-950">
      <header className="sticky top-0 z-10 bg-white dark:bg-neutral-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="min-w-0">
            <h1 className="truncate text-lg font-semibold text-slate-900 dark:text-neutral-100">
              {attempt.assessment.title}
            </h1>
            <p className="truncate text-[15px] text-slate-500 dark:text-neutral-400">
              {[
                // e.g. "Software Engineer at Acme"
                [attempt.jobTitle, attempt.company?.name].filter(Boolean).join(" na "),
                `${answered} de ${total} respondidas`,
              ]
                .filter(Boolean)
                .join(" · ")}
            </p>
          </div>
          <div
            role="timer"
            aria-label="Tempo restante"
            className={`flex shrink-0 items-center gap-2.5 rounded-md border px-4 py-2 ${
              lowTime
                ? "border-red-300 bg-red-50 text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400"
                : "border-slate-300 text-slate-900 dark:border-neutral-700 dark:text-neutral-100"
            }`}
          >
            <HugeiconsIcon icon={Clock01Icon} className="size-5" strokeWidth={2} />
            <span className="text-2xl font-semibold tabular-nums leading-none">{formatTime(timeLeft)}</span>
          </div>
        </div>
        {/* Progress bar */}
        <div
          role="progressbar"
          aria-label="Questões respondidas"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={answered}
          className="h-1 bg-slate-200 dark:bg-neutral-800"
        >
          <div
            className="h-full bg-theme transition-[width] duration-300 motion-reduce:transition-none"
            style={{ width: `${total > 0 ? (answered / total) * 100 : 0}%` }}
          />
        </div>
      </header>

      {/* Announce once when time is low */}
      <p aria-live="assertive" className="sr-only">
        {lowTime && timeLeft > 0 ? "Faltam menos de dois minutos." : ""}
      </p>

      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-8 sm:px-6 lg:flex-row lg:gap-12">
        <main className="min-w-0 flex-1">
          <div className="mx-auto max-w-2xl">
            <QuestionCard
              key={question.id}
              question={question}
              number={currentQ + 1}
              total={total}
              answer={answers[question.id]}
              onAnswerChange={(answer) => onAnswerChange(question.id, answer)}
              onCommit={(answer) => onAnswerCommit(question.id, answer)}
            />

            {saveFailed && (
              <p role="alert" className="mt-5 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-300">
                Não conseguimos salvar sua última resposta. Verifique sua conexão. Ela será enviada de novo quando você mudar para
                outra questão ou enviar a avaliação.
              </p>
            )}
            {submitError && (
              <p role="alert" className="mt-5 rounded-md border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-400">
                {submitError}
              </p>
            )}

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-200 pt-5 dark:border-neutral-800">
              <Button
                type="button"
                variant="cancel"
                onClick={() => onNavigate("prev")}
                disabled={currentQ === 0 || submitting}
                className="h-10 cursor-pointer gap-1.5 rounded-md pl-3 pr-4 text-sm"
              >
                <ChevronLeft className="size-4" strokeWidth={2} />
                Anterior
              </Button>
              {isLast ? (
                submitButton()
              ) : (
                <Button
                  type="button"
                  onClick={() => onNavigate("next")}
                  disabled={submitting}
                  className="h-10 cursor-pointer gap-1.5 rounded-md border-none bg-theme pl-5 pr-4 text-sm font-semibold text-white shadow-none hover:bg-theme-hover"
                >
                  Próxima
                  <ChevronRight className="size-4" strokeWidth={2} />
                </Button>
              )}
            </div>
          </div>
        </main>

        <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:w-64 lg:self-start">
          <div className="rounded-lg border border-slate-300 p-4 dark:border-neutral-700">
            <QuestionNavigator
              questions={questions}
              currentQ={currentQ}
              answers={answers}
              onQuestionClick={onQuestionClick}
            />
            {!isLast && <div className="mt-5 border-t border-slate-200 pt-4 dark:border-neutral-800">{submitButton("w-full")}</div>}
          </div>
        </aside>
      </div>

      <ReviewDialog
        open={reviewOpen}
        questions={questions}
        answers={answers}
        onClose={() => setReviewOpen(false)}
        onGoTo={(index) => {
          setReviewOpen(false);
          onQuestionClick(index);
        }}
        onContinue={() => {
          setReviewOpen(false);
          setConfirmOpen(true);
        }}
      />

      <ConfirmDeleteDialog
        open={confirmOpen}
        title="Enviar sua avaliação?"
        description={
          unanswered > 0
            ? `Você não respondeu ${unanswered} de ${total} ${total === 1 ? "questão" : "questões"}. Depois de enviar, não será possível alterar nada.`
            : "Você respondeu todas as questões. Depois de enviar, não será possível alterar nada."
        }
        confirmLabel="Enviar"
        pendingLabel="Enviando"
        confirmClassName="bg-theme hover:bg-theme-hover"
        isPending={submitting}
        onClose={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          onSubmit();
        }}
      />
    </div>
  );
}
