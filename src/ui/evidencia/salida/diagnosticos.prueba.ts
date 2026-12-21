import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { comoSeGuarda } from '../../../../pruebas/visores/guardado.ts';
import { leerDiagnosticos } from './diagnosticos.ts';
import type { Diagnostico, Ubicacion } from './diagnosticos.ts';

/**
 * Las salidas son reales: las generó `pruebas/visores/generar/ejemplos.ts` con GCC, Clang, rustc, javac,
 * Python, nvcc, ld, Valgrind y los detectores de GCC. Aquí solo se leen.
 */
const CARPETA = join(process.cwd(), 'pruebas', 'visores', 'ejemplos', 'muestras');
const esquemaDeResultado = z.object({
  pasos: z.array(z.object({ id: z.string(), salida: z.string(), errores: z.string() })),
});
const esquemaDeManifiesto = z.object({ archivos: z.array(z.string()) });

function leer(
  ejemplo: string,
  paso: string,
  flujo: 'salida' | 'errores' = 'errores',
): readonly Diagnostico[] {
  const carpeta = join(CARPETA, ejemplo);
  const { archivos } = esquemaDeManifiesto.parse(
    JSON.parse(readFileSync(join(carpeta, 'manifiesto.json'), 'utf8')),
  );
  const { pasos } = esquemaDeResultado.parse(
    JSON.parse(readFileSync(join(carpeta, 'resultados.json'), 'utf8')),
  );
  const encontrado = pasos.find(({ id }) => id === paso);
  if (encontrado === undefined) throw new Error(`No hay paso ${paso} en ${ejemplo}`);
  return leerDiagnosticos(encontrado[flujo], archivos);
}

const lugar = (ubicacion: Ubicacion | null): string | null =>
  ubicacion === null
    ? null
    : [ubicacion.archivo, ubicacion.linea, ubicacion.columna].filter((parte) => parte !== null).join(':');

/** Lo esencial de cada bloque, para compararlo de un vistazo. */
const resumir = (bloques: readonly Diagnostico[]) =>
  bloques.map(({ gravedad, mensaje, causa }) => ({ gravedad, mensaje, causa: lugar(causa) }));
const tipos = (bloques: readonly Diagnostico[]) => bloques.map(({ clase }) => clase);
const clases = (bloque: Diagnostico | undefined) => bloque?.lineas.map(({ clase }) => clase);

describe('los diagnósticos de GCC', () => {
  it('un aviso con su contexto, el trozo de código y la marca debajo', () => {
    const bloques = leer('aviso', 'compilar');
    expect(resumir(bloques)).toEqual([
      {
        gravedad: 'aviso',
        mensaje: '‘suma’ is used uninitialized [-Wuninitialized]',
        causa: 'promedio.c:5:9',
      },
    ]);
    expect(clases(bloques[0])).toEqual(['contexto', 'titular', 'extracto', 'marca']);
  });

  it('cada error con su función, aunque la sugerencia de arreglo ocupe varias líneas', () => {
    const bloques = leer('arreglo-clang', 'gcc');
    expect(resumir(bloques)).toEqual([
      { gravedad: 'error', mensaje: 'expected ‘;’ before ‘}’ token', causa: 'medidas.c:9:28' },
      {
        gravedad: 'error',
        mensaje: '‘struct rectangulo’ has no member named ‘altura’',
        causa: 'medidas.c:13:48',
      },
    ]);
    expect(clases(bloques[0])).toEqual([
      'contexto',
      'titular',
      'extracto',
      'marca',
      'marca',
      'extracto',
      'marca',
    ]);
  });

  it('en un error de plantilla, la causa es la línea propia de la que viene la instanciación', () => {
    const bloques = leer('plantillas', 'gcc');
    expect(bloques).toHaveLength(15);
    expect(bloques.every(({ gravedad }) => gravedad === 'error')).toBe(true);
    expect(resumir(bloques)[0]).toEqual({
      gravedad: 'error',
      mensaje: 'static assertion failed: hash function must be copy constructible',
      causa: 'puntos.cpp:17:31',
    });
    // Las tres primeras líneas dicen desde dónde se incluyó la biblioteca: contexto, no causa.
    expect(clases(bloques[0])?.slice(0, 5)).toEqual([
      'contexto',
      'contexto',
      'contexto',
      'contexto',
      'contexto',
    ]);
    expect(bloques[0]?.lineas[2]).toMatchObject({
      propia: true,
      ubicacion: { archivo: 'puntos.cpp', linea: 5 },
    });
    expect(bloques[0]?.lineas[0]).toMatchObject({ propia: false });
    expect(resumir(bloques)[1]?.causa).toBe('puntos.cpp:17:31');
  });

  it('las notas no abren bloques: van con el error al que acompañan', () => {
    const bloques = leer('plantillas', 'gcc-candidatos');
    expect(bloques).toHaveLength(15);
    const notas = bloques.flatMap(({ lineas }) => lineas).filter(({ texto }) => texto.includes(': note: '));
    expect(notas).toHaveLength(136);
    expect(notas.every(({ clase }) => clase === 'nota')).toBe(true);
  });
});

