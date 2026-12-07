"use client";

import Link from "next/link";
import { DashboardMainLoading } from "@/components/dashboard-main-loading";
import { NotFoundState } from "@/components/not-found-state";
import { Button } from "@/components/ui/button";
import { useAssignment } from "@/hooks/queries/use-assignments";
import { AssignmentFormPage } from "../../_components/assignments/assignment-form-page";

export function EditAssignmentClient({ id }: { id: number }) {
  const { data, isLoading } = useAssignment(id);

  if (isLoading) return <DashboardMainLoading />;
  if (!data?.data) {
    return (
      <NotFoundState title="Atividade não encontrada" description="Ela pode ter sido excluída ou o link pode estar errado.">
        <Button size="lg" render={<Link href="/assessments?tab=assignments" />}>
          Voltar para atividades
        </Button>
      </NotFoundState>
    );
  }
  return <AssignmentFormPage assignment={data.data} />;
}
