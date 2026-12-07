"use client";

import { useState } from "react";
import Link from "next/link";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon, MailSend01Icon } from "@hugeicons/core-free-icons";
import { authClient } from "@/lib/auth/client";
import { isRateLimited, signInErrorMessage } from "@/lib/auth/errors";
import { AuthShell } from "../_components/auth-shell";
import { authInputClass } from "@/components/auth/input-class";
import { FormAlert } from "@/components/auth/form-alert";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";

function BackToSignIn() {
  return (
    <Link
      href="/login"
      className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <HugeiconsIcon icon={ArrowLeft01Icon} className="size-4" strokeWidth={2} />
      Voltar para o login
    </Link>
  );
}

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: "/reset-password",
      });

      // Only show rate limit errors so we don't reveal if the email exists
      if (isRateLimited(result.error)) {
        setError(signInErrorMessage(result.error));
      } else {
        setSent(true);
      }
    } catch {
      setError("Não foi possível conectar ao servidor. Tente novamente.");
    } finally {
      setSubmitting(false);
    }
  };

  if (sent) {
    return (
      <AuthShell
        title="Verifique seu e-mail"
        description="Se existir uma conta com esse e-mail, enviamos um link para redefinir sua senha. O link expira em 24 horas."
      >
        <div className="flex flex-col items-start gap-6">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-foreground">
            <HugeiconsIcon
              icon={MailSend01Icon}
              className="size-6"
              strokeWidth={1.75}
            />
          </span>
          <BackToSignIn />
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Esqueceu sua senha?"
      description="Informe seu e-mail e enviaremos um link para redefini-la."
    >
      <form onSubmit={handleSubmit}>
        <FieldGroup>
          <FormAlert message={error} />

          <Field>
            <FieldLabel htmlFor="email">E-mail</FieldLabel>
            <Input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              autoFocus
              required
              placeholder="voce@empresa.com.br"
              className={authInputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
            />
          </Field>

          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={submitting}
          >
            {submitting ? <Spinner /> : null}
            Enviar link de redefinição
          </Button>

          <BackToSignIn />
        </FieldGroup>
      </form>
    </AuthShell>
  );
}
