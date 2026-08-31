import "server-only";
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

export const portalLookupSchema = z.object({
  ro: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^(RO-)?\d{3,10}$/, "Número de OS inválido"),
  phoneLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Informe os últimos 4 dígitos do telefone"),
});

export const orderIdSchema = z.string().trim().regex(/^so-\d+$/);
export const technicianIdSchema = z.string().trim().regex(/^t\d+$/);
export const roParamSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^RO-\d{3,10}$/);