describe('los diagnósticos de Clang', () => {
  it('separa el resumen final y conserva la sugerencia de arreglo', () => {
    const bloques = leer('arreglo-clang', 'clang');
    expect(resumir(bloques)).toEqual([
      { gravedad: 'error', mensaje: "expected ';' after return statement", causa: 'medidas.c:9:28' },
      {
        gravedad: 'error',
        mensaje: "field designator 'altura' does not refer to any field in type 'struct rectangulo'",
        causa: 'medidas.c:13:48',
      },
      { gravedad: null, mensaje: null, causa: null },
    ]);
    expect(bloques[2]?.lineas).toEqual([
      { texto: '2 errors generated.', clase: 'resumen', ubicacion: null, propia: false },
    ]);
    expect(tipos(bloques)).toEqual(['diagnostico', 'diagnostico', 'resumen']);
  });

  it('cuando el error está en la biblioteca, la causa es la nota que señala nuestra línea', () => {
    const bloques = leer('plantillas', 'clang');
    expect(bloques).toHaveLength(17);
    expect(resumir(bloques)[0]?.causa).toBe('puntos.cpp:17:31');
    expect(bloques.at(-1)?.lineas.map(({ texto }) => texto)).toEqual(['16 errors generated.']);
  });

  it('un aviso sin archivo también es un bloque', () => {
    expect(resumir(leer('ir', 'compilar'))).toEqual([
      {
        gravedad: 'aviso',
        mensaje: 'overriding the module target triple with x86_64-pc-linux-gnu [-Woverride-module]',
        causa: null,
      },
      { gravedad: null, mensaje: null, causa: null },
    ]);
  });
});

describe('otros compiladores', () => {
  it('javac: línea sin columna, el código citado y la marca', () => {
    const bloques = leer('cuenta-java', 'compilar');
    expect(resumir(bloques)).toEqual([
      {
        gravedad: 'error',
        mensaje: 'incompatible types: possible lossy conversion from long to int',
        causa: 'Cuenta.java:17',
      },
      { gravedad: null, mensaje: null, causa: null },
    ]);
    expect(clases(bloques[0])).toEqual(['titular', 'extracto', 'marca']);
  });

  it('rustc: el lugar va en su propia línea y el final es un resumen', () => {
    const bloques = leer('prestamo', 'prestamo');
    expect(resumir(bloques)).toEqual([
      {
        gravedad: 'error',
        mensaje: 'cannot borrow `lecturas` as mutable because it is also borrowed as immutable',
        causa: 'prestamo.rs:5:5',
      },
      { gravedad: null, mensaje: null, causa: null },
    ]);
    expect(clases(bloques[0])).toEqual([
      'titular',
      'lugar',
      'marca',
      'extracto',
      'marca',
      'extracto',
      'marca',
      'extracto',
      'marca',
      'texto',
    ]);
    expect(clases(bloques[1])).toEqual(['resumen', 'texto', 'resumen']);
  });

  it('rustc: dos avisos con sus notas', () => {
    expect(resumir(leer('rust-aviso', 'compilar'))).toEqual([
      { gravedad: 'aviso', mensaje: 'unused variable: `cuenta`', causa: 'medias.rs:3:9' },
      { gravedad: 'aviso', mensaje: 'variable does not need to be mutable', causa: 'medias.rs:8:9' },
      { gravedad: null, mensaje: null, causa: null },
    ]);
  });

  it('nvcc: el número de línea va entre paréntesis', () => {
    expect(resumir(leer('cuda-error', 'compilar'))).toEqual([
      {
        gravedad: 'error',
        mensaje:
          'calling a __host__ function("factor()") from a __global__ function("escalar") is not allowed',
        causa: 'escala.cu:8',
      },
      { gravedad: 'error', mensaje: 'identifier "factor" is undefined in device code', causa: 'escala.cu:8' },
      { gravedad: null, mensaje: null, causa: null },
    ]);
  });

  it('el enlazador: un símbolo repetido y otro que falta, sin número de línea', () => {
    const bloques = leer('enlazar', 'enlazar');
    expect(resumir(bloques)).toEqual([
      {
        gravedad: 'error',
        mensaje:
          "cajero.o:(.data+0x0): multiple definition of `saldo'; banco.o:(.data+0x0): first defined here",
        causa: null,
      },
      { gravedad: 'error', mensaje: "undefined reference to `retirar'", causa: 'cajero.c' },
      { gravedad: null, mensaje: null, causa: null },
    ]);
    expect(clases(bloques[1])).toEqual(['contexto', 'titular']);
  });
});

