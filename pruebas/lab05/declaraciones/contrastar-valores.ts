/**
 * Contrasta con Clang y con GCC lo que no sale en las declaraciones al azar de `contrastar.ts`.
 *
 *   nice -n 10 node pruebas/lab05/declaraciones/contrastar-valores.ts [casos] [semilla]
 *
 * 1. **Medir.** Arrays que sacan su tamaño del valor inicial: con índices, con cadenas, con llaves dentro de
 *    las llaves y sin ellas. El número tiene que ser el de los dos compiladores. Que los valores quepan no lo
 *    comprueba la mesa, así que lo que un compilador rechaza no se compara.
 * 2. **Corchetes.** En C, todo lo que se puede escribir entre unos corchetes, en una variable, un parámetro, un
 *    miembro o un alias. La mesa y los compiladores tienen que aceptar lo mismo.
 * 3. **Clases.** ¿Compila `*p = *p;` si la clase tiene estos miembros? En C y en C++.
 * 4. **Bits.** ¿Vale ese número de bits para ese tipo? En C y en C++.
 */
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { Azar } from '#dominio/azar/azar.ts';
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import type { Lenguaje } from '#dominio/laboratorios/lab05/comun/lexico.ts';
import { entender } from '#dominio/laboratorios/lab05/comun/significado.ts';
import { escribirLimite } from '#dominio/laboratorios/lab05/comun/tipos.ts';
import { objetosDesde } from '#dominio/laboratorios/lab05/declaraciones/asignar.ts';
import { compilar, COMPILADORES, porLotes, version } from './compiladores.ts';

const POR_ARCHIVO = 400;
const LOTES_A_LA_VEZ = 2;

let azar: Azar = crearAzar(1);

function entero(desde: number, hasta: number): number {
  const tirada = tirarEntero(azar, desde, hasta);
  ({ azar } = tirada);
  return tirada.valor;
}

const uno = <Cosa>(cosas: readonly [Cosa, ...Cosa[]]): Cosa => cosas[entero(0, cosas.length - 1)] ?? cosas[0];
const veces = (deCien: number): boolean => entero(1, 100) <= deCien;
const varios = (desde: number, hasta: number, hacer: (cual: number) => string): string[] =>
  Array.from({ length: entero(desde, hasta) }, (_, cual) => hacer(cual));

/** Dos líneas de un archivo y lo que tiene que pasar con ellas. La segunda solo importa si vale la primera. */
interface Prueba {
  readonly deQue: 'medir' | 'corchetes' | 'clases' | 'bits';
  readonly linea: string;
  readonly comprueba: string;
  /** Lo que dice la mesa de la primera línea; `null` si no lo dice y solo cuenta la segunda. */
  readonly compila: boolean | null;
  /** Lo que dice de la segunda. */
  readonly seCumple: boolean;
  /** El compilador al que no se le pregunta, porque se le pasa por alto esta regla. */
  readonly sin?: 'Clang' | 'GCC';
  readonly dice: string;
}

// ─── Medir ──────────────────────────────────────────────────────────────────────────────────────

const TIPOS = [
  'struct P { int a, b; };',
  'struct L { int v[2]; char c; };',
  'struct N { struct P p; int z; };',
  'struct Z { char s[3]; int n; };',
  'union U { int v[2]; char c; };',
  'enum E { e0, e1, e2, e3 };',
].join('\n');

const ARRAYS = [
  'int X[]',
  'int X[][2]',
  'int X[][2][2]',
  'char X[]',
  'char X[][4]',
  'const char *X[]',
  'struct P X[]',
  'struct P X[][2]',
  'struct L X[]',
  'struct N X[]',
  'struct Z X[]',
  'union U X[]',
  'enum E X[]',
] as const;

function valor(deQue: string, lenguaje: Lenguaje, hondura = 0): string {
  const conLlaves = /\]\[|struct|union/u.test(deQue) ? 35 : 5;
  if (hondura < 2 && veces(conLlaves))
    return `{${varios(1, 3, () => valor(deQue, lenguaje, hondura + 1)).join(', ')}}`;
  if (deQue.includes('enum')) return uno(['e0', 'e1', 'e3']);
  if (deQue.includes('*')) return uno(['"a"', '"bcd"', 'nullptr', '""']);
  if (/char|Z/u.test(deQue) && veces(40)) return uno(['"a"', '"bc"', '""']);
  return uno(['1', '2', '-1', '3 + 4', "'x'", '0', ...(lenguaje === 'c' ? ['(int)1.5'] : ['7'])]);
}

