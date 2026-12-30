/** Lee el texto de un programa. Lo que no está en el trozo de Rust de la mesa se rechaza diciendo dónde. */
import { contar } from '../comun/lenguaje.ts';
import { acabaEnValor, daValor, FueraDeLaMesa } from './lenguaje.ts';
import type {
  Bloque,
  Cota,
  Estructura,
  Expresion,
  Funcion,
  NoSeEntiende,
  Operador,
  Parametro,
  Programa,
  Sentencia,
  TipoEscrito,
} from './lenguaje.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';

type Clase = 'nombre' | 'numero' | 'texto' | 'region' | 'signo' | 'fin';

interface Ficha {
  readonly clase: Clase;
  readonly texto: string;
  readonly linea: number;
  /** Lleva delante un comentario de los que documentan, con tres barras. */
  readonly documentada?: true;
}

const FICHAS =
  /(?<documento>\/\/(?:!|\/(?!\/))[^\n]*)|(?<blanco>[ \t\r]+|\/\/[^\n]*)|(?<salto>\n)|(?<texto>"(?:[^"\\\n]|\\.)*")|(?<region>'[a-z_][a-z0-9_]*)|(?<nombre>[A-Za-z_][A-Za-z0-9_]*(?:::[A-Za-z_][A-Za-z0-9_]*)*!?(?!=))|(?<numero>\d[\d_]*)|(?<signo>->|=>|==|!=|<=|>=|&&|\|\||\+=|-=|\*=|\.\.|[-+*/%=<>!&|.,;:(){}[\]#?'])/uy;

