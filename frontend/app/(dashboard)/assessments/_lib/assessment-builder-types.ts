/** Question types: single, multiple, true_false, short, long */
export type QuestionType = "single" | "multiple" | "true_false" | "short" | "long";

export interface QuestionTypeInfo {
  type: QuestionType;
  label: string;
  /** What the candidate does, in a few words. */
  hint: string;
}

export const QUESTION_TYPES: QuestionTypeInfo[] = [
  { type: "single", label: "Escolha única", hint: "Escolher uma resposta" },
  { type: "multiple", label: "Múltipla escolha", hint: "Escolher todas as que se aplicam" },
  { type: "true_false", label: "Verdadeiro ou falso", hint: "Escolher Verdadeiro ou Falso" },
  { type: "short", label: "Resposta curta", hint: "Uma linha de texto" },
  { type: "long", label: "Resposta longa", hint: "Um parágrafo ou mais" },
];

export const questionTypeLabel = (type: QuestionType) =>
  QUESTION_TYPES.find((info) => info.type === type)?.label ?? type;

export interface AnswerOption {
  id: number;
  text: string;
  isCorrect: boolean;
}

export interface Question {
  uid: number;
  /** Set after saving so we update instead of adding */
  dbId?: number;
  title: string;
  description: string;
  type: QuestionType;
  /** Max points for a correct answer */
  points: number;
  options: AnswerOption[];
}
