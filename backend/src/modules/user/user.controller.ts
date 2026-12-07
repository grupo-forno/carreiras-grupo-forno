import { Request, Response } from "express";
import { z } from "zod";
import { userService } from "./user.service";
import logger from "../../utils/logger";
import { getErrorMessage } from "../../utils/error.utils";

const updateUserSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  avatarUrl: z
    .string()
    .url("Endereço da foto inválido")
    .max(1000)
    .optional()
    .nullable(),
  isActive: z.boolean().optional(),
});

export const getCurrentUser = async (req: Request, res: Response) => {
  res.status(200).json({ data: req.user });
};

export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const result = await userService.getAll();
    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch users: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar os usuários" });
  }
};

export const getUserById = async (req: Request, res: Response) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de usuário inválido" });
      return;
    }

    const result = await userService.getById(id);
    if (!result) {
      res.status(404).json({ error: "Usuário não encontrado" });
      return;
    }

    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`Failed to fetch user: ${getErrorMessage(error)}`);
    res.status(500).json({ error: "Não foi possível carregar o usuário" });
  }
};

export const updateUser = async (req: Request, res: Response) => {
  try {
    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de usuário inválido" });
      return;
    }

    const isSelf = req.user.id === id;
    const isSuperAdmin = req.user.role === "super_admin";

    if (!isSelf && !isSuperAdmin) {
      res.status(403).json({ error: "Só um administrador pode editar outros usuários" });
      return;
    }

    const parsed = updateUserSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "Dados inválidos",
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    if (parsed.data.isActive !== undefined && !isSuperAdmin) {
      res
        .status(403)
        .json({ error: "Só um administrador pode alterar o status da conta" });
      return;
    }

    const result = await userService.update(id, parsed.data);

    if (!result) {
      res.status(404).json({ error: "Usuário não encontrado" });
      return;
    }

    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`[updateUser] error:`, error);
    res.status(500).json({ error: "Não foi possível atualizar o usuário" });
  }
};

export const deactivateUser = async (req: Request, res: Response) => {
  try {
    if (req.user.role !== "super_admin") {
      res.status(403).json({ error: "Só um administrador pode remover usuários" });
      return;
    }

    const id = parseInt((req.params.id ?? "").toString());
    if (isNaN(id)) {
      res.status(400).json({ error: "ID de usuário inválido" });
      return;
    }

    if (req.user.id === id) {
      res.status(400).json({ error: "Você não pode remover a sua própria conta" });
      return;
    }

    const result = await userService.deactivate(id);
    if (!result) {
      res.status(404).json({ error: "Usuário não encontrado" });
      return;
    }

    res.status(200).json({ data: result });
  } catch (error) {
    logger.error(`[deactivateUser] error:`, error);
    res.status(500).json({ error: "Não foi possível remover o usuário" });
  }
};
