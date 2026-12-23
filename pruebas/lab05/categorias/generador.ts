/**
 * Expresiones al azar para contrastar el juez de las categorías con los compiladores.
 *
 * Se construyen de dentro hacia fuera: cada operación se aplica a lo que ya se sabe que compila, así que
 * salen muchas que valen, y las que no valen fallan por una sola razón. La lista de nombres es la misma
 * para todas, y tiene al menos una cosa de cada: referencias de las dos clases, punteros, arrays, métodos
 * con `const`, con `&` y con `&&`, sobrecargas, constructores, operadores, campos de bits, enumerados con sus
 * propios operadores y tipos incompletos.
 */
import { analizar } from '#dominio/laboratorios/lab05/comun/analizador.ts';
import { juzgar } from '#dominio/laboratorios/lab05/comun/categorias.ts';
import type { FalloDeExpresion, Juicio } from '#dominio/laboratorios/lab05/comun/categorias.ts';
import { entender } from '#dominio/laboratorios/lab05/comun/significado.ts';
import { Dados } from './dados.ts';

export const CABECERA = [
  '#include <utility>',
  'struct Q;',
  'struct S { int n; int a[3]; mutable int m; static int t; int met(); long met() const; int& izq() &; int&& der() &&; static int est(int); S* yo(); };',
  'struct R { int& r; const int c; };',
  'struct C { C(int); explicit C(const char*); int n; };',
  'struct V { int n; V operator+(const V&) const; V& operator+=(int); bool operator==(const V&) const; int& operator[](int); const int& operator[](int) const; long operator*(); };',
  'V operator-(const V&, const V&);',
  'enum E { e1, e2 };',
  'enum class K { k1, k2 };',
  'struct B { int b3 : 3; unsigned u3 : 3; const int k2 : 2; bool b1 : 1; long l40 : 40; int n; };',
  'enum M { m1, m2 }; M operator|(M, M); M& operator++(M&); long operator-(M);',
  'extern int i; extern const int ci; extern int& ri; extern const int& rci; extern int&& rri;',
  'extern bool b; extern char ch; extern short sh; extern unsigned u; extern long l; extern float fl; extern double d;',
  'extern int* p; extern const int* pc; extern int* const cp; extern int** pp; extern void* v; extern const void* cv; extern Q* pq;',
  'extern int a[3]; extern const int ca[2]; extern int (*pa)[3]; extern int (&ra)[3];',
  'extern S s; extern const S cs; extern S& rs; extern S&& rrs; extern S* ps; extern const S* pcs; extern R r; extern C c; extern V w; extern const V cw;',
  'extern int S::* pm; extern int (S::*pmf)(); extern E e; extern K k; extern volatile int vi; extern B bi; extern const B cbi; extern M mm; B fB();',
  'int f(); int& fr(); int&& fx(); void fv(); int f1(int); int fc(const int&); int fm(int&&); int fp(const int*); int fd(double, int = 1); int f3(int, ...);',
  'S g(); S& gr(); S&& gx(); const S gc(); int gs(S); int gcs(const S&); int gm(S&&); C hc(C);',
  'int o(int&); long o(const int&); char o(int&&);',
  'int z(int); double z(double);',
  'int y(S&); long y(const S&); char y(S&&);',
  'int (*pf)(int) = nullptr; int (&rf)(int) = f1;',
].join('\n');

const ATOMOS = [
  ...'i ci ri rci rri b ch sh u l fl d p pc cp pp v cv pq a ca pa ra s cs rs rrs ps pcs r c w cw pm pmf e k vi mm bi.b3 bi.u3 bi.k2 bi.b1 bi.l40 bi cbi'.split(
    ' ',
  ),
  ...'0 1 42 1u 2l 3ull 2.5 1.5f 0x1F true nullptr "hola" \'x\' e1 K::k1 S::t &S::n &S::a'.split(' '),
  ...'fB() m1 cbi.b3 fB().b3 std::move(bi).u3'.split(' '),
  ...'f() fr() fx() g() gr() gx() gc() fv() f f1 pf rf S{} S() int() int{}'.split(' '),
];
const TIPOS =
  'int int& int&& const int& const int&& const int double long unsigned bool void S S& S&& const S& const S&& C E K int* const int* void* S* V'
    .replace(/const /gu, 'const_')
    .split(' ')
    .map((tipo) => tipo.replace('_', ' '));

