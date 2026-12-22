/**
 * Programas de Rust al azar, con los tipos bien puestos y los préstamos como caigan.
 *
 * Quien los escribe lleva la cuenta de las variables y de sus tipos, porque `rustc` no llega a mirar los préstamos de
 * un programa cuyos tipos no casan. Lo que no mira es si una variable se ha movido, si está prestada o si vive
 * bastante: ahí están los errores que se quieren comparar.
 */

/** Las estructuras y funciones que usan todos. */
export const PRELUDIO = `struct P { x: i32, s: String, t: String }
struct R<'a> { r: &'a i32, n: i32 }
struct M<'a> { m: &'a mut Vec<i32> }
fn come(s: String) {}
fn cambia(v: &mut Vec<i32>, n: usize) {}
fn dos(a: &mut i32, b: &mut i32) {}
fn mira(a: &i32, b: &i32) {}
fn primero(v: &Vec<i32>) -> &i32 { &v[0] }
fn hueco(v: &mut Vec<i32>) -> &mut i32 { &mut v[0] }
fn elige<'a>(a: &'a i32, b: &'a i32) -> &'a i32 { if *a > *b { return a; } b }
fn uno<'a, 'b>(a: &'a i32, b: &'b i32) -> &'a i32 { a }
fn guarda<'a>(v: &mut Vec<&'a i32>, r: &'a i32) { v.push(r); }
`;

type Tipo =
  | 'i32'
  | 'String'
  | 'Vec<i32>'
  | 'P'
  | 'Box<i32>'
  | 'R'
  | 'M'
  | 'Vec<&i32>'
  | `&${'i32' | 'String' | 'Vec<i32>' | 'P'}`
  | `&mut ${'i32' | 'String' | 'Vec<i32>' | 'P'}`;

const PROPIOS = ['i32', 'String', 'Vec<i32>', 'P'] as const;
const TIPOS: readonly Tipo[] = [
  ...PROPIOS,
  'Box<i32>',
  'R',
  'M',
  'Vec<&i32>',
  ...PROPIOS.map((tipo): Tipo => `&${tipo}`),
  ...PROPIOS.map((tipo): Tipo => `&mut ${tipo}`),
];

interface Variable {
  readonly nombre: string;
  readonly tipo: Tipo;
}

/** Azar repetible (mulberry32). */
export function azarDe(semilla: number): () => number {
  let estado = semilla >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let mezcla = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    mezcla = (mezcla + Math.imul(mezcla ^ (mezcla >>> 7), 61 | mezcla)) ^ mezcla;
    return ((mezcla ^ (mezcla >>> 14)) >>> 0) / 4294967296;
  };
}

class Escritor {
  private readonly azar: () => number;
  private readonly lineas: string[] = [];
  private readonly ambitos: Variable[][] = [[]];
  private cuantas = 0;
  private hondura = 1;
  private vueltas = 0;
  private readonly devuelve: Tipo | null;
  private readonly cuidado: boolean;

  constructor(azar: () => number, parametros: readonly Variable[], devuelve: Tipo | null, cuidado: boolean) {
    this.azar = azar;
    this.cuidado = cuidado;
    this.ambitos = [[...parametros]];
    this.devuelve = devuelve;
  }

  private uno<T>(entre: readonly T[]): T {
    const cual = entre[Math.floor(this.azar() * entre.length)];
    if (cual === undefined) throw new Error('no hay de dónde elegir');
    return cual;
  }
  private veces(probabilidad: number): boolean {
    return this.azar() < probabilidad;
  }
  private de(tipo: Tipo): readonly string[] {
    // Las últimas salen más: los programas de verdad usan lo que acaban de declarar.
    const todas = this.ambitos.flat().filter((variable) => variable.tipo === tipo);
    return [...todas, ...todas.slice(-2)].map(({ nombre }) => nombre);
  }
  private escribe(linea: string): void {
    this.lineas.push('    '.repeat(this.hondura) + linea);
  }
  private nueva(tipo: Tipo): string {
    this.cuantas += 1;
    const nombre = `x${this.cuantas}`;
    this.ambitos.at(-1)?.push({ nombre, tipo });
    return nombre;
  }