describe('los fallos al ejecutar', () => {
  it('Python: la causa es la llamada más profunda en nuestro archivo', () => {
    const bloques = leer('traza', 'ejecutar');
    expect(resumir(bloques)).toEqual([
      { gravedad: 'error', mensaje: "KeyError: 'clavo'", causa: 'inventario.py:12' },
    ]);
    expect(clases(bloques[0])).toEqual([
      'contexto',
      'pila',
      'extracto',
      'marca',
      'pila',
      'extracto',
      'pila',
      'extracto',
      'marca',
      'pila',
      'extracto',
      'marca',
      'titular',
    ]);
  });

  it('Python: un error de sintaxis, sin traza', () => {
    const bloques = leer('sintaxis-python', 'ejecutar');
    expect(resumir(bloques)).toEqual([
      { gravedad: 'error', mensaje: "SyntaxError: expected ':'", causa: 'notas.py:3' },
    ]);
    expect(clases(bloques[0])).toEqual(['pila', 'extracto', 'marca', 'titular']);
  });

  it('Java: la excepción y la primera llamada nuestra de la pila', () => {
    expect(resumir(leer('excepcion-java', 'ejecutar'))).toEqual([
      { gravedad: 'error', mensaje: 'java.lang.ArithmeticException: / by zero', causa: 'Reparto.java:3' },
    ]);
  });

  it('C++: una excepción sin capturar no dice dónde', () => {
    const bloques = leer('excepcion-cpp', 'ejecutar');
    expect(resumir(bloques)).toEqual([
      {
        gravedad: 'error',
        mensaje: "terminate called after throwing an instance of 'std::out_of_range'",
        causa: null,
      },
    ]);
    expect(clases(bloques[0])).toEqual(['titular', 'nota']);
  });

  it('Rust: el pánico dice el lugar en una línea y el motivo en la siguiente', () => {
    const bloques = leer('panico', 'ejecutar');
    expect(resumir(bloques)).toEqual([
      {
        gravedad: 'error',
        mensaje: 'index out of bounds: the len is 3 but the index is 3',
        causa: 'turnos.rs:4:37',
      },
    ]);
    expect(clases(bloques[0])).toEqual(['texto', 'titular', 'titular', 'nota']);
  });

  it('el detector de comportamiento indefinido', () => {
    expect(resumir(leer('desbordamiento', 'ejecutar'))).toEqual([
      {
        gravedad: 'error',
        mensaje: "signed integer overflow: 2147483647 + 2147483645 cannot be represented in type 'int'",
        causa: 'media.c:6:15',
      },
    ]);
  });
});

describe('los detectores de memoria y de carreras', () => {
  it('AddressSanitizer: el informe, su resumen y el mapa de memoria sombra aparte', () => {
    const bloques = leer('uso-tras-liberar', 'asan');
    expect(bloques.map(({ gravedad }) => gravedad)).toEqual(['error', null, null, null]);
    expect(bloques[0]?.mensaje).toMatch(
      /^AddressSanitizer: heap-use-after-free on address 0x[0-9a-f]+ at pc/u,
    );
    expect(lugar(bloques[0]?.causa ?? null)).toBe('historial.c:12');
    expect(bloques[1]?.lineas.map(({ texto }) => texto)).toEqual([
      'SUMMARY: AddressSanitizer: heap-use-after-free historial.c:12 in main',
    ]);
    expect(bloques[2]?.lineas[0]?.texto).toBe('Shadow bytes around the buggy address:');
    expect(bloques[2]?.lineas).toHaveLength(31);
    expect(bloques[3]?.lineas.map(({ clase }) => clase)).toEqual(['resumen']);
    expect(tipos(bloques)).toEqual(['diagnostico', 'resumen', 'texto', 'resumen']);
    // Las tres pilas señalan nuestro archivo: dónde se lee, dónde se liberó y dónde se pidió.
    const propias = bloques[0]?.lineas
      .filter(({ propia }) => propia)
      .map(({ ubicacion }) => lugar(ubicacion));
    expect(propias).toEqual(['historial.c:12', 'historial.c:11', 'historial.c:6']);
  });

  it('LeakSanitizer: la causa es dónde se pidió la memoria', () => {
    expect(resumir(leer('fuga', 'asan'))).toEqual([
      { gravedad: 'error', mensaje: 'LeakSanitizer: detected memory leaks', causa: 'fuga.c:5' },
      { gravedad: null, mensaje: null, causa: null },
    ]);
  });

  it('ThreadSanitizer avisa de una carrera, y cierra con su resumen', () => {
    const bloques = leer('carrera', 'ejecutar');
    expect(bloques).toHaveLength(2);
    expect(bloques[0]).toMatchObject({
      gravedad: 'aviso',
      causa: { archivo: 'contador.c', linea: 8, columna: null },
    });
    expect(bloques[0]?.mensaje).toMatch(/^ThreadSanitizer: data race \(pid=\d+\)$/u);
    expect(clases(bloques[1])).toEqual(['resumen', 'contexto', 'resumen']);
  });

  it('Valgrind: presentación, resúmenes y la fuga con su pila', () => {
    const bloques = leer('fuga', 'valgrind');
    expect(resumir(bloques)).toEqual([
      { gravedad: null, mensaje: null, causa: null },
      { gravedad: null, mensaje: null, causa: null },
      {
        gravedad: 'error',
        mensaje: '4 bytes in 1 blocks are definitely lost in loss record 1 of 1',
        causa: 'fuga.c:5',
      },
      { gravedad: null, mensaje: null, causa: null },
    ]);
    expect(bloques.map(({ lineas }) => lineas.length)).toEqual([6, 4, 5, 9]);
    expect(tipos(bloques)).toEqual(['texto', 'resumen', 'diagnostico', 'resumen']);
  });
});

