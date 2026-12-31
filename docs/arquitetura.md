# Arquitetura

## Duas faces, uma aplicação

| Rota | Para quem | Prioridade |
| --- | --- | --- |
| `src/app/(public)` | Visitantes | Apresentar as latas e a coleção |
| `src/app/admin` | Só o dono da coleção | Rapidez no telemóvel, com uma mão |

As duas partilham a base de dados, a identidade e os componentes de `src/components/ui`. Não partilham layout: a galeria é editorial e o admin é uma ferramenta.

## Modelo de dados

```mermaid
erDiagram
  MARCA ||--o{ PRODUTO : tem
  PRODUTO ||--o{ VARIANTE : tem
  VARIANTE ||--o{ FOTO : mostra
  VARIANTE ||--o{ UNIDADE : existe_como
```

- **Produto** é a bebida, **variante** é um desenho ou edição, **unidade** é a lata que está na prateleira. Separar os três permite ter repetidas e várias edições da mesma bebida sem duplicar informação.
- **O código de barras não identifica uma variante.** Edições com desenhos diferentes podem partilhar o mesmo código, por isso ler um código devolve candidatas em vez de uma resposta única.
- **Cada foto e cada dado importado guarda a origem.** A importação sugere e a pessoa confirma.

## Segurança

- Row Level Security em todas as tabelas. O acesso é decidido na base de dados, não só na interface.
- Preços, localização e notas não têm leitura pública. Tudo o que a página da coleção mostra sai de uma só função, `colecao_publica()`, que corre com as permissões de quem a chama.
- Ter conta não dá permissão para gravar. Só escreve quem estiver numa lista de membros, e apenas nas suas próprias linhas.
- Todas as páginas têm política de conteúdo (CSP), HTTPS obrigatório e não abrem dentro de outros sites. A câmara só está autorizada no painel.
- A chave usada no browser é a publishable key da Supabase, que só vê o que as políticas permitem.

## Painel

- Corre todo no browser e fala diretamente com a Supabase. O servidor só entrega páginas prontas, iguais para toda a gente. Quem protege os dados são as regras da base de dados.
- Entra-se com a conta Google, pelo botão oficial. Não há palavras-passe guardadas nem chaves secretas no projeto.
- As gravações com vários passos (lata nova, mudança de nomes, apagar) são funções na base de dados: ou fica tudo gravado ou nada.
- A coleção é carregada de uma vez e guardada no aparelho. A pesquisa é local, por isso responde logo e continua a funcionar se a rede falhar com o painel aberto.
- A pesquisa separa o que bate certo do que é só parecido, para uma gralha não parecer um "não tens".
- O leitor de códigos de barras usa o do browser quando existe. Nos outros descarrega um, servido pelo próprio site.
- As fotos são reduzidas no aparelho antes do envio, em duas versões: ficha e lista. Se tiverem fundo branco, sai também aí (`recorte.ts`): uma lata em pé é um só bloco em cada linha e em cada coluna, por isso basta saber onde começa e onde acaba. Se o resultado não parecer uma lata, a foto fica como estava.
- Uma lata sem foto procura logo sugestões: primeiro na lista de latas à venda em Portugal (`src/lib/referencias.json`), depois no Open Food Facts. Também aceita o endereço de uma página de loja, que o servidor lê por `/api/fora`. Só fica gravada a que a pessoa escolher, com o endereço de onde veio.

## Coleção pública

- `/colecao` e `/colecao/<lata>` são a mesma página, já pronta. É o browser que vê no endereço que lata abrir, e assim 150 latas não custam mais processador do que uma.
- As latas vêm de `/api/colecao`, que lê uma cópia no Workers KV. A cópia é refeita depois de cada mudança no painel e de 6 em 6 horas. Se a base de dados estiver parada, a coleção continua no ar.
- Do painel chega-se com `?agora`, que lê diretamente da base de dados, para ver logo o que se acabou de mudar.
- A altura de cada lata é calculada a partir do volume e das proporções da foto recortada. Uma foto com fundo aparece como uma fotografia encostada à prateleira.
- Com cada foto guarda-se a cor por que se reconhece a lata. Serve para arrumar a coleção por cores e para pintar a página de cada lata; o fundo só se afasta dessa cor o necessário para o texto se ler.
- As latas voam da prateleira para a ficha com View Transitions. Onde não houver, ou se a pessoa preferir menos movimento, a página muda sem animação.

