import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-del-texto-al-programa/lamina.ts';
import { ARCHIVOS, INICIAL, montaje } from '#contenido/laminas/lam-del-texto-al-programa/montaje.ts';

const leer = (ruta: string): string =>
  readFileSync(new URL(`../../ejemplos/leer-un-programa/${ruta}`, import.meta.url), 'utf8');

/** Lo que escribió GCC al ejecutar el ejemplo, de donde salen los tamaños y los sitios del dibujo. */
const medido = leer('etapas/resultados.json');

describe('la lámina sale de lo que se ha medido', () => {
  it('con el mismo programa que enseña el capítulo', () => {
    expect(leer('etapas/particulas.c')).toBe(leer('particulas/particulas.c'));
  });

  it('el largo de cada hoja es el tamaño de su archivo', () => {
    for (const { nombre, bytes } of ARCHIVOS) expect(medido).toContain(`${String(bytes)} ${nombre}\\n`);
  });

  it('la tira encendida está donde está la llamada', () => {
    const enElTexto = ARCHIVOS.slice(0, 3).map(({ llamada }) => llamada.en);
    for (const byte of enElTexto) expect(medido).toMatch(new RegExp(`(?:^|\\\\n|")${String(byte)}:`, 'u'));
    expect(medido).toContain('e8 00 00 00 00');
    expect(medido).toContain('e8 64 fe ff ff');
  });

  it('las cifras de las fichas son las del dibujo', () => {
    for (const { pieza, bytes } of ARCHIVOS) {
      const cifra = lamina.piezas.find(({ id }) => id === pieza)?.cifras?.[0]?.valor;
      expect(cifra?.replace('\u202F', '')).toBe(`${String(bytes)} bytes`);
    }
  });
});

describe('el montaje', () => {
  it('tiene al menos un sólido de cada pieza de la lámina y ninguno de otra', () => {
    const montadas = montaje(INICIAL).solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza]));
    expect(new Set(montadas)).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('cada etapa añade una hoja y no quita nada', () => {
    let antes: readonly string[] = [];
    for (const hechas of [0, 1, 2, 3, 4, 5] as const) {
      const nombres = montaje({ hechas }).solidos.map(({ id }) => id);
      expect(new Set(nombres).size).toBe(nombres.length);
      expect(nombres).toEqual(expect.arrayContaining([...antes]));
      expect(nombres.filter((id) => id.startsWith('hoja-'))).toHaveLength(Math.min(5, hechas + 1));
      antes = nombres;
    }
  });
});