describe('lo que se guarda', () => {
  const casos = readdirSync(CARPETA).flatMap((ejemplo) => {
    const { pasos } = esquemaDeResultado.parse(
      JSON.parse(readFileSync(join(CARPETA, ejemplo, 'resultados.json'), 'utf8')),
    );
    return pasos.flatMap(({ id, salida, errores }) =>
      [salida, errores]
        .filter((texto) => texto !== comoSeGuarda(texto))
        .map((texto) => ({ ejemplo, id, texto })),
    );
  });

  it('hay salidas con procesos y direcciones con las que probarlo', () => {
    expect(casos.length).toBeGreaterThanOrEqual(5);
  });

  it.each(casos)('$ejemplo, $id: sin procesos ni direcciones se lee igual', ({ ejemplo, texto }) => {
    const { archivos } = esquemaDeManifiesto.parse(
      JSON.parse(readFileSync(join(CARPETA, ejemplo, 'manifiesto.json'), 'utf8')),
    );
    const esencia = (bloques: readonly Diagnostico[]) =>
      bloques.map(({ clase, gravedad, causa, lineas }) => ({
        clase,
        gravedad,
        causa: lugar(causa),
        lineas: lineas.map((linea) => [linea.clase, linea.propia, lugar(linea.ubicacion)]),
      }));
    expect(esencia(leerDiagnosticos(comoSeGuarda(texto), archivos))).toEqual(
      esencia(leerDiagnosticos(texto, archivos)),
    );
  });

  it('ThreadSanitizer, tal como lo guarda evidencia en uno de sus ejemplos modelo', () => {
    const guardado = [
      '==================',
      'WARNING: ThreadSanitizer: data race (pid=‹pid›)',
      '  Read of size 4 at ‹A› by thread T2:',
      '    #0 sumar() carrera.cpp:8 (carrera+0x13aa) (BuildId: 57b65ccb99fe0c6dccda6f19c86304ed80dc10f0)',
    ].join('\n');
    expect(resumir(leerDiagnosticos(guardado, ['carrera.cpp']))).toEqual([
      { gravedad: 'aviso', mensaje: 'ThreadSanitizer: data race (pid=‹pid›)', causa: 'carrera.cpp:8' },
    ]);
  });
});

describe('las ubicaciones', () => {
  it('dicen dónde está el lugar dentro de la línea, para poder enlazarlo', () => {
    const [bloque] = leer('aviso', 'compilar');
    const titular = bloque?.lineas[1];
    expect(titular?.ubicacion).toEqual({ archivo: 'promedio.c', linea: 5, columna: 9, desde: 0, hasta: 14 });
    expect(titular?.texto.slice(0, 14)).toBe('promedio.c:5:9');
  });

  it('una salida vacía no tiene bloques, y la de un programa corriente es un solo bloque de texto', () => {
    expect(leerDiagnosticos('', ['a.c'])).toEqual([]);
    const bloques = leer('lista', 'ejecutar', 'salida');
    expect(bloques).toEqual([
      {
        clase: 'texto',
        gravedad: null,
        mensaje: null,
        causa: null,
        lineas: [{ texto: '30 20 10 ', clase: 'texto', ubicacion: null, propia: false }],
      },
    ]);
  });
});
