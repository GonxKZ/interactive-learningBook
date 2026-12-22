import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { ENLACES } from './_pruebas/enlaces.ts';
import type { EnlaceReal } from './_pruebas/enlaces.ts';
import { enlazar } from './enlace.ts';
import type { Enlace, Queja } from './enlace.ts';
import { leerNumero } from './guion.ts';
import { DEL_CAPITULO } from './guiones.ts';
import { PROGRAMAS } from './programas.ts';

/** Lo que diría `ld.lld` de cada queja. */
function enIngles(queja: Queja): string {
  switch (queja.clase) {
    case 'no-cabe':
      return `section '${queja.seccion}' will not fit in region '${queja.region}': overflowed by ${queja.sobran} bytes`;
    case 'se-pisan':
      return `section ${queja.una} ${queja.cual === 'vma' ? 'virtual' : 'load'} address range overlaps with ${queja.otra}`;
    case 'sin-region':
      return `línea ${queja.linea}: memory region not defined: ${queja.region}`;
    case 'sin-definir':
      return `undefined symbol: ${queja.nombre}`;
    case 'punto-atras':
      return `línea ${queja.linea}: unable to move location counter backward for section '${queja.seccion}'`;
    case 'no-se-entiende':
    case 'fuera-de-las-regiones':
    case 'sin-valor':
    case 'sin-recoger':
      return queja.clase;
  }
}

const enlazarComo = ({ programa, guion }: Pick<EnlaceReal, 'programa' | 'guion'>): Enlace => {
  const { entradas, pide } = PROGRAMAS[programa];
  return enlazar(guion, entradas, pide);
};
const conGuion = (guion: string): Enlace => enlazarComo({ programa: 'caja', guion });
const cambiado = (de: string, a: string): Enlace => {
  expect(DEL_CAPITULO).toContain(de);
  return conGuion(DEL_CAPITULO.replace(de, a));
};

/** `ld.lld` guarda una sección vacía si el guion le pone nombres dentro. No ocupa nada, así que aquí no cuenta. */
const llenas = ({ secciones }: EnlaceReal): EnlaceReal['secciones'] =>
  secciones.filter(([, , , tamano]) => tamano > 0);

describe('enlazar como ld.lld 21', () => {
  const casos = Object.entries(ENLACES);
  const bien = casos.filter(([, { errores }]) => errores.length === 0);
  const mal = casos.filter(([, { errores }]) => errores.length > 0);

  it.each(bien)('%s: las mismas direcciones y los mismos nombres', (_, real) => {
    const { secciones, simbolos, quejas } = enlazarComo(real);
    expect(quejas).toEqual([]);
    expect(
      secciones
        .filter(({ tamano }) => tamano > 0)
        .map(({ nombre, vma, lma, tamano, conBytes }) => [nombre, vma, lma, tamano, conBytes]),
    ).toEqual(llenas(real));
    expect(Object.fromEntries(simbolos.map(({ nombre, valor }) => [nombre, valor]))).toEqual(real.simbolos);
  });

  it.each(mal)('%s: las mismas quejas', (_, real) => {
    const sinValores = (error: string): string => error.replace(/ \(0x\w+\) backward to 0x\w+/u, ' backward');
    expect(enlazarComo(real).quejas.map(enIngles)).toEqual(real.errores.map(sinValores));
  });
});

describe('lo que este enlazador no sabe hacer', () => {
  it('dice en qué línea se pierde y con qué palabra', () => {
    expect(cambiado('*(.data*)', 'PROVIDE(a = .)').quejas).toEqual([
      { clase: 'no-se-entiende', linea: 17, que: '(' },
    ]);
    expect(conGuion('SECTIONS {\n  .text : { *(.text*) } > FLASH\n').quejas).toEqual([
      { clase: 'no-se-entiende', linea: 2, que: 'el final del guion' },
    ]);
    expect(cambiado('LOADADDR', 'MAX').quejas).toEqual([{ clase: 'no-se-entiende', linea: 21, que: 'MAX' }]);
    expect(cambiado('ALIGN(4)', 'ALIGN(é)').quejas).toEqual([
      { clase: 'no-se-entiende', linea: 18, que: 'é' },
    ]);
  });

  it('un comentario no cuenta, y las líneas que ocupa sí', () => {
    expect(conGuion(`/* uno\n   dos */ ${DEL_CAPITULO}`)).toEqual(conGuion(DEL_CAPITULO));
    expect(conGuion('/* uno\ndos */\n!').quejas).toEqual([{ clase: 'no-se-entiende', linea: 3, que: '!' }]);
  });

  it('avisa de una sección sin memoria, de un valor que aún no existe y de lo que nadie recoge', () => {
    expect(cambiado('  } > SRAM AT > FLASH', '  }').quejas).toEqual([
      { clase: 'fuera-de-las-regiones', linea: 15, seccion: '.data' },
    ]);
    expect(cambiado('ORIGIN(SRAM) + LENGTH(SRAM)', 'SIZEOF(.data)').quejas).toEqual([
      { clase: 'sin-valor', linea: 8, nombre: '.data' },
    ]);
    expect(cambiado('LENGTH(SRAM);', 'pila;').quejas).toEqual([
      { clase: 'sin-valor', linea: 8, nombre: 'pila' },
    ]);
    expect(cambiado('  /DISCARD/ : { *(.ARM.exidx*) }\n', '').quejas).toEqual(
      ['caja.o', 'main.o', 'arranque.o'].map((archivo) => ({
        clase: 'sin-recoger',
        archivo,
        seccion: '.ARM.exidx',
      })),
    );
  });
});

it('lee los números como el enlazador', () => {
  expect(['128K', '8k', '1M', '0x20000000', '4096', '0x1K', '12G', 'K'].map(leerNumero)).toEqual([
    131072,
    8192,
    1048576,
    0x20000000,
    4096,
    1024,
    null,
    null,
  ]);
});

it('el guion del instrumento es el del ejemplo', () => {
  expect(DEL_CAPITULO).toBe(readFileSync('ejemplos/arranque-sin-sistema/preparar/enlazado.ld', 'utf8'));
});
