import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";

// O painel só pode falar com este site, com a Supabase e com o login da Google, e não abre
// dentro de outras páginas.
const politica = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' https://accounts.google.com/gsi/client",
  "style-src 'self' 'unsafe-inline' https://accounts.google.com/gsi/style",
  "frame-src https://accounts.google.com/gsi/",
  `connect-src 'self' ${supabase} https://accounts.google.com/gsi/`,
  `img-src 'self' blob: data: ${supabase}`,
  "media-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const nextConfig: NextConfig = {
  headers: async () =>
    process.env.NODE_ENV === "production"
      ? [
          {
            source: "/admin/:caminho*",
            headers: [
              { key: "Content-Security-Policy", value: politica },
              // O botão da Google precisa de saber que site o abriu.
              { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
              { key: "X-Content-Type-Options", value: "nosniff" },
            ],
          },
        ]
      : [],
  poweredByHeader: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
