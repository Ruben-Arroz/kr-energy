"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";

// O painel vive só no browser: a página que o servidor entrega é sempre a mesma e não gasta
// processador na Cloudflare. Quem protege os dados são as regras da base de dados.
const Painel = dynamic(() => import("./painel"), { ssr: false });

export const Entrada = ({ children }: { children: ReactNode }) => <Painel>{children}</Painel>;
