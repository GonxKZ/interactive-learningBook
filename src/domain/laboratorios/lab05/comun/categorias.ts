/**
 * El tipo y la categoría de valor de cada expresión de C++, con la regla de la norma que lo dice.
 *
 * Se recorre el árbol de dentro hacia fuera, como hace el compilador: para saber qué es `f(x).n` hay que
 * saber antes qué es `f(x)`. De cada nodo sale su tipo, que nunca es una referencia ([expr.type] ¶1), y su
 * categoría, que contesta a dos preguntas: si la expresión dice de qué objeto habla, y si ese objeto se
 * puede vaciar porque nadie más va a usarlo ([basic.lval] ¶1).
 *
 * Lo que este juez no sabe tasar lo dice: es distinto de que la expresión esté mal.
 */
import { analizar } from './analizador.ts';
import type { Analisis } from './analizador.ts';
import type {
  AccesoAMiembro,
  Binaria,
  Condicional,
  Construccion,
  Expresion,
  IdNodo,
  Indice,
  Literal,
  Llamada,
  Molde,
  NombreEnExpresion,
  OperadorDeTipo,
  Sufija,
  Unaria,
} from './arbol.ts';
import {
  admiteCalificar,
  comoValor,
  constante,
  convertir,
  decaer,
  elegir,
  EN_LOS_PUNTOS,
  esAritmetico,
  esClase,
  esEntero,
  esEnum,
  esEnumSuelto,
  esNulo,
  promocionar,
  similares,
  tipoComun,
} from './conversiones.ts';
import type { Categoria, Constructores, Conversion, Operando } from './conversiones.ts';
import { entornoDe } from './entorno.ts';
import type { Conocido, Entorno } from './entorno.ts';
import { largoDeCadena } from './inicializar.ts';
import { entender, marcadorDe, valorDeLiteral } from './significado.ts';
import type { Significado } from './significado.ts';
import { calificar, cvDe, escribirTipo, esVoid, fundamental, mismoTipo, sinCv, SIN_CV } from './tipos.ts';
import type { Tipo, TipoFuncion } from './tipos.ts';

export interface Juicio extends Operando {
  /** Por qué es eso y no otra cosa, en una frase. */
  readonly porque: string;
  /** Dónde lo dice la norma: «[expr.call] ¶13». */
  readonly regla: string;
  /** El tipo con el que se declaró lo que nombra: es lo que da `decltype(e)` sin paréntesis. */
  readonly declarado: Tipo | null;
  /** La función que se ha elegido, si la expresión llama a una. */
  readonly elegida: Conocido | null;
}

export interface FalloDeExpresion {
  /** `error` si no compila; `limite` si compila o no, pero esta mesa no lo sabe. */
  readonly clase: 'error' | 'limite';
  readonly mensaje: string;
  readonly regla: string | null;
  readonly nodo: IdNodo;
  readonly desde: number;
  readonly hasta: number;
}

export interface Juicios {
  /** De dentro hacia fuera, en el orden en que hacen falta. */
  readonly juicios: ReadonlyMap<IdNodo, Juicio>;
  readonly fallo: FalloDeExpresion | null;
}

class FalloAlJuzgar extends Error {
  readonly fallo: FalloDeExpresion;
  constructor(fallo: FalloDeExpresion) {
    super(fallo.mensaje);
    this.name = 'FalloAlJuzgar';
    this.fallo = fallo;
  }
}

const BOOL = fundamental('bool');
const TAMANO = fundamental('unsigned long');
const NULO: Tipo = { clase: 'nombrado', nombre: 'std::nullptr_t', clave: null, completo: true, cv: SIN_CV };

/** Apartado de la norma de cada operador que trae el lenguaje. */
const REGLA_BINARIA: Readonly<Record<string, string>> = {
  '*': '[expr.mul] ¶3',
  '/': '[expr.mul] ¶4',
  '%': '[expr.mul] ¶4',
  '+': '[expr.add] ¶1',
  '-': '[expr.add] ¶1',
  '<<': '[expr.shift] ¶1',
  '>>': '[expr.shift] ¶1',
  '<': '[expr.rel] ¶1',
  '>': '[expr.rel] ¶1',
  '<=': '[expr.rel] ¶1',
  '>=': '[expr.rel] ¶1',
  '==': '[expr.eq] ¶1',
  '!=': '[expr.eq] ¶1',
  '&': '[expr.bit.and] ¶1',
  '^': '[expr.xor] ¶1',
  '|': '[expr.or] ¶1',
  '&&': '[expr.log.and] ¶1',
  '||': '[expr.log.or] ¶1',
};

interface Datos {
  readonly tipo: Tipo;
  readonly categoria: Categoria;
  readonly porque: string;
  readonly regla: string;
  readonly nulo?: boolean;
  readonly declarado?: Tipo | null;
  readonly elegida?: Conocido | null;
}

const juicioDe = (datos: Datos): Juicio => ({ nulo: false, declarado: null, elegida: null, ...datos });

/** Una función que se puede llamar: su tipo, de quién es y sobre qué objeto. */
interface Llamable {
  readonly conocido: Conocido | null;
  readonly tipo: TipoFuncion;
  readonly objeto: Operando | null;
}

class Juez {
  readonly juicios = new Map<IdNodo, Juicio>();
  private readonly texto: string;
  private readonly entorno: Entorno;
  private readonly tipos: Significado['tipos'];
  private readonly enumeradores: Significado['enumeradores'];
  private readonly leerTipo: (texto: string) => Tipo | null;
  private readonly constructores: Constructores;

  constructor(
    texto: string,
    entorno: Entorno,
    { tipos, enumeradores }: Pick<Significado, 'tipos' | 'enumeradores'>,
    leerTipo: (texto: string) => Tipo | null,
  ) {
    this.texto = texto;
    this.entorno = entorno;
    this.tipos = tipos;
    this.enumeradores = enumeradores;
    this.leerTipo = leerTipo;
    this.constructores = (clase) =>
      this.constructoresDe(clase).flatMap(({ tipo, explicito, obligatorios }) =>
        tipo.clase === 'funcion' && !explicito && obligatorios <= 1 ? [tipo] : [],
      );
  }

  // ─── Fallos ─────────────────────────────────────────────────────────────────────────────────

  private mal(donde: Expresion, mensaje: string, regla: string): FalloAlJuzgar {
    const { id: nodo, desde, hasta } = donde;
    return new FalloAlJuzgar({ clase: 'error', mensaje, regla, nodo, desde, hasta });
  }

  private limite(donde: Expresion, mensaje: string): FalloAlJuzgar {
    const { id: nodo, desde, hasta } = donde;
    return new FalloAlJuzgar({ clase: 'limite', mensaje, regla: null, nodo, desde, hasta });
  }

  private escrita({ desde, hasta }: Expresion): string {
    return `\`${this.texto.slice(desde, hasta).replace(/\s+/gu, ' ')}\``;
  }

  // ─── El recorrido ───────────────────────────────────────────────────────────────────────────

  juzgar(expresion: Expresion): Juicio {
    const juicio = this.segunClase(expresion);
    this.juicios.set(expresion.id, juicio);
    return juicio;
  }

  private segunClase(expresion: Expresion): Juicio {
    switch (expresion.clase) {
      case 'literal':
        return this.literal(expresion);
      case 'nombre':
        return this.nombre(expresion);
      case 'parentesis':
        return {
          ...this.juzgar(expresion.dentro),
          porque: 'Los paréntesis no cambian ni el tipo ni la categoría de lo que hay dentro.',
          regla: '[expr.prim.paren] ¶1',
          declarado: null,
        };
      case 'unaria':
        return this.unaria(expresion);
      case 'sufija':
        return this.sufija(expresion);
      case 'binaria':
        return this.binaria(expresion);
      case 'condicional':
        return this.condicional(expresion);
      case 'llamada':
        return this.llamada(expresion);
      case 'indice':
        return this.indice(expresion);
      case 'acceso':
        return this.acceso(expresion);
      case 'de-tipo':
        return this.deTipo(expresion);
      case 'construccion':
        return this.construccion(expresion);
      case 'molde':
        return this.molde(expresion);
      case 'designada':
      case 'llaves':
        throw this.limite(
          expresion,
          'Una lista entre llaves no es una expresión: no tiene tipo ni categoría.',
        );
      case 'requiere':
        return juicioDe({
          tipo: BOOL,
          categoria: 'prvalue',
          porque: 'Un `requires` vale `true` si todo lo que pide compila, y `false` si algo no compila.',
          regla: '[expr.prim.req.general] ¶2',
        });
      case 'opaca':
        throw this.limite(expresion, 'Esta mesa no desmonta lo que hay aquí.');
    }
  }

