import { describe, expect, it } from 'vitest';
import type { Pose, Solido, V3 } from '../montaje/montaje.ts';
import { letrerosDe } from './legible.ts';
import type { Letrero } from './legible.ts';
import { esquinasDe } from './llamadas.ts';
import { losQueSeBorran, PANTALLAS, seguirLeyendo } from './seguir.ts';
import type { Camara, EnElPaso } from './seguir.ts';

const placa = (id: string, x: number, texto: string): Solido => ({
  id,
  pieza: id,
  forma: 'caja',
  en: [x, 0, 0],
  mide: [10, 1, 6],
  material: 'papel',
  impresos: [{ texto, en: [0, 0], cuerpo: 2 }],
});
const UNO = placa('uno', -7, 'abcd');
const DOS = placa('dos', 7, 'efgh');
const letreros = letrerosDe([UNO, DOS]);
const desde = (altura: number, distancia = 60, mira: V3 = [0, 0, 0]): Pose => ({
  mira,
  distancia,
  grados: 0,
  altura,
});
const PANTALLA = { ancho: 1108, alto: 324 };
const seBorran = (antes: Pose, ahora: Pose, luego: readonly Letrero[] = letreros): readonly string[] =>
  losQueSeBorran({ letreros, pose: antes }, { letreros: luego, pose: ahora }, PANTALLA);

describe('losQueSeBorran', () => {
  it('son los que se leían y, sin moverse nadie de su sitio, quedan demasiado aplastados', () => {
    expect(seBorran(desde(90), desde(30, 80))).toEqual([]);
    expect(seBorran(desde(90, 80), desde(30, 80))).toEqual(['uno abcd 0', 'dos efgh 0']);
    expect(seBorran(desde(90, 80), desde(50, 80))).toEqual([]);
  });

  it('el que ya no se leía no se borra', () => {
    expect(seBorran(desde(30, 80), desde(20, 80))).toEqual([]);
  });

  it('el que se queda fuera del papel, o ya no está, se ha ido con su pieza', () => {
    expect(seBorran(desde(90, 80), desde(30, 80, [-60, 0, 0]))).toEqual([]);
    expect(seBorran(desde(90, 80), desde(30, 80), letrerosDe([DOS]))).toEqual(['dos efgh 0']);
  });

  it('de dos que dicen lo mismo en la misma pieza, sabe cuál es', () => {
    const doble = letrerosDe([{ ...UNO, id: 'otra', en: [-7, 0, 0] }, UNO]);
    expect(
      losQueSeBorran(
        { letreros: doble, pose: desde(90, 80) },
        { letreros: doble, pose: desde(30, 80) },
        PANTALLA,
      ),
    ).toEqual(['uno abcd 0', 'uno abcd 1']);
  });
});

describe('seguirLeyendo', () => {
  const puntos = esquinasDe([DOS], 0).flatMap((una) => una.puntos);
  const suyos = letrerosDe([DOS]);
  const paso = (abierta: Pose, acercarse: Camara['acercarse'] = null): EnElPaso => ({
    camara: { abierta, acercarse },
    letreros,
    suyos,
    puntos,
  });

  it('si no se borra nada, no toca la cámara', () => {
    const ahora = paso(desde(45));
    expect(seguirLeyendo(paso(desde(80)), ahora, 'ancho')).toBe(ahora.camara);
  });

  it.each([
    [30, 'ancho'],
    [30, 'estrecho'],
    [20, 'ancho'],
    [20, 'estrecho'],
  ] as const)(
    'desde %i grados, en el papel %s, se asoma lo justo para que se siga leyendo',
    (altura, tamano) => {
      const antes = desde(80);
      const { abierta } = seguirLeyendo(paso(antes), paso(desde(altura)), tamano);
      expect({ ...abierta, altura }).toEqual(desde(altura));
      expect(abierta.altura).toBeGreaterThan(altura);
      expect(abierta.altura).toBeLessThan(80);
      for (const pantalla of PANTALLAS[tamano]) {
        const [deAntes, deAhora] = [antes, abierta].map((pose) => ({ letreros, pose }));
        if (deAntes === undefined || deAhora === undefined) throw new Error('Hacen falta las dos');
        expect(losQueSeBorran(deAntes, deAhora, pantalla)).toEqual([]);
      }
    },
  );

  it('vuelve a medir la letra desde la cámara nueva, porque de eso depende cuánto se acerca', () => {
    const cerca = { pose: desde(20, 58), letra: [1, 2] as const, desde: 0.5 };
    const { abierta, acercarse } = seguirLeyendo(paso(desde(80)), paso(desde(20), cerca), 'ancho');
    expect(acercarse?.pose.altura).toBe(abierta.altura);
    expect(acercarse?.desde).toBe(0.5);
    const [lejos = 0, deCerca = 0] = acercarse?.letra ?? [];
    expect(lejos).toBeGreaterThan(9);
    expect(deCerca).toBeGreaterThan(lejos);
  });

  it('si para salvar uno hay que dejar de leer lo de la pieza de la que se habla, manda la pieza', () => {
    // La placa está de pie y su letra es pequeña: desde cualquier otro sitio se lee peor.
    const dePie: Solido = {
      ...DOS,
      giro: [80, 0, 0],
      impresos: [{ texto: 'efgh', en: [0, 0], cuerpo: 0.6 }],
    };
    const enPie = letrerosDe([UNO, dePie]);
    const ahora: EnElPaso = {
      camara: { abierta: desde(10), acercarse: null },
      letreros: enPie,
      suyos: letrerosDe([dePie]),
      puntos: esquinasDe([dePie], 0).flatMap((una) => una.puntos),
    };
    const { abierta } = seguirLeyendo({ ...paso(desde(80)), letreros: enPie }, ahora, 'ancho');
    expect(abierta).toEqual(desde(10));
  });
});