/** Lo que hay detrás de cada barra, dentro de un texto. En `malo` cae lo que Rust no entiende. */
const ESCAPES =
  /\\(?:["'\\nrt0]|x(?<corto>[0-7][\da-fA-F])|u\{(?<largo>[\da-fA-F](?:_*[\da-fA-F]){0,5}_*)\}|(?<malo>.))/gu;

/** El texto con las letras que se escriben por su número ya puestas, y sin las demás barras. */
function sinEscapes(texto: string, linea: number): string {
  let sale = '';
  let desde = 0;
  for (const { 0: todo, index, groups = {} } of texto.matchAll(ESCAPES)) {
    const numero = groups['corto'] ?? groups['largo']?.replaceAll('_', '');
    const letra = numero === undefined ? 32 : Number.parseInt(numero, 16);
    if (groups['malo'] !== undefined || letra > 0x10_ff_ff || (letra >= 0xd8_00 && letra <= 0xdf_ff))
      throw new FueraDeLaMesa(linea, `${citarCodigo(todo)} no quiere decir nada dentro de un texto`, true);
    sale += texto.slice(desde, index) + String.fromCodePoint(letra);
    desde = index + todo.length;
  }
  return sale + texto.slice(desde);
}

/** Un comentario que documenta va delante de una función, de una estructura, de un campo o de un `let`. */
function mirarDocumentos(fichas: readonly Ficha[]): void {
  let declara = '';
  fichas.forEach(({ texto, documentada = false, linea }, lugar) => {
    if (texto === 'fn' || texto === 'struct') declara = texto;
    if (!documentada || ['fn', 'struct', 'let'].includes(texto)) return;
    const esCampo = declara === 'struct' && fichas[lugar + 1]?.texto === ':';
    if (!esCampo)
      throw new FueraDeLaMesa(
        linea,
        'el comentario de tres barras que hay delante no documenta nada: para una nota suelta bastan dos',
      );
  });
}

function trocear(codigo: string): readonly Ficha[] {
  const fichas: Ficha[] = [];
  let linea = 1;
  let documentada = false;
  FICHAS.lastIndex = 0;
  while (FICHAS.lastIndex < codigo.length) {
    const desde = FICHAS.lastIndex;
    const grupos = FICHAS.exec(codigo)?.groups;
    if (grupos === undefined) {
      const [raro = ''] = codigo.slice(desde);
      throw new FueraDeLaMesa(linea, `no se esperaba ${citarCodigo(raro)}`);
    }
    if (grupos['salto'] !== undefined) linea += 1;
    const { documento } = grupos;
    if (documento?.startsWith('//!') === true && (fichas.length > 0 || documentada))
      throw new FueraDeLaMesa(linea, 'un comentario con `//!` solo puede ir al principio del programa', true);
    documentada ||= documento?.startsWith('///') === true;
    sinEscapes(grupos['texto'] ?? '', linea);
    for (const clase of ['texto', 'region', 'nombre', 'numero', 'signo'] as const) {
      const texto = grupos[clase];
      if (texto === undefined) continue;
      fichas.push(documentada ? { clase, texto, linea, documentada } : { clase, texto, linea });
      documentada = false;
    }
  }
  const fin: Ficha = { clase: 'fin', texto: '', linea };
  fichas.push(documentada ? { ...fin, documentada } : fin);
  mirarDocumentos(fichas);
  return fichas;
}

const PALABRAS: ReadonlySet<string> = new Set(
  (
    'as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod ' +
    'move mut pub ref return self Self static struct super trait true type unsafe use where while ' +
    // Las que Rust se ha guardado, aunque todavía no signifiquen nada.
    'abstract become box do final gen macro override priv try typeof unsized virtual yield'
  ).split(' '),
);

const SIN_NOMBRE = '`_` no guarda nada, y la mesa no lo entiende: hay que poner un nombre';

const COMPARAN: readonly Operador[] = ['==', '!=', '<', '>', '<=', '>='];
/** De menos a más fuerte; los de una misma fila se agrupan por la izquierda. */
const OPERADORES: readonly (readonly Operador[])[] = [['||'], ['&&'], COMPARAN, ['+', '-'], ['*']];

/** De una rama que acaba en `return` no se espera ningún valor. */
const salen = ({ sentencias }: Bloque): boolean => sentencias.at(-1)?.clase === 'devolver';

/** Un lector descendente: cada función consume las fichas de lo que lee. */
class Lector {
  private lugar = 0;
  private readonly fichas: Ficha[];
  constructor(fichas: readonly Ficha[]) {
    this.fichas = [...fichas];
  }

  private mira(cuantas = 0): Ficha {
    const ultima = this.fichas.at(-1) ?? { clase: 'fin', texto: '', linea: 1 };
    return this.fichas[this.lugar + cuantas] ?? ultima;
  }
  private toma(): Ficha {
    const ficha = this.mira();
    this.lugar += 1;
    return ficha;
  }
  private es(texto: string, cuantas = 0): boolean {
    const ficha = this.mira(cuantas);
    return ficha.texto === texto && ficha.clase !== 'texto';
  }
  private si(texto: string): boolean {
    if (!this.es(texto)) return false;
    this.lugar += 1;
    return true;
  }
  private tropezar(porque: string, noCompila = false): never {
    throw new FueraDeLaMesa(this.mira().linea, porque, noCompila);
  }
  private exige(texto: string): Ficha {
    if (this.es(texto)) return this.toma();
    const { clase, texto: hay } = this.mira();
    return this.tropezar(
      clase === 'fin'
        ? `el programa se acaba y falta \`${texto}\``
        : `se esperaba ${citarCodigo(texto)} y hay ${citarCodigo(hay)}`,
    );
  }
  /** `&&x` son dos referencias seguidas, y se leen de una en una. */
  private partir(): void {
    if (!this.es('&&')) return;
    const una = { ...this.mira(), texto: '&' };
    this.fichas.splice(this.lugar, 1, una, una);
  }
  private nombre(): string {
    const { clase, texto } = this.mira();
    if (texto === '_') return this.tropezar(SIN_NOMBRE);
    if (clase !== 'nombre' || PALABRAS.has(texto) || texto.includes('::') || texto.endsWith('!')) {
      return this.tropezar(
        clase === 'fin' ? 'falta un nombre al final' : `se esperaba un nombre y hay ${citarCodigo(texto)}`,
      );
    }
    return this.toma().texto;
  }
  private region(): string {
    const { clase, texto } = this.mira();
    if (clase !== 'region') {
      return this.tropezar(
        clase === 'fin'
          ? 'falta un tiempo de vida al final'
          : `se esperaba un tiempo de vida y hay ${citarCodigo(texto)}`,
      );
    }
    this.lugar += 1;
    return texto.slice(1);
  }
  /** Una lista separada por comas, con o sin coma al final, hasta el signo que la cierra. */
  private lista<T>(cierra: string, uno: () => T): readonly T[] {
    const todos: T[] = [];
    while (!this.es(cierra)) {
      todos.push(uno());
      if (!this.si(',')) break;
    }
    this.exige(cierra);
    return todos;
  }

  programa(): Programa {
    const estructuras: Estructura[] = [];
    const funciones: Funcion[] = [];
    while (this.mira().clase !== 'fin') {
      if (this.es('struct')) estructuras.push(this.estructura());
      else if (this.es('fn')) funciones.push(this.funcion());
      else
        this.tropezar(
          `fuera de las funciones solo puede haber \`struct\` y \`fn\`, y hay ${citarCodigo(this.mira().texto)}`,
        );
    }
    return { estructuras, funciones };
  }

  private regiones(): readonly string[] {
    return this.si('<') ? this.lista('>', () => this.region()) : [];
  }
  /** `<'a, 'b: 'a>`: los tiempos de vida de una función, y cuáles tienen que durar más que otros. */
  private conCotas(): Pick<Funcion, 'regiones' | 'cotas'> {
    const cotas: Cota[] = [];
    if (!this.si('<')) return { regiones: [] };
    const regiones = this.lista('>', () => {
      const mayor = this.region();
      for (let otra = this.si(':'); otra; otra = this.si('+')) cotas.push({ mayor, menor: this.region() });
      return mayor;
    });
    return cotas.length === 0 ? { regiones } : { regiones, cotas };
  }

  private estructura(): Estructura {
    const { linea } = this.exige('struct');
    const nombre = this.nombre();
    const regiones = this.regiones();
    this.exige('{');
    const campos = this.lista('}', () => {
      const campo = this.nombre();
      this.exige(':');
      return { nombre: campo, tipo: this.tipo() };
    });
    return { nombre, regiones, campos, linea };
  }

  private funcion(): Funcion {
    const { linea } = this.exige('fn');
    const nombre = this.nombre();
    const suyas = this.conCotas();
    this.exige('(');
    const parametros = this.lista(')', (): Parametro => {
      const cambia = this.si('mut');
      const suyo = this.nombre();
      this.exige(':');
      return { nombre: suyo, cambia, tipo: this.tipo() };
    });
    const devuelve: TipoEscrito = this.si('->') ? this.tipo() : { tipo: 'nada' };
    return { nombre, ...suyas, parametros, devuelve, cuerpo: this.bloque(true), linea };
  }

  private tipo(): TipoEscrito {
    this.partir();
    if (this.si('&')) {
      const region = this.mira().clase === 'region' ? this.region() : null;
      const exclusiva = this.si('mut');
      return { tipo: 'referencia', exclusiva, region, a: this.tipo() };
    }
    if (this.si('(')) {
      this.exige(')');
      return { tipo: 'nada' };
    }
    const nombre = this.nombre();
    if (nombre === 'Vec' || nombre === 'Box') {
      this.exige('<');
      const de = this.tipo();
      this.exige('>');
      return { tipo: nombre === 'Vec' ? 'vec' : 'box', de };
    }
    return { tipo: 'nombre', nombre, regiones: this.regiones() };
  }

  /** `conValor` admite una última expresión sin punto y coma, o un `if` con una en cada rama. */
  private bloque(conValor: boolean): Bloque {
    this.exige('{');
    const sentencias: Sentencia[] = [];
    let valor: Expresion | null = null;
    while (!this.es('}')) {
      if (this.mira().clase === 'fin') this.tropezar('falta cerrar una llave');
      const anterior = sentencias.at(-1);
      if (valor !== null) this.tropezar('falta un punto y coma en la línea de antes');
      if (anterior !== undefined && daValor(anterior))
        this.tropezar('nadie se queda con el valor que da el `if` de antes', true);
      const leida = this.es('if') ? this.condicional(this.mira().linea, conValor) : this.sentencia();
      if ('clase' in leida) sentencias.push(leida);
      else ({ valor } = leida);
    }
    if (valor !== null && !conValor)
      this.tropezar('un bloque no puede dejar un valor: falta un punto y coma');
    return { sentencias, valor, cierra: this.toma().linea };
  }

  /** Una sentencia, o el valor final del bloque si la expresión no lleva punto y coma. */
  private sentencia(): Sentencia | { readonly valor: Expresion } {
    const { linea, texto } = this.mira();
    switch (texto) {
      case 'let':
        return this.sea(linea);
      case 'while': {
        this.lugar += 1;
        const condicion = this.expresion(false);
        return { clase: 'mientras', condicion, cuerpo: this.bloque(false), linea };
      }
      case 'loop':
        this.lugar += 1;
        return { clase: 'bucle', cuerpo: this.bloque(false), linea };
      case '{':
        return { clase: 'bloque', cuerpo: this.bloque(false), linea };
      case 'break':
      case 'continue':
        this.lugar += 1;
        this.exige(';');
        return { clase: texto === 'break' ? 'salir' : 'seguir', linea };
      case 'return': {
        this.lugar += 1;
        const valor = this.es(';') ? null : this.expresion(true);
        this.exige(';');
        return { clase: 'devolver', valor, linea };
      }
      case 'println!':
        return this.mostrar(linea);
      default:
        return this.deExpresion(linea);
    }
  }

  private sea(linea: number): Sentencia {
    this.exige('let');
    const cambia = this.si('mut');
    const nombre = this.nombre();
    const tipo = this.si(':') ? this.tipo() : null;
    const valor = this.si('=') ? this.expresion(true) : null;
    this.exige(';');
    return { clase: 'sea', nombre, cambia, tipo, valor, linea };
  }

  private condicional(linea: number, conValor: boolean): Sentencia {
    this.exige('if');
    const condicion = this.expresion(false);
    const entonces = this.bloque(conValor);
    let siNo: Bloque | null = null;
    if (this.si('else')) {
      const { linea: suya } = this.mira();
      siNo = this.es('if')
        ? { sentencias: [this.condicional(suya, conValor)], valor: null, cierra: this.mira(-1).linea }
        : this.bloque(conValor);
    }
    const [una, otra] = [acabaEnValor(entonces), siNo !== null && acabaEnValor(siNo)];
    if (una && siNo === null)
      throw new FueraDeLaMesa(linea, 'un `if` que da un valor necesita un `else`', true);
    if (siNo !== null && una !== otra && !salen(una ? siNo : entonces))
      throw new FueraDeLaMesa(linea, 'una rama del `if` da un valor y la otra no', true);
    return { clase: 'si', condicion, entonces, siNo, linea };
  }

  private mostrar(linea: number): Sentencia {
    this.lugar += 1;
    this.exige('(');
    const { clase, texto } = this.toma();
    if (clase !== 'texto') this.tropezar('`println!` empieza por un texto entre comillas');
    const valores = this.si(',') ? this.lista(')', () => this.expresion(true)) : [];
    if (valores.length === 0 && this.mira(-1).texto !== ')') this.exige(')');
    this.exige(';');
    const sinDobles = sinEscapes(texto, linea).replaceAll(/\{\{|\}\}/gu, '');
    /** Los de `{nota}`, que se leen como si fueran detrás de la coma. */
    const dentro = [...sinDobles.matchAll(/\{([A-Za-z_][A-Za-z0-9_]*)\}/gu)].map(([, nombre = '']) => nombre);
    const partes = sinDobles.replaceAll(/\{[A-Za-z_][A-Za-z0-9_]*\}/gu, '').split('{}');
    if (partes.some((parte) => /[{}]/u.test(parte)))
      throw new FueraDeLaMesa(linea, 'la mesa solo entiende `{}` y `{nombre}`');
    const huecos = partes.length - 1;
    if (huecos !== valores.length) {
      throw new FueraDeLaMesa(
        linea,
        `el texto tiene ${contar(huecos, 'hueco', 'huecos')} \`{}\` y hay ${contar(valores.length, 'valor', 'valores')}`,
        true,
      );
    }
    const nombrados = [...new Set(dentro)].map((nombre): Expresion => ({ clase: 'variable', nombre, linea }));
    return { clase: 'mostrar', valores: [...valores, ...nombrados], linea };
  }

  private deExpresion(linea: number): Sentencia | { readonly valor: Expresion } {
    const lugar = this.expresion(true);
    if (this.si('=')) {
      const valor = this.expresion(true);
      this.exige(';');
      return { clase: 'asignar', lugar, valor, linea };
    }
    for (const [signo, operador] of [
      ['+=', '+'],
      ['-=', '-'],
      ['*=', '*'],
    ] as const) {
      if (!this.si(signo)) continue;
      const valor = this.expresion(true);
      this.exige(';');
      return { clase: 'operar-y-asignar', operador, lugar, valor, linea };
    }
    if (this.si(';')) return { clase: 'expresion', valor: lugar, linea };
    return { valor: lugar };
  }

  /** `conLlaves` permite `Punto { … }`, que en la condición de un `if` se confundiría con su bloque. */
  private expresion(conLlaves: boolean, fila = 0): Expresion {
    const operadores = OPERADORES[fila];
    if (operadores === undefined) return this.prefijo(conLlaves);
    let izquierda = this.expresion(conLlaves, fila + 1);
    for (;;) {
      const operador = operadores.find((uno) => this.es(uno));
      if (operador === undefined) return izquierda;
      const { linea } = izquierda;
      this.lugar += 1;
      const derecha = this.expresion(conLlaves, fila + 1);
      if (operadores === COMPARAN && COMPARAN.some((uno) => this.es(uno)))
        this.tropezar('dos comparaciones seguidas necesitan paréntesis que digan cuál va primero', true);
      izquierda = { clase: 'operar', operador, izquierda, derecha, linea };
    }
  }

  private prefijo(conLlaves: boolean): Expresion {
    const { linea } = this.mira();
    if (this.si('*')) return { clase: 'seguir', de: this.prefijo(conLlaves), linea };
    if (this.si('!')) return { clase: 'negar', de: this.prefijo(conLlaves), linea };
    this.partir();
    if (this.si('&')) {
      const exclusiva = this.si('mut');
      return { clase: 'prestar', exclusiva, de: this.prefijo(conLlaves), linea };
    }
    return this.sufijos(this.simple(conLlaves));
  }

  private sufijos(primera: Expresion): Expresion {
    let expresion = primera;
    for (;;) {
      const { linea } = expresion;
      if (this.si('[')) {
        const indice = this.expresion(true);
        this.exige(']');
        expresion = { clase: 'indice', de: expresion, indice, linea };
      } else if (this.si('.')) {
        const nombre = this.nombre();
        expresion = this.si('(')
          ? {
              clase: 'metodo',
              de: expresion,
              metodo: nombre,
              argumentos: this.lista(')', () => this.expresion(true)),
              linea,
            }
          : { clase: 'campo', de: expresion, campo: nombre, linea };
      } else return expresion;
    }
  }

  private simple(conLlaves: boolean): Expresion {
    const { clase, texto, linea } = this.mira();
    if (clase === 'numero') {
      this.lugar += 1;
      return { clase: 'numero', valor: BigInt(texto.replaceAll('_', '')), linea };
    }
    if (clase === 'texto') {
      this.lugar += 1;
      return { clase: 'texto', valor: texto.slice(1, -1), linea };
    }
    if (this.si('(')) {
      const dentro = this.expresion(true);
      this.exige(')');
      return dentro;
    }
    if (texto === 'true' || texto === 'false') {
      this.lugar += 1;
      return { clase: 'logico', valor: texto === 'true', linea };
    }
    if (texto === 'vec!') {
      this.lugar += 1;
      this.exige('[');
      return { clase: 'vec', elementos: this.lista(']', () => this.expresion(true)), linea };
    }
    if (clase !== 'nombre' || PALABRAS.has(texto) || texto.endsWith('!')) {
      return this.tropezar(
        clase === 'fin' ? 'el programa se acaba a medias' : `no se esperaba ${citarCodigo(texto)}`,
      );
    }
    if (texto === '_') return this.tropezar(SIN_NOMBRE);
    this.lugar += 1;
    if (this.si('('))
      return {
        clase: 'llamar',
        funcion: texto,
        argumentos: this.lista(')', () => this.expresion(true)),
        linea,
      };
    if (texto.includes('::')) return this.tropezar(`la mesa no conoce \`${texto}\``);
    if (conLlaves && this.es('{') && /^[A-Z]/u.test(texto)) {
      this.lugar += 1;
      const campos = this.lista('}', () => {
        const nombre = this.nombre();
        this.exige(':');
        return { nombre, valor: this.expresion(true) };
      });
      return { clase: 'estructura', nombre: texto, campos, linea };
    }
    return { clase: 'variable', nombre: texto, linea };
  }
}

export function leerPrograma(codigo: string): Programa | NoSeEntiende {
  try {
    return new Lector(trocear(codigo)).programa();
  } catch (error) {
    if (error instanceof FueraDeLaMesa) return error.contar();
    throw error;
  }
}