  private literal(literal: Literal): Juicio {
    const regla = '[expr.prim.literal] ¶1';
    if (literal.forma === 'cadena') {
      const prefijo = /^(?:u8|u|U|L)?/u.exec(literal.texto)?.[0] ?? '';
      const de = fundamental(
        { u8: 'char8_t', u: 'char16_t', U: 'char32_t', L: 'wchar_t' }[prefijo] ?? 'char',
        ['const'],
      );
      return juicioDe({
        tipo: { clase: 'array', de, limite: largoDeCadena(literal.texto) + 1 },
        categoria: 'lvalue',
        porque:
          'Una cadena entre comillas es un array que está guardado en algún sitio del programa: tiene dirección.',
        regla,
      });
    }
    return juicioDe({
      tipo: literal.forma === 'nulo' ? NULO : fundamental(nombreDelLiteral(literal)),
      categoria: 'prvalue',
      porque: 'Un literal es un valor escrito a mano. No está guardado en ningún objeto.',
      regla,
      nulo:
        literal.forma === 'nulo' ||
        (literal.forma === 'entero' && valorDeLiteral(literal.texto, 'entero') === 0),
    });
  }

  private buscar(nombre: string): readonly Conocido[] {
    const normal = nombre.replace(/^::/u, '');
    const corte = normal.lastIndexOf('::');
    if (corte === -1) return this.entorno.libres.get(normal) ?? [];
    return this.entorno.clases.get(normal.slice(0, corte))?.get(normal.slice(corte + 2)) ?? [];
  }

  private nombre(expresion: NombreEnExpresion): Juicio {
    const [conocido, otro] = this.buscar(expresion.nombre);
    const deEnum = this.enumeradores.get(expresion.nombre.replace(/^::/u, ''));
    if (conocido === undefined && deEnum !== undefined) {
      return this.valor(
        deEnum,
        'Es el nombre de un valor, y no el de un objeto.',
        '[expr.prim.id.unqual] ¶3',
      );
    }
    if (conocido === undefined) {
      if (expresion.nombre.startsWith('std::')) {
        throw this.limite(expresion, `Esta mesa no sabe cómo es ${this.escrita(expresion)} por dentro.`);
      }
      throw this.mal(expresion, `Nadie ha declarado ${this.escrita(expresion)}.`, '[basic.lookup.unqual] ¶1');
    }
    if (otro !== undefined) {
      throw this.limite(
        expresion,
        `Hay varias ${this.escrita(expresion)}, y solo se sabe cuál es al llamarla con sus argumentos.`,
      );
    }
    this.comprobarConocido(expresion, conocido);
    if (conocido.que === 'miembro' && !conocido.estatico) {
      throw this.mal(
        expresion,
        `${this.escrita(expresion)} es un dato de cada objeto: hay que decir de cuál, como en \`s.n\`.`,
        '[expr.prim.id.general] ¶3',
      );
    }
    return this.loNombrado(conocido);
  }

  private comprobarConocido(expresion: Expresion, { tipo, nombre, enPlantilla }: Conocido): void {
    if (enPlantilla) {
      throw this.limite(
        expresion,
        `\`${nombre}\` es una plantilla, y deducir sus tipos es cosa de la otra mesa.`,
      );
    }
    if (
      marcadorDe(tipo) !== null ||
      (tipo.clase === 'funcion' && tipo.devuelve !== null && marcadorDe(tipo.devuelve) !== null)
    ) {
      throw this.limite(
        expresion,
        `El tipo de \`${nombre}\` lo deduce el compilador, y eso es cosa de la otra mesa.`,
      );
    }
  }

  private loNombrado(conocido: Conocido): Juicio {
    const { tipo } = conocido;
    const deReferencia = tipo.clase === 'referencia';
    const porque =
      tipo.clase === 'funcion'
        ? 'Es el nombre de una función: dice de cuál se habla.'
        : deReferencia && tipo.valor === 'rvalue'
          ? 'Tiene nombre, así que se puede volver a usar. Que se declarase con `&&` dice a qué se puede ligar, y no lo que es al nombrarlo.'
          : 'Es el nombre de una variable: dice de qué objeto se habla, y ese objeto sigue ahí después.';
    return juicioDe({
      tipo: deReferencia ? tipo.a : tipo,
      categoria: 'lvalue',
      porque,
      regla: '[expr.prim.id.unqual] ¶3',
      declarado: tipo,
      elegida: tipo.clase === 'funcion' ? conocido : null,
    });
  }

  // ─── Operadores de uno ──────────────────────────────────────────────────────────────────────

  private unaria(expresion: Unaria): Juicio {
    const { operador, operando } = expresion;
    if (operador === '&') return this.direccion(expresion);
    if (operador === 'throw' || operador === 'delete' || operador === 'new' || operador === 'co_await') {
      throw this.limite(expresion, `\`${operador}\` no se tasa en esta mesa.`);
    }
    const suyo = this.juzgar(operando);
    if (operador === 'sizeof' || operador === 'alignof') return this.medida(expresion, suyo.tipo);
    if (operador === 'noexcept')
      return this.valor(
        BOOL,
        'Una pregunta al compilador: su respuesta es un valor.',
        '[expr.unary.noexcept] ¶2',
      );
    if (esClase(suyo.tipo) && !esNulo(suyo.tipo)) return this.operadorDeClase(expresion, operador, [suyo]);
    const tipo = comoValor(suyo.tipo);
    switch (operador) {
      case '*':
        if (tipo.clase !== 'puntero') {
          throw this.mal(
            expresion,
            `\`*\` va delante de un puntero, y ${this.escrita(operando)} es de tipo \`${escribirTipo(suyo.tipo)}\`.`,
            '[expr.unary.op] ¶1',
          );
        }
        if (esVoid(tipo.a)) {
          throw this.mal(
            expresion,
            'Un `void*` no dice qué hay en esa dirección, y no se puede seguir.',
            '[expr.unary.op] ¶1',
          );
        }
        return juicioDe({
          tipo: tipo.a,
          categoria: 'lvalue',
          porque:
            'Seguir un puntero lleva a un objeto que ya existe: tiene dirección, la que guarda el puntero.',
          regla: '[expr.unary.op] ¶1',
        });
      case '++':
      case '--':
        this.exigirModificable(expresion, operando, suyo);
        return juicioDe({
          tipo: suyo.tipo,
          categoria: 'lvalue',
          porque: `Cambia ${this.escrita(operando)} y devuelve ese mismo objeto, ya cambiado.`,
          regla: '[expr.pre.incr] ¶1',
        });
      case '!':
        this.exigirCondicion(expresion, operando, suyo);
        return this.valor(BOOL, 'El resultado es un `bool` recién calculado.', '[expr.unary.op] ¶9');
      default: {
        const sirve =
          esAritmetico(tipo) || esEnumSuelto(tipo) || (operador === '+' && tipo.clase === 'puntero');
        if (!sirve || (operador === '~' && !esEntero(promocionar(tipo)))) {
          throw this.mal(
            expresion,
            `\`${operador}\` no se puede aplicar a un \`${escribirTipo(suyo.tipo)}\`.`,
            '[expr.unary.op] ¶7',
          );
        }
        return this.valor(
          promocionar(tipo),
          'El resultado es un número recién calculado. No está en ningún objeto.',
          '[expr.unary.op] ¶2',
        );
      }
    }
  }

  private valor(tipo: Tipo, porque: string, regla: string): Juicio {
    return juicioDe({ tipo, categoria: 'prvalue', porque, regla });
  }

  private direccion(expresion: Unaria): Juicio {
    const { operando } = expresion;
    if (operando.clase === 'nombre' && operando.nombre.includes('::')) {
      const [conocido, otro] = this.buscar(operando.nombre);
      const deObjeto = conocido !== undefined && !conocido.estatico && !conocido.conObjeto;
      if (deObjeto && otro === undefined && (conocido.que === 'miembro' || conocido.que === 'metodo')) {
        if (conocido.tipo.clase === 'referencia') {
          throw this.mal(expresion, 'No hay punteros a un miembro que sea una referencia.', '[dcl.mptr] ¶4');
        }
        const de = operando.nombre.slice(0, operando.nombre.lastIndexOf('::')).replace(/^::/u, '');
        return this.valor(
          { clase: 'miembro', de, a: conocido.tipo, cv: SIN_CV },
          'No es una dirección: dice qué miembro es, para usarlo después con cualquier objeto de la clase.',
          '[expr.unary.op] ¶3',
        );
      }
    }
    const suyo = this.juzgar(operando);
    if (suyo.categoria !== 'lvalue') {
      const que =
        suyo.categoria === 'xvalue'
          ? 'un xvalue: su objeto está a punto de quedarse sin nadie que lo use'
          : 'un prvalue: todavía no es ningún objeto';
      throw this.mal(
        expresion,
        `\`&\` pide un lvalue, y ${this.escrita(operando)} es ${que}.`,
        '[expr.unary.op] ¶3',
      );
    }
    return this.valor(
      { clase: 'puntero', a: suyo.tipo, cv: SIN_CV },
      'La dirección es un valor nuevo. El objeto del que se ha tomado sigue donde estaba.',
      '[expr.unary.op] ¶3',
    );
  }

