"use client";

import { ConfirmDeleteDialog, ConfirmDeleteName } from "@/components/ui/confirm-delete-dialog";
import type { Assessment } from "@/types";

interface AssessmentDeleteDialogProps {
  assessment: Assessment | null;
  isOpen: boolean;
  isPending: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function AssessmentDeleteDialog({
  assessment,
  isOpen,
  isPending,
  onClose,
  onConfirm,
}: AssessmentDeleteDialogProps) {
  return (
    <ConfirmDeleteDialog
      open={isOpen}
      title="Excluir esta avaliação?"
      description={
        <>
          <ConfirmDeleteName>{assessment?.title}</ConfirmDeleteName> será
          excluída permanentemente. Esta ação não pode ser desfeita.
        </>
      }
      isPending={isPending}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
