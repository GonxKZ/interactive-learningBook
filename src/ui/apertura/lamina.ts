/**
 * La lámina de la mesa, impresa: el grabado, y dónde caen en él la tecla Intro y cada letra de la pantalla.
 *
 * Se usa al construir la página. El grabado va en un archivo aparte y hace de máscara: la página lo tiñe con su propia
 * tinta, y así el mismo dibujo vale para las dos páginas del pliego.
 */
import { camaraDeEstampa, proyectar } from '#dominio/grabado/geometria.ts';
import type { Punto } from '#dominio/grabado/geometria.ts';
import { grabar } from '#dominio/grabado/grabar.ts';
import type { Mirada } from '#dominio/montaje/camara.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { aplanar } from './aplanar.ts';
import { desdeNivel } from './descenso.ts';
import { enLaPantalla, ESQUINAS_DE_INTRO, LETRA } from './montajes/ordenador.ts';
import type { Linea } from './montajes/ordenador.ts';
import { cuadro, ESCALERA, LAMINA, LAMINA_DE_PIE, pantalla, T, TECLEO } from './pelicula.ts';

export interface Lamina {
  readonly mirada: Mirada;
  readonly ancho: number;
  readonly alto: number;
  /** Fuera de esta elipse el dibujo se ha desvanecido: centro y radios, en partes del ancho y del alto. */
  readonly vineta: { readonly en: Punto; readonly radios: Punto };
}

/** Los mismos números están en `apertura.css`, que es quien desvanece el dibujo. */
export const LAMINAS = {
  ancha: { mirada: LAMINA, ancho: 1720, alto: 800, vineta: { en: [0.72, 0.52], radios: [0.42, 0.6] } },
  'de-pie': {
    mirada: LAMINA_DE_PIE,
    ancho: 500,
    alto: 800,
    vineta: { en: [0.5, 0.52], radios: [0.96, 0.56] },
  },
} as const satisfies Record<string, Lamina>;
export type CualLamina = keyof typeof LAMINAS;

const enLaSala = (lamina: Lamina): Mirada => desdeNivel(ESCALERA, lamina.mirada, 0);

/** Las esquinas de lo que ocupa un sólido con todas sus copias. No hace falta que sea exacto. */
function esquinas(solido: Solido): readonly V3[] {
  const [x, y, z] = solido.en;
  if (solido.forma === 'hilo') return [solido.en, solido.hasta];
  if (solido.forma === 'nube' || solido.forma === 'hoja') return [solido.en];
  const { mide, copias } = solido;
  // Girado puede ocupar en cualquier dirección lo que mide su diagonal.
  const girado = solido.giro?.some((grados) => grados !== 0) === true;
  const radio = Math.hypot(...mide);
  const [mx, my, mz] = girado ? [radio, radio, radio] : mide;
  const lejos = (i: 0 | 1 | 2): number => ((copias?.cuantas[i] ?? 1) - 1) * (copias?.paso[i] ?? 0);
  return [x - mx / 2, x + mx / 2 + lejos(0)].flatMap((ex) =>
    [y - (girado ? my : 0), y + my + lejos(1)].flatMap((ey) =>
      [z - mz / 2, z + mz / 2 + lejos(2)].map((ez): V3 => [ex, ey, ez]),
    ),
  );
}

/** Lo que cuesta miles de trazos y en el papel no se distingue: los agujeros del suelo y lo que tapan los aparatos. */
const SOBRA = /^perforadas|^armario-\d+-puerta$/u;

/** Quita lo que no llega a verse: lo que cae fuera del marco o donde el dibujo ya se ha desvanecido. */
function soloLoQueSeVe(montaje: Montaje, lamina: Lamina): readonly Solido[] {
  const camara = camaraDeEstampa(montaje.pose, lamina.ancho, lamina.alto);
  const { en, radios } = lamina.vineta;
  return montaje.solidos.filter((solido) => {
    if (SOBRA.test(solido.id)) return false;
    const puntos = esquinas(solido).map((p) => proyectar(camara, p));
    const parte = (i: 0 | 1, mide: number): readonly [number, number] => {
      const valores = puntos.map((p) => p[i] / mide);
      return [Math.min(...valores), Math.max(...valores)];
    };
    const [x0, x1] = parte(0, lamina.ancho);
    const [y0, y1] = parte(1, lamina.alto);
    if (x1 < 0 || x0 > 1 || y1 < 0 || y0 > 1) return false;
    const cerca = (centro: number, a: number, b: number): number => Math.min(b, Math.max(a, centro)) - centro;
    return Math.hypot(cerca(en[0], x0, x1) / radios[0], cerca(en[1], y0, y1) / radios[1]) < 1;
  });
}

/** El montaje que se graba: la sala con el ordenador puesto en la mesa y la pantalla sin letras. */
export function montajeDeLamina(lamina: Lamina): Montaje {
  const plano = aplanar(cuadro(0).montaje, 1);
  const { mira, distancia, grados, altura } = enLaSala(lamina);
  const montaje = { ...plano, pose: { mira, distancia, grados, altura } };
  return {
    ...montaje,
    solidos: soloLoQueSeVe(montaje, lamina).map((solido): Solido =>
      solido.id.endsWith('/pantalla-cristal') ? { ...solido, impresos: [] } : solido,
    ),
  };
}

