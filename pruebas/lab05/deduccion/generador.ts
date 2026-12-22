/**
 * Líneas al azar en las que hay que deducir algo, para contrastar la mesa con los compiladores.
 *
 * Primero se inventa el tipo del argumento y después se saca de él un molde: se le abren huecos, y a veces se
 * le cambia algo para que deje de encajar. Así compilan muchas, y las que no compilan fallan por una sola cosa.
 * Hay llamadas de uno y de dos argumentos, con paquetes, con varias plantillas entre las que elegir, con
 * condiciones, con el objeto como parámetro, variables con `auto` y clases sin sus argumentos.
 *
 * `escribirCaso` escribe lo que se ve más. `escribirCasoRaro`, lo que hay alrededor: alias, paquetes que no van al
 * final o que se empiezan a mano, `...`, condiciones que nombran los parámetros, listas y varias variables.
 */
import { Dados } from '../categorias/dados.ts';

// ─── Tipos ──────────────────────────────────────────────────────────────────────────────────────

/** Un tipo con sus capas a la vista. Un hueco es una capa más. */
type Arbol =
  | { readonly k: 'base' | 'hueco'; readonly n: string; readonly c: boolean }
  | { readonly k: 'puntero'; readonly a: Arbol; readonly c: boolean }
  | { readonly k: 'referencia'; readonly a: Arbol; readonly v: '&' | '&&' }
  | { readonly k: 'array'; readonly a: Arbol; readonly n: string }
  | { readonly k: 'funcion'; readonly a: Arbol; readonly p: readonly Arbol[] }
  | { readonly k: 'miembro'; readonly a: Arbol; readonly de: string; readonly c: boolean }
  | { readonly k: 'clase'; readonly n: string; readonly args: readonly Arbol[]; readonly c: boolean };

function escribir(tipo: Arbol, nombre = ''): string {
  const pegar = (texto: string) => `${texto}${nombre === '' ? '' : ` ${nombre}`}`;
  const dentro = (signo: string, a: Arbol, c = false) => {
    const suyo = `${signo}${c ? ' const' : ''}${nombre === '' ? '' : ` ${nombre}`}`;
    return escribir(a, a.k === 'array' || a.k === 'funcion' ? `(${suyo})` : suyo);
  };
  switch (tipo.k) {
    case 'base':
    case 'hueco':
      return pegar(`${tipo.c ? 'const ' : ''}${tipo.n}`);
    case 'clase':
      return pegar(`${tipo.c ? 'const ' : ''}${tipo.n}<${tipo.args.map((uno) => escribir(uno)).join(', ')}>`);
    case 'puntero':
      return dentro('*', tipo.a, tipo.c);
    case 'referencia':
      return dentro(tipo.v, tipo.a);
    case 'miembro':
      return dentro(`${tipo.de}::*`, tipo.a, tipo.c);
    case 'array':
      return escribir(tipo.a, `${nombre}[${tipo.n}]`);
    case 'funcion':
      return escribir(tipo.a, `${nombre}(${tipo.p.map((uno) => escribir(uno)).join(', ')})`);
  }
}

const BASES = ['int', 'int', 'char', 'long', 'double', 'bool', 'S', 'E'];

/** Un tipo del que puede haber un objeto. */
function objeto(dados: Dados, hondo: number, dentroDeClase = false): Arbol {
  const c = dados.sale(25);
  if (hondo === 0 || dados.sale(35)) return { k: 'base', n: dados.uno(BASES), c };
  const seguir = () => objeto(dados, hondo - 1);
  switch (
    dados.uno(['puntero', 'puntero', 'puntero', 'array', 'clase', 'clase', 'aFuncion', 'miembro'] as const)
  ) {
    case 'puntero':
      return { k: 'puntero', a: seguir(), c };
    case 'array':
      return dentroDeClase
        ? { k: 'puntero', a: seguir(), c }
        : { k: 'array', a: seguir(), n: String(dados.entero(2, 4)) };
    case 'clase': {
      const arg = () => sinConst(objeto(dados, hondo - 1, true));
      return dados.sale(50)
        ? { k: 'clase', n: 'Vec', args: [arg()], c }
        : { k: 'clase', n: 'Par', args: [arg(), arg()], c };
    }
    case 'aFuncion':
      return { k: 'puntero', a: funcion(dados), c };
    case 'miembro':
      return { k: 'miembro', a: { k: 'base', n: dados.uno(['int', 'double']), c: false }, de: 'S', c };
  }
}

