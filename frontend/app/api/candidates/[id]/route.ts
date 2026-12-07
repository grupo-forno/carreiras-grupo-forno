import { serverApiUrl } from "@/lib/api-url";
import { NextResponse } from "next/server";
import { getApiToken } from "@/lib/auth/session";


export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> | { id: string } },
) {
  try {
    const { id } = await Promise.resolve(context.params);
    if (!id) {
      return NextResponse.json(
        { error: "O ID do candidato é obrigatório" },
        { status: 400 },
      );
    }

    const token = await getApiToken();
    if (!token) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const formData = await req.formData();

    const res = await fetch(`${serverApiUrl()}/api/candidates/${id}`, {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const json = await res.json().catch(() => ({ error: "Falha na requisição" }));
    return NextResponse.json(json, { status: res.status });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Não foi possível atualizar o candidato";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
