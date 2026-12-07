"use client";

import { ConfirmDeleteDialog, ConfirmDeleteName } from "@/components/ui/confirm-delete-dialog";
import type { Candidate } from "@/types";

interface CandidateDeleteDialogProps {
  candidate: Candidate | null;
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  isPending: boolean;
}

export function CandidateDeleteDialog({
  candidate,
  isOpen,
  onClose,
  onConfirm,
  isPending,
}: CandidateDeleteDialogProps) {
  return (
    <ConfirmDeleteDialog
      open={isOpen}
      title="Excluir este candidato?"
      description={
        <>
          <ConfirmDeleteName>
            {candidate?.firstName} {candidate?.lastName}
          </ConfirmDeleteName>{" "}
          será excluído permanentemente. Esta ação não pode ser desfeita.
        </>
      }
      isPending={isPending}
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
