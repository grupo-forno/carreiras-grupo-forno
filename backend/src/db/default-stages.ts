import type { pipelineStageTemplates } from "./schema";

/** The pipeline every new job starts with. Written by seed.ts, and by setup.ts when there are none. */
export const DEFAULT_STAGES: Array<typeof pipelineStageTemplates.$inferInsert> = [
  {
    name: "Triagem",
    position: 1,
    stageType: "screening",
    isDeletable: false,
  },
  {
    name: "Aprovado na triagem",
    position: 2,
    stageType: "screening",
    isDeletable: false,
  },
  {
    name: "Reprovado na triagem",
    position: 3,
    stageType: "screening",
    isDeletable: false,
  },
  {
    name: "Entrevistas",
    position: 4,
    stageType: "interview",
    isDeletable: false,
  },
  {
    name: "Pré-selecionado",
    position: 5,
    stageType: "interview",
    isDeletable: false,
  },
  { name: "Proposta", position: 6, stageType: "offer", isDeletable: false },
  { name: "Contratado", position: 7, stageType: "offer", isDeletable: false },
];
