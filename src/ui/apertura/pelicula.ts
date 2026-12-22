/**
 * «Una sola tecla»: la apertura entera como función del segundo de película.
 *
 * `cuadro(t)` no recuerda nada. Dice qué hay en cada escala, desde dónde se mira y qué hora es en la memoria, y por
 * eso se puede parar, rebobinar, arrastrar o grabar fotograma a fotograma.
 */
import { estadoDelBanco, programar } from '#dominio/mundo/banco-ddr3.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import { anchoDelCuadro, curva, filmar } from './descenso.ts';
import type { Escalon, Mirada, Parada } from './descenso.ts';
import { canal } from './montajes/canal.ts';
import {
  ANCHO_REAL,
  banco,
  BANCO_EN,
  CANAL_EN,
  celda,
  CELDA_EN,
  chip,
  CHIP_EN,
  LETRA_EN,
  modulo,
  tesela,
  TESELA_EN,
  VASO_EN,
} from './montajes/memoria.ts';
import type { EstadoDeLaMemoria } from './montajes/memoria.ts';
import { ASIENTO, INTRO, ordenador, porElCable, teclaDe } from './montajes/ordenador.ts';
import type { Linea } from './montajes/ordenador.ts';
import { MODULO_EN, placa } from './montajes/placa.ts';
import { MESA, sala } from './montajes/sala.ts';
import { limitar, tramo } from './montajes/utiles.ts';

export const CAMPO = 0.46;
export const ASPECTO = 16 / 9;

/** De la sala al transistor. El módulo va de pie en su zócalo. */
export const ESCALERA: readonly Escalon[] = [
  { metros: 1, en: [0, 0, 0] },
  { metros: 1e-2, en: [MESA.x, MESA.alto, MESA.z] },
  { metros: 1e-3, en: ASIENTO },
  { metros: 1e-3, en: MODULO_EN, vuelca: true },
  { metros: 1e-3, en: CHIP_EN },
  { metros: 1e-4, en: BANCO_EN },
  { metros: 1e-6, en: TESELA_EN },
  { metros: 1e-8, en: CELDA_EN },
  { metros: 1e-9, en: CANAL_EN },
];

/** Los momentos de la película, en segundos. */
export const T = {
  enPie: 1.4,
  escribe: 4.2,
  recupera: 7.3,
  intro: 9,
  cable: 9.4,
  dentro: 11.2,
  procesador: 12.4,
  pide: 12.95,
  ochoChips: 14.4,
  cae: 15.6,
  vasos: 19,
  abre: 20.8,
  canal: 22.8,
  sale: 27,
} as const;

const FRASE = 'puts("Hola, mundo");';
/** Cuándo cae cada tecla: deprisa, una duda antes de las comillas y deprisa otra vez. */
const TECLEO: readonly number[] = (() => {
  const pausas = Array.from(FRASE, (letra) => letra).map((letra, i) =>
    i === 5 ? 0.62 : letra === ' ' ? 0.15 : 0.085 + ((i * 7) % 5) * 0.016,
  );
  let t = T.escribe;
  return pausas.map((pausa) => (t += pausa));
})();

/** La cámara, sitio a sitio. */
const PARADAS: readonly Parada[] = [
  { t: 0, nivel: 0, mira: [0, 0.75, -0.6], distancia: 11.5, grados: -24, altura: 27, para: 1.4 },
  { t: 4.2, nivel: 0, mira: [0.35, 1.02, 1.4], distancia: 2.9, grados: -17, altura: 16 },
  { t: 7.2, nivel: 1, mira: [0, 21.5, 4], distancia: 140, grados: -9, altura: 14, para: 0.9 },
  { t: 9, nivel: 1, mira: INTRO, distancia: 36, grados: 12, altura: 36, para: 0.45 },
  { t: 10.6, nivel: 1, mira: porElCable(0.7), distancia: 62, grados: 34, altura: 30 },
  { t: 11.7, nivel: 2, mira: [62, 6, -20], distancia: 300, grados: 24, altura: 42 },
  { t: 12.6, nivel: 2, mira: [0, 4, 12], distancia: 190, grados: 12, altura: 34, para: 0.5 },
  { t: 13.8, nivel: 2, mira: [0, 8, -46], distancia: 104, grados: 2, altura: 16 },
  { t: 14.7, nivel: 2, mira: [0, 21, MODULO_EN[2]], distancia: 172, grados: 0, altura: 4, para: 1 },
  { t: 16.75, nivel: 4, mira: [0.2, 0.8, 0.7], distancia: 10.5, grados: -9, altura: 74 },
  { t: 17.65, nivel: 5, mira: [TESELA_EN[0] - 1, 0, TESELA_EN[2]], distancia: 7.4, grados: -20, altura: 54 },
  { t: 18.4, nivel: 6, mira: [0, 0, 0], distancia: 26, grados: -26, altura: 42 },
  { t: 19.2, nivel: 7, mira: LETRA_EN, distancia: 160, grados: -21, altura: 20 },
  // Una deriva muy lenta: quieto del todo parecería una foto.
  { t: 20.9, nivel: 7, mira: LETRA_EN, distancia: 148, grados: -18, altura: 19 },
  { t: 22, nivel: 7, mira: [VASO_EN[0], 2, VASO_EN[2] - 2], distancia: 24, grados: -62, altura: 12 },
  { t: 23, nivel: 8, mira: [0, 0.1, 0], distancia: 13.4, grados: -84, altura: 8 },
  { t: 27, nivel: 8, mira: [0, -0.1, 0], distancia: 11.4, grados: -77, altura: 10, para: 0.1 },
];
export const camara = filmar(ESCALERA, PARADAS);