function funcion(dados: Dados): Arbol {
  const suelto = (): Arbol => {
    const base: Arbol = { k: 'base', n: dados.uno(BASES), c: false };
    if (dados.sale(25))
      return { k: 'referencia', a: { ...base, c: dados.sale(50) }, v: dados.uno(['&', '&&']) };
    return dados.sale(25) ? { k: 'puntero', a: { ...base, c: dados.sale(50) }, c: false } : base;
  };
  return { k: 'funcion', a: suelto(), p: Array.from({ length: dados.entero(0, 2) }, suelto) };
}

const sinConst = (tipo: Arbol): Arbol => ('c' in tipo ? { ...tipo, c: false } : tipo);

// ─── Moldes ─────────────────────────────────────────────────────────────────────────────────────

/** Los huecos que ha usado un molde. */
type Usados = Set<string>;

/** Cambia por huecos algunas partes de un tipo. */
function abrir(dados: Dados, tipo: Arbol, usados: Usados, cada: number): Arbol {
  if (tipo.k !== 'referencia' && dados.sale(cada)) {
    const n = dados.uno(['T', 'T', 'U']);
    usados.add(n);
    const suyo = 'c' in tipo && tipo.c;
    return { k: 'hueco', n, c: suyo ? dados.sale(60) : dados.sale(8) };
  }
  const seguir = (a: Arbol) => abrir(dados, a, usados, cada + 12);
  switch (tipo.k) {
    case 'base':
    case 'hueco':
      return tipo;
    case 'array': {
      const conHueco = dados.sale(45);
      if (conHueco) usados.add('N');
      return { ...tipo, a: seguir(tipo.a), n: conHueco ? 'N' : tipo.n };
    }
    case 'clase':
      return { ...tipo, args: tipo.args.map(seguir) };
    case 'funcion':
      return { ...tipo, a: seguir(tipo.a), p: tipo.p.map(seguir) };
    case 'puntero':
    case 'referencia':
    case 'miembro':
      return { ...tipo, a: seguir(tipo.a) };
  }
}

/** Cambia una cosa: un `const`, un número, un signo. */
function estropear(dados: Dados, tipo: Arbol): Arbol {
  const dentro = dados.sale(55);
  switch (tipo.k) {
    case 'base':
      return dados.sale(50) ? { ...tipo, c: !tipo.c } : { ...tipo, n: dados.uno(BASES) };
    case 'hueco':
      return { ...tipo, c: !tipo.c };
    case 'array':
      return dentro ? { ...tipo, a: estropear(dados, tipo.a) } : { ...tipo, n: '5' };
    case 'clase': {
      if (!dentro)
        return dados.sale(50) ? { ...tipo, c: !tipo.c } : { ...tipo, n: 'Vec', args: tipo.args.slice(0, 1) };
      const cual = dados.entero(0, tipo.args.length - 1);
      return { ...tipo, args: tipo.args.map((uno, i) => (i === cual ? estropear(dados, uno) : uno)) };
    }
    case 'funcion':
      return dentro ? { ...tipo, a: estropear(dados, tipo.a) } : { ...tipo, p: tipo.p.slice(1) };
    case 'puntero':
      return dentro
        ? { ...tipo, a: estropear(dados, tipo.a) }
        : dados.sale(50)
          ? { ...tipo, c: !tipo.c }
          : tipo.a;
    case 'referencia':
      return dentro ? { ...tipo, a: estropear(dados, tipo.a) } : { ...tipo, v: tipo.v === '&' ? '&&' : '&' };
    case 'miembro':
      return { ...tipo, c: !tipo.c };
  }
}

