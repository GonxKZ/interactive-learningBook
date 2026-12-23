/** Los números del capítulo del grafo, contra lo que imprimen sus programas, y las cuentas del ejercicio a mano. */
import { readFile } from 'node:fs/promises';
import { expect, it } from 'vitest';
import barrera from '../contenido/disecciones/dis-barrera-de-imagen.ts';
import textura from '../contenido/ecuaciones/ec-lo-que-ocupa-una-textura.ts';
import grafo from '../contenido/laminas/lam-grafo-de-un-fotograma-diferido/lamina.ts';
import colas from '../contenido/secuencias/sec-dos-colas-y-una-valla.ts';

const leer = (ruta: string): Promise<string> => readFile(`ejemplos/grafo-del-fotograma/${ruta}`, 'utf8');

const salida = async (ejemplo: string): Promise<string> =>
  (await leer(`${ejemplo}/resultados.json`)).replaceAll('\\n', '\n');

const capitulo = (): Promise<string> => readFile('contenido/v7/grafo-del-fotograma.mdx', 'utf8');

const minusculas = (nombre: string): string => nombre.replace(/^(?:El|La|Las|Los) /u, '').toLowerCase();

it('cada textura de la lámina ocupa y vive lo que dice el programa', async () => {
  const filas = new Map(
    [...(await salida('fotograma')).matchAll(/^(\p{L}[\p{L} ]+?) +([\d,]+) +(\d+ a \d+) +[\d,]+$/gmu)].map(
      ([, nombre = '', mb, vida]) => [nombre, [mb, vida]],
    ),
  );
  expect(filas.size).toBe(12);
  const conCifras = grafo.piezas.filter(
    ({ id, cifras }) => id.startsWith('texturas/') && cifras !== undefined,
  );
  expect(conCifras).toHaveLength(12);
  for (const { nombre, cifras = [] } of conCifras) {
    const [mb, vida] = filas.get(minusculas(nombre)) ?? [];
    expect(cifras.map(({ valor }) => valor)).toEqual([
      `${mb} MB`,
      `del pase ${vida?.replace(' a ', ' al ')}`,
    ]);
  }
});

