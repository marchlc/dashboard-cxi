import type { ChangeEvent } from "react";
import { Card, CardBody } from "./ui/Card";
import { Label, NumberInput, Select } from "./ui/Field";
import { Button } from "./ui/Button";
import { Collapsible } from "./ui/Collapsible";
import type { KPIInputs } from "../lib/types";

export const NONE_OPTION = "__none__";

export interface RawInputs {
  remainingQuota: string;
  cac: string;
  marketingSpend: string;
  salesSpend: string;
  smSpendPrev: string;
  grossMarginPct: string;
}

export const EMPTY_INPUTS: RawInputs = {
  remainingQuota: "",
  cac: "",
  marketingSpend: "",
  salesSpend: "",
  smSpendPrev: "",
  grossMarginPct: "",
};

export function toKpiInputs(raw: RawInputs): KPIInputs {
  const num = (s: string) => (s.trim() === "" ? null : Number(s));
  return {
    remainingQuota: num(raw.remainingQuota),
    cac: num(raw.cac),
    marketingSpend: num(raw.marketingSpend),
    salesSpend: num(raw.salesSpend),
    smSpendPrev: num(raw.smSpendPrev),
    grossMargin: raw.grossMarginPct.trim() === "" ? null : Number(raw.grossMarginPct) / 100,
  };
}

interface Props {
  sheetNames: string[];
  dealsSheet: string;
  revenueSheet: string;
  onDealsSheetChange: (v: string) => void;
  onRevenueSheetChange: (v: string) => void;
  inputs: RawInputs;
  onInputsChange: (v: RawInputs) => void;
  onGenerate: () => void;
}

const OPTIONAL_FIELDS: { key: keyof RawInputs; label: string; placeholder: string }[] = [
  { key: "remainingQuota", label: "Meta de vendas restante no período (R$)", placeholder: "ex: 200000" },
  { key: "cac", label: "CAC já calculado (R$)", placeholder: "ex: 900" },
  { key: "marketingSpend", label: "Investimento em Marketing no período (R$)", placeholder: "ex: 15000" },
  { key: "salesSpend", label: "Investimento em Vendas no período (R$)", placeholder: "ex: 20000" },
  { key: "smSpendPrev", label: "Investimento em Vendas & Marketing do período anterior (R$)", placeholder: "ex: 100000" },
  { key: "grossMarginPct", label: "Margem bruta (%)", placeholder: "ex: 80" },
];

export function ConfigPanel({
  sheetNames,
  dealsSheet,
  revenueSheet,
  onDealsSheetChange,
  onRevenueSheetChange,
  inputs,
  onInputsChange,
  onGenerate,
}: Props) {
  const sheetOptions = [...sheetNames.map((s) => ({ value: s, label: s })), { value: NONE_OPTION, label: "Nenhuma" }];

  const handleField = (key: keyof RawInputs) => (e: ChangeEvent<HTMLInputElement>) =>
    onInputsChange({ ...inputs, [key]: e.target.value });

  return (
    <Card className="mt-4">
      <CardBody className="flex flex-col gap-4">
        <h2 className="text-base font-bold text-slate-900 dark:text-white">Configuração dos dados</h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Planilha de negócios / funil (deals)</Label>
            <Select value={dealsSheet} onChange={(e) => onDealsSheetChange(e.target.value)}>
              {sheetOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Planilha de receita recorrente (opcional)</Label>
            <Select value={revenueSheet} onChange={(e) => onRevenueSheetChange(e.target.value)}>
              {sheetOptions.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        </div>

        <Collapsible title="Parâmetros opcionais (usados quando não vêm na planilha)">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {OPTIONAL_FIELDS.map((f) => (
              <div key={f.key}>
                <Label>{f.label}</Label>
                <NumberInput placeholder={f.placeholder} value={inputs[f.key]} onChange={handleField(f.key)} />
              </div>
            ))}
          </div>
        </Collapsible>

        <Button onClick={onGenerate} className="w-full sm:w-fit">
          Gerar dashboard
        </Button>
      </CardBody>
    </Card>
  );
}
