import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-un-periferico-por-dentro/lamina.ts';
import {
  AL_ARRANCAR,
  ENCENDER,
  escribir,
  GPIOC,
  luce,
  montaje,
} from '#contenido/laminas/lam-un-periferico-por-dentro/montaje.ts';
import type { EstadoDelPuerto } from '#contenido/laminas/lam-un-periferico-por-dentro/montaje.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const BSRR = GPIOC + 0x10;
const BRR = GPIOC + 0x14;
const encendida = ENCENDER.at(-1) ?? AL_ARRANCAR;

const solidosDe = (estado: EstadoDelPuerto): readonly Solido[] =>
  niveles(montaje(estado)).flatMap(({ solidos }) => solidos);
const solido = (estado: EstadoDelPuerto, id: string): Solido | undefined =>
  solidosDe(estado).find((uno) => uno.id === id);

describe('el puerto C', () => {
  it('enciende la luz con los tres accesos de led.c, y no antes', () => {
    expect(ENCENDER.map(luce)).toEqual([false, false, false, true]);
  });

  it('sin reloj no hace caso', () => {
    expect(escribir(AL_ARRANCAR, BSRR, 1 << 8).odr).toBe(0);
  });

  it('con BSRR sube y baja patas sueltas, y si se piden las dos cosas gana subir', () => {
    const dos = escribir(encendida, BSRR, 1 << 9);
    expect(dos.odr).toBe(0b11 << 8);
    expect(escribir(dos, BSRR, 1 << 24).odr).toBe(1 << 9);
    expect(escribir(encendida, BSRR, (1 << 24) | (1 << 8)).odr).toBe(1 << 8);
  });

  it('con BRR se apaga', () => {
    expect(luce(escribir(encendida, BRR, 1 << 8))).toBe(false);
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const piezas = new Set(lamina.piezas.map(({ id }) => id));
    const montadas = new Set(
      solidosDe(encendida).flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])),
    );
    expect(montadas).toEqual(piezas);
  });

  it('no repite nombres en un mismo nivel', () => {
    for (const { solidos } of niveles(montaje(encendida)))
      expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('conserva los mismos sólidos en todos los pasos, para que se muevan y no aparezcan', () => {
    const nombres = (estado: EstadoDelPuerto) => solidosDe(estado).map(({ id }) => id);
    for (const estado of ENCENDER) expect(nombres(estado)).toEqual(nombres(AL_ARRANCAR));
  });

  it('da luz al bit 8 de ODR y al LED cuando la pata está alta', () => {
    expect(solido(encendida, 'bits-ODR')?.copias?.luces?.[15 - 8]).toBe(255);
    expect(solido(encendida, 'luz')?.luz).toBe(1);
    expect(solido(AL_ARRANCAR, 'luz')?.luz).toBe(0);
  });

  it('conduce uno solo de los dos transistores, o ninguno si la pata es de entrada', () => {
    const conducen = (estado: EstadoDelPuerto) =>
      ['arriba-canal', 'abajo-canal'].map((id) => solido(estado, id)?.luz);
    expect(conducen(AL_ARRANCAR)).toEqual([0, 0]);
    expect(conducen(encendida)).toEqual([1, 0]);
    expect(conducen(escribir(encendida, BRR, 1 << 8))).toEqual([0, 1]);
  });
});
