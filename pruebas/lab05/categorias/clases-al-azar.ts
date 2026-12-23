/**
 * Clases al azar y expresiones que las usan, para contrastar con los compiladores lo que cada clase deja
 * hacer: copiar, mover, asignar, comparar, construir con llaves o sin ellas, y leer sus datos.
 *
 * Cada familia son unas pocas clases que se meten unas dentro de otras. De cada función especial se tira a
 * suertes si se escribe, si se borra o si se pide con `= default`, y con cuidado de que la familia compile:
 * lo que tiene que fallar, si falla, son las expresiones.
 */
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { juzgar } from '#dominio/laboratorios/lab05/comun/categorias.ts';
import { entender } from '#dominio/laboratorios/lab05/comun/significado.ts';
import { Dados } from './dados.ts';
import type { Tasada } from './generador.ts';

export const COMUN = [
  'extern int i; extern bool c;',
  'int ri(int&); int rci(const int&); int rri(int&&); long o(int&); char o(const int&); short o(int&&);',
].join('\n');

export interface Familia {
  /** Cada clase con sus objetos y sus funciones, en una línea. */
  readonly clases: readonly string[];
  readonly expresiones: readonly string[];
}

interface Escrita {
  readonly nombre: string;
  readonly datos: readonly string[];
}

function escribirClase(
  dados: Dados,
  nombre: string,
  anteriores: readonly Escrita[],
): readonly [string, Escrita] {
  const esUnion = dados.sale(6);
  const clave = esUnion ? 'union' : dados.sale(15) ? 'class' : 'struct';
  const trozos: string[] = [];
  const datos: string[] = [];
  const acceso = () => {
    if (dados.sale(12)) trozos.push(`${dados.uno(['private', 'public', 'public', 'protected'])}:`);
  };
  if (clave === 'class' && dados.sale(80)) trozos.push('public:');
  const suya = (): string => (anteriores.length === 0 ? 'int' : dados.uno(anteriores).nombre);
  for (let cual = dados.entero(0, 3); cual > 0; cual -= 1) {
    acceso();
    const dato = 'mnk'[datos.length] ?? 'z';
    datos.push(dato);
    const forma = esUnion ? dados.uno(['int', 'const int', 'bits']) : dados.uno(FORMAS);
    if (forma === 'bits')
      trozos.push(
        `${dados.uno(['int', 'unsigned', 'long', 'const int', 'bool'])} ${dato} : ${dados.uno([1, 3, 7])};`,
      );
    else if (forma === 'array') trozos.push(`int ${dato}[2];`);
    else if (forma === 'clase') trozos.push(`${dados.sale(12) ? 'const ' : ''}${suya()} ${dato};`);
    else trozos.push(`${forma} ${dato}${forma === 'int' && dados.sale(15) ? ' = 3' : ''};`);
  }
  const { length: conDatos } = trozos;
  /** De una función especial: nada, escrita, borrada o pedida. */
  const especial = (forma: string, cada = 14): void => {
    if (!dados.sale(cada)) return;
    acceso();
    trozos.push(`${forma}${dados.uno(['', '', ' = delete', ' = default'])};`);
  };
  especial(`${nombre}()`, 25);
  if (dados.sale(30)) trozos.push(`${dados.sale(30) ? 'explicit ' : ''}${nombre}(int);`);
  const copia = dados.sale(85) ? `const ${nombre}&` : `${nombre}&`;
  if (copia.startsWith('const')) especial(`${dados.sale(15) ? 'explicit ' : ''}${nombre}(${copia})`);
  else if (dados.sale(14)) trozos.push(`${nombre}(${copia});`);
  especial(`${nombre}(${nombre}&&)`);
  especial(`${nombre}& operator=(const ${nombre}&)`);
  especial(`${nombre}& operator=(${nombre}&&)`, 10);
  if (dados.sale(8)) trozos.push(`${nombre}& operator=(int);`);
  if (dados.sale(10)) trozos.push(`~${nombre}();`);
  if (dados.sale(20))
    trozos.push(
      `${dados.sale(20) ? 'char' : 'bool'} operator==(${dados.uno([`const ${nombre}&`, 'int'])}) const;`,
    );
  if (dados.sale(8)) trozos.push(`bool operator!=(const ${nombre}&) const;`);
  if (dados.sale(8)) trozos.push(`friend bool operator==(const ${nombre}&, long);`);
  if (dados.sale(5) && !esUnion) trozos.push('virtual int v();');
  // Una unión vacía de datos no enseña nada, y una clase sin ninguna puede quedarse así.
  if (esUnion && conDatos === 0) trozos.push('int m;');
  const minuscula = nombre.toLowerCase();
  return [
    `${clave} ${nombre} { ${trozos.join(' ')} }; extern ${nombre} ${minuscula}; extern const ${nombre} c${minuscula}; int h${minuscula}(${nombre}); ${nombre} f${minuscula}(); int r${minuscula}(const ${nombre}&); int m${minuscula}(${nombre}&&);`,
    { nombre, datos },
  ];
}

