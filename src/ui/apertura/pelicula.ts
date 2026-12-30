/**
 * «Una sola tecla»: la apertura entera como función del tiempo.
 *
 * El segundo 0 es cuando baja la tecla Intro. Antes, con segundos negativos, alguien termina de escribir la línea.
 * `cuadro(t)` no recuerda nada: dice qué hay en cada escala, desde dónde se mira y qué hora es en la memoria. Por eso
 * la película se puede parar, rebobinar, arrastrar o grabar fotograma a fotograma.
 */
import { estadoDelBanco, programar, TIEMPOS } from '#dominio/mundo/banco-ddr3.ts';
import { CAMPO, PROPORCION } from '#dominio/montaje/camara.ts';
import type { Mirada } from '#dominio/montaje/camara.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';
import { bajada, LETRA_EN, VASO_EN } from './bajada.ts';
import { anchoDelCuadro, curva, escalera, filmar } from './descenso.ts';
import type { Parada } from './descenso.ts';
import { INTRO, ordenador, porElCable, teclaDe } from './montajes/ordenador.ts';
import type { Linea } from './montajes/ordenador.ts';
import { MODULO_EN, placa } from './montajes/placa.ts';
import { sala } from './montajes/sala.ts';
import { limitar, tramo } from './montajes/utiles.ts';

const ASPECTO = 16 / 9;

/** Los momentos de la película, en segundos desde que baja la tecla. */
export const T = {
  escribe: -4.8,
  recupera: -1.7,
  cable: 0.3,
  dentro: 2.2,
  procesador: 3.4,
  pide: 3.95,
  ochoChips: 5.4,
  cae: 6.6,
  vasos: 10.2,
  abre: 11.8,
  canal: 14,
  sale: 18.2,
  repuesta: 21.5,
  chips: 24,
  otraVez: 25,
  vuelve: 26,
  hola: 28,
  mundo: 28.3,
  sube: 28.8,
  fin: 32,
} as const;

/**
 * Entre estos dos segundos la película llena la página. Antes y después se está fundiendo con el papel, y ahí no se para:
 * se verían a la vez el dibujo y el texto que hay debajo.
 */
export const EN_EL_AIRE = [0.95, 29.9] as const;

/** Las escalas, de fuera adentro. */
export const NIVEL = {
  sala: 0,
  ordenador: 1,
  placa: 2,
  modulo: 3,
  banco: 4,
  tesela: 5,
  celdas: 6,
  cristal: 7,
} as const;

const letrasDe = (texto: string): readonly string[] => Array.from(texto, (letra) => letra);
export const FRASE = 'puts("Hola, mundo");';
/** Cuándo cae cada tecla: deprisa, una duda antes de las comillas y deprisa otra vez. */
export const TECLEO: readonly number[] = (() => {
  let t: number = T.escribe;
  return letrasDe(FRASE).map(
    (letra, i) => (t += i === 5 ? 0.62 : letra === ' ' ? 0.15 : 0.085 + ((i * 7) % 5) * 0.016),
  );
})();

/** Los ocho datos de la ráfaga duran 5 ns. Los dos que llevan la frase se ven despacio, uno por segundo. */
const DATO = TIEMPOS.rafaga / 8;
const PRIMER_DATO = TIEMPOS.tRCD + TIEMPOS.CL;
/** La hora de la memoria, en nanosegundos: parada mientras se baja y a distintos pasos después. */
export const HORAS = [
  [T.abre, 0],
  // Lo que tarda la celda en repartir su carga es nuestro: la hoja de datos solo da la suma.
  [T.sale, 4],
  [T.repuesta, TIEMPOS.tRCD],
  [T.chips, PRIMER_DATO],
  [T.otraVez, PRIMER_DATO + DATO],
  [T.vuelve, PRIMER_DATO + 2 * DATO],
  [T.vuelve + 1.2, PRIMER_DATO + TIEMPOS.rafaga],
] as const;
export const reloj = curva(HORAS);
const PROGRAMA = programar([
  { orden: 'activar', fila: 0 },
  { orden: 'leer', columna: 0 },
  { orden: 'cerrar' },
]);

