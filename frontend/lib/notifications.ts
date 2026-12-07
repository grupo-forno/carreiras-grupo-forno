/** A notification as the API returns it. The wording is put together here, not stored. */
export interface ApiNotification {
  id: number;
  type: string;
  candidateId: number | null;
  jobId: number | null;
  candidateName: string | null;
  jobTitle: string | null;
  readAt: string | null;
  createdAt: string;
}

export type NotificationKind = "application" | "interview" | "assessment" | "assignment" | "offer" | "waiting" | "email";

export interface NotificationText {
  kind: NotificationKind;
  title: string;
  detail: string;
  href: string;
}

/** What the dashboard says about a notification, and where clicking it goes. */
export function describeNotification(n: ApiNotification): NotificationText {
  const who = n.candidateName ?? "Um candidato";
  const job = n.jobTitle ? ` para ${n.jobTitle}` : "";
  const candidate = (section?: string) =>
    n.candidateId ? `/candidates/${n.candidateId}${section ? `?section=${section}` : ""}` : "/candidates";

  switch (n.type) {
    case "application_received":
      return { kind: "application", title: "Nova candidatura", detail: `${who} se candidatou${job}.`, href: candidate() };
    case "interview_booked":
      return {
        kind: "interview",
        title: "Entrevista agendada",
        detail: `A entrevista de ${who}${job} já tem horário.`,
        href: candidate("interviews"),
      };
    case "interview_link_expired":
      return {
        kind: "waiting",
        title: "Horário de entrevista não escolhido",
        detail: `${who} não escolheu um horário antes de o link expirar. Envie novos horários ou defina um.`,
        href: candidate("interviews"),
      };
    case "offer_accepted":
      return { kind: "offer", title: "Proposta aceita", detail: `${who} aceitou a proposta${job}.`, href: candidate("offer") };
    case "offer_declined":
      return { kind: "offer", title: "Proposta recusada", detail: `${who} recusou a proposta${job}.`, href: candidate("offer") };
    case "assessment_completed":
      return {
        kind: "assessment",
        title: "Avaliação concluída",
        detail: `${who} concluiu uma avaliação${job}.`,
        href: candidate("scores"),
      };
    case "assignment_submitted":
      return {
        kind: "assignment",
        title: "Atividade entregue",
        detail: `${who} entregou uma atividade${job}.`,
        href: candidate("assignments"),
      };
    case "email_failed":
      return {
        kind: "email",
        title: "E-mail não entregue",
        detail: `Não foi possível enviar um e-mail para ${who}. Confira o histórico de e-mails e envie novamente.`,
        href: candidate("email"),
      };
    default:
      return { kind: "application", title: "Atualização", detail: `Houve uma mudança para ${who}${job}.`, href: candidate() };
  }
}
