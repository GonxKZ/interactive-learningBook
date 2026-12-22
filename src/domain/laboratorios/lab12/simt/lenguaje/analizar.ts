/**
 * Lee un kernel y construye su árbol. Es un analizador descendente: una función por construcción y una
 * tabla de precedencias para los operadores, las mismas que en C.
 */
import { ATOMICAS, FUNCIONES, INDICES } from './arbol.ts';
import type {
  Compartido,
  Condicion,
  ErrorDeKernel,
  Expresion,
  Kernel,
  Lugar,
  OperadorBinario,
  OperadorUnario,
  Parametro,
  RefDeVector,
  Sentencia,
  Simple,
} from './arbol.ts';
import { partir } from './lexico.ts';
import type { Pieza } from './lexico.ts';

export type Analisis =
  { readonly ok: true; readonly kernel: Kernel } | { readonly ok: false; readonly error: ErrorDeKernel };

/** Lo que se lanza dentro del analizador; `analizar` lo recoge y nadie lo ve fuera. */
class Fallo extends Error {
  readonly linea: number;
  constructor(linea: number, mensaje: string) {
    super(mensaje);
    this.linea = linea;
  }
}

const PRECEDENCIA: Readonly<Record<OperadorBinario, number>> = {
  '||': 1,
  '&&': 2,
  '|': 3,
  '^': 4,
  '&': 5,
  '==': 6,
  '!=': 6,
  '<': 7,
  '<=': 7,
  '>': 7,
  '>=': 7,
  '<<': 8,
  '>>': 8,
  '+': 9,
  '-': 9,
  '*': 10,
  '/': 10,
  '%': 10,
};

const esBinario = (texto: string): texto is OperadorBinario => Object.hasOwn(PRECEDENCIA, texto);
const esUnario = (texto: string): texto is OperadorUnario => ['-', '!', '~'].includes(texto);

/** Los signos de asignación y el operador que aplica cada uno antes de guardar. */
const ASIGNACIONES: ReadonlyMap<string, OperadorBinario | null> = new Map([
  ['=', null],
  ['+=', '+'],
  ['-=', '-'],
  ['*=', '*'],
  ['/=', '/'],
  ['%=', '%'],
  ['&=', '&'],
  ['|=', '|'],
  ['^=', '^'],
  ['<<=', '<<'],
  ['>>=', '>>'],
]);

/** Cuántos argumentos lleva cada función, sin contar la dirección de los atómicos. */
const ARGUMENTOS = {
  min: 2,
  max: 2,
  abs: 1,
  atomicAdd: 1,
  atomicSub: 1,
  atomicMin: 1,
  atomicMax: 1,
  atomicExch: 1,
  atomicCAS: 2,
} as const;

/** Nombres de C y de CUDA que no pueden ser de una variable. */
const RESERVADAS = new Set([
  'int',
  'void',
  'const',
  'volatile',
  'if',
  'else',
  'for',
  'while',
  'do',
  'break',
  'continue',
  'return',
  'switch',
  'goto',
  'float',
  'double',
  'char',
  'long',
  'short',
  'unsigned',
  'signed',
  'bool',
  'struct',
  '__global__',
  '__shared__',
  '__syncthreads',
  ...FUNCIONES,
  ...ATOMICAS,
]);

type Nombre =
  | { readonly clase: 'variable'; readonly sitio: number }
  | { readonly clase: 'constante'; readonly sitio: number }
  | { readonly clase: 'parametro'; readonly numero: number }
  | { readonly clase: 'vector'; readonly vector: RefDeVector };

class Analizador {
  private posicion = 0;
  private readonly piezas: readonly Pieza[];
  private readonly ambitos: Map<string, Nombre>[] = [new Map<string, Nombre>()];
  private readonly variables: string[] = [];
  private readonly compartidos: Compartido[] = [];
  private bucles = 0;

  constructor(piezas: readonly Pieza[]) {
    this.piezas = piezas;
  }

