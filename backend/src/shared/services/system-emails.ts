import { eq } from "drizzle-orm";
import { db } from "../../db";
import { systemEmailTemplates } from "../../db/schema";
import { escapeHtml } from "./email-layout";

/**
 * The emails the app sends by itself, and the part of each a company can reword: the subject
 * and the message. The heading, the details table and the button are added around the
 * message when it is sent, so a link a candidate needs can never be edited out.
 */

export const SYSTEM_EMAIL_PURPOSES = [
  "application_received",
  "assessment_invite",
  "assessment_completed",
  "assignment_invite",
  "interview_slots",
  "interview_confirmed",
  "interview_cancelled",
  "offer",
] as const;

export type SystemEmailPurpose = (typeof SYSTEM_EMAIL_PURPOSES)[number];

export interface SystemEmailVariable {
  name: string;
  /** Shown in the editor's preview in place of the real value. */
  sample: string;
}

export interface SystemEmailDefinition {
  label: string;
  /** When it is sent, in a sentence. */
  description: string;
  /** What the app adds after the message, or null when it adds nothing. */
  appends: string | null;
  variables: SystemEmailVariable[];
  subject: string;
  bodyHtml: string;
}

const CANDIDATE = { name: "candidate_name", sample: "Maria Silva" };
const JOB = { name: "job_title", sample: "Pizzaiolo" };
const COMPANY = { name: "company_name", sample: "Forno Paulista" };
const EVENT = { name: "event_name", sample: "Entrevista com o RH" };
const ASSIGNMENT = { name: "assignment_title", sample: "Teste prático" };
const ASSESSMENT = { name: "assessment_title", sample: "Teste de conhecimentos" };

const p = (...lines: string[]) => lines.map((line) => `<p>${line}</p>`).join("");

export const SYSTEM_EMAILS: Record<SystemEmailPurpose, SystemEmailDefinition> = {
  application_received: {
    label: "Candidatura recebida",
    description: "Enviado ao candidato assim que ele se candidata.",
    appends: null,
    variables: [CANDIDATE, JOB, COMPANY],
    subject: "{{job_title}} - Recebemos sua candidatura",
    bodyHtml: p(
      "Olá, {{candidate_name}}!",
      "Obrigado por se candidatar à vaga de <strong>{{job_title}}</strong>. Recebemos sua candidatura e vamos analisá-la com atenção.",
      "Se o seu perfil combinar com o que procuramos, entraremos em contato sobre as próximas etapas.",
    ),
  },
  assessment_invite: {
    label: "Convite para avaliação",
    description: "Enviado quando o candidato chega a uma etapa que tem avaliação.",
    appends: "O nome da avaliação, o prazo e o botão “Começar a avaliação”.",
    variables: [CANDIDATE, ASSESSMENT, COMPANY],
    subject: "Convite para avaliação: {{assessment_title}}",
    bodyHtml: p(
      "Olá, {{candidate_name}}!",
      "Como próxima etapa da sua candidatura, pedimos que você responda a esta avaliação.",
    ),
  },
  assessment_completed: {
    label: "Avaliação concluída",
    description:
      "Enviado quando o candidato entrega uma avaliação. Se ela for entregue automaticamente (por exemplo, quando o tempo acaba), vai uma mensagem fixa no lugar desta.",
    appends: null,
    variables: [CANDIDATE, ASSESSMENT, COMPANY],
    subject: "Avaliação concluída: {{assessment_title}}",
    bodyHtml: p(
      "Olá, {{candidate_name}}!",
      "Suas respostas da avaliação <strong>{{assessment_title}}</strong> foram salvas. Obrigado por respondê-la.",
      "Nossa equipe vai analisar o resultado e entrar em contato sobre as próximas etapas.",
    ),
  },
  assignment_invite: {
    label: "Convite para atividade",
    description: "Enviado quando você envia uma atividade para o candidato fazer em casa.",
    appends: "O nome da atividade, o prazo e o botão “Abrir a atividade”.",
    variables: [CANDIDATE, ASSIGNMENT, COMPANY],
    subject: "Atividade: {{assignment_title}}",
    bodyHtml: p(
      "Olá, {{candidate_name}}!",
      "Como próxima etapa da sua candidatura, gostaríamos que você fizesse uma atividade curta. As instruções completas estão na página abaixo.",
    ),
  },
  interview_slots: {
    label: "Entrevista: escolher horário",
    description:
      "Enviado quando você agenda uma entrevista e deixa o candidato escolher o horário. Uma mensagem escrita na hora do agendamento substitui esta, só para aquela entrevista.",
    appends: "A vaga, o tipo de entrevista, o link ou endereço e o botão “Escolher horário”.",
    variables: [CANDIDATE, EVENT, JOB, COMPANY],
    subject: "{{event_name}} — {{job_title}}",
    bodyHtml: p(
      "Olá, {{candidate_name}}!",
      "Gostaríamos de convidar você para uma entrevista. Escolha o horário que for melhor para você.",
    ),
  },
  interview_confirmed: {
    label: "Entrevista confirmada",
    description: "Enviado quando o candidato escolhe um horário.",
    appends: "A data, o horário, a duração e o endereço, e o botão “Entrar na reunião” se for por vídeo.",
    variables: [CANDIDATE, EVENT, COMPANY],
    subject: "Entrevista confirmada — {{event_name}}",
    bodyHtml: p(
      "Olá, {{candidate_name}}!",
      "Sua entrevista <strong>{{event_name}}</strong> está confirmada. Os detalhes estão abaixo. Se tiver alguma dúvida, fale com a nossa equipe.",
    ),
  },
  interview_cancelled: {
    label: "Entrevista cancelada",
    description: "Enviado quando você cancela uma entrevista que o candidato já tinha confirmado.",
    appends: "A data e o horário cancelados.",
    variables: [CANDIDATE, EVENT, COMPANY],
    subject: "Entrevista cancelada — {{event_name}}",
    bodyHtml: p(
      "Olá, {{candidate_name}}!",
      "Sua entrevista <strong>{{event_name}}</strong> foi cancelada.",
      "Nossa equipe vai entrar em contato se for marcado um novo horário. Pedimos desculpas pelo transtorno.",
    ),
  },
  offer: {
    label: "Proposta",
    description: "Enviado com o link da carta-proposta quando você envia uma proposta.",
    appends: "O botão “Ver a proposta”.",
    variables: [CANDIDATE, JOB, COMPANY],
    subject: "Proposta para a vaga de {{job_title}}",
    bodyHtml: p(
      "Olá, {{candidate_name}}!",
      "Parabéns! Temos o prazer de oferecer a você a vaga de <strong>{{job_title}}</strong>.",
      "Leia a proposta e aceite ou recuse na página abaixo.",
    ),
  },
};