  /** Sitios de un tipo propio: variables, campos, elementos y lo que hay detrás de los punteros. */
  private lugares(tipo: (typeof PROPIOS)[number]): readonly string[] {
    const sueltos = [
      ...this.de(tipo),
      ...[...this.de(`&${tipo}`), ...this.de(`&mut ${tipo}`)].map((r) => `*${r}`),
    ];
    const conP = [...this.de('P'), ...this.de('&P'), ...this.de('&mut P')];
    if (tipo === 'i32')
      return [
        ...sueltos,
        ...conP.map((p) => `${p}.x`),
        ...[...this.de('Vec<i32>'), ...this.de('&Vec<i32>'), ...this.de('&mut Vec<i32>')].map(
          (v) => `${v}[0]`,
        ),
        ...this.de('Box<i32>').map((b) => `*${b}`),
        ...this.de('R').map((r) => `*${r}.r`),
        ...this.de('R').map((r) => `${r}.n`),
        ...this.de('M').map((m) => `${m}.m[0]`),
        ...this.de('Vec<&i32>').map((v) => `*${v}[0]`),
      ];
    if (tipo === 'String') return [...sueltos, ...conP.flatMap((p) => [`${p}.s`, `${p}.t`])];
    if (tipo === 'Vec<i32>') return [...sueltos, ...this.de('M').map((m) => `*${m}.m`)];
    return sueltos;
  }

  private valor(tipo: Tipo, hondo = 0): string {
    const variables = this.de(tipo);
    if (variables.length > 0 && this.veces(tipo.startsWith('&') || tipo === 'R' || tipo === 'M' ? 0.35 : 0.3))
      return this.uno(variables);
    const recien = hondo > 1;
    switch (tipo) {
      case 'i32': {
        const lugares = this.lugares('i32');
        if (lugares.length === 0 || recien || this.veces(0.35)) return String(Math.floor(this.azar() * 9));
        return this.veces(0.3) ? `${this.uno(lugares)} + ${this.uno(lugares)}` : this.uno(lugares);
      }
      case 'String': {
        const lugares = this.lugares('String');
        if (lugares.length === 0 || recien || this.veces(0.5)) return 'String::from("a")';
        const lugar = this.uno(lugares);
        return this.veces(0.4) ? `${lugar.startsWith('*') ? `(${lugar})` : lugar}.clone()` : lugar;
      }
      case 'Vec<i32>':
        return `vec![${this.valor('i32', hondo + 1)}, 2]`;
      case 'P':
        return `P { x: ${this.valor('i32', hondo + 1)}, s: ${this.valor('String', hondo + 1)}, t: String::from("t") }`;
      case 'Box<i32>':
        return `Box::new(${this.valor('i32', hondo + 1)})`;
      case 'R':
        return `R { r: ${this.valor('&i32', hondo + 1)}, n: ${this.valor('i32', hondo + 1)} }`;
      case 'M':
        return `M { m: ${this.valor('&mut Vec<i32>', hondo + 1)} }`;
      case 'Vec<&i32>':
        return `vec![${this.valor('&i32', hondo + 1)}]`;
      case '&i32':
      case '&String':
      case '&Vec<i32>':
      case '&P':
      case '&mut i32':
      case '&mut String':
      case '&mut Vec<i32>':
      case '&mut P': {
        const exclusiva = tipo.startsWith('&mut ');
        const de = PROPIOS.find((propio) => tipo.endsWith(propio)) ?? 'i32';
        const signo = exclusiva ? '&mut ' : '&';
        if (de === 'i32' && this.veces(0.35)) {
          if (exclusiva) return `hueco(${this.valor('&mut Vec<i32>', hondo + 1)})`;
          const eleccion = this.uno(['primero', 'elige', 'uno'] as const);
          if (eleccion === 'primero') return `primero(${this.valor('&Vec<i32>', hondo + 1)})`;
          if (!recien)
            return `${eleccion}(${this.valor('&i32', hondo + 1)}, ${this.valor('&i32', hondo + 1)})`;
        }
        const lugares = this.lugares(de);
        if (lugares.length > 0 && !this.veces(0.08)) return `${signo}${this.uno(lugares)}`;
        // Un temporal: a veces es justo lo que se quiere mirar.
        if (de === 'i32')
          return exclusiva || this.veces(0.5) ? `${signo}(1 + ${this.uno([...this.de('i32'), '1'])})` : '&7';
        return `${signo}${{ String: 'String::from("z")', 'Vec<i32>': 'vec![1, 2]', P: 'P { x: 1, s: String::from("s"), t: String::from("t") }' }[de]}`;
      }
    }
  }

  private condicion(): string {
    const vectores = [...this.de('Vec<i32>'), ...this.de('&Vec<i32>'), ...this.de('&mut Vec<i32>')];
    if (vectores.length > 0 && this.veces(0.3)) return `${this.uno(vectores)}.len() > 1`;
    return `${this.valor('i32', 1)} ${this.uno(['<', '==', '>'])} ${this.valor('i32', 2)}`;
  }

