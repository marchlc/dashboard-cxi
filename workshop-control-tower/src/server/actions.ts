"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as dal from "./dal";
import { completeInstall, getInstallState, isInstalled } from "./config";
import { verifyPassword } from "./crypto";
import { getClientIp } from "./request";
import { rateLimit } from "./rate-limit";
import { createStaffSession, clearStaffSession, createPortalSession } from "./session";
import {
  connectorSchema,
  dealershipSchema,
  loginSchema,
  orderIdSchema,
  orderNumberSchema,
  portalLookupSchema,
  setupSchema,
  technicianIdSchema,
} from "./validation";
import type { CustomerOrderView, ServiceOrder } from "@/lib/types";

export interface FormActionState {
  error?: string;
}

/* ---------------------------------------------------------------------- */
/* First-run setup                                                         */
/* ---------------------------------------------------------------------- */

export interface SetupInput {
  dealershipName: string;
  dealershipLocation: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
  connectors: Array<{ id: string; provider: string | null; apiKey: string | null }>;
}

export async function completeSetupAction(input: SetupInput): Promise<FormActionState> {
  if (isInstalled()) return { error: "This workspace is already set up." };

  const parsed = setupSchema.safeParse(input);
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  }

  const connectors = input.connectors
    .map((connector) => connectorSchema.safeParse(connector))
    .flatMap((result) => (result.success ? [result.data] : []));

  completeInstall({ ...parsed.data, connectors });
  await createStaffSession(parsed.data.adminEmail);
  redirect("/tower");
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
  if (!parsed.success) return { error: "Enter a valid email and password." };

  const ip = await getClientIp();
  if (!rateLimit(`login:${ip}`, 5, 15 * 60_000)) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }

  const admin = getInstallState().admin;
  const { email, password } = parsed.data;
  const valid =
    !!admin && email === admin.email && verifyPassword(password, admin.salt, admin.hash);
  if (!valid) return { error: "That email and password don't match." };

  await createStaffSession(email);
  redirect("/tower");
}

export async function logoutAction(): Promise<void> {
  await clearStaffSession();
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
    orderNumber: formData.get("orderNumber"),
    phoneLast4: formData.get("phoneLast4"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the details you entered." };
  }

  const ip = await getClientIp();
  if (!rateLimit(`portal-lookup:${ip}`, 8, 15 * 60_000)) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }

  const normalized = parsed.data.orderNumber.startsWith("RO-")
    ? parsed.data.orderNumber
    : `RO-${parsed.data.orderNumber}`;
  const order = dal.verifyCustomerLookup(normalized, parsed.data.phoneLast4);
  if (!order) {
    return { error: "We couldn't find a repair order with those details. Please check and try again." };
  }

  await createPortalSession(order.orderNumber);
  redirect(`/portal/${order.orderNumber}`);
}

export async function payAsCustomerAction(orderNumber: string): Promise<CustomerOrderView> {
  const safeNumber = orderNumberSchema.parse(orderNumber);
  const result = await dal.payOrderAsCustomer(safeNumber);
  revalidatePath(`/portal/${safeNumber}`);
  return result;
}

export async function requestRideAction(orderNumber: string): Promise<CustomerOrderView> {
  const safeNumber = orderNumberSchema.parse(orderNumber);
  const result = await dal.requestRideAsCustomer(safeNumber);
  revalidatePath(`/portal/${safeNumber}`);
  return result;
}

/* ---------------------------------------------------------------------- */
/* Control Tower (staff)                                                   */
/* ---------------------------------------------------------------------- */

export async function advanceStatusAction(orderId: string): Promise<ServiceOrder> {
  const id = orderIdSchema.parse(orderId);
  const result = await dal.advanceOrderStatus(id);
  revalidatePath("/tower");
  return result;
}

export async function assignTechnicianAction(
  orderId: string,
  technicianId: string
): Promise<ServiceOrder> {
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

export async function resetSampleDataAction(): Promise<void> {
  await dal.resetSampleData();
  revalidatePath("/tower");
}

/* ---------------------------------------------------------------------- */
/* Integrations (staff, self-service)                                      */
/* ---------------------------------------------------------------------- */

export async function saveIntegrationAction(
  id: string,
  provider: string | null,
  apiKey: string | null
): Promise<FormActionState> {
  const parsed = connectorSchema.safeParse({ id, provider, apiKey });
  if (!parsed.success) return { error: "Check the integration details." };

  try {
    await dal.connectIntegration(parsed.data.id, parsed.data.provider, parsed.data.apiKey);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Couldn't save this integration." };
  }
  revalidatePath("/integrations");
  return {};
}

export async function saveDealershipAction(
  _prev: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  const parsed = dealershipSchema.safeParse({
    name: formData.get("name"),
    location: formData.get("location"),
  });
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Check the highlighted fields." };
  }

  try {
    await dal.updateDealershipProfile(parsed.data);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Couldn't save these details." };
  }
  revalidatePath("/integrations");
  revalidatePath("/tower");
  return {};
}
