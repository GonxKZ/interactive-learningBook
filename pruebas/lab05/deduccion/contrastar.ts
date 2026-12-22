/**
 * Contrasta con GCC y con Clang lo que deduce la mesa, sobre líneas al azar.
 *
 *   nice -n 10 node pruebas/lab05/deduccion/contrastar.ts [casos] [semilla]
 *
 * De cada línea que la mesa acepta se comprueba con `static_assert` el tipo que sale. Además se compila y se
 * ejecuta un programa que escribe el `__PRETTY_FUNCTION__` de cada una: ahí están los tipos deducidos, con las
 * palabras del propio compilador. Las que la mesa rechaza tienen que rechazarlas los dos. Las que no sabe se
 * cuentan aparte. El resumen y una muestra quedan en `contraste.json`.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { compilar, COMPILADORES, correr, version } from '../declaraciones/compiladores.ts';
import { COMUN, escribirCaso, escribirCasoRaro } from './generador.ts';
import type { Caso } from './generador.ts';
import { contestar } from './contestar.ts';
import type { Respuesta } from './contestar.ts';
import { LINEAS } from './lineas.ts';

/**
 * Si algo se estrecha entre llaves y no es una constante, GCC solo avisa, y la norma pide que no compile
 * ([dcl.init.list] ¶7).
 */
const DE_GCC = ['-Werror=narrowing'];
/** Con un `char *` que recibe `"hola"`, que es de `const char`, el que solo avisa es Clang. */
const DE_CLANG = ['-ferror-limit=0', '-Werror=writable-strings'];
const POR_ARCHIVO = 300;
const EN_LA_MUESTRA = 300;

interface Juzgado {
  readonly caso: Caso;
  readonly respuesta: Respuesta;
  readonly numero: number;
}

/** Los parámetros de cada plantilla que hay en la cabecera, y en qué sitio empieza su paquete. */
function hayPaqueteFrenteAUnoSuelto(cabecera: readonly string[]): boolean {
  const formas = cabecera
    .flatMap((una) => una.split(/;\s*/u))
    .filter((una) => una.startsWith('template'))
    .map((una) => {
      const parametros = (/\bf\d*\((.*)\)/u.exec(una)?.[1] ?? '').split(', ');
      return { cuantos: parametros.length, paquete: parametros.findIndex((uno) => uno.includes('...')) };
    });
  return formas.some(({ paquete }) =>
    formas.some((otra) => paquete >= 0 && otra.cuantos > paquete && otra.paquete !== paquete),
  );
}

/**
 * Donde un compilador no sigue la norma, y el otro y la mesa sí. Se cuentan aparte.
 *
 * GCC 15 no hace el temporal de `const int*&& r = std::move(p);` ([dcl.init.ref] ¶5.4.2), y deja que un array de
 * `int*` encaje en `const T* const (&)[3]` ([temp.deduct.call] ¶4.2). Clang 21, si hay una
 * función corriente que recibe el argumento sin cambiarle nada, deja de mirar las plantillas y también deja de
 * ver que otra función corriente empata con ella ([over.match.best.general] ¶2).
 *
 * GCC también desempata cuando enfrente del paquete de una plantilla hay un parámetro suelto de la otra. La norma
 * no: de un paquete no se deduce un parámetro suelto ([temp.deduct.type] ¶10), y el ¶11 de [temp.deduct.partial]
 * pide que enfrente del paquete no haya nada. Y en `auto x = a, &&y = b;` deja que `auto` sea `int` en una
 * variable e `int&` en la otra ([dcl.spec.auto.general] ¶7). Clang 21 deja llamar a una función que devuelve por
 * valor una clase abstracta ([basic.lval] ¶9).
 */
