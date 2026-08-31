"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as dal from "./dal";
import { getDb } from "./db";
import { verifyPassword } from "./crypto";
import { getClientIp } from "./request";
import { rateLimit } from "./rate-limit";
import {
  createEmployeeSession,
  clearEmployeeSession,
  createPortalSession,
} from "./session";
import { loginSchema, portalLookupSchema, orderIdSchema, technicianIdSchema, roParamSchema } from "./validation";
import type { CustomerOrderView, ServiceOrder } from "@/lib/types";

export interface FormActionState {
  error?: string;
}

/* ---------------------------------------------------------------------- */
/* Auth                                                                    */
/* ---------------------------------------------------------------------- */

export async function loginAction(
  _prev: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });
  if (!parsed.success) return { error: "Informe um e-mail e senha válidos." };

  const ip = await getClientIp();
  if (!rateLimit(`login:${ip}`, 5, 15 * 60_000)) {
    return { error: "Muitas tentativas. Aguarde alguns minutos e tente novamente." };
  }

  const { employee } = getDb();
  const { email, password } = parsed.data;
  const valid = email === employee.email && verifyPassword(password, employee.salt, employee.hash);
  if (!valid) return { error: "E-mail ou senha incorretos." };

  await createEmployeeSession(email);
  redirect("/tower");
}

export async function logoutAction(): Promise<void> {
  await clearEmployeeSession();
  redirect("/login");
}

/* ---------------------------------------------------------------------- */
/* Customer portal                                                         */
/* ---------------------------------------------------------------------- */

export async function portalLookupAction(
  _prev: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const parsed = portalLookupSchema.safeParse({
    ro: formData.get("ro"),
    phoneLast4: formData.get("phoneLast4"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const ip = await getClientIp();
  if (!rateLimit(`portal-lookup:${ip}`, 8, 15 * 60_000)) {
    return { error: "Muitas tentativas. Aguarde alguns minutos e tente novamente." };
  }

  const ro = parsed.data.ro.startsWith("RO-") ? parsed.data.ro : `RO-${parsed.data.ro}`;
  const order = dal.verifyCustomerLookup(ro, parsed.data.phoneLast4);
  if (!order) {
    return { error: "Não encontramos uma OS com esse número e telefone. Confira os dados." };
  }

  await createPortalSession(order.roNumber);
  redirect(`/portal/${order.roNumber}`);
}

export async function payAsCustomerAction(ro: string): Promise<CustomerOrderView> {
  const safeRo = roParamSchema.parse(ro);
  const result = await dal.payOrderAsCustomer(safeRo);
  revalidatePath(`/portal/${safeRo}`);
  return result;
}

export async function requestRideAction(ro: string): Promise<CustomerOrderView> {
  const safeRo = roParamSchema.parse(ro);
  const result = await dal.requestRideAsCustomer(safeRo);
  revalidatePath(`/portal/${safeRo}`);
  return result;
}

/* ---------------------------------------------------------------------- */
/* Control Tower (employee)                                                */
/* ---------------------------------------------------------------------- */

export async function advanceStatusAction(orderId: string): Promise<ServiceOrder> {
  const id = orderIdSchema.parse(orderId);
  const result = await dal.advanceOrderStatus(id);
  revalidatePath("/tower");
  return result;
}

export async function assignTechnicianAction(orderId: string, technicianId: string): Promise<ServiceOrder> {
  const id = orderIdSchema.parse(orderId);
  const techId = technicianIdSchema.parse(technicianId);
  const result = await dal.assignTechnician(id, techId);
  revalidatePath("/tower");
  return result;
}

export async function sendPaymentLinkAction(orderId: string): Promise<ServiceOrder> {
  const id = orderIdSchema.parse(orderId);
  const result = await dal.sendPaymentLink(id);
  revalidatePath("/tower");
  return result;
}

export async function confirmPaymentAction(orderId: string): Promise<ServiceOrder> {
  const id = orderIdSchema.parse(orderId);
  const result = await dal.confirmPaymentAsStaff(id);
  revalidatePath("/tower");
  return result;
}

export async function resetDemoAction(): Promise<void> {
  await dal.resetDemoData();
  revalidatePath("/tower");
}
