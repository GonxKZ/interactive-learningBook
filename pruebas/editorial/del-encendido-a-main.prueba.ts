import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-del-encendido-a-main/lamina.ts';
import { EN_LA_FLASH, montaje, PASOS } from '#contenido/laminas/lam-del-encendido-a-main/montaje.ts';
import type { EstadoDelArranque } from '#contenido/laminas/lam-del-encendido-a-main/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const [AL_PRINCIPIO] = PASOS;
const enMain = PASOS.at(-1);
if (AL_PRINCIPIO === undefined || enMain === undefined) throw new Error('El recorrido no tiene pasos');

const solido = (estado: EstadoDelArranque, id: string): Solido | undefined =>
  montaje(estado).solidos.find((uno) => uno.id === id);
const encendidas = (estado: EstadoDelArranque, id: string): number =>
  [...(solido(estado, id)?.copias?.luces ?? [])].filter((luz) => luz > 0).length;

describe('las cantidades', () => {
  it('en la flash hay 65 palabras, que son los 260 bytes del programa', () => {
    expect(EN_LA_FLASH.reduce((suma, { cuantas }) => suma + cuantas, 0) * 4).toBe(260);
    EN_LA_FLASH.reduce((siguiente, { desde, cuantas }) => {
      expect(desde).toBe(siguiente);
      return desde + cuantas;
    }, 0);
  });

  it('en la SRAM hay 2048 casillas, que son 8 KiB', () => {
    const { cuantas } = solido(enMain, 'sram-sin-usar')?.copias ?? { cuantas: [0, 0, 0] };
    expect(cuantas[0] * cuantas[1] * cuantas[2] * 4).toBe(8192);
  });
});

describe('los pasos', () => {
  it('lee dos palabras, copia ocho, pone a cero dos y llama a main', () => {
    expect(PASOS).toHaveLength(14);
    expect(PASOS.map((estado) => encendidas(estado, 'caja-0'))).toEqual([
      0, 0, 0, 1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 8,
    ]);
    expect(PASOS.map((estado) => encendidas(estado, 'ceros-0')).slice(-4)).toEqual([0, 1, 2, 2]);
  });

  it('los registros enseñan 0x20002000 y 0x0800008C, y al llamar a main, 0x0800005C', () => {
    expect(encendidas(AL_PRINCIPIO, 'puntero-de-pila')).toBe(0);
    expect(encendidas(enMain, 'puntero-de-pila')).toBe(2);
    expect(PASOS.map((estado) => solido(estado, 'contador')?.copias?.edicion)).toEqual([
      0,
      0,
      ...Array.from({ length: 11 }, () => 0x0800008c),
      0x0800005c,
    ]);
    expect(encendidas(enMain, 'contador')).toBe(5);
  });

  it('cada palabra de la caja viaja de la flash a la SRAM y la copia de la flash se queda', () => {
    const antes = solido(AL_PRINCIPIO, 'palabra-3')?.en ?? [0, 0, 0];
    const despues = solido(enMain, 'palabra-3')?.en ?? [0, 0, 0];
    expect(antes[2]).toBeLessThan(-5);
    expect(despues[2]).toBe(0);
    expect(solido(enMain, 'copia-0')).toEqual(solido(AL_PRINCIPIO, 'copia-0'));
  });

  it('al despiezar, cada palabra sube con la casilla en la que está', () => {
    const comoSube = (estado: EstadoDelArranque, id: string) => {
      const { aparte, turno } = solido(estado, id) ?? {};
      return [aparte, turno];
    };
    expect(comoSube(AL_PRINCIPIO, 'palabra-3')).toEqual(comoSube(AL_PRINCIPIO, 'copia-0'));
    expect(comoSube(enMain, 'palabra-3')).toEqual(comoSube(enMain, 'caja-0'));
    expect(comoSube(enMain, 'palabra-3')).not.toEqual(comoSube(AL_PRINCIPIO, 'palabra-3'));
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(enMain).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('conserva los mismos sólidos en todos los pasos y no repite nombres', () => {
    const nombres = (estado: EstadoDelArranque) => montaje(estado).solidos.map(({ id }) => id);
    expect(new Set(nombres(enMain)).size).toBe(nombres(enMain).length);
    for (const estado of PASOS) expect(nombres(estado)).toEqual(nombres(enMain));
  });
});