// ─── Argumentos ─────────────────────────────────────────────────────────────────────────────────

interface Dado {
  readonly texto: string;
  /** Sin la referencia. */
  readonly tipo: Arbol;
  /** Lo que hay que declarar antes, si es una variable. */
  readonly declara: string | null;
}

const base = (n: string): Arbol => ({ k: 'base', n, c: false });
const LITERALES: readonly (readonly [string, Arbol])[] = [
  ['3', base('int')],
  ['2.5', base('double')],
  ["'x'", base('char')],
  ['true', base('bool')],
  ['7L', base('long')],
  ['"hola"', { k: 'array', a: { k: 'base', n: 'char', c: true }, n: '5' }],
  ['0', base('int')],
  ['nullptr', base('std::nullptr_t')],
  ['E::uno', base('E')],
  ['S{1}', base('S')],
];

function argumento(dados: Dados, numero: string): Dado {
  if (dados.sale(16)) {
    const [texto, tipo] = dados.uno(LITERALES);
    return { texto, tipo, declara: null };
  }
  const nombre = `v${numero}`;
  if (dados.sale(8)) {
    const tipo = funcion(dados);
    return { texto: nombre, tipo, declara: `${escribir(tipo, nombre)};` };
  }
  const tipo = objeto(dados, 3);
  const conReferencia: Arbol = dados.sale(20)
    ? { k: 'referencia', a: tipo, v: dados.uno(['&', '&&']) }
    : tipo;
  const declara = `extern ${escribir(conReferencia, nombre)};`;
  if (dados.sale(14)) return { texto: `std::move(${nombre})`, tipo, declara };
  if (tipo.k !== 'array' && dados.sale(8))
    return { texto: `&${nombre}`, tipo: { k: 'puntero', a: tipo, c: false }, declara };
  return { texto: nombre, tipo, declara };
}

/** El parámetro que se apoyará sobre ese argumento. */
function molde(dados: Dados, { tipo }: Dado, usados: Usados): Arbol {
  const forma = dados.uno(['valor', 'valor', '&', '&', 'const &', '&&', '&&', 'const &&'] as const);
  const enValor = (): Arbol => {
    if (tipo.k === 'array') return dados.sale(90) ? { k: 'puntero', a: tipo.a, c: false } : tipo;
    return tipo.k === 'funcion' ? { k: 'puntero', a: tipo, c: false } : sinConst(tipo);
  };
  let suyo = abrir(dados, forma === 'valor' ? enValor() : tipo, usados, 22);
  if (dados.sale(16)) suyo = estropear(dados, suyo);
  if (forma === 'valor') return suyo;
  const v = forma.endsWith('&&') ? '&&' : '&';
  return { k: 'referencia', a: forma.startsWith('const') ? conConst(suyo) : suyo, v };
}

const conConst = (tipo: Arbol): Arbol =>
  tipo.k === 'array' ? { ...tipo, a: conConst(tipo.a) } : 'c' in tipo ? { ...tipo, c: true } : tipo;

// ─── Casos ──────────────────────────────────────────────────────────────────────────────────────

export const COMUN = [
  '#include <concepts>',
  '#include <initializer_list>',
  '#include <type_traits>',
  '#include <utility>',
  'struct S { int n; }; enum class E { uno, dos };',
  'template <class A> struct Vec { A a; }; template <class A, class B> struct Par { A a; B b; };',
  'template <int N> struct Num { };',
  'template <class A> using Lejos = const A *; template <class A> using Igual = A; template <class A, class B> using Vuelta = Par<B, A>;',
  'template <class... As> using Junta = Par<As...>; template <class A, class B = A *> using Doble = Par<A, B>;',
  'template <class... Ts> struct Dice { static const char *nombre() { return __PRETTY_FUNCTION__; } };',
  'template <class A> concept Pequeno = sizeof(A) <= 4;',
  'template <class A> concept Suma = requires (A a, A b) { { a + b } -> std::same_as<A>; };',
  'template <class A> concept Resta = requires (A a) { a - a; };',
  'template <class A> concept ConPunta = std::is_pointer_v<A> || requires (A a) { a.n; };',
].join('\n');