export function isSystemEmailPurpose(value: string): value is SystemEmailPurpose {
  return (SYSTEM_EMAIL_PURPOSES as readonly string[]).includes(value);
}

const VARIABLE = /\{\{\s*([^{}]+?)\s*\}\}/g;

/** The {{variables}} in the text that this email has no value for. */
export function unknownVariables(purpose: SystemEmailPurpose, ...texts: string[]): string[] {
  const known = new Set(SYSTEM_EMAILS[purpose].variables.map((v) => v.name));
  const unknown = new Set<string>();
  for (const text of texts) {
    for (const match of text.matchAll(VARIABLE)) {
      if (!known.has(match[1]!)) unknown.add(match[1]!);
    }
  }
  return [...unknown];
}

/** Fills a subject. Values go in as they are, because a subject is plain text. */
export function fillSubject(text: string, values: Record<string, string>): string {
  return text
    .replace(VARIABLE, (whole, name: string) => values[name] ?? whole)
    .replace(/[\r\n]+/g, " ")
    .trim();
}

/** Fills a message. Values are escaped, because some were typed by the candidate. */
export function fillBodyHtml(html: string, values: Record<string, string>): string {
  return html.replace(VARIABLE, (whole, name: string) =>
    values[name] === undefined ? whole : escapeHtml(values[name]),
  );
}

export interface SystemEmailContent {
  subject: string;
  bodyHtml: string;
}

/** The wording in use for a purpose: the company's own if they changed it, else the built-in. */
export async function getSystemEmailContent(purpose: SystemEmailPurpose): Promise<SystemEmailContent> {
  const [row] = await db
    .select({ subject: systemEmailTemplates.subject, bodyHtml: systemEmailTemplates.bodyHtml })
    .from(systemEmailTemplates)
    .where(eq(systemEmailTemplates.purpose, purpose));
  return row ?? { subject: SYSTEM_EMAILS[purpose].subject, bodyHtml: SYSTEM_EMAILS[purpose].bodyHtml };
}

export class SystemEmailError extends Error {}

export const systemEmailService = {
  async list() {
    const rows = await db.select().from(systemEmailTemplates);
    const saved = new Map(rows.map((row) => [row.purpose, row]));
    return SYSTEM_EMAIL_PURPOSES.map((purpose) => {
      const definition = SYSTEM_EMAILS[purpose];
      const row = saved.get(purpose);
      return {
        purpose,
        label: definition.label,
        description: definition.description,
        appends: definition.appends,
        variables: definition.variables,
        subject: row?.subject ?? definition.subject,
        bodyHtml: row?.bodyHtml ?? definition.bodyHtml,
        customised: !!row,
        updatedAt: row?.updatedAt ?? null,
      };
    });
  },

  async save(purpose: SystemEmailPurpose, input: SystemEmailContent, updatedBy: number) {
    const unknown = unknownVariables(purpose, input.subject, input.bodyHtml);
    if (unknown.length > 0) {
      const names = unknown.map((name) => `{{${name}}}`).join(", ");
      throw new SystemEmailError(
        `${names} não pode ser usado neste e-mail. Use uma das variáveis listadas para ele.`,
      );
    }
    const values = { ...input, updatedBy, updatedAt: new Date() };
    await db
      .insert(systemEmailTemplates)
      .values({ purpose, ...values })
      .onConflictDoUpdate({ target: systemEmailTemplates.purpose, set: values });
  },

  /** Back to the built-in wording. */
  async reset(purpose: SystemEmailPurpose) {
    await db.delete(systemEmailTemplates).where(eq(systemEmailTemplates.purpose, purpose));
  },
};
