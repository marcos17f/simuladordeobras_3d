import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "Obra 3D", description: "Da planta ao 3D com orçamento por etapa" };
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