export interface Caso {
  /** Lo que hay que declarar para la línea, cada cosa en una. */
  readonly cabecera: readonly string[];
  readonly linea: string;
  readonly que: 'llamada' | 'variable' | 'clase';
}

const plantilla = (usados: Usados, antes = ''): string => {
  const huecos = [...usados].toSorted().map((n) => (n === 'N' ? 'int N' : `class ${n}`));
  return huecos.length === 0 ? '' : `template <${antes}${huecos.join(', ')}> `;
};
const dice = (usados: Usados, mas: readonly string[] = []): string =>
  `Dice<${[...mas, ...[...usados].toSorted().map((n) => (n === 'N' ? 'Num<N>' : n))].join(', ')}>`;

const CONCEPTOS = [
  'std::integral',
  'std::floating_point',
  'Suma',
  'Resta',
  'ConPunta',
  'std::equality_comparable',
];

export function escribirCaso(semilla: number): Caso {
  const dados = new Dados(semilla);
  const s = String(semilla);
  const dadosDe = (cuantos: number): readonly Dado[] =>
    Array.from({ length: cuantos }, (_, i) => argumento(dados, `${s}_${i}`));
  const declaran = (lista: readonly Dado[]) =>
    lista.flatMap(({ declara }) => (declara === null ? [] : [declara]));
  const textos = (lista: readonly Dado[]) => lista.map(({ texto }) => texto).join(', ');
  const una = (lista: readonly Dado[], mas: readonly string[] = []): string => {
    let usados: Usados = new Set();
    let parametros: readonly string[] = [];
    // Casi siempre con algún hueco: sin ninguno no hay nada que deducir.
    for (let intento = 0; intento === 0 || (usados.size === 0 && intento < 12); intento += 1) {
      usados = new Set();
      parametros = lista.map((dado) => escribir(molde(dados, dado, usados)));
      if (mas.length > 0 && dados.sale(20)) break;
    }
    if (dados.sale(3)) usados.add('U');
    const condicion = usados.has('T') && dados.sale(12) ? `requires ${dados.uno(CONCEPTOS)}<T> ` : '';
    return `${plantilla(usados)}${condicion}${dice(usados, mas)} f${s}(${parametros.join(', ')});`;
  };
  const cual = dados.entero(1, 100);
  if (cual <= 50) {
    const lista = dadosDe(dados.sale(70) ? 1 : 2);
    return { cabecera: [...declaran(lista), una(lista)], linea: `f${s}(${textos(lista)});`, que: 'llamada' };
  }
  if (cual <= 64) {
    const lista = dadosDe(1);
    const usados: Usados = new Set();
    let patron = escribir(molde(dados, lista[0] ?? argumento(dados, s), usados), `x${s}`);
    // Un solo hueco, y sin nada más por decidir. Si no ha salido así, se prueba con uno de siempre.
    const vale = /^(?:const )?T [^TUN<]*$/u.test(patron);
    if (!vale)
      patron = dados
        .uno(['T x', 'const T x', 'T& x', 'const T& x', 'T&& x', 'T* x', 'const T* x', 'T* const& x'])
        .replace('x', `x${s}`);
    return {
      cabecera: declaran(lista),
      linea: `${patron.replace('T', 'auto')} = ${textos(lista)};`,
      que: 'variable',
    };
  }
  if (cual <= 78) {
    const lista = dadosDe(1);
    const cuantas = dados.entero(2, 3);
    const todas = Array.from({ length: cuantas }, (_, i) => una(lista, [`Num<${i}>`]));
    return { cabecera: [...declaran(lista), ...todas], linea: `f${s}(${textos(lista)});`, que: 'llamada' };
  }
  if (cual <= 88) {
    const lista = dadosDe(dados.entero(0, 3));
    const forma = dados.uno(['Ts', 'Ts&', 'const Ts&', 'Ts&&', 'Ts*']);
    const fija = lista.length > 0 && dados.sale(40);
    const usados: Usados = new Set();
    const primero = fija ? `${escribir(molde(dados, lista[0] ?? argumento(dados, s), usados))}, ` : '';
    const huecos = [
      ...[...usados].toSorted().map((n) => (n === 'N' ? 'int N' : `class ${n}`)),
      'class... Ts',
    ];
    const devuelve = `Dice<${[...[...usados].toSorted().map((n) => (n === 'N' ? 'Num<N>' : n)), 'Ts...'].join(', ')}>`;
    return {
      cabecera: [
        ...declaran(lista),
        `template <${huecos.join(', ')}> ${devuelve} f${s}(${primero}${forma}... xs);`,
      ],
      linea: `f${s}(${textos(lista)});`,
      que: 'llamada',
    };
  }
  if (cual <= 93) {
    const forma = dados.uno(['Yo&& yo', 'Yo& yo', 'const Yo& yo', 'Yo yo']);
    const llama = dados.uno([
      `m${s}.f()`,
      `cm${s}.f()`,
      `std::move(m${s}).f()`,
      `M${s}{}.f()`,
      `pm${s}->f()`,
    ]);
    return {
      cabecera: [
        `struct M${s} { template <class Yo> Dice<Yo> f(this ${forma}); }; extern M${s} m${s}; extern const M${s} cm${s}; extern const M${s} *pm${s};`,
      ],
      linea: `${llama};`,
      que: 'llamada',
    };
  }
  const lista = dadosDe(1);
  const [dado = argumento(dados, s)] = lista;
  const conNombre = (tipo: Arbol) => escribir(tipo).replaceAll('U', 'T');
  const constructores = Array.from({ length: dados.entero(1, 2) }, () => {
    const usados: Usados = new Set();
    const suyo = molde(dados, dado, usados);
    return usados.has('N') ? 'T' : conNombre(suyo);
  });
  const guia = dados.sale(35)
    ? [
        ` template <class T> K${s}(${dados.uno(['T*', 'const T&', 'T', 'Vec<T>'])}) -> K${s}<${dados.uno(['T', 'T*', 'S'])}>;`,
      ]
    : [];
  return {
    cabecera: [
      ...declaran(lista),
      `template <class T> struct K${s} { ${[...new Set(constructores)].map((uno) => `K${s}(${uno});`).join(' ')} };${guia.join('')}`,
    ],
    linea: `K${s} k${s}(${textos(lista)});`,
    que: 'clase',
  };
}