it('las flechas de la lámina son lo que declara cada pase', async () => {
  const declarados = [
    ...(await salida('fotograma')).matchAll(/(?:^|") ?\d+ (.+)\n +lee +(.+)\n +escribe +(.+)$/gmu),
  ].map(([, pase = '', lee = '', escribe = '']) => ({
    pase,
    lee: lee.split(', ').filter((una) => una !== 'nada' && !escribe.split(', ').includes(una)),
    escribe: escribe.split(', '),
  }));
  expect(declarados).toHaveLength(12);
  const nombreDe = new Map(grafo.piezas.map(({ id, nombre }) => [id, minusculas(nombre)]));
  const flechas = grafo.relaciones.filter(
    ({ desde, hacia }) =>
      (desde.startsWith('pases/') && hacia.startsWith('texturas/')) ||
      (desde.startsWith('texturas/') && hacia.startsWith('pases/')),
  );
  for (const { pase, lee, escribe } of declarados) {
    const suyo = grafo.piezas.find(
      ({ id, nombre }) => id.startsWith('pases/') && minusculas(nombre) === pase,
    );
    const leidas = flechas.filter(({ hacia }) => hacia === suyo?.id).map(({ desde }) => nombreDe.get(desde));
    const pintadas = flechas
      .filter(({ desde }) => desde === suyo?.id)
      .map(({ hacia }) => nombreDe.get(hacia));
    expect(leidas.toSorted()).toEqual(lee.toSorted());
    expect(pintadas.toSorted()).toEqual(escribe.toSorted());
  }
});

it('lo que se disecciona es la barrera que ejecuta el programa', async () => {
  const programa = (await leer('vulkan/barrera.cpp')).split('\n').map((linea) => linea.trim());
  for (const linea of barrera.texto.split('\n')) expect(programa).toContain(linea.trim());
});

it('la fórmula redondea a los mismos trozos que el grafo', async () => {
  expect(await leer('fotograma/grafo.hpp')).toContain("TROZO = 65'536");
  const { w = 0, h = 0, b = 0 } = textura.ejemplo.valores;
  expect(textura.calcular({ w, h, b })).toBe(127 * 65_536);
  // Las doce texturas, con la misma fórmula, dan el total que imprime el programa.
  const tamanos = [
    [2048, 2048, 4],
    ...[4, 4, 4, 4, 1, 1, 8, 8].map((bytes) => [1920, 1080, bytes]),
    [960, 540, 8],
    ...[4, 4].map((bytes) => [1920, 1080, bytes]),
  ];
  const total = tamanos.reduce((suma, [w = 0, h = 0, b = 0]) => suma + textura.calcular({ w, h, b }), 0);
  expect((total / 1e6).toFixed(1)).toBe('108.4');
});

it('compartir la memoria no cambia ni un píxel, y el reparto aguanta diez mil fotogramas', async () => {
  const texto = await salida('fotograma');
  expect(texto).toMatch(/píxeles, 0 distintos/u);
  expect(texto).toMatch(/pases mal quitados o mal dejados +0$/mu);
  expect(texto).toMatch(/lecturas que encuentran otra cosa +0$/mu);
  expect(texto).toMatch(/sin barrera entre medias +0$/mu);
  expect(texto).toMatch(/se pisan las dos colas +0$/mu);
});

it('las instrucciones de cincuenta pases son las que suma el texto', async () => {
  const fila = /^ +50((?: +\d+){5})$/mu.exec(await salida('fotograma'))?.[1] ?? '';
  const suma = fila
    .trim()
    .split(/ +/u)
    .reduce((total, parte) => total + Number(parte), 0);
  const dicha = /unas ([\d\u202f]+) instrucciones entre todo/u.exec(await capitulo())?.[1] ?? '';
  expect(Math.round(suma / 1000)).toBe(Number(dicha.replaceAll('\u202f', '')) / 1000);
});

it('la CPU espera a la valla y cada semáforo se enciende antes de lo que lo espera', () => {
  const cuando = (id: string): number => colas.intercambios.find((uno) => uno.id === id)?.llega ?? NaN;
  const de = (id: string) => colas.actividades.find((una) => una.id === id);
  expect(de('oclusion')?.desde).toBeGreaterThanOrEqual(cuando('primer-semaforo'));
  expect(cuando('primer-semaforo')).toBeGreaterThanOrEqual(de('geometria')?.hasta ?? NaN);
  expect(de('luz')?.desde).toBeGreaterThanOrEqual(cuando('segundo-semaforo'));
  expect(cuando('la-valla')).toBeGreaterThanOrEqual(de('luz')?.hasta ?? NaN);
  expect(de('espera-cpu')?.hasta).toBe(cuando('la-valla'));
});

/** Las cinco texturas del ejercicio a mano, con lo que ocupan y los pases entre los que viven. */
const CINCO = [
  { mide: 8, desde: 1, hasta: 3 },
  { mide: 4, desde: 2, hasta: 4 },
  { mide: 8, desde: 3, hasta: 4 },
  { mide: 16, desde: 4, hasta: 5 },
  { mide: 8, desde: 5, hasta: 6 },
] as const;

/** Pone cada textura en el primer hueco que no use otra a la vez, y dice dónde ha caído cada una. */
function reparte(orden: readonly number[]): readonly number[] {
  const sitios: number[] = [];
  for (const cual of orden) {
    const una = CINCO[cual];
    if (una === undefined) continue;
    const estorban = CINCO.map((otra, i) => ({ ...otra, sitio: sitios[i] }))
      .filter(({ desde, hasta }) => desde <= una.hasta && una.desde <= hasta)
      .flatMap(({ sitio, mide }) => (sitio === undefined ? [] : [{ sitio, mide }]))
      .toSorted((a, b) => a.sitio - b.sitio);
    let sitio = 0;
    for (const otra of estorban) {
      if (sitio + una.mide <= otra.sitio) break;
      sitio = Math.max(sitio, otra.sitio + otra.mide);
    }
    sitios[cual] = sitio;
  }
  return sitios;
}
const total = (sitios: readonly number[]): number =>
  Math.max(...sitios.map((sitio, i) => sitio + (CINCO[i]?.mide ?? 0)));

it('el ejercicio de los seis pases sale con los números de su solución', () => {
  const vivo = [1, 2, 3, 4, 5, 6].map((pase) =>
    CINCO.filter(({ desde, hasta }) => desde <= pase && pase <= hasta).reduce(
      (suma, { mide }) => suma + mide,
      0,
    ),
  );
  expect(vivo).toEqual([8, 12, 20, 28, 24, 8]);
  expect(CINCO.reduce((suma, { mide }) => suma + mide, 0)).toBe(44);
  const llegada = reparte([0, 1, 2, 3, 4]);
  expect(llegada.slice(0, 4)).toEqual([0, 8, 12, 20]);
  expect(total(llegada)).toBe(36);
  const justo = reparte([3, 2, 1, 0, 4]);
  expect(justo).toEqual([0, 24, 16, 0, 16]);
  expect(total(justo)).toBe(28);
});
