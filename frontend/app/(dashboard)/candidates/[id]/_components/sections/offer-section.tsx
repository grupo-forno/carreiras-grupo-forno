"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import {
  ConfirmDeleteDialog,
  ConfirmDeleteName,
} from "@/components/ui/confirm-delete-dialog";
import {
  useCreateOffer,
  useMarkOfferAsHired,
  useSendOffer,
  useUpdateOffer,
} from "@/hooks/queries/use-offers";
import {
  OFFER_FIELD_LABELS,
  formValuesToPayload,
  getMissingFields,
  offerToFormValues,
  type OfferFormValues,
} from "../../_lib/offer-utils";
import { OfferDetails } from "../offer/offer-details";
import { OfferEditForm } from "../offer/offer-edit-form";
import { OfferEmptyState } from "../offer/offer-empty-state";
import type { CandidateDetail, Offer, PipelineStage, Template } from "@/types";

interface OfferSectionProps {
  candidate: CandidateDetail;
  candidateId: number;
  offer: Offer | null;
  pipelineStages: PipelineStage[];
  emailTemplates: Template[];
  jobId: number;
}

interface PendingSend {
  values: OfferFormValues;
  /** Sending the saved offer as is */
  skipUpdate: boolean;
}

export function OfferSection({
  candidate,
  candidateId,
  offer,
  pipelineStages,
  emailTemplates,
  jobId,
}: OfferSectionProps) {
  const queryClient = useQueryClient();
  const createOffer = useCreateOffer();
  const updateOffer = useUpdateOffer();
  const sendOffer = useSendOffer();
  const markHired = useMarkOfferAsHired();

  const [isEditing, setIsEditing] = useState(false);
  const [showErrorsOnOpen, setShowErrorsOnOpen] = useState(false);
  const [pendingSend, setPendingSend] = useState<PendingSend | null>(null);
  const [confirmHire, setConfirmHire] = useState(false);

  const candidateName = `${candidate.firstName} ${candidate.lastName}`.trim();
  const currentStage = pipelineStages.find((s) => s.id === candidate.currentStageId);
  const canCreate = currentStage?.stageType === "offer";

  const refreshCandidate = () =>
    queryClient.invalidateQueries({ queryKey: ["candidates", candidateId] });

  const handleCreate = () =>
    createOffer.mutate(
      { candidateId, jobId },
      {
        onSuccess: () => {
          refreshCandidate();
          toast.success("Rascunho de proposta criado");
        },
        onError: () => toast.error("Falha ao criar a proposta"),
      },
    );

  const handleSave = (values: OfferFormValues) => {
    if (!offer) return;
    updateOffer.mutate(
      { offerId: offer.id, data: formValuesToPayload(values) },
      {
        onSuccess: () => {
          toast.success("Proposta salva");
          setIsEditing(false);
        },
        onError: (error) => toast.error(error.message || "Falha ao salvar a proposta"),
      },
    );
  };

  // Check the saved offer is complete
  const handleSendFromSummary = () => {
    if (!offer) return;
    const values = offerToFormValues(offer);
    const missing = getMissingFields(values);
    if (missing.length > 0) {
      toast.error(
        `Preencha ${missing.map((k) => OFFER_FIELD_LABELS[k].toLowerCase()).join(", ")} antes de enviar.`,
      );
      setShowErrorsOnOpen(true);
      setIsEditing(true);
      return;
    }
    setPendingSend({ values, skipUpdate: true });
  };

  const handleConfirmSend = () => {
    if (!offer || !pendingSend) return;

    const send = () =>
      sendOffer.mutate(offer.id, {
        onSuccess: () => {
          toast.success("Proposta enviada ao candidato");
          setPendingSend(null);
          setIsEditing(false);
        },
        onError: (error) => toast.error(error.message || "Falha ao enviar a proposta"),
      });

    if (pendingSend.skipUpdate) {
      send();
      return;
    }
    updateOffer.mutate(
      { offerId: offer.id, data: formValuesToPayload(pendingSend.values) },
      {
        onSuccess: send,
        onError: (error) => {
          toast.error(error.message || "Falha ao atualizar a proposta");
          setPendingSend(null);
        },
      },
    );
  };

  const handleConfirmHire = () => {
    if (!offer) return;
    markHired.mutate(offer.id, {
      onSuccess: () => {
        toast.success("Candidato marcado como contratado");
        setConfirmHire(false);
      },
      onError: (error) => toast.error(error.message || "Falha ao marcar como contratado"),
    });
  };

  const isSendPending = updateOffer.isPending || sendOffer.isPending;

  return (
    <div className="p-5 sm:p-6">
      <div className="mb-6">
        <h3 className="text-sm font-bold text-slate-900 dark:text-neutral-100">
          Detalhes da proposta
        </h3>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-neutral-400">
          Remuneração e carta-proposta
        </p>
      </div>

      {!offer ? (
        <OfferEmptyState
          candidateName={candidate.firstName}
          canCreate={canCreate}
          isCreating={createOffer.isPending}
          onCreate={handleCreate}
        />
      ) : isEditing ? (
        <OfferEditForm
          key={offer.id}
          offer={offer}
          candidateId={candidateId}
          candidateName={candidateName}
          initialValues={offerToFormValues(offer)}
          emailTemplates={emailTemplates}
          showErrorsInitially={showErrorsOnOpen}
          isSaving={updateOffer.isPending}
          isSending={isSendPending && pendingSend !== null}
          onCancel={() => {
            setIsEditing(false);
            setShowErrorsOnOpen(false);
          }}
          onSave={handleSave}
          onSend={(values) => setPendingSend({ values, skipUpdate: false })}
        />
      ) : (
        <OfferDetails
          offer={offer}
          candidateName={candidateName}
          isHired={candidate.status === "hired"}
          isSending={sendOffer.isPending}
          isMarkingHired={markHired.isPending}
          onEdit={() => {
            setShowErrorsOnOpen(false);
            setIsEditing(true);
          }}
          onSend={handleSendFromSummary}
          onMarkHired={() => setConfirmHire(true)}
        />
      )}

      <ConfirmDeleteDialog
        open={pendingSend !== null}
        title="Enviar esta proposta?"
        description={
          <>
            <ConfirmDeleteName>{candidateName}</ConfirmDeleteName> receberá
            a proposta por e-mail em {candidate.email}. Não é possível desfazer o envio.
          </>
        }
        confirmLabel="Enviar proposta"
        pendingLabel="Enviando"
        confirmClassName="bg-theme hover:bg-theme-hover"
        isPending={isSendPending}
        onClose={() => setPendingSend(null)}
        onConfirm={handleConfirmSend}
      />

      <ConfirmDeleteDialog
        open={confirmHire}
        title="Marcar como contratado?"
        description={
          <>
            <ConfirmDeleteName>{candidateName}</ConfirmDeleteName> será
            marcado como contratado. A proposta foi aceita.
          </>
        }
        confirmLabel="Marcar como contratado"
        pendingLabel="Marcando"
        confirmClassName="bg-emerald-600 hover:bg-emerald-700"
        isPending={markHired.isPending}
        onClose={() => setConfirmHire(false)}
        onConfirm={handleConfirmHire}
      />
    </div>
  );
}
