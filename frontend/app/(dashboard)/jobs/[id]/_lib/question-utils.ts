import type { CustomQuestion } from "@/types";

export type QuestionType = CustomQuestion["questionType"];

export const QUESTION_TYPES: { value: QuestionType; label: string; hint: string }[] = [
  { value: "short_answer", label: "Resposta curta", hint: "Uma linha de texto" },
  { value: "long_answer", label: "Resposta longa", hint: "Um parágrafo de texto" },
  { value: "url", label: "Link (URL)", hint: "Um endereço da web, como um portfólio ou perfil em rede social" },
  { value: "radio", label: "Escolha única (ex.: Sim / Não)", hint: "Escolher uma opção. Já vem com Sim / Não, com \"Não\" eliminatório; edite à vontade." },
  { value: "checkbox", label: "Múltipla escolha", hint: "Escolher quantas opções quiser" },
];

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = Object.fromEntries(
  QUESTION_TYPES.map((t) => [t.value, t.label]),
) as Record<QuestionType, string>;

/** Types that need options */
export function isChoiceType(type: QuestionType) {
  return type === "radio" || type === "checkbox";
}

export const TITLE_MAX = 500;
export const OPTION_MAX = 500;
export const MIN_OPTIONS = 2;

export const POINTS_MAX = 100;

/** Option while editing */
export interface OptionDraft {
  /** Set for saved options so picks are kept */
  id?: number;
  label: string;
  points: number;
  /** Picking this flags the candidate */
  isKnockout: boolean;
}

export const emptyOption = (): OptionDraft => ({ label: "", points: 0, isKnockout: false });

/** Does any option have points */
export function isScored(options: Pick<OptionDraft, "points" | "isKnockout">[]) {
  return options.some((o) => o.points !== 0 || o.isKnockout);
}

export interface QuestionDraft {
  title: string;
  type: QuestionType;
  /** The labels typed so far, blanks included. */
  options: string[];
}

export interface QuestionErrors {
  title?: string;
  options?: string;
  /** Problems with one specific option, keyed by its index. */
  optionErrors: Record<number, string>;
}

export function validateQuestion({ title, type, options }: QuestionDraft): QuestionErrors {
  const errors: QuestionErrors = { optionErrors: {} };

  if (!title.trim()) errors.title = "Escreva a pergunta.";
  else if (title.trim().length > TITLE_MAX) {
    errors.title = `Use uma pergunta com no máximo ${TITLE_MAX} caracteres.`;
  }

  if (isChoiceType(type)) {
    const seen = new Set<string>();
    let usable = 0;
    options.forEach((label, i) => {
      const value = label.trim();
      if (!value) return;
      if (value.length > OPTION_MAX) {
        errors.optionErrors[i] = `Use no máximo ${OPTION_MAX} caracteres.`;
      } else if (seen.has(value.toLowerCase())) {
        errors.optionErrors[i] = "Esta opção está repetida.";
      } else {
        seen.add(value.toLowerCase());
        usable += 1;
      }
    });
    if (usable < MIN_OPTIONS) {
      errors.options = `Adicione pelo menos ${MIN_OPTIONS} opções para os candidatos escolherem.`;
    }
  }

  return errors;
}

export function hasQuestionErrors(errors: QuestionErrors) {
  return Boolean(errors.title || errors.options || Object.keys(errors.optionErrors).length > 0);
}

/** Options for the API. Negative points only for checkbox questions */
export function toApiOptions(options: OptionDraft[], allowNegative = false) {
  return options
    .map((o) => ({ ...o, label: o.label.trim() }))
    .filter((o) => o.label)
    .map((o, i) => ({
      ...(o.id !== undefined && { id: o.id }),
      label: o.label,
      isCorrect: false,
      points: Math.min(POINTS_MAX, Math.max(allowNegative ? -POINTS_MAX : 0, Math.round(o.points) || 0)),
      isKnockout: o.isKnockout,
      position: i + 1,
    }));
}

/** Saved options in order, padded to the minimum */
export function optionLabelsOf(question: Pick<CustomQuestion, "options">): string[] {
  const labels = [...question.options]
    .sort((a, b) => a.position - b.position)
    .map((o) => o.label);
  while (labels.length < MIN_OPTIONS) labels.push("");
  return labels;
}

/** Options to start editing from */
export function optionDraftsOf(question: Pick<CustomQuestion, "options">): OptionDraft[] {
  const drafts: OptionDraft[] = [...question.options]
    .sort((a, b) => a.position - b.position)
    .map((o) => ({ id: o.id, label: o.label, points: o.points ?? 0, isKnockout: o.isKnockout ?? false }));
  while (drafts.length < MIN_OPTIONS) drafts.push(emptyOption());
  return drafts;
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  if (moved === undefined) return list;
  copy.splice(to, 0, moved);
  return copy;
}

/** Only save questions whose order changed */
export function positionChanges(list: Pick<CustomQuestion, "id" | "position">[]) {
  return list
    .map((q, i) => ({ id: q.id, position: i + 1, was: q.position }))
    .filter((c) => c.position !== c.was)
    .map(({ id, position }) => ({ id, position }));
}
