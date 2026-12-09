import { Request, Response } from "express";
import { z } from "zod";
import logger from "../../utils/logger";
import { getErrorMessage } from "../../utils/error.utils";
import { parseRoomId } from "../../shared/auth/job-access";
import {
  CandidateNotFoundError,
  EmailNotResendableError,
  candidateEmailService,
} from "./candidate-email.service";

const sendSchema = z.object({
  subject: z.string().trim().min(1, "Informe o assunto").max(200),
  body: z.string().trim().min(1, "Escreva a mensagem").max(10000),
  // A single plain address; zod's email check rejects names, commas and line breaks.
  replyTo: z.string().trim().email("Informe um e-mail de resposta válido").max(255).optional(),
});

export const sendCandidateEmail = async (req: Request, res: Response) => {
  const candidateId = parseRoomId(req.params.candidateId);
  if (candidateId === null) {
    res.status(400).json({ error: "ID de candidato inválido" });
    return;
  }

  const parsed = sendSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "Dados inválidos",
      details: parsed.error.flatten().fieldErrors,
    });
    return;
  }

  try {
    const email = await candidateEmailService.send({
      candidateId,
      subject: parsed.data.subject,
      body: parsed.data.body,
      sentBy: req.user.id,
      replyTo: parsed.data.replyTo ?? null,
    });
    logger.info(`Email sent to candidate ${candidateId} by user ${req.user.id}`);
    res.status(201).json({ data: email });
  } catch (error) {
    if (error instanceof CandidateNotFoundError) {
      res.status(404).json({ error: "Candidato não encontrado" });
      return;
    }
    logger.error(
      `Failed to email candidate ${candidateId} - user ${req.user.id}: ${getErrorMessage(error)}`,
    );
    res.status(502).json({ error: "Não foi possível enviar o e-mail. Tente novamente." });
  }
};

export const resendCandidateEmail = async (req: Request, res: Response) => {
  const candidateId = parseRoomId(req.params.candidateId);
  const emailId = parseRoomId(req.params.emailId);
  if (candidateId === null || emailId === null) {
    res.status(400).json({ error: "ID inválido" });
    return;
  }

  try {
    await candidateEmailService.resend(candidateId, emailId);
    logger.info(`Email ${emailId} resent to candidate ${candidateId} by user ${req.user.id}`);
    res.status(200).json({ data: { id: emailId } });
  } catch (error) {
    if (error instanceof EmailNotResendableError) {
      res.status(409).json({ error: error.message });
      return;
    }
    logger.error(`Failed to resend email ${emailId} to candidate ${candidateId}: ${getErrorMessage(error)}`);
    res.status(502).json({ error: "O e-mail ainda não foi entregue. Tente novamente mais tarde." });
  }
};

export const getCandidateEmails = async (req: Request, res: Response) => {
  const candidateId = parseRoomId(req.params.candidateId);
  if (candidateId === null) {
    res.status(400).json({ error: "ID de candidato inválido" });
    return;
  }

  try {
    res.status(200).json({ data: await candidateEmailService.listByCandidate(candidateId) });
  } catch (error) {
    logger.error(`Failed to load emails for candidate ${candidateId}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar os e-mails" });
  }
};
