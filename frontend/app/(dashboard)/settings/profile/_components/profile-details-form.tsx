"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { FormField, inputCls } from "@/components/form/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { NAME_MAX_LENGTH } from "@/lib/users/rules";

/** Users can only change their name. Email is set by a super admin */
export function ProfileDetailsForm({
  firstName,
  lastName,
  email,
}: {
  firstName: string;
  lastName: string;
  email: string | null;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [saved, setSaved] = useState({ firstName, lastName });
  const [values, setValues] = useState(saved);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const edit = (patch: Partial<typeof values>) => {
    setValues((prev) => ({ ...prev, ...patch }));
    setSaveError(null);
  };

  const firstNameError = values.firstName.trim() ? null : "Informe o seu nome.";
  const isDirty =
    values.firstName.trim() !== saved.firstName.trim() || values.lastName.trim() !== saved.lastName.trim();

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setShowErrors(true);
    if (firstNameError) return;

    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/users/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const body = (await res.json().catch(() => ({}))) as {
        data?: { firstName: string; lastName: string };
        error?: string;
      };
      if (!res.ok || !body.data) throw new Error(body.error ?? "Não foi possível salvar seus dados.");

      setSaved(body.data);
      setValues(body.data);
      setShowErrors(false);
      toast.success("Seus dados foram salvos.");
      // Name is also shown in the header
      await queryClient.invalidateQueries({ queryKey: ["me"] });
      router.refresh();
    } catch (error) {
      const message = error instanceof Error ? error.message : "Não foi possível salvar seus dados.";
      setSaveError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="profile-details-heading"
      className="overflow-hidden rounded-lg border border-slate-300 bg-white dark:border-neutral-700 dark:bg-neutral-900"
    >
      <div className="border-b border-slate-300 px-6 py-5 dark:border-neutral-700">
        <h2 id="profile-details-heading" className="text-base font-semibold text-slate-900 dark:text-neutral-100">
          Dados pessoais
        </h2>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-neutral-400">
          Seu nome como a sua equipe o vê, em candidatos, entrevistas e mensagens.
        </p>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="grid gap-5 px-6 py-6 sm:grid-cols-2">
          <FormField
            label="Nome"
            htmlFor="profile-first-name"
            required
            error={showErrors ? firstNameError : null}
          >
            <Input
              id="profile-first-name"
              autoComplete="given-name"
              maxLength={NAME_MAX_LENGTH}
              value={values.firstName}
              onChange={(e) => edit({ firstName: e.target.value })}
              className={inputCls}
            />
          </FormField>
          <FormField label="Sobrenome" htmlFor="profile-last-name">
            <Input
              id="profile-last-name"
              autoComplete="family-name"
              maxLength={NAME_MAX_LENGTH}
              value={values.lastName}
              onChange={(e) => edit({ lastName: e.target.value })}
              className={inputCls}
            />
          </FormField>
          <FormField
            label="E-mail"
            htmlFor="profile-email"
            hint="Você entra com este endereço. Um administrador pode alterá-lo em Configurações > Usuários."
            className="sm:col-span-2"
          >
            <Input
              id="profile-email"
              type="email"
              value={email ?? ""}
              readOnly
              aria-readonly
              className={`${inputCls} cursor-not-allowed text-slate-500 dark:text-neutral-400`}
            />
          </FormField>

          {saveError && (
            <p role="alert" className="text-sm text-red-600 sm:col-span-2 dark:text-red-400">
              {saveError}
            </p>
          )}
        </div>

        <footer className="flex items-center justify-end gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5 dark:border-neutral-800 dark:bg-neutral-950/50">
          <Button
            type="button"
            variant="cancel"
            onClick={() => {
              setValues(saved);
              setShowErrors(false);
              setSaveError(null);
            }}
            disabled={!isDirty || saving}
            className="h-9 px-4 text-sm"
          >
            Descartar
          </Button>
          <Button
            type="submit"
            disabled={!isDirty || saving}
            className="h-9 gap-2 border-none bg-theme px-4 text-sm font-semibold text-white hover:bg-theme-hover"
          >
            {saving && <Spinner className="size-3.5" />}
            {saving ? "Salvando…" : "Salvar alterações"}
          </Button>
        </footer>
      </form>
    </section>
  );
}
