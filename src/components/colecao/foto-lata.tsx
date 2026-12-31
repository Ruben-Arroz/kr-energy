import type { CSSProperties } from "react";
import { caminhoMini, urlFoto, type FotoPublica } from "@/lib/colecao";
import e from "./colecao.module.css";

// Uma lata de 500 ml em milímetros: 66 de largura e 168 de altura
const CONTORNO =
  "M8 2.6C8 1.7 8.7 1 9.6 1h46.8c.9 0 1.6.7 1.6 1.6 0 1-.6 1.7-1.4 2.2 0 4.6 8.4 8.8 8.4 17.4V147c0 7.4-7 9.6-9 15.2-.8 2.6-2 4.8-5 4.8H15c-3 0-4.2-2.2-5-4.8C8 156.6 1 154.4 1 147V22.2C1 13.6 9.4 9.4 9.4 4.8 8.6 4.3 8 3.6 8 2.6z";

/** O lugar de uma lata sem foto. */
export const Silhueta = ({ children }: { children?: React.ReactNode }) => (
  <svg viewBox="0 0 66 168" className={e.silhueta} fill="none" stroke="currentColor" aria-hidden>
    <path d={CONTORNO} vectorEffect="non-scaling-stroke" />
    {children}
  </svg>
);

/** A lata em pé. As fotos com fundo parecem uma fotografia encostada à prateleira, e não um recorte mal feito. */
export function FotoLata({ foto, grande = false, logo = false }: { foto?: FotoPublica; grande?: boolean; logo?: boolean }) {
  if (!foto) return <Silhueta />;
  const mini = urlFoto(caminhoMini(foto.caminho));
  return (
    // eslint-disable-next-line @next/next/no-img-element -- já vem reduzida; o otimizador do Next não corre aqui
    <img
      src={grande ? urlFoto(foto.caminho) : mini}
      // Enquanto a grande não chega vê-se a pequena, que o browser já tem
      style={grande ? ({ backgroundImage: `url("${mini}")`, "--proporcao": (foto.l ?? 3) / (foto.a ?? 4) } as CSSProperties) : undefined}
      width={foto.l}
      height={foto.a}
      alt=""
      draggable={false}
      decoding={grande ? "sync" : "async"}
      loading={logo || grande ? "eager" : "lazy"}
      className={foto.recortada ? e.foto : `${e.foto} ${e.comFundo}`}
    />
  );
}
