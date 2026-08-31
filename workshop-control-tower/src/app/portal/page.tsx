import { Smartphone } from "lucide-react";
import PortalLookupForm from "@/components/portal/lookup-form";

export default async function PortalLookupPage({
  searchParams,
}: PageProps<"/portal">) {
  const params = await searchParams;
  const ro = typeof params.ro === "string" ? params.ro : undefined;
  const expired = params.error === "expired";

  return (
    <div className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-4 py-16">
      <div className="mb-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-900 text-white">
        <Smartphone size={26} />
      </div>
      <h1 className="text-center text-2xl font-semibold text-slate-900">Acompanhe seu serviço</h1>
      <p className="mt-1 text-center text-sm text-slate-500">
        Digite o número da sua ordem de serviço e os últimos 4 dígitos do seu telefone para ver o
        status em tempo real.
      </p>
      {expired && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-center text-xs font-medium text-amber-700">
          Sua verificação expirou. Consulte novamente.
        </p>
      )}

      <PortalLookupForm defaultRo={ro} />
    </div>
  );
}
