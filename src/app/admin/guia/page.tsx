import type { Metadata } from "next";
import Image from "next/image";
import type { ReactNode } from "react";
import { PrimeirosPassos } from "@/components/admin/primeiros-passos";
import { LigacaoBotao } from "@/components/admin/pecas";
import tampa from "../../../../public/guiao-tampa.webp";
import e from "./guia.module.css";

export const metadata: Metadata = { title: "Guião" };

const Capitulo = ({ id, titulo, exemplo, children }: { id: string; titulo: string; exemplo: ReactNode; children: ReactNode }) => (
  <section id={id} className={e.capitulo}>
    <div className={e.texto}>
      <h2>{titulo}</h2>
      {children}
    </div>
    <div className={e.exemplo}>{exemplo}</div>
  </section>
);

const CAPITULOS = [
  ["loja", "Na loja"],
  ["adicionar", "Adicionar uma lata"],
  ["fotos", "Arranjar a foto"],
  ["prateleiras", "Prateleiras e repetidas"],
  ["publica", "A página da coleção"],
  ["estudio", "Desenhar latas KR"],
  ["voltar", "Voltar atrás no estúdio"],
  ["seguranca", "Se algo correr mal"],
];

const Resposta = ({ tipo, children }: { tipo: string; children: ReactNode }) => (
  <div className="grid gap-1.5 border-t border-tinta/15 py-4 first:border-0 first:pt-0 last:pb-0">
    <dt className={`rounded-lg px-3 py-2 font-bold ${tipo === "Tens 2" ? "bg-tinta text-papel" : "border-2 border-tinta/25"}`}>{tipo}</dt>
    <dd>{children}</dd>
  </div>
);

const Nivel = ({ nome, exemplo, recuo }: { nome: string; exemplo: string; recuo: string }) => (
  <li className={`border-t border-tinta/15 py-3 first:border-0 first:pt-0 last:pb-0 ${recuo}`}>
    <span className="block text-[15px] text-tinta/75">{nome}</span>
    <span className="block text-[19px] leading-tight font-semibold">{exemplo}</span>
  </li>
);

function Prateleiras() {
  // [prateleira, posição, cor]: três iguais, em dois sítios
  const latas: [number, number, string][] = [
    [0, 0, "#1f56c4"],
    [0, 1, "#c9cdcb"],
    [0, 2, "#c3122c"],
    [0, 3, "#c9cdcb"],
    [1, 0, "#c9cdcb"],
    [1, 1, "#c3122c"],
    [1, 2, "#c3122c"],
    [1, 3, "#c9cdcb"],
  ];
  return (
    <figure className="grid gap-4">
      <svg viewBox="0 0 320 262" role="img" aria-label="Duas prateleiras com latas. A lata vermelha aparece três vezes: uma na 1 e duas na 2.">
        {latas.map(([p, i, cor], k) => (
          <g key={k} transform={`translate(${28 + i * 70} ${10 + p * 126})`}>
            <path d="M7 5C7 13 1 14 1 23V84c0 6 5 7 6 12h30c1-5 6-6 6-12V23c0-9-6-10-6-18Z" fill={cor} stroke="#161717" strokeWidth="2" strokeLinejoin="round" />
            <path d="M5 4h34" stroke="#161717" strokeWidth="4" strokeLinecap="round" />
          </g>
        ))}
        {[0, 1].map((p) => (
          <path key={p} d={`M8 ${110 + p * 126}h304`} stroke="#161717" strokeWidth="6" strokeLinecap="round" />
        ))}
      </svg>
      <figcaption>
        A lata vermelha é <strong>uma</strong> lata no catálogo, com <strong>três</strong> unidades: uma na prateleira 1 e duas na 2.
      </figcaption>
    </figure>
  );
}

