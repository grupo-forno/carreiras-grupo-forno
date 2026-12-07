import { formatEmailDate, formatEmailTime } from "./time-zone";
import {
  emailButton,
  emailDetailRow,
  emailDetails,
  emailLinkFallback,
  emailParagraph,
  escapeHtml,
  renderEmailLayout,
} from "./email-layout";
import {
  SYSTEM_EMAILS,
  fillBodyHtml,
  fillSubject,
  type SystemEmailContent,
  type SystemEmailPurpose,
} from "./system-emails";

/**
 * Every built-in email to a candidate. The subject and the message come from `content` (the
 * company's own wording, or the built-in one when left out); the heading, details and buttons
 * are added here. Each function only builds text, so it can be tested without sending
 * anything. All values are escaped here.
 */

export interface BuiltEmail {
  subject: string;
  html: string;
}

const typeLabel = (eventType: string) => (eventType === "onsite" ? "Presencial" : "Online");

const hello = (name: string) => emailParagraph(`Olá, ${escapeHtml(name)}!`);

/** What every builder takes besides its own details. */
interface Common {
  companyName: string;
  /** The company's time zone, for any date or time in the email. Left out, UTC. */
  timeZone?: string | undefined;
  /** The wording to use. Left out, the built-in wording is used. */
  content?: SystemEmailContent | undefined;
}

/** The editor writes bare <p> tags; email clients need the spacing spelled out. */
const styleMessage = (html: string) =>
  html.replace(/<p>/g, '<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#334155">');

function compose(
  purpose: SystemEmailPurpose,
  common: Common,
  values: Record<string, string>,
  frame: { heading: string; subtitle?: string | undefined; after?: string[] },
): BuiltEmail {
  const content = common.content ?? SYSTEM_EMAILS[purpose];
  const all = { ...values, company_name: common.companyName };
  return {
    subject: fillSubject(content.subject, all),
    html: renderEmailLayout({
      companyName: common.companyName,
      heading: frame.heading,
      subtitle: frame.subtitle,
      bodyHtml: styleMessage(fillBodyHtml(content.bodyHtml, all)) + (frame.after ?? []).join(""),
    }),
  };
}
const link = (url: string) =>
  `<a href="${escapeHtml(url)}" style="color:#145962;word-break:break-all">${escapeHtml(url)}</a>`;

export function applicationReceivedEmail(input: Common & { candidateName: string; jobTitle: string }): BuiltEmail {
  return compose(
    "application_received",
    input,
    { candidate_name: input.candidateName, job_title: input.jobTitle },
    { heading: "Recebemos sua candidatura", subtitle: input.jobTitle },
  );
}

export function assessmentInviteEmail(
  input: Common & { firstName: string; assessmentTitle: string; inviteUrl: string; expiresAt: Date },
): BuiltEmail {
  return compose(
    "assessment_invite",
    input,
    { candidate_name: input.firstName, assessment_title: input.assessmentTitle },
    {
      heading: "Você foi convidado para uma avaliação",
      subtitle: input.assessmentTitle,
      after: [
        emailDetails([
          emailDetailRow("Avaliação", escapeHtml(input.assessmentTitle)),
          emailDetailRow("Disponível até", formatEmailDate(input.expiresAt, input.timeZone)),
        ]),
        emailButton(input.inviteUrl, "Começar a avaliação"),
        emailLinkFallback(input.inviteUrl),
      ],
    },
  );
}

export function assignmentInviteEmail(
  input: Common & { firstName: string; assignmentTitle: string; assignmentUrl: string; dueAt: Date },
): BuiltEmail {
  return compose(
    "assignment_invite",
    input,
    { candidate_name: input.firstName, assignment_title: input.assignmentTitle },
    {
      heading: "Você recebeu uma atividade",
      subtitle: input.assignmentTitle,
      after: [
        emailDetails([
          emailDetailRow("Atividade", escapeHtml(input.assignmentTitle)),
          emailDetailRow("Entregar até", `${formatEmailDate(input.dueAt, input.timeZone)} ${formatEmailTime(input.dueAt, input.timeZone)}`),
        ]),
        emailButton(input.assignmentUrl, "Abrir a atividade"),
        emailLinkFallback(input.assignmentUrl),
      ],
    },
  );
}

