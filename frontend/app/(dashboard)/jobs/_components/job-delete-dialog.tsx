"use client";

import { ConfirmDeleteDialog, ConfirmDeleteName } from "@/components/ui/confirm-delete-dialog";
import type { Job } from "@/types";
import { JobDeleteImpact } from "./job-delete-impact";

interface JobDeleteDialogProps {
  job: Job | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
}

export function JobDeleteDialog({
  job,
  isOpen,
  onClose,
  onConfirm,
  isPending,
}: JobDeleteDialogProps) {
  return (
    <ConfirmDeleteDialog
      open={isOpen}
      title="Excluir esta vaga?"
      description={
        <>
          <ConfirmDeleteName>{job?.title}</ConfirmDeleteName> será
          excluída permanentemente. Esta ação não pode ser desfeita.
        </>
      }
      isPending={isPending}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      <JobDeleteImpact ids={job ? [job.id] : []} enabled={isOpen} />
    </ConfirmDeleteDialog>
  );
}
