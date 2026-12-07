"use client";

import { ConfirmDeleteDialog, ConfirmDeleteName } from "@/components/ui/confirm-delete-dialog";
import { fullName } from "../_lib/board-utils";
import type { PendingMove } from "../_hooks/use-board-moves";

interface MoveConfirmDialogProps {
  pending: PendingMove | null;
  onClose: () => void;
  onConfirm: () => void;
}

/** Confirm moves that send an email */
export function MoveConfirmDialog({ pending, onClose, onConfirm }: MoveConfirmDialogProps) {
  const count = pending?.candidates.length ?? 0;
  const many = count > 1;

  return (
    <ConfirmDeleteDialog
      open={pending !== null}
      title={pending ? many ? `Mover ${count} candidatos para ${pending.stage.name}?` : `Mover para ${pending.stage.name}?` : ""}
      description={
        pending && (
          <>
            Mover{" "}
            <ConfirmDeleteName>
              {many ? `${count} candidatos` : fullName(pending.candidates[0])}
            </ConfirmDeleteName>{" "}
            para esta etapa
            {pending.effects.createsOffer &&
              (many ? " cria um rascunho de proposta para cada um" : " cria um rascunho de proposta")}
            {pending.effects.createsOffer && pending.effects.sendsAssessment && " e"}
            {pending.effects.sendsAssessment &&
              (many
                ? " envia por e-mail a avaliação desta etapa a cada um"
                : " envia por e-mail a avaliação desta etapa")}
            . Não é possível desfazer o envio do e-mail.
          </>
        )
      }
      confirmLabel="Mover"
      pendingLabel="Movendo"
      confirmClassName="bg-theme hover:bg-theme-hover"
      onClose={onClose}
      onConfirm={onConfirm}
    />
  );
}
