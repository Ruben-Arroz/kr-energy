<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="brand/svg/kr-horizontal-branco.svg">
    <img src="brand/svg/kr-horizontal-preto.svg" alt="KR Energy" width="420">
  </picture>
</p>

Catálogo e gestor de uma coleção de cerca de 150 latas de bebidas energéticas: uma galeria pública para as ver e um painel privado para as gerir a partir do telemóvel.

**Estado:** em desenvolvimento. A página inicial, a coleção pública e o painel privado estão feitos. A coleção ainda está a ser registada.

**Ver:** [krenergy.pt](https://krenergy.pt) e [krenergy.pt/colecao](https://krenergy.pt/colecao)

## O problema

Uma coleção com muitas edições da mesma bebida é difícil de gerir de memória. No supermercado, a pergunta é sempre a mesma: já tenho esta? O projeto responde a isso em segundos e, ao mesmo tempo, dá às latas um sítio onde possam ser vistas.

## Tecnologia

- Next.js 16 (App Router), React 19 e TypeScript
- Tailwind CSS 4 e Motion
- Three.js para as latas em 3D
- Supabase (Postgres, autenticação e ficheiros)
- Cloudflare Workers, através do OpenNext

As decisões e o modelo de dados estão em [docs/arquitetura.md](docs/arquitetura.md).

## A logo é código

As letras são desenhadas num plano, enroladas num cilindro e convertidas em curvas de Bézier com poucos pontos. Um só script gera todos os formatos: SVG, PDF, PNG, favicon e o componente usado no site.

```bash
npm run logo
```

Ficheiros e regras de uso em [brand](brand/README.md). As ideias que ficaram pelo caminho estão em [docs/logo](docs/logo/README.md).

## As latas são código

A página inicial mostra uma lata em 3D que roda com o scroll e troca de rótulo a cada volta. Os rótulos, o cenário e a lata, até ao rebite da anilha, são desenhados no browser, sem imagens nem modelos descarregados. Cada lata define também as cores do site.

No painel há um estúdio para desenhar latas novas: 17 desenhos de base, 19 frutas, paletas prontas e um botão que baralha tudo. Vê-se a lata de oito ângulos e o rótulo aberto, anula-se qualquer mudança e guardam-se versões. O site só mostra os desenhos que forem publicados aí. Está tudo em `src/components/latas`.

## A prateleira está à escala

Na [coleção](https://krenergy.pt/colecao), uma lata de 250 ml fica mais baixa do que uma de 500, como numa prateleira a sério. A altura não está escrita em lado nenhum: sai do volume e das proporções da foto recortada, porque só há uma altura que dá as duas coisas. O fundo branco das fotos é tirado no próprio aparelho, ao juntá-las à coleção.

## Correr localmente

Requer Node.js 20.9 ou superior.

```bash
npm install
cp .env.example .env.local
npm run dev
```

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Versão de produção |
| `npm run cf:preview` | Constrói e corre o site no motor da Cloudflare |
| `npm run lint` | ESLint |
| `npm run typecheck` | Verificação de tipos |
| `npm run logo` | Gera os ficheiros da marca |
| `node scripts/referencias.mjs` | Atualiza a lista de latas à venda em Portugal |

## Licença

O código está sob a [AGPL-3.0](LICENSE). O nome KR Energy, a logo e os ficheiros de `brand/` e `docs/logo/` não estão incluídos nessa licença: todos os direitos reservados. As marcas das bebidas pertencem aos respetivos donos. O símbolo Volta, em `src/components/latas/simbolo-volta.js`, é marca da SDR Portugal: serve só para testar o rótulo no painel e não pode ser reutilizado.