  private sufija(expresion: Sufija): Juicio {
    const { operador, operando } = expresion;
    const suyo = this.juzgar(operando);
    if (operador !== '++' && operador !== '--')
      throw this.limite(expresion, `\`${operador}\` no se tasa en esta mesa.`);
    if (esClase(suyo.tipo)) {
      const cero = { tipo: fundamental('int'), categoria: 'prvalue', nulo: true } as const;
      return this.operadorDeClase(expresion, operador, [suyo, cero]);
    }
    this.exigirModificable(expresion, operando, suyo);
    return this.valor(
      sinCv(suyo.tipo),
      `Da el valor que ${this.escrita(operando)} tenía antes de cambiar. Ese valor ya no está en ningún objeto.`,
      '[expr.post.incr] ¶1',
    );
  }

  /** Lo que piden `++` y `--`: un lvalue que se pueda cambiar, de un tipo que tenga siguiente. */
  private exigirModificable(expresion: Expresion, operando: Expresion, { tipo, categoria }: Juicio): void {
    const regla = '[expr.pre.incr] ¶1';
    if (categoria !== 'lvalue') {
      throw this.mal(
        expresion,
        `Hace falta un objeto que cambiar, y ${this.escrita(operando)} es un ${categoria}.`,
        regla,
      );
    }
    if (cvDe(tipo).includes('const')) {
      throw this.mal(expresion, `${this.escrita(operando)} es \`const\` y no se puede cambiar.`, regla);
    }
    if (tipo.clase === 'fundamental' && tipo.nombre === 'bool') {
      throw this.mal(expresion, 'Desde C++17, `++` y `--` no se aplican a un `bool`.', regla);
    }
    const deObjetos =
      tipo.clase === 'puntero' && !esVoid(tipo.a) && tipo.a.clase !== 'funcion' && estaCompleto(tipo.a);
    if (!esAritmetico(tipo) && !deObjetos) {
      throw this.mal(expresion, `Un \`${escribirTipo(tipo)}\` no tiene valor siguiente ni anterior.`, regla);
    }
  }

  private exigirCondicion(expresion: Expresion, operando: Expresion, { tipo }: Juicio): void {
    const suyo = comoValor(tipo);
    if (
      esAritmetico(suyo) ||
      esEnumSuelto(suyo) ||
      esNulo(suyo) ||
      suyo.clase === 'puntero' ||
      suyo.clase === 'miembro'
    )
      return;
    if (esClase(suyo))
      throw this.limite(
        expresion,
        `Para usar ${this.escrita(operando)} como condición, su clase necesita un \`operator bool\`, y aquí no se miran.`,
      );
    throw this.mal(
      expresion,
      `${this.escrita(operando)} no se puede leer como un sí o un no.`,
      '[conv.general] ¶4',
    );
  }

  // ─── Operadores de dos ──────────────────────────────────────────────────────────────────────

  private binaria(expresion: Binaria): Juicio {
    const { operador, izquierda, derecha } = expresion;
    const una = this.juzgar(izquierda);
    const otra = this.juzgar(derecha);
    if (operador === '.*' || operador === '->*') return this.porPunteroAMiembro(expresion, una, otra);
    if (operador === '=' || /^(?:[-+*/%&|^]|<<|>>)=$/u.test(operador))
      return this.asignacion(expresion, una, otra);
    const conClase = [una, otra].some(({ tipo }) => esClase(tipo) && !esNulo(tipo));
    if (conClase && (operador !== ',' || this.hayOperador(',', [una, otra]))) {
      return this.operadorDeClase(expresion, operador, [una, otra]);
    }
    if (operador === ',') {
      return {
        ...otra,
        porque: 'La coma tira lo de la izquierda y es exactamente lo de la derecha.',
        regla: '[expr.comma] ¶1',
        declarado: null,
      };
    }
    const regla = REGLA_BINARIA[operador];
    if (regla === undefined) throw this.limite(expresion, `\`${operador}\` no se tasa en esta mesa.`);
    const [a, b] = [comoValor(una.tipo), comoValor(otra.tipo)];
    const no = () =>
      this.mal(
        expresion,
        `\`${operador}\` no se puede aplicar a \`${escribirTipo(una.tipo)}\` y \`${escribirTipo(otra.tipo)}\`.`,
        regla,
      );
    if (operador === '&&' || operador === '||') {
      this.exigirCondicion(expresion, izquierda, una);
      this.exigirCondicion(expresion, derecha, otra);
      return this.valor(BOOL, 'El resultado es un `bool` recién calculado.', regla);
    }
    const numeros = [a, b].every((tipo) => esAritmetico(tipo) || esEnumSuelto(tipo));
    if (/^(?:[<>]=?|[=!]=)$/u.test(operador)) {
      const mismoEnum = esEnum(a) && mismoTipo(a, b);
      const comparables =
        mismoEnum ||
        (numeros
          ? !(esEnum(a) && esEnum(b))
          : this.punteroComun(una, otra, /^[=!]/u.test(operador)) !== null);
      if (!comparables) throw no();
      return this.valor(BOOL, 'El resultado es un `bool` recién calculado.', regla);
    }
    const porque = 'El resultado es un valor recién calculado. No está en ningún objeto.';
    if (numeros) {
      const deEnteros = ['%', '&', '|', '^', '<<', '>>'].includes(operador);
      if (deEnteros && ![a, b].every((tipo) => esEntero(promocionar(tipo)))) throw no();
      const desplaza = operador === '<<' || operador === '>>';
      return this.valor(desplaza ? promocionar(a) : tipoComun(a, b), porque, regla);
    }
    const conPuntero = this.aritmeticaDePunteros(operador, a, b);
    if (conPuntero === null) throw no();
    return this.valor(conPuntero, porque, regla);
  }

  private aritmeticaDePunteros(operador: string, a: Tipo, b: Tipo): Tipo | null {
    const recorre = (tipo: Tipo) =>
      tipo.clase === 'puntero' && !esVoid(tipo.a) && tipo.a.clase !== 'funcion' && estaCompleto(tipo.a);
    const cuenta = (tipo: Tipo) => esEntero(tipo) || esEnumSuelto(tipo);
    if (operador === '+' && recorre(a) && cuenta(b)) return a;
    if (operador === '+' && cuenta(a) && recorre(b)) return b;
    if (operador === '-' && recorre(a) && cuenta(b)) return a;
    if (operador === '-' && recorre(a) && recorre(b) && similares(a, b)) return fundamental('long');
    return null;
  }

  /** El tipo en el que se ponen de acuerdo dos punteros ([expr.type] ¶3), o `null` si no hay ninguno. */
  private punteroComun(una: Operando, otra: Operando, conNulo = true): Tipo | null {
    const [a, b] = [comoValor(una.tipo), comoValor(otra.tipo)];
    const [nulaA, nulaB] = [una.nulo || esNulo(a), otra.nulo || esNulo(b)];
    if (nulaA && nulaB) return conNulo && (esNulo(a) || esNulo(b)) ? NULO : null;
    if (nulaA) return conNulo && (b.clase === 'puntero' || b.clase === 'miembro') ? b : null;
    if (nulaB) return conNulo && (a.clase === 'puntero' || a.clase === 'miembro') ? a : null;
    if (a.clase === 'miembro' && b.clase === 'miembro')
      return conNulo && a.de === b.de ? this.calificacionComun(a, b) : null;
    if (a.clase !== 'puntero' || b.clase !== 'puntero') return null;
    if (esVoid(a.a) !== esVoid(b.a)) {
      const deObjeto = esVoid(a.a) ? b.a : a.a;
      if (deObjeto.clase === 'funcion') return null;
      return {
        clase: 'puntero',
        a: calificar(calificar(fundamental('void'), cvDe(a.a)), cvDe(b.a)),
        cv: SIN_CV,
      };
    }
    return this.calificacionComun(a, b);
  }

  /** De `int*` y `const int*`, `const int*`. Solo se busca entre los dos: el caso cruzado se deja fuera. */
  private calificacionComun(a: Tipo, b: Tipo): Tipo | null {
    if ((a.clase !== 'puntero' && a.clase !== 'miembro') || a.clase !== b.clase) return null;
    if (admiteCalificar(a.a, b.a)) return b;
    return admiteCalificar(b.a, a.a) ? a : null;
  }

