/** Un término escrito sin enlazar antes de que el lector lo conozca es un consejo, no un hilo suelto. */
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
  raiz = await mkdtemp(join(tmpdir(), 'vocabulario-'));
  await cp(LIMPIO, raiz, { recursive: true });
  // El término lo construye un capítulo posterior, que aún no está escrito.
  const plan = join(raiz, 'contenido/plan/volumen-2.ts');
  const texto = await readFile(plan, 'utf8');
  await writeFile(plan, texto.replace("terminos: ['hilo']", "terminos: ['hilo', 'puntero-colgante']"));
});
afterEach(() => rm(raiz, { recursive: true, force: true }));

/** Lo que se aconseja al añadir unas líneas al final del capítulo, sin la parte que es siempre igual. */
async function consejos(...lineas: readonly string[]): Promise<readonly string[]> {
  const original = await readFile(join(LIMPIO, CAPITULO), 'utf8');
  await writeFile(join(raiz, CAPITULO), `${original}\n${lineas.join('\n\n')}\n`);
  const { hallazgos } = revisarContenido(await leerContenido(biblioteca, { raiz }), biblioteca);
  expect(hallazgos.filter(({ clase }) => clase === 'error')).toEqual([]);
  return hallazgos.filter(({ clase }) => clase === 'repasar').map(({ que }) => que);
}

const AVISO = '«punteros colgantes» va sin enlazar y lo explica más adelante sin-escribir';
const ENLACE =
  '<T id="puntero-colgante" adelanto="uno que apunta a un objeto que ya no está">puntero colgante</T>';

test('avisa la primera vez, y una sola', async () => {
  expect(await consejos('Hay punteros colgantes.', 'Y otro puntero colgante.')).toEqual([AVISO]);
});

test('no avisa si ya se ha adelantado, y sí si se adelanta después', async () => {
  expect(await consejos(`Un ${ENLACE}.`, 'Hay punteros colgantes.')).toEqual([]);
  expect(await consejos('Hay punteros colgantes.', `Un ${ENLACE}.`)).toEqual([AVISO]);
});

test('en la misma frase cuenta lo que va delante', async () => {
  expect(await consejos(`Un ${ENLACE} y más punteros colgantes.`)).toEqual([]);
  expect(await consejos(`Hay punteros colgantes, y este ${ENLACE}.`)).toEqual([AVISO]);
});

test.each([
  ['en un programa', 'Con `puntero colgante` y\n\n```c\n// puntero colgante\n```'],
  ['en una cita', '> Un puntero colgante, dice la norma.'],
  ['en un titular', '### Un puntero colgante'],
])('no mira %s', async (_, texto) => {
  expect(await consejos(texto)).toEqual([]);
});

test('el autor puede decir que ahí no es el término, por su nombre o tal como lo escribe', async () => {
  expect(await consejos('{/* sin enlazar: puntero-colgante */}', 'Hay punteros colgantes.')).toEqual([]);
  expect(
    await consejos('Hay punteros colgantes.', '{/* sin enlazar: otra cosa, punteros colgantes */}'),
  ).toEqual([]);
});

test('con unos capítulos elegidos, solo se buscan sus consejos, y lo demás se dice igual', async () => {
  const original = await readFile(join(LIMPIO, CAPITULO), 'utf8');
  await writeFile(join(raiz, CAPITULO), `${original}\nHay punteros colgantes y un <T id="nada">nada</T>.\n`);
  const lectura = await leerContenido(biblioteca, { raiz });
  const de = (elegidos: ReadonlySet<string> | null): readonly string[] =>
    revisarContenido(lectura, biblioteca, { elegidos })
      .hallazgos.map(({ clase }) => clase)
      .sort();
  expect(de(null)).toEqual(['error', 'repasar']);
  expect(de(new Set(['ambito']))).toEqual(['error', 'repasar']);
  expect(de(new Set(['sin-escribir']))).toEqual(['error']);
});
