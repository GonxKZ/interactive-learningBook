import { describe, expect, it } from 'vitest';
import type { Configuracion } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';
import { SIN_AT, TRAS_LAS_INSTRUCCIONES } from '#dominio/instrumentos/ins-guion-de-enlazado/guiones.ts';
import { examinar } from '#dominio/instrumentos/ins-guion-de-enlazado/piezas.ts';
import { historia } from './_pruebas/historia.ts';
import { dondeMirar } from './viajes.ts';

/** Lo que viaja al llegar a una fase, escrito «de → a: qué». */
const alLlegar = (fase: string, cambios?: Partial<Configuracion>): readonly string[] =>
  historia(cambios)
    .filter(({ estado }) => estado.fase.tipo === fase)
    .flatMap(({ viajes }) => viajes.map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`));

describe('lo que se mueve en cada paso', () => {
  it('del guion sale la dirección de cada sección, y de `.data` salen dos', () => {
    expect(alLlegar('colocando')).toEqual([
      'guion → flash/vectores: 0x08000000',
      'guion → flash/text: 0x08000008',
      'guion → flash/data: 0x080000E4',
      'guion → sram/data: 0x20000000',
      'guion → sram/bss: 0x20000020',
    ]);
    expect(alLlegar('colocando', { guion: SIN_AT })).not.toContain('guion → flash/data: 0x080000E4');
  });

  it('el procesador lee sus dos palabras de la tabla', () => {
    expect(alLlegar('leida')).toEqual([
      'flash/vectores → procesador: 0x20002000',
      'flash/vectores → procesador: 0x0800008D',
    ]);
  });

  it('cada partícula sale de donde está de verdad lo que se copia', () => {
    expect(alLlegar('copiada')).toEqual([
      'trozo/caja-o/data → caja/0: 0 →',
      'trozo/caja-o/data → caja/1: 3 ←',
      'trozo/caja-o/data → caja/2: 7 →',
      'trozo/caja-o/data → caja/3: 9 ←',
    ]);
    // La tabla de paredes mide ocho bytes, así que la primera partícula sale de ella y las demás van corridas.
    const corrida = alLlegar('copiada', { programa: 'con-paredes', guion: TRAS_LAS_INSTRUCCIONES });
    expect(corrida[0]).toMatch(/^trozo\/caja-con-paredes-o\/rodata → caja\/0: /u);
    expect(corrida.slice(1)).toEqual([
      'trozo/caja-con-paredes-o/data → caja/1: 0 →',
      'trozo/caja-con-paredes-o/data → caja/2: 3 ←',
      'trozo/caja-con-paredes-o/data → caja/3: 7 →',
    ]);
  });

  it('sin `AT > FLASH` no hay copia que llevar', () => {
    const copiado = alLlegar('copiada', { guion: SIN_AT });
    expect(copiado.filter((viaje) => !viaje.endsWith(': ruido'))).toEqual([]);
  });

  it('el procesador pone los ceros y después deja el resultado', () => {
    expect(alLlegar('borrada')).toEqual(['procesador → pasos: 0', 'procesador → huella: 0']);
    expect(alLlegar('en-marcha').at(-1)).toBe('procesador → huella: 0x3bd5f');
  });

  it('lo que tiene que quedar a la vista es lo que acaba de cambiar', () => {
    const alMirar = historia().map(({ estado }) => dondeMirar(estado));
    expect(alMirar).toEqual([
      [],
      ['flash/vectores'],
      ['flash/text'],
      ['flash/data', 'sram/data'],
      ['sram/bss'],
      [],
      ['flash/vectores'],
      ['flash/vectores'],
      ['flash/data', 'caja'],
      ['pasos', 'huella'],
      ['caja', 'pasos', 'huella'],
    ]);
    for (const { estado } of historia({ programa: 'con-paredes', guion: TRAS_LAS_INSTRUCCIONES })) {
      for (const id of dondeMirar(estado)) expect(examinar(estado, id)).not.toBeNull();
    }
  });

  it('todo sale de una pieza que existe y llega a otra, y en orden', () => {
    for (const { estado, viajes } of historia({ programa: 'con-paredes', guion: TRAS_LAS_INSTRUCCIONES })) {
      for (const { desde, hacia, tramo = [0, 1] } of viajes) {
        expect(examinar(estado, desde)).not.toBeNull();
        expect(examinar(estado, hacia)).not.toBeNull();
        expect(tramo[0]).toBeGreaterThanOrEqual(0);
        expect(tramo[1]).toBeLessThanOrEqual(0.9001);
        expect(tramo[0]).toBeLessThan(tramo[1]);
      }
    }
  });
});
