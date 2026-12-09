"use client";

import { useCallback } from "react";
import { RowDeleteButton, RowEditButton } from "@/components/table/row-actions";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { TableRow, TableCell } from "@/components/ui/table";
import { BulkSelectRowCell } from "@/components/table/bulk-selection";
import { clientFetch } from "@/lib/client-fetch";
import type {
  Job,
  PipelineStage,
  User,
  Candidate,
  CustomQuestion,
  JobAssessment,
} from "@/types";
import { EMPLOYMENT_TYPE_LABELS, STATUS_LABELS } from "@/lib/job-labels";
import { formatDate } from "@/lib/format";
import { useIsManager } from "@/hooks/use-role";

/** Published stands out; everything not visible on the careers page is muted. */
const STATUS_STYLES: Record<Job["status"], string> = {
  published: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  draft: "bg-amber-50 text-amber-800 ring-amber-600/20",
  inactive: "bg-slate-100 text-slate-600 ring-slate-500/20",
  closed: "bg-slate-100 text-slate-600 ring-slate-500/20",
  archived: "bg-slate-100 text-slate-500 ring-slate-500/20",
};

const STATUS_DOTS: Record<Job["status"], string> = {
  published: "bg-emerald-500",
  draft: "bg-amber-500",
  inactive: "bg-slate-400",
  closed: "bg-slate-400",
  archived: "bg-slate-300",
};

interface JobTableRowProps {
  job: Job;
  departmentName: string;
  onDelete: (job: Job) => void;
  isSelected: boolean;
  onSelectedChange: (checked: boolean) => void;
}

export function JobTableRow({
  job,
  departmentName,
  onDelete,
  isSelected,
  onSelectedChange,
}: JobTableRowProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const isManager = useIsManager();

  const prefetchJob = useCallback(() => {
    const jobId = job.id;

    void queryClient.prefetchQuery({
      queryKey: ["jobs", jobId, "pipeline"],
      queryFn: () =>
        clientFetch<{ data: PipelineStage[] }>(`/jobs/${jobId}/pipeline`),
      staleTime: 1000 * 60 * 3,
    });
    void queryClient.prefetchQuery({
      queryKey: ["jobs", jobId, "team"],
      queryFn: () => clientFetch<{ data: User[] }>(`/jobs/${jobId}/team`),
      staleTime: 1000 * 60 * 5,
    });
    void queryClient.prefetchQuery({
      queryKey: ["candidates", jobId, undefined],
      queryFn: () =>
        clientFetch<{ data: Candidate[] }>(`/candidates/jobs/${jobId}`),
      staleTime: 1000 * 30,
    });
    void queryClient.prefetchQuery({
      queryKey: ["jobs", jobId, "questions"],
      queryFn: () =>
        clientFetch<{ data: CustomQuestion[] }>(`/jobs/${jobId}/questions`),
      staleTime: 1000 * 60 * 5,
    });
    void queryClient.prefetchQuery({
      queryKey: ["jobs", jobId, "assessments"],
      queryFn: () =>
        clientFetch<{ data: JobAssessment[] }>(`/jobs/${jobId}/assessments`),
      staleTime: 1000 * 60 * 5,
    });
  }, [queryClient, job.id]);

  const handleRowClick = () => router.push(`/jobs/${job.id}`);
  const handleEditClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    router.push(`/jobs/${job.id}/edit`);
  };
  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onDelete(job);
  };

  return (
    <TableRow
      onClick={handleRowClick}
      onMouseEnter={prefetchJob}
      data-state={isSelected ? "selected" : undefined}
      className="border-b border-slate-300 dark:border-neutral-700 last:border-0 font-medium cursor-pointer"
    >
      <BulkSelectRowCell
        checked={isSelected}
        onCheckedChange={onSelectedChange}
      />
      <TableCell className="h-12 px-6 py-0">
        <span className="text-slate-900 dark:text-neutral-100 font-medium">
          {job.title}
        </span>
      </TableCell>
      <TableCell className="h-12 px-6 py-0">
        <span
          title={job.status === "published" ? "Aparece na página de vagas" : "Não aparece na página de vagas"}
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[13px] font-medium ring-1 ring-inset ${STATUS_STYLES[job.status]}`}
        >
          <span aria-hidden className={`size-1.5 rounded-full ${STATUS_DOTS[job.status]}`} />
          {STATUS_LABELS[job.status]}
        </span>
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal">
        {EMPLOYMENT_TYPE_LABELS[job.employmentType]}
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal">
        {departmentName}
      </TableCell>
      <TableCell className="h-12 px-6 py-0 text-slate-800 dark:text-neutral-200 font-normal">
        {formatDate(job.createdAt)}
      </TableCell>
      <TableCell
        className="h-12 px-6 py-0"
        onClick={(e) => e.stopPropagation()}
      >
        {isManager && (
          <div className="flex items-center justify-end gap-2">
            <RowEditButton onClick={handleEditClick} />
            <RowDeleteButton onClick={handleDeleteClick} />
          </div>
        )}
      </TableCell>
    </TableRow>
  );
}