  private bloque(cuantas: number): void {
    this.ambitos.push([]);
    this.hondura += 1;
    for (let lugar = 0; lugar < cuantas; lugar++) this.sentencia();
    this.hondura -= 1;
    this.ambitos.pop();
  }

  private sentencia(): void {
    const caso = this.azar();
    if (caso < 0.34) this.declara();
    else if (caso < 0.46) this.asigna();
    else if (caso < 0.62) this.muta();
    else if (caso < 0.78) this.lee();
    else if (caso < 0.84) this.gasta();
    else if (this.hondura > 3) this.lee();
    else if (caso < 0.88) {
      this.escribe('{');
      this.bloque(2 + Math.floor(this.azar() * 2));
      this.escribe('}');
    } else if (caso < 0.94) {
      this.escribe(`if ${this.condicion()} {`);
      this.bloque(1 + Math.floor(this.azar() * 2));
      if (this.veces(0.4)) {
        this.escribe('} else {');
        this.bloque(1 + Math.floor(this.azar() * 2));
      }
      this.escribe('}');
    } else if (caso < 0.98) {
      this.escribe(this.veces(0.7) ? `while ${this.condicion()} {` : 'loop {');
      this.vueltas += 1;
      this.bloque(2 + Math.floor(this.azar() * 2));
      this.vueltas -= 1;
      this.hondura += 1;
      this.escribe(`if ${this.condicion()} { ${this.uno(['break', 'break', 'continue'])}; }`);
      this.escribe('break;');
      this.hondura -= 1;
      this.escribe('}');
    } else if (this.vueltas > 0) {
      this.escribe(`if ${this.condicion()} { ${this.uno(['break', 'continue'])}; }`);
    } else {
      this.escribe(
        `if ${this.condicion()} { return${this.devuelve === null ? '' : ` ${this.valor(this.devuelve)}`}; }`,
      );
    }
  }

  private declara(): void {
    const tipo = this.uno(TIPOS);
    const cambia = this.veces(this.cuidado ? 0.98 : 0.75) ? 'mut ' : '';
    if (this.veces(this.cuidado ? 0.02 : 0.1)) {
      this.escribe(`let ${cambia}${this.nueva(tipo)}: ${tipo};`);
      return;
    }
    const valor = this.valor(tipo);
    const escrito = this.veces(0.25) ? `: ${tipo}` : '';
    this.escribe(`let ${cambia}${this.nueva(tipo)}${escrito} = ${valor};`);
  }

  private asigna(): void {
    const variables = this.ambitos.flat();
    if (variables.length === 0 || this.veces(0.3)) {
      const de = this.uno(['i32', 'String'] as const);
      const lugares = this.lugares(de);
      if (lugares.length === 0) return;
      const lugar = this.uno(lugares);
      this.escribe(de === 'i32' && this.veces(0.4) ? `${lugar} += 1;` : `${lugar} = ${this.valor(de)};`);
      return;
    }
    const { nombre, tipo } = this.uno(variables);
    this.escribe(`${nombre} = ${this.valor(tipo)};`);
  }

  private muta(): void {
    const vectores = [
      ...this.de('Vec<i32>'),
      ...this.de('&mut Vec<i32>'),
      ...this.de('M').map((m) => `${m}.m`),
      ...(this.veces(0.1) ? this.de('&Vec<i32>') : []),
    ];
    const cadenas = [...this.de('String'), ...this.de('&mut String'), ...this.de('P').map((p) => `${p}.s`)];
    const listas = this.de('Vec<&i32>');
    const caso = this.azar();
    if (listas.length > 0 && caso < 0.25)
      this.escribe(
        this.veces(0.5)
          ? `${this.uno(listas)}.push(${this.valor('&i32')});`
          : `guarda(&mut ${this.uno(listas)}, ${this.valor('&i32')});`,
      );
    else if (vectores.length > 0 && caso < 0.6)
      this.escribe(`${this.uno(vectores)}.push(${this.valor('i32')});`);
    else if (vectores.length > 0 && caso < 0.7)
      this.escribe(`cambia(${this.valor('&mut Vec<i32>')}, ${this.uno(vectores)}.len());`);
    else if (cadenas.length > 0) this.escribe(`${this.uno(cadenas)}.push_str("b");`);
    else this.escribe(`dos(${this.valor('&mut i32')}, ${this.valor('&mut i32')});`);
  }