## Cópias de segurança

- O painel é o único sítio onde os dados mudam, por isso é ele que faz as cópias: segundos depois de cada mudança envia os dados e as fotos novas para `/api/copia`, que os guarda no Workers KV da Cloudflare. Fica uma cópia por dia, sem prazo para acabar.
- Não há chaves secretas. O pedido leva a sessão da pessoa e é a base de dados que confirma se é membro.
- Uma coleção vazia nunca substitui uma cópia com latas.
- No painel, "Repor o que falta" junta o que está numa cópia e já não está na base de dados, com as fotos. Não muda nem apaga nada, e dá número novo a uma lata se o antigo já estiver ocupado.
- Para uma base de dados nova, `node scripts/repor.mjs copia.json > repor.sql` transforma uma cópia descarregada do painel em SQL, para correr numa base de dados com as migrações aplicadas e sem latas. Se a conta for outra, junta-se `--dono <id>`.
- Uma tarefa agendada lê a base de dados de 6 em 6 horas, porque o plano grátis da Supabase pausa projetos sem uso.

## Estúdio

- Cada desenho tem um rascunho e uma versão publicada, na tabela `desenhos`, que só os membros leem.
- Publicar copia as versões publicadas para o Workers KV. A página inicial lê daí, por `/api/sabores`, e por isso não depende de a Supabase estar acordada. Sem nada publicado, mostra as seis latas que vêm no código.
- As mudanças ficam guardadas sozinhas no rascunho e podem ser anuladas. O que ainda não foi gravado segue num último pedido quando a página fecha, e sem rede o estúdio insiste até conseguir.
- Cada desenho guarda até 20 versões. Além das que a pessoa guarda, entram sozinhas a que sai do site ao publicar outra e a que lá estava antes de se começar a mexer. Destas últimas ficam só as cinco mais recentes.
- O editor só abre com dados acabados de ler, nunca com os guardados no aparelho, para uma mudança não apagar outra mais recente. Se o desenho for mudado noutro aparelho com a página aberta, passa a valer esse e dá para anular.
- Se a rede cair a meio de publicar, a cópia de segurança seguinte acerta o site com o que está marcado como publicado.
- Tudo o que chega ao site passa por `confere`, em `latas.ts`: um desenho com campos estranhos não é publicado.
- Os desenhos estão em `artes.js` (as seis latas de origem) e `padroes.js` (os outros), e as frutas em `frutas.js`. Todos recebem as cores e uma semente, dão a volta à lata sem costura e saem iguais em qualquer tamanho. `ideias.ts` sabe o nome de cada cor e que fruta e paleta combinam com cada desenho.
- Para juntar um desenho: a função em `padroes.js`, o número de cores em `latas.ts` e os nomes em `ideias.ts`.
- A pré-visualização (`/?previa`) usa os rascunhos guardados no próprio browser. Mais ninguém os vê.
- `medidas.js` tem as medidas das latas e `modelo.js` constrói o metal. A página inicial e o estúdio usam os mesmos.

## Latas sem 3D

A página inicial tenta abrir o WebGL e, se o aparelho recusar ou a placa gráfica falhar a meio, passa para `cena-plana.js`: corta o rótulo em tiras e coloca-as como se veriam numa superfície redonda. `/?diag` mostra o motivo no ecrã.

## Alojamento

| O quê | Onde |
| --- | --- |
| Site | Cloudflare Workers, com OpenNext |
| Endereço `krenergy.pt` | Domínio próprio, com DNS na Cloudflare, ligado diretamente ao site |
| Endereço de reserva `krenergy.pages.dev` | Cloudflare Pages, que entrega os pedidos ao site (pasta `endereco`) |
| Base de dados, login e fotos | Supabase |
| Código | GitHub |

O plano grátis da Cloudflare dá 10 ms de processador por pedido. As páginas públicas são geradas antes e servidas prontas, em vez de montadas a cada visita. O tempo à espera da base de dados não conta para esse limite.

## Estado

O modelo de dados e as regras de segurança estão implementados em `supabase/migrations`. A página inicial, a coleção pública e o painel estão feitos. Falta a importação de dados: ano, descrição e sabor.