function teclas(t: number): ReadonlyMap<string, number> {
  const hundidas = new Map<string, number>();
  const pulsa = (tecla: string, cuando: number, dura: number): void => {
    const cuanto = tramo(cuando - 0.05, cuando, t) * (1 - tramo(cuando + dura, cuando + dura + 0.07, t));
    if (cuanto > 0) hundidas.set(tecla, Math.max(cuanto, hundidas.get(tecla) ?? 0));
  };
  for (const [i, letra] of letrasDe(FRASE).entries())
    for (const tecla of teclaDe(letra)) pulsa(tecla, TECLEO[i] ?? 0, 0.05);
  pulsa('↑', T.recupera, 0.09);
  // Baja al principio y no vuelve a subir hasta que la frase está en la pantalla.
  const intro = tramo(0, 0.09, t) * (1 - tramo(T.sube, T.sube + 0.12, t));
  if (intro > 0) hundidas.set('intro', intro);
  return hundidas;
}

export function pantalla(t: number): readonly Linea[] {
  const escritas = TECLEO.filter((cuando) => cuando <= t).length;
  const parpadea = Math.floor((t - T.recupera) / 0.42) % 2 === 0;
  const cursor = (t >= T.recupera && t < 0 && parpadea) || (t > T.fin - 1.6 && parpadea) ? '▌' : '';
  const acabada = t > T.hola;
  const linea = (texto: string, renglon: number, encendida = false): Linea => ({
    texto,
    encendida,
    en: [renglon, 0],
  });
  return [
    linea('#include <stdio.h>', 0),
    linea('int main(void) {', 2),
    linea(`  ${FRASE.slice(0, escritas)}${t < T.recupera && t > T.escribe - 0.6 ? '▌' : ''}`, 3, !acabada),
    linea('}', 4),
    linea(
      `${t >= T.recupera ? '$ cc hola.c && ./a.out' : '$ '}${acabada ? '' : cursor}`,
      6,
      t >= T.recupera && !acabada,
    ),
    ...(acabada ? [linea(t > T.mundo ? 'Hola, mundo' : 'Hola', 7, true)] : []),
  ];
}

/** Los renglones que hay antes de pulsar la tecla. Los que vengan detrás son la respuesta. */
export const SIN_RESPUESTA = pantalla(-0.01).length;

/** Lo que llega a las patas de los ocho chips en los dos primeros datos de la ráfaga. */
const RAFAGA = [
  ['01', '00', '02', '00', 'H', 'o', 'l', 'a'],
  [',', '␣', 'm', 'u', 'n', 'd', 'o', '00'],
] as const;

/** Cuánta luz de fuera llega. Dentro de la caja, poca: la justa para que lo que se enciende destaque. */
const luzDeFuera = curva([
  [0.5, 1],
  [2.4, 0.5],
  [3.6, 0.3],
  [5.7, 0.4],
  [7.6, 0.42],
  [8.6, 0.28],
  [10.2, 0.22],
  [12.5, 0.24],
  [14, 0.5],
  [18.2, 0.5],
  [19.6, 0.22],
  [22, 0.24],
  [24, 0.4],
  [26, 0.36],
  [28, 1],
]);

export interface Cuadro {
  readonly montaje: Montaje;
  readonly camara: Mirada;
  /** Metros que hay de lado a lado del cuadro. */
  readonly ancho: number;
  readonly claridad: number;
  /** De papel a materia, en círculo desde la tecla. */
  readonly materia: number;
  readonly desde: readonly [number, number, number];
  readonly levanta: number;
  /** El plano que abre las celdas: cuánto quita y hacia dónde mira. Gira con la cámara. */
  readonly corte: number;
  /** Lo que se suma a los grados del corte del montaje. */
  readonly gradosDeCorte: number;
}

