/**
 * Lee el programa del capítulo tal como está escrito y lo deja listo para ejecutarse de sentencia en
 * sentencia.
 *
 * No es un compilador de C. Entiende lo que usa `particulas.c`: `int`, `unsigned`, `double`, `char`,
 * `struct` de enteros, arrays, punteros, funciones, `if`, `while`, `for`, `return` y `printf`. Lo que no
 * conoce lo rechaza con su línea, y así un cambio en el programa no se puede ejecutar a medias.
 */

export type Tipo =
  | { readonly clase: 'int' | 'unsigned' | 'double' | 'char' | 'void' }
  | { readonly clase: 'puntero'; readonly hacia: Tipo }
  | { readonly clase: 'struct'; readonly nombre: string; readonly miembros: readonly string[] }
  | { readonly clase: 'array'; readonly de: Tipo; readonly cuantos: number };

/** Todo trozo que se calcula lleva el texto del que salió, para poder nombrarlo al contarlo. */
interface Escrito {
  readonly texto: string;
}

export type OperadorDeDos = '+' | '-' | '*' | '/' | '%' | '<' | '>' | '<=' | '>=' | '==' | '!=';

export type Expresion = Escrito &
  (
    | { readonly clase: 'numero'; readonly valor: number; readonly tipo: 'int' | 'unsigned' }
    | { readonly clase: 'cadena'; readonly letras: string }
    | { readonly clase: 'nulo' }
    /** Lo que ha devuelto la función a la que llamaba esta misma sentencia. */
    | { readonly clase: 'devuelto' }
    | { readonly clase: 'nombre'; readonly nombre: string }
    | { readonly clase: 'indice'; readonly array: Expresion; readonly indice: Expresion }
    | {
        readonly clase: 'miembro';
        readonly de: Expresion;
        readonly miembro: string;
        readonly flecha: boolean;
      }
    | { readonly clase: 'llamada'; readonly funcion: string; readonly argumentos: readonly Expresion[] }
    | { readonly clase: 'imprime'; readonly formato: string; readonly argumentos: readonly Expresion[] }
    | { readonly clase: 'suma-uno'; readonly a: Expresion }
    | { readonly clase: 'signo'; readonly signo: '-' | '&' | '*'; readonly de: Expresion }
    | { readonly clase: 'convierte'; readonly tipo: Tipo; readonly de: Expresion }
    | { readonly clase: 'tamano'; readonly de: Expresion }
    | {
        readonly clase: 'dos';
        readonly signo: OperadorDeDos;
        readonly izquierda: Expresion;
        readonly derecha: Expresion;
      }
    | {
        readonly clase: 'corta';
        readonly signo: '&&' | '||';
        readonly izquierda: Expresion;
        readonly derecha: Expresion;
      }
    | {
        readonly clase: 'elige';
        readonly condicion: Expresion;
        readonly cierto: Expresion;
        readonly falso: Expresion;
      }
    | {
        readonly clase: 'guarda';
        readonly signo: '=' | '+=';
        readonly donde: Expresion;
        readonly valor: Expresion;
      }
  );

/** El primer valor de una variable: una expresión o una lista entre llaves. */
export type Inicial = Expresion | { readonly clase: 'lista'; readonly valores: readonly Inicial[] };

/** Un paso de la ejecución. `bucle` es la orden que mira la condición del bucle más cercano. */
export type Orden = {
  readonly linea: number;
  readonly bucle: number | null;
} & (
  | {
      readonly clase: 'crea';
      readonly nombre: string;
      readonly tipo: Tipo;
      readonly inicial: Inicial | null;
    }
  | { readonly clase: 'calcula'; readonly expresion: Expresion }
  | { readonly clase: 'llama'; readonly llamada: Extract<Expresion, { clase: 'llamada' }> }
  | {
      readonly clase: 'mira';
      readonly condicion: Expresion;
      readonly palabra: 'if' | 'while' | 'for';
      readonly siFalsa: number;
    }
  | { readonly clase: 'devuelve'; readonly expresion: Expresion | null }
  /** Las dos que siguen no se ven: el lector pasa por ellas sin darse cuenta. */
  | { readonly clase: 'salta'; readonly a: number }
  | { readonly clase: 'olvida'; readonly cuantas: number }
);

export interface Parametro {
  readonly nombre: string;
  readonly tipo: Tipo;
}

export interface Funcion {
  readonly nombre: string;
  readonly devuelve: Tipo;
  readonly parametros: readonly Parametro[];
  readonly ordenes: readonly Orden[];
}

