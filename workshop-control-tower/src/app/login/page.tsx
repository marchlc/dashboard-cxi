import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import LoginForm from "@/components/login-form";
import { getEmployeeSession } from "@/server/session";

export default async function LoginPage() {
  const session = await getEmployeeSession();
  if (session) redirect("/tower");

  return (
    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
        <ShieldCheck size={26} />
      </div>
      <h1 className="text-center text-2xl font-semibold text-slate-900">Acesso da equipe</h1>
      <p className="mt-1 text-center text-sm text-slate-500">
        Entre com sua conta da concessionária para acessar a torre de controle.
      </p>
      <div className="mt-6 w-full rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <LoginForm />
      </div>
    </div>
  );
}
