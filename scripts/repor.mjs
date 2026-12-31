// Converte uma cópia de segurança do painel em SQL.
// Uso: node scripts/repor.mjs copia.json [--dono <id da conta>] > repor.sql
import { readFileSync } from "node:fs";

const TABELAS = ["marcas", "produtos", "variantes", "fotos", "unidades", "desenhos"];
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const [ficheiro, opcao, dono] = process.argv.slice(2);
if (!ficheiro || (opcao && (opcao !== "--dono" || !ID.test(dono ?? "")))) {
  console.error("Uso: node scripts/repor.mjs copia.json [--dono <id da conta>] > repor.sql");
  process.exit(1);
}

// Colunas obrigatórias que as cópias mais antigas ainda não tinham
const NOVAS = { fotos: { recortada: false }, desenhos: { versoes: [] } };
// Nem todas tinham desenhos.
const copia = { desenhos: [], ...JSON.parse(readFileSync(ficheiro, "utf8")) };
const falta = TABELAS.filter((t) => !Array.isArray(copia[t]));
if (falta.length) throw new Error(`A cópia não tem: ${falta.join(", ")}`);

const texto = (v) => `'${JSON.stringify(v).replaceAll("'", "''")}'`;
const linhas = [
  "begin;",
  // Repor por cima de latas existentes misturava as duas coleções.
  "do $$ begin if exists (select 1 from public.marcas) then raise exception 'a base de dados já tem latas'; end if; end $$;",
];
for (const t of TABELAS) {
  const dados = copia[t].map((l) => ({
    ...NOVAS[t],
    ...l,
    ...(dono && { owner_id: dono }),
    // As fotos estão numa pasta com o id da conta.
    ...(dono && l.caminho && { caminho: l.caminho.replace(/^[^/]+/, dono) }),
  }));
  linhas.push(
    `insert into public.${t} overriding system value select * from jsonb_populate_recordset(null::public.${t}, ${texto(dados)}::jsonb);`,
    `select setval(pg_get_serial_sequence('public.${t}', 'id'), coalesce((select max(id) from public.${t}), 0) + 1, false);`,
  );
}
console.log([...linhas, "commit;"].join("\n"));
