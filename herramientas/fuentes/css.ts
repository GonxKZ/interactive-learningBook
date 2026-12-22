/** Reglas `@font-face` de la letra del libro y de sus respaldos. */
import type { Ajustes } from './respaldos.ts';

/** Fracción a porcentaje CSS con dos decimales como mucho: 1,0742 → «107.42%». */
export function porcentaje(fraccion: number): string {
  return `${Number((fraccion * 100).toFixed(2))}%`;
}

type Estilo = 'normal' | 'italic';
type Peso = number | readonly [minimo: number, maximo: number];

interface MetricasVerticales {
  readonly ascendente: number;
  readonly descendente: number;
  readonly separacion: number;
}

export interface CaraWeb {
  readonly familia: string;
  readonly peso: Peso;
  readonly estilo: Estilo;
  /** Dirección pública del archivo WOFF2. */
  readonly archivo: string;
  /** Valor de `unicode-range`. */
  readonly rango: string;
  readonly metricas: MetricasVerticales;
  /** Rasgos OpenType que la cara lleva encendidos siempre, como `NWID` en código. */
  readonly rasgosActivos?: readonly string[];
}

export interface CaraDeRespaldo {
  readonly familia: string;
  readonly peso: Peso;
  readonly estilo: Estilo;
  readonly locales: readonly string[];
  readonly ajustes: Ajustes;
}

function citar(texto: string): string {
  if (/['\\\n]/u.test(texto))
    throw new RangeError(`«${texto}» lleva una comilla, una barra o un salto de línea`);
  return `'${texto}'`;
}

const pesoCss = (peso: Peso): string => (typeof peso === 'number' ? String(peso) : `${peso[0]} ${peso[1]}`);

const metricasCss = ({ ascendente, descendente, separacion }: MetricasVerticales): readonly string[] => [
  `  ascent-override: ${porcentaje(ascendente)};`,
  `  descent-override: ${porcentaje(descendente)};`,
  `  line-gap-override: ${porcentaje(separacion)};`,
];

/**
 * `font-display: swap`: si la letra no ha llegado en el primer instante, el texto se lee con el respaldo y
 * cambia cuando llega. El respaldo ocupa lo mismo, así que al cambiar no se mueve nada. Las métricas van
 * fijadas para que la línea base caiga igual en todos los sistemas, lean estos la tabla que lean.
 */
export function reglaDeCara(cara: CaraWeb): string {
  const rasgos =
    cara.rasgosActivos !== undefined && cara.rasgosActivos.length > 0
      ? [`  font-feature-settings: ${cara.rasgosActivos.map(citar).join(', ')};`]
      : [];
  return [
    '@font-face {',
    `  font-family: ${citar(cara.familia)};`,
    `  src: url(${citar(cara.archivo)}) format('woff2');`,
    `  font-weight: ${pesoCss(cara.peso)};`,
    `  font-style: ${cara.estilo};`,
    '  font-display: swap;',
    `  unicode-range: ${cara.rango};`,
    ...rasgos,
    ...metricasCss(cara.metricas),
    '}',
  ].join('\n');
}

export function reglaDeRespaldo(cara: CaraDeRespaldo): string {
  return [
    '@font-face {',
    `  font-family: ${citar(cara.familia)};`,
    `  src: ${cara.locales.map((local) => `local(${citar(local)})`).join(', ')};`,
    `  font-weight: ${pesoCss(cara.peso)};`,
    `  font-style: ${cara.estilo};`,
    `  size-adjust: ${porcentaje(cara.ajustes.tamano)};`,
    ...metricasCss(cara.ajustes),
    '}',
  ].join('\n');
}
