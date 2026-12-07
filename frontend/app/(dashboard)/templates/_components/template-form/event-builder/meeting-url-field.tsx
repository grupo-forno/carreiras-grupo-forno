"use client";

import { GoogleIcon, Link01Icon } from "@hugeicons/core-free-icons";
import { Input } from "@/components/ui/input";
import { INPUT_CLASS } from "../../../_lib/template-form-constants";
import { FormField } from "../form-field";
import { OptionCards, type CardOption } from "./option-cards";

type LinkSource = "auto" | "manual";

const OPTIONS: CardOption<LinkSource>[] = [
  { value: "auto", label: "Google Meet", description: "Cria um novo link para cada entrevista", icon: GoogleIcon },
  { value: "manual", label: "Meu próprio link", description: "Zoom, Teams ou qualquer outro link", icon: Link01Icon },
];

interface MeetingUrlFieldProps {
  value: string;
  onChange: (value: string) => void;
  autoGenerateMeet: boolean;
  onAutoGenerateMeetChange: (value: boolean) => void;
  readOnly?: boolean;
}

export function MeetingUrlField({
  value,
  onChange,
  autoGenerateMeet,
  onAutoGenerateMeetChange,
  readOnly = false,
}: MeetingUrlFieldProps) {
  return (
    <div className="space-y-3">
      <FormField
        label="Link da reunião"
        hint={
          autoGenerateMeet
            ? "O link é criado com a conta Google conectada do entrevistador quando a entrevista for agendada."
            : undefined
        }
      >
        <OptionCards
          label="Link da reunião"
          value={autoGenerateMeet ? "auto" : "manual"}
          onChange={(source) => onAutoGenerateMeetChange(source === "auto")}
          options={OPTIONS}
          disabled={readOnly}
        />
      </FormField>

      {!autoGenerateMeet && (
        <FormField label="Link" htmlFor="template-meeting-url" hint="Todas as entrevistas deste modelo usam o mesmo link.">
          <Input
            id="template-meeting-url"
            type="url"
            inputMode="url"
            placeholder="https://"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            readOnly={readOnly}
            className={INPUT_CLASS}
          />
        </FormField>
      )}
    </div>
  );
}
