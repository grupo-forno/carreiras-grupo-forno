"use client";

import { useState } from "react";

import { ConfirmDeleteDialog, ConfirmDeleteName } from "@/components/ui/confirm-delete-dialog";
import { Input } from "@/components/ui/input";

type BulkDeleteDialogProps = {
  isOpen: boolean;
  label: string;
  count: number;
  isPending?: boolean;
  isAllMatching?: boolean;
  /** Type the count to confirm a bulk delete */
  requireTypedCount?: boolean;
  /** Extra content under the description */
  children?: React.ReactNode;
  onClose: () => void;
  onConfirm: () => void;
};

export function BulkDeleteDialog({
  isOpen,
  label,
  count,
  isPending,
  isAllMatching,
  requireTypedCount = false,
  children,
  onClose,
  onConfirm,
}: BulkDeleteDialogProps) {
  const [typed, setTyped] = useState("");
  // Reset when opened
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (!isOpen) setTyped("");
  }

  const pluralLabel = count === 1 ? label : `${label}s`;
  const subject = isAllMatching
    ? `todos os ${count} ${pluralLabel} correspondentes`
    : `${count} ${pluralLabel} ${label.endsWith("a") ? "selecionada" : "selecionado"}${count === 1 ? "" : "s"}`;

  return (
    <ConfirmDeleteDialog
      open={isOpen}
      title={`Excluir ${subject}?`}
      description={
        <>
          <ConfirmDeleteName>{subject}</ConfirmDeleteName> {count === 1 ? "será excluído" : "serão excluídos"} permanentemente.
          Esta ação não pode ser desfeita.
        </>
      }
      isPending={isPending}
      confirmDisabled={requireTypedCount && typed.trim() !== String(count)}
      onClose={onClose}
      onConfirm={onConfirm}
    >
      {children}
      {requireTypedCount && (
        <div className="space-y-1.5">
          <label
            htmlFor="bulk-delete-count"
            className="text-sm text-slate-600 dark:text-neutral-400"
          >
            Digite <ConfirmDeleteName>{count}</ConfirmDeleteName> para confirmar
          </label>
          <Input
            id="bulk-delete-count"
            inputMode="numeric"
            autoComplete="off"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </div>
      )}
    </ConfirmDeleteDialog>
  );
}
