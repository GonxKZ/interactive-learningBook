/** Un enlace que llama a un capítulo por un título que no es el suyo es un consejo, no un hilo suelto. */
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { leerContenido } from '#infra/contenido/contenido.ts';
import { revisarContenido } from '#infra/contenido/revision.ts';
import { bibliotecaDePrueba } from './biblioteca.ts';

const LIMPIO = fileURLToPath(new URL('./limpio/', import.meta.url));
const CAPITULO = 'contenido/v1/ambito.mdx';
const biblioteca = bibliotecaDePrueba();

let raiz: string;
beforeEach(async () => {
  raiz = await mkdtemp(join(tmpdir(), 'titulos-'));
  await cp(LIMPIO, raiz, { recursive: true });
});
afterEach(() => rm(raiz, { recursive: true, force: true }));

/** Lo que se aconseja al añadir unas líneas al final del capítulo. */
async function consejos(...lineas: readonly string[]): Promise<readonly string[]> {
  const original = await readFile(join(LIMPIO, CAPITULO), 'utf8');
  await writeFile(join(raiz, CAPITULO), `${original}\n${lineas.join('\n\n')}\n`);
  const { hallazgos } = revisarContenido(await leerContenido(biblioteca, { raiz }), biblioteca);
  expect(hallazgos.filter(({ clase }) => clase === 'error')).toEqual([]);
  return hallazgos.filter(({ clase }) => clase === 'repasar').map(({ que, arreglo }) => `${que}. ${arreglo}`);
}

const VIEJO = '<C id="memoria">La casa de los datos</C>';
const AVISO =
  '«La casa de los datos» no es el título de memoria, que se llama «Dónde viven los datos». Escribe «Dónde viven los datos», o cuenta con tus palabras de qué va, en minúscula';

test.each([
  ['detrás de una palabra', `Se cuenta en ${VIEJO}.`],
  ['entre paréntesis', `Es una dirección (${VIEJO}).`],
  ['detrás de una cita', `Lo dice la norma <F id="r-c23" en="§3.14" />, y se cuenta en ${VIEJO}.`],
  ['detrás de un trozo de código', `Con \`malloc\` ${VIEJO} cambia.`],
  ['en una lista', `- Para saber más, ${VIEJO}.`],
  ['en una tabla', `| Uno | Dos |\n|---|---|\n| Mira ${VIEJO} | nada |`],
])('avisa %s', async (_, texto) => {
  expect(await consejos(texto)).toEqual([AVISO]);
});

test.each([
  ['al principio de un párrafo', `${VIEJO} lo cuenta.`],
  ['al principio de otra frase', `Hay más. ${VIEJO} lo cuenta.`],
  ['en otra frase entre paréntesis', `Hay más. (${VIEJO} lo cuenta.)`],
  ['en el párrafo siguiente', `Hay más y sigue\n\n${VIEJO} lo cuenta.`],
  ['en otra casilla', `| Uno | Dos |\n|---|---|\n| nada | ${VIEJO} |`],
])('no avisa %s, donde la mayúscula no dice nada', async (_, texto) => {
  expect(await consejos(texto)).toEqual([]);
});

test('no avisa con el título del capítulo ni con el de uno de sus apartados', async () => {
  expect(await consejos('Se cuenta en <C id="memoria">Dónde viven los datos</C>.')).toEqual([]);
  expect(await consejos('Se cuenta en <C id="memoria">Bytes con dirección</C>.')).toEqual([]);
});

test('no avisa con un nombre propio, y sí con una palabra que solo está en el plan', async () => {
  expect(await consejos('Se cuenta en <C id="memoria">Meltdown</C>.')).toEqual([]);
  expect(await consejos('Se cuenta en <C id="memoria">Distinguir</C>.')).toHaveLength(1);
});
