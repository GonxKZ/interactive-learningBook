/** Las copias que usan los programas del capítulo, y los números que el texto y las fórmulas sacan de ellos. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import paso from '../contenido/disecciones/dis-pasar-de-una-fibra-a-otra.ts';
import limite from '../contenido/ecuaciones/ec-limite-de-un-fotograma.ts';
import sistema from '../contenido/laminas/lam-sistema-de-trabajos-con-fibras/lamina.ts';

const leer = (ruta: string): Promise<string> => readFile(`ejemplos/${ruta}`, 'utf8');

const salida = async (ejemplo: string): Promise<string> =>
  (await leer(`trabajos-del-fotograma/${ejemplo}/resultados.json`)).replaceAll('\\n', '\n');

it.each([
  ['trabajos-del-fotograma/trabajos/cambia.S', 'hilos/a-mano/cambia.S'],
  ['trabajos-del-fotograma/cerrojos/cambia.S', 'hilos/a-mano/cambia.S'],
  ['trabajos-del-fotograma/particulas/cambia.S', 'hilos/a-mano/cambia.S'],
  ['trabajos-del-fotograma/particulas/trabajos.hpp', 'trabajos-del-fotograma/trabajos/trabajos.hpp'],
  ['trabajos-del-fotograma/particulas/comun.hpp', 'particulas/cpu/comun.hpp'],
  ['trabajos-del-fotograma/particulas/columnas.hpp', 'particulas/cpu/columnas.hpp'],
  ['trabajos-del-fotograma/particulas/rejilla.hpp', 'particulas/cpu/rejilla.hpp'],
  ['trabajos-del-fotograma/particulas/en-paralelo.hpp', 'particulas/cpu/en-paralelo.hpp'],
])('%s es una copia de %s', async (copia, original) => {
  expect(await leer(copia)).toBe(await leer(original));
});

it('la disección enseña las mismas líneas que ejecuta el programa', async () => {
  const lineas = (texto: string): string[] =>
    texto
      .split('\n')
      .map((linea) => linea.replace(/\s*\/\/.*$/u, '').trim())
      .filter((linea) => linea !== '');
  const programa = lineas(await leer('trabajos-del-fotograma/trabajos/trabajos.hpp')).join('\n');
  for (const funcion of paso.texto.split('\n\n')) expect(programa).toContain(lineas(funcion).join('\n'));
});

it('las partículas acaban igual que con la versión de referencia, con cualquier reparto', async () => {
  const huellas = [...(await salida('particulas')).matchAll(/trozos: ([0-9a-f]{16})/gu)].map(
    ([, h = '']) => h,
  );
  expect(huellas).toHaveLength(6);
  const [primera = ''] = huellas;
  expect(new Set(huellas)).toEqual(new Set([primera]));
  expect(await leer('particulas/cpu/resultados.json')).toContain(primera);
});

it('hacen falta tantas fibras como hilos y trabajos que esperan', async () => {
  const filas = [...(await salida('trabajos')).matchAll(/(\d+) hilos, (\d+) trabajos .*?(\d+) fibras/gu)];
  expect(filas).toHaveLength(3);
  // El que lanza los demás también espera.
  for (const [, hilos, trabajos, fibras] of filas)
    expect(Number(fibras)).toBe(Number(hilos) + Number(trabajos) + 1);
});

it('la fórmula del límite usa el fotograma del principio y queda por debajo de lo que tarda', async () => {
  const { s = 0, w = 0, p = 0 } = limite.ejemplo.valores;
  const texto = await salida('linea');
  const solos = [
    ...(await leer('trabajos-del-fotograma/linea/linea.py')).matchAll(/^ {4}\("\w", "[^"]+", (\d+), 1, /gmu),
  ];
  expect(texto).toContain(`trabajo ${w} ms`);
  // La cámara se mueve mientras acaban las partículas, y no para a nadie.
  expect(solos.reduce((suma, [, ms]) => suma + Number(ms), 0)).toBe(s + 1);
  const mejor = Math.min(
    ...[...texto.matchAll(/^6 núcleos, \d+ trabajos +([\d,]+) ms/gmu)].map(([, ms = '']) =>
      Number(ms.replace(',', '.')),
    ),
  );
  expect(mejor).toBeGreaterThan(limite.calcular({ s, w, p }));
});

it('las pilas de las 160 fibras suman 24 MiB', () => {
  const cifras = sistema.piezas.find(({ id }) => id === 'libres')?.cifras?.map(({ valor }) => valor);
  expect(cifras).toEqual(['128', '32', `${(128 * 64 + 32 * 512) / 1024} MiB`]);
});
