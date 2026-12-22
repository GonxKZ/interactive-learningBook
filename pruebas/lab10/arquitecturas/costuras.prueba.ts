/** Las líneas que cuesta añadir una clase de partícula se cuentan en el código fuente de cada programa. */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CUATRO_CLASES, REGLAS_DE_CLASE } from '#dominio/particulas/clases.ts';
import { COSTURAS } from '#dominio/laboratorios/lab10/arquitecturas/costuras.ts';

const PECERA = join(dirname(fileURLToPath(import.meta.url)), '../../../ejemplos/cinco-arquitecturas/pecera');
const leer = (archivo: string): string => readFileSync(join(PECERA, archivo), 'utf8');

const ARCHIVOS = {
  objetos: 'objetos.cpp',
  tabla: 'tabla.c',
  variante: 'variante.cpp',
  campos: 'campos.cpp',
  ecs: 'ecs.cpp',
  mezcla: 'ecs.cpp',
} as const;

function costura(codigo: string): { lineas: number; sitios: number } {
  const trozos = [...codigo.matchAll(/region: brasa[^\n]*\n([\s\S]*?)[^\n]*endregion/gu)];
  const lineas = trozos.flatMap(([, trozo = '']) => trozo.split('\n').filter((linea) => /\w/u.test(linea)));
  return { lineas: lineas.length, sitios: trozos.length };
}

describe('lo que cuesta añadir la brasa', () => {
  it.each(Object.entries(ARCHIVOS))('en %s son las líneas marcadas en %s', (programa, archivo) => {
    const esperada = Object.entries(COSTURAS).find(([id]) => id === programa)?.[1];
    expect(costura(leer(archivo))).toEqual(esperada);
  });

  it('todo lo que solo existe con la brasa está marcado', () => {
    for (const archivo of new Set(Object.values(ARCHIVOS))) {
      const dentro = [...leer(archivo).matchAll(/#if CON_BRASA\n([\s\S]*?)#(?:endif|else)/gu)];
      expect(dentro.length).toBeGreaterThan(0);
      for (const [, trozo = ''] of dentro) {
        const [primera = ''] = trozo.trimStart().split('\n');
        // La lista que da las direcciones de las tablas virtuales es del contraste, no del programa.
        if (!trozo.includes('anotar(BRASA')) expect(primera).toContain('region: brasa');
      }
    }
  });

  it('las reglas de las clases son las del modelo de partículas del libro', () => {
    const esperadas = CUATRO_CLASES.map((clase) => {
      const { gravedad, arrastre, restitucion, escalaFuerza } = REGLAS_DE_CLASE[clase];
      return [gravedad, arrastre, restitucion, escalaFuerza];
    });
    // Cada regla son cuatro números entre llaves, y alguno es una división: «127.0f / 128.0f».
    const reglas = (codigo: string): number[][] =>
      [...codigo.matchAll(/\{((?:-?[\d.]+f(?: \/ [\d.]+f)?(?:, )?){4})\}/gu)].map(([, numeros = '']) =>
        numeros.split(', ').map((numero) => {
          const [arriba = NaN, abajo = 1] = numero.split(' / ').map((uno) => Number.parseFloat(uno));
          return arriba / abajo;
        }),
      );
    expect(reglas(leer('clases.hpp'))).toEqual(esperadas);
    expect(reglas(leer('tabla.c'))).toEqual(esperadas);
  });
});