const RAREZAS: readonly {
  readonly juez: 'Clang' | 'GCC';
  readonly vale: (caso: Juzgado, error: string) => boolean;
}[] = [
  {
    juez: 'GCC',
    vale: ({ caso: { cabecera, linea }, respuesta }, error) =>
      respuesta.tipo !== null &&
      (/^binding reference of type .*\*.*&&' to .* discards qualifiers$/u.test(error) ||
        (error.startsWith('no matching function') &&
          linea.includes('std::move') &&
          cabecera.some((una) => /const \w+ \* ?&&/u.test(una)))),
  },
  {
    juez: 'GCC',
    vale: ({ respuesta }) => respuesta.mensaje.includes('los que hay dentro de un array no se convierten'),
  },
  {
    juez: 'GCC',
    vale: ({ caso: { cabecera }, respuesta }, error) =>
      respuesta.mensaje === 'Empatan.' && error === 'la acepta' && hayPaqueteFrenteAUnoSuelto(cabecera),
  },
  {
    juez: 'GCC',
    vale: ({ caso: { que, linea }, respuesta }, error) =>
      que === 'variable' &&
      error === 'la acepta' &&
      linea.includes('&&') &&
      respuesta.mensaje.startsWith('De `auto` se dicen dos cosas'),
  },
  {
    juez: 'Clang',
    vale: ({ respuesta }, error) =>
      error === 'la acepta' && /es abstracta.*la devuelve por valor/u.test(respuesta.mensaje),
  },
  {
    juez: 'Clang',
    vale: ({ caso: { cabecera }, respuesta }, error) => {
      const corrientes = cabecera.filter((una) => una.startsWith('Dice<')).length;
      if (corrientes === 0 || !cabecera.some((una) => una.startsWith('template'))) return false;
      return respuesta.mensaje === 'Empatan.' ? corrientes > 1 : error.startsWith('static assertion');
    },
  },
];

const esRareza = (uno: Juzgado, juez: string, error: string): boolean =>
  RAREZAS.some((una) => una.juez === juez && una.vale(uno, error));

const llamada = ({ linea }: Caso): string => linea.replace(/;$/u, '');

/** El nombre de lo que se declara en la línea: lo primero que hay detrás de `auto` o de la clase. */
const loDeclarado = (linea: string): string =>
  /(?:\bauto\b|^(?:const )?[A-Z]\w*)(?:\W|\bconst\b|\bS::)*(\w+)/u.exec(linea)?.[1] ?? '';

function comprobar({ caso, respuesta: { tipo } }: Pick<Juzgado, 'caso' | 'respuesta'>): string {
  if (tipo === null) return caso.que === 'llamada' ? `(void)${caso.linea}` : caso.linea;
  if (caso.que === 'llamada')
    return `static_assert(__is_same(decltype(${llamada(caso)}), ${tipo})); (void)${caso.linea}`;
  // De una clase se dice cuál sale. El `const` de `const Caja c(3);` ya está a la vista.
  const suyo = `decltype(${loDeclarado(caso.linea)})`;
  return `${caso.linea} static_assert(__is_same(${caso.que === 'clase' ? `std::remove_cv_t<${suyo}>` : suyo}, ${tipo}));`;
}

/** Una línea con lo que hay declarado antes. */
interface Suelta {
  readonly cabecera: string;
  readonly linea: string;
}

/** Las líneas escogidas, cada una en su espacio de nombres para que no choquen. */
async function lasEscogidas(
  archivo: string,
): Promise<{ readonly dudas: readonly Suelta[]; readonly distintas: readonly string[] }> {
  const { clang, gcc } = COMPILADORES.cpp;
  const inicio = [
    '#include <array>',
    '#include <concepts>',
    '#include <initializer_list>',
    '#include <memory>',
    '#include <string>',
    '#include <type_traits>',
    '#include <utility>',
    '#include <vector>',
  ];
  const juzgadas = LINEAS.map((caso) => ({ caso, respuesta: contestar(caso, false) }));
  const lineas = juzgadas.map(
    (una, numero) =>
      `namespace n${numero} { ${una.caso.cabecera.join(' ').replaceAll('\n', ' ')} void prueba() { ${comprobar(una)} } }`,
  );
  await writeFile(archivo, `${[...inicio, ...lineas].join('\n')}\n`);
  const jueces = await Promise.all([compilar(clang, DE_CLANG, archivo), compilar(gcc, DE_GCC, archivo)]);
  const distintas = juzgadas.flatMap(({ caso, respuesta }, numero) => {
    if (respuesta.clase === 'limite') return [];
    return jueces.flatMap(({ errores }, cual) => {
      const error = errores.get(inicio.length + 1 + numero);
      return (error === undefined) === (respuesta.tipo !== null) ||
        esRareza({ caso, respuesta, numero }, cual === 0 ? 'Clang' : 'GCC', error ?? 'la acepta')
        ? []
        : [
            `${caso.cabecera.join('\n')}\n${caso.linea}\n  mesa: ${respuesta.tipo ?? respuesta.mensaje}\n  ${cual === 0 ? 'Clang' : 'GCC'}: ${error ?? 'la acepta'}`,
          ];
    });
  });
  const dudas = juzgadas.flatMap(({ caso: { cabecera, linea }, respuesta }) =>
    respuesta.clase === 'limite' ? [{ cabecera: cabecera.join('\n'), linea }] : [],
  );
  return { dudas, distintas };
}

