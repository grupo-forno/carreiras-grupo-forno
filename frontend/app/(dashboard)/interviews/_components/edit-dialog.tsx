"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { useUpdateInterview } from "@/hooks/queries/use-interviews";
import type { InterviewListItem } from "@/types";

interface EditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: InterviewListItem | null;
  eventName: string;
  onEventNameChange: (v: string) => void;
  meetingUrl: string;
  onMeetingUrlChange: (v: string) => void;
  status: string;
  onStatusChange: (v: string) => void;
  outcome: string;
  onOutcomeChange: (v: string) => void;
}

export function EditDialog({
  open,
  onOpenChange,
  target,
  eventName,
  onEventNameChange,
  meetingUrl,
  onMeetingUrlChange,
  status,
  onStatusChange,
  outcome,
  onOutcomeChange,
}: EditDialogProps) {
  const updateInterviewMutation = useUpdateInterview();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg rounded-md border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-xl">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-slate-900 dark:text-neutral-100">
            Editar entrevista
          </DialogTitle>
          {target && (
            <p className="text-sm text-slate-500 dark:text-neutral-400 mt-0.5">
              {target.candidateName} · {target.jobTitle}
            </p>
          )}
        </DialogHeader>

        <div className="space-y-4 mt-1">
          <div>
            <Label className="text-sm font-medium text-slate-600 dark:text-neutral-400 mb-1.5 block">
              Nome do evento
            </Label>
            <Input
              value={eventName}
              onChange={(e) => onEventNameChange(e.target.value)}
              placeholder="Ex.: Entrevista técnica"
              className="h-8 rounded-md border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-none text-sm focus-visible:ring-1 focus-visible:ring-[var(--theme-color)] focus-visible:border-[var(--theme-color)]"
            />
          </div>
          <div>
            <Label className="text-sm font-medium text-slate-600 dark:text-neutral-400 mb-1.5 block">
              Link da reunião
            </Label>
            <Input
              value={meetingUrl}
              onChange={(e) => onMeetingUrlChange(e.target.value)}
              placeholder="https://meet.google.com/…"
              className="h-8 rounded-md border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-none text-sm focus-visible:ring-1 focus-visible:ring-[var(--theme-color)] focus-visible:border-[var(--theme-color)]"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-sm font-medium text-slate-600 dark:text-neutral-400 mb-1.5 block">
                Situação
              </Label>
              <Select
                value={status}
                onValueChange={(v) => onStatusChange(v || "")}
              >
                <SelectTrigger className="h-8 w-full rounded-md border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-none text-sm focus:ring-0 focus-visible:ring-0">
                  <SelectValue placeholder="Selecione a situação" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                  <SelectItem value="pending_schedule">
                    Aguardando horário
                  </SelectItem>
                  <SelectItem value="scheduled">Confirmada</SelectItem>
                  <SelectItem value="completed">Concluída</SelectItem>
                  <SelectItem value="cancelled">Cancelada</SelectItem>
                  {status === "expired" && <SelectItem value="expired">Sem horário escolhido</SelectItem>}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label className="text-sm font-medium text-slate-600 dark:text-neutral-400 mb-1.5 block">
                Resultado
              </Label>
              <Select
                value={outcome}
                onValueChange={(v) => onOutcomeChange(v || "pending")}
              >
                <SelectTrigger className="h-8 w-full rounded-md border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 shadow-none text-sm focus:ring-0 focus-visible:ring-0">
                  <SelectValue placeholder="Selecione o resultado" />
                </SelectTrigger>
                <SelectContent className="rounded-md border-slate-200 dark:border-neutral-800 bg-white dark:bg-neutral-900">
                  <SelectItem value="pending">Pendente</SelectItem>
                  <SelectItem value="pass">Aprovado</SelectItem>
                  <SelectItem value="fail">Reprovado</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 mt-2">
          <Button
            variant="cancel"
            onClick={() => onOpenChange(false)}
            className="h-8 px-4 text-sm"
          >
            Cancelar
          </Button>
          <button
            onClick={async () => {
              if (!target) return;
              try {
                await updateInterviewMutation.mutateAsync({
                  id: target.id,
                  eventName: eventName || undefined,
                  meetingUrl: meetingUrl || null,
                  status: (status || undefined) as
                    | "pending_schedule"
                    | "scheduled"
                    | "completed"
                    | "cancelled"
                    | "expired"
                    | undefined,
                  outcome: (outcome || undefined) as
                    | "pending"
                    | "pass"
                    | "fail"
                    | undefined,
                });
                toast.success("Entrevista atualizada");
                onOpenChange(false);
              } catch {
                toast.error("Não foi possível atualizar a entrevista");
              }
            }}
            disabled={updateInterviewMutation.isPending}
            className="h-8 rounded-md border-none px-4 text-sm font-semibold leading-none text-white shadow-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            style={{ backgroundColor: "var(--theme-color)" }}
          >
            {updateInterviewMutation.isPending ? "Salvando…" : "Salvar alterações"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
