import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import NavBar from "@/components/nav-bar";
import { getStaffSession } from "@/server/session";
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
  title: "Service Control Tower",
  description:
    "A control tower for dealership service departments: repair orders, technicians, promised vs. actual time, and a customer portal with online payment and rides.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const session = await getStaffSession();
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col bg-canvas text-ink">
        <NavBar isStaff={Boolean(session)} />
        <main className="flex flex-1 flex-col">{children}</main>
      </body>
    </html>
  );
}
