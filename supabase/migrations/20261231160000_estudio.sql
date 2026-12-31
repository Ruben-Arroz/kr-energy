-- Estúdio: os desenhos das latas KR. Só os membros os vêem.
-- O site não lê esta tabela. O que se publica é copiado para a Cloudflare (ver /api/sabores).
create table public.desenhos (
  id bigint generated always as identity primary key,
  owner_id uuid not null default auth.uid() references auth.users (id) on delete restrict,
  ordem integer not null default 0,
  -- O que se está a experimentar no painel
  rascunho jsonb not null check (jsonb_typeof(rascunho) = 'object' and pg_column_size(rascunho) < 8192),
  -- O que está no site. Vazio: não aparece.
  publicado jsonb check (jsonb_typeof(publicado) = 'object' and pg_column_size(publicado) < 8192),
  opiniao text check (opiniao in ('gosto', 'talvez', 'nao')),
  notas text check (length(notas) <= 2000),
  -- Reconhece o mesmo desenho ao repor uma cópia, mesmo que o id já seja outro
  chave uuid not null default gen_random_uuid(),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (owner_id, chave)
);
create index desenhos_dono_idx on public.desenhos (owner_id, ordem, id);

create trigger atualizacao before update on public.desenhos
  for each row execute function private.marca_atualizacao();

alter table public.desenhos enable row level security;
revoke all on public.desenhos from anon, authenticated;
grant select, insert, update, delete on public.desenhos to authenticated;

create policy leitura on public.desenhos for select to authenticated
  using (owner_id = (select auth.uid()) and (select private.e_membro()));
create policy criar on public.desenhos for insert to authenticated
  with check (owner_id = (select auth.uid()) and (select private.e_membro()));
create policy alterar on public.desenhos for update to authenticated
  using (owner_id = (select auth.uid()) and (select private.e_membro()))
  with check (owner_id = (select auth.uid()) and (select private.e_membro()));
create policy apagar on public.desenhos for delete to authenticated
  using (owner_id = (select auth.uid()) and (select private.e_membro()));

-- ---------- repor uma cópia ----------
-- Depois de inserir ids escolhidos, os contadores têm de ficar à frente deles. Mexer num
-- contador exige mais permissões do que as do painel, por isso só isto corre como dono da base.
create function private.acerta_contadores() returns void
language plpgsql security definer set search_path = ''
as $$
declare
  t text;
  v_maior bigint;
  v_contador bigint;
begin
  if not private.e_membro() then
    raise exception 'sem_acesso' using errcode = '42501';
  end if;
  foreach t in array array['marcas', 'produtos', 'variantes', 'fotos', 'unidades', 'desenhos'] loop
    execute format('select coalesce(max(id), 0) from public.%I', t) into v_maior;
    execute format('select last_value from %s', pg_get_serial_sequence('public.' || t, 'id')) into v_contador;
    if v_maior > v_contador then
      perform setval(pg_get_serial_sequence('public.' || t, 'id'), v_maior);
    end if;
  end loop;
end;
$$;

-- Junta à base de dados o que está na cópia e já lá não está. Nunca muda nem apaga o que existe.
-- Uma lata é a mesma se tiver o mesmo id e a mesma hora de criação: numa base refeita do zero,
-- o mesmo id pode ser hoje outra lata. O que voltar liga-se às marcas e produtos de agora.
create function public.repor_copia(p_copia jsonb) returns jsonb
language plpgsql set search_path = ''
as $$
declare
  v_dono uuid := (select auth.uid());
  v_marcas public.marcas[];
  v_produtos public.produtos[];
  v_marca public.marcas;
  v_produto public.produtos;
  v_lata public.variantes;
  v_foto public.fotos;
  v_unidade public.unidades;
  v_desenho public.desenhos;
  v_sem_desenhos boolean;
  -- Id de cada lata na cópia > id dela agora
  v_ids jsonb := '{}';
  v_id bigint;
  v_marca_id bigint;
  v_produto_id bigint;
  v_slug text;
  v_n integer;
  v_latas integer := 0;
  v_repetidas integer := 0;
  v_fotos integer := 0;
  v_unidades integer := 0;
  v_desenhos integer := 0;
