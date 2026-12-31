-- Página pública da coleção, e versões guardadas no estúdio.

-- Tamanho da lata, para a mostrar à escala ao lado das outras
alter table public.variantes add column volume_ml integer check (volume_ml between 50 and 3000);

-- recortada: a foto já não tem fundo. cor: a que mais se vê na lata, para arrumar a coleção por cores
alter table public.fotos
  add column recortada boolean not null default false,
  add column cor text check (cor ~ '^#[0-9a-f]{6}$');

-- O que o dono quis guardar de um desenho: [{"em": "...", "lata": {...}}], a mais recente primeiro
alter table public.desenhos add column versoes jsonb not null default '[]'
  check (jsonb_typeof(versoes) = 'array' and jsonb_array_length(versoes) <= 20 and pg_column_size(versoes) < 65536);

-- ---------- o que é público ----------
-- Tudo o que a página da coleção mostra sai daqui, e só daqui. Corre com as permissões de quem
-- chama: um visitante não lê unidades, onde estão o preço, o lugar e as notas.
create function public.colecao_publica() returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_strip_nulls(jsonb_build_object(
    'numero', v.numero,
    'slug', v.slug,
    'marca', m.nome,
    'nome', p.nome,
    'edicao', case when lower(v.nome) <> 'original' then v.nome end,
    'tipo', case when v.tipo <> 'normal' then v.tipo end,
    'sabor', p.sabor,
    'ml', v.volume_ml,
    'descricao', v.descricao,
    'curiosidades', v.curiosidades,
    'lancamento', v.lancamento,
    'precisao', v.lancamento_precisao,
    'avaliacao', v.avaliacao,
    'fotos', (
      select jsonb_agg(jsonb_build_object('caminho', f.caminho, 'l', f.largura, 'a', f.altura,
        'recortada', f.recortada, 'cor', f.cor, 'origem', f.origem_url) order by f.ordem, f.id)
      from public.fotos f where f.variante_id = v.id
    )
  )) order by v.numero), '[]')
  from public.variantes v
  join public.produtos p on p.id = v.produto_id
  join public.marcas m on m.id = p.marca_id
  where v.publicada;
$$;
revoke execute on function public.colecao_publica() from public;
grant execute on function public.colecao_publica() to anon, authenticated;

-- ---------- funções que passam a conhecer as colunas novas ----------
-- A versão antiga sai, para não haver duas com o mesmo nome. Quem a chamava sem volume continua a poder.
drop function public.adicionar_lata(text, text, text, text, text, text, text, text, numeric);
-- Lata nova, já com a primeira unidade. Devolve o id da variante.
create function public.adicionar_lata(
  p_marca text,
  p_produto text,
  p_slug text,
  p_nome text default 'Original',
  p_sabor text default null,
  p_tipo text default 'normal',
  p_codigo_barras text default null,
  p_localizacao text default null,
  p_preco numeric default null,
  p_volume_ml integer default null
) returns bigint
language plpgsql set search_path = ''
as $$
declare
  v_dono uuid := (select auth.uid());
  v_produto bigint := private.produto_por_nome(p_marca, p_produto);
  v_slug text := p_slug;
  v_n integer := 1;
  v_id bigint;
begin
  if exists (
    select 1 from public.variantes v
    where v.owner_id = v_dono and v.produto_id = v_produto and lower(v.nome) = lower(btrim(p_nome))
  ) then
    raise exception 'lata_repetida';
  end if;

  if p_sabor is not null then
    update public.produtos set sabor = p_sabor where id = v_produto and sabor is null;
  end if;

  while exists (select 1 from public.variantes v where v.owner_id = v_dono and v.slug = v_slug) loop
    v_n := v_n + 1;
    v_slug := p_slug || '-' || v_n;
  end loop;

  insert into public.variantes (produto_id, slug, nome, tipo, codigo_barras, volume_ml)
  values (v_produto, v_slug, btrim(p_nome), p_tipo, p_codigo_barras, p_volume_ml)
  returning id into v_id;

  insert into public.unidades (variante_id, localizacao, preco) values (v_id, p_localizacao, p_preco);
  return v_id;
end;
$$;
revoke execute on function
  public.adicionar_lata(text, text, text, text, text, text, text, text, numeric, integer) from public, anon;
grant execute on function
  public.adicionar_lata(text, text, text, text, text, text, text, text, numeric, integer) to authenticated;

-- Igual à anterior, mais o volume, o recorte e a cor das fotos, e as versões dos desenhos.
-- As cópias antigas não têm estes campos: ficam vazios.
create or replace function public.repor_copia(p_copia jsonb) returns jsonb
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
        lancamento_precisao, codigo_barras, avaliacao, origens, publicada, volume_ml, criado_em, atualizado_em)
      values (v_lata.produto_id, v_lata.numero, v_lata.slug, v_lata.nome, v_lata.tipo, v_lata.descricao,
        v_lata.curiosidades, v_lata.lancamento, v_lata.lancamento_precisao, v_lata.codigo_barras, v_lata.avaliacao,
        v_lata.origens, v_lata.publicada, v_lata.volume_ml, v_lata.criado_em, v_lata.atualizado_em)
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
    insert into public.fotos (variante_id, caminho, ordem, largura, altura, origem_url, recortada, cor, criado_em)
    values ((v_ids ->> v_foto.variante_id::text)::bigint, v_foto.caminho, v_foto.ordem, v_foto.largura,
      v_foto.altura, v_foto.origem_url, coalesce(v_foto.recortada, false), v_foto.cor, v_foto.criado_em);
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
    insert into public.desenhos (ordem, rascunho, publicado, opiniao, notas, versoes, chave, criado_em, atualizado_em)
    values (v_desenho.ordem, v_desenho.rascunho, case when v_sem_desenhos then v_desenho.publicado end,
      v_desenho.opiniao, v_desenho.notas, coalesce(v_desenho.versoes, '[]'), v_desenho.chave, v_desenho.criado_em, v_desenho.atualizado_em);
    v_desenhos := v_desenhos + 1;
  end loop;

  perform private.acerta_contadores();
  return jsonb_build_object('variantes', v_latas, 'repetidas', v_repetidas, 'fotos', v_fotos,
    'unidades', v_unidades, 'desenhos', v_desenhos);
end;
$$;