  private asignacion(expresion: Binaria, una: Juicio, otra: Juicio): Juicio {
    const { operador, izquierda } = expresion;
    const regla = '[expr.ass] ¶1';
    const { tipo } = una;
    if (esClase(tipo) && !esNulo(tipo)) {
      if (operador !== '=' || this.hayOperador('=', [una, otra]))
        return this.operadorDeClase(expresion, operador, [una, otra]);
      return this.asignacionImplicita(expresion, una, otra);
    }
    if (una.categoria !== 'lvalue') {
      throw this.mal(
        expresion,
        `A la izquierda de \`${operador}\` hace falta un lvalue, y ${this.escrita(izquierda)} es un ${una.categoria}.`,
        regla,
      );
    }
    if (cvDe(tipo).includes('const'))
      throw this.mal(expresion, `${this.escrita(izquierda)} es \`const\` y no se puede cambiar.`, regla);
    if (tipo.clase === 'array' || tipo.clase === 'funcion') {
      throw this.mal(
        expresion,
        `No se puede asignar ${tipo.clase === 'array' ? 'un array entero' : 'una función'}.`,
        regla,
      );
    }
    this.exigirAsignable(expresion, una, otra);
    return juicioDe({
      tipo,
      categoria: 'lvalue',
      porque: `Asignar devuelve el objeto de la izquierda, ${this.escrita(izquierda)}, ya con su valor nuevo.`,
      regla,
    });
  }

  private exigirAsignable(expresion: Binaria, una: Juicio, otra: Juicio): void {
    const { operador, derecha } = expresion;
    const destino = sinCv(una.tipo);
    const no = () =>
      this.mal(
        expresion,
        `${this.escrita(derecha)}, de tipo \`${escribirTipo(otra.tipo)}\`, no vale para un \`${escribirTipo(una.tipo)}\`.`,
        '[expr.ass] ¶3',
      );
    if (operador === '=') {
      if (convertir(otra, destino, this.constructores) === null) throw no();
      return;
    }
    const simple = operador.slice(0, -1);
    const b = comoValor(otra.tipo);
    const numeros = esAritmetico(destino) && (esAritmetico(b) || esEnumSuelto(b));
    const deEnteros = ['%', '&', '|', '^', '<<', '>>'].includes(simple);
    if (numeros && (!deEnteros || (esEntero(destino) && esEntero(promocionar(b))))) return;
    const mueve =
      (simple === '+' || simple === '-') && destino.clase === 'puntero' && !(b.clase === 'puntero');
    if (!mueve || this.aritmeticaDePunteros(simple, destino, b) === null) throw no();
  }

  /** Una clase que no declara su `operator=` tiene los que pone el compilador ([class.copy.assign] ¶2). */
  private asignacionImplicita(expresion: Binaria, una: Juicio, otra: Juicio): Juicio {
    const { izquierda, derecha } = expresion;
    const cv = cvDe(una.tipo);
    if (cv.length > 0) {
      throw this.mal(
        expresion,
        `${this.escrita(izquierda)} es \`${cv.join(' ')}\`, y el \`operator=\` de su clase no lo admite.`,
        '[class.copy.assign] ¶2',
      );
    }
    const aConst: Tipo = { clase: 'referencia', valor: 'lvalue', a: constante(una.tipo) };
    if (convertir(otra, aConst, this.constructores) === null) {
      throw this.mal(
        expresion,
        `${this.escrita(derecha)}, de tipo \`${escribirTipo(otra.tipo)}\`, no vale para un \`${escribirTipo(una.tipo)}\`.`,
        '[class.copy.assign] ¶2',
      );
    }
    return juicioDe({
      tipo: una.tipo,
      categoria: 'lvalue',
      porque:
        'En una clase, `=` llama a su `operator=`, que devuelve `S&`: el objeto de la izquierda.'.replace(
          'S&',
          `${escribirTipo(una.tipo)}&`,
        ),
      regla: '[class.copy.assign] ¶6',
    });
  }

  private porPunteroAMiembro(expresion: Binaria, una: Juicio, otra: Juicio): Juicio {
    const { operador, izquierda } = expresion;
    const regla = '[expr.mptr.oper] ¶6';
    const objeto = operador === '.*' ? una : this.seguir(expresion, izquierda, una);
    const { tipo } = otra;
    if (tipo.clase !== 'miembro' || !esClase(objeto.tipo) || escribirTipo(sinCv(objeto.tipo)) !== tipo.de) {
      throw this.mal(
        expresion,
        `\`${operador}\` une un objeto con un puntero a miembro de su misma clase.`,
        '[expr.mptr.oper] ¶2',
      );
    }
    if (tipo.a.clase === 'funcion') {
      return juicioDe({
        tipo: tipo.a,
        categoria: 'prvalue',
        porque: 'Un método elegido por un puntero. Solo sirve para llamarlo.',
        regla,
      });
    }
    return juicioDe({
      tipo: calificar(tipo.a, cvDe(objeto.tipo)),
      categoria: objeto.categoria === 'lvalue' ? 'lvalue' : 'xvalue',
      porque: porqueDelMiembro(objeto.categoria),
      regla,
    });
  }

  // ─── Condicional ────────────────────────────────────────────────────────────────────────────

  private condicional(expresion: Condicional): Juicio {
    const { condicion, siEs, siNo } = expresion;
    this.exigirCondicion(expresion, condicion, this.juzgar(condicion));
    let una: Operando = this.juzgar(siEs);
    let otra: Operando = this.juzgar(siNo);
    if (esVoid(una.tipo) || esVoid(otra.tipo)) {
      if (esVoid(una.tipo) && esVoid(otra.tipo))
        return this.valor(fundamental('void'), 'Las dos ramas son `void`.', '[expr.cond] ¶2');
      throw this.mal(expresion, 'Si una rama es `void`, la otra también tiene que serlo.', '[expr.cond] ¶2');
    }
    const conClase = esClase(una.tipo) || esClase(otra.tipo);
    const glvaluesParecidos =
      una.categoria === otra.categoria &&
      una.categoria !== 'prvalue' &&
      mismoTipo(sinCv(una.tipo), sinCv(otra.tipo));
    if (!mismoTipo(una.tipo, otra.tipo) && (conClase || glvaluesParecidos)) {
      const aLaOtra = this.haciaLaOtraRama(una, otra, conClase);
      const aLaUna = this.haciaLaOtraRama(otra, una, conClase);
      if (aLaOtra !== null && aLaUna !== null) {
        throw this.mal(
          expresion,
          'Cada rama se puede convertir en la otra, y no hay manera de elegir.',
          '[expr.cond] ¶4',
        );
      }
      una = aLaOtra ?? una;
      otra = aLaUna ?? otra;
    }
    if (una.categoria === otra.categoria && una.categoria !== 'prvalue' && mismoTipo(una.tipo, otra.tipo)) {
      return juicioDe({
        tipo: una.tipo,
        categoria: una.categoria,
        porque: `Las dos ramas son un ${una.categoria} del mismo tipo, así que el resultado es uno de esos dos objetos.`,
        regla: '[expr.cond] ¶5',
      });
    }
    const tipo = this.tipoDeLasRamas(expresion, una, otra);
    return this.valor(
      tipo,
      'Las ramas no son la misma clase de cosa, así que se calcula un valor nuevo a partir de la que toque.',
      '[expr.cond] ¶6',
    );
  }

  /** La primera rama convertida a lo que es la segunda, o `null` si no se puede ([expr.cond] ¶4). */
  private haciaLaOtraRama(una: Operando, otra: Operando, conClase: boolean): Operando | null {
    if (otra.categoria !== 'prvalue') {
      const valor = otra.categoria === 'lvalue' ? 'lvalue' : 'rvalue';
      const hacia = convertir(una, { clase: 'referencia', valor, a: otra.tipo }, this.constructores);
      const directa =
        hacia?.enlace?.aUnTemporal === false && (valor === 'rvalue' || una.categoria === 'lvalue');
      if (directa) return { tipo: otra.tipo, categoria: otra.categoria, nulo: false };
    }
    if (!conClase) return null;
    if (mismoTipo(sinCv(una.tipo), sinCv(otra.tipo))) {
      const [menos, mas] = [cvDe(una.tipo), cvDe(otra.tipo)];
      if (!menos.every((cual) => mas.includes(cual))) return null;
      return { tipo: otra.tipo, categoria: 'prvalue', nulo: false };
    }
    const tipo = comoValor(otra.tipo);
    return convertir(una, tipo, this.constructores) === null
      ? null
      : { tipo, categoria: 'prvalue', nulo: false };
  }

  private tipoDeLasRamas(expresion: Condicional, una: Operando, otra: Operando): Tipo {
    const [a, b] = [comoValor(una.tipo), comoValor(otra.tipo)];
    if (mismoTipo(a, b)) return a;
    if ([a, b].every((tipo) => esAritmetico(tipo) || esEnumSuelto(tipo))) return tipoComun(a, b);
    const comun = this.punteroComun(una, otra);
    if (comun !== null) return comun;
    throw this.mal(
      expresion,
      `Las dos ramas no tienen un tipo común: una es \`${escribirTipo(una.tipo)}\` y la otra, \`${escribirTipo(otra.tipo)}\`.`,
      '[expr.cond] ¶7',
    );
  }