function montar(t: number, ancho: number): Montaje {
  const antes = t <= T.abre;
  const { palabra, desvio, carga, dato } = estadoDelBanco(PROGRAMA, reloj(t));
  const encendida = tramo(T.cae - 0.2, T.cae + 0.5, t) * (1 - tramo(T.chips, T.chips + 0.8, t));
  const chips = tramo(T.ochoChips, T.ochoChips + 0.5, t) * (1 - 0.7 * tramo(T.vuelve, T.vuelve + 1, t));
  const vuelta = t > T.vuelve;
  const memoria = bajada({
    palabra: antes ? 0 : palabra,
    bit: antes ? 0 : limitar(desvio * 2),
    carga: antes ? 1 : carga,
    fila: encendida,
    ancho,
    chips: Array.from({ length: 8 }, () => chips),
    tapa: tramo(T.cae + 0.05, T.cae + 1, t) * (1 - tramo(T.chips - 0.9, T.chips - 0.2, t)),
    letras: RAFAGA[dato ?? RAFAGA.length] ?? null,
    // Lo que cruza es lo que ha perdido el condensador; al amplificar, el flujo se da la vuelta.
    pasada: antes ? 0 : limitar((1 - carga) / 0.42),
    // Cuando el corte ya está casi de cara: antes asomarían de canto.
    cristal: tramo(13.05, 13.7, t) * (1 - tramo(18.45, 18.9, t)),
  });
  const base = placa(
    {
      entrada:
        t > T.dentro && t < 4
          ? (t - T.dentro) / (T.procesador - T.dentro)
          : t > 26.8 && t < 27.8
            ? 1 - (t - 26.8) / 0.7
            : null,
      // Mientras espera se queda a media luz, y se apaga antes de que lleguen los datos.
      procesador:
        tramo(T.procesador - 0.05, T.procesador + 0.2, t) *
          (1 - 0.6 * tramo(T.pide, T.pide + 0.8, t)) *
          (1 - tramo(T.otraVez, T.vuelve, t)) +
        tramo(26.6, 26.8, t) * (1 - tramo(27.2, 27.9, t)),
      bus: vuelta
        ? { por: 1.6 - (t - T.vuelve) * 1.6, lineas: 'datos' }
        : t > T.pide
          ? { por: (t - T.pide) / (T.ochoChips - T.pide), lineas: 'ordenes' }
          : null,
      disipador: tramo(1.3, 2.7, t) * (1 - tramo(26.9, 27.9, t)),
    },
    memoria,
  );
  const maquina = ordenador(
    {
      pantalla: pantalla(t),
      teclas: teclas(t),
      rendija: (t > 0.02 && t < 1.5) || (t > 27.6 && t < T.sube + 0.1),
      senal: t > T.cable && t < 2.8 ? ((t - T.cable) / (T.dentro - T.cable)) * 1.06 : null,
      tapa: tramo(1, 2.4, t) * (1 - tramo(27, 28, t)),
    },
    base,
  );
  // La sala se ve al salir, cuando todavía es un grabado, y al volver, mientras no lo es otra vez.
  return sala(maquina, t < T.dentro || t > T.sube + 0.2);
}

/** Las escalas no dependen del instante: solo de lo que mide cada cosa. */
export const ESCALERA = escalera(montar(-9, 1));

