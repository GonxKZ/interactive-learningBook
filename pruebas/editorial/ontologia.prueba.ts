import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import volumen1 from '#contenido/plan/volumen-1.ts';
import volumen2 from '#contenido/plan/volumen-2.ts';
import volumen3 from '#contenido/plan/volumen-3.ts';
import volumen4 from '#contenido/plan/volumen-4.ts';
import volumen5 from '#contenido/plan/volumen-5.ts';
import volumen6 from '#contenido/plan/volumen-6.ts';
import volumen7 from '#contenido/plan/volumen-7.ts';
import volumen8 from '#contenido/plan/volumen-8.ts';
import { defectosDeTerminos } from '#dominio/ontologia/vecindario.ts';
import type { Termino } from '#dominio/ontologia/termino.ts';
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';

const PLANES = [volumen1, volumen2, volumen3, volumen4, volumen5, volumen6, volumen7, volumen8];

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

  it('los nombres y los falsos amigos van con letras a secas, sin marcas', async () => {
    const terminos = await Promise.all(archivos.map(cargar));
    const palabras = terminos.flatMap(({ nombre, falsosAmigos }) => [
      nombre,
      ...falsosAmigos.map(({ palabra }) => palabra),
    ]);
    expect(palabras.filter((palabra) => palabra.includes('`'))).toEqual([]);
  });

  it('no tiene defectos: vecinos, enlaces y citas apuntan a cosas que existen', async () => {
    const terminos = await Promise.all(archivos.map(cargar));
    const { recursos } = await abrirBiblioteca();
    const previstos = PLANES.flatMap(({ capitulos }) => capitulos.flatMap((capitulo) => capitulo.terminos));
    expect(defectosDeTerminos(terminos, (id) => recursos.has(id), previstos)).toEqual([]);
  });
});