/** Los tipos que escribe el compilador en `__PRETTY_FUNCTION__`: «[Ts = <int, char>]» o «[with Ts = {int, char}]». GCC escribe «long int» donde Clang pone «long». */
const loQueDice = (texto: string): string =>
  (/\[(?:with )?Ts = [{<](.*)[}>]\]$/u.exec(texto)?.[1] ?? texto)
    .replaceAll(' ', '')
    .replaceAll('longint', 'long');

const [, , pedidos = '2400', escrita = '20261222'] = process.argv;
const carpeta = await mkdtemp(join(tmpdir(), 'lab05-deduccion-'));
try {
  const cifras = {
    casos: 0,
    aceptados: 0,
    rechazados: 0,
    leidos: 0,
    fueraDeLaMesa: 0,
    malEscritos: 0,
    rarezas: 0,
  };
  const limites = new Map<string, number>();
  const diferencias: { readonly caso: Caso; readonly mesa: string; readonly juez: string }[] = [];
  const muestra: { cabecera: string; linea: string; tipo: string | null }[] = [];
  const escogidas = await lasEscogidas(join(carpeta, 'escogidas.cpp'));
  process.stdout.write(
    `${LINEAS.length} escogidas, ${escogidas.dudas.length} fuera de la mesa, ${escogidas.distintas.length} distintas\n${escogidas.distintas.map((una) => `\n${una}\n`).join('')}`,
  );
  const { clang, gcc } = COMPILADORES.cpp;
  for (let desde = 0; desde < Number(pedidos); desde += POR_ARCHIVO) {
    const cuantos = Math.min(POR_ARCHIVO, Number(pedidos) - desde);
    const juzgados = Array.from({ length: cuantos }, (_, i): Juzgado => {
      const semilla = Number(escrita) + desde + i;
      const caso = i % 3 === 2 ? escribirCasoRaro(semilla) : escribirCaso(semilla);
      return { caso, respuesta: contestar(caso), numero: desde + i };
    });
    const lineas = COMUN.split('\n');
    const deCabecera = new Map<number, Juzgado>();
    const deLinea = new Map<number, Juzgado>();
    for (const uno of juzgados)
      for (const declara of uno.caso.cabecera) deCabecera.set(lineas.push(declara), uno);
    for (const uno of juzgados) deLinea.set(lineas.push(`void t${uno.numero}() { ${comprobar(uno)} }`), uno);
    const archivo = join(carpeta, 'casos.cpp');
    await writeFile(archivo, `${lineas.join('\n')}\n`);
    const jueces = await Promise.all([compilar(clang, DE_CLANG, archivo), compilar(gcc, DE_GCC, archivo)]);
    // Si lo que se declara antes no compila, el caso no enseña nada.
    const malos = new Set(
      jueces.flatMap(({ errores }) =>
        [...deCabecera].flatMap(([linea, uno]) => (errores.has(linea) ? [uno] : [])),
      ),
    );
    const buenos: Juzgado[] = [];
    for (const [linea, uno] of deLinea) {
      const { caso, respuesta } = uno;
      if (malos.has(uno)) {
        cifras.malEscritos += 1;
        continue;
      }
      if (respuesta.clase === 'limite') {
        cifras.fueraDeLaMesa += 1;
        const porque = respuesta.mensaje.replace(/`[^`]*`/gu, '`…`');
        limites.set(porque, (limites.get(porque) ?? 0) + 1);
        continue;
      }
      cifras.casos += 1;
      cifras[respuesta.tipo === null ? 'rechazados' : 'aceptados'] += 1;
      const distintos = jueces.flatMap(({ errores }, cual) => {
        const error = errores.get(linea);
        return (error === undefined) === (respuesta.tipo !== null)
          ? []
          : [{ juez: cual === 0 ? 'Clang' : 'GCC', error: error ?? 'la acepta' }];
      });
      const [unico] = distintos;
      if (distintos.length === 1 && unico !== undefined && esRareza(uno, unico.juez, unico.error))
        cifras.rarezas += 1;
      else
        for (const { juez, error } of distintos)
          diferencias.push({
            caso,
            mesa: respuesta.tipo ?? respuesta.mensaje,
            juez: `${juez}: ${error}`,
          });
      if (distintos.length === 0 && respuesta.tipo !== null && caso.que === 'llamada') buenos.push(uno);
      if (muestra.length < EN_LA_MUESTRA && uno.numero % Math.ceil(Number(pedidos) / EN_LA_MUESTRA) === 0)
        muestra.push({ cabecera: caso.cabecera.join('\n'), linea: caso.linea, tipo: respuesta.tipo });
    }
    // Lo mismo, leído del nombre que le pone el compilador a la función.
    const programa = [
      '#include <cstdio>',
      COMUN,
      ...juzgados.filter((uno) => !malos.has(uno)).flatMap(({ caso }) => caso.cabecera),
      'int main() {',
      ...buenos.map(({ caso }) => `std::puts(decltype(${llamada(caso)})::nombre());`),
      '}',
    ].join('\n');
    for (const [quien, orden] of [
      ['Clang', clang],
      ['GCC', gcc],
    ] as const) {
      const fuente = join(carpeta, `${quien}.cpp`);
      await writeFile(fuente, `${programa}\n`);
      const [compilador = '', ...opciones] = orden;
      await correr(compilador, [...opciones, '-w', fuente, '-o', join(carpeta, quien)]);
      const { stdout } = await correr(join(carpeta, quien), []);
      for (const [i, texto] of stdout.trimEnd().split('\n').entries()) {
        const uno = buenos[i];
        if (uno === undefined) continue;
        cifras.leidos += 1;
        const mio = (/^Dice<(.*)>$/u.exec(uno.respuesta.tipo ?? '')?.[1] ?? '').replaceAll(' ', '');
        if (loQueDice(texto) !== mio)
          diferencias.push({ caso: uno.caso, mesa: mio, juez: `${quien} escribe ${loQueDice(texto)}` });
      }
    }
  }
  process.stdout.write(`${JSON.stringify({ ...cifras, diferencias: diferencias.length })}\n`);
  for (const [porque, veces] of [...limites].sort((uno, otro) => otro[1] - uno[1]).slice(0, 12))
    process.stderr.write(`${veces}: ${porque}\n`);
  for (const { caso, mesa, juez } of diferencias.slice(0, 40))
    process.stdout.write(`\n${caso.cabecera.join('\n')}\n${caso.linea}\n  mesa: ${mesa}\n  ${juez}\n`);
  if (diferencias.length + escogidas.distintas.length > 0) process.exitCode = 1;
  else {
    const salida = {
      orden: `node pruebas/lab05/deduccion/contrastar.ts ${pedidos} ${escrita}`,
      versiones: { clang: await version('clang++'), gcc: await version('g++') },
      ...cifras,
      escogidas: LINEAS.length,
      diferencias: 0,
      sinSaber: escogidas.dudas,
      muestra,
    };
    await writeFile(new URL('./contraste.json', import.meta.url), `${JSON.stringify(salida, null, 1)}\n`);
  }
} finally {
  await rm(carpeta, { recursive: true });
}