function pruebaDeMedir(numero: number, lenguaje: Lenguaje): Prueba {
  const forma = uno(ARRAYS);
  const nombre = `x${numero}`;
  const soloCadena = forma === 'char X[]' && veces(40);
  const elementos = soloCadena
    ? [uno(['"abc"', '""', '"a\\n"', '"a" "bc"'])]
    : varios(1, 9, () => {
        const suyo = valor(forma, lenguaje);
        return lenguaje === 'c' && veces(12)
          ? `[${uno(['0', '1', '4', '7', 'e2', '1 + 2'])}] = ${suyo}`
          : suyo;
      });
  const llaves = soloCadena && veces(50) ? (elementos[0] ?? '""') : `{${elementos.join(', ')}}`;
  const linea = `${forma.replace('X', nombre)} = ${llaves};`;
  const { declarados } = entender(analizar(`${TIPOS}\n${linea}`, lenguaje));
  const tipo = declarados.at(-1)?.lectura.tipo;
  const limite = tipo?.clase === 'array' ? tipo.limite : null;
  return {
    deQue: 'medir',
    linea,
    comprueba:
      typeof limite === 'number' ? `static_assert(sizeof ${nombre} / sizeof ${nombre}[0] == ${limite});` : '',
    compila: null,
    seCumple: true,
    dice: escribirLimite(limite) || 'no lo sabe',
  };
}

// ─── Corchetes ──────────────────────────────────────────────────────────────────────────────────

const TAMANOS = [
  ...['3', '3', 'k', 'c', 'n', 'c + 1', 'k * 2', 'e2', 'sizeof(int)', '(n)', '(int)4', 'n > 2 ? 3 : 4'],
  ...['static 3', 'static n', 'static k', 'const 3', 'const', 'static const 3', 'restrict 2', '*', 'const *'],
  ...['static *', 'static', '3.0', '0', '-1', 'volatile n'],
] as const;

const DELANTE = 'int n = 5; const int c = 3; constexpr int k = 3;';

function pruebaDeCorchetes(numero: number): Prueba {
  const nombre = `x${numero}`;
  const tamano = () => uno(['3', 'n', ...TAMANOS]);
  const escrito = uno(['XA', 'XA', 'XAB', '(*X)A', '*XA', '(*XA)B', '(*X)AB', '(*XA)(void)', '(XA)B', '(X)A'])
    .replace('X', nombre)
    .replace('A', () => `[${tamano()}]`)
    .replace('B', () => `[${tamano()}]`);
  // Con un tamaño variable al lado, a Clang se le pasa que el otro no puede ser cero ni negativo.
  const variable = /\[[^\]]*(?:\b[nc]\b|\*\])/u.test(escrito);
  const declarador = variable ? escrito.replace(/\[(?:0|-1)\]/gu, '[3]') : escrito;
  const donde = uno([
    '',
    '',
    'static ',
    'extern ',
    'typedef ',
    'parametro',
    'parametro',
    'miembro',
    'constexpr ',
  ]);
  // Clang toma `[c]` por constante si lleva valor inicial, y luego avisa de que eso es suyo y no de la norma.
  const conValor = ['', 'static '].includes(donde) && !declarador.includes('[c') && veces(20);
  const valorInicial = !conValor ? '' : declarador.includes('*') || veces(60) ? ' = {}' : ' = {1}';
  let texto = `${donde}int ${declarador}${donde === 'constexpr ' ? ' = {}' : valorInicial};`;
  if (donde === 'parametro') texto = `void f${numero}(int m, int ${declarador});`;
  if (donde === 'miembro') texto = `struct S${numero} { int ${declarador}; int fin; };`;
  const { errores } = entender(analizar(`${TIPOS}\n${DELANTE}\n${texto}`, 'c'));
  return {
    deQue: 'corchetes',
    linea: `void g${numero}(void) { ${DELANTE} ${texto} }`,
    comprueba: '',
    compila: errores.length === 0,
    seCumple: true,
    dice: errores[0]?.mensaje ?? 'bien',
  };
}

// ─── Clases ─────────────────────────────────────────────────────────────────────────────────────

