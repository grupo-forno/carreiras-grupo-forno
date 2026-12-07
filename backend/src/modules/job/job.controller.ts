import { Request, Response } from "express";
import { z } from "zod";
import { jobService } from "./job.service";
import { cleanObject as clean, asEnum } from "../../utils/object.utils";
import logger from "../../utils/logger";
import { getErrorCode, getErrorMessage} from "../../utils/error.utils";
import { jobs } from "../../db/schema";
import { scoringService } from "../scoring/scoring.service";
import { canViewJob, canViewJobs, teamScope } from "../../shared/auth/job-access";
import { sanitizeJobDescription } from "./job-description";

const employmentTypeEnum = z.enum([
  "full_time",
  "part_time",
  "contract",
  "internship",
  "freelance",
]);

const payFrequencyEnum = z.enum([
  "hourly",
  "daily",
  "weekly",
  "monthly",
  "yearly",
]);

const weight = z.number().int().min(0).max(100);
const scoreWeightsShape = {
  scoreWeightQuestions: weight.optional(),
  scoreWeightAssessment: weight.optional(),
  scoreWeightRating: weight.optional(),
  scoreWeightInterview: weight.optional(),
};
/** Weights come as a set: all four or none, and not all zero. */
const weightsValid = (d: Partial<Record<keyof typeof scoreWeightsShape, number | undefined>>) => {
  const values = Object.keys(scoreWeightsShape).map((k) => d[k as keyof typeof scoreWeightsShape]);
  if (values.every((v) => v === undefined)) return true;
  return values.every((v) => v !== undefined) && values.some((v) => (v ?? 0) > 0);
};

const createJobSchema = z
  .object({
    title: z.string().min(1, "Informe o título").max(255),
    departmentId: z.number().int().positive("Informe a filial"),
    employmentType: employmentTypeEnum,
    location: z.string().max(255).optional().nullable(),
    description: z.string().optional().nullable(),
    skills: z.array(z.string().min(1).max(100)).optional(),
    salaryType: z.enum(["fixed", "range"]).optional().nullable(),
    currency: z.string().length(3).optional().nullable(),
    payFrequency: payFrequencyEnum.optional().nullable(),
    salaryFixed: z.number().positive().optional().nullable(),
    salaryMin: z.number().positive().optional().nullable(),
    salaryMax: z.number().positive().optional().nullable(),
    status: z
      .enum(["draft", "inactive", "published", "closed", "archived"])
      .optional(),
    ...scoreWeightsShape,
  })
  .refine(weightsValid, { message: "Envie os quatro pesos da pontuação, com ao menos um acima de 0" })
  .refine(
    (data) => {
      if (data.salaryType && (!data.currency || !data.payFrequency))
        return false;
      if (data.salaryType === "range" && (!data.salaryMin || !data.salaryMax))
        return false;
      if (data.salaryType === "fixed" && !data.salaryFixed) return false;
      if (data.salaryMin && data.salaryMax && data.salaryMax < data.salaryMin)
        return false;
      return true;
    },
    {
      message: "Configuração de salário inválida",
    },
  );

const updateJobSchema = z
  .object({
  ...scoreWeightsShape,
  title: z.union([z.string().min(1).max(255), z.undefined()]).optional(),
  departmentId: z
    .union([z.number().int().positive(), z.undefined()])
    .optional(),
  employmentType: employmentTypeEnum.optional(),
  location: z.union([z.string().max(255), z.null(), z.undefined()]).optional(),
  description: z.union([z.string(), z.null(), z.undefined()]).optional(),
  skills: z.array(z.string().min(1).max(100)).optional(),
  salaryType: z.enum(["fixed", "range"]).optional().nullable(),
  currency: z.string().length(3).optional().nullable(),
  payFrequency: payFrequencyEnum.optional().nullable(),
  salaryFixed: z.number().positive().optional().nullable(),
  salaryMin: z.number().positive().optional().nullable(),
  salaryMax: z.number().positive().optional().nullable(),
  status: z
    .enum(["draft", "inactive", "published", "closed", "archived"])
    .optional(),
  })
  .refine(weightsValid, { message: "Envie os quatro pesos da pontuação, com ao menos um acima de 0" });

export const listPublishedCareersJobs = async (
  _req: Request,
  res: Response,
) => {
  try {
    const result = await jobService.listPublishedForCareers();
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch published careers jobs: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar as vagas" });
  }
};

export const getAllJobs = async (req: Request, res: Response) => {
  try {
    const { page, limit, search, status, departmentId } = req.query;
    const teamUserId = teamScope(req.user);

    if (page !== undefined) {
      const result = await jobService.getPaginated({
        page: parseInt(page as string) || 1,
        limit: parseInt((limit as string) ?? "15") || 15,
        search: (search as string) || undefined,
        status: asEnum(status, jobs.status.enumValues),
        departmentId: departmentId ? parseInt(departmentId as string) : undefined,
        userId: teamUserId,
      });
      res.status(200).json({
        data: result.rows,
        pagination: { total: result.total, page: result.page, limit: result.limit, totalPages: result.totalPages },
      });
      return;
    }

    const result = await jobService.getAll(teamUserId);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch all jobs: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar as vagas" });
  }
};

const bulkDeleteJobsSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1),
});

const deleteSummarySchema = z.array(z.number().int().positive()).min(1).max(200);

export const getJobDeleteSummary = async (req: Request, res: Response) => {
  try {
    const parsed = deleteSummarySchema.safeParse(String(req.query.ids ?? "").split(",").map(Number));
    if (!parsed.success) {
      res.status(400).json({ error: "Dados inválidos" });
      return;
    }
    if (!(await canViewJobs(req.user, parsed.data))) {
      res.status(403).json({ error: "Você só pode excluir vagas em que está na equipe de contratação" });
      return;
    }
    res.status(200).json({ data: await jobService.getDeleteSummary(parsed.data) });
  } catch (error) {
    logger.error(`Failed to fetch job delete summary - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível contar o que a exclusão removeria" });
  }
};

export const bulkDeleteJobs = async (req: Request, res: Response) => {
  try {
    const parsed = bulkDeleteJobsSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: "Dados inválidos", details: parsed.error.flatten().fieldErrors });
      return;
    }
    if (!(await canViewJobs(req.user, parsed.data.ids))) {
      logger.warn(`[access] user ${req.user.id} denied bulk deleting jobs ${parsed.data.ids.join(",")}`);
      res.status(403).json({ error: "Você só pode excluir vagas em que está na equipe de contratação" });
      return;
    }
    logger.warn(`Bulk job deletion requested: ids=${parsed.data.ids.join(",")} by user ${req.user?.id}`);
    const deleted = await jobService.deleteMany(parsed.data.ids);
    res.status(200).json({ data: deleted, count: deleted.length });
  } catch (error) {
    logger.error(`Failed to bulk delete jobs - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível excluir as vagas" });
  }
};

export const getJobById = async (req: Request, res: Response) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }

    const result = await jobService.getById(id);
    if (!result) {
      res.status(404).json({ error: "Vaga não encontrada" });
      return;
    }

    if (!(await canViewJob(req.user, id))) {
      res.status(403).json({ error: "Acesso restrito às vagas em que você atua" });
      return;
    }

    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch job id=${req.params.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar a vaga" });
  }
};

export const getPublicJobById = async (req: Request, res: Response) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }

    const result = await jobService.getPublishedById(id);
    if (!result) {
      res.status(404).json({ error: "Vaga não encontrada" });
      return;
    }

    // Named one by one, so a column added to jobs later is not public until someone decides it is.
    res.status(200).json({
      data: {
        id: result.id,
        slug: result.slug,
        title: result.title,
        departmentId: result.departmentId,
        employmentType: result.employmentType,
        location: result.location,
        // Cleaned again on the way out. The careers page puts this straight into its HTML, so a
        // description saved before cleaning existed (or written into the database directly)
        // still cannot carry a script to the public.
        description: sanitizeJobDescription(result.description),
        salaryType: result.salaryType,
        currency: result.currency,
        payFrequency: result.payFrequency,
        salaryFixed: result.salaryFixed,
        salaryMin: result.salaryMin,
        salaryMax: result.salaryMax,
        status: result.status,
        skills: result.skills,
        createdAt: result.createdAt,
        updatedAt: result.updatedAt,
      },
    });
  } catch (error) {
    logger.error(`Failed to fetch public job id=${req.params.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar a vaga" });
  }
};

export const getJobBySlug = async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;
    if (typeof slug !== "string" || !slug) {
      res.status(400).json({ error: "Endereço da vaga inválido" });
      return;
    }
    const result = await jobService.getBySlug(slug);
    if (!result) {
      res.status(404).json({ error: "Vaga não encontrada" });
      return;
    }
    if (!(await canViewJob(req.user, result.id))) {
      res.status(403).json({ error: "Acesso restrito às vagas em que você atua" });
      return;
    }
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch job by slug="${req.params.slug}": ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar a vaga" });
  }
};

export const createJob = async (req: Request, res: Response) => {
  try {
    const parsed = createJobSchema.safeParse(req.body);
    if (!parsed.success) {
      logger.warn(`Job creation validation failed - user ${req.user?.id}: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`);
      res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const data = {
      ...parsed.data,
      createdBy: req.user.id,
      location: parsed.data.location ?? null,
      description: parsed.data.description ?? null,
      skills: parsed.data.skills ?? [],
      salaryType: parsed.data.salaryType ?? null,
      currency: parsed.data.currency ?? null,
      payFrequency: parsed.data.payFrequency ?? null,
      salaryFixed: parsed.data.salaryFixed ?? null,
      salaryMin: parsed.data.salaryMin ?? null,
      salaryMax: parsed.data.salaryMax ?? null,
      status: parsed.data.status ?? "draft",
    };
    const result = await jobService.create(data);
    logger.info(`Job created: id=${result.id}, title="${result.title}", status=${result.status}, createdBy=${req.user.id}`);
    res.status(201).json({ data: result });
  } catch (error) {
    if (getErrorCode(error) === "23503") {
      res.status(400).json({ error: "Filial não encontrada" });
      return;
    }
    logger.error(`Failed to create job - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível criar a vaga" });
  }
};

