/**
 * Que se pueda leer todo lo que lleva escrito la pieza de la que habla cada paso, desde un teléfono de 320 px, y que
 * en ningún paso un letrero pise a otro.
 *
 * Si una lámina nueva no llega, no se arregla con la cámara. Hay que agrandar la letra, darle sitio o que el paso hable
 * de una pieza más pequeña.
 */
import { describe, expect, it, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { leerMontaje } from '#dominio/montaje/contrato.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import type { Pose, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  dondeSePisan,
  lasQueNoLlegan,
  letrerosDe,
  letrerosDePieza,
  loQueNoSeLee,
  losQueSePisan,
  MARCOS,
} from './letra.ts';

const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts', { eager: true });
const laminas = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', {
  eager: true,
  import: 'default',
});
const montadas = Object.entries(montajes).flatMap(([ruta, modulo]) => {
  const lamina = laminas[ruta.replace('montaje.ts', 'lamina.ts')];
  return lamina === undefined ? [] : [{ id: lamina.id, lamina, modulo }];
});

/** La que lleva su guion escrito a mano pone ella sus cámaras: de esa se encarga `se-lee.prueba.ts`. */
const conGuion = Object.keys(import.meta.glob('/contenido/laminas/*/guion.ts')).map((ruta) =>
  ruta.split('/').at(-2),
);
const sinGuion = montadas.filter(({ id }) => !conGuion.includes(id));

test.each(sinGuion)('$id se lee en todos sus pasos', { timeout: 60_000 }, ({ lamina, modulo }) => {
  expect(loQueNoSeLee(lamina, leerMontaje(modulo))).toEqual([]);
});

test.each(montadas)('en $id ningún letrero pisa a otro', { timeout: 60_000 }, ({ lamina, modulo }) => {
  expect(dondeSePisan(lamina, leerMontaje(modulo))).toEqual([]);
});