function pruebaDeClase(numero: number, lenguaje: Lenguaje, anteriores: readonly string[]): Prueba {
  const nombre = `C${numero}`;
  const miembro = (cual: number): string => {
    const m = `m${cual}`;
    const normales = [
      `int ${m}`,
      `int ${m}[2]`,
      `int *${m}`,
      `const int *${m}`,
      `unsigned ${m} : 3`,
    ] as const;
    if (veces(55)) return `${uno(normales)};`;
    const otra = numero === 0 ? 'P' : `C${entero(Math.max(0, numero - 12), numero - 1)}`;
    const raros = [
      `const int ${m};`,
      `const int ${m}[2];`,
      `int *const ${m};`,
      ...(veces(30) ? ([`struct ${otra} ${m};`, `struct ${otra} ${m}[2];`] as const) : []),
      `struct ${otra} *${m};`,
      `const unsigned ${m} : 2;`,
    ] as const;
    if (lenguaje === 'c' || veces(60)) return uno(raros);
    return uno([
      `int &${m};`,
      `static const int ${m};`,
      `static int &${m};`,
      `${nombre}(const ${nombre} &);`,
      `${nombre}(${nombre} &&);`,
      `${nombre} &operator=(const ${nombre} &);`,
      `${nombre} &operator=(const ${nombre} &) = delete;`,
      `int f${m}() const;`,
    ]);
  };
  // Un constructor o un `operator=` repetido sería otro error: de cada uno se deja el primero.
  const miembros = [
    ...new Map(varios(1, 4, miembro).map((suyo) => [suyo.replace(/\bm\d\b| = delete/gu, ''), suyo])).values(),
  ];
  const base =
    lenguaje === 'cpp' && numero > 0 && veces(12)
      ? ` : C${entero(Math.max(0, numero - 12), numero - 1)}`
      : '';
  const clase = `struct ${nombre}${base} { ${miembros.join(' ')} };`;
  const mirar = (texto: string) => {
    const { declarados, errores, ...clases } = entender(analizar(texto, lenguaje));
    const tipo = declarados.at(-1)?.lectura.tipo ?? null;
    const cerrado = tipo === null ? null : (objetosDesde('p', tipo, lenguaje, clases)[1]?.cerrado ?? null);
    return { errores, cerrado };
  };
  const texto = `${TIPOS}\n${anteriores.join('\n')}\n${clase}\nextern struct ${nombre} *p;`;
  const { errores, cerrado } = mirar(texto);
  // En C, un miembro de una clase que está en un array también cuenta (§6.3.2.1 ¶1), y Clang no lo mira.
  const soloEnUnArray =
    lenguaje === 'c' &&
    cerrado !== null &&
    mirar(texto.replace(/struct C\d+ m\d\[2\];/gu, '')).cerrado === null;
  return {
    deQue: 'clases',
    linea: clase,
    comprueba: `void h${numero}(struct ${nombre} *p) { *p = *p; }`,
    compila: errores.length === 0,
    seCumple: cerrado === null,
    dice: errores[0]?.mensaje ?? cerrado ?? 'se puede',
    ...(soloEnUnArray ? { sin: 'Clang' } : {}),
  };
}

// ─── Bits ───────────────────────────────────────────────────────────────────────────────────────

function pruebaDeBits(numero: number, lenguaje: Lenguaje): Prueba {
  const tipo = uno([
    'int',
    'unsigned',
    'bool',
    'long',
    'char',
    'short',
    'const int',
    'double',
    'int *',
    'unsigned long long',
  ]);
  const cuantos = uno([
    '0',
    '1',
    '2',
    '7',
    '8',
    '9',
    '16',
    '17',
    '31',
    '32',
    '33',
    '64',
    '65',
    'e2',
    '-1',
    '1 + 2',
  ]);
  const nombre = veces(85) ? 'm' : '';
  const linea = `struct B${numero} { int a; ${tipo} ${nombre} : ${cuantos}; int b; };`;
  const { errores } = entender(analizar(`${TIPOS}\n${linea}`, lenguaje));
  return {
    deQue: 'bits',
    linea,
    comprueba: '',
    compila: errores.length === 0,
    seCumple: true,
    dice: errores[0]?.mensaje ?? 'bien',
    // GCC deja calificar un campo sin nombre, y la norma de C++ no ([class.bit] ¶2).
    ...(lenguaje === 'cpp' && nombre === '' && tipo.startsWith('const') ? { sin: 'GCC' } : {}),
  };
}

// ─── Los jueces ─────────────────────────────────────────────────────────────────────────────────

interface Cuenta {
  casos: number;
  comparados: number;
  valen: number;
  /** Los que solo ha mirado un compilador. */
  deUnSolo: number;
}

/** GCC señala en la línea de la clase lo que pasa al asignar un objeto suyo: es un error de la segunda línea. */
const ES_DE_ASIGNAR = /cannot use default assignment operator|use of deleted function .*operator=/u;