// ─── Lo que se ve menos ─────────────────────────────────────────────────────────────────────────

const PATRONES = [
  'Lejos<T> x',
  'const Lejos<T> &x',
  'Igual<T> x',
  'Igual<T> &x',
  'Igual<T &&> x',
  'const Igual<T> &x',
  'Igual<T *> x',
  'Vec<Igual<T>> x',
  'Lejos<Igual<T>> x',
  'Vuelta<T, U> x',
  'const Vuelta<T, int> &x',
  'Junta<T, U> x',
  'Doble<T> x',
  'Doble<T, U> x',
  'std::type_identity_t<T> x',
  'Vec<std::type_identity_t<T>> x',
];
const DE_ALIAS = [
  'const int *',
  'int *',
  'const char *',
  'Vec<int>',
  'Vec<long>',
  'Par<int, char>',
  'Par<char, int>',
  'Par<int, int *>',
  'const Par<long, long *>',
  'int',
  'const double',
  'S',
];
const DE_SIEMPRE = ['int', 'int', 'char', 'long', 'double', 'const int', 'int *', 'const int *', 'S', 'bool'];
const FORMAS = ['Ts', 'Ts', 'Ts &', 'const Ts &', 'Ts &&', 'Ts *'];
const CON_EL_PARAMETRO = [
  'requires { x + 1; }',
  'requires { x.n; }',
  'requires { *x; }',
  'requires { { x + x } -> std::same_as<T>; }',
  'requires { { *x } -> std::same_as<int &>; }',
  'requires (T y) { y + x; }',
  '(!requires { x + 1; })',
  '(!requires { *x; })',
  '(requires { *x; } || requires { x.n; })',
  '(sizeof(x) > 4)',
  'std::is_same_v<decltype(x), int>',
  'std::is_same_v<decltype(x), const int &>',
  'std::is_same_v<decltype((x)), int &>',
  'std::integral<decltype(x + x)>',
  '(!std::integral<T> && sizeof(T) >= 4)',
];

