import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import NavBar from "@/components/nav-bar";
import { getEmployeeSession } from "@/server/session";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Torre de Controle da Oficina",
  description:
    "Torre de controle para o pós-vendas de concessionárias: ordens de serviço, técnicos, tempos e um portal do cliente com pagamento e mobilidade.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getEmployeeSession();
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900">
        <NavBar isStaff={Boolean(session)} />
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}
