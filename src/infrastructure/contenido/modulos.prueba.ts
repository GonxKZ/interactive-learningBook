import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { z } from 'zod';
import * as esquemas from './esquemas.ts';
import { cargar, motivoDe, rutaDe } from './modulos.ts';
import type { Defecto } from './modulos.ts';

let carpeta: string;
let numero = 0;

beforeAll(async () => {
  carpeta = await mkdtemp(join(tmpdir(), 'estratos-modulos-'));
});

afterAll(async () => {
  await rm(carpeta, { recursive: true, force: true });
});

/** Escribe un módulo de prueba y lo carga con `esquema`; devuelve sus defectos sin la ruta. */
async function defectosDe<T>(
  texto: string,
  esquema: z.ZodType<T>,
): Promise<readonly Omit<Defecto, 'archivo'>[]> {
  numero += 1;
  const ruta = join(carpeta, `modulo-${String(numero)}.ts`);
  await writeFile(ruta, texto);
  const carga = await cargar(ruta, 'modulo.ts', esquema);
  return (carga.defectos ?? []).map(({ linea, que, arreglo }) => ({ linea, que, arreglo }));
}

const termino = (cambios: string): string =>
  [
    'export default {',
    "  id: 'pila',",
    "  nombre: 'pila',",
    "  ingles: 'stack',",
    '  variantes: [],',
    "  necesidad: 'n',",
    "  definicion: 'd',",
    "  frontera: 'f',",
    '  falsosAmigos: [],',
    '  lenguajes: null,',
    '  vecinos: [],',
    "  citas: [{ recurso: 'r-1', lugar: 'p. 1' }],",
    cambios,
    '};',
  ].join('\n');