export function assessmentCompletedEmail(
  input: Common & {
    firstName: string;
    assessmentTitle: string;
    /** Set when the assessment was handed in for the candidate, for example when time ran out. */
    autoSubmitReason?: string | undefined;
  },
): BuiltEmail {
  if (!input.autoSubmitReason) {
    return compose(
      "assessment_completed",
      input,
      { candidate_name: input.firstName, assessment_title: input.assessmentTitle },
      { heading: "Avaliação concluída", subtitle: input.assessmentTitle },
    );
  }

  // This one explains what happened to the candidate, so its wording is not editable.
  return {
    subject: `Avaliação entregue automaticamente: ${input.assessmentTitle}`,
    html: renderEmailLayout({
      companyName: input.companyName,
      heading: "Sua avaliação foi entregue",
      subtitle: input.assessmentTitle,
      bodyHtml: [
        hello(input.firstName),
        emailParagraph(
          `Suas respostas da avaliação <strong>${escapeHtml(input.assessmentTitle)}</strong> foram salvas e entregues automaticamente.`,
        ),
        `<p style="margin:0 0 16px;padding:12px 16px;border-left:3px solid #d97706;background:#fffbeb;font-size:15px;line-height:1.6;color:#78350f">${escapeHtml(input.autoSubmitReason)}</p>`,
        emailParagraph("Se achar que houve um engano, fale com a nossa equipe."),
      ].join(""),
    }),
  };
}

/** Asks the candidate to pick one of the offered times. */
export function interviewSlotsEmail(
  input: Common & {
    candidateName: string;
    eventName: string;
    jobTitle: string;
    eventType: string;
    meetingUrl: string | null;
    location: string | null;
    /** A message typed for this one interview. It replaces the usual message. */
    bodyText: string | null;
    publicUrl: string;
  },
): BuiltEmail {
  const wording = input.content ?? SYSTEM_EMAILS.interview_slots;
  const content = input.bodyText
    ? {
        subject: wording.subject,
        bodyHtml: `<p>Olá, {{candidate_name}}!</p><p>${escapeHtml(input.bodyText).replace(/\n/g, "<br>")}</p>`,
      }
    : wording;

  return compose(
    "interview_slots",
    { companyName: input.companyName, content },
    { candidate_name: input.candidateName, event_name: input.eventName, job_title: input.jobTitle },
    {
      heading: input.eventName,
      subtitle: input.jobTitle,
      after: [
        emailDetails([
          emailDetailRow("Vaga", escapeHtml(input.jobTitle)),
          emailDetailRow("Tipo de entrevista", typeLabel(input.eventType)),
          ...(input.meetingUrl ? [emailDetailRow("Link da reunião", link(input.meetingUrl))] : []),
          ...(input.location ? [emailDetailRow("Local", escapeHtml(input.location))] : []),
        ]),
        emailButton(input.publicUrl, "Escolher horário"),
        emailLinkFallback(input.publicUrl),
      ],
    },
  );
}

export function interviewConfirmedEmail(
  input: Common & {
    candidateName: string;
    eventName: string;
    eventType: string;
    scheduledAt: Date;
    durationMinutes: number;
    meetingUrl: string | null;
    location: string | null;
  },
): BuiltEmail {
  return compose(
    "interview_confirmed",
    input,
    { candidate_name: input.candidateName, event_name: input.eventName },
    {
      heading: "Sua entrevista está confirmada",
      subtitle: `${formatEmailDate(input.scheduledAt, input.timeZone)} · ${formatEmailTime(input.scheduledAt, input.timeZone)}`,
      after: [
        emailDetails([
          emailDetailRow("Data", formatEmailDate(input.scheduledAt, input.timeZone)),
          emailDetailRow("Horário", formatEmailTime(input.scheduledAt, input.timeZone)),
          emailDetailRow("Duração", `${input.durationMinutes} minutos`),
          emailDetailRow("Tipo de entrevista", typeLabel(input.eventType)),
          ...(input.location ? [emailDetailRow("Local", escapeHtml(input.location))] : []),
        ]),
        ...(input.meetingUrl
          ? [emailButton(input.meetingUrl, "Entrar na reunião"), emailLinkFallback(input.meetingUrl)]
          : []),
      ],
    },
  );
}

export function interviewCancelledEmail(
  input: Common & { candidateName: string; eventName: string; scheduledAt: Date | null },
): BuiltEmail {
  return compose(
    "interview_cancelled",
    input,
    { candidate_name: input.candidateName, event_name: input.eventName },
    {
      heading: "Sua entrevista foi cancelada",
      subtitle: input.eventName,
      after: input.scheduledAt
        ? [
            emailDetails([
              emailDetailRow("Data cancelada", formatEmailDate(input.scheduledAt, input.timeZone)),
              emailDetailRow("Horário cancelado", formatEmailTime(input.scheduledAt, input.timeZone)),
            ]),
          ]
        : [],
    },
  );
}

export function offerEmail(
  input: Common & { candidateName: string; jobTitle: string; reviewUrl: string },
): BuiltEmail {
  return compose(
    "offer",
    input,
    { candidate_name: input.candidateName, job_title: input.jobTitle },
    {
      heading: "Você recebeu uma proposta",
      subtitle: input.jobTitle,
      after: [emailButton(input.reviewUrl, "Ver a proposta"), emailLinkFallback(input.reviewUrl)],
    },
  );
}

/** Wraps content written by the hiring team (a template, or a typed message) in the layout. */
export function writtenEmail(input: { companyName: string; contentHtml: string }): string {
  return renderEmailLayout({ companyName: input.companyName, bodyHtml: input.contentHtml });
}
