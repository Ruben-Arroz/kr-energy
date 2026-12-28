import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "KR Energy", template: "%s | KR Energy" },
  description: "Arquivo de uma coleção de latas de bebidas energéticas.",
  // Site pessoal: aberto a quem tem o link, fora dos motores de busca.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#161717",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-PT">
      <body>{children}</body>
    </html>
  );
}