/** Delante del módulo, donde la pared pasa a ser el suelo. */
export const DE_FRENTE = {
  nivel: NIVEL.placa,
  mira: [0, 21, MODULO_EN[2]],
  distancia: 172,
  grados: 0,
  altura: 4,
} as const;
/** La pantalla y el teclado, enteros. */
const EN_LA_MESA = {
  nivel: NIVEL.ordenador,
  mira: [0, 21.5, 4],
  distancia: 140,
  grados: -9,
  altura: 14,
} as const;
/** La lámina impresa, a lo ancho de las dos páginas: la pantalla y el teclado caen en la derecha. */
export const LAMINA = {
  nivel: NIVEL.ordenador,
  mira: [-30, 22, 6],
  distancia: 178,
  grados: -10,
  altura: 22,
} as const;
/** Y en una sola página, más alta que ancha. */
export const LAMINA_DE_PIE = {
  nivel: NIVEL.ordenador,
  mira: [5, 23, 4],
  distancia: 124,
  grados: -10,
  altura: 22,
} as const;
/** La esquina de la mesa con la taza y el cuaderno, que acompaña al título cuando va solo en su página. */
export const LAMINA_DE_LA_TAZA = {
  nivel: NIVEL.ordenador,
  mira: [-37.5, 0.2, 16],
  distancia: 75,
  grados: -10,
  altura: 26,
} as const;
/** Hasta dónde llega un grabado antes de desvanecerse, que no tiene marco: una elipse, en partes de la lámina. */
export interface Vineta {
  readonly en: readonly [x: number, y: number];
  readonly radios: readonly [x: number, y: number];
  /** Hasta qué parte del radio se ve entero. */
  readonly firme: number;
}
export const VINETAS = {
  ancha: { en: [0.7, 0.5], radios: [0.46, 0.72], firme: 0.62 },
  'de-pie': { en: [0.5, 0.5], radios: [0.96, 0.72], firme: 0.64 },
  taza: { en: [0.5, 0.5], radios: [0.72, 0.72], firme: 0.8 },
} as const satisfies Record<string, Vineta>;
/**
 * A doble página, por encima de esta altura el dibujo no llega al texto de entrada; por debajo, sí, porque ahí están la
 * taza y el cuaderno. Entre una y otra se funde. En partes del alto de la lámina.
 */
export const BAJO_EL_TEXTO = [0.53, 0.575] as const;

const enBanco = ESCALERA[NIVEL.banco]?.en ?? [0, 0, 0];
const enTesela = ESCALERA[NIVEL.tesela]?.en ?? [0, 0, 0];

const paradas = (lamina: Mirada): readonly Parada[] => [
  { t: 0, ...lamina, para: 0.25 },
  { t: 1.05, nivel: NIVEL.ordenador, mira: porElCable(0.3), distancia: 70, grados: 20, altura: 32 },
  { t: 1.8, nivel: NIVEL.ordenador, mira: porElCable(0.74), distancia: 62, grados: 34, altura: 30 },
  { t: 2.7, nivel: NIVEL.placa, mira: [62, 6, -20], distancia: 300, grados: 24, altura: 42 },
  { t: 3.6, nivel: NIVEL.placa, mira: [0, 4, 12], distancia: 190, grados: 12, altura: 34, para: 0.5 },
  { t: 4.8, nivel: NIVEL.placa, mira: [0, 8, -46], distancia: 104, grados: 2, altura: 16 },
  { t: 5.7, ...DE_FRENTE, para: 1 },
  {
    t: 7.75,
    nivel: NIVEL.modulo,
    mira: [enBanco[0] + 0.3, enBanco[1], enBanco[2] - 0.6],
    distancia: 11,
    grados: -9,
    altura: 74,
  },
  {
    t: 8.65,
    nivel: NIVEL.banco,
    mira: [enTesela[0] - 1, 0, enTesela[2]],
    distancia: 7.4,
    grados: -20,
    altura: 54,
  },
  { t: 9.4, nivel: NIVEL.tesela, mira: [0, 0, 0], distancia: 26, grados: -26, altura: 42 },
  // Una deriva muy lenta: quieto del todo parecería una foto.
  { t: 10.2, nivel: NIVEL.celdas, mira: LETRA_EN, distancia: 160, grados: -21, altura: 20 },
  { t: 12, nivel: NIVEL.celdas, mira: LETRA_EN, distancia: 148, grados: -18, altura: 19 },
  { t: 13, nivel: NIVEL.celdas, mira: [VASO_EN[0], -2, VASO_EN[2]], distancia: 40, grados: -56, altura: 14 },
  { t: 14, nivel: NIVEL.cristal, mira: [0, -2.1, 0], distancia: 13.4, grados: -84, altura: 9 },
  { t: 18.2, nivel: NIVEL.cristal, mira: [0, -2.3, 0], distancia: 11.4, grados: -78, altura: 11 },
  { t: 19.7, nivel: NIVEL.celdas, mira: LETRA_EN, distancia: 146, grados: -20, altura: 18 },
  { t: 21.6, nivel: NIVEL.celdas, mira: LETRA_EN, distancia: 158, grados: -23, altura: 21 },
  { t: 22.4, nivel: NIVEL.banco, mira: enTesela, distancia: 9, grados: -14, altura: 58 },
  { t: 24, ...DE_FRENTE, para: 2 },
  { t: 27, nivel: NIVEL.placa, mira: [20, 10, 0], distancia: 420, grados: 8, altura: 36 },
  { t: 28.1, ...EN_LA_MESA, para: 1.2 },
  { t: 31.4, ...lamina, para: 1 },
];

