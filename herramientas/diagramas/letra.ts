/**
 * La letra del libro para los diagramas. Mide cada texto con los anchos de verdad, para saber si cabe antes de
 * dibujarlo, y mete en el archivo solo las letras que se usan: en GitHub no se puede cargar una letra de fuera.
 */
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import subsetFont from 'subset-font';
import { abrirSfnt, medir } from '../fuentes/sfnt.ts';
import type { Medidas } from '../fuentes/sfnt.ts';

export const CARAS = {
  texto: { archivo: 'estratos-texto-400', familia: 'Texto', peso: 400, estilo: 'normal' },
  cursiva: { archivo: 'estratos-texto-400-cursiva', familia: 'Texto', peso: 400, estilo: 'italic' },
  firme: { archivo: 'estratos-texto-600', familia: 'Texto', peso: 600, estilo: 'normal' },
  codigo: { archivo: 'estratos-codigo-400', familia: 'Codigo', peso: 400, estilo: 'normal' },
} as const;
export type Cara = keyof typeof CARAS;

/** El «+» es el de la interfaz, como en el libro: con el de la prosa, «C++» parecería «C + +». */
const DEL_MAS = 'estratos-interfaz-400-700';

/** Los trozos en que está partida cada letra, del más usado al menos. */
const TROZOS = ['nucleo', 'latin', 'europeo', 'signos', 'griego', 'cajas'];

interface Trozo {
  readonly bytes: Buffer;
  readonly medidas: Medidas;
}

export interface Letra {
  /** Lo que ocupa un texto a lo ancho. Si una letra no está en el libro, se detiene: saldría con otra. */
  readonly ancho: (texto: string, cara: Cara, tamano: number) => number;
  /** Las reglas `@font-face` con las letras que se han usado, dentro del propio archivo. */
  readonly incrustar: (usos: ReadonlyMap<Cara, string>) => Promise<string>;
}

async function abrirTrozos(
  carpeta: string,
  archivo: string,
  nombres: readonly string[],
): Promise<readonly Trozo[]> {
  const suyos = TROZOS.flatMap(
    (trozo) => nombres.find((nombre) => nombre.startsWith(`${archivo}-${trozo}.`)) ?? [],
  );
  return Promise.all(
    suyos.map(async (nombre) => {
      const bytes = await readFile(join(carpeta, nombre));
      const entera = await subsetFont(bytes, '', { targetFormat: 'sfnt', keepAllGlyphs: true });
      return { bytes, medidas: medir(abrirSfnt(entera)) };
    }),
  );
}

export async function abrirLetra(carpeta: string): Promise<Letra> {
  const nombres = await readdir(carpeta);
  const porCara = new Map<Cara, readonly Trozo[]>();
  const caras: readonly Cara[] = ['texto', 'cursiva', 'firme', 'codigo'];
  for (const cara of caras) porCara.set(cara, await abrirTrozos(carpeta, CARAS[cara].archivo, nombres));

  const [delMas] = await abrirTrozos(carpeta, DEL_MAS, nombres);
  const trozoDe = (letra: string, cara: Cara): Trozo => {
    if (letra === '+' && cara !== 'codigo' && delMas !== undefined) return delMas;
    const punto = letra.codePointAt(0) ?? 0;
    const suyo = porCara.get(cara)?.find(({ medidas }) => medidas.ancho(punto) !== undefined);
    if (suyo === undefined) throw new Error(`La letra «${cara}» del libro no tiene «${letra}»`);
    return suyo;
  };

  return {
    ancho: (texto, cara, tamano) =>
      Array.from(texto).reduce((suma, letra) => {
        const { medidas } = trozoDe(letra, cara);
        return suma + ((medidas.ancho(letra.codePointAt(0) ?? 0) ?? 0) / medidas.unidadesPorEm) * tamano;
      }, 0),
    incrustar: async (usos) => {
      const reglas: string[] = [];
      for (const [cara, texto] of usos) {
        const { familia, peso, estilo } = CARAS[cara];
        const porTrozo = Map.groupBy(new Set(Array.from(texto)), (letra) => trozoDe(letra, cara));
        for (const [trozo, letras] of porTrozo) {
          const { bytes } = trozo;
          const pequena = await subsetFont(bytes, letras.join(''), { targetFormat: 'woff2' });
          const rango = letras.map((letra) => `U+${(letra.codePointAt(0) ?? 0).toString(16)}`).join(',');
          reglas.push(
            `@font-face{font-family:${familia};font-weight:${peso};font-style:${estilo};src:url(data:font/woff2;base64,${pequena.toString('base64')}) format('woff2');unicode-range:${rango}}`,
          );
        }
      }
      return reglas.join('');
    },
  };
}
