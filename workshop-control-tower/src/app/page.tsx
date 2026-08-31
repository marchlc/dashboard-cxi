import Link from "next/link";
import {
  ArrowRight,
  Car,
  CreditCard,
  Gauge,
  Plug,
  Smartphone,
  Timer,
  Wrench,
} from "lucide-react";

const FEATURES = [
  {
    icon: Wrench,
    title: "Entrada de OS centralizada",
    text: "Toda ordem de serviço aberta no DMS aparece automaticamente na torre de controle — tipo de serviço, prioridade e prazo prometido.",
  },
  {
    icon: Gauge,
    title: "Alocação de técnicos",
    text: "Atribua o técnico responsável por cada OS e acompanhe a carga de trabalho da equipe em tempo real.",
  },
  {
    icon: Timer,
    title: "Tempo estimado vs. realizado",
    text: "Cada etapa do serviço é cronometrada. Identifique atrasos antes que virem reclamação do cliente.",
  },
  {
    icon: Smartphone,
    title: "Portal do cliente",
    text: "O cliente acompanha o status do próprio serviço pelo celular, sem precisar ligar para a concessionária.",
  },
  {
    icon: CreditCard,
    title: "Pagamento online",
    text: "Cliente paga pelo celular via Pix ou cartão e retira o veículo sem passar pelo caixa.",
  },
  {
    icon: Car,
    title: "Mobilidade integrada",
    text: "Enquanto espera, o cliente solicita uma corrida direto pelo portal — sem sair da experiência da concessionária.",
  },
];

export default function LandingPage() {
  return (
    <div className="flex-1">
      <section className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-24">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            <Plug size={13} />
            Conecta com o DMS e os sistemas que sua concessionária já usa
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-3xl font-bold tracking-tight text-slate-900 sm:text-5xl">
            A torre de controle da oficina do seu pós-vendas
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-slate-500 sm:text-lg">
            Acompanhe cada ordem de serviço do check-in à entrega, dê visibilidade total ao cliente e
            melhore o desempenho da oficina — sem trocar o DMS que você já usa.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/tower"
              className="flex items-center gap-2 rounded-lg bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Ver a torre de controle
              <ArrowRight size={16} />
            </Link>
            <Link
              href="/portal"
              className="flex items-center gap-2 rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Ver o portal do cliente
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-900 text-white">
                <Icon size={18} />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">{title}</h3>
              <p className="mt-1 text-sm text-slate-500">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-slate-200 bg-slate-900">
        <div className="mx-auto max-w-4xl px-4 py-12 text-center sm:px-6">
          <h2 className="text-xl font-semibold text-white sm:text-2xl">
            Um piloto, dados reais do seu movimento
          </h2>
          <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
            Este ambiente é uma demonstração comercial com dados fictícios. A implantação em produção
            integra diretamente com o DMS, o gateway de pagamento e o parceiro de mobilidade utilizados
            pela concessionária.
          </p>
          <Link
            href="/integrations"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-white px-5 py-3 text-sm font-semibold text-slate-900 hover:bg-slate-100"
          >
            Ver integrações disponíveis
            <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