export interface Programa {
  readonly funciones: Readonly<Record<string, Funcion>>;
}

interface Pieza {
  readonly clase: 'palabra' | 'numero' | 'letra' | 'cadena' | 'signo' | 'fin';
  readonly texto: string;
  readonly linea: number;
  readonly desde: number;
  readonly hasta: number;
}

const PIEZAS =
  /(?<nada>\s+|\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(?<palabra>[A-Za-z_]\w*)|(?<numero>\d+u?)|(?<letra>'(?:\\.|[^'\\])')|(?<cadena>"(?:\\.|[^"\\])*")|(?<signo>->|\+\+|\+=|&&|\|\||[<>=!]=|[-+*/%<>=&?:;,.(){}[\]])/uy;

const ESCAPES: Readonly<Record<string, string>> = { n: '\n', '0': '\0', '\\': '\\', "'": "'", '"': '"' };

const PRECEDENCIAS: readonly (readonly string[])[] = [
  ['||'],
  ['&&'],
  ['==', '!='],
  ['<', '>', '<=', '>='],
  ['+', '-'],
  ['*', '/', '%'],
];

function falla(linea: number, que: string): never {
  throw new Error(`línea ${linea}: ${que}`);
}

const sinComillas = (texto: string): string =>
  texto.slice(1, -1).replace(/\\(.)/gu, (entero, letra: string) => ESCAPES[letra] ?? entero);

/** Aplica las líneas con `#`: olvida los `#include` y devuelve lo que sustituye cada `#define`. */
function preprocesar(fuente: string): {
  readonly texto: string;
  readonly macros: ReadonlyMap<string, string>;
} {
  const macros = new Map<string, string>();
  const texto = fuente.replace(/^#.*$/gmu, (linea) => {
    const [, nombre, valor] = /^#define\s+(\w+)\s+(\d+u?)/u.exec(linea) ?? [];
    if (nombre !== undefined && valor !== undefined) macros.set(nombre, valor);
    return ' '.repeat(linea.length);
  });
  return { texto, macros };
}

const CLASES = ['palabra', 'numero', 'letra', 'cadena', 'signo'] as const;

function partir(texto: string, macros: ReadonlyMap<string, string>): readonly Pieza[] {
  const piezas: Pieza[] = [];
  let linea = 1;
  let desde = 0;
  while (desde < texto.length) {
    PIEZAS.lastIndex = desde;
    const leido = PIEZAS.exec(texto);
    if (leido === null) return falla(linea, `no conozco el signo \`${texto.charAt(desde)}\``);
    const [trozo] = leido;
    const hasta = desde + trozo.length;
    const clase = CLASES.find((una) => leido.groups?.[una] !== undefined);
    const macro = macros.get(trozo);
    if (macro !== undefined) piezas.push({ clase: 'numero', texto: macro, linea, desde, hasta });
    else if (clase !== undefined) piezas.push({ clase, texto: trozo, linea, desde, hasta });
    linea += trozo.split('\n').length - 1;
    desde = hasta;
  }
  piezas.push({ clase: 'fin', texto: '', linea, desde, hasta: desde });
  return piezas;
}

interface Variable {
  readonly nombre: string;
  readonly fija: boolean;
}

class Lector {
  readonly #texto: string;
  readonly #piezas: readonly Pieza[];
  readonly #structs = new Map<string, readonly string[]>();
  readonly #funciones = new Map<string, Funcion | null>();
  #lugar = 0;
  #variables: Variable[] = [];
  #ordenes: Orden[] = [];
  #bucle: number | null = null;
  /** Cuántas llamadas a funciones del programa lleva la sentencia que se está leyendo. */
  #llamadas = 0;

  constructor(fuente: string) {
    const { texto, macros } = preprocesar(fuente);
    this.#texto = texto;
    this.#piezas = partir(texto, macros);
  }

  leer(): Programa {
    while (this.#actual().clase !== 'fin') this.#deFuera();
    const funciones: Record<string, Funcion> = {};
    for (const [nombre, funcion] of this.#funciones) if (funcion !== null) funciones[nombre] = funcion;
    if (funciones['main'] === undefined) throw new Error('no hay ninguna función `main`');
    return { funciones };
  }

  #actual(): Pieza {
    const pieza = this.#piezas[Math.min(this.#lugar, this.#piezas.length - 1)];
    return pieza ?? { clase: 'fin', texto: '', linea: 1, desde: 0, hasta: 0 };
  }

  #es(texto: string, mas = 0): boolean {
    const pieza = this.#piezas[this.#lugar + mas];
    return pieza?.texto === texto && pieza.clase !== 'cadena' && pieza.clase !== 'letra';
  }

