import { Request, Response } from "express";
import { z } from "zod";
import { customQuestionService } from "./custom-question.service";
import { scoringService } from "../scoring/scoring.service";
import { jobService } from "../job/job.service";
import logger from "../../utils/logger";
import { getErrorCode, getErrorMessage} from "../../utils/error.utils";

const optionSchema = z.object({
  id: z.number().int().positive().optional(),
  label: z.string().min(1, "Informe o texto da opção").max(500),
  isCorrect: z.boolean().default(false),
  // Negative points only mean something on a "tick any" (checkbox) question.
  points: z.number().int().min(-100).max(100).default(0),
  isKnockout: z.boolean().default(false),
  position: z.number().int().positive(),
});

const baseCustomQuestionSchema = z.object({
  title: z.string().min(1, "Informe o título").max(500),
  questionType: z.enum(["short_answer", "long_answer", "url", "checkbox", "radio"]),
  isRequired: z.boolean().default(false),
  position: z.number().int().positive(),
  options: z.array(optionSchema).optional(),
});

const createCustomQuestionSchema = baseCustomQuestionSchema.refine(
  (data) => {
    if (data.questionType === "checkbox" || data.questionType === "radio") {
      return data.options && data.options.length >= 2;
    }
    return true;
  },
  { message: "Perguntas de caixa de seleção e de escolha única precisam de ao menos 2 opções" },
);

const updateCustomQuestionSchema = baseCustomQuestionSchema.partial();

const attachAssessmentSchema = z.object({
  assessmentId: z.number().int().positive("Informe a avaliação"),
  triggerStageId: z.number().int().positive("Informe a etapa de disparo"),
  passMark: z.number().int().min(0).max(100).optional(),
});

/** Scores follow the options' points, so a change re-scores the job's candidates in the background. */
function rescoreJob(jobId: number) {
  void scoringService
    .recomputeJob(jobId)
    .catch((e) => logger.error(`Failed to re-score job ${jobId}: ${getErrorMessage(e)}`));
}

async function getJobOrFail(res: Response, jobId: number) {
  const job = await jobService.getById(jobId);
  if (!job) {
    res.status(404).json({ error: "Vaga não encontrada" });
    return null;
  }
  return job;
}

const questionsHandler = (forApplicant: boolean) => async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.jobId ?? "").toString());
    if (isNaN(jobId)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }

    // Staff can read the questions of a job that is not published yet.
    const job = forApplicant
      ? await jobService.getPublishedById(jobId)
      : await jobService.getById(jobId);
    if (!job) {
      res.status(404).json({ error: "Vaga não encontrada" });
      return;
    }

    const result = forApplicant
      ? await customQuestionService.getForApplicant(jobId)
      : await customQuestionService.getByJobId(jobId);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch custom questions for job id=${req.params.jobId}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar as perguntas da candidatura" });
  }
};

export const getCustomQuestions = questionsHandler(false);
/** For `/public/*`: the scoring (points, knockouts, correct answers) never reaches applicants. */
export const getPublicCustomQuestions = questionsHandler(true);

