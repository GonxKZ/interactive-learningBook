/**
 * Color tal como llega a la pantalla: sRGB de 8 bits por canal.
 *
 * El contraste se calcula con la fórmula de WCAG 2.2, que es la que decide si un texto se puede leer
 * (criterio 1.4.3). APCA, el método que propone el borrador de WCAG 3, se calcula también y se muestra
 * en el informe como segunda opinión.
 */

export interface Rgb {
  readonly r: number;
  readonly g: number;
  readonly b: number;
}

/** `a` va de 0 (transparente) a 1 (opaco). */
export interface Rgba extends Rgb {
  readonly a: number;
}

const linealizar = (canal: number): number => {
  const c = canal / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};
/** Los 256 valores enteros, calculados una vez: el contraste se mide en cientos de miles de píxeles. */
const LINEALES = Array.from({ length: 256 }, (_, canal) => linealizar(canal));
const lineal = (canal: number): number =>
  Number.isInteger(canal) ? (LINEALES[canal] ?? linealizar(canal)) : linealizar(canal);

/** Luminancia relativa de WCAG: 0 en el negro, 1 en el blanco. */
export function luminancia({ r, g, b }: Rgb): number {
  return 0.2126 * lineal(r) + 0.7152 * lineal(g) + 0.0722 * lineal(b);
}

/** Razón de contraste de WCAG, de 1 a 21. No importa cuál de los dos es el texto. */
export function contraste(a: Rgb, b: Rgb): number {
  const [clara, oscura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((clara ?? 0) + 0.05) / ((oscura ?? 0) + 0.05);
}

/**
 * WCAG llama texto grande al de 18 puntos, o 14 en negrita: 24 px y 18,67 px. Ese texto se conforma
 * con 3:1; el resto necesita 4,5:1.
 */
export function contrasteExigido(tamano: number, negrita: boolean): number {
  const grande = tamano >= 24 || (negrita && tamano >= 18.66);
  return grande ? 3 : 4.5;
}

/** Un color translúcido pintado encima de otro opaco, mezclados como hace el navegador. */
export function componer(frente: Rgba, fondo: Rgb): Rgb {
  const mezclar = (arriba: number, abajo: number): number => arriba * frente.a + abajo * (1 - frente.a);
  return { r: mezclar(frente.r, fondo.r), g: mezclar(frente.g, fondo.g), b: mezclar(frente.b, fondo.b) };
}

/*
 * APCA-W3 0.1.9, de Andrew Somers (Myndex). Las constantes son las publicadas con el algoritmo.
 * Devuelve Lc: positivo para texto oscuro sobre fondo claro, negativo al revés.
 */
const TRC = 2.4;
const UMBRAL_NEGRO = 0.022;
const CURVA_NEGRO = 1.414;
const DIFERENCIA_MINIMA = 0.0005;
const RECORTE_BAJO = 0.1;
const ESCALA = 1.14;
const DESPLAZAMIENTO = 0.027;

const luminanciaApca = ({ r, g, b }: Rgb): number => {
  const y = 0.2126729 * (r / 255) ** TRC + 0.7151522 * (g / 255) ** TRC + 0.072175 * (b / 255) ** TRC;
  return y > UMBRAL_NEGRO ? y : y + (UMBRAL_NEGRO - y) ** CURVA_NEGRO;
};

export function apca(texto: Rgb, fondo: Rgb): number {
  const yTexto = luminanciaApca(texto);
  const yFondo = luminanciaApca(fondo);
  if (Math.abs(yFondo - yTexto) < DIFERENCIA_MINIMA) return 0;
  if (yFondo > yTexto) {
    const sapc = (yFondo ** 0.56 - yTexto ** 0.57) * ESCALA;
    return sapc < RECORTE_BAJO ? 0 : (sapc - DESPLAZAMIENTO) * 100;
  }
  const sapc = (yFondo ** 0.65 - yTexto ** 0.62) * ESCALA;
  return sapc > -RECORTE_BAJO ? 0 : (sapc + DESPLAZAMIENTO) * 100;
}