  #toma(): Pieza {
    const pieza = this.#actual();
    this.#lugar += 1;
    return pieza;
  }

  #si(texto: string): boolean {
    if (!this.#es(texto)) return false;
    this.#lugar += 1;
    return true;
  }

  #exige(texto: string): void {
    if (this.#si(texto)) return;
    const { clase, texto: hay, linea } = this.#actual();
    if (clase === 'fin') falla(linea, `el programa se acaba y esperaba \`${texto}\``);
    falla(linea, `esperaba \`${texto}\` y hay \`${hay}\``);
  }

  #nombre(): string {
    const { clase, texto, linea } = this.#toma();
    return clase === 'palabra' ? texto : falla(linea, `esperaba un nombre y hay \`${texto}\``);
  }

  /** `const int`, `struct particula`, `unsigned`… sin los asteriscos, o `null` si aquí no hay un tipo. */
  #tipoBase(): { readonly tipo: Tipo; readonly fija: boolean } | null {
    const inicio = this.#lugar;
    const fija = this.#si('const');
    for (const clase of ['int', 'unsigned', 'double', 'char', 'void'] as const) {
      if (this.#si(clase)) return { tipo: { clase }, fija };
    }
    if (this.#si('struct')) {
      const { linea } = this.#actual();
      const nombre = this.#nombre();
      const miembros = this.#structs.get(nombre);
      if (miembros === undefined) return falla(linea, `\`struct ${nombre}\` no está declarada`);
      return { tipo: { clase: 'struct', nombre, miembros }, fija };
    }
    this.#lugar = inicio;
    return null;
  }

  #asteriscos(tipo: Tipo): Tipo {
    let resultado = tipo;
    while (this.#si('*')) resultado = { clase: 'puntero', hacia: resultado };
    return resultado;
  }

  /** Lo que hay fuera de las funciones: una `struct`, una declaración sin cuerpo o una función entera. */
  #deFuera(): void {
    if (this.#es('struct') && this.#es('{', 2)) {
      this.#lugar += 1;
      const nombre = this.#nombre();
      const miembros: string[] = [];
      this.#exige('{');
      while (!this.#si('}')) {
        this.#exige('int');
        miembros.push(this.#nombre());
        this.#exige(';');
      }
      this.#exige(';');
      this.#structs.set(nombre, miembros);
      return;
    }
    const { linea, texto } = this.#actual();
    const base = this.#tipoBase() ?? falla(linea, `esperaba un tipo y hay \`${texto}\``);
    const devuelve = this.#asteriscos(base.tipo);
    const nombre = this.#nombre();
    const parametros = this.#parametros();
    if (!this.#funciones.has(nombre)) this.#funciones.set(nombre, null);
    if (this.#si(';')) return;
    this.#ordenes = [];
    this.#bucle = null;
    this.#bloque();
    const cierre = this.#piezas[this.#lugar - 1]?.linea ?? linea;
    this.#anade({ clase: 'devuelve', linea: cierre, bucle: null, expresion: null });
    this.#funciones.set(nombre, { nombre, devuelve, parametros, ordenes: this.#ordenes });
    this.#variables = [];
  }

  #parametros(): readonly Parametro[] {
    const parametros: Parametro[] = [];
    this.#exige('(');
    if (this.#es('void') && this.#es(')', 1)) this.#lugar += 1;
    this.#variables = [];
    while (!this.#si(')')) {
      if (parametros.length > 0) this.#exige(',');
      const { linea, texto } = this.#actual();
      const base = this.#tipoBase() ?? falla(linea, `esperaba un tipo y hay \`${texto}\``);
      let tipo = this.#asteriscos(base.tipo);
      const nombre = this.#nombre();
      if (this.#si('[')) {
        this.#exige(']');
        tipo = { clase: 'puntero', hacia: tipo };
      }
      parametros.push({ nombre, tipo });
      this.#variables.push({ nombre, fija: false });
    }
    return parametros;
  }

  #anade(orden: Orden): number {
    this.#ordenes.push(orden);
    return this.#ordenes.length - 1;
  }

  /** Escribe una orden que llama a otra función en dos: la llamada y lo que se hace con lo devuelto. */
  #separa(linea: number, expresion: Expresion): Expresion | null {
    const [resto, llamada] = extraerLlamada(expresion);
    if (this.#llamadas > (llamada === null ? 0 : 1)) {
      falla(linea, 'una llamada tiene que ser toda la sentencia o todo lo que se guarda');
    }
    if (llamada === null) return resto;
    this.#anade({ clase: 'llama', linea, bucle: this.#bucle, llamada });
    return resto.clase === 'devuelto' ? null : resto;
  }

  #bloque(): void {
    const antes = this.#variables.length;
    this.#exige('{');
    while (!this.#si('}')) {
      if (this.#actual().clase === 'fin') this.#exige('}');
      this.#sentencia();
    }
    this.#olvida(antes);
  }

  #olvida(antes: number): void {
    const cuantas = this.#variables.length - antes;
    if (cuantas === 0) return;
    this.#variables.length = antes;
    this.#anade({ clase: 'olvida', linea: this.#actual().linea, bucle: this.#bucle, cuantas });
  }

  #sentencia(): void {
    const { linea } = this.#actual();
    this.#llamadas = 0;
    if (this.#si('if')) this.#condicional(linea);
    else if (this.#si('while')) this.#mientras(linea);
    else if (this.#si('for')) this.#para(linea);
    else if (this.#si('return')) this.#vuelta(linea);
    else if (!this.#declaracion(linea)) {
      const expresion = this.#separa(linea, this.#expresion());
      this.#exige(';');
      if (expresion !== null) this.#anade({ clase: 'calcula', linea, bucle: this.#bucle, expresion });
    }
  }

  #vuelta(linea: number): void {
    const expresion = this.#es(';') ? null : this.#expresion();
    const devuelto: Expresion | null = expresion && { clase: 'devuelto', texto: expresion.texto };
    this.#anade({
      clase: 'devuelve',
      linea,
      expresion: expresion === null ? null : (this.#separa(linea, expresion) ?? devuelto),
      bucle: this.#bucle,
    });
    this.#exige(';');
  }

  #declaracion(linea: number): boolean {
    const base = this.#tipoBase();
    if (base === null) return false;
    let tipo = this.#asteriscos(base.tipo);
    const nombre = this.#nombre();
    let cuantos: number | null = null;
    if (this.#si('[')) {
      cuantos = this.#es(']') ? null : this.#constante();
      this.#exige(']');
      tipo = { clase: 'array', de: tipo, cuantos: cuantos ?? 0 };
    }
    let inicial: Inicial | null = null;
    if (this.#si('=')) {
      const leido = this.#inicial();
      inicial =
        leido.clase === 'lista'
          ? leido
          : (this.#separa(linea, leido) ?? { clase: 'devuelto', texto: leido.texto });
      if (tipo.clase === 'array' && cuantos === null && inicial.clase === 'lista') {
        tipo = { ...tipo, cuantos: inicial.valores.length };
      }
    }
    this.#exige(';');
    if (this.#variable(nombre) !== undefined) falla(linea, `ya hay una \`${nombre}\` en esta función`);
    this.#variables.push({ nombre, fija: base.fija && tipo.clase !== 'puntero' });
    this.#anade({ clase: 'crea', linea, bucle: this.#bucle, nombre, tipo, inicial });
    return true;
  }

  /** El tamaño de un array: un número o una suma de números. */
  #constante(): number {
    let suma = 0;
    do {
      const { clase, texto, linea } = this.#toma();
      if (clase !== 'numero') falla(linea, `esperaba un número y hay \`${texto}\``);
      suma += Number.parseInt(texto, 10);
    } while (this.#si('+'));
    return suma;
  }

  #inicial(): Inicial {
    if (!this.#si('{')) return this.#expresion();
    const valores: Inicial[] = [];
    while (!this.#si('}')) {
      if (valores.length > 0) this.#exige(',');
      valores.push(this.#inicial());
    }
    return { clase: 'lista', valores };
  }

  /** Lo que va entre los paréntesis de un `if` o de un bucle, que aquí no puede llamar a nadie. */
  #condicion(linea: number): Expresion {
    const expresion = this.#expresion();
    if (this.#llamadas > 0) falla(linea, 'una condición no puede llamar a una función');
    return expresion;
  }

  #condicional(linea: number): void {
    this.#exige('(');
    const condicion = this.#condicion(linea);
    this.#exige(')');
    const mira = this.#anade({
      clase: 'mira',
      linea,
      bucle: this.#bucle,
      condicion,
      palabra: 'if',
      siFalsa: 0,
    });
    this.#bloque();
    if (!this.#si('else')) {
      this.#apunta(mira);
      return;
    }
    const salta = this.#anade({ clase: 'salta', linea, bucle: this.#bucle, a: 0 });
    this.#apunta(mira);
    this.#bloque();
    this.#apunta(salta);
  }

  /** Completa un salto que no sabía adónde ir hasta llegar aquí. */
  #apunta(lugar: number): void {
    const orden = this.#ordenes[lugar];
    const aqui = this.#ordenes.length;
    if (orden?.clase === 'mira') this.#ordenes[lugar] = { ...orden, siFalsa: aqui };
    if (orden?.clase === 'salta') this.#ordenes[lugar] = { ...orden, a: aqui };
  }

  #mientras(linea: number): void {
    this.#exige('(');
    const condicion = this.#condicion(linea);
    this.#exige(')');
    this.#gira(linea, 'while', condicion, null);
  }

  #para(linea: number): void {
    const antes = this.#variables.length;
    this.#exige('(');
    this.#declaracion(linea);
    const condicion = this.#condicion(linea);
    this.#exige(';');
    const alAcabar = this.#condicion(linea);
    this.#exige(')');
    this.#gira(linea, 'for', condicion, alAcabar);
    this.#olvida(antes);
  }

  #gira(linea: number, palabra: 'while' | 'for', condicion: Expresion, alAcabar: Expresion | null): void {
    const deFuera = this.#bucle;
    const mira = this.#ordenes.length;
    this.#bucle = mira;
    this.#anade({ clase: 'mira', linea, bucle: mira, condicion, palabra, siFalsa: 0 });
    this.#bloque();
    if (alAcabar !== null) this.#anade({ clase: 'calcula', linea, bucle: mira, expresion: alAcabar });
    this.#anade({ clase: 'salta', linea, bucle: mira, a: mira });
    this.#bucle = deFuera;
    this.#apunta(mira);
  }

  #desde(inicio: Pieza): string {
    const hasta = this.#piezas[this.#lugar - 1]?.hasta ?? inicio.hasta;
    return this.#texto.slice(inicio.desde, hasta);
  }

  #expresion(): Expresion {
    const inicio = this.#actual();
    const donde = this.#eleccion();
    const signo = this.#es('=') ? '=' : this.#es('+=') ? '+=' : null;
    if (signo === null) return donde;
    this.#lugar += 1;
    if (donde.clase === 'nombre' && this.#variable(donde.nombre)?.fija === true) {
      falla(inicio.linea, `\`${donde.nombre}\` es \`const\` y no admite otro valor`);
    }
    const valor = this.#expresion();
    return { clase: 'guarda', signo, donde, valor, texto: this.#desde(inicio) };
  }

  #eleccion(): Expresion {
    const inicio = this.#actual();
    const condicion = this.#dos(0);
    if (!this.#si('?')) return condicion;
    const cierto = this.#expresion();
    this.#exige(':');
    const falso = this.#eleccion();
    return { clase: 'elige', condicion, cierto, falso, texto: this.#desde(inicio) };
  }

  #dos(nivel: number): Expresion {
    const signos = PRECEDENCIAS[nivel];
    if (signos === undefined) return this.#conSigno();
    const inicio = this.#actual();
    let izquierda = this.#dos(nivel + 1);
    for (;;) {
      const { clase, texto: signo } = this.#actual();
      if (clase !== 'signo' || !signos.includes(signo)) return izquierda;
      this.#lugar += 1;
      const derecha = this.#dos(nivel + 1);
      const texto = this.#desde(inicio);
      izquierda =
        signo === '&&' || signo === '||'
          ? { clase: 'corta', signo, izquierda, derecha, texto }
          : { clase: 'dos', signo: operadorDeDos(signo), izquierda, derecha, texto };
    }
  }

  #conSigno(): Expresion {
    const inicio = this.#actual();
    for (const signo of ['-', '&', '*'] as const) {
      if (this.#si(signo)) {
        const de = this.#conSigno();
        return { clase: 'signo', signo, de, texto: this.#desde(inicio) };
      }
    }
    if (this.#si('sizeof')) {
      const de = this.#conSigno();
      return { clase: 'tamano', de, texto: this.#desde(inicio) };
    }
    if (this.#es('(')) {
      const antes = this.#lugar;
      this.#lugar += 1;
      const base = this.#tipoBase();
      if (base !== null) {
        const tipo = this.#asteriscos(base.tipo);
        this.#exige(')');
        const de = this.#conSigno();
        return { clase: 'convierte', tipo, de, texto: this.#desde(inicio) };
      }
      this.#lugar = antes;
    }
    return this.#detras();
  }

  #detras(): Expresion {
    const inicio = this.#actual();
    let expresion = this.#sola();
    for (;;) {
      if (this.#si('[')) {
        const indice = this.#expresion();
        this.#exige(']');
        expresion = { clase: 'indice', array: expresion, indice, texto: this.#desde(inicio) };
      } else if (this.#es('.') || this.#es('->')) {
        const flecha = this.#toma().texto === '->';
        const miembro = this.#nombre();
        expresion = { clase: 'miembro', de: expresion, miembro, flecha, texto: this.#desde(inicio) };
      } else if (this.#si('++')) {
        expresion = { clase: 'suma-uno', a: expresion, texto: this.#desde(inicio) };
      } else return expresion;
    }
  }

  #sola(): Expresion {
    const inicio = this.#toma();
    const { clase, texto, linea } = inicio;
    if (clase === 'numero') {
      const tipo = texto.endsWith('u') ? 'unsigned' : 'int';
      return { clase: 'numero', valor: Number.parseInt(texto, 10), tipo, texto: this.#desde(inicio) };
    }
    if (clase === 'letra') {
      return { clase: 'numero', valor: sinComillas(texto).charCodeAt(0), tipo: 'int', texto };
    }
    if (clase === 'cadena') return { clase: 'cadena', letras: sinComillas(texto), texto };
    if (texto === '(') {
      const dentro = this.#expresion();
      this.#exige(')');
      return { ...dentro, texto: this.#desde(inicio) };
    }
    if (clase !== 'palabra') return falla(linea, `esperaba un valor y hay \`${texto}\``);
    if (texto === 'nullptr') return { clase: 'nulo', texto };
    if (this.#es('(')) return this.#llamada(inicio);
    if (this.#variable(texto) === undefined) return falla(linea, `\`${texto}\` no está declarada`);
    return { clase: 'nombre', nombre: texto, texto };
  }

  #llamada(inicio: Pieza): Expresion {
    const { texto: funcion, linea } = inicio;
    this.#exige('(');
    const argumentos: Expresion[] = [];
    while (!this.#si(')')) {
      if (argumentos.length > 0) this.#exige(',');
      argumentos.push(this.#expresion());
    }
    const texto = this.#desde(inicio);
    if (funcion === 'printf') {
      const [formato, ...resto] = argumentos;
      if (formato?.clase !== 'cadena') return falla(linea, '`printf` necesita un formato entre comillas');
      return { clase: 'imprime', formato: formato.letras, argumentos: resto, texto };
    }
    if (!this.#funciones.has(funcion)) return falla(linea, `\`${funcion}\` no está declarada`);
    this.#llamadas += 1;
    return { clase: 'llamada', funcion, argumentos, texto };
  }

  #variable(nombre: string): Variable | undefined {
    return this.#variables.findLast((variable) => variable.nombre === nombre);
  }
}

function operadorDeDos(signo: string): OperadorDeDos {
  const conocido = (['+', '-', '*', '/', '%', '<', '>', '<=', '>=', '==', '!='] as const).find(
    (uno) => uno === signo,
  );
  if (conocido === undefined) throw new Error(`\`${signo}\` no es un operador de dos lados`);
  return conocido;
}

/**
 * Saca de una sentencia la llamada a otra función, que se ejecuta aparte para poder entrar en ella. En su
 * lugar queda `devuelto`. Solo se admite una, y donde C la calcula siempre: así el orden no engaña.
 */
function extraerLlamada(
  expresion: Expresion,
): readonly [Expresion, Extract<Expresion, { clase: 'llamada' }> | null] {
  if (expresion.clase === 'llamada') {
    return [{ clase: 'devuelto', texto: expresion.texto }, expresion];
  }
  if (expresion.clase === 'guarda') {
    const [valor, llamada] = extraerLlamada(expresion.valor);
    return [{ ...expresion, valor }, llamada];
  }
  return [expresion, null];
}

/** Lee un programa. Si hay algo que no entiende, lanza un error que empieza por la línea. */
export function leerPrograma(fuente: string): Programa {
  return new Lector(fuente).leer();
}
