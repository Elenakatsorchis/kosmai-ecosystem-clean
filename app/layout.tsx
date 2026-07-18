import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ecossistema de Conhecimento KOSMAI",
  description: "Sistema de integração, curadoria e gestão do Ecossistema de Conhecimento KOSMAI.",
  robots: {
    index: false,
    follow: false
  }
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}

