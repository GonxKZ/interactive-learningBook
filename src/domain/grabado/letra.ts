/**
 * La letra de los letreros. Es la misma en la estampa impresa y en el motor que la levanta: los dos la toman de aquí, y al
 * despegarse de la página no cambia ni de forma, ni de tamaño, ni de color.
 */
import { limitar } from '../montaje/algebra.ts';

/** La de interfaz, salvo en lo que es código. La familia es la del token de `tokens.css`. */
export const LETRAS = {
  interfaz: { token: '--letra-interfaz', peso: 600 },
  codigo: { token: '--letra-codigo', peso: 400 },
} as const;

/** El `cuerpo` de un impreso es el alto del renglón. La letra, lo que en CSS es `font-size`, mide esta parte. */
export const PARTE_DE_LETRA = 0.86;
/** De la mitad del renglón a la línea en la que se apoya la letra, en cuerpos. */
export const LINEA_BASE = 0.29;
/** Cuánto acento toma una cara encendida del todo. El resto es papel. */
export const TINTE_DE_LA_LUZ = 0.92;

/** Lo que mide la letra que se ve. Es lo que tiene que llegar a 9 píxeles. */
export const tamanoDeLetra = (cuerpo: number): number => cuerpo * PARTE_DE_LETRA;

/** Lo que mide de alto, en píxeles de la pantalla, la letra más pequeña que se puede leer. */
export const LEGIBLE = 9;
/** Lo que se agranda como mucho un letrero que se queda corto. */
export const TOPE = 1.2;

/**
 * Cuántas veces su tamaño se enseña una letra que se ve de `mide` píxeles, o `null` si no se enseña. A la que se queda corta
 * por poco se le agranda lo que le falta para leerse, hasta su tope. Al acercarse a ella nunca se ve menor, ni da un salto.
 */
export const aCuanto = (mide: number, tope: number, minima = LEGIBLE): number | null =>
  mide * tope < minima ? null : Math.min(tope, Math.max(1, LEGIBLE / mide));

type Tema = 'claro' | 'oscuro';

/** Con cuánta luz se lee mejor la letra contraria a la del tema. Vale para los ocho volúmenes: cambia el tono, no la claridad. */
export const CRUCE: Readonly<Record<Tema, number>> = { claro: 0.905, oscuro: 0.615 };
/** Cuánto antes del cruce empieza la tinta a irse al negro o al blanco, en cuánto llega, y lo que tarda en volver. */
export const EMPUJE = { antes: 0.3, durante: 0.2, vuelta: 0.09 } as const;

export interface ColorDeLetra {
  readonly token: '--tinta' | '--sobre-acento';
  /** Hacia dónde se empuja ese color, y cuánto, de 0 a 1. */
  readonly hacia: 'black' | 'white';
  readonly cuanto: number;
}

/**
 * De qué color va la letra en una pieza del grabado, según la luz que lleva. Es la tinta de la página mientras se lea.
 * Una cara a medio encender pide negro o blanco, y una encendida del todo, la letra que va sobre el acento.
 */
export function colorDeLetra(luz: number, tema: Tema): ColorDeLetra {
  const cruce = CRUCE[tema];
  const [suyo, contrario] = tema === 'claro' ? (['black', 'white'] as const) : (['white', 'black'] as const);
  if (luz <= cruce)
    return { token: '--tinta', hacia: suyo, cuanto: limitar((luz - cruce + EMPUJE.antes) / EMPUJE.durante) };
  return { token: '--sobre-acento', hacia: contrario, cuanto: 1 - limitar((luz - cruce) / EMPUJE.vuelta) };
}

/** Con más luz que esta, una cara cuenta como encendida: la letra del color del dato cambia de color para que se lea. */
export const LUZ_CON_HUECO = 0.05;

/** El color liso de una cara con esa luz. */
function colorDeLaCaraEnCss(luz: number): string {
  const parte = Math.round(luz * TINTE_DE_LA_LUZ * 100);
  return parte === 0 ? 'var(--papel)' : `color-mix(in srgb, var(--acento) ${String(parte)}%, var(--papel))`;
}

/**
 * El color del hueco que deja la letra en el rayado, para que las líneas de la cara no se coman el contraste. Lo deja
 * siempre en lo encendido y si va en el color del acento, que se lee peor que la tinta. En oscuro, además, toda la letra:
 * ahí las líneas son de su mismo color. Donde no hace falta, transparente.
 */
export function colorDelHuecoEnCss(luz: number, tinta: 'tinta' | 'acento' | 'claro' = 'tinta'): string {
  if (tinta === 'claro') return 'var(--papel)';
  const cara = colorDeLaCaraEnCss(luz);
  return luz > LUZ_CON_HUECO || tinta === 'acento' ? cara : `light-dark(transparent, ${cara})`;
}

/** Lo mismo que `colorDeLetra`, escrito en CSS para los dos temas. */
export function colorDeLetraEnCss(luz: number): string {
  const [claro, oscuro] = (['claro', 'oscuro'] as const).map((tema) => {
    const { token, hacia, cuanto } = colorDeLetra(luz, tema);
    const parte = Math.round(cuanto * 100);
    return parte === 0 ? `var(${token})` : `color-mix(in srgb, ${hacia} ${String(parte)}%, var(${token}))`;
  });
  return claro === oscuro ? String(claro) : `light-dark(${String(claro)}, ${String(oscuro)})`;
}
