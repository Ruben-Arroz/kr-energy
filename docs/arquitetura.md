# Arquitetura

## Duas faces, uma aplicação

| Rota | Para quem | Prioridade |
| --- | --- | --- |
| `src/app/(public)` | Visitantes | Apresentar as latas |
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
- Preços, localização e notas não têm leitura pública.
- Ter conta não dá permissão para gravar. Só escreve quem estiver numa lista de membros, e apenas nas suas próprias linhas.
- A chave usada no browser é a publishable key da Supabase, que só vê o que as políticas permitem.

## Painel

- Corre todo no browser e fala diretamente com a Supabase. O servidor só entrega páginas prontas, iguais para toda a gente. Quem protege os dados são as regras da base de dados.
- Entra-se com a conta Google, pelo botão oficial. Não há palavras-passe guardadas nem chaves secretas no projeto.
- As gravações com vários passos (lata nova, mudança de nomes, apagar) são funções na base de dados: ou fica tudo gravado ou nada.
- A coleção é carregada de uma vez e guardada no aparelho. A pesquisa é local, por isso responde logo e continua a funcionar se a rede falhar com o painel aberto.
- A pesquisa separa o que bate certo do que é só parecido, para uma gralha não parecer um "não tens".
- O leitor de códigos de barras usa o do browser quando existe. Nos outros descarrega um, servido pelo próprio site.
- As fotos são reduzidas no aparelho antes do envio, em duas versões: ficha e lista.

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

O modelo de dados e as regras de segurança estão implementados em `supabase/migrations`. A página inicial e o painel estão feitos. A galeria ainda não.