/** La hora de la memoria, en nanosegundos, para cada segundo de película. */
export const reloj = curva([
  [T.abre, 0],
  [T.sale, 4],
]);
const programa = programar([
  { orden: 'activar', fila: 0 },
  { orden: 'leer', columna: 0 },
  { orden: 'cerrar' },
]);

export interface Cuadro {
  readonly mirada: Mirada;
  readonly niveles: readonly { readonly metros: number; readonly solidos: readonly Solido[] }[];
  /** Radio, en centímetros desde la tecla Intro, hasta el que el papel ya es materia. */
  readonly materia: number;
  /** Cuánta luz de fuera llega: 1 en la sala, menos dentro de la caja. */
  readonly claridad: number;
  /** Metros que hay de lado a lado del cuadro. */
  readonly ancho: number;
}

function teclas(t: number): ReadonlyMap<string, number> {
  const hundidas = new Map<string, number>();
  const pulsa = (tecla: string, cuando: number, dura: number): void => {
    const cuanto = tramo(cuando - 0.05, cuando, t) * (1 - tramo(cuando + dura, cuando + dura + 0.07, t));
    if (cuanto > 0) hundidas.set(tecla, Math.max(cuanto, hundidas.get(tecla) ?? 0));
  };
  for (const [i, letra] of Array.from(FRASE, (letra) => letra).entries())
    for (const tecla of teclaDe(letra)) pulsa(tecla, TECLEO[i] ?? 0, 0.05);
  pulsa('↑', T.recupera, 0.09);
  // Intro baja y no vuelve a subir hasta el final de la película.
  if (t > T.intro) hundidas.set('intro', tramo(T.intro, T.intro + 0.09, t));
  return hundidas;
}

function pantalla(t: number): readonly Linea[] {
  const escritas = TECLEO.filter((cuando) => cuando <= t).length;
  const cursor = t >= T.recupera && t < T.intro && Math.floor((t - T.recupera) / 0.42) % 2 === 0 ? '▌' : '';
  const orden = t >= T.recupera ? '$ cc hola.c && ./a.out' : '$ ';
  const linea = (texto: string, renglon: number, encendida = false): Linea => ({
    texto,
    encendida,
    en: [renglon, 0],
  });
  return [
    linea('#include <stdio.h>', 0),
    linea('int main(void) {', 2),
    linea(`  ${FRASE.slice(0, escritas)}${t < T.recupera && t > T.escribe - 0.6 ? '▌' : ''}`, 3, true),
    linea('}', 4),
    linea(`${orden}${cursor}`, 6, t >= T.recupera),
  ];
}

const luzDeFuera = curva([
  [9.5, 1],
  [11.4, 0.42],
  [12.6, 0.16],
  [14.7, 0.13],
  [16.6, 0.3],
  [17.6, 0.24],
  [19.2, 0.2],
  [23, 0.22],
]);

export function cuadro(t: number): Cuadro {
  const mirada = camara(t);
  const ancho = anchoDelCuadro(ESCALERA, mirada, CAMPO, ASPECTO);
  const { palabra, desvio, carga } = estadoDelBanco(programa, reloj(t));
  const memoria: EstadoDeLaMemoria = {
    chips: Array.from({ length: 8 }, () => tramo(T.ochoChips, T.ochoChips + 0.5, t)),
    tapa: tramo(T.cae + 0.05, T.cae + 1, t),
    fila: tramo(T.cae - 0.2, T.cae + 0.5, t),
    // Al menos cuatro píxeles de una imagen de 1920.
    grosor: Math.max(ANCHO_REAL, (4 * ancho) / 1920),
    corte: tramo(18.25, 18.95, t),
    rodeo: tramo(21.2, 22, t),
    carga: t > T.abre ? carga : 1,
    bit: t > T.abre ? limitar(desvio * 2) : 0,
  };
  const montan = [
    () => sala({ enPie: tramo(T.enPie, 4, t) }),
    () =>
      ordenador({
        pantalla: pantalla(t),
        teclas: teclas(t),
        senal: t > T.cable && t < 11.8 ? ((t - T.cable) / (T.dentro - T.cable)) * 1.06 : null,
        tapa: tramo(10, 11.4, t),
        dePapel: t < T.intro + 0.5,
      }),
    () =>
      placa({
        entrada: t > T.dentro && t < 13 ? (t - T.dentro) / (T.procesador - T.dentro) : null,
        procesador:
          tramo(T.procesador - 0.05, T.procesador + 0.2, t) * (1 - 0.6 * tramo(T.pide, T.pide + 0.8, t)),
        bus: t > T.pide ? { por: (t - T.pide) / (T.ochoChips - T.pide), lineas: 'ordenes' } : null,
        disipador: tramo(10.3, 11.7, t),
      }),
    () => modulo(memoria),
    () => chip(memoria),
    () => banco(memoria),
    () => tesela(memoria),
    () => celda(memoria),
    () => canal({ palabra: t > T.abre ? palabra : 0, pasada: t > T.abre ? limitar((1 - carga) / 0.42) : 0 }),
  ];
  // Solo se montan las escalas que pueden verse.
  const distancia = ancho / (2 * Math.tan(CAMPO / 2) * ASPECTO);
  return {
    mirada,
    ancho,
    niveles: montan.map((monta, i) => {
      const metros = ESCALERA[i]?.metros ?? 1;
      const unidad = metros / distancia;
      return unidad < 2e-5 || unidad > 3e3 ? { metros, solidos: [] } : monta();
    }),
    materia: tramo(T.intro + 0.08, T.intro + 1.5, t) ** 1.6 * 900,
    claridad: luzDeFuera(t),
  };
}
