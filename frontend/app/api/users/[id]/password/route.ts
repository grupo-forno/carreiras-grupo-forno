import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/server";
import { PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } from "@/lib/auth/errors";
import { isValidPassword } from "@/lib/users/rules";
import {
  badRequest,
  errorResponse,
  getUser,
  parseUserId,
  requireSuperAdmin,
} from "@/lib/users/admin";

const ROUTE_LOG = "[API /users/[id]/password]";

// Super admin sets the password
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  try {
    await requireSuperAdmin();
    const userId = parseUserId(id);
    if (userId === null) return badRequest("ID de usuário inválido");

    const body = (await req.json().catch(() => null)) as {
      password?: unknown;
    } | null;
    if (!isValidPassword(body?.password)) {
      return badRequest(
        `A senha deve ter entre ${PASSWORD_MIN_LENGTH} e ${PASSWORD_MAX_LENGTH} caracteres.`,
      );
    }

    // 404 for missing or deactivated users
    const target = await getUser(userId);
    if (!target.isActive) return badRequest("Este usuário está desativado.", 409);

    const requestHeaders = await headers();
    await auth.api.setUserPassword({
      body: { userId: String(userId), newPassword: body.password },
      headers: requestHeaders,
    });

    // Sign out old sessions
    await auth.api.revokeUserSessions({
      body: { userId: String(userId) },
      headers: requestHeaders,
    });

    console.log(`${ROUTE_LOG} password set for user ${userId}`);
    return NextResponse.json({ success: true });
  } catch (e: unknown) {
    return errorResponse(`${ROUTE_LOG} POST (id=${id})`, e);
  }
}
