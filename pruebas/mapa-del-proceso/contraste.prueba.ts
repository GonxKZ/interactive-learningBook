/**
 * El motor calcula el mapa a partir de las cabeceras de los archivos y de las llamadas al sistema. Aquí se
 * compara con lo que se vio de verdad: los mapas que guardó `observar.ts` y las salidas que enseña el
 * capítulo. Si el motor cambia de opinión en una sola dirección, falla.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import {
  BIBLIOTECA,
  ENLAZADOR,
  LANZAMIENTOS,
  PROGRAMAS,
} from '#dominio/instrumentos/ins-mapa-del-proceso/archivos.ts';
import type { Forma } from '#dominio/instrumentos/ins-mapa-del-proceso/archivos.ts';
import { hexadecimal } from '#dominio/instrumentos/ins-mapa-del-proceso/memoria.ts';
import type { Region } from '#dominio/instrumentos/ins-mapa-del-proceso/memoria.ts';
import {
  darPaso,
  enBlanco,
  pasosDe,
  trasLosPasos,
} from '#dominio/instrumentos/ins-mapa-del-proceso/pasos.ts';

const ejecutable = z.object({
  cargas: z.array(
    z.object({
      desplazamiento: z.number(),
      direccion: z.number(),
      enArchivo: z.number(),
      enMemoria: z.number(),
      permisos: z.string(),
    }),
  ),
  relro: z.object({ direccion: z.number(), tamano: z.number() }).nullable(),
});
const mapas = z
  .object({
    biblioteca: ejecutable,
    enlazador: ejecutable,
    formas: z.array(
      ejecutable.extend({
        forma: z.enum(['dinamico', 'sin-relro', 'estatico']),
        fijo: z.array(z.string()),
        alAzar: z.array(z.array(z.string())),
      }),
    ),
  })
  .parse(JSON.parse(readFileSync(new URL('evidencias/mapas.json', import.meta.url), 'utf8')));

const resultados = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
function salidaDe(ejemplo: string, paso: string): readonly string[] {
  const archivo = new URL(
    `../../ejemplos/del-archivo-al-proceso/${ejemplo}/resultados.json`,
    import.meta.url,
  );
  const { pasos } = resultados.parse(JSON.parse(readFileSync(archivo, 'utf8')));
  const encontrado = pasos.find(({ id }) => id === paso);
  if (encontrado === undefined) throw new Error(`el ejemplo ${ejemplo} no tiene el paso ${paso}`);
  return encontrado.salida.trim().split('\n');
}

const NOMBRES: Readonly<Record<string, string>> = {
  monton: '[heap]',
  pila: '[stack]',
  vvar: '[vvar]',
  'vvar-reloj': '[vvar_vclock]',
  vdso: '[vdso]',
  vsyscall: '[vsyscall]',
};
const ARCHIVOS = {
  programa: 'programa',
  biblioteca: 'libc.so.6',
  enlazador: 'ld-linux-x86-64.so.2',
  cache: 'ld.so.cache',
} as const;

const comoLinux = (regiones: readonly Region[]): readonly string[] =>
  regiones.map(({ id, desde, hasta, permisos, archivo, desplazamiento }) =>
    [
      `${hexadecimal(desde)}-${hexadecimal(hasta)}`,
      `${permisos}p`,
      desplazamiento.toString(16).padStart(8, '0'),
      archivo === null ? (NOMBRES[id] ?? '') : ARCHIVOS[archivo],
    ]
      .join(' ')
      .trim(),
  );

describe('los números del motor', () => {
  test('son los de las cabeceras', () => {
    expect(BIBLIOTECA).toEqual(mapas.biblioteca);
    expect(ENLAZADOR).toEqual(mapas.enlazador);
    expect(PROGRAMAS).toEqual(
      Object.fromEntries(mapas.formas.map(({ forma, cargas, relro }) => [forma, { cargas, relro }])),
    );
  });
});

describe.each(mapas.formas)('el mapa del programa $forma', ({ forma, fijo, alAzar }) => {
  const entero = (lanzamiento: number): readonly string[] =>
    comoLinux(trasLosPasos(forma, lanzamiento, pasosDe(forma).length));

  test('con las direcciones fijas sale igual, región por región', () => {
    expect(entero(0)).toEqual(fijo);
  });

  test('y en cada ejecución al azar, también', () => {
    const lanzamientos = LANZAMIENTOS[forma].slice(1);
    expect(lanzamientos.length).toBeGreaterThanOrEqual(6);
    expect(lanzamientos.map((_, lugar) => entero(lugar + 1))).toEqual(alAzar.slice(0, lanzamientos.length));
  });
});

describe('lo que enseña el capítulo', () => {
  test('cuando execve termina, las mismas catorce regiones que ve el depurador', () => {
    const deExecve = pasosDe('dinamico').filter(({ quien }) => quien === 'execve').length;
    const vistas = salidaDe('mapa', 'primera-instruccion')
      .filter((linea) => /^[0-9a-f]{16} /u.test(linea))
      .map((linea) => linea.split(/\s+/u))
      .map(([desde = '', hasta = '', , , permisos]) => [
        Number(`0x${desde}`),
        Number(`0x${hasta}`),
        permisos,
      ]);
    expect(vistas).toHaveLength(14);
    expect(
      trasLosPasos('dinamico', 0, deExecve).map(({ desde, hasta, permisos }) => [
        desde,
        hasta,
        `${permisos}p`,
      ]),
    ).toEqual(vistas);
  });

  test('las llamadas son las que apuntó strace, con sus números y en su orden', () => {
    const apuntadas = salidaDe('mapa', 'llamadas')
      .filter((linea) => /^(?:mmap|mprotect|munmap|brk\([0-9a-f])/u.test(linea))
      .map((linea) => linea.replace(/\)\s+= /u, ') = '));
    let regiones = enBlanco;
    const hechas = pasosDe('dinamico').flatMap((paso) => {
      const dado = darPaso({ forma: 'dinamico', lanzamiento: 0, regiones }, paso);
      ({ regiones } = dado);
      return dado.llamada === null ? [] : [dado.llamada];
    });
    expect(hechas).toEqual(apuntadas);
  });

  test.each<[Forma, string, string]>([
    ['dinamico', 'mapa', 'ejecutar'],
    ['estatico', 'estatico', 'estatico'],
  ])('el mapa %s suma las regiones y los KiB que imprime el programa', (forma, ejemplo, paso) => {
    const regiones = trasLosPasos(forma, 0, pasosDe(forma).length);
    const bytes = regiones.reduce((suma, { desde, hasta }) => suma + hasta - desde, 0);
    expect(salidaDe(ejemplo, paso).join('\n')).toContain(
      `${String(regiones.length)} regiones, ${String(bytes / 1024)} KiB de direcciones`,
    );
  });
});
