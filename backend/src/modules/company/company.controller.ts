import { Request, Response } from "express";
import { z } from "zod";
import { companyService, departmentService } from "./company.service";
import logger from "../../utils/logger";
import { getErrorCode, getErrorMessage} from "../../utils/error.utils";
import { isTimeZone } from "../../shared/services/time-zone";

const upsertCompanySchema = z.object({
  name: z.string().min(1, "Informe o nome da empresa").max(255),
  email: z.string().email("E-mail inválido"),
  website: z.string().url("Endereço inválido").max(500).optional().nullable(),
  phone: z.string().max(50).optional().nullable(),
  address: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  logoUrl: z.string().url("Endereço do logotipo inválido").max(1000).optional().nullable(),
  timeZone: z
    .string()
    .max(64)
    .refine(isTimeZone, "Escolha um fuso horário da lista, como America/Sao_Paulo")
    .optional(),
});

const createDepartmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Informe o nome da filial")
    .max(255),
});

const updateDepartmentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Informe o nome da filial")
    .max(255),
});

export const getCompany = async (req: Request, res: Response) => {
  try {
    const result = await companyService.get();
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch company: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar a empresa" });
  }
};

export const getPublicCompany = async (_req: Request, res: Response) => {
  try {
    const result = await companyService.get();
    res.status(200).json({
      data: result
        ? {
            name: result.name,
            logoUrl: result.logoUrl,
            description: result.description,
            website: result.website,
          }
        : null,
    });
  } catch (error) {
    logger.error(`Failed to fetch public company: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar a empresa" });
  }
};

export const upsertCompany = async (req: Request, res: Response) => {
  try {
    const parsed = upsertCompanySchema.safeParse(req.body);
    if (!parsed.success) {
      logger.warn(`Company upsert validation failed - user ${req.user?.id}: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`);
      res.status(400).json({
        error: "Dados inválidos",
        detail: parsed.error.flatten().fieldErrors,
      });
      return;
    }
    const cleanedData = {
      ...parsed.data,
      website: parsed.data.website ?? null,
      phone: parsed.data.phone ?? null,
      address: parsed.data.address ?? null,
      description: parsed.data.description ?? null,
      logoUrl: parsed.data.logoUrl ?? null,
    };
    const result = await companyService.upsert(cleanedData);
    logger.info(`Company profile upserted: name="${result?.name}", email="${result?.email}" by user ${req.user?.id}`);
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to upsert company - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível salvar a empresa" });
  }
};

export const getDepartments = async (req: Request, res: Response) => {
  try {
    const result = await departmentService.getAll();
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch departments: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar as filiais" });
  }
};

export const createDepartment = async (req: Request, res: Response) => {
  try {
    const parsed = createDepartmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await departmentService.create(parsed.data);
    logger.info(`Department created: id=${result?.id}, name="${result?.name}" by user ${req.user?.id}`);
    res.status(201).json({ data: result });
  } catch (error) {
    if (getErrorCode(error) === "23505") {
      res.status(409).json({ error: "Já existe uma filial com esse nome" });
      return;
    }
    if (getErrorMessage(error).includes("Configure a empresa antes")) {
      res.status(400).json({ error: getErrorMessage(error) });
      return;
    }
    logger.error(`Failed to create department - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível criar a filial" });
  }
};

export const updateDepartment = async (req: Request, res: Response) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de filial inválido" });
      return;
    }

    const parsed = updateDepartmentSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const result = await departmentService.update(id, parsed.data);
    if (!result) {
      res.status(404).json({ error: "Filial não encontrada" });
      return;
    }

    logger.info(`Department updated: id=${id}, name="${result.name}" by user ${req.user?.id}`);
    res.status(200).json({ data: result });
  } catch (error) {
    if (getErrorCode(error) === "23505") {
      res.status(409).json({ error: "Já existe uma filial com esse nome" });
      return;
    }
    logger.error(`Failed to update department id=${req.params.id} - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível atualizar a filial" });
  }
};

export const deleteDepartment = async (req: Request, res: Response) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de filial inválido" });
      return;
    }

    logger.warn(`Department deletion requested: id=${id} by user ${req.user?.id}`);
    const result = await departmentService.delete(id);
    if (!result) {
      res.status(404).json({ error: "Filial não encontrada" });
      return;
    }

    logger.info(`Department deleted: id=${id}, name="${result.name}" by user ${req.user?.id}`);
    res.status(200).json({ data: result });
  } catch (error) {
    if (getErrorCode(error) === "23503") {
      res.status(409).json({
        error: "Não é possível excluir uma filial que tem vagas",
      });
      return;
    }
    logger.error(`Failed to delete department id=${req.params.id} - user ${req.user?.id}: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível excluir a filial" });
  }
};
