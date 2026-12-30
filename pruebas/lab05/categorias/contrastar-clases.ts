/**
 * Contrasta con GCC y con Clang lo que se puede hacer con cada clase, sobre clases al azar.
 *
 *   nice -n 10 node pruebas/lab05/categorias/contrastar-clases.ts [familias] [semilla]
 *
 * De cada expresión que el juez acepta se comprueba el tipo que da `decltype((e))`. Las que rechaza tienen
 * que rechazarlas los dos. Las que no sabe juzgar se cuentan aparte, con su porqué. El resumen y una
 * muestra quedan en `contraste-clases.json`.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { decltypeDe } from '#dominio/laboratorios/lab05/comun/categorias.ts';
import { escribirTipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import { compilar, compilarEntero, COMPILADORES, version } from '../declaraciones/compiladores.ts';
import { COMUN, escribirFamilia, tasarFamilia } from './clases-al-azar.ts';
import type { Familia } from './clases-al-azar.ts';
import { CATALOGO } from './catalogo-de-clases.ts';
import type { Tasada } from './generador.ts';

const POR_ARCHIVO = 60;
const EN_LA_MUESTRA = 40;

const enLotes = (familias: readonly Familia[]): readonly (readonly Familia[])[] =>
  Array.from({ length: Math.ceil(familias.length / POR_ARCHIVO) }, (_, cual) =>
    familias.slice(cual * POR_ARCHIVO, (cual + 1) * POR_ARCHIVO),
  );

/**
 * Donde GCC no sigue la norma, y Clang y la mesa sí. Se cuentan aparte. Cada una mira también qué dice la mesa
 * o qué se queja GCC, para no tapar otra diferencia que caiga en la misma expresión.
 */
const RAREZAS_DE_GCC: readonly ((caso: Tasada, error: string) => boolean)[] = [
  // Un campo de bits `unsigned` y un `1`: los valores de los dos caben en un `int` ([conv.prom] ¶5).
  ({ texto, juicio }, error) =>
    /\? \w+\.\w+ : 1$/u.test(texto) && juicio !== null && error.includes('static assertion'),
  // Con más índices de los que admite ningún `operator[]`, GCC vuelve a leer la coma de antes de C++23.
  ({ texto, fallo }) => /\[\d(?:, \d)+\]$/u.test(texto) && fallo !== null,
  // Un método unido a su objeto solo se puede llamar ([expr.mptr.oper] ¶6), y `S()` es aquí un tipo función.
  ({ texto, fallo }) => /^sizeof\((?:\w+\.\*pmf|S\(\))\)$/u.test(texto) && fallo !== null,
  // Copiar una rama de `?:` es una inicialización con `=`, y ahí no vale un constructor `explicit`.
  ({ texto, fallo }) =>
    /^c \? .+ : (?:f\w+\(\)|1)$/u.test(texto) && (fallo?.mensaje ?? '').includes('`explicit`'),
  // En `B(1)`, los datos que faltan se construyen como `A()` ([dcl.init.general] ¶16). GCC lo hace como `A{}`.
  ({ texto, fallo }) =>
    /^(?:(?:static_cast<\w+>|\w+)\(\d.*\)|\w+\(\w+\(\d.*\)\))$/u.test(texto) &&
    (fallo?.regla ?? '').startsWith('[class.default.ctor]'),
  // Al mirar si un número cabe, GCC cuenta los bits del campo, y [dcl.init.list] ¶7 solo habla de su tipo.
  ({ juicio }, error) => juicio !== null && /^narrowing conversion .* to '[^']*:\d+'/u.test(error),
  // Quien usa un constructor ya declarado no destruye los datos de dentro: eso le toca a quien lo escriba.
  ({ texto, juicio }, error) => {
    const deQuien = /'(\w+)::~\1\(\)' is (?:private|protected)/u.exec(error)?.[1];
    return juicio !== null && deQuien !== undefined && !texto.toLowerCase().includes(deQuien.toLowerCase());
  },
];

/** Escribe un archivo, lo pasa por los dos y dice de qué línea es cada error. */
async function preguntar(carpeta: string, lineas: readonly string[]) {
  const archivo = join(carpeta, 'clases.cpp');
  await writeFile(archivo, `${lineas.join('\n')}\n`);
  const { clang, gcc } = COMPILADORES.cpp;
  return Promise.all([
    compilar(clang, ['-ferror-limit=0', '-w'], archivo),
    compilarEntero(gcc, ['-fmax-errors=0', '-w'], archivo),
  ]);
}

interface Caso {
  readonly familia: Familia;
  readonly tasada: Tasada;
}

function comprobar({ texto, juicio }: Tasada): string {
  const usa = `(void)(${texto});`;
  if (juicio === null) return usa;
  const tipo = escribirTipo(decltypeDe(juicio).conParentesis);
  // El tipo de una clase sin nombre no se puede escribir. De esas se comprueba solo la categoría.
  if (!tipo.includes('(sin nombre)'))
    return `static_assert(__is_same(decltype((${texto})), ${tipo})); ${usa}`;
  const { categoria } = juicio;
  return `static_assert(std::is_lvalue_reference_v<decltype((${texto}))> == ${String(categoria === 'lvalue')} && std::is_rvalue_reference_v<decltype((${texto}))> == ${String(categoria === 'xvalue')}); ${usa}`;
}

