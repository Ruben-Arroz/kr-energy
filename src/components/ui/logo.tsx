import { LOGO } from "./logo-paths";

type LogoProps = {
  /** icone: até 100 px de altura. simbolo e vertical: acima disso. horizontal: cabeçalhos. */
  variante?: keyof typeof LOGO;
  className?: string;
};

/** Usa a cor do texto onde estiver (currentColor). */
export function Logo({ variante = "simbolo", className }: LogoProps) {
  const { viewBox, d } = LOGO[variante];
  return (
    <svg viewBox={viewBox} className={className} fill="currentColor" role="img" aria-label="KR Energy">
      <path fillRule="evenodd" d={d} />
    </svg>
  );
}