  // ─── Miembros e índices ─────────────────────────────────────────────────────────────────────

  /** `*e`, para `->` y `->*`: siempre un lvalue ([expr.ref] ¶2). */
  private seguir(expresion: Expresion, objeto: Expresion, { tipo }: Juicio): Operando {
    const puntero = decaer(tipo);
    if (puntero.clase !== 'puntero') {
      if (esClase(puntero))
        throw this.limite(expresion, 'Los `operator->` de una clase no se siguen en esta mesa.');
      throw this.mal(
        expresion,
        `\`->\` va detrás de un puntero, y ${this.escrita(objeto)} es de tipo \`${escribirTipo(tipo)}\`.`,
        '[expr.ref] ¶2',
      );
    }
    return { tipo: puntero.a, categoria: 'lvalue', nulo: false };
  }

  private miembros(expresion: AccesoAMiembro): { objeto: Operando; versiones: readonly Conocido[] } {
    const suyo = this.juzgar(expresion.objeto);
    const objeto = expresion.operador === '->' ? this.seguir(expresion, expresion.objeto, suyo) : suyo;
    const { tipo } = objeto;
    if (tipo.clase !== 'nombrado' || tipo.clave === 'enum') {
      throw this.mal(
        expresion,
        `${this.escrita(expresion.objeto)} es de tipo \`${escribirTipo(suyo.tipo)}\`, y eso no tiene miembros.`,
        '[expr.ref] ¶4',
      );
    }
    const clase = this.entorno.clases.get(tipo.nombre);
    if (clase === undefined && tipo.nombre.startsWith('std::')) {
      throw this.limite(expresion, `Esta mesa no sabe qué tiene dentro \`${tipo.nombre}\`.`);
    }
    const versiones = clase?.get(expresion.miembro) ?? [];
    if (versiones.length === 0) {
      throw this.mal(
        expresion,
        `\`${tipo.nombre}\` no tiene ningún miembro \`${expresion.miembro}\`${tipo.completo ? '' : ': solo se conoce su nombre'}.`,
        '[expr.ref] ¶4',
      );
    }
    return { objeto, versiones };
  }

  private acceso(expresion: AccesoAMiembro): Juicio {
    const { objeto, versiones } = this.miembros(expresion);
    const [conocido] = versiones;
    if (conocido === undefined || conocido.tipo.clase === 'funcion') {
      throw this.limite(expresion, `\`${expresion.miembro}\` es un método: solo se puede llamar.`);
    }
    this.comprobarConocido(expresion, conocido);
    const { tipo, estatico, mutable } = conocido;
    if (tipo.clase === 'referencia') {
      return juicioDe({
        tipo: tipo.a,
        categoria: 'lvalue',
        porque: `\`${expresion.miembro}\` es una referencia, y lleva a un objeto que no está dentro de ${this.escrita(expresion.objeto)}: que ese se muera no le afecta.`,
        regla: '[expr.ref] ¶6',
        declarado: tipo,
      });
    }
    if (estatico) {
      return juicioDe({
        tipo,
        categoria: 'lvalue',
        porque: 'Es un dato de la clase y no del objeto: hay uno solo, y sigue ahí.',
        regla: '[expr.ref] ¶6',
        declarado: tipo,
      });
    }
    const cv = mutable ? cvDe(objeto.tipo).filter((cual) => cual !== 'const') : cvDe(objeto.tipo);
    return juicioDe({
      tipo: calificar(tipo, cv),
      categoria: objeto.categoria === 'lvalue' ? 'lvalue' : 'xvalue',
      porque: porqueDelMiembro(objeto.categoria),
      regla: '[expr.ref] ¶6',
      declarado: tipo,
    });
  }

  private indice(expresion: Indice): Juicio {
    const una = this.juzgar(expresion.array);
    const otra = this.juzgar(expresion.indice);
    if (esClase(una.tipo) && !esNulo(una.tipo)) return this.operadorDeClase(expresion, '[]', [una, otra]);
    const cuenta = ({ tipo }: Juicio) => esEntero(comoValor(tipo)) || esEnumSuelto(tipo);
    // `a[2]` y `2[a]` son lo mismo: uno es el array o el puntero, y el otro, la cuenta.
    const base = cuenta(otra) ? una : cuenta(una) ? otra : null;
    const puntero = base === null ? null : decaer(base.tipo);
    if (base === null || puntero?.clase !== 'puntero' || esVoid(puntero.a) || puntero.a.clase === 'funcion') {
      throw this.mal(
        expresion,
        `\`[]\` une un array o un puntero con un entero, y aquí hay \`${escribirTipo(una.tipo)}\` y \`${escribirTipo(otra.tipo)}\`.`,
        '[expr.sub] ¶2',
      );
    }
    if (!estaCompleto(puntero.a)) {
      throw this.mal(
        expresion,
        `No se sabe cuánto ocupa un \`${escribirTipo(puntero.a)}\`, así que no se sabe dónde está el siguiente.`,
        '[expr.sub] ¶2',
      );
    }
    const deArrayQueSeVa = base.tipo.clase === 'array' && base.categoria !== 'lvalue';
    return juicioDe({
      tipo: puntero.a,
      categoria: deArrayQueSeVa ? 'xvalue' : 'lvalue',
      porque: deArrayQueSeVa
        ? 'El elemento está dentro de un array que se puede vaciar, así que él también.'
        : base.tipo.clase === 'array'
          ? 'El elemento está dentro del array: tiene su sitio y sigue ahí.'
          : 'Es seguir un puntero desplazado: lleva a un objeto que ya existe.',
      regla: '[expr.sub] ¶2',
    });
  }

  // ─── Llamadas ───────────────────────────────────────────────────────────────────────────────

  private llamada(expresion: Llamada): Juicio {
    let { funcion } = expresion;
    while (funcion.clase === 'parentesis') funcion = funcion.dentro;
    if (funcion.clase === 'nombre' && funcion.nombre.replace(/^::/u, '').startsWith('std::')) {
      return this.deLaBiblioteca(expresion, funcion.nombre.replace(/^::/u, ''));
    }
    const candidatas = this.candidatas(funcion);
    const argumentos = expresion.argumentos.map((uno) => this.juzgar(uno));
    const nombre = this.escrita(funcion);
    const elegida = this.resolver(expresion, nombre, candidatas, argumentos);
    if (elegida.conocido !== null) this.comprobarConocido(expresion, elegida.conocido);
    if (!this.juicios.has(funcion.id)) {
      this.juicios.set(
        funcion.id,
        elegida.objeto === null
          ? juicioDe({
              tipo: elegida.tipo,
              categoria: 'lvalue',
              porque: 'Es el nombre de una función: dice de cuál se habla.',
              regla: '[expr.prim.id.unqual] ¶3',
              elegida: elegida.conocido,
            })
          : juicioDe({
              tipo: elegida.tipo,
              categoria: 'prvalue',
              porque: 'Un método con su objeto. Solo sirve para llamarlo.',
              regla: '[expr.ref] ¶6',
              elegida: elegida.conocido,
            }),
      );
    }
    return this.loQueDevuelve(elegida);
  }

  /** Lo que hay delante de los paréntesis: una función con sus versiones, un método o un puntero a función. */
  private candidatas(funcion: Expresion): readonly Llamable[] {
    if (funcion.clase === 'nombre') {
      const suyas = this.buscar(funcion.nombre).flatMap((conocido) =>
        conocido.tipo.clase === 'funcion' ? [{ conocido, tipo: conocido.tipo, objeto: null }] : [],
      );
      if (suyas.length > 0) return suyas;
    }
    if (funcion.clase === 'acceso') {
      const { objeto, versiones } = this.miembros(funcion);
      const metodos = versiones.flatMap((conocido) =>
        conocido.tipo.clase === 'funcion'
          ? [{ conocido, tipo: conocido.tipo, objeto: conocido.estatico ? null : objeto }]
          : [],
      );
      if (metodos.length > 0) return metodos;
    }
    if (funcion.clase === 'binaria' && (funcion.operador === '.*' || funcion.operador === '->*')) {
      const { tipo } = this.juzgar(funcion);
      const objeto = this.juicios.get(funcion.izquierda.id);
      if (tipo.clase === 'funcion' && objeto !== undefined) {
        const suyo = funcion.operador === '.*' ? objeto : this.seguir(funcion, funcion.izquierda, objeto);
        return [{ conocido: null, tipo, objeto: suyo }];
      }
    }
    const { tipo } = this.juzgar(funcion);
    const directa = tipo.clase === 'puntero' ? tipo.a : tipo;
    if (directa.clase === 'funcion') return [{ conocido: null, tipo: directa, objeto: null }];
    if (esClase(tipo)) throw this.limite(funcion, 'Los objetos con `operator()` no se llaman en esta mesa.');
    throw this.mal(
      funcion,
      `${this.escrita(funcion)} es de tipo \`${escribirTipo(tipo)}\`, y eso no se puede llamar.`,
      '[expr.call] ¶1',
    );
  }

