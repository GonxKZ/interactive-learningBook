/**
 * Las medidas que pide el encargo para el índice y los filtros, con el catálogo real si está en esta
 * máquina y siempre con uno inventado del mismo tamaño:
 *
 *   - el índice de obras pesa menos de 120 KB comprimido;
 *   - cualquier combinación de filtros se resuelve en menos de 4 ms.
 *
 * El peso se comprueba siempre. El tiempo, solo cuando se pide con EXPLORADOR_MEDIDAS=<archivo> y la
 * máquina en reposo: en una máquina ocupada mide lo que hacen los demás. Entonces cada combinación se
 * repite varias veces, cuenta la mediana y las cifras se guardan en ese archivo.
 *
 * Bajo mutation testing no se ejecutan: medir código mutado no dice nada.
 */
import { writeFileSync } from 'node:fs';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { crearAzar, tirarReal } from '#dominio/azar/azar.ts';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import { compactar } from '#aplicacion/biblioteca/catalogo.ts';
import { explorar } from '#aplicacion/biblioteca/explorar.ts';
import { FACETAS, FILTRO_INICIAL, ORDENES, porFaceta } from '#aplicacion/biblioteca/filtro.ts';
import type { Filtro } from '#aplicacion/biblioteca/filtro.ts';
import { indexar } from '#aplicacion/biblioteca/indice.ts';
import type { Indice } from '#aplicacion/biblioteca/indice.ts';
import { bibliotecaInventada } from './catalogo-inventado.ts';
import { leerBibliotecaReal, raizDeLaBiblioteca } from './catalogo-real.ts';

const LIMITE_DE_PESO = 120_000;
const LIMITE_POR_FILTRO_MS = 4;
const COMBINACIONES = 400;
const REPETICIONES = 7;

const bajoMutacion = process.env['STRYKER_MUTATOR_WORKER'] !== undefined;
const archivoDeMedidas = process.env['EXPLORADOR_MEDIDAS'];
const raiz = bajoMutacion ? null : raizDeLaBiblioteca();
const medidas: Record<string, Record<string, number | string>> = {};

function mediana(valores: readonly number[]): number {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.floor(ordenados.length / 2)] ?? 0;
}

function percentil(valores: readonly number[], parte: number): number {
  const ordenados = [...valores].sort((a, b) => a - b);
  return ordenados[Math.min(ordenados.length - 1, Math.floor(parte * ordenados.length))] ?? 0;
}

function cronometrar(hacer: () => unknown): number {
  const tiempos = Array.from({ length: REPETICIONES }, () => {
    const inicio = performance.now();
    hacer();
    return performance.now() - inicio;
  });
  return mediana(tiempos);
}

/** Combinaciones al azar, con semilla, y las peores que se nos ocurren. */
function combinaciones(indice: Indice): readonly Filtro[] {
  let azar = crearAzar(20_261_216);
  const real = (): number => {
    const tirada = tirarReal(azar);
    azar = tirada.azar;
    return tirada.valor;
  };
  const algunas = <Cosa>(lista: readonly Cosa[], cuantas: number): readonly Cosa[] =>
    Array.from({ length: cuantas }, () => lista[Math.floor(real() * lista.length)]).filter(
      (una): una is Cosa => una !== undefined,
    );
  const palabras = indice.catalogo.obras.titulos.flatMap((titulo) => titulo.split(' '));
  const { desde, hasta } = indice.universo.anios;
  const anio = (): number => desde + Math.floor(real() * (hasta - desde + 1));

  const alAzar = Array.from({ length: COMBINACIONES }, (): Filtro => ({
    texto: real() < 0.5 ? algunas(palabras, 1 + Math.floor(real() * 3)).join(' ') : '',
    selecciones: porFaceta((faceta) =>
      real() < 0.4 ? algunas(indice.universo.opciones[faceta], 1 + Math.floor(real() * 3)) : [],
    ),
    anios: real() < 0.4 ? { desde: anio(), hasta: anio() } : null,
    orden: ORDENES[Math.floor(real() * ORDENES.length)] ?? 'anio',
  }));
  const casiTodo = porFaceta((faceta) => indice.universo.opciones[faceta].slice(1));
  const peores: readonly Filtro[] = [
    ...ORDENES.map((orden) => ({ ...FILTRO_INICIAL, orden })),
    { texto: 'a e', selecciones: casiTodo, anios: { desde: desde + 1, hasta: hasta - 1 }, orden: 'lectura' },
    { ...FILTRO_INICIAL, texto: 'a', selecciones: { ...casiTodo, ruta: indice.universo.opciones.ruta } },
    { ...FILTRO_INICIAL, texto: 'the of and to in a on for with' },
    { ...FILTRO_INICIAL, texto: Array.from({ length: 100 }, () => 'a').join(' ') },
    { ...FILTRO_INICIAL, texto: 'zzzzzz' },
    ...FACETAS.map((faceta) => ({
      ...FILTRO_INICIAL,
      selecciones: { ...FILTRO_INICIAL.selecciones, [faceta]: indice.universo.opciones[faceta] },
    })),
  ];
  return [...peores, ...alAzar];
}

