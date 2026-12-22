/**
 * La misma función en seis versiones. Es el código que se enseña y también el que se compila en el
 * contraste, letra por letra: `programaDe` devuelve el archivo entero.
 */
import { pedidas } from './tipos.ts';
import type { Configuracion, Lenguaje, NombreDeTipo, Operacion, Peticion } from './tipos.ts';

export interface LineaDeCodigo {
  readonly texto: string;
  /** Lo que le hace falta a `T` para que esta línea tenga sentido. */
  readonly usa: Operacion | null;
}

interface Version {
  /** Lo que va antes de la función: los tipos y las restricciones. */
  readonly antes: string;
  readonly cabecera: (pide: readonly Operacion[]) => readonly string[];
  readonly cuerpo: readonly [comparar: string, alReves: string, mostrar: string, devolver: string];
  /** Python no cierra la función con nada. */
  readonly cierre: string | null;
  readonly llamada: (tipo: string, uno: number, otro: number) => string;
  /** El archivo entero, con la llamada o sin ella. */
  readonly archivo: (antes: string, funcion: string, llamada: string | null) => string;
}

const cppAntes = `#include <concepts>
#include <cstdio>

struct Moneda {
    int n;
    bool operator>(const Moneda& otra) const { return n > otra.n; }
    void mostrar() const { std::printf("%d\\n", n); }
};
struct Sello {
    int n;
    bool operator>(const Sello& otro) const { return n > otro.n; }
    void mostrar() const { std::printf("%d\\n", n); }
};
struct Carta {
    int n;
    bool operator>(const Carta& otra) const { return n > otra.n; }
};
struct Punto {
    int n;
};
`;

const conceptos = `
template <typename T>
concept Comparable = requires(const T a, const T b) { { a > b } -> std::convertible_to<bool>; };
template <typename T>
concept Mostrable = requires(const T a) { a.mostrar(); };
`;

const cpp: Version = {
  antes: cppAntes,
  cabecera: () => ['template <typename T>', 'T mayor(T a, T b) {'],
  cuerpo: ['if (a > b) return a;', 'if (b > a) return b;', 'a.mostrar();', 'return a;'],
  cierre: '}',
  llamada: (tipo, uno, otro) => `mayor(${tipo}{${uno}}, ${tipo}{${otro}})`,
  archivo: (antes, funcion, llamada) =>
    `${antes}\n${funcion}\n\nint main() {\n${llamada === null ? '' : `    std::printf("%d\\n", ${llamada}.n);\n`}}\n`,
};

const enCpp = (pide: readonly Operacion[]): string => {
  const [una, otra] = pide.map((operacion) => (operacion === 'comparar' ? 'Comparable' : 'Mostrable'));
  if (una === undefined) return 'template <typename T>';
  return otra === undefined
    ? `template <${una} T>`
    : `template <typename T> requires ${una}<T> && ${otra}<T>`;
};

/** Lo que se pide a `T`, escrito a la manera de cada lenguaje. */
const conLimites = (
  pide: readonly Operacion[],
  delante: string,
  nombres: Readonly<Record<Operacion, string>>,
  entre: string,
): string => (pide.length === 0 ? '' : `${delante}${pide.map((una) => nombres[una]).join(entre)}`);

