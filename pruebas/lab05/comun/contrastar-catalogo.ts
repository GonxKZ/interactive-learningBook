/**
 * Pregunta a Clang y a GCC por cada texto del catálogo, y dice en cuáles no opinan como el analizador.
 *
 *   nice -n 10 node pruebas/lab05/comun/contrastar-catalogo.ts
 *
 * De cada compilador se mira si acepta el texto y si da a cada nombre el tipo que dice el motor, con
 * `std::is_same_v` en C++ y `_Generic` en C. Los miembros, las plantillas, los nombres repetidos y los tipos
 * por deducir se quedan sin preguntar. Las cabeceras se compilan antes, una vez. Los números
 * van todos en un archivo, uno por línea.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { entender, marcadorDe } from '#dominio/laboratorios/lab05/comun/significado.ts';
import type { Declarado } from '#dominio/laboratorios/lab05/comun/significado.ts';
import { escribirTipo } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import type { Lenguaje } from '#dominio/laboratorios/lab05/comun/lexico.ts';
import { compilar, COMPILADORES, correr, porLotes } from '../declaraciones/compiladores.ts';
import { CATALOGO, NUMEROS } from './catalogo.ts';
import { SIN_MIRAR, SUELTAS } from './sueltas.ts';

const HILOS = 4;
const TODOS = [...CATALOGO, ...SUELTAS, ...SIN_MIRAR];
const CABECERAS: Readonly<Record<Lenguaje, readonly string[]>> = {
  cpp: [
    ...['algorithm', 'array', 'concepts', 'cstdint', 'cstdio', 'functional', 'map', 'memory', 'string'],
    ...['typeinfo', 'vector'],
  ],
  c: ['stddef.h', 'stdint.h'],
};

/** Una comprobación por nombre: que su tipo es el que escribe el motor. */
function preguntar(declarados: readonly Declarado[], lenguaje: Lenguaje): string {
  return declarados
    .filter(({ nombre, que, enPlantilla, lectura, sueltas }) => {
      const repetido = declarados.filter((otro) => otro.nombre === nombre).length > 1;
      if (
        repetido ||
        enPlantilla ||
        sueltas.includes('friend') ||
        lectura.tipo === null ||
        marcadorDe(lectura.tipo) !== null
      )
        return false;
      return ['variable', 'funcion', 'alias'].includes(que) && !/operator|::/u.test(nombre);
    })
    .map(({ nombre: suelto, ruta, que, lectura }) => {
      const nombre = ruta + suelto;
      const tipo = lectura.tipo === null ? '' : escribirTipo(lectura.tipo, '', { lenguaje });
      if (tipo.includes('(sin nombre)') || tipo.includes('auto')) return '';
      // `_Generic` no admite tamaños que se decidan al ejecutar, y a un tipo tapado no se le nombra a secas.
      const tapado = declarados.some((otro) => otro.que !== 'alias' && otro.nombre === tipo);
      if (tapado || (lenguaje === 'c' && /\[[^\]\d]/u.test(tipo))) return '';
      if (lenguaje === 'cpp') {
        const suyo = que === 'alias' ? nombre : `decltype(${nombre})`;
        return `static_assert(__is_same(${suyo}, ${tipo}), "${nombre}");\n`;
      }
      const puntero = lectura.tipo === null ? '' : escribirTipo(lectura.tipo, '(*)', { lenguaje });
      return `static_assert(_Generic((typeof(${nombre}) *)0, ${puntero}: 1, default: 0), "${nombre}");\n`;
    })
    .join('');
}