export default function Guiao() {
  return (
    <main>
      <header className={e.capa}>
        <Image src={tampa} alt="" className={e.tampa} priority unoptimized />
        <h1>Guião do painel</h1>
        <p>Oito perguntas que vais ter e onde tocar em cada uma.</p>
      </header>
      <nav aria-label="Capítulos" className={e.indice}>
        {CAPITULOS.map(([id, nome]) => (
          <a key={id} href={`#${id}`}>
            {nome}
          </a>
        ))}
      </nav>

      <PrimeirosPassos />

      <Capitulo
        id="loja"
        titulo="Estou na loja. Já tenho esta?"
        exemplo={
          <dl>
            <Resposta tipo="Tens 2">Já é tua, e diz-te em que prateleira está.</Resposta>
            <Resposta tipo="Não tens">Está no catálogo, mas não tens nenhuma em casa.</Resposta>
            <Resposta tipo="Juntar">Vende-se cá e ainda não a registaste. Um toque e o nome e o código já vão escritos.</Resposta>
          </dl>
        }
      >
        <ol className={e.passos}>
          <li>
            <span>
              Abre <strong>Na loja</strong> e escreve um bocado do nome. Não faz mal se te enganares numa letra.
            </span>
          </li>
          <li>
            <span>
              Ou toca em <strong>Ler código de barras</strong> e aponta a câmara à lata.
            </span>
          </li>
          <li>
            <span>Compara com a foto. Desenhos diferentes podem ter o mesmo código.</span>
          </li>
        </ol>
        <p className={e.regra}>Sem rede no supermercado, a pesquisa continua a funcionar com a última versão guardada no telemóvel.</p>
        <LigacaoBotao href="/admin" className="justify-self-start">
          Ir para Na loja
        </LigacaoBotao>
      </Capitulo>

      <Capitulo
        id="adicionar"
        titulo="Comprei uma nova. O que preencho?"
        exemplo={
          <ul>
            <Nivel nome="Marca" exemplo="Red Bull" recuo="" />
            <Nivel nome="Nome" exemplo="Red Bull Original" recuo="ml-5" />
            <Nivel nome="Edição" exemplo="Apex" recuo="ml-10" />
            <Nivel nome="Unidade" exemplo="A que está na prateleira 2" recuo="ml-15" />
          </ul>
        }
      >
        <ol className={e.passos}>
          <li>
            <span>
              Em <strong>Adicionar</strong>, só a marca e o nome são obrigatórios.
            </span>
          </li>
          <li>
            <span>
              A edição fica <strong>Original</strong> se for a lata normal. Muda-a só para desenhos especiais, como Japão ou Lando Norris.
            </span>
          </li>
          <li>
            <span>
              O <strong>tamanho</strong> dá a altura à lata na página pública: uma de 500 ml fica mais alta do que uma de 250.
            </span>
          </li>
          <li>
            <span>Guarda. O número de arquivo é dado sozinho.</span>
          </li>
        </ol>
        <p className={e.regra}>Não sabes o ano ou o sabor? Deixa vazio. Podes voltar à lata quando quiseres.</p>
        <LigacaoBotao href="/admin/latas/nova" className="justify-self-start">
          Adicionar uma lata
        </LigacaoBotao>
      </Capitulo>

      <Capitulo
        id="fotos"
        titulo="E a foto, donde vem?"
        exemplo={
          <ol className="grid">
            {[
              ["Fotos de loja", "Aparecem logo, com fundo branco. São as melhores."],
              ["Fotos caseiras", "Vêm de uma base aberta. Demoram mais e variam muito."],
              ["Um link teu", "Cola o endereço da página do produto e escolhe a foto."],
              ["Colar a imagem", "Copia-a no Google e toca em Colar. Serve sempre."],
            ].map(([nome, texto]) => (
              <li key={nome} className="border-t border-tinta/15 py-3 first:border-0 first:pt-0 last:pb-0">
                <span className="block font-semibold">{nome}</span>
                {texto}
              </li>
            ))}
          </ol>
        }
      >
        <p>Abre uma lata sem foto e as sugestões aparecem sozinhas. Toca na que é igual à tua. Só fica guardada a que escolheres.</p>
        <p>O painel tira o fundo branco, reduz a imagem e guarda de onde ela veio.</p>
        <p className={e.regra}>Confirma sempre o desenho. A pesquisa às vezes traz a edição errada.</p>
        <LigacaoBotao href="/admin/latas" className="justify-self-start">
          Ver as minhas latas
        </LigacaoBotao>
      </Capitulo>

      <Capitulo id="prateleiras" titulo="Tenho três iguais. Registo três vezes?" exemplo={<Prateleiras />}>
        <p>
          Não. Abre a lata e junta uma <strong>unidade</strong> por cada uma que tens em casa.
        </p>
        <p>Cada unidade guarda a prateleira, o preço, o estado e as notas. Isto só tu vês: nunca aparece na galeria.</p>
      </Capitulo>

      <Capitulo
        id="publica"
        titulo="Como é que os outros veem a minha coleção?"
        exemplo={
          <dl className="grid gap-4">
            <div>
              <dt className="font-semibold">Toda a gente vê</dt>
              <dd>Marca, nome, edição, sabor, tamanho, ano, fotos, descrição e curiosidades.</dd>
            </div>
            <div>
              <dt className="font-semibold">Só tu vês</dt>
              <dd>Quantas tens, em que prateleira estão, quanto custaram e as tuas notas.</dd>
            </div>
          </dl>
        }
      >
        <p>
          Está em <strong>krenergy.pt/colecao</strong>, com uma página para cada lata. Podes mandar o endereço de uma lata a um amigo.
        </p>
        <ol className={e.passos}>
          <li>
            <span>
              Em <strong>Latas</strong>, toca em <strong>Ver a página pública</strong>. Por aí vês logo a última versão.
            </span>
          </li>
          <li>
            <span>Quem entra pelo endereço vê as mudanças passado um minuto ou dois.</span>
          </li>
          <li>
            <span>
              Não queres mostrar uma lata? Abre-a e desliga <strong>Mostrar na coleção pública</strong>.
            </span>
          </li>
        </ol>
        <LigacaoBotao href="/admin/latas" className="justify-self-start">
          Ver as minhas latas
        </LigacaoBotao>
      </Capitulo>

      <Capitulo
        id="estudio"
        titulo="Quero mudar as latas do site"
        exemplo={
          <dl>
            {[
              ["Desenho", "O padrão e a fruta. Baralhar tudo dá-te uma ideia nova a cada toque."],
              ["Cores", "Paletas prontas, ou cada cor uma a uma."],
              ["Lata", "Tamanho, tampa, anilha e acabamento."],
              ["Texto", "Nome, sabor e a frase das costas."],
              ["Versões", "A tua opinião e as versões que quiseres guardar."],
            ].map(([nome, texto]) => (
              <div key={nome} className="border-t border-tinta/15 py-3 first:border-0 first:pt-0 last:pb-0">
                <dt className="font-semibold">{nome}</dt>
                <dd>{texto}</dd>
              </div>
            ))}
          </dl>
        }
      >
        <ol className={e.passos}>
          <li>
            <span>
              Em <strong>Estúdio</strong>, abre uma lata. Roda-a com o dedo ou escolhe um ponto de vista por baixo dela.
            </span>
          </li>
          <li>
            <span>Experimenta nos cinco separadores. Fica guardado sozinho, e só tu vês.</span>
          </li>
          <li>
            <span>
              Em <strong>Versões</strong>, diz se gostas e o que mudavas. É por aí que se decide o próximo desenho.
            </span>
          </li>
          <li>
            <span>
              Vê como fica na página inicial. Só depois toca em <strong>Pôr no site</strong> ou <strong>Publicar mudanças</strong>.
            </span>
          </li>
        </ol>
        <p className={e.regra}>
          <strong>Imagem</strong> guarda uma fotografia da lata tal como a estás a ver, para mandares a alguém.
        </p>
        <LigacaoBotao href="/admin/estudio" className="justify-self-start">
          Abrir o estúdio
        </LigacaoBotao>
      </Capitulo>

      <Capitulo
        id="voltar"
        titulo="Experimentei e não gostei. Como volto atrás?"
        exemplo={
          <dl>
            {[
              ["Anular", "Desfaz a última mudança, uma de cada vez. No computador, Ctrl+Z."],
              ["Voltar à do site", "Deita fora tudo o que ainda não publicaste."],
              ["Versões", "Noutro dia, volta ao que tinhas antes de mexer, ao que já esteve no site ou ao que guardaste."],
              ["De origem", "A última linha das versões: o desenho de base, sem mudanças nenhumas."],
            ].map(([nome, texto]) => (
              <div key={nome} className="border-t border-tinta/15 py-3 first:border-0 first:pt-0 last:pb-0">
                <dt className="font-semibold">{nome}</dt>
                <dd>{texto}</dd>
              </div>
            ))}
          </dl>
        }
      >
        <p>
          O estúdio guarda o que fazes para não perderes nada, mas o site não muda sozinho. Por baixo do nome da lata diz sempre em que ponto estás:
        </p>
        <ul className="grid gap-3">
          {[
            ["Só no estúdio.", "Mais ninguém a vê."],
            ["Tem mudanças que só tu vês.", "O site continua com a anterior."],
            ["No site, tal como a vês aqui.", "Está publicada."],
          ].map(([nome, texto]) => (
            <li key={nome}>
              <strong>{nome}</strong> {texto}
            </li>
          ))}
        </ul>
        <p className={e.regra}>Quando publicas, a que estava no site fica guardada nas versões. Podes sempre voltar a ela.</p>
      </Capitulo>

      <Capitulo
        id="seguranca"
        titulo="Apaguei uma lata sem querer"
        exemplo={
          <dl className="grid gap-4">
            <div>
              <dt className="font-semibold">O que é copiado</dt>
              <dd>Latas, unidades, fotos e desenhos do estúdio, uns segundos depois de cada mudança.</dd>
            </div>
            <div>
              <dt className="font-semibold">Para onde</dt>
              <dd>Para a Cloudflare, longe da base de dados. Fica uma cópia por dia.</dd>
            </div>
            <div>
              <dt className="font-semibold">Quem as vê</dt>
              <dd>Só a tua conta.</dd>
            </div>
          </dl>
        }
      >
        <ol className={e.passos}>
          <li>
            <span>
              Vai a <strong>Conta</strong> e procura uma cópia de um dia em que ela ainda lá estava.
            </span>
          </li>
          <li>
            <span>
              Toca em <strong>Repor o que falta</strong>. Volta só o que desapareceu.
            </span>
          </li>
        </ol>
        <p className={e.regra}>O que tens agora não muda. Se corrigiste um nome depois dessa cópia, a correção fica.</p>
        <LigacaoBotao href="/admin/conta" className="justify-self-start">
          Ver as cópias
        </LigacaoBotao>
      </Capitulo>
    </main>
  );
}
