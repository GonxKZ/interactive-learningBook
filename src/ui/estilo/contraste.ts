/**
 * Cuentas de color para comprobar los tokens: de OKLCH a sRGB y contraste WCAG 2 y APCA.
 *
 * OKLab según Björn Ottosson (2020), que es la que usa CSS Color 4. APCA según la versión
 * W3 0.0.98G-4g de Andrew Somers, la que proponen los borradores de WCAG 3.
 */

/** sRGB con su curva de gamma, cada canal en [0, 1] si el color cabe en la gama. */
export type Rgb = readonly [rojo: number, verde: number, azul: number];

export interface Oklch {
  readonly l: number;
  readonly c: number;
  /** Tono en grados. */
  readonly h: number;
}

const gamma = (lineal: number): number =>
  lineal <= 0.0031308 ? 12.92 * lineal : 1.055 * Math.sign(lineal) * Math.abs(lineal) ** (1 / 2.4) - 0.055;

export function desdeOklch({ l, c, h }: Oklch): Rgb {
  const radianes = (h * Math.PI) / 180;
  const a = c * Math.cos(radianes);
  const b = c * Math.sin(radianes);
  const l3 = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m3 = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s3 = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    gamma(4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3),
    gamma(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3),
    gamma(-0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3),
  ];
}

/** Admite medio escalón de 8 bits de margen, lo que ya no se distingue en pantalla. */
export function enGamaSrgb(color: Rgb): boolean {
  const margen = 0.5 / 255;
  return color.every((canal) => canal >= -margen && canal <= 1 + margen);
}

const recortar = (canal: number): number => Math.min(1, Math.max(0, canal));

export function srgbHex(color: Rgb): string {
  return `#${color
    .map((canal) =>
      Math.round(recortar(canal) * 255)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/** Luminancia relativa de WCAG 2. */
export function luminancia(color: Rgb): number {
  const [r, g, b] = color.map((canal) => {
    const v = recortar(canal);
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * (r ?? 0) + 0.7152 * (g ?? 0) + 0.0722 * (b ?? 0);
}

/** Razón de contraste de WCAG 2, de 1 a 21. */
export function wcag(a: Rgb, b: Rgb): number {
  const [clara, oscura] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return ((clara ?? 0) + 0.05) / ((oscura ?? 0) + 0.05);
}

/** Luminancia de APCA: curva simple de exponente 2,4, sin el tramo lineal de sRGB. */
const luminanciaApca = ([r, g, b]: Rgb): number =>
  0.2126729 * recortar(r) ** 2.4 + 0.7151522 * recortar(g) ** 2.4 + 0.072175 * recortar(b) ** 2.4;

/**
 * Contraste de lectura Lc de un texto sobre un fondo. Positivo para texto oscuro sobre claro,
 * negativo para texto claro sobre oscuro; lo que importa es el valor absoluto.
 */
export function apca(texto: Rgb, fondo: Rgb): number {
  const umbral = 0.022;
  const suavizar = (y: number): number => (y > umbral ? y : y + (umbral - y) ** 1.414);
  const yTexto = suavizar(luminanciaApca(texto));
  const yFondo = suavizar(luminanciaApca(fondo));
  if (Math.abs(yFondo - yTexto) < 0.0005) return 0;
  if (yFondo > yTexto) {
    const contraste = (yFondo ** 0.56 - yTexto ** 0.57) * 1.14;
    return contraste < 0.1 ? 0 : (contraste - 0.027) * 100;
  }
  const contraste = (yFondo ** 0.65 - yTexto ** 0.62) * 1.14;
  return contraste > -0.1 ? 0 : (contraste + 0.027) * 100;
}
