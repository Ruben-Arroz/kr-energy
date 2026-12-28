import type { Metadata, Viewport } from "next";
import { texto, titulo } from "./fontes";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "KR Energy", template: "%s | KR Energy" },
  description: "A KR Energy é uma bebida energética em criação. Vê as latas em 3D e a coleção onde tudo começou.",
  // Site pessoal: aberto a quem tem o link, fora dos motores de busca.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#161717",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-PT" className={`${titulo.variable} ${texto.variable}`}>
      <body>{children}</body>
    </html>
  );
}