  private lee(): void {
    const legibles = [
      ...this.lugares('i32'),
      ...this.lugares('String'),
      ...this.de('&i32'),
      ...this.de('&mut i32'),
      ...this.de('&String'),
      ...this.de('&mut String'),
      ...[...this.de('Vec<i32>'), ...this.de('Vec<&i32>'), ...this.de('&Vec<i32>')].map((v) => `${v}.len()`),
    ];
    if (legibles.length === 0) return;
    if (this.veces(0.15)) this.escribe(`mira(${this.valor('&i32')}, ${this.valor('&i32')});`);
    else if (this.veces(0.3))
      this.escribe(`println!("{} {}", ${this.uno(legibles)}, ${this.uno(legibles)});`);
    else this.escribe(`println!("{}", ${this.uno(legibles)});`);
  }

  private gasta(): void {
    const variables = this.ambitos.flat().filter(({ tipo }) => tipo !== 'i32');
    if (this.veces(0.5) && this.lugares('String').length > 0) this.escribe(`come(${this.valor('String')});`);
    else if (variables.length > 0) this.escribe(`drop(${this.uno(variables).nombre});`);
  }

  escribir(cuantas: number): readonly string[] {
    for (let lugar = 0; lugar < cuantas; lugar++) this.sentencia();
    if (this.devuelve !== null) {
      if (this.veces(0.5)) this.escribe(this.valor(this.devuelve));
      else this.escribe(`return ${this.valor(this.devuelve)};`);
    }
    return this.lineas;
  }
}

/** `sueltos`: largos y con de todo. `cuidadosos`: más cortos y con casi todo `mut`, para que muchos compilen. */
export type Familia = 'sueltos' | 'cuidadosos';

/** Un programa: las funciones del preludio y una, `f`, escrita al azar. */
export function programaAlAzar(semilla: number, familia: Familia = 'sueltos'): string {
  const azar = azarDe(semilla);
  const cuidado = familia === 'cuidadosos';
  const parametros: { nombre: string; tipo: Tipo; escrito: string }[] = [];
  const regiones = azar() < 0.5 ? ['', '', "'a ", "'a ", "'b "] : [''];
  const cuantos = Math.floor(azar() * 4);
  for (let lugar = 0; lugar < cuantos; lugar++) {
    const tipo = TIPOS[Math.floor(azar() * TIPOS.length)] ?? 'i32';
    const region = regiones[Math.floor(azar() * regiones.length)] ?? '';
    const escrito = tipo.startsWith('&') ? `&${region}${tipo.slice(1)}` : tipo;
    parametros.push({
      nombre: `p${lugar}`,
      tipo,
      escrito: `${azar() < (cuidado ? 0.95 : 0.3) ? 'mut ' : ''}p${lugar}: ${escrito}`,
    });
  }
  const sale = azar();
  const candidatas = TIPOS.filter((tipo) => tipo !== 'M' && tipo !== 'R' && tipo !== 'Vec<&i32>');
  let devuelve = sale < 0.45 ? null : (candidatas[Math.floor(azar() * candidatas.length)] ?? null);
  const nombradas = ["'a", "'b"].filter((region) =>
    parametros.some(({ escrito }) => escrito.includes(`&${region} `)),
  );
  const sinNombre = parametros.filter(
    ({ tipo, escrito }) => /&(?!')/u.test(escrito) || tipo === 'R' || tipo === 'M',
  ).length;
  let salida = '';
  if (devuelve !== null) {
    let escrita: string = devuelve;
    if (devuelve.startsWith('&')) {
      const region = nombradas[Math.floor(azar() * nombradas.length)];
      const unica = sinNombre + nombradas.length === 1;
      if (region !== undefined) escrita = `&${region} ${devuelve.slice(1)}`;
      else if (!unica && azar() < 0.9) devuelve = null;
      else if (!unica) escrita = `&'static ${devuelve.slice(1)}`;
    }
    salida = devuelve === null ? '' : ` -> ${escrita}`;
  }
  const lineas = new Escritor(azar, parametros, devuelve, cuidado).escribir(
    cuidado ? 2 + Math.floor(azar() * 5) : 4 + Math.floor(azar() * 9),
  );
  const lista = nombradas.length === 0 ? '' : `<${nombradas.join(', ')}>`;
  return `${PRELUDIO}fn f${lista}(${parametros.map(({ escrito }) => escrito).join(', ')})${salida} {\n${lineas.join('\n')}\n}\n`;
}
