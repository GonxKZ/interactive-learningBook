import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { anclarLlamadas, lineasResaltadas, recortar } from './fragmento.ts';

/** Líneas de código cualquiera que no son marcas de región ni intentos de serlo. */
const lineaDeCodigo = fc
  .string({
    unit: fc.constantFrom('a', 'b', ' ', '/', '#', ';', '-', ':', 'r', 'e', 'g', 'i', 'o', 'n', '{', '}'),
  })
  .filter((linea) => !/^\s*(?:\/\/|#|;|--|\/\*|<!--)\s*(?:end)?region\b/u.test(linea));

/**
 * Un archivo con regiones bien anidadas. Se describe como una lista de órdenes: abrir una región,
 * cerrar la última abierta o escribir una línea. Al final se cierran las que queden.
 */
const archivo = fc
  .array(fc.oneof(fc.constant<'abrir'>('abrir'), fc.constant<'cerrar'>('cerrar'), lineaDeCodigo), {
    maxLength: 40,
  })
  .map((ordenes) => {
    const lineas: string[] = [];
    const abiertas: string[] = [];
    const contenido = new Map<string, string[]>();
    let siguiente = 0;
    const escribir = (linea: string): void => {
      lineas.push(linea);
      for (const nombre of abiertas) contenido.get(nombre)?.push(linea);
    };
    for (const orden of ordenes) {
      if (orden === 'abrir') {
        const nombre = `r${siguiente++}`;
        lineas.push(`// region: ${nombre}`);
        abiertas.push(nombre);
        contenido.set(nombre, []);
      } else if (orden === 'cerrar') {
        if (abiertas.pop() !== undefined) lineas.push('// endregion');
      } else {
        escribir(orden);
      }
    }
    while (abiertas.pop() !== undefined) lineas.push('// endregion');
    // Cada línea termina en su salto, como en cualquier archivo de texto.
    return { fuente: lineas.map((linea) => `${linea}\n`).join(''), lineas, contenido };
  });

describe('leyes del trozo', () => {
  test.prop([archivo])(
    'el archivo entero conserva cada línea de código, en orden y con su número',
    ({ fuente, lineas }) => {
      const codigo = lineas.flatMap((texto, indice) =>
        /^\/\/ (?:region: r\d+|endregion)$/u.test(texto) ? [] : [{ numero: indice + 1, texto }],
      );
      if (codigo.length === 0) {
        expect(() => recortar(fuente)).toThrow();
        return;
      }
      expect(recortar(fuente).lineas).toEqual(codigo);
    },
  );

  test.prop([archivo])(
    'cada región enseña justo las líneas de código escritas mientras estaba abierta',
    ({ fuente, contenido }) => {
      for (const [nombre, esperadas] of contenido) {
        if (esperadas.length === 0) {
          expect(() => recortar(fuente, nombre)).toThrow(/vacía/u);
          continue;
        }
        const { lineas } = recortar(fuente, nombre);
        expect(lineas.map(({ texto }) => texto)).toEqual(esperadas);
        // Los números crecen y son los del archivo entero.
        const todas = recortar(fuente).lineas;
        for (const linea of lineas) expect(todas).toContainEqual(linea);
        expect(lineas.map(({ numero }) => numero)).toEqual(
          [...lineas.map(({ numero }) => numero)].sort((a, b) => a - b),
        );
      }
    },
  );

  test.prop([
    fc
      .integer({ min: 1, max: 60 })
      .chain((total) =>
        fc.tuple(fc.constant(total), fc.uniqueArray(fc.integer({ min: 1, max: total }), { minLength: 1 })),
      ),
  ])('escribir unas líneas como tramos y leerlas devuelve las mismas', ([total, elegidas]) => {
    const ordenadas = [...elegidas].sort((a, b) => a - b);
    const tramos: string[] = [];
    for (let i = 0; i < ordenadas.length;) {
      let j = i;
      while (ordenadas[j + 1] === (ordenadas[j] ?? 0) + 1) j++;
      tramos.push(i === j ? String(ordenadas[i]) : `${ordenadas[i]}-${ordenadas[j]}`);
      i = j + 1;
    }
    expect([...lineasResaltadas(tramos.join(', '), total)].sort((a, b) => a - b)).toEqual(ordenadas);
  });

  test.prop([fc.uniqueArray(fc.string({ minLength: 1, maxLength: 12 }), { minLength: 1, maxLength: 20 })])(
    'una llamada anclada a un texto único cae en la línea que lo contiene',
    (textos) => {
      const fragmento = {
        lineas: textos.map((texto, indice) => ({ numero: indice + 1, texto: `«${texto}»` })),
      };
      textos.forEach((texto, indice) => {
        const unica = fragmento.lineas.filter((linea) => linea.texto.includes(`«${texto}»`)).length === 1;
        if (unica) expect(anclarLlamadas([`«${texto}»`], fragmento)).toEqual([indice + 1]);
      });
    },
  );
});