  kernel(): Kernel {
    this.palabra('__global__', 'El kernel empieza por `__global__ void`');
    this.palabra('void', 'Un kernel no devuelve nada: después de `__global__` va `void`');
    const nombre = this.nombre('el nombre del kernel');
    const parametros = this.parametros();
    const cuerpo = this.entreLlaves();
    if (this.actual().clase !== 'fin') this.fallar('Después del kernel no puede haber nada más.');
    return { nombre, parametros, compartidos: this.compartidos, variables: this.variables, cuerpo };
  }

  private actual(): Pieza {
    const pieza = this.piezas[this.posicion] ?? this.piezas.at(-1);
    if (pieza === undefined) throw new Fallo(1, 'El kernel está vacío.');
    return pieza;
  }

  private anterior(): Lugar {
    return (this.piezas[this.posicion - 1] ?? this.actual()).lugar;
  }

  private fallar(mensaje: string): never {
    throw new Fallo(this.actual().lugar.linea, mensaje);
  }

  private avanzar(): Pieza {
    const pieza = this.actual();
    this.posicion += 1;
    return pieza;
  }

  private hay(texto: string): boolean {
    const { clase, texto: suyo } = this.actual();
    return clase !== 'fin' && clase !== 'numero' && suyo === texto;
  }

  /** Si lo siguiente es `texto`, lo consume. */
  private toma(texto: string): boolean {
    if (!this.hay(texto)) return false;
    this.posicion += 1;
    return true;
  }

