import Link from "next/link";
import { NotFoundState } from "@/components/not-found-state";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <NotFoundState
      fullPage
      title="Página não encontrada"
      description="Esta página não existe, ou o link está desatualizado ou foi digitado errado."
    >
      <Button size="lg" render={<Link href="/" />}>
        Ir para o painel
      </Button>
      <Button size="lg" variant="cancel" render={<Link href="/careers" />}>
        Ver vagas abertas
      </Button>
    </NotFoundState>
  );
}
