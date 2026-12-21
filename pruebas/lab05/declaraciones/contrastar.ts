/**
 * Contrasta el analizador del laboratorio 5 con Clang y con GCC, sobre declaraciones al azar.
 *
 *   nice -n 10 node pruebas/lab05/declaraciones/contrastar.ts [casos] [semilla]
 *
 * De cada declaración se comprueba:
 * 1. Que el motor y los compiladores aceptan o rechazan lo mismo.
 * 2. Que el tipo que entiende el motor, escrito como lo escribe Clang, es el de su AST en JSON.
 * 3. Que la declaración vuelta a escribir a partir de ese tipo da el mismo tipo que la original, según
 *    `std::is_same_v` en C++ y `_Generic` en C, con los dos compiladores.
 * 4. Que `sizeof` da los bytes que dice el motor.
 *
 * El resumen y una muestra de los casos quedan en `contraste.json`, para que la CI compruebe el motor
 * sin tener los compiladores.
 */
import { execFile } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { entender } from '#dominio/laboratorios/lab05/comun/significado.ts';
import type { Declarado } from '#dominio/laboratorios/lab05/comun/significado.ts';
import { bytesDe, esDeMiembro, escribirTipo, esVoid } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import type { Tipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import type { Lenguaje } from '#dominio/laboratorios/lab05/comun/lexico.ts';
import { CABECERA, generar } from './generador.ts';
import type { Caso } from './generador.ts';

const correr = promisify(execFile);
const POR_ARCHIVO = 500;
const HILOS = 4;

const COMPILADORES = {
  cpp: { clang: ['clang++', '-std=c++23'], gcc: ['g++', '-std=c++23', '-fmax-errors=0'] },
  c: { clang: ['clang', '-x', 'c', '-std=c23'], gcc: ['gcc', '-x', 'c', '-std=c23', '-fmax-errors=0'] },
} as const;
const AVISOS = ['-pedantic-errors', '-fsyntax-only'];

interface Leido {
  readonly caso: Caso;
  readonly declarado: Declarado | null;
  readonly errores: readonly string[];
}

interface Diferencia {
  readonly texto: string;
  readonly que: string;
  readonly motor: string;
  readonly juez: string;
}

function leer(caso: Caso, lenguaje: Lenguaje): Leido {
  const cabecera = CABECERA[lenguaje];
  const { declarados, errores } = entender(analizar(`${cabecera}\n${caso.texto}`, lenguaje));
  const declarado = declarados.find(({ nombre }) => nombre === caso.nombre) ?? null;
  return {
    caso,
    declarado,
    errores: errores.map(({ mensaje, regla }) => `${regla ?? 'sintaxis'}: ${mensaje}`),
  };
}

/**
 * Compila y devuelve los errores por línea. No le importa que falle: es lo que se mide. Cuando construye
 * algunos tipos imposibles, GCC se queda sin saber la línea y solo dice el nombre: se busca por él.
 */
async function compilar(
  orden: readonly string[],
  extra: readonly string[],
  archivo: string,
): Promise<{ salida: string; errores: Map<number | string, string> }> {
  const [programa = '', ...opciones] = orden;
  const argumentos = [...opciones, ...AVISOS, ...extra, archivo];
  const { stdout, stderr } = await correr(programa, argumentos, {
    maxBuffer: 2 ** 30,
    env: { ...process.env, LC_ALL: 'C' },
  }).catch((error: unknown) => {
    if (error instanceof Error && 'stdout' in error && 'stderr' in error) {
      return { stdout: String(error.stdout), stderr: String(error.stderr) };
    }
    throw error;
  });
  const errores = new Map<number | string, string>();
  for (const [, mensaje = ''] of stderr.matchAll(/^cc1(?:plus)?: error: (.*)$/gmu)) {
    const nombre = /'(d\d+)'/u.exec(mensaje)?.[1];
    if (nombre !== undefined) errores.set(nombre, mensaje);
  }
  for (const [, linea = '0', mensaje = ''] of stderr.matchAll(
    /^[^\n:]+:(\d+):\d+: (?:fatal )?error: (.*)$/gmu,
  )) {
    if (!errores.has(Number(linea))) errores.set(Number(linea), mensaje);
  }
  return { salida: stdout, errores };
}

const esObjeto = (dato: unknown): dato is Record<string, unknown> =>
  typeof dato === 'object' && dato !== null;

/** El `qualType` que Clang da a cada nombre declarado en el archivo. */
function tiposDeClang(json: string): Map<string, string> {
  const tipos = new Map<string, string>();
  const recorrer = (nodo: unknown, profundidad: number): void => {
    if (!esObjeto(nodo)) return;
    const { name: nombre, type: tipo, inner: dentro } = nodo;
    if (typeof nombre === 'string' && esObjeto(tipo) && typeof tipo['qualType'] === 'string') {
      if (!tipos.has(nombre)) tipos.set(nombre, tipo['qualType']);
    }
    if (Array.isArray(dentro) && profundidad < 2) for (const hijo of dentro) recorrer(hijo, profundidad + 1);
  };
  recorrer(JSON.parse(json), 0);
  return tipos;
}

const lineasDe = (texto: string): number => texto.split('\n').length;

interface Resultado {
  readonly aceptadas: number;
  readonly rechazadas: number;
  /** De las rechazadas, las que Clang también rechaza y GCC no: ver `esElFalloDeGcc` y `esVoidProvisional`. */
  readonly soloGcc: number;
  readonly textoComparado: number;
  readonly reescritas: number;
  readonly tamanos: number;
  readonly diferencias: readonly Diferencia[];
  readonly muestra: readonly Muestra[];
}

/** Un caso guardado: el tipo que dan Clang y el motor, o `null` si los compiladores lo rechazan. */
export interface Muestra {
  readonly texto: string;
  readonly nombre: string;
  readonly tipo: string | null;
}

function reescribir({ caso, declarado }: Leido, tipo: Tipo, lenguaje: Lenguaje): string {
  const { nombre } = caso;
  const estilo = { lenguaje };
  const enClase = caso.forma === 'miembro' && declarado !== null;
  const original = enClase
    ? `decltype(M${nombre.slice(1)}::${nombre})`
    : caso.forma === 'variable'
      ? `decltype(${nombre})`
      : nombre;
  const lineas = [caso.texto];
  if (lenguaje === 'c') {
    const suyo = caso.forma === 'typedef' ? nombre : `typeof(${nombre})`;
    lineas.push(`typedef ${escribirTipo(tipo, `T_${nombre}`, estilo)};`);
    lineas.push(`static_assert(_Generic((${suyo} *)0, T_${nombre} *: 1, default: 0));`);
  } else {
    // Un puntero a una función miembro no estática: `decltype(M::f)` no existe, así que se compara `&M::f`.
    const metodo = enClase && tipo.clase === 'funcion';
    const comparado = metodo ? `decltype(&M${nombre.slice(1)}::${nombre})` : original;
    const destino: Tipo = metodo ? { clase: 'miembro', de: `M${nombre.slice(1)}`, a: tipo, cv: [] } : tipo;
    lineas.push(`using T_${nombre} = ${escribirTipo(destino, '', estilo)};`);
    lineas.push(`static_assert(__is_same(${comparado}, T_${nombre}));`);
    if (!esDeMiembro(destino) && !esVoid(destino)) {
      lineas.push(
        `extern ${escribirTipo(destino, `r_${nombre}`, estilo)}; static_assert(__is_same(decltype(r_${nombre}), T_${nombre}));`,
      );
    }
  }
  const bytes = bytesDe(tipo);
  if (bytes !== null) lineas.push(`static_assert(sizeof(T_${nombre}) == ${bytes});`);
  return lineas.join(' ');
}

/**
 * En C, `void d;` fuera de una función: Clang lo rechaza, y GCC 15 no dice nada ni al generar código.
 * La norma pide que el tipo esté completo al acabar el archivo (§6.9.3 ¶2), así que el motor lo rechaza.
 */
const esVoidProvisional = (texto: string, deClang: string | undefined, deGcc: string | undefined): boolean =>
  deGcc === undefined &&
  deClang !== undefined &&
  /^(?:(?:const|volatile) )*void(?: const| volatile)* d\d+;$/u.test(texto);

/**
 * GCC 15 acepta un puntero a una función con `const`, `&` o `&&` detrás (`int (*p)(int) &;`), que
 * [dcl.fct] ¶10 prohíbe y Clang rechaza. El motor sigue a la norma; estos casos se cuentan aparte.
 */
const esElFalloDeGcc = (
  errores: readonly string[],
  deClang: string | undefined,
  deGcc: string | undefined,
): boolean =>
  deGcc === undefined &&
  deClang !== undefined &&
  /cannot have '(?:const|volatile|const volatile|&&?)(?: &&?)?' qualifier/u.test(deClang) &&
  (errores[0] ?? '').startsWith('[dcl.fct] ¶10');

async function lote(
  casos: readonly Caso[],
  lenguaje: Lenguaje,
  carpeta: string,
  numero: number,
): Promise<Resultado> {
  const cabecera = CABECERA[lenguaje];
  const primera = lineasDe(cabecera) + 1;
  const extension = lenguaje === 'cpp' ? 'cpp' : 'c';
  const { clang, gcc } = COMPILADORES[lenguaje];
  const leidos = casos.map((caso) => leer(caso, lenguaje));
  const original = join(carpeta, `${lenguaje}-${numero}.${extension}`);
  await writeFile(original, `${cabecera}\n${casos.map(({ texto }) => texto).join('\n')}\n`);
  const [enClang, enGcc] = await Promise.all([
    compilar(clang, ['-Xclang', '-ast-dump=json', '-ferror-limit=0'], original),
    compilar(gcc, [], original),
  ]);
  const tipos = tiposDeClang(enClang.salida);
  const diferencias: Diferencia[] = [];
  const buenas: { leido: Leido; tipo: Tipo }[] = [];
  const muestra: Muestra[] = [];
  let rechazadas = 0;
  let textoComparado = 0;
  let soloGcc = 0;
  leidos.forEach((leido, posicion) => {
    const { caso, declarado, errores } = leido;
    const linea = primera + posicion;
    const deClang = enClang.errores.get(linea);
    const { texto, nombre } = caso;
    const deGcc = enGcc.errores.get(linea) ?? enGcc.errores.get(nombre);
    const tipo = declarado?.lectura.tipo ?? null;
    const acepta = errores.length === 0 && tipo !== null;
    const motor = acepta ? 'acepta' : (errores[0] ?? 'sin tipo');
    if (esElFalloDeGcc(errores, deClang, deGcc) || (!acepta && esVoidProvisional(texto, deClang, deGcc))) {
      soloGcc += 1;
      rechazadas += 1;
      muestra.push({ texto, nombre, tipo: null });
      return;
    }
    for (const [juez, error] of [
      ['Clang', deClang],
      ['GCC', deGcc],
    ] as const) {
      if (acepta !== (error === undefined)) {
        diferencias.push({ texto, que: `aceptación en ${juez}`, motor, juez: error ?? 'acepta' });
      }
    }
    muestra.push({
      texto,
      nombre,
      tipo: deClang === undefined && tipo !== null ? escribirTipo(tipo, '', { lenguaje }) : null,
    });
    if (!acepta) {
      rechazadas += 1;
      return;
    }
    if (deClang !== undefined || deGcc !== undefined) return;
    buenas.push({ leido, tipo });
    // En C, un array sin tamaño fuera de una función acaba teniendo un elemento (§6.9.3): lo cierra Clang.
    const provisional = lenguaje === 'c' && tipo.clase === 'array' && tipo.limite === null;
    if (caso.conAzucar || provisional) return;
    textoComparado += 1;
    const escrito = escribirTipo(tipo, '', { lenguaje, comoSeEscribio: true });
    const suyo = (tipos.get(nombre) ?? 'no aparece').replace(
      /\bstruct S\b/gu,
      lenguaje === 'cpp' ? 'S' : 'struct S',
    );
    if (caso.forma !== 'using' && escrito !== suyo)
      diferencias.push({ texto, que: 'tipo en el AST de Clang', motor: escrito, juez: suyo });
  });
  const reescrito = join(carpeta, `${lenguaje}-${numero}-reescrito.${extension}`);
  await writeFile(
    reescrito,
    `${cabecera}\n${buenas.map(({ leido, tipo }) => reescribir(leido, tipo, lenguaje)).join('\n')}\n`,
  );
  const jueces = await Promise.all([
    compilar(clang, ['-ferror-limit=0'], reescrito),
    compilar(gcc, [], reescrito),
  ]);
  jueces.forEach(({ errores }, cual) => {
    buenas.forEach(({ leido, tipo }, posicion) => {
      const error = errores.get(primera + posicion);
      if (error !== undefined) {
        diferencias.push({
          texto: leido.caso.texto,
          que: `reescritura en ${cual === 0 ? 'Clang' : 'GCC'}`,
          motor: escribirTipo(tipo, '', { lenguaje }),
          juez: error,
        });
      }
    });
  });
  return {
    aceptadas: buenas.length,
    rechazadas,
    soloGcc,
    textoComparado,
    reescritas: buenas.length,
    tamanos: buenas.filter(({ tipo }) => bytesDe(tipo) !== null).length,
    diferencias,
    muestra,
  };
}

async function version(programa: string): Promise<string> {
  const { stdout } = await correr(programa, ['--version']);
  return stdout.split('\n')[0] ?? '';
}

async function contrastar(
  lenguaje: Lenguaje,
  cuantos: number,
  semilla: number,
  carpeta: string,
): Promise<Resultado> {
  const casos = generar(semilla, cuantos, lenguaje);
  const lotes = Array.from({ length: Math.ceil(cuantos / POR_ARCHIVO) }, (_, i) =>
    casos.slice(i * POR_ARCHIVO, (i + 1) * POR_ARCHIVO),
  );
  const resultados: Resultado[] = [];
  let siguiente = 0;
  await Promise.all(
    Array.from({ length: HILOS / 2 }, async () => {
      for (;;) {
        const numero = siguiente;
        siguiente += 1;
        const suyo = lotes[numero];
        if (suyo === undefined) return;
        resultados[numero] = await lote(suyo, lenguaje, carpeta, numero);
      }
    }),
  );
  const sumar = (de: (uno: Resultado) => number) => resultados.reduce((suma, uno) => suma + de(uno), 0);
  return {
    aceptadas: sumar((uno) => uno.aceptadas),
    rechazadas: sumar((uno) => uno.rechazadas),
    soloGcc: sumar((uno) => uno.soloGcc),
    textoComparado: sumar((uno) => uno.textoComparado),
    reescritas: sumar((uno) => uno.reescritas),
    tamanos: sumar((uno) => uno.tamanos),
    diferencias: resultados.flatMap((uno) => uno.diferencias),
    muestra: resultados.flatMap((uno) => uno.muestra),
  };
}

const [, , pedidos = '1000', escrita = '20261221'] = process.argv;
const cuantos = Number(pedidos);
const semilla = Number(escrita);
const carpeta = await mkdtemp(join(tmpdir(), 'lab05-'));
try {
  const resumen: Record<string, unknown> = {};
  let todas: Diferencia[] = [];
  for (const lenguaje of ['cpp', 'c'] as const) {
    const { muestra, diferencias, ...cifras } = await contrastar(lenguaje, cuantos, semilla, carpeta);
    todas = [...todas, ...diferencias];
    resumen[lenguaje] = {
      casos: cuantos,
      ...cifras,
      diferencias: diferencias.length,
      muestra: muestra.slice(0, 700),
    };
    process.stdout.write(
      `${lenguaje}: ${JSON.stringify({ casos: cuantos, ...cifras, diferencias: diferencias.length })}\n`,
    );
  }
  for (const { texto, que, motor, juez } of todas.slice(0, 40)) {
    process.stdout.write(`\n${texto}\n  ${que}\n  motor: ${motor}\n  juez:  ${juez}\n`);
  }
  if (todas.length > 0) process.exitCode = 1;
  else {
    const versiones = { clang: await version('clang++'), gcc: await version('g++') };
    const salida = {
      orden: `node pruebas/lab05/declaraciones/contrastar.ts ${cuantos} ${semilla}`,
      semilla,
      versiones,
      ...resumen,
    };
    await writeFile(new URL('./contraste.json', import.meta.url), `${JSON.stringify(salida, null, 1)}\n`);
  }
} finally {
  await rm(carpeta, { recursive: true });
}