const decir = ({ juicio, fallo }: Tasada): string =>
  juicio === null
    ? `${fallo?.regla ?? ''} ${fallo?.mensaje ?? ''}`
    : `${juicio.categoria} de tipo ${escribirTipo(juicio.tipo)}`;

const [, , pedidas = '450', escrita = '20261222'] = process.argv;
const carpeta = await mkdtemp(join(tmpdir(), 'lab05-clases-'));
try {
  const cifras = {
    familias: 0,
    expresiones: 0,
    aceptadas: 0,
    rechazadas: 0,
    fueraDeLaMesa: 0,
    rarezasDeGcc: 0,
  };
  const limites = new Map<string, number>();
  const diferencias: (Caso & { readonly juez: string; readonly error: string })[] = [];
  const muestra: { clases: readonly string[]; expresiones: Record<string, string | null> }[] = [];
  const familias = Array.from({ length: Number(pedidas) }, (_, cual) =>
    escribirFamilia(Number(escrita) + cual),
  );
  // Las del catálogo repiten nombres, así que va cada una en su archivo.
  const lotes = [...CATALOGO.map((una) => [una]), ...enLotes(familias)];
  for (const lote of lotes) {
    const lineas = ['#include <utility>', ...COMUN.split('\n')];
    const casos = new Map<number, Caso>();
    const deClases = new Map<number, Familia>();
    for (const familia of lote) for (const clase of familia.clases) deClases.set(lineas.push(clase), familia);
    // Si la propia clase no compila, de lo que se haga con ella no se puede sacar nada.
    const malas = new Set(
      (await preguntar(carpeta, lineas)).flatMap(({ errores }) =>
        [...errores.keys()].flatMap((linea) => deClases.get(Number(linea)) ?? []),
      ),
    );
    for (const familia of lote) {
      if (malas.has(familia)) continue;
      for (const tasada of tasarFamilia(familia)) {
        if (tasada.fallo?.clase === 'limite') {
          cifras.fueraDeLaMesa += 1;
          const porque = tasada.fallo.mensaje.replace(/`[^`]*`/gu, '`…`');
          limites.set(porque, (limites.get(porque) ?? 0) + 1);
          continue;
        }
        const numero = lineas.length + 1;
        casos.set(numero, { familia, tasada });
        lineas.push(`void t${numero}() { ${comprobar(tasada)} }`);
      }
    }
    const jueces = await preguntar(carpeta, lineas);
    cifras.familias += lote.length - malas.size;
    for (const [linea, caso] of casos) {
      const acepta = caso.tasada.juicio !== null;
      cifras.expresiones += 1;
      cifras[acepta ? 'aceptadas' : 'rechazadas'] += 1;
      const distintos = jueces.flatMap(({ errores }, cual) => {
        const error = errores.get(linea);
        const juez = cual === 0 ? ('Clang' as const) : ('GCC' as const);
        return (error === undefined) === acepta ? [] : [{ juez, error: error ?? 'la acepta' }];
      });
      const [unico, otro] = distintos;
      const esRareza =
        unico?.juez === 'GCC' &&
        otro === undefined &&
        RAREZAS_DE_GCC.some((vale) => vale(caso.tasada, unico.error));
      if (esRareza) cifras.rarezasDeGcc += 1;
      else for (const distinto of distintos) diferencias.push({ ...caso, ...distinto });
    }
    if (muestra.length < EN_LA_MUESTRA)
      for (const familia of lote)
        if (!malas.has(familia) && muestra.length < EN_LA_MUESTRA)
          muestra.push({
            clases: familia.clases,
            expresiones: Object.fromEntries(
              tasarFamilia(familia).map(({ texto, juicio, fallo }) => [
                texto,
                juicio === null ? (fallo?.mensaje ?? null) : escribirTipo(decltypeDe(juicio).conParentesis),
              ]),
            ),
          });
  }
  process.stdout.write(`${JSON.stringify({ ...cifras, diferencias: diferencias.length })}\n`);
  for (const [porque, veces] of [...limites].sort((uno, otro) => otro[1] - uno[1]).slice(0, 12))
    process.stderr.write(`${veces}: ${porque}\n`);
  for (const { familia, tasada, juez, error } of diferencias.slice(0, 40)) {
    const suya = familia.clases.filter((clase) => {
      const nombre = /^\w+ (\w+)/u.exec(clase)?.[1] ?? '';
      return new RegExp(nombre, 'iu').test(tasada.texto);
    });
    process.stdout.write(
      `\n${suya.join('\n')}\n${tasada.texto}\n  mesa: ${decir(tasada)}\n  ${juez}: ${error}\n`,
    );
  }
  if (diferencias.length > 0) process.exitCode = 1;
  else {
    const salida = {
      orden: `node pruebas/lab05/categorias/contrastar-clases.ts ${pedidas} ${escrita}`,
      versiones: { clang: await version('clang++'), gcc: await version('g++') },
      ...cifras,
      diferencias: 0,
      muestra,
    };
    await writeFile(
      new URL('./contraste-clases.json', import.meta.url),
      `${JSON.stringify(salida, null, 1)}\n`,
    );
  }
} finally {
  await rm(carpeta, { recursive: true });
}
