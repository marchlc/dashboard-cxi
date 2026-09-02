import "server-only";
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  password: z.string().min(1).max(200),
});

export const portalLookupSchema = z.object({
  orderNumber: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^(RO-)?\d{3,10}$/, "Enter a valid repair order number."),
  phoneLast4: z
    .string()
    .trim()
    .regex(/^\d{4}$/, "Enter the last 4 digits of your phone number."),
});

export const setupSchema = z.object({
  dealershipName: z.string().trim().min(2, "Enter your dealership name.").max(120),
  dealershipLocation: z.string().trim().min(2, "Enter your city and state.").max(120),
  adminName: z.string().trim().min(2, "Enter your full name.").max(120),
  adminEmail: z.string().trim().toLowerCase().email("Enter a valid email address.").max(200),
  adminPassword: z
    .string()
    .min(10, "Use at least 10 characters.")
    .max(200),
});

export const connectorSchema = z.object({
  id: z.string().trim().regex(/^[a-z]{2,20}$/),
  provider: z.string().trim().max(60).nullable(),
  apiKey: z.string().trim().max(200).nullable(),
});

export const dealershipSchema = z.object({
  name: z.string().trim().min(2, "Enter your dealership name.").max(120),
  location: z.string().trim().min(2, "Enter your city and state.").max(120),
});

export const orderIdSchema = z.string().trim().regex(/^so-\d+$/);
export const technicianIdSchema = z.string().trim().regex(/^t\d+$/);
export const orderNumberSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^RO-\d{3,10}$/);