export const updateJob = async (req: Request, res: Response) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }

    const parsed = updateJobSchema.safeParse(req.body);
    if (!parsed.success) {
      logger.warn(`Job update validation failed - id=${id}, user ${req.user?.id}: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`);
      res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const filteredData = clean(parsed.data);
    const result = await jobService.update(id, filteredData);
    if (!result) {
      res.status(404).json({ error: "Vaga não encontrada" });
      return;
    }

    if (Object.keys(scoreWeightsShape).some((k) => k in filteredData)) {
      void scoringService
        .recomputeJob(id)
        .catch((e) => logger.error(`Failed to re-score job ${id}: ${getErrorMessage(e)}`));
    }

    logger.info(`Job updated: id=${id}, status=${result.status}, updatedBy=${req.user?.id}`);
    res.status(200).json({ data: result });
  } catch (error) {
    if (getErrorCode(error) === "23503") {
      res.status(400).json({ error: "Filial não encontrada" });
      return;
    }
    logger.error(`Failed to update job id=${req.params.id} - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível atualizar a vaga" });
  }
};

export const deleteJob = async (req: Request, res: Response) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }

    logger.warn(`Job deletion requested: id=${id} by user ${req.user?.id}`);
    const result = await jobService.delete(id);
    if (!result) {
      res.status(404).json({ error: "Vaga não encontrada" });
      return;
    }

    logger.info(`Job deleted: id=${id}, title="${result.title}" by user ${req.user?.id}`);
    res.status(200).json({ data: result });
  } catch (error) {
    if (getErrorCode(error) === "23503") {
      res.status(409).json({
        error:
          "Cannot delete a job that has candidates. Close or archive it instead.",
      });
      return;
    }
    logger.error(`Failed to delete job id=${req.params.id} - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível excluir a vaga" });
  }
};

export const getAssessments = async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.id ?? "").toString());
    if (isNaN(jobId)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }
    const result = await jobService.getAssessments(jobId);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch assessments for job id=${req.params.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar as avaliações da vaga" });
  }
};

const clampPercent = (v: unknown) => Math.min(100, Math.max(0, Math.round(Number(v)) || 0));

export const updateAssessmentPassMark = async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.id ?? "").toString());
    const attachmentId = parseInt((req.params.attachmentId ?? "").toString());
    const parsed = z.object({ passMark: z.number().int().min(0).max(100) }).safeParse(req.body);
    if (isNaN(jobId) || isNaN(attachmentId) || !parsed.success) {
      res.status(400).json({ error: "Informe uma nota de corte entre 0 e 100" });
      return;
    }
    const result = await jobService.updateAttachmentPassMark(jobId, attachmentId, parsed.data.passMark);
    if (!result) {
      res.status(404).json({ error: "Anexo não encontrado" });
      return;
    }
    void scoringService.regradeJob(jobId).catch((e) => logger.error(`Failed to regrade job ${jobId}: ${getErrorMessage(e)}`));
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to update pass mark - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível atualizar a nota de corte" });
  }
};

export const attachAssessment = async (req: Request, res: Response) => {
  try {
    const jobId = parseInt((req.params.id ?? "").toString());
    if (isNaN(jobId)) {
      res.status(400).json({ error: "ID de vaga inválido" });
      return;
    }

    const { assessmentId, triggerStageId, passMark } = req.body;
    if (!assessmentId || !triggerStageId) {
      res
        .status(400)
        .json({ error: "Informe a avaliação e a etapa de disparo" });
      return;
    }

    const result = await jobService.attachAssessment({
      jobId,
      assessmentId: parseInt(assessmentId),
      triggerStageId: parseInt(triggerStageId),
      ...(passMark !== undefined && { passMark: clampPercent(passMark) }),
    });

    logger.info(`Assessment attached to job: jobId=${jobId}, assessmentId=${assessmentId}, triggerStageId=${triggerStageId} by user ${req.user?.id}`);
    res.status(201).json({ data: result });
  } catch (error) {
    if (getErrorCode(error) === "23505") {
      res.status(409).json({
        error: "Já há uma avaliação anexada a esta etapa nesta vaga",
      });
      return;
    }
    logger.error(`Failed to attach assessment to job id=${req.params.id} - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível anexar a avaliação" });
  }
};

export const detachAssessment = async (req: Request, res: Response) => {
  try {
    const attachmentId = parseInt((req.params.attachmentId ?? "").toString());
    if (isNaN(attachmentId)) {
      res.status(400).json({ error: "ID de anexo inválido" });
      return;
    }
    const result = await jobService.detachAssessment(attachmentId);
    if (!result) {
      res.status(404).json({ error: "Anexo não encontrado" });
      return;
    }
    logger.info(`Assessment detached: attachmentId=${attachmentId} by user ${req.user?.id}`);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to detach assessment attachmentId=${req.params.attachmentId} - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível desanexar a avaliação" });
  }
};