/** Un trozo con su fuerza: 16 es una pieza suelta, 14 lleva un operador delante y 0 es una coma. */
interface Trozo {
  readonly texto: string;
  readonly fuerza: number;
}

const BINARIOS: readonly (readonly [string, number])[] = [
  ['*', 12],
  ['/', 12],
  ['%', 12],
  ['+', 11],
  ['-', 11],
  ['<<', 10],
  ['>>', 10],
  ['<', 8],
  ['>=', 8],
  ['==', 7],
  ['!=', 7],
  ['&', 6],
  ['^', 5],
  ['|', 4],
  ['&&', 3],
  ['||', 2],
  [',', 0],
];

function componer(dados: Dados, reserva: readonly Trozo[]): Trozo {
  const atomo = (): Trozo => ({ texto: dados.uno(ATOMOS), fuerza: 16 });
  const parte = (): Trozo => {
    const suelta = reserva.length === 0 || dados.sale(60) ? atomo() : dados.uno(reserva);
    // `&S::n` va escrito como un átomo, pero lleva un operador delante.
    return suelta.texto.startsWith('&') && suelta.fuerza === 16 ? { ...suelta, fuerza: 14 } : suelta;
  };
  const con = (fuerza: number, { texto, fuerza: suya }: Trozo = parte()): string =>
    suya < fuerza || dados.sale(10) ? `(${texto})` : texto;
  const formas: readonly (() => Trozo)[] = [
    () => ({
      texto: `${dados.uno(['*', '*', '*', '&', '&', '+', '-', '!', '~', '++', '--'])} ${con(14)}`,
      fuerza: 14,
    }),
    () => ({ texto: `${con(15)}${dados.uno(['++', '--'])}`, fuerza: 15 }),
    () => {
      const [signo, fuerza] = dados.uno(BINARIOS);
      return { texto: `${con(fuerza)} ${signo} ${con(fuerza + 1)}`, fuerza };
    },
    () => ({
      texto: `${con(2)} ${dados.uno(['=', '=', '=', '+=', '-=', '*=', '%=', '<<=', '|='])} ${con(1)}`,
      fuerza: 1,
    }),
    () => ({ texto: `${con(2)} ? ${con(1)} : ${con(1)}`, fuerza: 1 }),
    () => ({
      texto: `${dados.uno(['f1', 'fc', 'fm', 'fp', 'fd', 'f3', 'gs', 'gcs', 'gm', 'hc', 'o', 'o', 'o', 'z', 'y', 'y', 'y', 'pf', 'S::est'])}(${con(1)})`,
      fuerza: 15,
    }),
    () => ({ texto: `${dados.uno(['fd', 'f3', 'z', 'o', 'f'])}(${con(1)}, ${con(1)})`, fuerza: 15 }),
    () => ({
      texto: `std::${dados.uno(['move', 'move', 'move', 'as_const', 'forward<int>', 'forward<int&>', 'forward<S>', 'forward<const S&>'])}(${con(1)})`,
      fuerza: 15,
    }),
    () => ({
      texto: `${con(15)}${dados.uno(['.', '.', '->'])}${dados.uno(['n', 'n', 'a', 'm', 't', 'r', 'c', 'met()', 'izq()', 'der()', 'est(1)', 'yo()', 'x', 'b3', 'k2'])}`,
      fuerza: 15,
    }),
    () => ({ texto: `${con(15)}[${con(1)}]`, fuerza: 15 }),
    () => ({ texto: `${con(13)}${dados.uno(['.*', '->*'])}${con(14)}`, fuerza: 13 }),
    () => ({ texto: `(${con(13)}${dados.uno(['.*', '->*'])}pmf)()`, fuerza: 15 }),
    () => ({
      texto: `(${dados.uno(['S()', 'S{}', 'g()'])}${dados.uno(['.*pmf)()', '.*pm)', '.n)'])}`,
      fuerza: 15,
    }),
    () => ({
      texto: `${dados.uno(['static_cast', 'static_cast', 'const_cast'])}<${dados.uno(TIPOS)}>(${con(1)})`,
      fuerza: 15,
    }),
    () => ({ texto: `(${dados.uno(TIPOS)})${con(14)}`, fuerza: 14 }),
    () => ({
      texto: `${dados.uno(['int', 'double', 'S', 'C', 'bool', 'long', 'E'])}(${con(1)})`,
      fuerza: 15,
    }),
    () => ({ texto: `${dados.uno(['int', 'C', 'S', 'V'])}{${con(1)}}`, fuerza: 15 }),
    () => ({ texto: `${dados.uno(['sizeof', 'noexcept'])}(${con(1)})`, fuerza: 14 }),
  ];
  return dados.uno(formas)();
}

