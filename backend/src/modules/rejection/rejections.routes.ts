import { Router } from "express";
import { requireCandidateView } from "../../middlewares/job-access.middleware";
import { requireManager } from "../../middlewares/role.middleware";
import { canViewCandidates } from "../../shared/auth/job-access";
import { z } from "zod";
import { rejectionService, RejectionError } from "./rejection.service";
import { db } from "../../db";
import { candidates } from "../../db/schema";
import { eq } from "drizzle-orm";
import logger from "../../utils/logger";
import { getErrorMessage, safeErrorMessage } from "../../utils/error.utils";

const router: Router = Router();

// ── Rejection routes ───────────────────────────────────────────────────────

const rejectSchema = z
  .object({
    reason: z.string().trim().min(1, "Informe o motivo").max(255),
    internalNote: z.string().max(2000).optional().nullable(),
    templateId: z.number().int().positive().optional().nullable(),
    emailStatus: z.enum(["not_sent", "draft", "sent"]).default("not_sent"),
  })
  .refine((value) => value.emailStatus !== "sent" || !!value.templateId, {
    path: ["templateId"],
    message: "Informe o modelo ao enviar o e-mail",
  });

const bulkRejectSchema = z.object({
  candidateIds: z
    .array(z.number().int().positive())
    .min(1, "Escolha ao menos um candidato")
    .max(200, "Reprove no máximo 200 candidatos por vez"),
  reason: z.string().trim().min(1, "Informe o motivo").max(255),
});

// POST /candidates/bulk/reject — reject several candidates with one reason, sending no email.
// Each is its own transaction, so one that cannot be rejected does not stop the rest.
router.post("/candidates/bulk/reject", requireManager, async (req, res) => {
  const parsed = bulkRejectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Dados inválidos", details: parsed.error.flatten().fieldErrors });
    return;
  }
  if (!(await canViewCandidates(req.user, parsed.data.candidateIds))) {
    res.status(403).json({ error: "Você não tem acesso a alguns destes candidatos" });
    return;
  }
  const rejected: number[] = [];
  const failed: { id: number; error: string }[] = [];
  for (const id of new Set(parsed.data.candidateIds)) {
    try {
      await rejectionService.reject(
        {
          candidateId: id,
          reason: parsed.data.reason,
          internalNote: null,
          templateId: null,
          emailStatus: "not_sent",
        },
        req.user.id,
      );
      rejected.push(id);
    } catch (error) {
      // Say why a candidate was skipped when that is expected; keep database errors out of the reply.
      if (error instanceof RejectionError) {
        failed.push({ id, error: error.message });
      } else {
        logger.error(`Bulk rejection failed for candidate ${id} - user ${req.user.id}: ${getErrorMessage(error)}`);
        failed.push({ id, error: "Não foi possível reprovar o candidato" });
      }
    }
  }
  logger.info(`Bulk rejection: rejected=${rejected.length}, failed=${failed.length} by user ${req.user.id}`);
  res.status(200).json({ data: { rejected, failed } });
});

// POST /candidates/:id/reject — reject a candidate
router.post("/candidates/:id/reject", requireManager, requireCandidateView("id"), async (req, res) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de candidato inválido" });
      return;
    }

    const parsed = rejectSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    // Look up candidate for email and context
    const [candidate] = await db
      .select()
      .from(candidates)
      .where(eq(candidates.id, id));

    if (!candidate) {
      res.status(404).json({ error: "Candidato não encontrado" });
      return;
    }

    const rejection = await rejectionService.reject(
      {
        candidateId: id,
        reason: parsed.data.reason,
        internalNote: parsed.data.internalNote ?? null,
        templateId: parsed.data.templateId ?? null,
        emailStatus: parsed.data.emailStatus,
      },
      req.user.id,
    );

    res.status(201).json({ data: rejection });
  } catch (error) {
    logger.error(`Failed to reject candidate ${req.params.id}: ${getErrorMessage(error)}`);
    res.status(400).json({ error: error instanceof RejectionError ? error.message : safeErrorMessage(error, "Não foi possível reprovar o candidato") });
  }
});

// POST /candidates/:id/unreject — restore a rejected candidate
router.post("/candidates/:id/unreject", requireManager, requireCandidateView("id"), async (req, res) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de candidato inválido" });
      return;
    }

    const result = await rejectionService.unreject(id, req.user.id);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to unreject candidate ${req.params.id}: ${getErrorMessage(error)}`);
    res.status(400).json({ error: error instanceof RejectionError ? error.message : safeErrorMessage(error, "Não foi possível desfazer a reprovação do candidato") });
  }
});

// GET /candidates/:id/rejections — get rejection history
router.get("/candidates/:id/rejections", requireCandidateView("id"), async (req, res) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de candidato inválido" });
      return;
    }

    const rejections = await rejectionService.getByCandidate(id);
    res.status(200).json({ data: rejections });
  } catch (error) {
    logger.error(`Failed to fetch rejections: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar as reprovações" });
  }
});

export default router;
