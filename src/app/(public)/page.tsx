import Link from "next/link";
import { Inicio } from "@/components/latas/inicio";
import e from "@/components/latas/inicio.module.css";

export default function Home() {
  return (
    <Inicio>
      <section id="marca" className={e.marca}>
        <h2>Primeiro a coleção, depois a bebida</h2>
        <div>
          <p>
            A KR Energy ainda não está à venda. É a bebida que queremos fazer, e estas são as latas que já imaginámos
            para ela.
          </p>
          <p>Tudo começou com uma coleção: cerca de 150 latas de energéticos de todo o lado.</p>
        </div>
      </section>
      <section className={e.caminhos}>
        <div id="colecao">
          <h2>A minha coleção</h2>
          <p>Todas na mesma prateleira, à escala umas das outras. Cada lata tem a sua página.</p>
          <Link href="/colecao" className={e.entra}>
            Ver a coleção
          </Link>
        </div>
        <div id="apoiar">
          <h2>Apoiar a KR Energy</h2>
          <p>Uma forma de ajudar a pagar a primeira produção.</p>
          <p className={e.breve}>Em breve</p>
        </div>
      </section>
      <footer className={e.rodape}>
        <p>Sabores, nomes e rótulos provisórios.</p>
        <a href="https://github.com/Ruben-Arroz/kr-energy">Código no GitHub</a>
      </footer>
    </Inicio>
  );
}
