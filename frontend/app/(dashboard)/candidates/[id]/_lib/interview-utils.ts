import type { CandidateInterview } from "@/types";

export interface InterviewGroups {
  /** Upcoming interviews, soonest first */
  upcoming: CandidateInterview[];
  /** Past interviews, latest first */
  past: CandidateInterview[];
}

const time = (i: CandidateInterview) =>
  i.scheduledAt ? new Date(i.scheduledAt).getTime() : null;

export function isUpcoming(interview: CandidateInterview, now: number) {
  if (interview.status === "completed" || interview.status === "cancelled" || interview.status === "expired") return false;
  if (interview.status === "pending_schedule") return true;
  const at = time(interview);
  return at === null || at >= now;
}

export function groupInterviews(
  interviews: CandidateInterview[],
  now: number,
): InterviewGroups {
  const upcoming = interviews
    .filter((i) => isUpcoming(i, now))
    // Unscheduled first
    .sort((a, b) => (time(a) ?? -Infinity) - (time(b) ?? -Infinity) || a.id - b.id);

  const past = interviews
    .filter((i) => !isUpcoming(i, now))
    .sort((a, b) => (time(b) ?? b.id) - (time(a) ?? a.id));

  return { upcoming, past };
}

/** "qua., 9 de set. de 2026 · 12:30" */
export function formatInterviewTime(iso: string) {
  const date = new Date(iso).toLocaleDateString("pt-BR", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const clock = new Date(iso).toLocaleTimeString("pt-BR", {
    hour: "numeric",
    minute: "2-digit",
  });
  return `${date} · ${clock}`;
}

const startOfDay = (ms: number) => {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** e.g. "Today", "In 3 days", "5 days ago" */
export function relativeDay(iso: string, now: number) {
  const days = Math.round((startOfDay(new Date(iso).getTime()) - startOfDay(now)) / 86_400_000);
  if (days === 0) return "Hoje";
  if (days === 1) return "Amanhã";
  if (days === -1) return "Ontem";
  return days > 0 ? `Em ${days} dias` : `Há ${Math.abs(days)} dias`;
}

export function eventTypeLabel(eventType: string | null) {
  if (eventType === "virtual") return "Virtual";
  if (eventType === "onsite") return "Presencial";
  return eventType ? eventType.charAt(0).toUpperCase() + eventType.slice(1) : "Virtual";
}

/** e.g. "Google Meet" or "Zoom" */
export function meetingProvider(url: string) {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");
    if (host.includes("meet.google")) return "Google Meet";
    if (host.includes("zoom")) return "Zoom";
    if (host.includes("teams.microsoft") || host.includes("teams.live")) return "Microsoft Teams";
    return host;
  } catch {
    return "Link da reunião";
  }
}

/** Only open http/https links */
export function safeMeetingUrl(url: string | null) {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:" || parsed.protocol === "http:" ? parsed.toString() : null;
  } catch {
    return null;
  }
}
