import type { NextConfig } from "next";

const supabase = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const google = "https://accounts.google.com/gsi/";
const comida = ["search", "world", "images"].map((s) => `https://${s}.openfoodfacts.org`);

// Miniaturas das fotos de src/lib/referencias.json
const loja = "https://www.auchan.pt/dw/image/";

const politica = (regras: Record<string, string>) =>
  Object.entries({
    "default-src": "'self'",
    "script-src": "'self' 'unsafe-inline'",
    "style-src": "'self' 'unsafe-inline'",
    "img-src": "'self' blob: data:",
    "object-src": "'none'",
    "base-uri": "'none'",
    "form-action": "'self'",
    "frame-ancestors": "'none'",
    ...regras,
  })
    .map(([nome, valor]) => `${nome} ${valor}`)
    .join("; ");

// Páginas públicas: nada de fora. O painel só pode falar com a Supabase, com o login da Google e
// com a base aberta onde procura fotos.
const PUBLICA = politica({});
// A coleção mostra as fotos, que estão na Supabase
const COLECAO = politica({ "img-src": ["'self' blob: data:", supabase].join(" ") });
const PAINEL = politica({
  "script-src": `'self' 'unsafe-inline' 'wasm-unsafe-eval' ${google}client`,
  "style-src": `'self' 'unsafe-inline' ${google}style`,
  "frame-src": google,
  "connect-src": ["'self'", supabase, google, ...comida].join(" "),
  "img-src": ["'self' blob: data:", supabase, comida[2], loja].join(" "),
  "media-src": "'self' blob:",
});

const recusa = ["geolocation", "microphone", "payment", "usb"].map((p) => `${p}=()`);

const nextConfig: NextConfig = {
  // Uma página só, igual para todas as latas: é o browser que vê no endereço qual delas abrir.
  // Assim fica estática, dentro dos 10 ms de processador do plano grátis.
  rewrites: async () => [{ source: "/colecao/:lata", destination: "/colecao" }],
  headers: async () =>
    process.env.NODE_ENV === "production"
      ? [
          {
            source: "/:caminho*",
            headers: [
              { key: "Content-Security-Policy", value: PUBLICA },
              { key: "Permissions-Policy", value: ["camera=()", ...recusa].join(", ") },
              // O botão da Google precisa de saber que site o abriu.
              { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
              { key: "Strict-Transport-Security", value: "max-age=31536000" },
              { key: "X-Content-Type-Options", value: "nosniff" },
            ],
          },
          {
            source: "/colecao/:caminho*",
            headers: [{ key: "Content-Security-Policy", value: COLECAO }],
          },
          {
            source: "/admin/:caminho*",
            headers: [
              { key: "Content-Security-Policy", value: PAINEL },
              // A câmara só serve para ler códigos de barras.
              { key: "Permissions-Policy", value: ["camera=(self)", ...recusa].join(", ") },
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