interface Variable {
  readonly nombre: string;
  readonly declara: string;
}

/** Declara una variable de uno de esos tipos. */
const variable = (dados: Dados, numero: string, tipos: readonly string[]): Variable => {
  const nombre = `v${numero}`;
  return { nombre, declara: `extern ${dados.uno(tipos)} ${nombre};` };
};

const RAROS = [
  'alias',
  'paquetes',
  'paquetes',
  'medio',
  'puntos',
  'condicion',
  'lista',
  'variables',
] as const;

export function escribirCasoRaro(semilla: number): Caso {
  const dados = new Dados(semilla);
  const s = String(semilla);
  const variables = (cuantas: number, tipos = DE_SIEMPRE): readonly Variable[] =>
    Array.from({ length: cuantas }, (_, i) => variable(dados, `${s}_${i}`, tipos));
  const textos = (lista: readonly Variable[]) =>
    lista.map(({ nombre }) => (dados.sale(12) ? dados.uno(['3', '2.5', "'x'", '7L']) : nombre)).join(', ');
  const con = (lista: readonly Variable[], plantillas: readonly string[], linea: string): Caso => ({
    cabecera: [...lista.map(({ declara }) => declara), ...plantillas],
    linea,
    que: 'llamada',
  });
  const f = `f${s}`;
  switch (dados.uno(RAROS)) {
    case 'alias': {
      const lista = variables(1, DE_ALIAS);
      const patrones = dados.sale(35) ? [dados.uno(PATRONES), dados.uno(PATRONES)] : [dados.uno(PATRONES)];
      const una = (patron: string, cual: number): string => {
        const conU = /\bU\b/u.test(patron);
        return `template <class T${conU ? ', class U' : ''}> Dice<Num<${cual}>, T${conU ? ', U' : ''}> ${f}(${patron});`;
      };
      const escrito = dados.sale(15) ? `<${dados.uno(['int', 'char'])}>` : '';
      return con(lista, [...new Set(patrones)].map(una), `${f}${escrito}(${textos(lista)});`);
    }
    case 'paquetes': {
      const lista = variables(dados.entero(0, 3));
      const una = (_: unknown, cual: number): string => {
        const fijos = ['T', 'U'].slice(0, dados.entero(0, 2));
        const conPaquete = fijos.length === 0 || dados.sale(75);
        const parametros = [
          ...fijos.map((n) => `${dados.uno([n, n, `${n} *`, `const ${n} &`, `${n} &&`])} ${n.toLowerCase()}`),
          ...(conPaquete ? [`${dados.uno(FORMAS)}... xs`] : []),
        ];
        const huecos = [...fijos.map((n) => `class ${n}`), ...(conPaquete ? ['class... Ts'] : [])];
        const dicho = [`Num<${cual}>`, ...fijos, ...(conPaquete ? ['Ts...'] : [])];
        return `template <${huecos.join(', ')}> Dice<${dicho.join(', ')}> ${f}(${parametros.join(', ')});`;
      };
      const escritos = Array.from({ length: dados.sale(30) ? dados.entero(1, 3) : 0 }, () =>
        dados.uno(['int', 'double', 'long', 'const int *']),
      );
      const escrito = escritos.length === 0 ? '' : `<${escritos.join(', ')}>`;
      return con(lista, Array.from({ length: dados.entero(1, 3) }, una), `${f}${escrito}(${textos(lista)});`);
    }
    case 'medio': {
      const lista = variables(dados.entero(1, 3));
      const [ultimo, hueco] = dados.uno([
        ['int y', ''],
        ['double y', ''],
        ['U y', 'class U, '],
        ['U *y', 'class U, '],
      ] as const);
      const antes = dados.sale(30) ? 'T x, ' : '';
      const huecos = `${antes === '' ? '' : 'class T, '}${hueco}class... Ts`;
      const dicho = [antes === '' ? '' : 'T', hueco === '' ? '' : 'U', 'Ts...'].filter((uno) => uno !== '');
      const escrito = dados.sale(35)
        ? `<${dados.uno(['int', 'char', 'int, int', 'int, double', 'int, char, long'])}>`
        : '';
      return con(
        lista,
        [
          `template <${huecos}> Dice<${dicho.join(', ')}> ${f}(${antes}${dados.uno(FORMAS)}... xs, ${ultimo});`,
        ],
        `${f}${escrito}(${textos(lista)});`,
      );
    }
    case 'puntos': {
      const lista = variables(dados.entero(1, 2));
      const de = (cual: number, parametros: string): string =>
        parametros.includes('T')
          ? `template <class T> Dice<Num<${cual}>, T> ${f}(${parametros});`
          : `Dice<Num<${cual}>> ${f}(${parametros});`;
      const parametros = [
        dados.uno(['...', 'T x, ...', 'int x, ...']),
        dados.uno(['T x', 'T *x', 'const T &x', 'T x, T y', 'T x, int y', 'double x', 'T x, double y']),
      ];
      return con(
        lista,
        parametros.map((uno, cual) => de(cual, uno)),
        `${f}(${textos(lista)});`,
      );
    }
    case 'condicion': {
      const lista = variables(1);
      const patron = dados.uno(['T x', 'T x', 'T &x', 'const T &x', 'T *x', 'T &&x']);
      return con(
        lista,
        [`template <class T> Dice<T> ${f}(${patron}) requires ${dados.uno(CON_EL_PARAMETRO)};`],
        `${f}(${textos(lista)});`,
      );
    }
    case 'lista': {
      const elemento = (): string => dados.uno(['1', '2', '2.5', "'a'", '3L', '4', '5']);
      const lista = (cuantos: number): string => `{${Array.from({ length: cuantos }, elemento).join(', ')}}`;
      const [parametro, dentro] = dados.uno([
        ['std::initializer_list<T> x', false],
        ['std::initializer_list<const T *> x', false],
        ['const T (&x)[N]', false],
        ['T (&&x)[N]', false],
        ['const T (&x)[2]', false],
        ['std::initializer_list<std::initializer_list<T>> x', true],
        ['const T (&x)[N][2]', true],
        ['T x', false],
      ] as const);
      const conN = parametro.includes('N');
      const dado = dentro
        ? `{${Array.from({ length: dados.entero(1, 2) }, () => lista(dados.entero(1, 2))).join(', ')}}`
        : lista(dados.entero(1, 3));
      const [otro, suyo] = dados.sale(35) ? [', T y', `, ${elemento()}`] : ['', ''];
      return con(
        [],
        [
          `template <class T${conN ? ', int N' : ''}> Dice<T${conN ? ', Num<N>' : ''}> ${f}(${parametro}${otro});`,
        ],
        `${f}(${dado}${suyo});`,
      );
    }
    case 'variables': {
      const lista = variables(2, DE_SIEMPRE);
      const uno = ({ nombre }: Variable, cual: number): string =>
        `${dados.uno(['', '', '&', '*', '&&', '*const '])}x${s}${cual === 0 ? '' : `_${cual}`} = ${dados.sale(15) ? dados.uno(['3', '2.5', '{1, 2}', '{3}']) : nombre}`;
      return {
        cabecera: lista.map(({ declara }) => declara),
        linea: `${dados.sale(25) ? 'const ' : ''}auto ${lista.map(uno).join(', ')};`,
        que: 'variable',
      };
    }
  }
}