describe('la medida', () => {
  const placa = (
    id: string,
    x: number,
    cuerpo: number,
    resto: Partial<Pick<Solido, 'giro' | 'pieza' | 'en' | 'impresos'>> & { readonly mide?: V3 } = {},
  ): Solido => ({
    id,
    pieza: 'placa',
    forma: 'caja',
    en: [x, 0, 0],
    mide: [4, 1, 4],
    material: 'papel',
    impresos: [{ texto: '7', en: [0, 0], cuerpo }],
    ...resto,
  });
  const desdeArriba: Pose = { mira: [0, 0, 0], distancia: 50, grados: 0, altura: 90 };
  const cortasEn = (
    solidos: readonly Solido[],
    marco: (typeof MARCOS)[keyof typeof MARCOS],
  ): readonly string[] => lasQueNoLlegan(letrerosDe(solidos), desdeArriba, marco).map(({ texto }) => texto);

  it('una letra sola se lee por pequeña que sea, porque la cámara se acerca a ella', () => {
    expect(cortasEn([placa('una', 0, 0.01)], MARCOS[320])).toEqual([]);
  });
  it('dos muy separadas no caben de cerca a la vez, y cuanto más estrecho es el marco, menos', () => {
    const dos = [placa('una', -20, 1), placa('otra', 20, 1)];
    expect(cortasEn(dos, MARCOS[320])).toEqual(['7', '7']);
    expect(cortasEn(dos, MARCOS[1366])).toEqual([]);
  });
  it('da los píxeles que salen de una regla de tres', () => {
    // En 260 px caben, con un poco de aire, las 40 unidades que las separan y lo que ocupa una. La letra mide 0,86.
    const [corta] = lasQueNoLlegan(
      letrerosDe([placa('una', -20, 1), placa('otra', 20, 1)]),
      desdeArriba,
      MARCOS[320],
    );
    expect(corta?.mide).toBeCloseTo((0.86 * 260 * 0.99) / (40 + anchoDeLetra('7', 1)), 3);
  });
  it('lo que da la espalda no cuenta', () => {
    const dos = [placa('una', -20, 1), placa('otra', 20, 1, { giro: [180, 0, 0] })];
    expect(cortasEn(dos, MARCOS[320])).toEqual(['7']);
  });
  it('si la pieza no lleva letra se lee la de lo que tiene dentro, y solo la que está en su sitio', () => {
    const muda: Solido = { ...placa('muda', 0, 1, { pieza: 'caja' }), impresos: [] };
    const pieza = { nombre: '', categoria: 'ilustracion', queEs: '', porQue: '' } as const;
    const piezas = [
      { ...pieza, id: 'caja', padre: null },
      { ...pieza, id: 'placa', padre: 'caja' },
    ];
    const solidos = [muda, placa('dentro', 1, 1), placa('fuera', 30, 1)];
    expect(letrerosDePieza(solidos, 'caja', { piezas }).map(({ centro }) => centro[0])).toEqual([1]);
    expect(letrerosDePieza(solidos, 'placa', { piezas })).toHaveLength(2);
  });

  /** Una tabla con un nombre y, un poco más alta y más acá, otra con el suyo. */
  const dosTablas = (alto: number, z: number): readonly Solido[] => [
    placa('de-abajo', 0, 1, { impresos: [{ texto: 'libre', en: [0, 0], cuerpo: 1 }] }),
    placa('de-arriba', 0, 1, {
      en: [0, alto, z],
      mide: [4, 0.2, 1.2],
      impresos: [{ texto: 'dueño', en: [0, 0], cuerpo: 1 }],
    }),
  ];
  const deLado: Pose = { ...desdeArriba, altura: 45 };
  it('dos letreros que se cruzan a medias se pisan', () => {
    // A 45 grados, lo que sube la de arriba la lleva hacia atrás en la pantalla: 0,4, y está 0,85 más acá. Tapa medio nombre.
    expect(losQueSePisan({ solidos: dosTablas(1.2, 0.85), pose: deLado })).toEqual(['«libre» y «dueño»']);
  });
  it('si el de encima tapa del todo al otro, no se pisan', () => {
    expect(losQueSePisan({ solidos: dosTablas(1.2, 0), pose: { ...deLado, altura: 90 } })).toEqual([]);
  });
  it('si están lejos, tampoco', () => {
    expect(losQueSePisan({ solidos: dosTablas(1.2, 6), pose: deLado })).toEqual([]);
  });
  it('dos trozos seguidos de un renglón de código tampoco, porque la letra ocupa 0,43 del renglón', () => {
    const ocho = (texto: string, x: number): Solido =>
      placa(texto, x, 1, {
        mide: [3.5, 1, 1],
        impresos: [{ texto, en: [0, 0], cuerpo: 1, letra: 'codigo' }],
      });
    const separados = (cuanto: number): readonly string[] =>
      losQueSePisan({ solidos: [ocho('Accept: ', 0), ocho('text/css', cuanto)], pose: desdeArriba });
    expect(separados(8 * 0.43)).toEqual([]);
    expect(separados(8 * 0.4)).toEqual(['«Accept: » y «text/css»']);
  });
  it('un recorte de papel tapa, y por sus huecos se ve', () => {
    const [abajo] = dosTablas(0, 0);
    const papel = (huecos: readonly (readonly (readonly [number, number])[])[]): Solido => ({
      id: 'papel',
      forma: 'hoja',
      en: [0, 1.5, 0],
      material: 'papel',
      hoja: {
        contorno: [
          [-3, -3],
          [3, -3],
          [3, 3],
          [-3, 3],
        ],
        huecos,
        impresos: [{ texto: 'encima', en: [0, 0], cuerpo: 0.4 }],
      },
    });
    const pose: Pose = { ...desdeArriba, altura: 90 };
    const hueco = [
      [-2, -2],
      [2, -2],
      [2, -0.05],
      [-2, -0.05],
    ] as const;
    if (abajo === undefined) throw new Error('Falta la tabla');
    expect(losQueSePisan({ solidos: [abajo, papel([])], pose })).toEqual([]);
    expect(losQueSePisan({ solidos: [abajo, papel([hueco])], pose })).toEqual(['«libre» y «encima»']);
  });
});
