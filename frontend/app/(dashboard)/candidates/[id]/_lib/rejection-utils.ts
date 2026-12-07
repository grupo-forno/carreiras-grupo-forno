import type { CandidateRejection, Template } from "@/types";

/** "Other" needs a note */
export const NOTE_REQUIRED_REASON = "Outro";
export const INTERNAL_NOTE_MAX = 2000;

export interface RejectionFormInput {
  reason: string;
  note: string;
  sendEmail: boolean;
  templateId: string;
}

export interface RejectionFormErrors {
  reason?: string;
  note?: string;
  template?: string;
}

export function validateRejection(input: RejectionFormInput): RejectionFormErrors {
  const errors: RejectionFormErrors = {};
  if (!input.reason) errors.reason = "Escolha um motivo.";
  if (input.reason === NOTE_REQUIRED_REASON && !input.note.trim()) {
    errors.note = "Adicione uma observação para que sua equipe saiba o que aconteceu.";
  }
  if (input.sendEmail && !input.templateId) {
    errors.template = "Escolha o e-mail a enviar.";
  }
  return errors;
}

/** Pick the rejection template by default */
export function pickRejectionTemplate(templates: Template[]): Template | null {
  return (
    templates.find((t) => /reject|regret|unsuccessful|not moving forward|decline|reprov|lament|infelizmente|recus/i.test(t.name)) ??
    null
  );
}

/** Newest first. */
export function sortRejections(rejections: CandidateRejection[]): CandidateRejection[] {
  return [...rejections].sort(
    (a, b) =>
      new Date(b.rejectedAt).getTime() - new Date(a.rejectedAt).getTime() || b.id - a.id,
  );
}

export type EmailTone = "sent" | "none" | "draft";

export function describeRejectionEmail(
  rejection: Pick<CandidateRejection, "emailStatus" | "sentAt">,
  templateName: string | null,
): { tone: EmailTone; label: string } {
  if (rejection.emailStatus === "sent") {
    return {
      tone: "sent",
      label: templateName ? `Enviado com o modelo “${templateName}”` : "Enviado ao candidato",
    };
  }
  if (rejection.emailStatus === "draft") {
    return { tone: "draft", label: "Salvo como rascunho, não enviado" };
  }
  return { tone: "none", label: "Nenhum e-mail foi enviado" };
}