async function juzgar(
  pruebas: readonly Prueba[],
  lenguaje: Lenguaje,
  carpeta: string,
  numero: number,
  cuentas: Record<string, Cuenta>,
): Promise<string[]> {
  const ruta = join(carpeta, `valores-${lenguaje}-${numero}.${lenguaje}`);
  const lineas = pruebas.flatMap(({ linea, comprueba }) => [linea, comprueba]);
  await writeFile(ruta, `${TIPOS}\n${lineas.join('\n')}\n`);
  const primera = TIPOS.split('\n').length + 1;
  const { clang, gcc } = COMPILADORES[lenguaje];
  const jueces = [
    ['Clang', await compilar(clang, ['-ferror-limit=0'], ruta)],
    ['GCC', await compilar(gcc, [], ruta)],
  ] as const;
  return pruebas.flatMap(({ deQue, linea, comprueba, compila, seCumple, dice, sin }, posicion) => {
    const cuenta = (cuentas[`${deQue} en ${lenguaje}`] ??= {
      casos: 0,
      comparados: 0,
      valen: 0,
      deUnSolo: 0,
    });
    cuenta.casos += 1;
    const dicen = jueces
      .filter(([juez]) => juez !== sin)
      .map(([juez, { errores }]) => {
        const [suya, deLaPrueba] = [0, 1].map((cual) => errores.get(primera + posicion * 2 + cual));
        return {
          juez,
          deLaLinea: suya !== undefined && ES_DE_ASIGNAR.test(suya) ? undefined : suya,
          deLaPrueba,
        };
      });
    if (compila === null && (comprueba === '' || dicen.some(({ deLaLinea }) => deLaLinea !== undefined)))
      return [];
    cuenta.comparados += 1;
    if (compila !== false && seCumple) cuenta.valen += 1;
    if (sin !== undefined) cuenta.deUnSolo += 1;
    return dicen.flatMap(({ juez, deLaLinea, deLaPrueba }) => {
      const bien =
        (compila === null || compila === (deLaLinea === undefined)) &&
        (compila === false || comprueba === '' || seCumple === (deLaPrueba === undefined));
      return bien
        ? []
        : [
            `${deQue} en ${lenguaje} · ${juez}\n  ${linea}\n  la mesa: ${dice}\n  ${juez}: ${deLaLinea ?? deLaPrueba ?? 'lo acepta'}`,
          ];
    });
  });
}

const [, , pedidos = '1000', escrita = '20261222'] = process.argv;
const cuantos = Number(pedidos);
const semilla = Number(escrita);
azar = crearAzar(semilla);
const cuentas: Record<string, Cuenta> = {};
const archivos = (['c', 'cpp'] as const).flatMap((lenguaje) => {
  const clases: Prueba[] = [];
  const pruebas = [
    ...Array.from({ length: cuantos }, (_, numero) => pruebaDeMedir(numero, lenguaje)),
    ...(lenguaje === 'c' ? Array.from({ length: cuantos }, (_, numero) => pruebaDeCorchetes(numero)) : []),
    ...Array.from({ length: Math.ceil(cuantos / 4) }, (_, numero) => pruebaDeBits(numero, lenguaje)),
  ];
  for (let numero = 0; numero < POR_ARCHIVO; numero += 1)
    clases.push(
      pruebaDeClase(
        numero,
        lenguaje,
        clases.map(({ linea }) => linea),
      ),
    );
  const trozos = Array.from({ length: Math.ceil(pruebas.length / POR_ARCHIVO) }, (_, i) =>
    pruebas.slice(i * POR_ARCHIVO, (i + 1) * POR_ARCHIVO),
  );
  // Cada clase usa las anteriores: van todas en el mismo archivo.
  return [...trozos, clases].map((suyas) => ({ lenguaje, pruebas: suyas }));
});
const carpeta = await mkdtemp(join(tmpdir(), 'lab05-valores-'));
try {
  const diferencias = (
    await porLotes(archivos.length, LOTES_A_LA_VEZ, async (numero) => {
      const archivo = archivos[numero];
      return archivo === undefined ? [] : juzgar(archivo.pruebas, archivo.lenguaje, carpeta, numero, cuentas);
    })
  ).flat();
  const cifras = { cuentas, diferencias: diferencias.length };
  process.stdout.write(`${JSON.stringify(cifras, null, 1)}\n${diferencias.slice(0, 60).join('\n')}\n`);
  if (diferencias.length > 0) process.exitCode = 1;
  else {
    const salida = {
      orden: `node pruebas/lab05/declaraciones/contrastar-valores.ts ${cuantos} ${semilla}`,
      semilla,
      versiones: { clang: await version('clang++'), gcc: await version('g++') },
      ...cifras,
    };
    await writeFile(
      new URL('./contraste-valores.json', import.meta.url),
      `${JSON.stringify(salida, null, 1)}\n`,
    );
  }
} finally {
  await rm(carpeta, { recursive: true });
}
