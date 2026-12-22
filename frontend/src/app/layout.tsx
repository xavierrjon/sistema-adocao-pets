import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { SiteChrome } from "@/components/layout/SiteChrome";
import { AuthProvider } from "@/contexts/AuthContext";
import "./globals.css";

const nunito = Nunito({
  subsets: ["latin"],
  variable: "--font-nunito",
});

export const metadata: Metadata = {
  title: "AdoteJá",
  description:
    "Plataforma web para divulgação e adoção responsável de animais.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={`${nunito.variable} flex min-h-screen flex-col antialiased`}>
        <AuthProvider>
          <SiteChrome>{children}</SiteChrome>
        </AuthProvider>
      </body>
    </html>
  );
}