  private resolver(
    expresion: Expresion,
    nombre: string,
    candidatas: readonly Llamable[],
    argumentos: readonly Operando[],
  ): Llamable {
    const dePlantilla = candidatas.find(({ conocido }) => conocido?.enPlantilla === true);
    if (dePlantilla !== undefined)
      throw this.limite(
        expresion,
        `${nombre} es una plantilla, y deducir sus tipos es cosa de la otra mesa.`,
      );
    if (argumentos.some(({ tipo }) => esVoid(tipo)))
      throw this.mal(
        expresion,
        `A ${nombre} no se le puede pasar un \`void\`: no es nada.`,
        '[expr.call] ¶7',
      );
    const viables = candidatas.flatMap((llamable) => {
      const conversiones = this.conversionesDe(llamable, argumentos);
      return conversiones === null ? [] : [{ llamable, conversiones }];
    });
    const eleccion = elegir(viables.map(({ conversiones }) => conversiones));
    if (eleccion.clase === 'una') {
      const una = viables[eleccion.cual];
      if (una !== undefined) return una.llamable;
    }
    if (eleccion.clase === 'ambigua') {
      const suyas = eleccion.entre.map((cual) => `\`${escribirTipo(viables[cual]?.llamable.tipo ?? BOOL)}\``);
      throw this.mal(
        expresion,
        `Hay varias versiones de ${nombre} igual de buenas: ${suyas.join(' y ')}. El compilador no elige por ti.`,
        '[over.match.best.general] ¶2',
      );
    }
    const dados = argumentos
      .map(({ tipo, categoria }) => `un ${categoria} de tipo \`${escribirTipo(tipo)}\``)
      .join(' y ');
    throw this.mal(
      expresion,
      candidatas.length > 1
        ? `Ninguna versión de ${nombre} admite ${dados === '' ? 'que no se le dé nada' : dados}.`
        : `${nombre} es de tipo \`${escribirTipo(candidatas[0]?.tipo ?? BOOL)}\`, y no admite ${dados === '' ? 'que no se le dé nada' : dados}.`,
      '[over.match.viable] ¶1',
    );
  }

  private conversionesDe(
    { conocido, tipo, objeto }: Llamable,
    argumentos: readonly Operando[],
  ): readonly Conversion[] | null {
    const conObjeto = conocido?.conObjeto ?? false;
    const dados = conObjeto && objeto !== null ? [objeto, ...argumentos] : argumentos;
    const minimo = conocido?.obligatorios ?? tipo.parametros.length;
    if (dados.length < minimo || (dados.length > tipo.parametros.length && !tipo.variadica)) return null;
    const conversiones: Conversion[] = [];
    if (!conObjeto && objeto !== null) {
      const suya = conversionDelObjeto(objeto, tipo);
      if (suya === null) return null;
      conversiones.push(suya);
    }
    for (const [posicion, dado] of dados.entries()) {
      const parametro = tipo.parametros[posicion];
      const suya =
        parametro === undefined ? EN_LOS_PUNTOS : convertir(dado, parametro.tipo, this.constructores);
      if (suya === null) return null;
      conversiones.push(suya);
    }
    return conversiones;
  }

  private loQueDevuelve({ tipo: { devuelve }, conocido }: Llamable): Juicio {
    const elegida = conocido;
    if (devuelve?.clase === 'referencia') {
      if (devuelve.valor === 'lvalue' || devuelve.a.clase === 'funcion') {
        return juicioDe({
          tipo: devuelve.a,
          categoria: 'lvalue',
          porque: `La función devuelve \`${escribirTipo(devuelve)}\`: habla de un objeto que ya existía y que sigue ahí.`,
          regla: '[expr.call] ¶13',
          elegida,
        });
      }
      return juicioDe({
        tipo: devuelve.a,
        categoria: 'xvalue',
        porque: `La función devuelve \`${escribirTipo(devuelve)}\`: habla de un objeto que ya existe y da permiso para vaciarlo.`,
        regla: '[expr.call] ¶13',
        elegida,
      });
    }
    const tipo = devuelve ?? fundamental('void');
    return juicioDe({
      tipo: esClase(tipo) ? tipo : sinCv(tipo),
      categoria: 'prvalue',
      porque: esVoid(tipo)
        ? 'La función no devuelve nada, y a eso también se le llama prvalue.'
        : 'La función devuelve un valor: todavía no es ningún objeto. Lo será donde haga falta uno.',
      regla: '[expr.call] ¶13',
      elegida,
    });
  }

  private deLaBiblioteca(expresion: Llamada, nombre: string): Juicio {
    const [argumento, otro] = expresion.argumentos;
    if (
      argumento === undefined ||
      otro !== undefined ||
      !/^std::(?:move|as_const|forward<.*>)$/su.test(nombre)
    ) {
      throw this.limite(expresion, `Esta mesa no sabe cómo es \`${nombre}\` por dentro.`);
    }
    const suyo = this.juzgar(argumento);
    if (esVoid(suyo.tipo))
      throw this.mal(
        expresion,
        `${this.escrita(argumento)} es \`void\`: no hay nada que pasar.`,
        '[dcl.ref] ¶1',
      );
    if (nombre === 'std::move') {
      return juicioDe({
        tipo: suyo.tipo,
        categoria: suyo.tipo.clase === 'funcion' ? 'lvalue' : 'xvalue',
        porque: `Es un \`static_cast\` a \`${escribirTipo({ clase: 'referencia', valor: 'rvalue', a: suyo.tipo })}\`, y nada más. El objeto es el mismo y no se ha movido: solo se da permiso para vaciarlo.`,
        regla: '[forward] ¶6',
      });
    }
    if (nombre === 'std::as_const') {
      if (suyo.categoria !== 'lvalue')
        throw this.mal(
          expresion,
          '`std::as_const` está borrada para lo que no es un lvalue: devolvería una referencia a algo que se va.',
          '[utility.as.const] ¶1',
        );
      return juicioDe({
        tipo: constante(suyo.tipo),
        categoria: 'lvalue',
        porque: 'El mismo objeto, visto con un `const` delante.',
        regla: '[utility.as.const] ¶1',
      });
    }
    const pedido = this.leerTipo(nombre.slice('std::forward<'.length, -1));
    if (pedido === null) throw this.limite(expresion, `No se entiende el tipo de \`${nombre}\`.`);
    const deReferencia = pedido.clase === 'referencia';
    const a = deReferencia ? pedido.a : pedido;
    const aLvalue = deReferencia && pedido.valor === 'lvalue';
    // Tiene dos versiones, una para lvalues y otra para rvalues, y se elige entre ellas como siempre.
    const conversiones = (['lvalue', 'rvalue'] as const).map((valor) => ({
      valor,
      suya: convertir(suyo, { clase: 'referencia', valor, a }, this.constructores),
    }));
    const viables = conversiones.flatMap(({ valor, suya }) => (suya === null ? [] : [{ valor, suya }]));
    const eleccion = elegir(viables.map(({ suya }) => [suya]));
    const elegida = eleccion.clase === 'una' ? viables[eleccion.cual] : undefined;
    const loDado = `${this.escrita(argumento)}, que es un ${suyo.categoria} de tipo \`${escribirTipo(suyo.tipo)}\``;
    if (elegida === undefined)
      throw this.mal(expresion, `\`${nombre}\` no admite ${loDado}.`, '[forward] ¶2');
    if (aLvalue && elegida.valor === 'rvalue')
      throw this.mal(
        expresion,
        `\`${nombre}\` haría pasar por lvalue lo que no lo es: ${loDado}.`,
        '[forward] ¶2',
      );
    return juicioDe({
      tipo: a,
      categoria: aLvalue || a.clase === 'funcion' ? 'lvalue' : 'xvalue',
      porque: aLvalue
        ? 'Con un tipo que ya es `&`, `std::forward` lo deja como lvalue: el `&&` que añade se pierde al colapsar.'
        : 'Con un tipo que no es `&`, `std::forward` hace lo mismo que `std::move`.',
      regla: '[forward] ¶3',
    });
  }

  // ─── Operadores de una clase ────────────────────────────────────────────────────────────────

  private constructoresDe(clase: string): readonly Conocido[] {
    return this.entorno.clases.get(clase)?.get(clase) ?? [];
  }

