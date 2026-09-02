import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import LoginForm from "@/components/login-form";
import { getStaffSession } from "@/server/session";
import { getInstallState } from "@/server/config";

export default async function LoginPage() {
  const session = await getStaffSession();
  if (session) redirect("/tower");

  const { dealership } = getInstallState();

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-4 py-16">
      <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
        <ShieldCheck size={24} />
      </span>
      <h1 className="text-center text-2xl font-semibold text-ink">Staff sign in</h1>
      <p className="mt-2 text-center text-sm text-ink-soft">
        {dealership.name ? `${dealership.name} — service control tower` : "Service control tower"}
      </p>
      <div className="mt-7 w-full rounded-2xl border border-line bg-surface p-6 shadow-sm">
        <LoginForm />
      </div>
    </div>
  );
}
