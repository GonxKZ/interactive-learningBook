/**
 * Quien comprueba el texto y la página tienen que conocer los mismos componentes, con los mismos
 * atributos. Si se añade uno a la página y no a la lista de `src/domain/conexiones/capitulo.ts`, cada
 * capítulo que lo use recibiría un aviso sin razón, y lo que se quita de la página pasaría sin avisar.
 */
import { readFile } from 'node:fs/promises';
import { describe, expect, test } from 'vitest';
import { COMPONENTES } from '#dominio/conexiones/capitulo.ts';

const leer = (ruta: string): Promise<string> =>
  readFile(new URL(`../../src/ui/${ruta}`, import.meta.url), 'utf8');

const registrados = [
  ...(await leer('composicion/componentes.ts')).matchAll(/^import (\w+) from '#ui\/(.+)';$/gmu),
].map(([, nombre = '', archivo = '']) => ({ nombre, archivo }));

/** De qué clase es un atributo, según el tipo con el que lo declara su componente. */
function claseDe(tipo: string): string {
  if (tipo.startsWith('readonly ')) return 'lista';
  if (tipo === 'boolean') return 'logico';
  if (tipo === 'number') return 'numero';
  return /\bstring \| number\b/u.test(tipo) ? 'texto-o-numero' : 'texto';
}

/**
 * Lo que un capítulo no escribe. `evidencia` y `explicadas` las pasan las pruebas; `modo` y `obras`, la página propia
 * de una lámina, y `breve`, la de un momento de la historia, que cuenta debajo por qué está unido con cada uno.
 */
const AJENOS_AL_CAPITULO: ReadonlySet<string> = new Set([
  'evidencia',
  'explicadas',
  'modo',
  'obras',
  'breve',
]);

/** Los atributos de un componente que un capítulo puede escribir. */
function declarados(fuente: string): readonly string[] {
  const [, cuerpo = ''] = /^interface Props \{\n(.*?)^\}/msu.exec(fuente) ?? [];
  return [...cuerpo.matchAll(/^ {2}(\w+)(\??): (.+);$/gmu)]
    .filter(([, nombre = '']) => !AJENOS_AL_CAPITULO.has(nombre))
    .map(([, nombre = '', opcional = '', tipo = '']) => `${nombre}${opcional}: ${claseDe(tipo)}`)
    .sort();
}

test('el comprobador conoce los mismos componentes que la página', () => {
  expect(Object.keys(COMPONENTES).sort()).toEqual(registrados.map(({ nombre }) => nombre).sort());
});

describe('cada componente admite los atributos que declara', () => {
  test.each(registrados)('$nombre', async ({ nombre, archivo }) => {
    const admitidos = Object.entries(COMPONENTES[nombre] ?? {})
      .map(([atributo, { clase, obligatorio }]) => `${atributo}${obligatorio ? '' : '?'}: ${clase}`)
      .sort();
    expect(admitidos).toEqual(declarados(await leer(archivo)));
  });
});