  private versionesDelOperador(operador: string, [objeto]: readonly Operando[]): readonly Llamable[] {
    const nombre = `operator${operador}`;
    const tipo = objeto?.tipo;
    const deClase =
      tipo?.clase === 'nombrado' ? (this.entorno.clases.get(tipo.nombre)?.get(nombre) ?? []) : [];
    const llamables = (conocidos: readonly Conocido[], suyo: Operando | null): Llamable[] =>
      conocidos.flatMap((conocido) =>
        conocido.tipo.clase === 'funcion' ? [{ conocido, tipo: conocido.tipo, objeto: suyo }] : [],
      );
    return [...llamables(deClase, objeto ?? null), ...llamables(this.entorno.libres.get(nombre) ?? [], null)];
  }

  private hayOperador(operador: string, operandos: readonly Operando[]): boolean {
    return this.versionesDelOperador(operador, operandos).length > 0;
  }

  private operadorDeClase(expresion: Expresion, operador: string, operandos: readonly Operando[]): Juicio {
    const versiones = this.versionesDelOperador(operador, operandos);
    if (versiones.length === 0) {
      const deFuera = operandos.some(
        ({ tipo }) => tipo.clase === 'nombrado' && tipo.nombre.startsWith('std::'),
      );
      if (deFuera)
        throw this.limite(
          expresion,
          `Esta mesa no sabe qué hace \`${operador}\` con esa clase de la biblioteca.`,
        );
      throw this.mal(
        expresion,
        `Nadie ha escrito un \`operator${operador}\` para eso.`,
        '[over.match.oper] ¶2',
      );
    }
    // Un miembro recibe su objeto por la izquierda; una función suelta los recibe todos.
    const viables = versiones.flatMap((llamable) => {
      const conversiones =
        llamable.objeto === null
          ? this.conversionesDe(llamable, operandos)
          : this.conversionesDe(llamable, operandos.slice(1));
      return conversiones === null ? [] : [{ llamable, conversiones }];
    });
    const eleccion = elegir(viables.map(({ conversiones }) => conversiones));
    const una = eleccion.clase === 'una' ? viables[eleccion.cual] : undefined;
    if (una === undefined) {
      throw this.mal(
        expresion,
        eleccion.clase === 'ambigua'
          ? `Hay varios \`operator${operador}\` igual de buenos.`
          : `Ningún \`operator${operador}\` admite esos operandos.`,
        '[over.match.oper] ¶2',
      );
    }
    const juicio = this.loQueDevuelve(una.llamable);
    return { ...juicio, porque: `\`${operador}\` es aquí una función de la clase. ${juicio.porque}` };
  }

  // ─── Tipos escritos ─────────────────────────────────────────────────────────────────────────

  private tipoEscrito(expresion: Expresion, id: IdNodo): Tipo {
    const tipo = this.tipos.get(id) ?? null;
    if (
      tipo === null ||
      marcadorDe(tipo) !== null ||
      tipo.clase === 'expresion' ||
      tipo.clase === 'parametro'
    ) {
      throw this.limite(expresion, 'Ese tipo no se conoce del todo, y sin él no se puede decir más.');
    }
    return tipo;
  }

  private medida(expresion: Expresion, tipo: Tipo): Juicio {
    if (tipo.clase === 'funcion' || esVoid(tipo) || !estaCompleto(tipo)) {
      throw this.mal(
        expresion,
        `Un \`${escribirTipo(tipo)}\` no tiene tamaño que preguntar.`,
        '[expr.sizeof] ¶1',
      );
    }
    return this.valor(
      TAMANO,
      'Una pregunta al compilador. La respuesta es un número, y lo que hay dentro no se llega a ejecutar.',
      '[expr.sizeof] ¶1',
    );
  }

  private deTipo(expresion: OperadorDeTipo): Juicio {
    const tipo = this.tipoEscrito(expresion, expresion.tipo.id);
    return this.medida(expresion, tipo.clase === 'referencia' ? tipo.a : tipo);
  }

  private construccion(expresion: Construccion): Juicio {
    const tipo = this.tipoEscrito(expresion, expresion.tipo.id);
    const argumentos = expresion.argumentos.map((uno) => this.juzgar(uno));
    const [argumento, otro] = argumentos;
    const [primero] = expresion.argumentos;
    if (tipo.clase === 'referencia') {
      if (argumento === undefined || otro !== undefined || primero === undefined) {
        throw this.mal(
          expresion,
          'Una referencia se construye a partir de una sola cosa.',
          '[expr.type.conv] ¶2',
        );
      }
      return this.convertido(expresion, 'static_cast', tipo, argumento);
    }
    if (tipo.clase === 'array' || tipo.clase === 'funcion')
      throw this.limite(expresion, 'Construir un array así no se tasa en esta mesa.');
    const porque = esVoid(tipo)
      ? 'Tira lo que le den y no es nada.'
      : 'Construye un valor nuevo. Todavía no es ningún objeto: lo será donde haga falta uno.';
    const valor = this.valor(esClase(tipo) ? tipo : sinCv(tipo), porque, '[expr.type.conv] ¶2');
    if (esClase(tipo)) {
      this.exigirConstructor(expresion, tipo, argumentos);
      return valor;
    }
    if (argumento === undefined || esVoid(tipo)) return valor;
    if (otro !== undefined)
      throw this.mal(
        expresion,
        `Un \`${escribirTipo(tipo)}\` se construye con un valor, y aquí hay ${argumentos.length}.`,
        '[expr.type.conv] ¶2',
      );
    if (expresion.llaves && !mismoTipo(comoValor(argumento.tipo), sinCv(tipo))) {
      throw this.limite(
        expresion,
        'Con llaves, el compilador mira si el valor cabe, y esta mesa no lo calcula.',
      );
    }
    return { ...this.convertido(expresion, '(tipo)', tipo, argumento), porque };
  }

  private exigirConstructor(expresion: Construccion, tipo: Tipo, argumentos: readonly Juicio[]): void {
    if (tipo.clase !== 'nombrado') return;
    if (tipo.nombre.startsWith('std::'))
      throw this.limite(expresion, `Esta mesa no sabe qué constructores tiene \`${tipo.nombre}\`.`);
    if (!tipo.completo)
      throw this.mal(
        expresion,
        `De \`${tipo.nombre}\` solo se conoce el nombre: no se puede construir ninguno.`,
        '[expr.type.conv] ¶2',
      );
    const [unico, otro] = argumentos;
    if (
      unico !== undefined &&
      otro === undefined &&
      convertir(unico, tipo, this.constructores)?.rango === 'exacta'
    )
      return;
    const constructores = this.constructoresDe(tipo.nombre);
    if (constructores.length > 0) {
      const candidatas = constructores.flatMap((conocido): Llamable[] =>
        conocido.tipo.clase === 'funcion' ? [{ conocido, tipo: conocido.tipo, objeto: null }] : [],
      );
      const elegido = this.resolver(
        expresion,
        `El constructor de \`${tipo.nombre}\``,
        candidatas,
        argumentos,
      );
      const parametros = elegido.tipo.parametros.map(({ tipo: suyo }) => suyo);
      if (expresion.llaves) this.exigirQueQuepan(expresion, argumentos, parametros);
      return;
    }
    const datos = [...(this.entorno.clases.get(tipo.nombre)?.values() ?? [])]
      .flat()
      .filter(({ que, estatico }) => que === 'miembro' && !estatico);
    const caben = argumentos.every((dado, posicion) => {
      const dato = datos[posicion];
      return dato !== undefined && convertir(dado, dato.tipo, this.constructores) !== null;
    });
    if (!caben)
      throw this.mal(
        expresion,
        `Un \`${tipo.nombre}\` no se puede construir con eso.`,
        '[dcl.init.general] ¶16',
      );
    if (expresion.llaves)
      this.exigirQueQuepan(
        expresion,
        argumentos,
        datos.map(({ tipo: suyo }) => suyo),
      );
  }

  /** Entre llaves no se admite un número que quizá no quepa. Si cabe depende de cuánto vale, y eso no se calcula. */
  private exigirQueQuepan(
    expresion: Construccion,
    dados: readonly Operando[],
    destinos: readonly Tipo[],
  ): void {
    const dudoso = dados.some((dado, posicion) => {
      const destino = destinos[posicion];
      if (destino === undefined) return false;
      const a = comoValor(destino.clase === 'referencia' ? destino.a : destino);
      const de = comoValor(dado.tipo);
      return esAritmetico(sinCv(a)) && !mismoTipo(sinCv(de), sinCv(a));
    });
    if (dudoso)
      throw this.limite(
        expresion,
        'Con llaves, el compilador mira si cada valor cabe, y esta mesa no lo calcula.',
      );
  }

  private molde(expresion: Molde): Juicio {
    const tipo = this.tipoEscrito(expresion, expresion.tipo.id);
    return this.convertido(expresion, expresion.operador, tipo, this.juzgar(expresion.operando));
  }

