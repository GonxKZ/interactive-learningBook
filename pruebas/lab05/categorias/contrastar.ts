/**
 * Contrasta el juez de las categorías con Clang y con GCC, sobre expresiones al azar.
 *
 *   nice -n 10 node pruebas/lab05/categorias/contrastar.ts [casos] [semilla]
 *
 * De cada expresión que el juez acepta se comprueba, con `static_assert`, qué dan `decltype((e))` y
 * `decltype(e)`: con el primero salen a la vez el tipo y la categoría. Después, cuáles de las cuatro
 * referencias se le ligan y a cuál de tres versiones de una función llamaría. Las que rechaza tienen que
 * rechazarlas también los dos compiladores. El resumen y una muestra quedan en `contraste.json`.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { elegidaEntreTres, ligadurasDelJuicio } from '#dominio/laboratorios/lab05/categorias/clasificar.ts';
import { decltypeDe } from '#dominio/laboratorios/lab05/comun/categorias.ts';
import type { Juicio } from '#dominio/laboratorios/lab05/comun/categorias.ts';
import { escribirTipo, sinCv } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import { compilar, compilarEntero, COMPILADORES, porLotes, version } from '../declaraciones/compiladores.ts';
import { CABECERA, generar } from './generador.ts';
import type { Tasada } from './generador.ts';

const POR_ARCHIVO = 400;
let perdonadas = 0;
const HILOS = 4;

/**
 * Donde GCC no sigue la norma y Clang sí. Solo se perdona si Clang dice lo mismo que el juez, y se cuentan.
 */
const DE_GCC: readonly RegExp[] = [
  // `!nullptr`: un `std::nullptr_t` se convierte a `bool` si se pide a propósito ([conv.general] ¶4, [dcl.init.general] ¶16.8).
  /converting to 'bool' from '(?:std::nullptr_t|std::remove_reference<std::nullptr_t>::type)'.* requires direct-initialization/u,
  // `b ? nullptr : 0`: el tipo es `std::nullptr_t` ([expr.cond] ¶7.5).
  /operands to '\?:' have different types '(?:std::nullptr_t' and 'int|int' and 'std::nullptr_t)'/u,
  // `f(bi.b1 = true)` con `const bool&`: de un campo de bits sale un temporal ([dcl.init.ref] ¶5.3). Con un `bool`, GCC no lo hace.
  /^attempt to take address of bit-field$/u,
  // `C((long)0)`: un cero convertido ya no es un literal, así que no es un puntero nulo ([conv.ptr] ¶1).
  /^call of overloaded 'C\(long int\)' is ambiguous$/u,
];

/** `int()` no es un literal, así que no vale como puntero nulo ([conv.ptr] ¶1). GCC lo admite. */
const NULO_DE_GCC = /\bint(?:\(\)|\{\})/u;

/**
 * Un campo de bits `unsigned` de tres bits entra en las cuentas como `int`, porque sus valores caben ([conv.prom]
 * ¶5). GCC lo hace así en las sumas, y en un `?:` o al elegir entre dos funciones se queda con `unsigned`.
 */
const BITS_DE_GCC = /\bu3\b/u;

/**
 * Los errores de dentro de una plantilla de la biblioteca salen la primera vez que se usa con unos argumentos.
 * Si otra línea del mismo archivo ya la usó, en las siguientes no se repiten.
 */
const plantillaMalUsada = ({ fallo, texto }: Tasada): string | null =>
  fallo?.regla === '[forward] ¶2' ? (/std::forward<[^>]*>/u.exec(texto)?.[0] ?? null) : null;

/** Para preguntar si una referencia se liga sin que el «no» sea un error, y cuál de tres versiones se elige. */
const PREGUNTAS = [
  'template<class R> void recibe(R);',
  'template<class R, class E> concept Liga = requires { recibe<R>(std::declval<E>()); };',
  'template<class X> struct Tres { static char (&f(X&))[1]; static char (&f(const X&))[2]; static char (&f(X&&))[3]; };',
].join('\n');

function ligar(texto: string, juicio: Juicio): string {
  const ligaduras = ligadurasDelJuicio(juicio);
  if (ligaduras.length === 0) return '';
  const alias = `using X = ${escribirTipo(sinCv(juicio.tipo))};`;
  const REFERENCIAS = ['X&', 'const X&', 'X&&', 'const X&&'];
  // `declval` da una expresión de la misma categoría, que ya no es un campo de bits: de esos se pregunta aparte.
  const lasCuatro = ligaduras.map(
    ({ alElegir }, cual) =>
      `Liga<${REFERENCIAS[cual] ?? ''}, decltype((${texto}))> == ${String(alElegir !== null)}`,
  );
  const deBits =
    juicio.bits === null
      ? []
      : ligaduras.flatMap(({ conversion }, cual) =>
          conversion === null ? [] : [` recibe<${REFERENCIAS[cual] ?? ''}>((${texto}));`],
        );
  const elegida = elegidaEntreTres(ligaduras);
  const cual =
    elegida === null || elegida.conversion === null
      ? ''
      : ` static_assert(sizeof(Tres<X>::f((${texto}))) == ${ligaduras.indexOf(elegida) + 1});`;
  return `${alias} static_assert(${lasCuatro.join(' && ')});${deBits.join('')}${cual}`;
}

