import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defectosDeTerminos } from '#dominio/ontologia/vecindario.ts';
import type { Termino } from '#dominio/ontologia/termino.ts';
import { OBRAS } from './obras.ts';

const carpeta = new URL('../../contenido/ontologia/', import.meta.url);
const archivos = readdirSync(carpeta).filter((archivo) => archivo.endsWith('.ts'));

const esTermino = (valor: unknown): valor is Termino =>
  typeof valor === 'object' && valor !== null && 'id' in valor && 'definicion' in valor;

async function cargar(archivo: string): Promise<Termino> {
  const modulo: unknown = await import(new URL(archivo, carpeta).href);
  const termino =
    typeof modulo === 'object' && modulo !== null && 'default' in modulo ? modulo.default : null;
  if (!esTermino(termino)) throw new TypeError(`${archivo} no exporta un término`);
  return termino;
}

describe('la ontología escrita', () => {
  it('cada archivo se llama como el término que define', async () => {
    for (const archivo of archivos) {
      expect((await cargar(archivo)).id).toBe(archivo.replace(/\.ts$/u, ''));
    }
  });

  it('no tiene defectos: vecinos, enlaces y citas apuntan a cosas que existen', async () => {
    const terminos = await Promise.all(archivos.map(cargar));
    const obras = new Set(OBRAS.map(({ id }) => id));
    expect(defectosDeTerminos(terminos, (id) => obras.has(id))).toEqual([]);
  });
});
