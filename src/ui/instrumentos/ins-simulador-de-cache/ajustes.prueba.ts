import { describe, expect, it } from 'vitest';
import { mesaDelSimulador } from '#dominio/instrumentos/ins-simulador-de-cache/instrumento.ts';
import type { ConfiguracionDeMesa, EstadoDeMesa } from '#dominio/laboratorios/lab02/cache/tipos.ts';
import { ajustes } from './ajustes.ts';

const { motor, escenarios } = mesaDelSimulador;
const libre = escenarios.find(({ id }) => id === 'libre');
const [ajuste] = ajustes;
if (libre?.comparar === undefined || ajuste?.clase !== 'texto') throw new Error('Falta la escena libre');
const { configuracion: unaVia } = libre;
const { configuracion: dosVias } = libre.comparar;

/** Los viajes a la memoria que hace la caché al leer lo que se ha escrito. */
function viajesDe(mesa: ConfiguracionDeMesa, escrito: string): number {
  const puesta = ajuste?.clase === 'texto' ? ajuste.poner(mesa, escrito) : null;
  if (puesta === null || 'error' in puesta) throw new Error(`No vale «${escrito}»`);
  let estado: EstadoDeMesa = motor.iniciar(puesta);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado.carriles[0]?.cache.cuentas.lineasDeMemoria ?? 0;
}

const veces = (cuantas: number, ...direcciones: readonly (number | string)[]): string =>
  Array.from({ length: cuantas }, () => direcciones.join(' ')).join(' ');

describe('la lista de direcciones', () => {
  it('enseña direcciones y no posiciones, y se lee como se pone', () => {
    expect(ajuste.leer(unaVia)).toMatch(/^0 64 128 192 0 /u);
    expect(ajuste.poner(unaVia, ajuste.leer(unaVia))).toEqual(unaVia);
    expect(ajuste.poner(unaVia, '0x100, 8')).toEqual(ajuste.poner(unaVia, '256 8'));
  });

  it('resuelve el ejercicio del capítulo', () => {
    expect(viajesDe(unaVia, veces(10, 0, 256))).toBe(20);
    expect(viajesDe(dosVias, veces(10, 0, 256))).toBe(2);
    expect(viajesDe(unaVia, `${veces(6, 0, 256, 512)} 0 256`)).toBe(20);
    expect(viajesDe(dosVias, `${veces(6, 0, 256, 512)} 0 256`)).toBe(20);
  });

  it.each([
    ['', 'Escribe al menos una dirección.'],
    [veces(21, 0), 'Caben 20 direcciones, y hay 21.'],
    ['0 mil', '«mil» no es una dirección del 0 al 1016.'],
    ['1024', '«1024» no es una dirección del 0 al 1016.'],
    ['12', 'En 12 no empieza ningún número. Van de 8 en 8 bytes.'],
  ])('con «%s» dice qué falla', (escrito, error) => {
    expect(ajuste.poner(unaVia, escrito)).toEqual({ error });
  });
});
