/**
 * Líneas al azar en las que hay que deducir algo, para contrastar la mesa con los compiladores.
 *
 * Primero se inventa el tipo del argumento y después se saca de él un molde: se le abren huecos, y a veces se
 * le cambia algo para que deje de encajar. Así compilan muchas, y las que no compilan fallan por una sola cosa.
 * Hay llamadas de uno y de dos argumentos, con paquetes, con varias plantillas entre las que elegir, con
 * condiciones, con el objeto como parámetro, variables con `auto` y clases sin sus argumentos.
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
