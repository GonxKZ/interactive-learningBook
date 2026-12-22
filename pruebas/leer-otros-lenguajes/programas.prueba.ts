/** Los programas del instrumento son los que se han ejecutado, letra a letra. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { recorrer } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/maquina.ts';
import { LENGUAJES, PROGRAMAS } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/programas.ts';
import { versionExplicita } from '#dominio/instrumentos/ins-lo-que-no-se-escribe/texto.ts';

const CARPETA = 'ejemplos/leer-otros-lenguajes';
const leer = (ruta: string): string => readFileSync(`${CARPETA}/${ruta}`, 'utf8');
/** Las marcas de región son del libro, no del programa. */
const sinMarcas = (codigo: string): string =>
  codigo
    .split('\n')
    .filter((linea) => !/^\s*(?:\/\/|#) (?:region:|endregion)/u.test(linea))
    .join('\n');

const resultados = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const salidaDe = (ejemplo: string, paso: string): string | undefined =>
  resultados.parse(JSON.parse(leer(`${ejemplo}/resultados.json`))).pasos.find(({ id }) => id === paso)
    ?.salida;

describe('los programas del instrumento', () => {
  it.each(LENGUAJES)('el de %s es el del ejemplo', (lenguaje) => {
    const { archivo, texto } = PROGRAMAS[lenguaje];
    expect(texto).toBe(leer(`particula/${archivo}`));
  });

  it.each([
    ['cpp', 'explicita.cpp'],
    ['java', 'Principal.java'],
    ['python', 'explicita.py'],
    ['rust', 'explicita.rs'],
  ] as const)('la versión explícita de %s es la que se ha ejecutado', (lenguaje, archivo) => {
    expect(versionExplicita(PROGRAMAS[lenguaje]).texto).toBe(
      sinMarcas(leer(`lo-que-no-se-escribe/${archivo}`)),
    );
  });

  it.each(LENGUAJES)('el cálculo escribe lo mismo que el programa de %s', (lenguaje) => {
    const salida = `${recorrer().at(-1)?.salida.join('\n') ?? ''}\n`;
    expect(salidaDe('particula', lenguaje)).toBe(salida);
  });
});