  /** El resultado de un molde: lo que diga el tipo al que se convierte ([expr.static.cast] ¶1). */
  private convertido(expresion: Expresion, operador: string, tipo: Tipo, suyo: Juicio): Juicio {
    const regla =
      {
        '(tipo)': '[expr.cast] ¶1',
        const_cast: '[expr.const.cast] ¶1',
        reinterpret_cast: '[expr.reinterpret.cast] ¶1',
      }[operador] ?? '[expr.static.cast] ¶1';
    if (operador === 'dynamic_cast')
      throw this.limite(expresion, '`dynamic_cast` necesita herencia, y aquí no se mira.');
    const vale = this.valeElMolde(operador, tipo, suyo);
    if (vale === null) throw this.limite(expresion, 'Esta conversión depende de cosas que la mesa no mira.');
    if (!vale) {
      throw this.mal(
        expresion,
        `Un \`${escribirTipo(suyo.tipo)}\` no se puede convertir así en \`${escribirTipo(tipo)}\`.`,
        regla,
      );
    }
    if (tipo.clase === 'referencia') {
      const aLvalue = tipo.valor === 'lvalue' || tipo.a.clase === 'funcion';
      return juicioDe({
        tipo: tipo.a,
        categoria: aLvalue ? 'lvalue' : 'xvalue',
        porque: aLvalue
          ? `Convertir a \`${escribirTipo(tipo)}\` da un lvalue: el mismo objeto, nombrado de otra manera.`
          : `Convertir a \`${escribirTipo(tipo)}\` da un xvalue: el mismo objeto, con permiso para vaciarlo.`,
        regla,
      });
    }
    return this.valor(
      esClase(tipo) ? tipo : sinCv(tipo),
      esVoid(tipo)
        ? 'Convertir a `void` tira el valor.'
        : 'Convertir a un tipo que no es una referencia da un valor nuevo.',
      regla,
    );
  }

  /** `null` si depende de algo que no se mira. */
  private valeElMolde(operador: string, tipo: Tipo, suyo: Juicio): boolean | null {
    if (tipo.clase === 'array' || tipo.clase === 'funcion') return false;
    const estatico = this.valeStatic(tipo, suyo);
    if (operador === 'static_cast') return estatico;
    const deReferencia = tipo.clase === 'referencia';
    const quita = deReferencia
      ? similares(tipo.a, suyo.tipo) &&
        suyo.tipo.clase !== 'funcion' &&
        (suyo.categoria === 'lvalue' ||
          (tipo.valor === 'rvalue' && (suyo.categoria === 'xvalue' || esClase(suyo.tipo))))
      : (tipo.clase === 'puntero' && tipo.a.clase !== 'funcion') || tipo.clase === 'miembro'
        ? similares(tipo, comoValor(suyo.tipo))
        : false;
    if (operador === 'const_cast') return quita;
    return estatico === true || quita ? operador !== 'reinterpret_cast' || null : null;
  }

  private valeStatic(tipo: Tipo, suyo: Juicio): boolean | null {
    if (esVoid(tipo)) return true;
    if (tipo.clase === 'referencia') {
      if (tipo.valor === 'rvalue' && similares(tipo.a, suyo.tipo)) return admiteCalificar(suyo.tipo, tipo.a);
      return convertir(suyo, tipo, this.constructores) !== null;
    }
    if (convertir(suyo, tipo, this.constructores) !== null) return true;
    const desde = comoValor(suyo.tipo);
    if (esEnum(tipo)) return esAritmetico(desde) || esEnum(desde);
    if (esEnum(desde) && esAritmetico(tipo)) return true;
    if (
      tipo.clase === 'puntero' &&
      desde.clase === 'puntero' &&
      esVoid(desde.a) &&
      tipo.a.clase !== 'funcion'
    ) {
      return cvDe(desde.a).every((cual) => cvDe(tipo.a).includes(cual));
    }
    // Con constructores `explicit` también se llega, y eso se mira al construir.
    return esClase(tipo) || esClase(desde) ? null : false;
  }
}

/** La conversión de un objeto al que se le llama un método, según lo que el método lleve detrás. */
function conversionDelObjeto(objeto: Operando, { cv, referencia }: TipoFuncion): Conversion | null {
  const a = calificar(sinCv(objeto.tipo), cv);
  const valor = referencia ?? 'lvalue';
  // Sin `&` ni `&&` detrás, un método se puede llamar también sobre un temporal ([over.match.funcs.general] ¶5).
  const suyo: Operando = referencia === null ? { ...objeto, categoria: 'lvalue' } : objeto;
  return convertir(suyo, { clase: 'referencia', valor, a }, () => []);
}

const porqueDelMiembro = (delObjeto: Categoria): string =>
  delObjeto === 'lvalue'
    ? 'Es una parte de un objeto que sigue ahí, así que ella también.'
    : 'Es una parte de un objeto que se puede vaciar, así que ella también se puede vaciar.';

function estaCompleto(tipo: Tipo): boolean {
  if (tipo.clase === 'array') return tipo.limite !== null && estaCompleto(tipo.de);
  return tipo.clase !== 'nombrado' || tipo.completo;
}

/** El tipo de un número o un carácter, por su forma y su sufijo ([lex.icon] ¶3, [lex.fcon] ¶3). */
function nombreDelLiteral({ texto, forma }: Literal): string {
  if (forma === 'booleano') return 'bool';
  if (forma === 'caracter') {
    const prefijo = /^[^']*/u.exec(texto)?.[0] ?? '';
    const varios = largoDeCadena(`"${texto.slice(prefijo.length + 1, -1)}"`) > 1;
    return (
      { u8: 'char8_t', u: 'char16_t', U: 'char32_t', L: 'wchar_t' }[prefijo] ?? (varios ? 'int' : 'char')
    );
  }
  if (forma === 'real')
    return /f$/iu.test(texto) && !/^0x/iu.test(texto)
      ? 'float'
      : /l$/iu.test(texto)
        ? 'long double'
        : 'double';
  const sufijo = (
    /(?:[ul]+|z|uz|zu)$/iu.exec(/^0x/iu.test(texto) ? texto.replace(/^0x[\da-f']*/iu, '') : texto)?.[0] ?? ''
  ).toLowerCase();
  const sinSigno = sufijo.includes('u');
  const largo = sufijo.includes('ll') ? 2 : sufijo.includes('l') || sufijo.includes('z') ? 1 : 0;
  const enBase10 = !/^0[\dxb]/iu.test(texto);
  const valor = valorDeLiteral(texto, 'entero') ?? 0;
  const caben: readonly (readonly [string, number, boolean, number])[] = [
    ['int', 2 ** 31, false, 0],
    ['unsigned int', 2 ** 32, true, 0],
    ['long', 2 ** 63, false, 1],
    ['unsigned long', 2 ** 64, true, 1],
    ['long long', 2 ** 63, false, 2],
    ['unsigned long long', 2 ** 64, true, 2],
  ];
  // Escrito en base 10, un entero sin `u` nunca pasa a un tipo sin signo.
  const suyo = caben.find(
    ([, tope, esSinSigno, rango]) =>
      valor < tope && rango >= largo && (sinSigno ? esSinSigno : !esSinSigno || !enBase10),
  );
  return suyo?.[0] ?? 'unsigned long long';
}

// ─── Entradas ───────────────────────────────────────────────────────────────────────────────────

/** Tasa una expresión que está en un programa ya analizado. */
export function juzgar(expresion: Expresion, analisis: Analisis, significado: Significado): Juicios {
  const { texto } = analisis;
  const leerTipo = (escrito: string): Tipo | null => {
    const con = analizar(
      `${texto.slice(0, sentenciaDe(expresion, analisis))}\nusing Tipo_ = ${escrito};`,
      'cpp',
    );
    return entender(con).declarados.at(-1)?.lectura.tipo ?? null;
  };
  const juez = new Juez(texto, entornoDe(analisis, significado), significado, leerTipo);
  try {
    juez.juzgar(expresion);
    return { juicios: juez.juicios, fallo: null };
  } catch (error) {
    if (error instanceof FalloAlJuzgar) return { juicios: juez.juicios, fallo: error.fallo };
    throw error;
  }
}

/** Dónde empieza la sentencia que contiene la expresión: hasta ahí se conocen los nombres. */
function sentenciaDe(expresion: Expresion, { sentencias }: Analisis): number {
  return (
    sentencias.find(({ desde, hasta }) => desde <= expresion.desde && expresion.hasta <= hasta)?.desde ?? 0
  );
}

/** `decltype(e)` y `decltype((e))`: el segundo delata la categoría ([dcl.type.decltype] ¶1). */
export function decltypeDe({ tipo, categoria, declarado }: Juicio): {
  readonly sinParentesis: Tipo;
  readonly conParentesis: Tipo;
} {
  const conParentesis: Tipo =
    categoria === 'prvalue'
      ? tipo
      : { clase: 'referencia', valor: categoria === 'lvalue' ? 'lvalue' : 'rvalue', a: tipo };
  return { sinParentesis: declarado ?? conParentesis, conParentesis };
}