const carpeta = await mkdtemp(join(tmpdir(), 'catalogo-'));
try {
  for (const lenguaje of ['cpp', 'c'] as const) {
    const incluidas = CABECERAS[lenguaje].map((cual) => `#include <${cual}>\n`).join('');
    for (const juez of ['clang', 'gcc'] as const) {
      await writeFile(join(carpeta, `${juez}-${lenguaje}.h`), incluidas);
      const [programa, ...opciones] = COMPILADORES[lenguaje][juez].filter(
        (uno) => uno !== '-x' && uno !== 'c',
      );
      const cabecera = join(carpeta, `${juez}-${lenguaje}.h`);
      const salida = `${cabecera}.${juez === 'clang' ? 'pch' : 'gch'}`;
      const preparar = [
        ...opciones,
        '-pedantic-errors',
        '-x',
        lenguaje === 'cpp' ? 'c++-header' : 'c-header',
      ];
      await correr(programa ?? '', [...preparar, cabecera, '-o', salida]);
    }
  }
  const quejas = await porLotes(TODOS.length, HILOS, async (numero) => {
    const ejemplo = TODOS[numero];
    if (ejemplo === undefined) return null;
    const { que, texto, lenguaje, espera, enBloque } = ejemplo;
    const { errores, declarados } = entender(analizar(texto, lenguaje));
    const preguntas = errores.length > 0 ? '' : preguntar(declarados, lenguaje);
    const archivo = join(carpeta, `${numero}.${lenguaje === 'cpp' ? 'cpp' : 'c'}`);
    await writeFile(
      archivo,
      enBloque ? `void prueba() {\n${texto}\n${preguntas}}\n` : `${texto}\n${preguntas}`,
    );
    const [clang, gcc] = await Promise.all(
      (['clang', 'gcc'] as const).map((juez) =>
        compilar(COMPILADORES[lenguaje][juez], ['-include', join(carpeta, `${juez}-${lenguaje}.h`)], archivo),
      ),
    );
    const mesa = errores.length > 0;
    const deben = espera === 'mal';
    const debeLaMesa = espera !== 'bien' && !SIN_MIRAR.includes(ejemplo);
    if (mesa === debeLaMesa && clang?.falla === deben && gcc?.falla === deben) return null;
    const dicen = (suyos: Iterable<string> | undefined) =>
      [...(suyos ?? [])].slice(0, 3).join(' // ') || 'bien';
    return `[${espera}] ${que}
  mesa: ${dicen(errores.map((error) => `«${texto.slice(Math.max(0, error.desde - 8), error.hasta + 6)}» ${error.mensaje}`))}
  clang: ${dicen(clang?.errores.values())}
  gcc: ${dicen(gcc?.errores.values())}`;
  });
  for (const lenguaje of ['cpp', 'c'] as const) {
    const { siempre, nunca, c, cpp } = NUMEROS;
    // En C, los sufijos como `f16` son del anexo H, que es optativo: no se pregunta por ellos.
    const deSobra = lenguaje === 'c' ? cpp.filter((numero) => /f\d+$/iu.test(numero)) : [];
    const todos = [...siempre, ...nunca, ...c, ...cpp].filter((numero) => !deSobra.includes(numero));
    const archivo = join(carpeta, `numeros.${lenguaje}`);
    await writeFile(archivo, todos.map((numero, posicion) => `auto n${posicion} = ${numero};\n`).join(''));
    // Clang no lee aún los sufijos nuevos de C++23 ni los decimales de C23, y GCC admite en C los de C++. Un
    // número vale si lo acepta alguno de los dos, y no vale si alguno lo rechaza.
    const [clang, gcc] = await Promise.all([
      compilar(COMPILADORES[lenguaje].clang, ['-ferror-limit=0'], archivo),
      compilar(COMPILADORES[lenguaje].gcc, [], archivo),
    ]);
    todos.forEach((numero, posicion) => {
      const vale = siempre.includes(numero) || NUMEROS[lenguaje].includes(numero);
      const rechazos = [clang, gcc].filter(({ errores }) => errores.has(posicion + 1)).length;
      if (vale ? rechazos === 2 : rechazos === 0)
        quejas.push(`en ${lenguaje}, ${numero}: ${rechazos} rechazos`);
    });
  }
  const distintos = quejas.filter((queja) => queja !== null);
  process.stdout.write(
    `${distintos.join('\n')}\n${TODOS.length} textos y los números: ${distintos.length} distintos\n`,
  );
  process.exitCode = distintos.length === 0 ? 0 : 1;
} finally {
  await rm(carpeta, { recursive: true, force: true });
}
