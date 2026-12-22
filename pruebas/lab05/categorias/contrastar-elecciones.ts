/**
 * Contrasta con GCC y con Clang qué versión de una función se elige, con todas las parejas de una tabla de tipos.
 *
 *   nice -n 10 node pruebas/lab05/categorias/contrastar-elecciones.ts
 *
 * Por cada pareja de parámetros y cada argumento se pregunta si vale el primero, si vale el segundo y cuál gana
 * con los dos declarados. Aquí no hay azar: es la tabla entera. El resumen y los resultados quedan en
 * `contraste-elecciones.json`.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { COMPILADORES, correr, version } from '../declaraciones/compiladores.ts';
import { ARGUMENTOS, decidir, PARAMETROS, PAREJAS, vale } from './elecciones.ts';

const COMUN = [
  '#include <cstdio>',
  '#include <utility>',
  'struct S { int n; };',
  'template <class T> using Es = T;',
].join('\n');

/** Un dígito por argumento: 0 si no compila, y si compila, cuál de las dos. */
const espacio = (nombre: string, parametros: readonly string[]): string =>
  [
    `namespace ${nombre} {`,
    ...parametros.map((tipo, cual) => `char (&f(Es<${tipo}>))[${cual + 1}];`),
    'template <class A> constexpr int cual() {',
    '  if constexpr (requires { f(std::declval<A>()); }) return sizeof(f(std::declval<A>()));',
    '  else return 0;',
    '}',
    '}',
  ].join(' ');

const cuenta = (nombre: string): string =>
  `std::printf("${'%d'.repeat(ARGUMENTOS.length)}\\n", ${ARGUMENTOS.map((tipo) => `${nombre}::cual<Es<${tipo}>>()`).join(', ')});`;

const deUno = PARAMETROS.map((tipo, i) => espacio(`uno${i}`, [tipo]));
const deDos = PAREJAS.map(([a, b], i) => espacio(`dos${i}`, [a, b]));
const programa = [
  COMUN,
  ...deUno,
  ...deDos,
  'int main() {',
  ...PARAMETROS.map((_, i) => cuenta(`uno${i}`)),
  ...PAREJAS.map((_, i) => cuenta(`dos${i}`)),
  '}',
].join('\n');

const mios = [
  ...PARAMETROS.map((tipo) => ARGUMENTOS.map((dado) => (vale(dado, tipo) ? '1' : '0')).join('')),
  ...PAREJAS.map((pareja) => ARGUMENTOS.map((dado) => String(decidir(dado, pareja))).join('')),
];
const nombres = [...PARAMETROS, ...PAREJAS.map((pareja) => pareja.join('  /  '))];

/**
 * Lo que un compilador hace a su manera. Se apunta por los parámetros y no por la respuesta, para que lo demás
 * siga contando como una diferencia.
 */
const RAREZAS: readonly {
  readonly quien: readonly string[];
  readonly parametros: RegExp;
  readonly dado: RegExp;
  readonly porque: string;
}[] = [
  {
    quien: ['GCC'],
    parametros: /const int \*&&/u,
    dado: /./u,
    porque: 'No hace el temporal de `const int*&& r = std::move(p);` ([dcl.init.ref] ¶5.4.2).',
  },
  {
    quien: ['GCC'],
    parametros: /^int \*&& {2}\/ .*\(&\)\[|^const int \*const && {2}\/ .*\(&\)\[/u,
    dado: /\[/u,
    porque:
      'De un array, no prefiere el puntero temporal que recibe un `&&` al array que recibe un `&` ([over.ics.rank] ¶3.2.3).',
  },
  {
    quien: ['GCC'],
    parametros: /const int \*const \(&\)\[3\]/u,
    dado: /^int \*\(&\)\[3\]$/u,
    porque: 'No cuenta como un cambio el `const` que se añade por dentro de un array de punteros.',
  },
  {
    quien: ['Clang', 'GCC'],
    parametros: /^const volatile int \* {2}\/ {2}const int \*const &/u,
    dado: /^int \*/u,
    porque:
      'Con un valor a un lado y una referencia al otro, no siempre miran cuál añade menos ([over.ics.rank] ¶3.2.5).',
  },
  {
    quien: ['Clang'],
    parametros: /int \(&\)\[3\] {2}\/ .*int \(&\)\[\]/u,
    dado: /\[3\]/u,
    porque:
      'No prefiere el array que dice cuántos elementos tiene ([over.ics.rank] ¶3.2.6, con ese ejemplo).',
  },
  {
    quien: ['GCC'],
    parametros: /^const int \(&\)\[3\] {2}\/ {2}int \(&\)\[\]$/u,
    dado: /^int \(&\)\[3\]$/u,
    porque: 'Prefiere saber cuántos hay a no añadir `const`, y ninguno de los dos se convierte en el otro.',
  },
];

const carpeta = await mkdtemp(join(tmpdir(), 'lab05-elecciones-'));
try {
  const fuente = join(carpeta, 'elecciones.cpp');
  await writeFile(fuente, `${programa}\n`);
  const rarezas = RAREZAS.map(({ quien, porque }) => ({ quien: quien.join(' y '), porque, veces: 0 }));
  const distintos: string[] = [];
  for (const [quien, orden] of [
    ['Clang', COMPILADORES.cpp.clang],
    ['GCC', COMPILADORES.cpp.gcc],
  ] as const) {
    const [compilador = '', ...opciones] = orden;
    const ejecutable = join(carpeta, quien);
    await correr(compilador, [...opciones, '-w', fuente, '-o', ejecutable], { maxBuffer: 2 ** 28 });
    const { stdout } = await correr(ejecutable, [], { maxBuffer: 2 ** 28 });
    for (const [i, suyo] of stdout.trimEnd().split('\n').entries()) {
      const mio = mios[i] ?? '';
      for (const [j, digito] of [...suyo].entries()) {
        if (mio[j] === digito) continue;
        const [parametros, dado] = [nombres[i] ?? '', ARGUMENTOS[j] ?? ''];
        const cual = RAREZAS.findIndex(
          (rareza) =>
            rareza.quien.includes(quien) && rareza.parametros.test(parametros) && rareza.dado.test(dado),
        );
        const rareza = rarezas[cual];
        if (rareza === undefined)
          distintos.push(`${parametros}  <-  ${dado}: mesa ${mio[j] ?? ''}, ${quien} ${digito}`);
        else rareza.veces += 1;
      }
    }
  }
  const cifras = { casos: mios.length * ARGUMENTOS.length, rarezas, diferencias: distintos.length };
  process.stdout.write(`${JSON.stringify(cifras)}\n${distintos.slice(0, 80).join('\n')}\n`);
  if (distintos.length > 0) process.exitCode = 1;
  else {
    const salida = {
      orden: 'node pruebas/lab05/categorias/contrastar-elecciones.ts',
      versiones: { clang: await version('clang++'), gcc: await version('g++') },
      ...cifras,
      resultados: mios,
    };
    await writeFile(
      new URL('./contraste-elecciones.json', import.meta.url),
      `${JSON.stringify(salida, null, 1)}\n`,
    );
  }
} finally {
  await rm(carpeta, { recursive: true });
}