const TINTA =
  'path{fill:none;stroke:none}.f{fill:#000}.t,.i{fill:#fff}.c,.a{stroke:#fff;stroke-linejoin:round}' +
  '.i{font-family:monospace}.i.claro{stroke:#000;stroke-width:420;stroke-linejoin:round;paint-order:stroke}';
const RAYADO = {
  claro: '.r{stroke:#fff;stroke-width:calc(min(var(--t),.62)*var(--s)*10px)}.s{stroke:#fff}',
  // En papel oscuro la línea es clara, y lleva más líneas lo que recibe luz (véase `ui/libro/estampa.css`).
  oscuro:
    '.r{stroke:#fff;stroke-width:calc(clamp(.015,.4 - var(--t)*.62,.42)*var(--s)*10px)}.s{stroke:none}' +
    '.p{fill:#000;fill-opacity:.9}',
} as const;
export type Tema = keyof typeof RAYADO;

/** La tinta en blanco y el papel en negro, para usarlo de máscara. */
export function archivoDeLamina(cual: CualLamina, tema: Tema): string {
  const lamina = LAMINAS[cual];
  const { svg } = grabar(montajeDeLamina(lamina), { ...lamina, titulo: '' });
  return svg
    .replace(
      /^<svg [^>]*?(stroke-width="[^"]*") (viewBox="[^"]*")[^>]*>/u,
      `<svg xmlns="http://www.w3.org/2000/svg" width="${lamina.ancho}" height="${lamina.alto}" $1 $2><style>${TINTA}${RAYADO[tema]}</style>`,
    )
    .replace(/ data-pieza="[^"]*"/gu, '');
}

// --- Lo que va encima del grabado -----------------------------------------------------------------------------

const enElPapel = (lamina: Lamina): ((p: V3) => Punto) => {
  const { mira, distancia, grados, altura } = lamina.mirada;
  const camara = camaraDeEstampa({ mira, distancia, grados, altura }, lamina.ancho, lamina.alto);
  return (p) => proyectar(camara, p);
};
const cifra = (n: number): number => Math.round(n * 1000) / 1000;

/** El contorno de la tecla Intro en la lámina. */
export function teclaIntro(lamina: Lamina): readonly Punto[] {
  const papel = enElPapel(lamina);
  return ESQUINAS_DE_INTRO.map((p) => papel(p));
}

export interface Letra {
  readonly letra: string;
  /** De centímetros en el cristal a puntos de la lámina, como la espera `transform`. */
  readonly matriz: string;
  /** Segundos desde que se abre el libro hasta que se escribe. Sin él, ya estaba. */
  readonly cuando: number | null;
  /** Las que salen en la pantalla al final. */
  readonly respuesta: boolean;
}

/** Lo alta que es una letra de la pantalla, en centímetros. */
export const CUERPO = LETRA.cuerpo;

/** La línea que se está escribiendo empieza en el tercer renglón, detrás de la sangría; la orden, detrás del `$ `. */
const FRASE_EN = { renglon: 3, columna: 2 } as const;
const ORDEN_EN = { renglon: 6, columna: 2 } as const;
/** Lo que se espera desde que se abre el libro hasta la primera tecla. */
const RESPIRA = 0.5;

function seEscribe(renglon: number, columna: number): number | null {
  const desde = RESPIRA - T.escribe;
  if (renglon === FRASE_EN.renglon) return desde + (TECLEO[columna - FRASE_EN.columna] ?? 0);
  return renglon === ORDEN_EN.renglon && columna >= ORDEN_EN.columna ? desde + T.recupera : null;
}

/** Cuándo se ha acabado de escribir y ya solo falta la tecla. */
export const ESCRITO = RESPIRA - T.escribe + T.recupera + 0.3;

function sueltas(lamina: Lamina, { texto, en: [renglon, columna] }: Linea, respuesta: boolean): Letra[] {
  const papel = enElPapel(lamina);
  return Array.from(texto.replace('▌', ''), (letra, i): Letra => {
    const matriz = matrizEn(papel, renglon, columna + i, LETRA.pie);
    return { letra, matriz, cuando: respuesta ? null : seEscribe(renglon, columna + i), respuesta };
  }).filter(({ letra }) => letra !== ' ');
}

/** `baja` es lo que hay desde el centro del carácter hasta el punto en el que se apoya el dibujo. */
function matrizEn(papel: (p: V3) => Punto, renglon: number, columna: number, baja = 0): string {
  const [x, centro, z] = enLaPantalla(renglon, columna);
  const y = centro - baja;
  const [o, a, b] = [papel([x, y, z]), papel([x + 1, y, z]), papel([x, y - 1, z])];
  return `matrix(${[a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1], o[0], o[1]].map(cifra).join(' ')})`;
}

/** Todas las letras de la pantalla, cada una con la perspectiva que le toca. */
export function letrasDeLaPantalla(lamina: Lamina): readonly Letra[] {
  const antes = pantalla(-0.01);
  const despues = pantalla(T.sube + 1.7).slice(antes.length);
  return [
    ...antes.flatMap((linea) => sueltas(lamina, linea, false)),
    ...despues.flatMap((linea) => sueltas(lamina, linea, true)),
  ];
}

/** Dónde espera el cursor, detrás de la orden. */
export function cursorDeLaPantalla(lamina: Lamina): string {
  const orden = pantalla(-0.01).find(({ en: [renglon] }) => renglon === ORDEN_EN.renglon);
  const largo = orden?.texto.replace('▌', '').length ?? 0;
  return matrizEn(enElPapel(lamina), ORDEN_EN.renglon, largo);
}
