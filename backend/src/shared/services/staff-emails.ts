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
import type { BuiltEmail } from "./candidate-emails";

/**
 * Emails to the hiring team rather than to a candidate. Their wording is fixed, unlike the
 * candidate emails, and they are not written to a candidate's email history. Pure, like
 * candidate-emails.ts: every value is escaped here.
 */

/** Tells the interviewer an interview with them now has its time. */
export function interviewerBookedEmail(input: {
  companyName: string;
  timeZone?: string | undefined;
  interviewerName: string;
  candidateName: string;
  jobTitle: string | null;
  eventName: string;
  eventType: string;
  scheduledAt: Date;
  durationMinutes: number;
  meetingUrl: string | null;
  location: string | null;
  candidateUrl: string;
}): BuiltEmail {
  const date = formatEmailDate(input.scheduledAt, input.timeZone);
  const time = formatEmailTime(input.scheduledAt, input.timeZone);
  const zone = input.timeZone ?? "UTC";
  return {
    subject: `Entrevista marcada: ${input.candidateName}, ${date} às ${time}`,
    html: renderEmailLayout({
      companyName: input.companyName,
      heading: "Você tem uma entrevista",
      subtitle: `${date} · ${time}`,
      bodyHtml: [
        emailParagraph(`Olá, ${escapeHtml(input.interviewerName)}!`),
        emailParagraph(
          `Você vai entrevistar <strong>${escapeHtml(input.candidateName)}</strong>` +
            (input.jobTitle ? ` para a vaga de <strong>${escapeHtml(input.jobTitle)}</strong>` : "") +
            ".",
        ),
        emailDetails([
          emailDetailRow("Entrevista", escapeHtml(input.eventName)),
          emailDetailRow("Data", date),
          emailDetailRow("Horário", `${time} (${escapeHtml(zone)})`),
          emailDetailRow("Duração", `${input.durationMinutes} minutos`),
          emailDetailRow("Tipo de entrevista", input.eventType === "onsite" ? "Presencial" : "Online"),
          ...(input.location ? [emailDetailRow("Local", escapeHtml(input.location))] : []),
          ...(input.meetingUrl
            ? [
                emailDetailRow(
                  "Link da reunião",
                  `<a href="${escapeHtml(input.meetingUrl)}" style="color:#145962;word-break:break-all">${escapeHtml(input.meetingUrl)}</a>`,
                ),
              ]
            : input.eventType === "onsite"
              ? []
              : [emailDetailRow("Link da reunião", "Ainda não tem. Adicione na página do candidato.")]),
        ]),
        emailButton(input.candidateUrl, "Abrir o candidato"),
        emailLinkFallback(input.candidateUrl),
      ].join(""),
    }),
  };
}
