import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { capitulo, volumen } from './_pruebas/plan.ts';
import { comprobarLectura, dependencias, PALABRAS_MINIMAS_POR_TEMA, prometidos } from './lectura.ts';
import type { TextoDeCapitulo, Uso } from './lectura.ts';

/** Para cada capítulo, cuántos términos construye y cuáles de los ya construidos usa. */
const libros = fc.array(
  fc.record({ construye: fc.nat({ max: 3 }), usa: fc.array(fc.nat({ max: 99 }), { maxLength: 6 }) }),
  { minLength: 1, maxLength: 12 },
);

/** Un libro en el que cada término se define antes de usarse. */
function libroCorrecto(receta: readonly { readonly construye: number; readonly usa: readonly number[] }[]) {
  const conocidos: string[] = [];
  const partes = receta.map(({ construye, usa }, indice) => {
    const propios = Array.from({ length: construye }, (_, orden) => `t-${indice}-${orden}`);
    conocidos.push(...propios);
    const usados = usa.flatMap((cual) => conocidos[cual % Math.max(conocidos.length, 1)] ?? []);
    const previsto = capitulo(`capitulo-${indice}`, { terminos: propios });
    const texto: TextoDeCapitulo = {
      capitulo: previsto.id,
      usos: [
        ...propios.map((termino): Uso => ({ clase: 'define', termino })),
        ...usados.map((termino): Uso => ({ clase: 'usa', termino })),
      ],
      desarrolla: [{ tema: 'unico', palabras: PALABRAS_MINIMAS_POR_TEMA }],
      presentes: new Set(prometidos(previsto)),
    };
    return { previsto, texto };
  });
  return {
    plan: [volumen(1, ...partes.map((parte) => parte.previsto))],
    textos: partes.map((parte) => parte.texto),
  };
}

describe('lectura del libro entero', () => {
  test.prop([libros])('un libro en el que todo se define antes de usarse no tiene huecos', (receta) => {
    const { plan, textos } = libroCorrecto(receta);
    expect(comprobarLectura(plan, textos)).toEqual({ huecos: [], pendientes: [] });
  });

  test.prop([libros])('cada capítulo depende solo de capítulos anteriores', (receta) => {
    const { plan, textos } = libroCorrecto(receta);
    const orden = textos.map((texto) => texto.capitulo);
    for (const { capitulo: uno, necesita } of dependencias(plan, textos)) {
      expect(orden.indexOf(necesita)).toBeLessThan(orden.indexOf(uno));
    }
  });

  test.prop([libros, fc.nat()])('borrar una definición siempre se nota', (receta, semilla) => {
    const { plan, textos } = libroCorrecto(receta);
    const definiciones = textos.flatMap((texto) => texto.usos.filter((uso) => uso.clase === 'define'));
    const borrada = definiciones[semilla % Math.max(definiciones.length, 1)];
    fc.pre(borrada !== undefined);
    const mutilados = textos.map((texto) => ({
      ...texto,
      usos: texto.usos.filter((uso) => uso !== borrada),
    }));
    expect(comprobarLectura(plan, mutilados).huecos.join('\n')).toContain(
      `no construye «${borrada.termino}»`,
    );
  });

  test.prop([libros, fc.shuffledSubarray([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])])(
    'el resultado no depende del orden en que lleguen los textos',
    (receta, orden) => {
      const { plan, textos } = libroCorrecto(receta);
      const primeros = orden.flatMap((indice) => textos[indice] ?? []);
      const resto = textos.filter((texto) => !primeros.includes(texto));
      expect(comprobarLectura(plan, [...primeros, ...resto])).toEqual(comprobarLectura(plan, textos));
    },
  );
});
