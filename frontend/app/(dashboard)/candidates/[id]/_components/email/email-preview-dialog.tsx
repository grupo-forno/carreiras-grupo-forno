"use client";

import { EmailMessageDialog } from "./email-message-dialog";

interface EmailPreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidateName: string;
  toAddress: string;
  replyTo?: string;
  subject: string;
  /** Paragraphs split into lines */
  paragraphs: string[][];
}

/** Email preview dialog */
export function EmailPreviewDialog({
  open,
  onOpenChange,
  candidateName,
  toAddress,
  replyTo,
  subject,
  paragraphs,
}: EmailPreviewDialogProps) {
  return (
    <EmailMessageDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Pré-visualização do e-mail"
      description={`Como ${candidateName} verá esta mensagem.`}
      rows={[
        { label: "Para", value: toAddress },
        ...(replyTo ? [{ label: "Responder para", value: replyTo }] : []),
        {
          label: "Assunto",
          value: subject.trim() ? (
            <span className="font-semibold">{subject.trim()}</span>
          ) : (
            <span className="italic text-slate-500 dark:text-neutral-400">
              Sem assunto ainda
            </span>
          ),
        },
      ]}
    >
      <div className="space-y-4 px-5 py-5 text-[15px] leading-relaxed text-slate-800 dark:text-neutral-200">
        {paragraphs.length === 0 ? (
          <p className="italic text-slate-500 dark:text-neutral-400">Nenhuma mensagem ainda</p>
        ) : (
          paragraphs.map((lines, i) => (
            <p key={i}>
              {lines.map((line, j) => (
                <span key={j}>
                  {j > 0 && <br />}
                  {line}
                </span>
              ))}
            </p>
          ))
        )}
      </div>
    </EmailMessageDialog>
  );
}