export const createCustomQuestion = async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.jobId ?? "").toString());
    if (isNaN(jobId)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }

    const job = await getJobOrFail(res, jobId);
    if (!job) return;

    const parsed = createCustomQuestionSchema.safeParse(req.body);
    if (!parsed.success) {
      logger.warn(`Custom question creation validation failed - jobId=${jobId}, user ${req.user?.id}: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`);
      res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await customQuestionService.create(jobId, parsed.data);
    rescoreJob(jobId);
    logger.info(`Custom question created: id=${result.id}, type="${result.questionType}", jobId=${jobId} by user ${req.user?.id}`);
    res.status(201).json({ data: result });
  } catch (error) {
    logger.error(`Failed to create custom question for job id=${req.params.jobId} - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível criar a pergunta da candidatura" });
  }
};

export const updateCustomQuestion = async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.jobId ?? "").toString());
    const questionId = parseInt((req.params.questionId ?? "").toString());
    if (isNaN(jobId) || isNaN(questionId)) {
      res.status(400).json({ error: "ID de vaga ou de pergunta inválido" });
      return;
    }

    const job = await getJobOrFail(res, jobId);
    if (!job) return;

    const parsed = updateCustomQuestionSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await customQuestionService.update(
      jobId,
      questionId,
      parsed.data,
    );
    if (!result) {
      res.status(404).json({ error: "Pergunta não encontrada" });
      return;
    }

    rescoreJob(jobId);
    logger.info(`Custom question updated: id=${questionId}, jobId=${jobId} by user ${req.user?.id}`);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to update custom question id=${req.params.questionId} for job id=${req.params.jobId} - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível atualizar a pergunta da candidatura" });
  }
};

export const deleteCustomQuestion = async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.jobId ?? "").toString());
    const questionId = parseInt((req.params.questionId ?? "").toString());
    if (isNaN(jobId) || isNaN(questionId)) {
      res.status(400).json({ error: "ID de vaga ou de pergunta inválido" });
      return;
    }

    const job = await getJobOrFail(res, jobId);
    if (!job) return;

    logger.warn(`Custom question deletion requested: id=${questionId}, jobId=${jobId} by user ${req.user?.id}`);
    const result = await customQuestionService.delete(jobId, questionId);
    if (!result) {
      res.status(404).json({ error: "Pergunta não encontrada" });
      return;
    }

    rescoreJob(jobId);
    logger.info(`Custom question deleted: id=${questionId}, jobId=${jobId} by user ${req.user?.id}`);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to delete custom question id=${req.params.questionId} for job id=${req.params.jobId} - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível excluir a pergunta da candidatura" });
  }
};

export const getAssessmentAttachment = async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.jobId ?? "").toString());
    if (isNaN(jobId)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }

    const job = await getJobOrFail(res, jobId);
    if (!job) return;

    const result = await customQuestionService.getAttachment(jobId);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch assessment attachment for job id=${req.params.jobId}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar o anexo da avaliação" });
  }
};

export const attachAssessment = async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.jobId ?? "").toString());
    if (isNaN(jobId)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }

    const job = await getJobOrFail(res, jobId);
    if (!job) return;

    const parsed = attachAssessmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await customQuestionService.attachAssessment(
      jobId,
      parsed.data,
    );
    void scoringService.regradeJob(jobId).catch((e) => logger.error(`Failed to regrade job ${jobId}: ${getErrorMessage(e)}`));
    logger.info(`Assessment attached to job application form: jobId=${jobId}, assessmentId=${parsed.data.assessmentId}, triggerStageId=${parsed.data.triggerStageId} by user ${req.user?.id}`);
    res.status(201).json({ data: result });
  } catch (error) {
    if (getErrorMessage(error).includes("Etapa não encontrada")) {
      res.status(400).json({ error: getErrorMessage(error) });
      return;
    }
    if (getErrorCode(error) === "23503") {
      res.status(400).json({ error: "Avaliação não encontrada" });
      return;
    }
    logger.error(`Failed to attach assessment to job id=${req.params.jobId} application form - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível anexar a avaliação" });
  }
};

export const detachAssessment = async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.jobId ?? "").toString());
    const triggerStageId = parseInt((req.params.stageId ?? "").toString());
    if (isNaN(jobId) || isNaN(triggerStageId)) {
      res.status(400).json({ error: "ID de vaga ou de etapa inválido" });
      return;
    }

    const job = await getJobOrFail(res, jobId);
    if (!job) return;

    const result = await customQuestionService.detachAssessment(
      jobId,
      triggerStageId,
    );
    if (!result) {
      res.status(404).json({ error: "Nenhuma avaliação anexada a essa etapa" });
      return;
    }

    logger.info(`Assessment detached from job application form: jobId=${jobId}, triggerStageId=${triggerStageId} by user ${req.user?.id}`);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to detach assessment from job id=${req.params.jobId} application form - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível desanexar a avaliação" });
  }
};