  private exige(texto: string): void {
    if (this.toma(texto)) return;
    const { clase, texto: suyo } = this.actual();
    this.fallar(`Aquí va \`${texto}\` y ${clase === 'fin' ? 'el kernel se acaba' : `hay \`${suyo}\``}.`);
  }

  private palabra(texto: string, porque: string): void {
    if (!this.toma(texto)) this.fallar(`${porque}.`);
  }

  private nombre(paraQue: string): string {
    const { clase, texto } = this.actual();
    if (clase !== 'palabra' || texto.includes('.')) this.fallar(`Falta ${paraQue}.`);
    if (RESERVADAS.has(texto))
      this.fallar(`\`${texto}\` es una palabra del lenguaje y no puede ser un nombre.`);
    this.posicion += 1;
    return texto;
  }

  private apuntar(nombre: string, que: Nombre): void {
    const ambito = this.ambitos.at(-1);
    if (ambito?.has(nombre) === true) this.fallar(`\`${nombre}\` ya está declarado en este bloque.`);
    ambito?.set(nombre, que);
  }

  private buscar(nombre: string): Nombre {
    const encontrado = this.ambitos.findLast((ambito) => ambito.has(nombre))?.get(nombre);
    if (encontrado !== undefined) return encontrado;
    throw new Fallo(this.anterior().linea, `No hay nada declarado que se llame \`${nombre}\`.`);
  }

  private parametros(): readonly Parametro[] {
    const parametros: Parametro[] = [];
    this.exige('(');
    while (!this.hay(')')) {
      if (parametros.length > 0) this.exige(',');
      let volatil = false;
      while (this.hay('const') || this.hay('volatile')) {
        volatil ||= this.hay('volatile');
        this.avanzar();
      }
      this.palabra('int', 'Los parámetros son `int` o `int *`');
      const clase = this.toma('*') ? 'vector' : 'numero';
      while (this.toma('const') || this.toma('__restrict__'));
      const nombre = this.nombre('el nombre del parámetro');
      const iguales = parametros.filter((otro) => otro.clase === clase).length;
      this.apuntar(
        nombre,
        clase === 'vector'
          ? { clase, vector: { espacio: 'global', numero: iguales } }
          : { clase: 'parametro', numero: iguales },
      );
      parametros.push({ nombre, clase, volatil });
    }
    this.exige(')');
    return parametros;
  }

  /** Lo que hay entre llaves, con su propio ámbito. */
  private entreLlaves(): readonly Sentencia[] {
    this.exige('{');
    this.ambitos.push(new Map());
    const sentencias: Sentencia[] = [];
    while (!this.toma('}')) {
      if (this.actual().clase === 'fin') this.fallar('Falta una llave de cierre.');
      sentencias.push(...this.sentencia());
    }
    this.ambitos.pop();
    return sentencias;
  }

  /** El cuerpo de un `if` o de un bucle, con llaves o de una sola sentencia. */
  private cuerpo(): readonly Sentencia[] {
    if (this.hay('{')) return this.entreLlaves();
    this.ambitos.push(new Map());
    const sentencias = this.sentencia();
    this.ambitos.pop();
    return sentencias;
  }

  private sentencia(): readonly Sentencia[] {
    if (this.toma(';')) return [];
    if (this.hay('{')) return this.entreLlaves();
    if (this.toma('__shared__')) return this.compartido();
    if (this.toma('if')) return [this.si()];
    if (this.toma('while')) return [this.mientras()];
    if (this.toma('for')) return [this.para()];
    const { texto, lugar } = this.actual();
    if (texto === 'break' || texto === 'continue') {
      if (this.bucles === 0) this.fallar(`\`${texto}\` solo tiene sentido dentro de un bucle.`);
      this.posicion += 1;
      return [{ tipo: texto === 'break' ? 'romper' : 'continuar', lugar: this.conPuntoYComa(lugar) }];
    }
    if (this.toma('return')) {
      if (!this.hay(';')) this.fallar('Un kernel no devuelve nada: `return` va solo.');
      return [{ tipo: 'volver', lugar: this.conPuntoYComa(lugar) }];
    }
    if (this.toma('__syncthreads')) {
      this.exige('(');
      this.exige(')');
      return [{ tipo: 'barrera', lugar: this.conPuntoYComa(lugar) }];
    }
    const simples = this.simples();
    this.exige(';');
    return simples;
  }

  private conPuntoYComa(principio: Lugar): Lugar {
    this.exige(';');
    return { ...principio, hasta: this.anterior().hasta };
  }

  private compartido(): readonly Sentencia[] {
    this.palabra('int', 'La memoria compartida se declara `__shared__ int nombre[elementos]`');
    const nombre = this.nombre('el nombre del vector compartido');
    this.exige('[');
    const { clase, texto } = this.avanzar();
    const elementos = Number(texto);
    if (clase !== 'numero' || elementos < 1 || elementos > 1024) {
      this.fallar(`\`${nombre}\` necesita un tamaño fijo, de 1 a 1024 elementos.`);
    }
    this.exige(']');
    this.apuntar(nombre, {
      clase: 'vector',
      vector: { espacio: 'compartida', numero: this.compartidos.length },
    });
    this.compartidos.push({ nombre, elementos });
    this.exige(';');
    return [];
  }

  private condicion(): Condicion {
    const { linea, desde } = this.actual().lugar;
    const expresion = this.expresion();
    return { expresion, lugar: { linea, desde, hasta: this.anterior().hasta } };
  }

  private si(): Sentencia {
    this.exige('(');
    const condicion = this.condicion();
    this.exige(')');
    const entonces = this.cuerpo();
    return { tipo: 'si', condicion, entonces, sino: this.toma('else') ? this.cuerpo() : [] };
  }

  private enBucle(): readonly Sentencia[] {
    this.bucles += 1;
    const cuerpo = this.cuerpo();
    this.bucles -= 1;
    return cuerpo;
  }

  private mientras(): Sentencia {
    this.exige('(');
    const condicion = this.condicion();
    this.exige(')');
    return { tipo: 'bucle', inicio: [], condicion, paso: [], cuerpo: this.enBucle() };
  }

  private para(): Sentencia {
    this.exige('(');
    // La variable del `for` vive en el bucle y en ningún sitio más.
    this.ambitos.push(new Map());
    const inicio = this.hay(';') ? [] : this.simples();
    this.exige(';');
    const siempre: Condicion = { expresion: { tipo: 'numero', valor: 1 }, lugar: this.actual().lugar };
    const condicion = this.hay(';') ? siempre : this.condicion();
    this.exige(';');
    const paso = this.hay(')') ? [] : this.simples();
    this.exige(')');
    const cuerpo = this.enBucle();
    this.ambitos.pop();
    return { tipo: 'bucle', inicio, condicion, paso, cuerpo };
  }

  /** Una declaración o una o varias asignaciones separadas por comas. */
  private simples(): readonly Simple[] {
    const constante = this.toma('const');
    if (this.toma('int')) {
      const declaradas: Simple[] = [];
      do declaradas.push(this.declaracion(constante));
      while (this.toma(','));
      return declaradas;
    }
    if (constante) this.fallar('Después de `const` va `int`.');
    const asignaciones: Simple[] = [this.asignacion()];
    while (this.toma(',')) asignaciones.push(this.asignacion());
    return asignaciones;
  }

  private declaracion(constante: boolean): Simple {
    // Si la declaración empieza por `int`, el sitio que se señala lo incluye.
    const { linea, desde } = (this.piezas[this.posicion - 1] ?? this.actual()).lugar;
    const nombre = this.nombre('el nombre de la variable');
    if (!this.toma('=')) this.fallar(`Dale un valor inicial a \`${nombre}\`, aunque sea 0.`);
    const valor = this.expresion();
    const sitio = this.variables.length;
    this.variables.push(nombre);
    this.apuntar(nombre, { clase: constante ? 'constante' : 'variable', sitio });
    return {
      tipo: 'asignar',
      sitio,
      operador: null,
      valor,
      lugar: { linea, desde, hasta: this.anterior().hasta },
    };
  }

  private asignacion(): Simple {
    const { lugar, texto } = this.actual();
    const hastaAqui = (): Lugar => ({ ...lugar, hasta: this.anterior().hasta });
    const uno: Expresion = { tipo: 'numero', valor: 1 };
    const antes = this.toma('++') ? '+' : this.toma('--') ? '-' : null;
    if (antes === null && ATOMICAS.some((atomica) => atomica === texto)) {
      return { tipo: 'evaluar', expresion: this.primaria(), lugar: hastaAqui() };
    }
    const nombre = this.nombre('una variable, un vector o una llamada');
    const quien = this.buscar(nombre);
    if (quien.clase === 'parametro' || quien.clase === 'constante') {
      this.fallar(
        `\`${nombre}\` no se puede cambiar: es ${quien.clase === 'constante' ? '`const`' : 'un parámetro'}.`,
      );
    }
    const posicion = quien.clase === 'vector' ? this.entreCorchetes(nombre) : null;
    let operador: OperadorBinario | null;
    let valor: Expresion;
    if (antes !== null) [operador, valor] = [antes, uno];
    else if (this.toma('++')) [operador, valor] = ['+', uno];
    else if (this.toma('--')) [operador, valor] = ['-', uno];
    else {
      const signo = ASIGNACIONES.get(this.actual().texto);
      if (signo === undefined)
        this.fallar(`Después de \`${nombre}\` va una asignación, como \`=\` o \`+=\`.`);
      this.posicion += 1;
      operador = signo;
      valor = this.expresion();
    }
    return quien.clase === 'vector'
      ? {
          tipo: 'guardar',
          vector: quien.vector,
          posicion: posicion ?? uno,
          operador,
          valor,
          lugar: hastaAqui(),
        }
      : { tipo: 'asignar', sitio: quien.sitio, operador, valor, lugar: hastaAqui() };
  }

  private entreCorchetes(nombre: string): Expresion {
    if (!this.hay('[')) this.fallar(`\`${nombre}\` es un vector: di qué elemento, como en \`${nombre}[0]\`.`);
    this.exige('[');
    const posicion = this.expresion();
    this.exige(']');
    return posicion;
  }

  private expresion(): Expresion {
    const condicion = this.binaria(1);
    if (!this.toma('?')) return condicion;
    const si = this.expresion();
    this.exige(':');
    return { tipo: 'eleccion', condicion, si, no: this.expresion() };
  }

  private binaria(minima: number): Expresion {
    let izquierda = this.unaria();
    for (;;) {
      const { clase, texto } = this.actual();
      if (clase !== 'signo' || !esBinario(texto) || PRECEDENCIA[texto] < minima) return izquierda;
      this.posicion += 1;
      const derecha = this.binaria(PRECEDENCIA[texto] + 1);
      izquierda = { tipo: 'binaria', operador: texto, izquierda, derecha };
    }
  }

  private unaria(): Expresion {
    const { clase, texto } = this.actual();
    if (clase !== 'signo' || !esUnario(texto)) return this.primaria();
    this.posicion += 1;
    return { tipo: 'unaria', operador: texto, operando: this.unaria() };
  }

  private primaria(): Expresion {
    if (this.toma('(')) {
      const dentro = this.expresion();
      this.exige(')');
      return dentro;
    }
    const { clase, texto } = this.actual();
    if (clase === 'numero') {
      this.posicion += 1;
      return { tipo: 'numero', valor: Number(texto) };
    }
    const indice = INDICES.find((suyo) => suyo === texto);
    if (indice !== undefined) {
      this.posicion += 1;
      return { tipo: 'indice', cual: indice };
    }
    if (/^(?:threadIdx|blockIdx|blockDim|gridDim)\b/u.test(texto)) {
      this.fallar('La rejilla de esta mesa tiene una sola dimensión: usa `.x`.');
    }
    const funcion = FUNCIONES.find((suya) => suya === texto);
    const atomica = ATOMICAS.find((suya) => suya === texto);
    if (funcion !== undefined || atomica !== undefined) {
      this.posicion += 1;
      return funcion === undefined && atomica !== undefined
        ? this.atomica(atomica)
        : { tipo: 'funcion', cual: funcion ?? 'abs', argumentos: this.argumentos(texto, '(') };
    }
    const nombre = this.nombre('una expresión');
    const quien = this.buscar(nombre);
    switch (quien.clase) {
      case 'variable':
      case 'constante':
        return { tipo: 'variable', sitio: quien.sitio };
      case 'parametro':
        return { tipo: 'parametro', numero: quien.numero };
      case 'vector':
        return { tipo: 'elemento', vector: quien.vector, posicion: this.entreCorchetes(nombre) };
    }
  }

  private atomica(cual: (typeof ATOMICAS)[number]): Expresion {
    this.exige('(');
    if (!this.toma('&'))
      this.fallar(`\`${cual}\` trabaja sobre una dirección, como en \`${cual}(&v[0], 1)\`.`);
    const nombre = this.nombre('el vector');
    const quien = this.buscar(nombre);
    if (quien.clase !== 'vector') this.fallar(`\`${nombre}\` no es un vector.`);
    const posicion = this.entreCorchetes(nombre);
    return { tipo: 'atomica', cual, vector: quien.vector, posicion, argumentos: this.argumentos(cual, ',') };
  }

  private argumentos(funcion: string, abre: '(' | ','): readonly Expresion[] {
    this.exige(abre);
    const argumentos = [this.expresion()];
    while (this.toma(',')) argumentos.push(this.expresion());
    this.exige(')');
    const lleva = Object.entries(ARGUMENTOS).find(([nombre]) => nombre === funcion)?.[1];
    if (argumentos.length !== lleva) this.fallar(`A \`${funcion}\` le sobran o le faltan argumentos.`);
    return argumentos;
  }
}

export function analizar(texto: string): Analisis {
  const lexico = partir(texto);
  if (!lexico.ok) return lexico;
  try {
    return { ok: true, kernel: new Analizador(lexico.piezas).kernel() };
  } catch (error) {
    if (error instanceof Fallo) return { ok: false, error: { linea: error.linea, mensaje: error.message } };
    throw error;
  }
}
