-- Funções do painel privado. Correm com as permissões de quem as chama: as regras de
-- acesso das tabelas continuam a mandar. Cada uma grava tudo ou nada.

-- O painel pergunta isto depois do login, para avisar quem tem conta mas não tem acesso.
create function public.sou_membro() returns boolean
language sql stable set search_path = ''
as $$ select private.e_membro(); $$;

-- Encontra o produto pelos nomes, sem distinguir maiúsculas, e cria o que faltar.
create function private.produto_por_nome(p_marca text, p_produto text) returns bigint
language plpgsql set search_path = ''
as $$
declare
  v_dono uuid := (select auth.uid());
  v_marca bigint;
  v_produto bigint;
begin
  select m.id into v_marca from public.marcas m
  where m.owner_id = v_dono and lower(m.nome) = lower(btrim(p_marca));
  if v_marca is null then
    insert into public.marcas (nome) values (btrim(p_marca)) returning id into v_marca;
  end if;

  select p.id into v_produto from public.produtos p
  where p.owner_id = v_dono and p.marca_id = v_marca and lower(p.nome) = lower(btrim(p_produto));
  if v_produto is null then
    insert into public.produtos (marca_id, nome) values (v_marca, btrim(p_produto)) returning id into v_produto;
  end if;
  return v_produto;
end;
$$;

-- Apaga marcas e produtos que ficaram sem latas.
create function private.limpa_vazios() returns void
language plpgsql set search_path = ''
as $$
declare v_dono uuid := (select auth.uid());
begin
  delete from public.produtos p where p.owner_id = v_dono
    and not exists (select 1 from public.variantes v where v.owner_id = v_dono and v.produto_id = p.id);
  delete from public.marcas m where m.owner_id = v_dono
    and not exists (select 1 from public.produtos p where p.owner_id = v_dono and p.marca_id = m.id);
end;
$$;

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
  p_preco numeric default null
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

  insert into public.variantes (produto_id, slug, nome, tipo, codigo_barras)
  values (v_produto, v_slug, btrim(p_nome), p_tipo, p_codigo_barras)
  returning id into v_id;

  insert into public.unidades (variante_id, localizacao, preco) values (v_id, p_localizacao, p_preco);
  return v_id;
end;
$$;

-- Corrige os nomes de uma lata. Por omissão só muda esta: passa para a marca e o produto
-- indicados. Com p_todas, muda o nome da marca e do produto em todas as latas que os usam.
create function public.mudar_nomes(
  p_variante bigint,
  p_marca text,
  p_produto text,
  p_nome text,
  p_sabor text,
  p_todas boolean default false
) returns void
language plpgsql set search_path = ''
as $$
declare
  v_dono uuid := (select auth.uid());
  v_antes bigint;
  v_produto bigint;
  v_marca bigint;
begin
  select p.id, p.id, p.marca_id into v_antes, v_produto, v_marca
  from public.variantes v join public.produtos p on p.id = v.produto_id
  where v.id = p_variante and v.owner_id = v_dono;
  if v_produto is null then
    raise exception 'lata_inexistente';
  end if;

  if not p_todas then
    v_produto := private.produto_por_nome(p_marca, p_produto);
    select p.marca_id into v_marca from public.produtos p where p.id = v_produto;
  end if;

  if exists (
    select 1 from public.variantes v
    where v.owner_id = v_dono and v.produto_id = v_produto and v.id <> p_variante
      and lower(v.nome) = lower(btrim(p_nome))
  ) then
    raise exception 'lata_repetida';
  end if;

  -- Também serve para corrigir só as maiúsculas de um nome que já existia.
  update public.marcas set nome = btrim(p_marca) where id = v_marca and nome <> btrim(p_marca);
  -- Ao passar para um produto que já tem sabor, um campo vazio não o apaga.
  update public.produtos set
    nome = btrim(p_produto),
    sabor = case when v_produto = v_antes then p_sabor else coalesce(p_sabor, sabor) end
  where id = v_produto;
  update public.variantes set produto_id = v_produto, nome = btrim(p_nome) where id = p_variante;
  perform private.limpa_vazios();
end;
$$;

-- Apaga a lata e as suas unidades. Devolve os ficheiros das fotos, que se apagam à parte.
create function public.apagar_lata(p_variante bigint) returns text[]
language plpgsql set search_path = ''
as $$
declare
  v_dono uuid := (select auth.uid());
  v_fotos text[];
begin
  select coalesce(array_agg(f.caminho), '{}') into v_fotos
  from public.fotos f where f.owner_id = v_dono and f.variante_id = p_variante;
  delete from public.unidades where owner_id = v_dono and variante_id = p_variante;
  delete from public.variantes where owner_id = v_dono and id = p_variante;
  if not found then
    raise exception 'lata_inexistente';
  end if;
  perform private.limpa_vazios();
  return v_fotos;
end;
$$;

-- Só quem fez login chama estas funções.
revoke execute on function
  public.sou_membro(),
  private.produto_por_nome(text, text),
  private.limpa_vazios(),
  public.adicionar_lata(text, text, text, text, text, text, text, text, numeric),
  public.mudar_nomes(bigint, text, text, text, text, boolean),
  public.apagar_lata(bigint)
from public, anon;
grant execute on function
  public.sou_membro(),
  private.produto_por_nome(text, text),
  private.limpa_vazios(),
  public.adicionar_lata(text, text, text, text, text, text, text, text, numeric),
  public.mudar_nomes(bigint, text, text, text, text, boolean),
  public.apagar_lata(bigint)
to authenticated;

-- O Safari do iPhone não converte para WebP: aí as fotos seguem em JPEG.
update storage.buckets
set allowed_mime_types = array['image/webp', 'image/avif', 'image/jpeg']
where id = 'latas';
