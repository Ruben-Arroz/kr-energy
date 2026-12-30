import type { Metadata, Viewport } from "next";
import { Entrada } from "@/components/admin/entrada";

export const metadata: Metadata = {
  title: { default: "Painel", template: "%s | Painel KR" },
  description: "Área privada da coleção.",
  manifest: "/admin.webmanifest",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#f4f5f3", viewportFit: "cover" };

export default function AdminLayout({ children }: LayoutProps<"/admin">) {
  return (
    <div data-admin className="min-h-dvh font-texto text-[17px] leading-normal">
      <Entrada>{children}</Entrada>
    </div>
  );
}
