import { useEffect, useRef, useState } from "react";
import { mensagemErro, semLigacao, type Desenho } from "@/lib/catalogo";
import { muda } from "@/lib/estudio";

type Campos = Partial<Omit<Desenho, "id">>;
export type Guarda = "guardado" | "por guardar" | "falhou";

const SEM_LIGACAO = "Sem ligação. O estúdio guarda sozinho quando ela voltar.";

/** Grava sozinho, um pouco depois da última mudança, e também ao sair da página. */
export function useGravacao(d: Desenho, aoSair: () => Promise<void>) {
  const [estado, setEstado] = useState<Guarda>("guardado");
  const [falha, setFalha] = useState("");
  /** A última gravação de que esta página sabe. */
  const [sabida, setSabida] = useState(d.atualizado_em);
  const porGravar = useRef<Campos | null>(null);
  const espera = useRef<ReturnType<typeof setTimeout>>(undefined);
  const fila = useRef<Promise<unknown>>(Promise.resolve());

  const gravaJa = async () => {
    const campos = porGravar.current;
    if (!campos) return;
    try {
      const em = await muda(d.id, campos);
      setSabida((s) => (em > s ? em : s));
      setFalha("");
    } catch (e) {
      setEstado("falhou");
      setFalha(semLigacao(e) ? SEM_LIGACAO : mensagemErro(e));
      throw e;
    }
    // Se entretanto houve outra mudança, essa ainda falta
    if (porGravar.current !== campos) return;
    porGravar.current = null;
    setEstado("guardado");
  };
  const grava = () => {
    clearTimeout(espera.current);
    // Uma de cada vez, para um pedido atrasado não gravar por cima de um mais recente
    const minha = fila.current.then(gravaJa);
    fila.current = minha.catch(() => {});
    return minha;
  };
  const agenda = (campos: Campos) => {
    porGravar.current = { ...porGravar.current, ...campos };
    setEstado("por guardar");
    clearTimeout(espera.current);
    espera.current = setTimeout(() => grava().catch(() => {}), 700);
  };

  const ultimas = useRef({ grava, gravaJa });
  useEffect(() => {
    ultimas.current = { grava, gravaJa };
  });
  useEffect(() => {
    const sai = () => ultimas.current.grava().catch(() => {});
    // Fechar a página, ou mudar de aplicação no telemóvel, não dá tempo de esperar pela vez
    const esconde = () => document.hidden && void ultimas.current.gravaJa().catch(() => {});
    document.addEventListener("visibilitychange", esconde);
    return () => {
      document.removeEventListener("visibilitychange", esconde);
      void sai().then(aoSair);
    };
  }, [aoSair]);

  useEffect(() => {
    if (!falha) return;
    const avisa = (e: BeforeUnloadEvent) => e.preventDefault();
    const tenta = () => falha === SEM_LIGACAO && void ultimas.current.grava().catch(() => {});
    const vez = setInterval(tenta, 8000);
    addEventListener("beforeunload", avisa);
    addEventListener("online", tenta);
    return () => {
      clearInterval(vez);
      removeEventListener("beforeunload", avisa);
      removeEventListener("online", tenta);
    };
  }, [falha]);

  return {
    estado,
    falha,
    agenda,
    grava,
    /** Foi mudado noutro aparelho. O que estiver por gravar aqui tem prioridade. */
    mudouFora: estado === "guardado" && d.atualizado_em > sabida,
    aceita: () => setSabida(d.atualizado_em),
  };
}