export interface Tasada {
  readonly texto: string;
  readonly juicio: Juicio | null;
  readonly fallo: FalloDeExpresion | null;
}

/** Lo que dice el juez de una expresión escrita suelta, con los nombres de la cabecera. */
export function tasar(texto: string): Tasada {
  const analisis = analizar(`${CABECERA}\n(${texto});`, 'cpp');
  const sentencia = analisis.sentencias.at(-1);
  // Los `#include` de la cabecera no se leen, y no cuentan.
  const [error] = analisis.errores.filter(({ desde }) => desde > CABECERA.length);
  if (error !== undefined || sentencia?.clase !== 'expresion' || sentencia.expresion.clase !== 'parentesis') {
    // El analizador no la lee. Si los compiladores sí, el contraste lo enseña.
    const mensaje = error?.mensaje ?? 'No es una expresión.';
    return {
      texto,
      juicio: null,
      fallo: { clase: 'error', mensaje, regla: null, nodo: '', desde: 0, hasta: 0 },
    };
  }
  const { dentro } = sentencia.expresion;
  const { juicios, fallo } = juzgar(dentro, analisis, entender(analisis));
  return { texto, juicio: fallo === null ? (juicios.get(dentro.id) ?? null) : null, fallo };
}

/** Lo mismo para muchas a la vez, que tienen que leerse todas: la cabecera se analiza una sola vez. */
export function tasarJuntas(textos: readonly string[]): readonly (Juicio | null)[] {
  const analisis = analizar(`${CABECERA}\n${textos.map((texto) => `(${texto});`).join('\n')}`, 'cpp');
  const significado = entender(analisis);
  return analisis.sentencias.slice(-textos.length).map((sentencia) => {
    if (sentencia.clase !== 'expresion' || sentencia.expresion.clase !== 'parentesis') return null;
    const { dentro } = sentencia.expresion;
    const { juicios, fallo } = juzgar(dentro, analisis, significado);
    return fallo === null ? (juicios.get(dentro.id) ?? null) : null;
  });
}

/** De cada tres, dos compilan. Las que el juez no sabe tasar no salen. */
export function generar(semilla: number, cuantas: number): readonly Tasada[] {
  const dados = new Dados(semilla);
  const reserva: Trozo[] = [];
  const vistas = new Set<string>();
  const [buenas, malas]: [Tasada[], Tasada[]] = [[], []];
  const deMalas = Math.floor(cuantas / 3);
  while (buenas.length + malas.length < cuantas) {
    const trozo = componer(dados, reserva);
    if (trozo.texto.length > 70 || vistas.has(trozo.texto)) continue;
    vistas.add(trozo.texto);
    const tasada = tasar(trozo.texto);
    if (tasada.juicio !== null) {
      if (buenas.length < cuantas - deMalas) buenas.push(tasada);
      if (trozo.texto.length < 40) reserva.push(trozo);
      if (reserva.length > 600) reserva.splice(dados.entero(0, 599), 1);
    } else if (tasada.fallo?.clase === 'error' && malas.length < deMalas) malas.push(tasada);
  }
  return [...buenas, ...malas];
}

/** Una expresión cualquiera, compile o no. La misma semilla da siempre la misma. */
export function componerExpresion(semilla: number): string {
  const dados = new Dados(semilla);
  const reserva: Trozo[] = [];
  for (let hondo = dados.entero(0, 3); hondo > 0; hondo -= 1) reserva.push(componer(dados, reserva));
  return componer(dados, reserva).texto;
}