interface Diferencia {
  readonly texto: string;
  readonly motor: string;
  readonly juez: string;
}

function lineaDe({ texto, juicio }: Tasada, numero: number): string {
  const usa = `(void)(${texto});`;
  if (juicio === null) return `void t${numero}() { ${usa} }`;
  const { conParentesis, sinParentesis } = decltypeDe(juicio);
  return `void t${numero}() { static_assert(__is_same(decltype((${texto})), ${escribirTipo(conParentesis)})); static_assert(__is_same(decltype(${texto}), ${escribirTipo(sinParentesis)})); ${ligar(texto, juicio)} ${usa} }`;
}

const decir = ({ juicio, fallo }: Tasada): string =>
  juicio === null
    ? `${fallo?.regla ?? ''} ${fallo?.mensaje ?? ''}`
    : `${juicio.categoria} de tipo ${escribirTipo(juicio.tipo)}, y sin paréntesis ${escribirTipo(decltypeDe(juicio).sinParentesis)}`;

async function lote(casos: readonly Tasada[], carpeta: string, numero: number): Promise<Diferencia[]> {
  const inicio = `${CABECERA}\n${PREGUNTAS}`;
  const cabecera = inicio.split('\n').length;
  const archivo = join(carpeta, `${numero}.cpp`);
  await writeFile(archivo, `${inicio}\n${casos.map(lineaDe).join('\n')}\n`);
  const { clang, gcc } = COMPILADORES.cpp;
  const jueces = await Promise.all([
    compilar(clang, ['-ferror-limit=0', '-w', '-Wno-parentheses'], archivo),
    compilarEntero(gcc, [], archivo),
  ]);
  const diferencias: Diferencia[] = [];
  // De cada juez, las plantillas mal usadas que ya ha señalado en este archivo.
  const senaladas = jueces.map(
    ({ errores }) =>
      new Set(
        casos
          .filter((_, posicion) => errores.has(cabecera + 1 + posicion))
          .map(plantillaMalUsada)
          .filter((una) => una !== null),
      ),
  );
  for (const [posicion, caso] of casos.entries()) {
    const [deClang] = jueces.map(({ errores }) => errores.get(cabecera + 1 + posicion));
    for (const [cual, { errores }] of jueces.entries()) {
      const error = errores.get(cabecera + 1 + posicion);
      if ((error === undefined) === (caso.juicio !== null)) continue;
      if (cual === 1 && deClang === undefined && DE_GCC.some((quien) => quien.test(error ?? ''))) {
        perdonadas += 1;
        continue;
      }
      if (cual === 1 && deClang === undefined && error !== undefined && BITS_DE_GCC.test(caso.texto)) {
        perdonadas += 1;
        continue;
      }
      if (cual === 1 && deClang !== undefined && error === undefined && NULO_DE_GCC.test(caso.texto)) {
        perdonadas += 1;
        continue;
      }
      if (error === undefined && senaladas[cual]?.has(plantillaMalUsada(caso) ?? '') === true) continue;
      const nombre = cual === 0 ? 'Clang' : 'GCC';
      diferencias.push({ texto: caso.texto, motor: decir(caso), juez: `${nombre}: ${error ?? 'la acepta'}` });
    }
  }
  return diferencias;
}

const [, , pedidas = '2000', escrita = '20261222'] = process.argv;
const casos = generar(Number(escrita), Number(pedidas));
const carpeta = await mkdtemp(join(tmpdir(), 'lab05-categorias-'));
try {
  // Se barajan por turnos para que en cada archivo haya de las dos clases.
  const cuantos = Math.ceil(casos.length / POR_ARCHIVO);
  const lotes = Array.from({ length: cuantos }, (_, i) => casos.filter((__, j) => j % cuantos === i));
  const resultados = await porLotes(cuantos, HILOS / 2, (numero) =>
    lote(lotes[numero] ?? [], carpeta, numero),
  );
  const diferencias = resultados.flat();
  const contar = (categoria: string) => casos.filter(({ juicio }) => juicio?.categoria === categoria).length;
  const cifras = {
    casos: casos.length,
    lvalues: contar('lvalue'),
    xvalues: contar('xvalue'),
    prvalues: contar('prvalue'),
    rechazadas: casos.filter(({ juicio }) => juicio === null).length,
    diferencias: diferencias.length,
    soloDeGcc: perdonadas,
  };
  process.stdout.write(`${JSON.stringify(cifras)}\n`);
  for (const { texto, motor, juez } of diferencias.slice(0, 60)) {
    process.stdout.write(`\n${texto}\n  motor: ${motor}\n  ${juez}\n`);
  }
  if (diferencias.length > 0) process.exitCode = 1;
  else {
    const salida = {
      orden: `node pruebas/lab05/categorias/contrastar.ts ${pedidas} ${escrita}`,
      versiones: { clang: await version('clang++'), gcc: await version('g++') },
      ...cifras,
      muestra: casos
        .filter((_, posicion) => posicion % Math.ceil(casos.length / 700) === 0)
        .map((caso) => ({
          texto: caso.texto,
          decltype: caso.juicio === null ? null : escribirTipo(decltypeDe(caso.juicio).conParentesis),
        })),
    };
    await writeFile(new URL('./contraste.json', import.meta.url), `${JSON.stringify(salida, null, 1)}\n`);
  }
} finally {
  await rm(carpeta, { recursive: true });
}
