import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { COMPILADORES, VERSIONES } from './estado.ts';
import { comoEsta, lasDeLosDos, lasQueTiene, NOVEDADES } from './novedades.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/cpp26/lenguaje/resultados.json', 'utf8')));
/** Lo que se probó con GCC 15.2 y con Clang 21.1, un renglón por novedad. */
const matriz = (pasos.find(({ id }) => id === 'matriz')?.salida ?? '')
  .trimEnd()
  .split('\n')
  .slice(1)
  .map((renglon) => renglon.split(/\s{2,}/u));

describe('las veintiuna', () => {
  it('son las del capítulo, con sus nombres y sus documentos', () => {
    expect(NOVEDADES.map(({ nombre, documento }) => [nombre.replaceAll('`', ''), documento])).toEqual(
      matriz.map(([nombre, documento]) => [nombre, documento]),
    );
  });

  it('lo que dicen las tablas de GCC 15 y de Clang 21 es lo que se midió', () => {
    const probado = matriz.map(([, , , gcc = '', clang = '']) =>
      [gcc, clang].map((uno) => uno.startsWith('sí')),
    );
    const enLasTablas = NOVEDADES.map((uno) => [
      comoEsta('gcc', 15, uno) !== 'no',
      comoEsta('clang', 21, uno) !== 'no',
    ]);
    expect(enLasTablas).toEqual(probado);
  });

  it('no se repite ninguna sigla ni ningún identificador', () => {
    expect(new Set(NOVEDADES.map(({ sigla }) => sigla)).size).toBe(NOVEDADES.length);
    expect(new Set(NOVEDADES.map(({ id }) => id)).size).toBe(NOVEDADES.length);
  });
});

describe('por versiones', () => {
  it('se empieza sin ninguna y se acaba con todo lo que dicen las tablas', () => {
    for (const cual of COMPILADORES) {
      const { primera, ultima } = VERSIONES[cual];
      expect(lasQueTiene(cual, primera)).toEqual([]);
      const versiones = NOVEDADES.flatMap((uno) => uno[cual].map(({ desde }) => desde));
      expect(Math.min(...versiones)).toBe(primera + 1);
      expect(Math.max(...versiones)).toBe(ultima);
    }
  });

  it('solo hay una que no está en ninguna de las dos', () => {
    const ninguna = NOVEDADES.filter(({ gcc, clang }) => gcc.length === 0 && clang.length === 0);
    expect(ninguna.map(({ id }) => id)).toEqual(['concepto']);
  });

  it('diez para los dos con las del capítulo, y trece con las últimas', () => {
    expect(lasDeLosDos({ gcc: 15, clang: 21 })).toHaveLength(10);
    expect(lasDeLosDos({ gcc: VERSIONES.gcc.ultima, clang: VERSIONES.clang.ultima })).toHaveLength(13);
  });
});