const catalogos: readonly (readonly [string, () => Pick<Biblioteca, 'recursos' | 'hipergrafo'>])[] = [
  ['un catálogo inventado de 1840 entradas', () => bibliotecaInventada()],
  ...(raiz === null ? [] : [['el catálogo real', () => leerBibliotecaReal(raiz)] as const]),
];

describe.skipIf(bajoMutacion)('medidas del explorador', () => {
  for (const [nombre, crear] of catalogos) {
    describe(`con ${nombre}`, () => {
      // Se prepara en la primera prueba: el cuerpo de un `describe` saltado también se ejecuta.
      let preparado: ReturnType<typeof compactar> | null = null;
      const catalogo = (): ReturnType<typeof compactar> => (preparado ??= compactar(crear()));
      const anotar = (clave: string, valor: number | string): void => {
        medidas[nombre] = { ...medidas[nombre], [clave]: valor };
        if (archivoDeMedidas !== undefined) writeFileSync(archivoDeMedidas, JSON.stringify(medidas, null, 2));
      };

      test('el índice de obras pesa menos de 120 KB comprimido', async ({ annotate }) => {
        const compacto = catalogo();
        const json = Buffer.from(JSON.stringify(compacto));
        const gzip = gzipSync(json, { level: 9 }).length;
        const brotli = brotliCompressSync(json, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }).length;
        anotar('obras', compacto.obras.ids.length);
        anotar('bytes sin comprimir', json.length);
        anotar('bytes con gzip', gzip);
        anotar('bytes con brotli', brotli);
        await annotate(
          `${compacto.obras.ids.length} obras: ${json.length} B, gzip ${gzip} B, brotli ${brotli} B`,
        );
        expect(gzip).toBeLessThan(LIMITE_DE_PESO);
      });

      test('cualquier combinación de filtros se resuelve y no da obras repetidas', () => {
        const indice = indexar(catalogo());
        for (const filtro of combinaciones(indice)) {
          const { obras } = explorar(indice, filtro);
          expect(new Set(obras).size).toBe(obras.length);
        }
      });

      test.skipIf(archivoDeMedidas === undefined)('y en menos de 4 ms', async ({ annotate }) => {
        const compacto = catalogo();
        const preparar = cronometrar(() => indexar(compacto));
        const indice = indexar(compacto);
        const filtros = combinaciones(indice);
        for (const filtro of filtros) explorar(indice, filtro);
        const tiempos = filtros.map((filtro) => cronometrar(() => explorar(indice, filtro)));
        const peor = Math.max(...tiempos);
        anotar('preparar el índice (ms)', Number(preparar.toFixed(2)));
        anotar('combinaciones', filtros.length);
        anotar('mediana por combinación (ms)', Number(mediana(tiempos).toFixed(3)));
        anotar('percentil 99 (ms)', Number(percentil(tiempos, 0.99).toFixed(3)));
        anotar('peor combinación (ms)', Number(peor.toFixed(3)));
        await annotate(
          `${filtros.length} combinaciones; mediana ${mediana(tiempos).toFixed(3)} ms, ` +
            `p99 ${percentil(tiempos, 0.99).toFixed(3)} ms, peor ${peor.toFixed(3)} ms; ` +
            `preparar el índice ${preparar.toFixed(1)} ms`,
        );
        expect(peor).toBeLessThan(LIMITE_POR_FILTRO_MS);
      });
    });
  }
});
