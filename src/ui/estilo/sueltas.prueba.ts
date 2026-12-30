import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ARCHIVOS_DE_LETRA, LETRA_ESENCIAL } from './letra.ts';
import { letrasSueltas } from './sueltas.ts';

/** Las letras que declara la hoja: su familia, sus pesos, su estilo, sus caracteres y el archivo del que salen. */
const declaradas = [
  ...readFileSync(new URL('letra.css', import.meta.url), 'utf8').matchAll(/@font-face \{[^}]*\}/gu),
].map(([regla]) => {
  const de = (nombre: string): string => new RegExp(`${nombre}:\\s*([^;]*);`, 'u').exec(regla)?.[1] ?? '';
  const [desde = 400, hasta = desde] = de('font-weight').split(' ').map(Number);
  const rangos = de('unicode-range')
    .split(',')
    .map((uno) =>
      uno
        .trim()
        .replace('U+', '')
        .split('-')
        .map((punta) => Number.parseInt(punta, 16)),
    );
  return {
    familia: de('font-family').replaceAll("'", ''),
    pesa: (peso: number): boolean => peso >= desde && peso <= hasta,
    estilo: de('font-style'),
    trae: (codigo: number): boolean => rangos.some(([a = 0, b = a]) => codigo >= a && codigo <= b),
    archivo: /url\('([^']*)'\)/u.exec(de('src'))?.[1] ?? '',
  };
});

/** Los archivos que pediría el navegador con estas letras. */
const pide = (ademas: readonly string[]): readonly string[] =>
  letrasSueltas(ademas).map(([letra, caracter]) => {
    const [, cursiva, peso, familia] = /^(italic )?(\d+) 1em "(.*)"$/u.exec(letra) ?? [];
    const suya = declaradas.find(
      (una) =>
        una.familia === familia &&
        una.pesa(Number(peso)) &&
        una.estilo === (cursiva === undefined ? 'normal' : 'italic') &&
        una.trae(caracter.codePointAt(0) ?? 0),
    );
    return suya?.archivo ?? `nadie trae «${caracter}» en ${letra}`;
  });

describe('las letras que se piden antes de que haya texto', () => {
  it('las de siempre salen de archivos que ya se precargan', () => {
    expect(LETRA_ESENCIAL).toEqual(expect.arrayContaining([...pide([])]));
  });
  it('las que añade una página, de los suyos, sea cual sea la parte', () => {
    for (const { familia, ruta } of ARCHIVOS_DE_LETRA) {
      if (familia !== 'texto') continue;
      const nuevas = pide([ruta]).slice(pide([]).length);
      expect(nuevas.length, ruta).toBeGreaterThan(0);
      expect(new Set(nuevas), ruta).toEqual(new Set([ruta]));
    }
  });
  it('no se pide nada de lo que no es del libro, como las letras de las fórmulas', () => {
    expect(letrasSueltas(['/_astro/KaTeX_Main-Regular.woff2'])).toEqual(letrasSueltas([]));
  });
});