begin
  if not private.e_membro() then
    raise exception 'sem_acesso' using errcode = '42501';
  end if;
  -- Ninguém numera uma lata nova a meio
  perform pg_advisory_xact_lock(hashtext('variantes'), hashtext(v_dono::text));

  select array_agg(r) into v_marcas
  from jsonb_populate_recordset(null::public.marcas, coalesce(p_copia -> 'marcas', '[]')) r where r.owner_id = v_dono;
  select array_agg(r) into v_produtos
  from jsonb_populate_recordset(null::public.produtos, coalesce(p_copia -> 'produtos', '[]')) r where r.owner_id = v_dono;

  for v_lata in
    select r.* from jsonb_populate_recordset(null::public.variantes, coalesce(p_copia -> 'variantes', '[]')) r
    where r.owner_id = v_dono order by r.id
  loop
    if exists (select 1 from public.variantes v
      where v.owner_id = v_dono and v.id = v_lata.id and v.criado_em = v_lata.criado_em) then
      v_ids := v_ids || jsonb_build_object(v_lata.id::text, v_lata.id);
      continue;
    end if;

    select (p).* into v_produto from unnest(v_produtos) p where (p).id = v_lata.produto_id;
    select (m).* into v_marca from unnest(v_marcas) m where (m).id = v_produto.marca_id;
    continue when v_produto.id is null or v_marca.id is null;

    -- O mesmo produto, se ainda existir, mesmo com outro nome. Senão, um com o nome que tinha.
    v_produto_id := null;
    select p.id into v_produto_id from public.produtos p
    where p.owner_id = v_dono and p.id = v_produto.id and p.criado_em = v_produto.criado_em;
    if v_produto_id is null then
      v_marca_id := null;
      select m.id into v_marca_id from public.marcas m
      where m.owner_id = v_dono and (lower(m.nome) = lower(v_marca.nome) or (m.id = v_marca.id and m.criado_em = v_marca.criado_em))
      order by lower(m.nome) = lower(v_marca.nome) desc limit 1;
      if v_marca_id is null then
        insert into public.marcas overriding system value select v_marca.*
        on conflict (id) do nothing returning id into v_marca_id;
        if v_marca_id is null then
          perform private.acerta_contadores();
          insert into public.marcas (nome, criado_em) values (v_marca.nome, v_marca.criado_em) returning id into v_marca_id;
        end if;
      end if;
      select p.id into v_produto_id from public.produtos p
      where p.owner_id = v_dono and p.marca_id = v_marca_id and lower(p.nome) = lower(v_produto.nome);
      if v_produto_id is null then
        v_produto.marca_id := v_marca_id;
        insert into public.produtos overriding system value select v_produto.*
        on conflict (id) do nothing returning id into v_produto_id;
        if v_produto_id is null then
          perform private.acerta_contadores();
          insert into public.produtos (marca_id, nome, sabor, criado_em)
          values (v_marca_id, v_produto.nome, v_produto.sabor, v_produto.criado_em) returning id into v_produto_id;
        end if;
      end if;
    end if;

    -- Já a voltou a registar: não se cria uma segunda igual
    if exists (select 1 from public.variantes v
      where v.owner_id = v_dono and v.produto_id = v_produto_id and lower(v.nome) = lower(v_lata.nome)) then
      v_repetidas := v_repetidas + 1;
      continue;
    end if;

    v_id := v_lata.id;
    v_lata.produto_id := v_produto_id;
    if exists (select 1 from public.variantes v where v.owner_id = v_dono and v.numero = v_lata.numero) then
      v_lata.numero := null;
    end if;
    v_slug := v_lata.slug;
    v_n := 1;
    while exists (select 1 from public.variantes v where v.owner_id = v_dono and v.slug = v_lata.slug) loop
      v_n := v_n + 1;
      v_lata.slug := v_slug || '-' || v_n;
    end loop;
    insert into public.variantes overriding system value select v_lata.*
    on conflict (id) do nothing returning id into v_lata.id;
    if v_lata.id is null then
      perform private.acerta_contadores();
      insert into public.variantes (produto_id, numero, slug, nome, tipo, descricao, curiosidades, lancamento,
        lancamento_precisao, codigo_barras, avaliacao, origens, publicada, criado_em, atualizado_em)
      values (v_lata.produto_id, v_lata.numero, v_lata.slug, v_lata.nome, v_lata.tipo, v_lata.descricao,
        v_lata.curiosidades, v_lata.lancamento, v_lata.lancamento_precisao, v_lata.codigo_barras, v_lata.avaliacao,
        v_lata.origens, v_lata.publicada, v_lata.criado_em, v_lata.atualizado_em)
      returning id into v_lata.id;
    end if;
    v_ids := v_ids || jsonb_build_object(v_id::text, v_lata.id);
    v_latas := v_latas + 1;
  end loop;

  for v_foto in
    select r.* from jsonb_populate_recordset(null::public.fotos, coalesce(p_copia -> 'fotos', '[]')) r
    where r.owner_id = v_dono and v_ids ? r.variante_id::text order by r.id
  loop
    continue when exists (select 1 from public.fotos f where f.caminho = v_foto.caminho);
    insert into public.fotos (variante_id, caminho, ordem, largura, altura, origem_url, criado_em)
    values ((v_ids ->> v_foto.variante_id::text)::bigint, v_foto.caminho, v_foto.ordem, v_foto.largura,
      v_foto.altura, v_foto.origem_url, v_foto.criado_em);
    v_fotos := v_fotos + 1;
  end loop;

  for v_unidade in
    select r.* from jsonb_populate_recordset(null::public.unidades, coalesce(p_copia -> 'unidades', '[]')) r
    where r.owner_id = v_dono and v_ids ? r.variante_id::text order by r.id
  loop
    v_id := (v_ids ->> v_unidade.variante_id::text)::bigint;
    continue when exists (select 1 from public.unidades u
      where u.owner_id = v_dono and u.variante_id = v_id and u.criado_em = v_unidade.criado_em);
    insert into public.unidades (variante_id, localizacao, preco, comprada_em, estado, notas, criado_em, atualizado_em)
    values (v_id, v_unidade.localizacao, v_unidade.preco, v_unidade.comprada_em, v_unidade.estado,
      v_unidade.notas, v_unidade.criado_em, v_unidade.atualizado_em);
    v_unidades := v_unidades + 1;
  end loop;

  -- Se só faltam alguns desenhos, voltam por publicar: nada vai para o site sem o dono querer.
  -- Se não há nenhum, perdeu-se tudo, e voltam como estavam.
  v_sem_desenhos := not exists (select 1 from public.desenhos d where d.owner_id = v_dono);
  for v_desenho in
    select r.* from jsonb_populate_recordset(null::public.desenhos, coalesce(p_copia -> 'desenhos', '[]')) r
    where r.owner_id = v_dono order by r.id
  loop
    continue when exists (select 1 from public.desenhos d
      where d.owner_id = v_dono and d.chave = v_desenho.chave);
    insert into public.desenhos (ordem, rascunho, publicado, opiniao, notas, chave, criado_em, atualizado_em)
    values (v_desenho.ordem, v_desenho.rascunho, case when v_sem_desenhos then v_desenho.publicado end,
      v_desenho.opiniao, v_desenho.notas, v_desenho.chave, v_desenho.criado_em, v_desenho.atualizado_em);
    v_desenhos := v_desenhos + 1;
  end loop;

  perform private.acerta_contadores();
  return jsonb_build_object('variantes', v_latas, 'repetidas', v_repetidas, 'fotos', v_fotos,
    'unidades', v_unidades, 'desenhos', v_desenhos);
end;
$$;

revoke execute on function private.acerta_contadores(), public.repor_copia(jsonb) from public, anon;
grant execute on function private.acerta_contadores(), public.repor_copia(jsonb) to authenticated;
