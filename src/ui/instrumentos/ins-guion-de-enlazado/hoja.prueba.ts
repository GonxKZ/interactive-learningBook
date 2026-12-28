import { describe, expect, it } from 'vitest';
import type { Estado } from '#dominio/instrumentos/ins-guion-de-enlazado/estado.ts';
import { DEL_CAPITULO } from '#dominio/instrumentos/ins-guion-de-enlazado/guiones.ts';
import { enFase, historia } from './_pruebas/historia.ts';
import { tareasDe } from './arranque.ts';
import { hojaDe } from './hoja.ts';

const activas = (estado: Estado): readonly string[] =>
  hojaDe(estado).lineas.flatMap(({ activa, texto }) => (activa ? [texto.trim()] : []));
const queFallan = (guion: string): readonly string[] =>
  hojaDe(enFase('no-enlaza', { guion })).lineas.flatMap(({ falla, texto }) => (falla ? [texto.trim()] : []));

describe('la hoja del guion', () => {
  it('enciende la orden entera que acaba de cumplir el enlazador', () => {
    const colocando = historia().filter(({ estado }) => estado.fase.tipo === 'colocando');
    const ordenes = colocando.map(({ estado }) => activas(estado));
    expect(ordenes.map((lineas) => lineas[0])).toEqual([
      '.vectores : { KEEP(*(.vectores)) } > FLASH',
      '.text     : { *(.text*) }          > FLASH',
      '.data : {',
      '.bss (NOLOAD) : {',
    ]);
    expect(ordenes.map((lineas) => lineas.at(-1))).toEqual([
      '.vectores : { KEEP(*(.vectores)) } > FLASH',
      '.text     : { *(.text*) }          > FLASH',
      '} > SRAM AT > FLASH',
      '} > SRAM',
    ]);
    expect(activas(enFase('enlazado'))).toEqual([]);
  });

  it('cada nombre va en la línea que lo crea, y los de los archivos, aparte', () => {
    const { lineas, deLosArchivos } = hojaDe(enFase('enlazado'));
    const creados = lineas.flatMap(({ nombre, texto }) =>
      nombre === null ? [] : [[nombre.nombre, texto.trim()]],
    );
    expect(creados).toEqual([
      ['tope_de_la_pila', 'tope_de_la_pila = ORIGIN(SRAM) + LENGTH(SRAM);'],
      ['datos_inicio', 'datos_inicio = .;'],
      ['datos_fin', 'datos_fin = .;'],
      ['datos_en_flash', 'datos_en_flash = LOADADDR(.data);'],
      ['ceros_inicio', 'ceros_inicio = .;'],
      ['ceros_fin', 'ceros_fin = .;'],
    ]);
    expect(deLosArchivos.map(({ nombre }) => nombre).toSorted()).toEqual([
      'arrancar',
      'caja',
      'huella',
      'huella_de_la_caja',
      'main',
      'paso',
      'pasos',
      'vectores',
    ]);
  });

  it('guarda el sitio de cada nombre antes de que exista', () => {
    const [antes, despues] = [enFase('escrito'), enFase('enlazado')].map((estado) =>
      hojaDe(estado).lineas.map(({ creaNombre }) => creaNombre),
    );
    expect(antes).toEqual(despues);
    expect(hojaDe(enFase('escrito')).lineas.every(({ nombre }) => nombre === null)).toBe(true);
  });

  it('de dos nombres creados en la misma línea, el que no cabe va con los demás', () => {
    const guion = DEL_CAPITULO.replace('    datos_inicio = .;', '    datos_inicio = .; otro = .;');
    const { lineas, deLosArchivos } = hojaDe(enFase('enlazado', { guion }));
    const enLineas = lineas.flatMap(({ nombre }) => nombre?.nombre ?? []);
    const aparte = deLosArchivos.map(({ nombre }) => nombre);
    expect([...enLineas, ...aparte].filter((uno) => uno === 'otro' || uno === 'datos_inicio')).toHaveLength(
      2,
    );
  });

  it('marca la línea de la queja', () => {
    expect(queFallan(DEL_CAPITULO.replace('.text     : {', '.text     : ['))).toEqual([
      '.text     : [ *(.text*) }          > FLASH',
    ]);
    expect(queFallan(DEL_CAPITULO.replace('LENGTH = 8K', 'LENGTH = 16'))).toEqual([
      '} > SRAM AT > FLASH',
      '} > SRAM',
    ]);
    expect(queFallan(DEL_CAPITULO.replace('    datos_fin = .;\n', ''))).toEqual([]);
  });
});

describe('las tareas del arranque', () => {
  const comoVan = (estado: Estado) => tareasDe(estado).map(({ va }) => va);

  it('avanzan de una en una', () => {
    const encendido = historia().flatMap(({ estado }) =>
      ['grabado', 'leida', 'copiada', 'borrada', 'en-marcha'].includes(estado.fase.tipo)
        ? [comoVan(estado)]
        : [],
    );
    expect(encendido).toEqual([
      ['pendiente', 'pendiente', 'pendiente'],
      ['pendiente', 'pendiente', 'pendiente'],
      ['acaba de hacerlo', 'pendiente', 'pendiente'],
      ['hecho', 'acaba de hacerlo', 'pendiente'],
      ['hecho', 'hecho', 'acaba de hacerlo'],
    ]);
  });

  it('se paran en la que falla, y si no hay tabla no empieza ninguna', () => {
    const lejos = DEL_CAPITULO.replace('ORIGIN = 0x20000000', 'ORIGIN = 0x30000000');
    expect(comoVan(enFase('perdido', { guion: lejos }))).toEqual(['se para aquí', 'pendiente', 'pendiente']);
    const sinPila = DEL_CAPITULO.replace('ORIGIN(SRAM) + LENGTH(SRAM)', '0x40000000');
    expect(comoVan(enFase('perdido', { guion: sinPila }))).toEqual(['hecho', 'hecho', 'se para aquí']);
    const [, vectores = '', texto = ''] = /( {2}\.vectores.*\n)( {2}\.text.*\n)/u.exec(DEL_CAPITULO) ?? [];
    const alReves = DEL_CAPITULO.replace(vectores + texto, texto + vectores);
    expect(comoVan(enFase('perdido', { guion: alReves }))).toEqual(['pendiente', 'pendiente', 'pendiente']);
  });
});