const VERSIONES: Readonly<Record<Lenguaje, Version>> = {
  cpp,
  conceptos: {
    ...cpp,
    antes: cppAntes + conceptos,
    cabecera: (pide) => [enCpp(pide), 'T mayor(T a, T b) {'],
  },
  rust: {
    antes: `#![allow(dead_code)]

trait Mostrable { fn mostrar(&self); }

#[derive(PartialEq, PartialOrd)]
struct Moneda { n: i32 }
impl Mostrable for Moneda { fn mostrar(&self) { println!("{}", self.n); } }

#[derive(PartialEq, PartialOrd)]
struct Sello { n: i32 }
impl Sello { fn mostrar(&self) { println!("{}", self.n); } }

#[derive(PartialEq, PartialOrd)]
struct Carta { n: i32 }

struct Punto { n: i32 }
`,
    cabecera: (pide) => [
      `fn mayor<T${conLimites(pide, ': ', { comparar: 'PartialOrd', mostrar: 'Mostrable' }, ' + ')}>(a: T, b: T) -> T {`,
    ],
    cuerpo: ['if a > b { return a; }', 'if b > a { return b; }', 'a.mostrar();', 'a'],
    cierre: '}',
    llamada: (tipo, uno, otro) => `mayor(${tipo} { n: ${uno} }, ${tipo} { n: ${otro} })`,
    archivo: (antes, funcion, llamada) =>
      `${antes}\n${funcion}\n\nfn main() {\n${llamada === null ? '' : `    println!("{}", ${llamada}.n);\n`}}\n`,
  },
  java: {
    antes: `interface Mostrable { void mostrar(); }

record Moneda(int n) implements Comparable<Moneda>, Mostrable {
    public int compareTo(Moneda otra) { return Integer.compare(n, otra.n); }
    public void mostrar() { System.out.println(n); }
}
record Sello(int n) implements Comparable<Sello> {
    public int compareTo(Sello otro) { return Integer.compare(n, otro.n); }
    public void mostrar() { System.out.println(n); }
}
record Carta(int n) implements Comparable<Carta> {
    public int compareTo(Carta otra) { return Integer.compare(n, otra.n); }
}
record Punto(int n) {}
`,
    cabecera: (pide) => [
      `static <T${conLimites(pide, ' extends ', { comparar: 'Comparable<T>', mostrar: 'Mostrable' }, ' & ')}> T mayor(T a, T b) {`,
    ],
    cuerpo: [
      'if (a.compareTo(b) > 0) return a;',
      'if (b.compareTo(a) > 0) return b;',
      'a.mostrar();',
      'return a;',
    ],
    cierre: '}',
    llamada: (tipo, uno, otro) => `mayor(new ${tipo}(${uno}), new ${tipo}(${otro}))`,
    archivo: (antes, funcion, llamada) =>
      `${antes}\nclass Caso {\n${funcion}\n\npublic static void main(String[] args) {\n${llamada === null ? '' : `    System.out.println(${llamada}.n());\n`}}\n}\n`,
  },
  typescript: {
    antes: `interface Comparable<T> { comparar(otro: T): number }
interface Mostrable { mostrar(): void }

class Moneda {
    n: number;
    constructor(n: number) { this.n = n; }
    comparar(otra: Moneda): number { return this.n - otra.n; }
    mostrar(): void { console.log(this.n); }
}
class Sello {
    n: number;
    constructor(n: number) { this.n = n; }
    comparar(otro: Sello): number { return this.n - otro.n; }
    mostrar(): void { console.log(this.n); }
}
class Carta {
    n: number;
    constructor(n: number) { this.n = n; }
    comparar(otra: Carta): number { return this.n - otra.n; }
}
class Punto {
    n: number;
    constructor(n: number) { this.n = n; }
}
`,
    cabecera: (pide) => [
      `function mayor<T${conLimites(pide, ' extends ', { comparar: 'Comparable<T>', mostrar: 'Mostrable' }, ' & ')}>(a: T, b: T): T {`,
    ],
    cuerpo: [
      'if (a.comparar(b) > 0) return a;',
      'if (b.comparar(a) > 0) return b;',
      'a.mostrar();',
      'return a;',
    ],
    cierre: '}',
    llamada: (tipo, uno, otro) => `mayor(new ${tipo}(${uno}), new ${tipo}(${otro}))`,
    archivo: (antes, funcion, llamada) =>
      `${antes}\n${funcion}\n\n${llamada === null ? '' : `console.log(${llamada}.n);\n`}export {};\n`,
  },
  python: {
    antes: `from dataclasses import dataclass

@dataclass(order=True)
class Moneda:
    n: int
    def mostrar(self): print(self.n)

@dataclass(order=True)
class Sello:
    n: int
    def mostrar(self): print(self.n)

@dataclass(order=True)
class Carta:
    n: int

@dataclass
class Punto:
    n: int
`,
    cabecera: () => ['def mayor(a, b):'],
    cuerpo: ['if a > b: return a', 'if b > a: return b', 'a.mostrar()', 'return a'],
    cierre: null,
    llamada: (tipo, uno, otro) => `mayor(${tipo}(${uno}), ${tipo}(${otro}))`,
    archivo: (antes, funcion, llamada) =>
      `${antes}\n${funcion}\n\n${llamada === null ? '' : `print(${llamada}.n)\n`}`,
  },
};

const NOMBRES_DE_TIPO: Readonly<Record<NombreDeTipo, string>> = {
  moneda: 'Moneda',
  sello: 'Sello',
  carta: 'Carta',
  punto: 'Punto',
};
export const nombreDeTipo = (tipo: NombreDeTipo): string => NOMBRES_DE_TIPO[tipo];

/** Los números que lleva cada argumento. El segundo gana, salvo si empatan. */
export const valoresDe = (empatan: boolean): readonly [number, number] => (empatan ? [7, 7] : [7, 9]);

/** La función, línea a línea y con el sangrado que lleva en el archivo. */
export function funcionDe(lenguaje: Lenguaje, pide: Peticion): readonly LineaDeCodigo[] {
  const { cabecera, cuerpo, cierre } = VERSIONES[lenguaje];
  const [comparar, alReves, mostrar, devolver] = cuerpo;
  const suelta = (texto: string): LineaDeCodigo => ({ texto, usa: null });
  return [
    ...cabecera(pedidas(pide)).map(suelta),
    { texto: `    ${comparar}`, usa: 'comparar' },
    { texto: `    ${alReves}`, usa: 'comparar' },
    { texto: `    ${mostrar}`, usa: 'mostrar' },
    suelta(`    ${devolver}`),
    ...(cierre === null ? [] : [suelta(cierre)]),
  ];
}

export function llamadaDe(lenguaje: Lenguaje, { tipo, empatan }: Omit<Configuracion, 'pide'>): string {
  return VERSIONES[lenguaje].llamada(nombreDeTipo(tipo), ...valoresDe(empatan));
}

/** El archivo que se compila: con la función sola o con la llamada. */
export function programaDe(lenguaje: Lenguaje, configuracion: Configuracion, conLlamada: boolean): string {
  const { antes, archivo } = VERSIONES[lenguaje];
  const funcion = funcionDe(lenguaje, configuracion.pide)
    .map(({ texto }) => texto)
    .join('\n');
  return archivo(antes, funcion, conLlamada ? llamadaDe(lenguaje, configuracion) : null);
}
