-- Catálogo: marca > produto > variante > unidade física, mais as fotos de cada variante.
-- Leitura pública de tudo menos unidades. Escrita só para membros, cada um nas suas linhas.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- ---------- quem pode escrever ----------
-- Ter conta não chega: só quem estiver nesta lista tem permissão para gravar.
create table private.membros (
  user_id uuid primary key references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);
alter table private.membros enable row level security;

create function private.e_membro() returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from private.membros where user_id = (select auth.uid()));
$$;
revoke execute on function private.e_membro() from public;
grant execute on function private.e_membro() to authenticated;

create function private.marca_atualizacao() returns trigger
language plpgsql set search_path = ''
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

-- ---------- tabelas ----------
create table public.marcas (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  nome text not null check (btrim(nome) <> ''),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (owner_id, id)
);
create unique index marcas_nome_idx on public.marcas (owner_id, lower(nome));

create table public.produtos (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  marca_id bigint not null,
  nome text not null check (btrim(nome) <> ''),
  sabor text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (owner_id, id),
  -- A chave dupla impede ligar um produto à marca de outra pessoa.
  foreign key (owner_id, marca_id) references public.marcas (owner_id, id) on delete restrict
);
create unique index produtos_nome_idx on public.produtos (owner_id, marca_id, lower(nome));

create table public.variantes (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  produto_id bigint not null,
  -- Número de arquivo. O 0 está reservado para a lata KR.
  numero integer not null check (numero >= 0),
  -- Endereço da página da lata: /colecao/<slug>
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nome text not null default 'Original' check (btrim(nome) <> ''),
  tipo text not null default 'normal'
    check (tipo in ('normal', 'edicao_limitada', 'patrocinio', 'colaboracao')),
  descricao text,
  curiosidades text,
  lancamento date,
  lancamento_precisao text
    check (lancamento_precisao in ('dia', 'mes', 'ano', 'aproximado')),
  -- Sem unicidade: desenhos diferentes podem partilhar o mesmo código.
  codigo_barras text check (codigo_barras ~ '^[0-9]{8,14}$'),
  avaliacao numeric(3, 2) check (avaliacao between 0 and 5),
  -- De onde veio cada campo importado: {"descricao": {"url": "...", "em": "2026-12-28"}}
  origens jsonb not null default '{}' check (jsonb_typeof(origens) = 'object'),
  publicada boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (owner_id, id),
  unique (owner_id, numero),
  unique (owner_id, slug),
  check ((lancamento is null) = (lancamento_precisao is null)),
  foreign key (owner_id, produto_id) references public.produtos (owner_id, id) on delete restrict
);
create index variantes_produto_idx on public.variantes (owner_id, produto_id);
create index variantes_codigo_idx on public.variantes (codigo_barras) where codigo_barras is not null;

create table public.fotos (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  variante_id bigint not null,
  caminho text not null unique,
  ordem integer not null default 0,
  largura integer check (largura > 0),
  altura integer check (altura > 0),
  -- Vazio quando a foto foi carregada à mão.
  origem_url text,
  criado_em timestamptz not null default now(),
  foreign key (owner_id, variante_id) references public.variantes (owner_id, id) on delete cascade
);
create index fotos_variante_idx on public.fotos (owner_id, variante_id, ordem);

create table public.unidades (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  variante_id bigint not null,
  localizacao text,
  preco numeric(8, 2) check (preco >= 0),
  comprada_em date,
  estado text check (estado in ('cheia', 'vazia', 'danificada')),
  notas text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  foreign key (owner_id, variante_id) references public.variantes (owner_id, id) on delete restrict
);
create index unidades_variante_idx on public.unidades (owner_id, variante_id);

-- ---------- automatismos ----------
-- Sem número indicado, a variante recebe o seguinte. Começa em 1.
create function private.numera_variante() returns trigger
language plpgsql set search_path = ''
as $$
begin
  if new.numero is null then
    perform pg_advisory_xact_lock(hashtext('variantes'), hashtext(new.owner_id::text));
    select coalesce(max(v.numero), 0) + 1 into new.numero
    from public.variantes v where v.owner_id = new.owner_id;
  end if;
  return new;
end;
$$;
create trigger numera before insert on public.variantes
  for each row execute function private.numera_variante();

create trigger atualizacao before update on public.marcas
  for each row execute function private.marca_atualizacao();
create trigger atualizacao before update on public.produtos
  for each row execute function private.marca_atualizacao();
create trigger atualizacao before update on public.variantes
  for each row execute function private.marca_atualizacao();
create trigger atualizacao before update on public.unidades
  for each row execute function private.marca_atualizacao();

-- ---------- permissões ----------
alter table public.marcas enable row level security;
alter table public.produtos enable row level security;
alter table public.variantes enable row level security;
alter table public.fotos enable row level security;
alter table public.unidades enable row level security;

revoke all on public.marcas, public.produtos, public.variantes, public.fotos, public.unidades
  from anon, authenticated;
grant select on public.marcas, public.produtos, public.variantes, public.fotos to anon;
grant select, insert, update, delete
  on public.marcas, public.produtos, public.variantes, public.fotos, public.unidades to authenticated;

create policy leitura on public.marcas for select to anon, authenticated using (true);
create policy leitura on public.produtos for select to anon, authenticated using (true);
create policy leitura on public.variantes for select to anon, authenticated
  using (publicada or owner_id = (select auth.uid()));
-- A subconsulta respeita as regras de variantes: foto de variante escondida fica escondida.
create policy leitura on public.fotos for select to anon, authenticated
  using (exists (select 1 from public.variantes v where v.id = variante_id));
create policy leitura on public.unidades for select to authenticated
  using (owner_id = (select auth.uid()) and (select private.e_membro()));

do $$
declare t text;
begin
  foreach t in array array['marcas', 'produtos', 'variantes', 'fotos', 'unidades'] loop
    execute format('create policy criar on public.%I for insert to authenticated
      with check (owner_id = (select auth.uid()) and (select private.e_membro()))', t);
    execute format('create policy alterar on public.%I for update to authenticated
      using (owner_id = (select auth.uid()) and (select private.e_membro()))
      with check (owner_id = (select auth.uid()) and (select private.e_membro()))', t);
    execute format('create policy apagar on public.%I for delete to authenticated
      using (owner_id = (select auth.uid()) and (select private.e_membro()))', t);
  end loop;
end;
$$;

-- ---------- ficheiros das fotos ----------
-- Caminho: <id do dono>/<ficheiro>. Só imagens já convertidas e até 1 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('latas', 'latas', true, 1048576, array['image/webp', 'image/avif']);

create policy latas_dono on storage.objects for all to authenticated
  using (bucket_id = 'latas' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.e_membro()))
  with check (bucket_id = 'latas' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select private.e_membro()));
