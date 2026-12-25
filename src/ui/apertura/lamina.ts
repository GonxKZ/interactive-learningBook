/**
 * La lámina de la mesa, impresa: el grabado, y dónde caen en él la tecla Intro y cada letra de la pantalla.
 *
 * Se usa al construir la página. El grabado va en un archivo aparte y hace de máscara: la página lo tiñe con su propia
 * tinta, y así el mismo dibujo vale para las dos páginas del pliego.
 */
import { camaraDeEstampa, girar, mas, proyectar } from '#dominio/grabado/geometria.ts';
import type { Punto } from '#dominio/grabado/geometria.ts';
import { grabar } from '#dominio/grabado/grabar.ts';
import type { Mirada } from '#dominio/montaje/camara.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { aplanar } from './aplanar.ts';
import { desdeNivel } from './descenso.ts';
import { enLaPantalla, ESQUINAS_DE_INTRO, ESQUINAS_DE_LA_PANTALLA, LETRA } from './montajes/ordenador.ts';
import type { Linea } from './montajes/ordenador.ts';
import {
  cuadro,
  ESCALERA,
  LAMINA,
  LAMINA_DE_LA_TAZA,
  LAMINA_DE_PIE,
  pantalla,
  SIN_RESPUESTA,
  T,
  TECLEO,
  VINETAS,
} from './pelicula.ts';
import type { Vineta } from './pelicula.ts';

export interface Lamina {
  readonly mirada: Mirada;
  readonly ancho: number;
  readonly alto: number;
  /** Fuera de ella el dibujo se ha desvanecido. */
  readonly vineta: Vineta;
  /** Lo único que se graba, si no es la mesa entera con la sala detrás. */
  readonly solo?: readonly string[];
}

export const LAMINAS = {
  ancha: { mirada: LAMINA, ancho: 1720, alto: 800, vineta: VINETAS.ancha },
  'de-pie': { mirada: LAMINA_DE_PIE, ancho: 500, alto: 800, vineta: VINETAS['de-pie'] },
  taza: {
    mirada: LAMINA_DE_LA_TAZA,
    ancho: 460,
    alto: 380,
    vineta: VINETAS.taza,
    solo: ['taza', 'cuaderno', 'lapiz'],
  },
} as const satisfies Record<string, Lamina>;
export type CualLamina = keyof typeof LAMINAS;

const enLaSala = (lamina: Lamina): Mirada => desdeNivel(ESCALERA, lamina.mirada, 0);

/** Las esquinas de lo que ocupa un sólido con todas sus copias. */
function esquinas(solido: Solido): readonly V3[] {
  if (solido.forma === 'hilo') return [solido.en, solido.hasta];
  if (solido.forma === 'nube' || solido.forma === 'hoja') return [solido.en];
  const { en, mide, giro, copias } = solido;
  const cadaEsquina = (de: (x: 0 | 1, y: 0 | 1, z: 0 | 1) => V3): readonly V3[] =>
    ([0, 1] as const).flatMap((x) =>
      ([0, 1] as const).flatMap((y) => ([0, 1] as const).map((z) => de(x, y, z))),
    );
  const suyas = cadaEsquina((x, y, z) =>
    mas(en, girar([(x - 0.5) * mide[0], y * mide[1], (z - 0.5) * mide[2]], giro)),
  );
  if (copias === undefined) return suyas;
  const { cuantas, paso } = copias;
  const ultimas = cadaEsquina((x, y, z) => [
    x * (cuantas[0] - 1) * paso[0],
    y * (cuantas[1] - 1) * paso[1],
    z * (cuantas[2] - 1) * paso[2],
  ]);
  return ultimas.flatMap((lejos) => suyas.map((suya) => mas(suya, lejos)));
}

/** Lo que cuesta miles de trazos y no se ve, porque lo tapan los aparatos. */
const SOBRA = /^armario-\d+-puerta$/u;

/** Quita lo que no llega a verse: lo que cae fuera del marco o donde el dibujo ya se ha desvanecido. */
function soloLoQueSeVe(montaje: Montaje, lamina: Lamina): readonly Solido[] {
  const camara = camaraDeEstampa(montaje.pose, lamina.ancho, lamina.alto);
  const { solo } = lamina;
  const { en, radios } = lamina.vineta;
  return montaje.solidos.filter((solido) => {
    if (SOBRA.test(solido.id)) return false;
    if (solo !== undefined && !solo.includes(solido.pieza ?? '')) return false;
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
  'path{fill:none;stroke:none}.f{fill:#000}.t,.i{fill:#fff}' +
  '.c,.a,.f[stroke-width]{stroke:#fff;stroke-linejoin:round}' +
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

/** El contorno del cristal de la pantalla en la lámina. */
export function cristal(lamina: Lamina): readonly Punto[] {
  const papel = enElPapel(lamina);
  return ESQUINAS_DE_LA_PANTALLA.map((p) => papel(p));
}

/** Lo que ocupa una pieza en la lámina, de su esquina de arriba a la izquierda a la contraria, en partes de ella. */
export function ocupa(lamina: Lamina, pieza: string): readonly [desde: Punto, hasta: Punto] {
  const { pose, solidos } = montajeDeLamina(lamina);
  const camara = camaraDeEstampa(pose, lamina.ancho, lamina.alto);
  const puntos = solidos
    .filter((solido) => solido.pieza === pieza)
    .flatMap((solido) => esquinas(solido).map((p) => proyectar(camara, p)));
  const xs = puntos.map(([x]) => x / lamina.ancho);
  const ys = puntos.map(([, y]) => y / lamina.alto);
  return [
    [Math.min(...xs), Math.min(...ys)],
    [Math.max(...xs), Math.max(...ys)],
  ];
}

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
  const respuesta = pantalla(T.sube + 1.7).slice(SIN_RESPUESTA);
  return [
    ...pantalla(-0.01).flatMap((linea) => sueltas(lamina, linea, false)),
    ...respuesta.flatMap((linea) => sueltas(lamina, linea, true)),
  ];
}

/** Dónde espera el cursor, detrás de la orden. */
export function cursorDeLaPantalla(lamina: Lamina): string {
  const orden = pantalla(-0.01).find(({ en: [renglon] }) => renglon === ORDEN_EN.renglon);
  const largo = orden?.texto.replace('▌', '').length ?? 0;
  return matrizEn(enElPapel(lamina), ORDEN_EN.renglon, largo);
}
