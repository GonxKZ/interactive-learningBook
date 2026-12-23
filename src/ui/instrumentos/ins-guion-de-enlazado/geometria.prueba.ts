import { describe, expect, it } from 'vitest';
import {
  DEL_CAPITULO,
  SIN_AT,
  TRAS_LAS_INSTRUCCIONES,
} from '#dominio/instrumentos/ins-guion-de-enlazado/guiones.ts';
import { enFase, historia } from './_pruebas/historia.ts';
import { plano } from './geometria.ts';
import type { Memoria } from './geometria.ts';
import type { Estado } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';

/** Lo que hay en una memoria, de arriba abajo, en una palabra cada cosa. */
const enOrden = (estado: Estado, memoria: Memoria): readonly string[] =>
  plano(estado, memoria).franjas.flatMap((franja) => {
    if (franja.clase === 'seccion') return [franja.una.id];
    return franja.clase === 'marca' ? franja.nombres : [`${franja.clase} ${franja.cuantos}`];
  });

describe('en qué orden va lo de cada memoria', () => {
  it('por dirección, con los nombres del arranque en la suya', () => {
    const estado = enFase('enlazado');
    expect(enOrden(estado, 'flash')).toEqual([
      'flash/vectores',
      'flash/text',
      'datos_en_flash',
      'flash/data',
      'libre 130812',
    ]);
    expect(enOrden(estado, 'sram')).toEqual([
      'datos_inicio',
      'sram/data',
      'datos_fin',
      'ceros_inicio',
      'sram/bss',
      'ceros_fin',
      'libre 8152',
      'tope_de_la_pila',
    ]);
    expect(enOrden(estado, 'fuera')).toEqual([]);
  });

  it('si el arranque busca la caja donde acaban las instrucciones, señala la tabla de paredes', () => {
    const mal = enFase('enlazado', { programa: 'con-paredes', guion: TRAS_LAS_INSTRUCCIONES });
    const bien = enFase('enlazado', { programa: 'con-paredes', guion: DEL_CAPITULO });
    expect(enOrden(mal, 'flash').slice(1, 5)).toEqual([
      'flash/text',
      'datos_en_flash',
      'flash/rodata',
      'flash/data',
    ]);
    expect(enOrden(bien, 'flash').slice(1, 5)).toEqual([
      'flash/text',
      'flash/rodata',
      'datos_en_flash',
      'flash/data',
    ]);
  });

  it('lo que no cabe va detrás de donde acaba la memoria', () => {
    const estado = enFase('no-enlaza', { programa: 'recorrido' });
    expect(enOrden(estado, 'sram').slice(-4)).toEqual([
      'sram/bss',
      'tope_de_la_pila',
      'sobra 248',
      'ceros_fin',
    ]);
  });

  it('un hueco en medio se cuenta, y el que deja la alineación no', () => {
    const guion = DEL_CAPITULO.replace('    datos_inicio = .;', '    . = . + 64;\n    datos_inicio = .;');
    const conHueco = DEL_CAPITULO.replace(
      '  .bss (NOLOAD)',
      '  .aparte : { . = . + 32; } > SRAM\n  .bss (NOLOAD)',
    );
    expect(enOrden(enFase('enlazado', { guion }), 'sram').slice(0, 2)).toEqual(['sram/data', 'datos_inicio']);
    expect(enOrden(enFase('enlazado', { guion: conHueco }), 'sram')).toContain('sram/aparte');
  });

  it('una sección en direcciones que el chip no tiene va aparte', () => {
    const guion = DEL_CAPITULO.replace('ORIGIN = 0x20000000', 'ORIGIN = 0x30000000');
    const estado = enFase('enlazado', { guion });
    expect(enOrden(estado, 'fuera')).toEqual([
      'datos_inicio',
      'datos_fin',
      'ceros_inicio',
      'fuera/bss',
      'ceros_fin',
      'tope_de_la_pila',
    ]);
    expect(enOrden(estado, 'sram')).toEqual(['libre 8192']);
  });
});

describe('los nombres que valen lo mismo', () => {
  it('comparten marca, y los demás tienen la suya', () => {
    const marcas = plano(enFase('enlazado'), 'sram').franjas.flatMap((franja) =>
      franja.clase === 'marca' ? [franja.nombres] : [],
    );
    expect(marcas).toEqual([
      ['datos_inicio'],
      ['datos_fin', 'ceros_inicio'],
      ['ceros_fin'],
      ['tope_de_la_pila'],
    ]);
  });
});

describe('cuánto ocupa', () => {
  it.each([
    ['con `AT > FLASH`', { guion: DEL_CAPITULO }],
    ['sin él', { guion: SIN_AT }],
    ['con la tabla', { programa: 'con-paredes', guion: TRAS_LAS_INSTRUCCIONES }],
    ['cuando no cabe', { programa: 'recorrido' }],
  ] as const)('nada cambia de sitio en toda la historia: %s', (_, cambios) => {
    for (const memoria of ['flash', 'sram', 'fuera'] as const) {
      const planos = historia(cambios).map(({ estado }) => plano(estado, memoria));
      expect(new Set(planos.map((uno) => JSON.stringify(uno))).size).toBe(1);
    }
  });

  it('cada franja empieza donde acaba la de encima, de las tres maneras', () => {
    const suyo = plano(enFase('enlazado'), 'sram');
    for (const manera of ['alto', 'corto', 'estrecho'] as const) {
      const { cabecera, alto } = manera === 'alto' ? suyo : suyo[manera];
      let y = cabecera;
      for (const franja of suyo.franjas) {
        const sitio = manera === 'alto' ? franja : franja[manera];
        expect(sitio.y).toBeCloseTo(y);
        y += sitio.alto;
      }
      expect(alto).toBeCloseTo(y);
    }
  });

  it('en estrecho, dos nombres de la misma dirección van uno debajo de otro', () => {
    const marcas = plano(enFase('enlazado'), 'sram').franjas.filter(({ clase }) => clase === 'marca');
    expect(marcas.map(({ corto }) => corto.alto)).toEqual([0.65, 0.65, 0.65, 0.65]);
    expect(marcas.map(({ estrecho }) => estrecho.alto)).toEqual([0.65, 1.3, 0.65, 0.65]);
  });

  it('una sección guarda sitio para lo que tendrá al encender', () => {
    const altos = new Map(
      plano(enFase('escrito'), 'sram').franjas.flatMap((franja) =>
        franja.clase === 'seccion'
          ? [[franja.una.id, [franja.alto, franja.corto.alto, franja.estrecho.alto]] as const]
          : [],
      ),
    );
    // Su cabecera y las dos filas de la caja; su cabecera, `pasos` y `huella`. En corto, la cabecera va al lado.
    expect(Object.fromEntries(altos)).toEqual({ 'sram/data': [3, 2, 2], 'sram/bss': [3, 2, 2.55] });
  });
});