/** Dónde se imprime la lámina: con qué mirada y en qué proporción. */
export interface Marco {
  readonly lamina: Mirada;
  /** Ancho entre alto. */
  readonly aspecto: number;
}
export const A_DOBLE_PAGINA: Marco = { lamina: LAMINA, aspecto: ASPECTO };

/** La película está compuesta para 16:9. En un marco más estrecho la cámara se aparta para que no se corte nada. */
export function rodar({ lamina, aspecto }: Marco): (t: number) => Cuadro {
  const camara = filmar(ESCALERA, paradas(lamina));
  // El motor ya abre el campo por debajo de 4:3.
  const aparta = Math.max(1, ASPECTO / Math.max(aspecto, PROPORCION));
  // En un marco más alto que ancho, mirando casi de lado se vería por encima de las celdas: se mira más desde arriba.
  const empina = 20 * limitar(PROPORCION - aspecto);
  return (t) => {
    const puesta = camara(t);
    const enElCristal = tramo(12.6, 14, t) * (1 - tramo(18.2, 19.4, t));
    const enLasCeldas = tramo(8.8, 10, t) * (1 - tramo(21.7, 22.4, t)) * (1 - enElCristal);
    const deFrente =
      tramo(4.8, 5.7, t) * (1 - tramo(6.6, 7.6, t)) + tramo(23, 24, t) * (1 - tramo(26, 27, t));
    // Al cristal no hay que apartarse: no tiene lados que se puedan cortar.
    const lejos = 1 + (aparta - 1) * tramo(0.2, 1.2, t) * (1 - tramo(29.6, 31.2, t)) * (1 - enElCristal);
    const [x, y, z] = puesta.mira;
    const mirada = {
      ...puesta,
      // A lo ancho cabe poco de alto: se baja la vista, que lo que se mueve está debajo del óxido.
      mira: [x, y - 0.55 * enElCristal * (1 - limitar(PROPORCION - aspecto)), z] as const,
      distancia: puesta.distancia * lejos * (1 - 0.35 * enElCristal * limitar(PROPORCION - aspecto)),
      altura: puesta.altura + empina * (enLasCeldas + 0.6 * deFrente),
    };
    const ancho = anchoDelCuadro(ESCALERA, mirada, CAMPO, ASPECTO);
    return {
      montaje: montar(t, ancho),
      camara: mirada,
      ancho,
      claridad: luzDeFuera(t),
      materia: tramo(0.05, 0.95, t) * (1 - tramo(T.sube, T.sube + 1.1, t)),
      desde: INTRO,
      levanta: tramo(0, 0.9, t) * (1 - tramo(30, 31.4, t)),
      corte: 0.5 * tramo(8.95, 9.75, t) * (1 - tramo(21.7, 22.2, t)),
      // Se queda siempre de cara a quien mira.
      gradosDeCorte: 84 * tramo(12, 13.15, t) * (1 - tramo(18.75, 19.75, t)),
    };
  };
}

export const cuadro = rodar(A_DOBLE_PAGINA);
