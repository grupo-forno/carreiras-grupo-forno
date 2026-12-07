"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useCreateAssessment } from "@/hooks/queries/use-assessments";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface CreateAssessmentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateAssessmentDialog({ open, onOpenChange }: CreateAssessmentDialogProps) {
  const router = useRouter();
  const createAssessment = useCreateAssessment();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [timeLimit, setTimeLimit] = useState("120");

  const reset = () => {
    setTitle("");
    setDescription("");
    setTimeLimit("120");
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (createAssessment.isPending) return;
    onOpenChange(nextOpen);
    if (!nextOpen) reset();
  };

  const handleContinue = () => {
    if (!title.trim()) {
      toast.warning("O título da avaliação é obrigatório.");
      return;
    }

    createAssessment.mutate(
      { title: title.trim(), description: description.trim() || null, timeLimit: Number(timeLimit) || 120 },
      {
        onSuccess: ({ data }) => {
          toast.success("Avaliação criada");
          onOpenChange(false);
          reset();
          router.push(`/assessments/${data.id}`);
        },
        onError: (error) => toast.error(error.message || "Não foi possível criar a avaliação"),
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md gap-5 border-slate-200 bg-white p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-slate-900 dark:text-neutral-100">Nova avaliação</DialogTitle>
          <DialogDescription>Preencha o básico e continue para montar as perguntas.</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <Label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-neutral-300">Título da avaliação</Label>
            <Input autoFocus value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex.: Avaliação de Atendimento ao Cliente" className="h-10 rounded-md border-slate-200 bg-slate-50 shadow-none focus-visible:ring-0 focus-visible:border-theme dark:border-neutral-700 dark:bg-neutral-950" />
          </div>
          <div>
            <Label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-neutral-300">Descrição <span className="font-normal text-slate-400">(opcional)</span></Label>
            <Textarea value={description} onChange={(event) => setDescription(event.target.value)} placeholder="O que esta avaliação deve avaliar?" rows={3} className="resize-y border-slate-200 bg-slate-50 shadow-none dark:border-neutral-700 dark:bg-neutral-950" />
          </div>
          <div className="w-44">
            <Label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-neutral-300">Tempo limite (minutos)</Label>
            <Input type="number" min="1" value={timeLimit} onChange={(event) => setTimeLimit(event.target.value)} className="h-10 rounded-md border-slate-200 bg-slate-50 shadow-none focus-visible:ring-0 focus-visible:border-theme dark:border-neutral-700 dark:bg-neutral-950" />
          </div>
        </div>

        <DialogFooter>
          <Button variant="cancel" onClick={() => handleOpenChange(false)} disabled={createAssessment.isPending} className="h-9">Cancelar</Button>
          <Button onClick={handleContinue} disabled={createAssessment.isPending} className="h-9 gap-2 bg-theme text-white hover:bg-theme-hover">
            {createAssessment.isPending && <Spinner className="size-3.5" />}
            {createAssessment.isPending ? "Salvando" : "Salvar e continuar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