const FORMAS = [
  'int',
  'int',
  'int',
  'const int',
  'int&',
  'int&&',
  'bits',
  'array',
  'clase',
  'clase',
  'clase',
] as const;

/** Las cosas que se le pueden hacer a una clase `N`, con `n` y `cn` como objetos, `h`, `r` y `m` como funciones. */
const USOS =
  'n | cn | fn() | N{} | N() | N{1} | N(1) | N{1, 2} | N(1, 2) | N{1, 2, 3, 4} | N(n) | N{n} | N(cn) | N(std::move(n)) | N(std::move(cn)) | N(N(1)) | hn(n) | hn(cn) | hn(std::move(n)) | hn(fn()) | hn(1) | rn(n) | rn(1) | rn(fn()) | mn(n) | mn(fn()) | mn(1) | mn(std::move(cn)) | n = n | n = cn | n = std::move(n) | n = fn() | n = 1 | cn = n | c ? n : cn | c ? n : n | c ? n : fn() | c ? std::move(n) : fn() | c ? cn : fn() | c ? n : 1 | n == n | n != n | cn == n | n == 1 | 1 == n | n != 1 | 1 != n | n == 1l | 1l != n | n < n | static_cast<N>(n) | static_cast<N>(1) | static_cast<N&&>(n) | static_cast<const N&>(1) | (N)1 | &n | *&n | sizeof(n) | n.nadie | n->m | std::move(n) | std::as_const(n) | n ? 1 : 2 | n(1) | n[1] | +n';
const USOS_DE_UN_DATO =
  'n.d | cn.d | fn().d | std::move(n).d | N::d | &N::d | sizeof(N::d) | sizeof(n.d) | &n.d | n.d = 1 | cn.d = 1 | n.d = n.d | n.d += 1 | ++n.d | n.d++ | +n.d | n.d + 1 | n.d << 1 | ri(n.d) | rci(n.d) | rci(cn.d) | rri(n.d) | rri(fn().d) | rri(std::move(n).d) | o(n.d) | o(cn.d) | o(fn().d) | std::move(n.d) | c ? n.d : n.d | c ? n.d : 1 | (0, n.d) | static_cast<int&&>(n.d) | static_cast<const int&>(n.d) | static_cast<int&>(n.d) | (&n)->d | n.*&N::d';

export function escribirFamilia(semilla: number): Familia {
  const dados = new Dados(semilla);
  const clases: string[] = [];
  const escritas: Escrita[] = [];
  const expresiones: string[] = [];
  for (const letra of 'ABCD'.slice(0, dados.entero(2, 4))) {
    const [texto, escrita] = escribirClase(dados, `${letra}${semilla}`, escritas);
    clases.push(texto);
    escritas.push(escrita);
    const { nombre, datos } = escrita;
    const usar = (uso: string, dato = ''): string =>
      uso
        .replace(/\bN\b/gu, nombre)
        .replace(/\b([cfhrm]?)n\b/gu, `$1${nombre.toLowerCase()}`)
        .replace(/\bd\b/gu, dato);
    const [unos, otros] = [USOS.split(' | '), USOS_DE_UN_DATO.split(' | ')];
    for (let cual = 0; cual < 12; cual += 1) expresiones.push(usar(dados.uno(unos)));
    if (datos.length > 0)
      for (let cual = 0; cual < 6; cual += 1) expresiones.push(usar(dados.uno(otros), dados.uno(datos)));
  }
  return { clases, expresiones: [...new Set(expresiones)] };
}

/** Lo que dice el juez de cada expresión de una familia. */
export function tasarFamilia({ clases, expresiones }: Familia): readonly Tasada[] {
  const lineas = expresiones.map((expresion) => `(${expresion});`);
  const analisis = analizar([COMUN, ...clases, ...lineas].join('\n'), 'cpp');
  const significado = entender(analisis);
  const suyas = analisis.sentencias.slice(-expresiones.length);
  return expresiones.map((texto, posicion) => {
    const sentencia = suyas[posicion];
    if (sentencia?.clase !== 'expresion' || sentencia.expresion.clase !== 'parentesis')
      throw new Error(`El analizador no lee esto como una expresión: ${texto}`);
    const { dentro } = sentencia.expresion;
    const { juicios, fallo } = juzgar(dentro, analisis, significado);
    return { texto, juicio: fallo === null ? (juicios.get(dentro.id) ?? null) : null, fallo };
  });
}
