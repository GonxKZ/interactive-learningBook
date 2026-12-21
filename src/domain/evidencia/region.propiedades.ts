import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { analizarRegiones, extraerRegion, sinMarcas } from './region.ts';

/** Una línea de código cualquiera que no puede confundirse con una marca. */
const linea = fc
  .string({ maxLength: 30 })
  .filter((texto) => !texto.includes('region') && !/[\n\r]/u.test(texto));
const conTexto = linea.filter((texto) => texto.trim() !== '');
const lineas = fc.array(linea, { maxLength: 8 });
/** El contenido de una región: al menos una línea que no esté en blanco. */
const cuerpo = fc
  .tuple(lineas, conTexto, lineas)
  .map(([antes, alguna, despues]) => [...antes, alguna, ...despues]);
const nombre = fc.stringMatching(/^[a-z][a-z0-9-]{0,8}$/u);
const comentario = fc.constantFrom('//', '#', ';', '--');
/** Como en un archivo de verdad, cada línea termina en un salto, también la última. */
const archivo = (todas: readonly string[]): string => todas.map((una) => `${una}\n`).join('');

describe('leyes de las regiones', () => {
  test.prop([lineas, cuerpo, lineas, nombre, comentario])(
    'lo que se encierra entre dos marcas es exactamente lo que se extrae, con su número de línea',
    (antes, dentro, despues, r, marca) => {
      const texto = archivo([...antes, `${marca} region: ${r}`, ...dentro, `${marca} endregion`, ...despues]);
      const region = extraerRegion(texto, r);
      expect(region.lineas.map(({ texto: t }) => t)).toEqual(dentro);
      expect(region.lineas.map(({ numero }) => numero)).toEqual(dentro.map((_, i) => antes.length + 2 + i));
    },
  );

  test.prop([lineas, cuerpo, lineas, nombre])(
    'sin marcas queda el archivo entero menos las dos líneas de marca',
    (antes, dentro, despues, r) => {
      const texto = archivo([...antes, `// region: ${r}`, ...dentro, '// endregion', ...despues]);
      expect(sinMarcas(texto).map(({ texto: t }) => t)).toEqual([...antes, ...dentro, ...despues]);
    },
  );

  test.prop([
    fc.array(fc.oneof(linea, fc.constantFrom('// region: a', '// region: b', '// endregion', '# region:'))),
  ])('con marcas al azar nunca falla: cada región ofrecida copia líneas reales del archivo', (todas) => {
    const { regiones } = analizarRegiones(archivo(todas));
    for (const region of regiones.values()) {
      for (const { numero, texto: t } of region.lineas) expect(todas[numero - 1]).toBe(t);
      expect(region.lineas.some(({ texto: t }) => t.trim() !== '')).toBe(true);
    }
  });

  test.prop([lineas, cuerpo, lineas, nombre, nombre.map((n) => `${n}-dentro`)])(
    'una región dentro de otra aporta todas sus líneas a la de fuera',
    (antes, dentro, despues, fuera, interior) => {
      const texto = archivo([
        `// region: ${fuera}`,
        ...antes,
        `// region: ${interior}`,
        ...dentro,
        '// endregion',
        ...despues,
        '// endregion',
      ]);
      const deFuera = extraerRegion(texto, fuera).lineas;
      for (const una of extraerRegion(texto, interior).lineas) expect(deFuera).toContainEqual(una);
    },
  );

  test.prop([cuerpo, fc.integer({ min: 0, max: 8 })])(
    'la sangría es la menor de las líneas con texto',
    (dentro, espacios) => {
      const sangrado = dentro.map((t) => (t.trim() === '' ? t : `${' '.repeat(espacios)}${t}`));
      const menor = Math.min(
        ...sangrado.filter((t) => t.trim() !== '').map((t) => t.length - t.trimStart().length),
      );
      expect(extraerRegion(archivo(['// region: r', ...sangrado, '// endregion']), 'r').sangria).toBe(menor);
      expect(menor).toBeGreaterThanOrEqual(espacios);
    },
  );
});
