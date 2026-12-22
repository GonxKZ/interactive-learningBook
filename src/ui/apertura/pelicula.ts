/**
 * «Una sola tecla»: la apertura entera como función del tiempo.
 *
 * El segundo 0 es cuando baja la tecla Intro. Antes, con segundos negativos, alguien termina de escribir la línea.
 * `cuadro(t)` no recuerda nada: dice qué hay en cada escala, desde dónde se mira y qué hora es en la memoria. Por eso
 * la película se puede parar, rebobinar, arrastrar o grabar fotograma a fotograma.
 */
import { estadoDelBanco, programar } from '#dominio/mundo/banco-ddr3.ts';
import { CAMPO } from '#dominio/montaje/camara.ts';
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
  cable: 0.4,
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
const FRASE = 'puts("Hola, mundo");';
/** Cuándo cae cada tecla: deprisa, una duda antes de las comillas y deprisa otra vez. */
const TECLEO: readonly number[] = (() => {
  let t: number = T.escribe;
  return letrasDe(FRASE).map(
    (letra, i) => (t += i === 5 ? 0.62 : letra === ' ' ? 0.15 : 0.085 + ((i * 7) % 5) * 0.016),
  );
})();

/** La hora de la memoria, en nanosegundos: parada mientras se baja y a distintos pasos después. */
export const reloj = curva([
  [T.abre, 0],
  [T.sale, 4],
  [T.repuesta, 13.75],
  [T.chips, 27.5],
  [T.vuelve, 32.5],
]);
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