describe('cargar', () => {
  test('un módulo válido devuelve su valor y su texto', async () => {
    const ruta = join(carpeta, 'valido.ts');
    await writeFile(ruta, termino(''));
    const carga = await cargar(ruta, 'valido.ts', esquemas.termino);
    expect(carga.valor?.nombre).toBe('pila');
    expect(carga.defectos).toBeUndefined();
  });

  test('un valor de otro tipo', async () => {
    expect(await defectosDe(termino('  nombre: 3,'), esquemas.termino)).toEqual([
      { linea: 13, que: '«nombre» debería ser un texto', arreglo: 'Cámbialo por un texto' },
    ]);
  });

  test('un campo que falta', async () => {
    const texto = termino('').replace("  frontera: 'f',\n", '');
    expect(await defectosDe(texto, esquemas.termino)).toEqual([
      { linea: 1, que: 'Falta «frontera»', arreglo: 'Añádelo: tiene que ser un texto' },
    ]);
  });

  test('un campo que sobra y uno que ya no existe', async () => {
    expect(await defectosDe(termino("  tema: 'x',\n  slug: 'y',"), esquemas.termino)).toEqual([
      { linea: 13, que: 'Sobra el campo «tema»', arreglo: 'Quítalo o corrige su nombre' },
      {
        linea: 14,
        que: 'El campo «slug» ya no existe',
        arreglo: 'Quítalo: el id del capítulo ya es su dirección',
      },
    ]);
  });

  test('una lista con menos elementos de los necesarios', async () => {
    expect(await defectosDe(termino('  citas: [],'), esquemas.termino)).toEqual([
      { linea: 13, que: 'La lista «citas» necesita al menos 1 elemento', arreglo: 'Complétala' },
    ]);
  });

  test('un valor que no está entre los admitidos', async () => {
    const vecino = "  vecinos: [{ termino: 'marco', vinculo: 'quiere', explicacion: 'e' }],";
    expect(await defectosDe(termino(vecino), esquemas.termino)).toEqual([
      {
        linea: 13,
        que: '«vecinos[0].vinculo» no admite «quiere»',
        arreglo:
          'Usa uno de estos valores: es-un, parte-de, se-implementa-con, presupone, se-distingue-de, alternativa-a',
      },
    ]);
  });

  test('una lista larga de valores admitidos se acorta', async () => {
    const [defecto] = await defectosDe(
      'export default { n: 99 };',
      z.strictObject({ n: z.literal([1, 2, 3, 4, 5, 6, 7, 8, 9]) }),
    );
    expect(defecto?.arreglo).toBe('Usa uno de estos valores: 1, 2, 3, 4, 5, 6, 7, 8…');
    expect(defecto?.que).toBe('«n» no admite «99»');
  });

  test('una clave que falta en un registro que tiene que estar completo', async () => {
    const lenguajes =
      "  lenguajes: { c: { como: 'x' }, cpp: { como: 'x' }, java: { como: 'x' }, python: { como: 'x' }, rust: { como: 'x' } },";
    expect(await defectosDe(termino(lenguajes), esquemas.termino)).toEqual([
      { linea: 13, que: 'Falta «lenguajes.cuda»', arreglo: 'Añádelo' },
    ]);
  });

  test('un valor que no tiene ninguna de las formas posibles', async () => {
    const lenguajes =
      "  lenguajes: { c: { otra: 1 }, cpp: { como: 'x' }, java: { como: 'x' }, python: { como: 'x' }, rust: { como: 'x' }, cuda: { como: 'x' } },";
    expect(await defectosDe(termino(lenguajes), esquemas.termino)).toEqual([
      {
        linea: 13,
        que: '«lenguajes.c» no tiene ninguna de las formas admitidas',
        arreglo: 'Compáralo con su tipo en src/domain',
      },
    ]);
  });

  test('un valor fijo que falta, y una clase que falta', async () => {
    const esquema = z.strictObject({
      n: z.literal([1, 2]),
      ocurriria: z.discriminatedUnion('clase', [
        z.strictObject({ clase: z.literal('exito') }),
        z.strictObject({ clase: z.literal('avisa') }),
      ]),
    });
    expect(await defectosDe('export default {\n  ocurriria: {},\n};', esquema)).toEqual([
      { linea: 1, que: 'Falta «n»', arreglo: 'Usa uno de estos valores: 1, 2' },
      { linea: 2, que: 'Falta «ocurriria.clase»', arreglo: 'Usa uno de estos valores: exito, avisa' },
    ]);
  });

  test('un valor no admitido que es un objeto se muestra como tal', async () => {
    const [defecto] = await defectosDe(
      "export default { n: { a: 'b' } };",
      z.strictObject({ n: z.enum(['x']) }),
    );
    expect(defecto?.que).toBe('«n» no admite «{"a":"b"}»');
  });

  test('una clase que no existe en un valor con varias clases', async () => {
    const esquema = z.strictObject({
      ocurriria: z.discriminatedUnion('clase', [
        z.strictObject({ clase: z.literal('exito') }),
        z.strictObject({ clase: z.literal('avisa') }),
      ]),
    });
    expect(await defectosDe("export default {\n  ocurriria: { clase: 'explota' },\n};", esquema)).toEqual([
      {
        linea: 2,
        que: '«ocurriria.clase» no admite «explota»',
        arreglo: 'Usa uno de estos valores: exito, avisa',
      },
    ]);
  });

  test('un identificador sin su prefijo y un ejemplo sin capítulo', async () => {
    const esquema = z.strictObject({
      hito: z.templateLiteral(['ms-', z.string()]),
      ejemplo: z.templateLiteral([z.string(), '/', z.string()]),
      otro: z.templateLiteral([z.string(), '.', z.string()]),
    });
    const texto = "export default {\n  hito: '1960-algol',\n  ejemplo: 'colgante',\n  otro: 'x',\n};";
    expect(await defectosDe(texto, esquema)).toEqual([
      {
        linea: 2,
        que: '«hito» no tiene la forma de su clase de identificador',
        arreglo: 'Empieza por «ms-»',
      },
      {
        linea: 3,
        que: '«ejemplo» no tiene la forma de su clase de identificador',
        arreglo: 'Escríbelo como capitulo/nombre',
      },
      {
        linea: 4,
        que: '«otro» no tiene la forma de su clase de identificador',
        arreglo: 'Compáralo con su tipo en src/domain',
      },
    ]);
  });

  test('una comprobación propia, como que algo sea una función', async () => {
    const texto = termino('').replace('export default {', "export default {\n  calcular: 'x',");
    const esquema = z.looseObject({
      calcular: z.custom<() => number>((valor) => typeof valor === 'function', 'debería ser una función'),
    });
    expect(await defectosDe(texto, esquema)).toEqual([
      { linea: 2, que: '«calcular» debería ser una función', arreglo: 'Corrige su valor' },
    ]);
  });

  test('otros límites se explican sin el texto en inglés de la biblioteca de validación', async () => {
    expect(
      await defectosDe(
        "export default { a: ['x', 'y'] };",
        z.strictObject({ a: z.array(z.string()).max(1) }),
      ),
    ).toEqual([{ linea: 1, que: '«a» no es válido', arreglo: 'Compáralo con su tipo en src/domain' }]);
  });

  test('el valor exportado entero, cuando no es un objeto', async () => {
    expect(await defectosDe('export default 3;', esquemas.termino)).toEqual([
      { linea: 1, que: 'El valor exportado debería ser un objeto', arreglo: 'Cámbialo por un objeto' },
    ]);
  });

  test('un archivo que no se puede importar y uno sin exportación por defecto', async () => {
    const [roto] = await defectosDe('export default {\n', esquemas.termino);
    expect(roto?.que.startsWith('No se puede cargar: ')).toBe(true);
    expect(roto?.arreglo).toBe('Corrige el error que indica');
    expect(await defectosDe('export const a = 1;', esquemas.termino)).toEqual([
      { linea: null, que: 'No exporta nada por defecto', arreglo: 'Acaba el archivo con «export default …»' },
    ]);
  });

  test('sin exportación por defecto, se rescata la única con nombre que sirve, y el defecto se dice igual', async () => {
    const ruta = join(carpeta, 'rescate.ts');
    await writeFile(
      ruta,
      `${termino('').replace('export default {', 'export const pila = {')}\nexport const otra = { id: 1 };\n`,
    );
    const carga = await cargar(ruta, 'rescate.ts', esquemas.termino);
    expect(carga.defectos).toEqual([
      {
        archivo: 'rescate.ts',
        linea: null,
        que: 'No exporta nada por defecto',
        arreglo: 'Acaba el archivo con «export default pila;»',
      },
    ]);
    expect(carga.rescatado?.valor.id).toBe('pila');
    expect(carga.rescatado?.exportacion).toBe('pila');
    expect(carga.rescatado?.fuente.startsWith('export const pila = {')).toBe(true);
  });

  test('si sirven dos exportaciones con nombre, no se rescata ninguna', async () => {
    const ruta = join(carpeta, 'dos.ts');
    const uno = termino('').replace('export default {', 'export const a = {');
    await writeFile(ruta, `${uno}\n${uno.replace('export const a', 'export const b')}\n`);
    const carga = await cargar(ruta, 'dos.ts', esquemas.termino);
    expect(carga.defectos?.map(({ arreglo }) => arreglo)).toEqual([
      'Acaba el archivo con «export default …»',
    ]);
    expect(carga.rescatado).toBeUndefined();
  });

  test('un archivo que no existe', async () => {
    const carga = await cargar(join(carpeta, 'no-existe.ts'), 'no-existe.ts', esquemas.termino);
    expect(carga.defectos?.[0]?.que.startsWith('No se puede cargar: ')).toBe(true);
  });
});

describe('rutaDe', () => {
  test('escribe el camino como se escribe en el código', () => {
    expect(rutaDe(['capitulos', 3, 'hitos', 0])).toBe('capitulos[3].hitos[0]');
    expect(rutaDe([])).toBe('');
    expect(rutaDe([0, 'a'])).toBe('[0].a');
  });
});

describe('motivoDe', () => {
  test('la primera línea del mensaje, se lance lo que se lance', () => {
    expect(motivoDe(new Error('primera\nsegunda'))).toBe('primera');
    expect(motivoDe('un texto')).toBe('un texto');
    expect(motivoDe(42)).toBe('42');
  });
});
