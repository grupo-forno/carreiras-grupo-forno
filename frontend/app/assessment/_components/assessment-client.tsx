"use client";

import { useState, useEffect, useCallback } from "react";
import { Alert02Icon, CheckmarkCircle02Icon, HourglassIcon } from "@hugeicons/core-free-icons";
import { Spinner } from "@/components/ui/spinner";
import {
  fetchAttempt,
  startAttempt,
  saveAnswer,
  completeAttempt,
} from "./assessment-api";
import { remainingSeconds, useAssessmentTimer } from "../_hooks/use-assessment-timer";
import { buildAnswerPayload, countAnswered, restoreAnswers } from "../_lib/assessment-utils";
import type { Screen, AttemptData, Answer } from "../_lib/assessment-types";
import { IntroScreen } from "./screens/intro-screen";
import { MessageScreen } from "./screens/message-screen";
import { SubmittedScreen } from "./screens/submitted-screen";
import { QuizScreen } from "./quiz/quiz-screen";

interface AssessmentClientProps {
  token: string;
}

export function AssessmentClient({ token }: AssessmentClientProps) {
  const [screen, setScreen] = useState<Screen>("loading");
  const [errorMsg, setErrorMsg] = useState("");
  const [attempt, setAttempt] = useState<AttemptData | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<number, Answer>>({});
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);

  useEffect(() => {
    if (!token) return;
    fetchAttempt(token)
      .then(({ data }) => {
        setAttempt(data);
        // Continue from saved answers
        setAnswers(restoreAnswers(data.assessment.questions, data.savedAnswers));
        if (data.status === "completed") {
          setScreen("already_completed");
        } else if (data.status === "started") {
          setScreen("quiz");
        } else {
          setScreen("intro");
        }
      })
      .catch((e: Error) => {
        if (e.message.toLowerCase().includes("expired")) {
          setScreen("expired");
        } else {
          setErrorMsg(e.message);
          setScreen("error");
        }
      });
  }, [token]);

  const handleStart = async () => {
    setStarting(true);
    try {
      const started = await startAttempt(token);
      // Start the clock from the server start time
      const startedAt = started.data?.startedAt ?? new Date().toISOString();
      setAttempt((prev) => (prev ? { ...prev, status: "started", startedAt } : prev));
      setScreen("quiz");
    } catch (e: unknown) {
      setErrorMsg(e instanceof Error ? e.message : "Não foi possível iniciar a avaliação");
      setScreen("error");
    } finally {
      setStarting(false);
    }
  };

  /** Save one answer. Returns true if it worked */
  const saveCurrentAnswer = useCallback(
    async (qId: number, answer: Answer) => {
      try {
        await saveAnswer(token, buildAnswerPayload(qId, answer));
        setSaveFailed(false);
        return true;
      } catch {
        setSaveFailed(true);
        return false;
      }
    },
    [token],
  );

  const handleComplete = useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const qs = attempt?.assessment.questions ?? [];
      const saved = await Promise.all(
        qs.filter((q) => answers[q.id]).map((q) => saveCurrentAnswer(q.id, answers[q.id])),
      );
      // Stop if answers failed to save, unless time is up
      const timeIsUp = attempt ? remainingSeconds(attempt) <= 0 : false;
      if (saved.includes(false) && !timeIsUp) {
        throw new Error("Algumas das suas respostas não foram salvas. Verifique sua conexão e tente enviar de novo.");
      }
      await completeAttempt(token);
      setScreen("submitted");
    } catch (e: unknown) {
      setSubmitError(
        e instanceof Error ? e.message : "Não foi possível enviar a avaliação. Tente novamente.",
      );
    } finally {
      setSubmitting(false);
    }
  }, [submitting, attempt, answers, saveCurrentAnswer, token]);

  // Must come after handleComplete
  const { timeLeft } = useAssessmentTimer(screen, attempt, () => {
    void handleComplete();
  });

  const saveShownQuestion = useCallback(async () => {
    const q = attempt?.assessment.questions[currentQ];
    if (q && answers[q.id]) await saveCurrentAnswer(q.id, answers[q.id]);
  }, [attempt, currentQ, answers, saveCurrentAnswer]);

  const handleNavigate = useCallback(
    async (direction: "prev" | "next") => {
      if (!attempt) return;
      await saveShownQuestion();
      const last = attempt.assessment.questions.length - 1;
      setCurrentQ((i) => (direction === "next" ? Math.min(last, i + 1) : Math.max(0, i - 1)));
    },
    [attempt, saveShownQuestion],
  );

  const handleAnswerChange = useCallback(
    (questionId: number, answer: Answer) => {
      setAnswers((prev) => ({ ...prev, [questionId]: answer }));
    },
    [],
  );

  const handleQuestionClick = useCallback(
    async (index: number) => {
      await saveShownQuestion();
      setCurrentQ(index);
    },
    [saveShownQuestion],
  );

  switch (screen) {
    case "loading":
      return (
        <main className="flex min-h-dvh items-center justify-center bg-white dark:bg-neutral-950">
          <div className="flex items-center gap-3 text-[15px] text-slate-600 dark:text-neutral-400">
            <Spinner className="size-5 text-theme" />
            Carregando sua avaliação
          </div>
        </main>
      );
    case "error":
      return (
        <MessageScreen icon={Alert02Icon} tone="error" title="Não foi possível abrir esta avaliação">
          <p>{errorMsg || "Algo deu errado."}</p>
          <p>Confira se você usou o link completo que recebeu por e-mail. Se continuar sem funcionar, fale com a equipe de contratação.</p>
        </MessageScreen>
      );
    case "expired":
      return (
        <MessageScreen icon={HourglassIcon} tone="warning" title="Este link expirou">
          <p>O prazo para fazer esta avaliação terminou.</p>
          <p>Se ainda quiser fazê-la, fale com a equipe de contratação e peça um novo link.</p>
        </MessageScreen>
      );
    case "already_completed":
      return (
        <MessageScreen icon={CheckmarkCircle02Icon} tone="success" title="Você já enviou esta avaliação">
          <p>Recebemos suas respostas, e a avaliação só pode ser feita uma vez.</p>
          <p>A equipe de contratação entrará em contato sobre os próximos passos.</p>
        </MessageScreen>
      );
    case "intro":
      return attempt ? (
        <IntroScreen attempt={attempt} starting={starting} onStart={handleStart} />
      ) : null;
    case "submitted":
      return (
        <SubmittedScreen
          attempt={attempt}
          total={attempt?.assessment.questions.length ?? 0}
          answered={attempt ? countAnswered(attempt.assessment.questions, answers) : 0}
        />
      );
    case "quiz":
      return attempt ? (
        <QuizScreen
          attempt={attempt}
          currentQ={currentQ}
          answers={answers}
          timeLeft={timeLeft}
          submitting={submitting}
          submitError={submitError}
          saveFailed={saveFailed}
          onAnswerChange={handleAnswerChange}
          onAnswerCommit={(questionId, answer) => void saveCurrentAnswer(questionId, answer)}
          onNavigate={handleNavigate}
          onQuestionClick={handleQuestionClick}
          onSubmit={handleComplete}
        />
      ) : null;
    default:
      return null;
  }
}
