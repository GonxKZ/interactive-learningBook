import { describe, expect, it } from 'vitest';
import { mesaDelBuddy } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-sistema-buddy/instrumento.ts';
import { viajesDe } from './viajes.ts';

const { motor } = mesaDelBuddy;

/** Lo que se mueve en cada paso de una historia. */
function pasosDe(lleno: boolean, ...encargos: readonly Exclude<Accion, { tipo: 'seguir' }>[]) {
  let anterior = motor.iniciar({ lleno, guion: encargos });
  const pasos: ReturnType<typeof viajesDe>[] = [];
  for (let accion = motor.siguiente(anterior); accion !== null; accion = motor.siguiente(anterior)) {
    const paso = { anterior, ...motor.reducir(anterior, accion) };
    pasos.push(viajesDe(paso));
    anterior = paso.estado;
  }
  return pasos;
}

describe('lo que se mueve en el sistema buddy', () => {
  it('se elige un hueco de una lista, se parte y sus mitades van a la de abajo hasta que se entrega', () => {
    expect(pasosDe(false, { tipo: 'pedir', kib: 20 })).toMatchObject([
      [{ desde: 'orden-4', hacia: 'bloque-0-4', que: '20 KiB' }],
      [
        { desde: 'bloque-0-4', hacia: 'orden-3', que: '0' },
        { desde: 'bloque-0-4', hacia: 'orden-3', que: '32' },
      ],
      [{ desde: 'orden-3', hacia: 'bloque-0-3', que: 'a' }],
    ]);
  });

  it('al liberar, el sitio vuelve a su lista, y al juntarse pasa a la siguiente', () => {
    const pasos = pasosDe(true, { tipo: 'liberar', letra: 'c' }, { tipo: 'liberar', letra: 'd' });
    expect(pasos).toEqual([
      [{ desde: 'bloque-2-0', hacia: 'orden-0', que: '8' }],
      [{ desde: 'bloque-3-0', hacia: 'orden-0', que: '12' }],
      [{ desde: 'orden-0', hacia: 'orden-1', que: '8' }],
    ]);
  });

  it('una petición que no cabe acaba entre las que se quedan sin servir', () => {
    expect(pasosDe(true, { tipo: 'pedir', kib: 8 })).toEqual([
      [{ desde: 'orden-1', hacia: 'sin-servir', que: '8 KiB' }],
    ]);
  });

  it('lo que no se puede hacer no mueve nada', () => {
    const lleno = motor.iniciar({ lleno: true, guion: [] });
    const acciones: readonly Accion[] = [
      { tipo: 'seguir' },
      { tipo: 'liberar', letra: 'z' },
      { tipo: 'pedir', kib: 0 },
    ];
    for (const accion of acciones)
      expect(viajesDe({ anterior: lleno, ...motor.reducir(lleno, accion) })).toEqual([]);
  });
});