function pantalla(t: number): readonly Linea[] {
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

/** Lo que llega a las patas de los ocho chips en los dos primeros datos de la ráfaga. */
const RAFAGA = [
  ['01', '00', '02', '00', 'H', 'o', 'l', 'a'],
  [',', '␣', 'm', 'u', 'n', 'd', 'o', '00'],
] as const;

/** Cuánta luz de fuera llega. Dentro de la caja, casi ninguna. */
const luzDeFuera = curva([
  [0.5, 1],
  [2.4, 0.42],
  [3.6, 0.16],
  [5.7, 0.13],
  [7.6, 0.3],
  [8.6, 0.24],
  [10.2, 0.2],
  [12.5, 0.22],
  [14, 0.5],
  [18.2, 0.5],
  [19.6, 0.2],
  [24, 0.16],
  [26, 0.18],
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
  const { palabra, desvio, carga } = estadoDelBanco(PROGRAMA, reloj(t));
  const encendida = tramo(T.cae - 0.2, T.cae + 0.5, t) * (1 - tramo(T.chips, T.chips + 0.8, t));
  const chips = tramo(T.ochoChips, T.ochoChips + 0.5, t) * (1 - 0.7 * tramo(T.vuelve, T.vuelve + 1, t));
  const vuelta = t > T.vuelve;
  const memoria = bajada({
    palabra: antes ? 0 : palabra,
    bit: antes ? 0 : limitar(desvio * 2),
    carga: antes ? 1 : carga,
    fila: encendida,
    // Al menos cuatro píxeles de una imagen de 1920. Lo dice la letra pequeña.
    grosor: (4 * ancho) / 1920,
    chips: Array.from({ length: 8 }, () => chips),
    tapa: tramo(T.cae + 0.05, T.cae + 1, t) * (1 - tramo(T.chips - 0.9, T.chips - 0.2, t)),
    letras: t < T.chips || t > T.vuelve + 0.8 ? null : RAFAGA[t < T.otraVez ? 0 : 1],
    // Lo que cruza es lo que ha perdido el condensador; al amplificar, el flujo se da la vuelta.
    pasada: antes ? 0 : limitar((1 - carga) / 0.42),
    // Cuando el corte ya está casi de cara: antes asomarían de canto.
    cristal: tramo(13.3, 13.9, t) * (1 - tramo(18.3, 18.75, t)),
  });
  const base = placa(
    {
      entrada:
        t > T.dentro && t < 4
          ? (t - T.dentro) / (T.procesador - T.dentro)
          : t > 26.8 && t < 27.8
            ? 1 - (t - 26.8) / 0.7
            : null,
      procesador: vuelta
        ? tramo(26.6, 26.8, t) * (1 - tramo(27.2, 27.9, t))
        : tramo(T.procesador - 0.05, T.procesador + 0.2, t) * (1 - 0.6 * tramo(T.pide, T.pide + 0.8, t)),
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
      senal: t > T.cable && t < 2.8 ? ((t - T.cable) / (T.dentro - T.cable)) * 1.06 : null,
      tapa: tramo(1, 2.4, t) * (1 - tramo(27, 28, t)),
      dePapel: t < 0.5 || t > T.sube + 0.4,
    },
    base,
  );
  return sala({ enPie: 1 }, maquina);
}

/** Las escalas no dependen del instante: solo de lo que mide cada cosa. */
export const ESCALERA = escalera(montar(-9, 1));

const DE_FRENTE = {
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
/** La lámina impresa. */
export const LAMINA = {
  nivel: NIVEL.sala,
  mira: [0.1, 0.95, 0.4],
  distancia: 6.4,
  grados: -20,
  altura: 20,
} as const;
const enBanco = ESCALERA[NIVEL.banco]?.en ?? [0, 0, 0];
const enTesela = ESCALERA[NIVEL.tesela]?.en ?? [0, 0, 0];

const PARADAS: readonly Parada[] = [
  { t: -6, ...LAMINA },
  { t: -1.8, ...EN_LA_MESA, para: 1.3 },
  { t: 0.1, nivel: NIVEL.ordenador, mira: INTRO, distancia: 36, grados: 12, altura: 36, para: 0.35 },
  { t: 1.6, nivel: NIVEL.ordenador, mira: porElCable(0.7), distancia: 62, grados: 34, altura: 30 },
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
  { t: 14, nivel: NIVEL.cristal, mira: [0, -1.2, 0], distancia: 13.4, grados: -84, altura: 8 },
  { t: 18.2, nivel: NIVEL.cristal, mira: [0, -1.4, 0], distancia: 11.4, grados: -78, altura: 10 },
  { t: 19.7, nivel: NIVEL.celdas, mira: LETRA_EN, distancia: 146, grados: -20, altura: 18 },
  { t: 21.6, nivel: NIVEL.celdas, mira: LETRA_EN, distancia: 158, grados: -23, altura: 21 },
  { t: 22.4, nivel: NIVEL.banco, mira: enTesela, distancia: 9, grados: -14, altura: 58 },
  { t: 24, ...DE_FRENTE, para: 2 },
  { t: 27, nivel: NIVEL.placa, mira: [20, 10, 0], distancia: 420, grados: 8, altura: 36 },
  { t: 28.1, ...EN_LA_MESA, para: 1.2 },
  { t: 31.6, ...LAMINA, para: 1 },
];
export const camara = filmar(ESCALERA, PARADAS);

export function cuadro(t: number): Cuadro {
  const mirada = camara(t);
  const ancho = anchoDelCuadro(ESCALERA, mirada, CAMPO, ASPECTO);
  return {
    montaje: montar(t, ancho),
    camara: mirada,
    ancho,
    claridad: luzDeFuera(t),
    materia: tramo(0.05, 0.95, t) * (1 - tramo(T.sube, T.sube + 1.1, t)),
    desde: INTRO,
    levanta: tramo(0, 0.9, t) * (1 - tramo(30, 31.4, t)),
    corte: 0.5 * tramo(9.2, 9.95, t) * (1 - tramo(21.7, 22.1, t)),
    // Se queda siempre de cara a quien mira.
    gradosDeCorte: 84 * tramo(12.1, 13.6, t) * (1 - tramo(18.4, 19.5, t)),
  };
}
