import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { formatDate, formatDateTime, formatSalary, formatTime, timeAgo } from "@/lib/format";
import type { JobDetail } from "@/types";

describe("timeAgo", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-10-14T12:00:00Z"));
  });
  afterEach(() => vi.useRealTimers());

  it("reads as minutes, hours, then days", () => {
    expect(timeAgo("2026-10-14T11:59:40Z")).toBe("agora mesmo");
    expect(timeAgo("2026-10-14T11:55:00Z")).toBe("há 5 min");
    expect(timeAgo("2026-10-14T09:00:00Z")).toBe("há 3 h");
    expect(timeAgo("2026-10-12T12:00:00Z")).toBe("há 2 dias")
    expect(timeAgo("2026-10-13T12:00:00Z")).toBe("há 1 dia");
  });
});

describe("dates and times", () => {
  it("formats a date the same way everywhere", () => {
    expect(formatDate("2026-10-14T12:00:00")).toBe("14/10/2026");
  });

  it("shows a dash when there is no date", () => {
    expect(formatDate(null)).toBe("—");
    expect(formatDate(undefined)).toBe("—");
  });

  it("formats a date and time", () => {
    expect(formatDateTime("2026-10-14T14:30:00")).toBe("14/10/2026, 14:30");
  });

  it("formats a time, empty when missing", () => {
    expect(formatTime("2026-10-14T09:05:00")).toBe("09:05");
    expect(formatTime(null)).toBe("");
  });
});

describe("formatSalary", () => {
  const job = (overrides: Partial<JobDetail>) =>
    ({ currency: "LKR", payFrequency: "monthly", ...overrides }) as JobDetail;

  it("shows a range", () => {
    expect(
      formatSalary(job({ salaryType: "range", salaryMin: "100000", salaryMax: "150000" })),
    ).toBe("LKR 100.000 – 150.000/mês");
  });

  it("shows a fixed amount", () => {
    expect(formatSalary(job({ salaryType: "fixed", salaryFixed: "120000" }))).toBe(
      "LKR 120.000/mês",
    );
  });

  it("leaves out the frequency when there is none", () => {
    expect(
      formatSalary(job({ salaryType: "fixed", salaryFixed: "120000", payFrequency: null })),
    ).toBe("LKR 120.000");
  });

  it("is null for a job with no salary", () => {
    expect(formatSalary(job({ salaryType: null }))).toBeNull();
  });
});
