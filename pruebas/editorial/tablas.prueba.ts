/**
 * Las tablas que se tocan. Lo escrito para cada fila tiene que casar con la tabla impresa en el capítulo, y
 * lo que se dice que ocurre, con lo que guardó el programa que lo comprueba.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { TablaExplicada } from '#dominio/explicaciones/tabla.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';

const raiz = new URL('../../', import.meta.url);
const carpeta = new URL('contenido/tablas/', raiz);
const leer = (ruta: string): string => readFileSync(new URL(ruta, raiz), 'utf8');

const esTabla = (valor: unknown): valor is TablaExplicada =>
  typeof valor === 'object' && valor !== null && 'id' in valor && 'filas' in valor;

async function cargar(archivo: string): Promise<TablaExplicada> {
  const modulo: unknown = await import(new URL(archivo, carpeta).href);
  const tabla = typeof modulo === 'object' && modulo !== null && 'default' in modulo ? modulo.default : null;
  if (!esTabla(tabla)) throw new TypeError(`${archivo} no exporta una tabla`);
  return tabla;
}

/** La primera columna de una tabla de Markdown, sin la cabecera. */
function primeraColumna(mdx: string, titulo: string): readonly string[] {
  const desde = mdx.indexOf(`<Comparativa titulo="${titulo}">`);
  if (desde === -1) return [];
  const escrita = mdx.slice(desde, mdx.indexOf('</Comparativa>', desde));
  return escrita
    .split('\n')
    .filter((linea) => linea.startsWith('|'))
    .slice(2)
    .map((linea) => linea.split('|')[1]?.trim() ?? '');
}

const { recursos } = await abrirBiblioteca();

describe.each(readdirSync(carpeta))('%s', (archivo) => {
  it('explica las mismas filas que están impresas en el capítulo, en el mismo orden', async () => {
    const { id, capitulo, titulo, filas } = await cargar(archivo);
    expect(`${id}.ts`).toBe(archivo);
    expect(filas.map(({ rotulo }) => rotulo)).toEqual(primeraColumna(leer(capitulo), titulo));
  });

  it('cada caso que dice haberse visto está en la salida de su programa', async () => {
    const { filas } = await cargar(archivo);
    for (const { visto } of filas.flatMap(({ casos }) => casos)) {
      if (visto === null) continue;
      expect(leer(`ejemplos/${visto.ejemplo}/resultados.json`)).toContain(visto.linea);
    }
  });

  it('cada fila tiene al menos un caso ejecutado, y todas sus relaciones llevan a otra fila', async () => {
    const { filas } = await cargar(archivo);
    const ids = filas.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const { id, casos, relaciones } of filas) {
      expect(casos.some(({ visto }) => visto !== null)).toBe(true);
      expect(relaciones.length).toBeGreaterThan(0);
      for (const { hacia } of relaciones) expect(ids.filter((otra) => otra !== id)).toContain(hacia);
    }
  });

  it('solo cita obras de la biblioteca', async () => {
    const { filas } = await cargar(archivo);
    for (const { recurso } of filas.flatMap(({ citas }) => citas)) expect(recursos.has(recurso)).toBe(true);
  });
});
