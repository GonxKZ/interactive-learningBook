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
import { hijosDe } from './arbol.ts';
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
import { claseDelTipo } from './clases.ts';
import type { Clase, Conocido } from './clases.ts';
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
  ligar,
  promocionarBits,
  similares,
  tipoComun,
} from './conversiones.ts';
import type { Categoria, Constructores, Conversion, Operando } from './conversiones.ts';
import { entornoDe } from './entorno.ts';
import type { Entorno } from './entorno.ts';
import { largoDeCadena } from './inicializar.ts';
import { entender, marcadorDe, valorDeLiteral } from './significado.ts';
import type { Significado } from './significado.ts';
import {
  calificar,
  capasDe,
  cvDe,
  escribirTipo,
  esVoid,
  fundamental,
  mismoTipo,
  sinCv,
  SIN_CV,
} from './tipos.ts';
import type { Nombrado, Tipo, TipoFuncion } from './tipos.ts';
import { citarCodigo } from '#dominio/texto/marcado.ts';

export interface Juicio extends Operando {
  /** Por qué es eso y no otra cosa, en una frase. */
  readonly porque: string;
  /** Dónde lo dice la norma: «[expr.call] ¶13». */
  readonly regla: string;
  /** El tipo con el que se declaró lo que nombra: es lo que da `decltype(e)` sin paréntesis. */
  readonly declarado: Tipo | null;
  /** La función que se ha elegido, si la expresión llama a una. */
  readonly elegida: Conocido | null;
  readonly bits: number | null;
}

export interface FalloDeExpresion {
  /** `error` si no compila; `limite` si compila o no, pero esta mesa no lo sabe. */
  readonly clase: 'error' | 'limite';
  readonly mensaje: string;
  readonly regla: string | null;
  /** Para saberlo habría que deducir los tipos de una plantilla o de un `auto`. */
  readonly porDeducir?: true;
  readonly nodo: IdNodo;
  readonly desde: number;
  readonly hasta: number;
}

export interface Juicios {
  /** De dentro hacia fuera, en el orden en que hacen falta. */
  readonly juicios: ReadonlyMap<IdNodo, Juicio>;
  readonly fallo: FalloDeExpresion | null;
}

/** Qué se le ha hecho a un `==` escrito para que valga, de menos a más ([over.match.best.general] ¶2). */
const RETOQUES = ['ninguno', 'negado', 'al-reves'] as const;
type Retoque = (typeof RETOQUES)[number];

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
  readonly bits?: number | null;
}

const juicioDe = (datos: Datos): Juicio => ({
  nulo: false,
  declarado: null,
  elegida: null,
  bits: null,
  ...datos,
});

/** Una función que se puede llamar: su tipo, de quién es y sobre qué objeto. */
interface Llamable {
  readonly conocido: Conocido | null;
  readonly tipo: TipoFuncion;
  readonly objeto: Operando | null;
}

/** Los tipos que no se conocen con solo leerlos: `auto`, `decltype(e)` y `T`. */
const POR_CALCULAR = new Set<Tipo['clase']>(['marcador', 'expresion', 'parametro']);

/** Lo que no cambia de una expresión a otra del mismo programa. */
interface Programa {
  readonly analisis: Analisis;
  readonly entorno: Entorno;
  readonly tipos: Significado['tipos'];
  readonly enumeradores: Significado['enumeradores'];
  readonly leerTipo: (texto: string) => Tipo | null;
}

/** Una candidata que admite los argumentos, con lo que le cuesta a cada operando, en el orden en que se escriben. */
interface Viable {
  readonly llamable: Llamable;
  readonly argumentos: readonly Operando[];
  readonly conversiones: readonly Conversion[];
  readonly retoque: Retoque;
}

class Juez {
  readonly juicios = new Map<IdNodo, Juicio>();
  private readonly programa: Programa;
  private readonly entorno: Entorno;
  private readonly constructores: Constructores;
  /** Los `decltype(e)` que se están calculando: uno que dependa de sí mismo no tiene respuesta. */
  private readonly enCurso: ReadonlySet<IdNodo>;
  /** Dentro de `sizeof`, `noexcept` y `decltype` nada se ejecuta, y no hace falta ningún objeto. */
  private sinEjecutar = false;
  /** Lo que hay delante de los paréntesis de cada llamada. */
  private readonly llamadas = new Set<IdNodo>();

  constructor(programa: Programa, enCurso: ReadonlySet<IdNodo> = new Set()) {
    this.programa = programa;
    this.entorno = programa.entorno;
    this.enCurso = enCurso;
    this.sinEjecutar = enCurso.size > 0;
    this.constructores = (clase) =>
      (this.entorno.clases.get(clase)?.constructores ?? []).flatMap((conocido) => {
        const { tipo } = this.resuelto(conocido);
        return tipo.clase === 'funcion' && !conocido.explicito && conocido.obligatorios <= 1 ? [tipo] : [];
      });
  }

  // ─── Tipos que hay que calcular ─────────────────────────────────────────────────────────────

  /** Lo mismo que se declaró, con los `decltype(e)` de su tipo ya calculados. */
  private resuelto(conocido: Conocido): Conocido {
    const tipo = this.calcular(conocido.tipo);
    return tipo === conocido.tipo ? conocido : { ...conocido, tipo };
  }

  /** Cambia cada `decltype(e)` por el tipo que da. Lo que no se puede calcular se queda como está. */
  calcular(tipo: Tipo): Tipo {
    if (!capasDe(tipo).some(({ clase }) => clase === 'expresion')) return tipo;
    switch (tipo.clase) {
      case 'expresion': {
        const suyo = this.decltypeDeDentro(tipo.de);
        return suyo === null ? tipo : calificar(suyo, tipo.cv);
      }
      case 'referencia': {
        const a = this.calcular(tipo.a);
        if (a.clase !== 'referencia') return { ...tipo, a };
        // Referencia a referencia: solo `&&` con `&&` da `&&` ([dcl.ref] ¶6).
        return { ...a, valor: tipo.valor === 'rvalue' ? a.valor : 'lvalue' };
      }
      case 'puntero':
      case 'miembro': {
        const a = this.calcular(tipo.a);
        return a.clase === 'referencia' ? tipo : { ...tipo, a };
      }
      case 'array': {
        const de = this.calcular(tipo.de);
        return de.clase === 'referencia' ? tipo : { ...tipo, de };
      }
      case 'funcion':
        return {
          ...tipo,
          parametros: tipo.parametros.map((uno) => ({ ...uno, tipo: decaer(this.calcular(uno.tipo)) })),
          devuelve: tipo.devuelve === null ? null : this.calcular(tipo.devuelve),
        };
      case 'fundamental':
      case 'nombrado':
      case 'parametro':
      case 'marcador':
        return tipo;
    }
  }

  private decltypeDeDentro(id: IdNodo | undefined): Tipo | null {
    const { nodos, padres } = this.programa.analisis;
    const nodo = id === undefined ? undefined : nodos[id];
    if (id === undefined || nodo?.regla !== 'expresion' || this.enCurso.has(id)) return null;
    // Dentro de una clase, los nombres son antes los suyos que los de fuera, y aquí solo se buscan fuera.
    for (let fuera = padres[id] ?? null; fuera !== null; fuera = padres[fuera] ?? null)
      if (nodos[fuera]?.regla === 'especificador' && fuera !== padres[id]) return null;
    const otro = new Juez(this.programa, new Set([...this.enCurso, id]));
    try {
      return decltypeDe(otro.juzgar(nodo)).sinParentesis;
    } catch (error) {
      if (error instanceof FalloAlJuzgar) return null;
      throw error;
    }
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

  /** Lo que se queda sin saber porque aquí no se deduce nada: para eso está la otra mesa. */
  private hayQueDeducir(donde: Expresion, mensaje: string): FalloAlJuzgar {
    const { fallo } = this.limite(donde, mensaje);
    return new FalloAlJuzgar({ ...fallo, porDeducir: true });
  }

  /**
   * Por qué un «no compila» sobre esta expresión no sería de fiar: en ella hay una clase que hereda o que no
   * está escrita aquí, o un tipo que no se ha calculado. `null` si todo lo que hay se conoce.
   */
  loQueNoSeSigue({ nodo }: FalloDeExpresion): string | null {
    const { nodos } = this.programa.analisis;
    const raiz = nodos[nodo];
    if (raiz?.regla !== 'expresion') return null;
    const tipos: Tipo[] = [];
    const recorrer = (donde: Expresion): void => {
      const juicio = this.juicios.get(donde.id);
      if (juicio !== undefined) tipos.push(juicio.tipo);
      const escrito = 'tipo' in donde ? this.programa.tipos.get(donde.tipo.id) : null;
      if (escrito !== null && escrito !== undefined) tipos.push(this.calcular(escrito));
      if (donde.clase === 'nombre') tipos.push(...this.buscar(donde.nombre).map(({ tipo }) => tipo));
      const clase = this.claseDe(tipos.at(-1) ?? BOOL);
      if (clase !== undefined && 'tipo' in donde) tipos.push(...clase.constructores.map(({ tipo }) => tipo));
      if (donde.clase === 'acceso') {
        const objeto = this.juicios.get(donde.objeto.id)?.tipo ?? BOOL;
        const suya = this.claseDe(objeto.clase === 'puntero' ? objeto.a : objeto);
        tipos.push(...(suya?.miembros.get(donde.miembro) ?? []).map(({ tipo }) => tipo));
      }
      for (const hijo of hijosDe(donde)) if (hijo.regla === 'expresion') recorrer(hijo);
    };
    recorrer(raiz);
    for (const capa of tipos.flatMap(capasDe)) {
      if (POR_CALCULAR.has(capa.clase))
        return `\`${escribirTipo(capa)}\` es un tipo que aquí no se ha calculado, y sin él no se puede decir más.`;
      if (capa.clase !== 'nombrado' || capa.clave === 'enum') continue;
      const porque = this.porQueNoSeSigue(capa);
      if (porque !== null) return porque;
    }
    return null;
  }

  private porQueNoSeSigue(tipo: Nombrado): string | null {
    const { nombre } = tipo;
    if (esNulo(tipo)) return null;
    if (nombre.startsWith('std::')) return `Esta mesa no sabe cómo es \`${nombre}\` por dentro.`;
    if (nombre.includes('<'))
      return `\`${nombre}\` sale de una plantilla, y aquí no se sabe qué tiene dentro.`;
    const clase = this.claseDe(tipo);
    const [base] = clase?.bases ?? [];
    return base === undefined
      ? null
      : `\`${nombre}\` hereda de \`${base}\`, y la herencia no se sigue en esta mesa.`;
  }

  private claseDe(tipo: Tipo): Clase | undefined {
    return claseDelTipo(this.entorno.clases, tipo);
  }

  // ─── Lo que se mira después de elegir ───────────────────────────────────────────────────────

  /** Que una función sea la que toca no quiere decir que se pueda usar ([dcl.fct.def.delete] ¶2). */
  private exigirUsable(donde: Expresion, { nombre, que, borrada, publico, dudosa }: Conocido): void {
    const cual = que === 'constructor' ? `El constructor de \`${nombre}\` que hace falta` : `\`${nombre}\``;
    if (borrada !== null) throw this.mal(donde, borrada.mensaje, borrada.regla);
    if (!publico)
      throw this.mal(
        donde,
        `${cual} no es público: solo se puede nombrar desde dentro de su clase.`,
        '[class.access.general] ¶1',
      );
    if (dudosa)
      throw this.limite(
        donde,
        `${cual} depende de lo que haya dentro de otra clase, y esa no se sigue en esta mesa.`,
      );
  }

  /** Lo que pasa al dar algo a un parámetro: puede que haya que copiarlo, y puede que no se deje. */
  exigirLlegada(donde: Expresion, dado: Operando, destino: Tipo): void {
    const deReferencia = destino.clase === 'referencia';
    const a = deReferencia ? destino.a : destino;
    const conversion = ligar(dado, destino, this.constructores);
    if (conversion === null)
      throw this.mal(
        donde,
        `Un campo de bits no tiene dirección, y \`${escribirTipo(destino)}\` necesita un objeto al que ligarse.`,
        '[class.bit] ¶3',
      );
    if (!esClase(a) || esNulo(a) || conversion.enlace?.aUnTemporal === false) return;
    // Un prvalue de la misma clase no se copia: es ya la receta de lo que hay que construir.
    if (mismoTipo(sinCv(a), sinCv(dado.tipo)) && dado.categoria === 'prvalue') return;
    this.elegirConstructor(donde, sinCv(a), [dado], false);
  }

  /** Todo valor de una clase acaba siendo un objeto, y ese objeto tendrá que morir ([class.dtor] ¶14). */
  private exigirQueMuera(donde: Expresion, tipo: Tipo): void {
    const impide = this.claseDe(tipo)?.alMorir ?? null;
    if (impide === null) return;
    if (this.sinEjecutar)
      throw this.limite(
        donde,
        `Si ${this.escrita(donde)} llega a ser un objeto hay que destruirlo, y su clase no deja. Dentro de \`sizeof\` no todos los compiladores lo miran.`,
      );
    throw this.mal(donde, impide.mensaje, impide.regla);
  }

  /** El constructor que se llama con esos argumentos, si se puede usar. */
  private elegirConstructor(
    donde: Expresion,
    tipo: Tipo,
    argumentos: readonly Operando[],
    directo: boolean,
  ): Llamable | null {
    const clase = this.claseDe(tipo);
    if (clase === undefined) return null;
    this.exigirQueMuera(donde, tipo);
    const todos = clase.constructores.flatMap((escrito): Llamable[] => {
      const conocido = this.resuelto(escrito);
      return conocido.tipo.clase === 'funcion' ? [{ conocido, tipo: conocido.tipo, objeto: null }] : [];
    });
    const candidatas = directo ? todos : todos.filter(({ conocido }) => conocido?.explicito !== true);
    const admiten = (unas: readonly Llamable[]) =>
      unas.some((una) => this.conversionesDe(una, argumentos) !== null);
    const nombre = `\`${escribirTipo(tipo)}\``;
    if (!admiten(candidatas) && admiten(todos))
      throw this.mal(
        donde,
        `El constructor de ${nombre} que haría falta es \`explicit\`: solo se usa cuando se escribe ${nombre} para pedirlo, y aquí nadie lo escribe.`,
        '[class.conv.ctor] ¶2',
      );
    return this.resolver(donde, `el constructor de ${nombre}`, candidatas, argumentos);
  }

  private escrita({ desde, hasta }: Expresion): string {
    return citarCodigo(this.programa.analisis.texto.slice(desde, hasta).replace(/\s+/gu, ' '));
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
    const suyos =
      corte === -1
        ? this.entorno.libres.get(normal)
        : this.claseLlamada(normal.slice(0, corte))?.miembros.get(normal.slice(corte + 2));
    return (suyos ?? []).map((conocido) => this.resuelto(conocido));
  }

  /** La clase con ese nombre, aunque sea el que le puso un `using`. */
  private claseLlamada(nombre: string): Clase | undefined {
    const alias = this.entorno.alias.get(nombre);
    return alias === undefined ? this.entorno.clases.get(nombre) : this.claseDe(alias);
  }

  private enumeradorDe(nombre: string): Tipo | undefined {
    const normal = nombre.replace(/^::/u, '');
    const corte = normal.lastIndexOf('::');
    const alias = corte === -1 ? undefined : this.entorno.alias.get(normal.slice(0, corte));
    return this.programa.enumeradores.get(
      alias?.clase === 'nombrado' ? `${alias.nombre}${normal.slice(corte)}` : normal,
    );
  }

  private nombre(expresion: NombreEnExpresion): Juicio {
    const [conocido, otro] = this.buscar(expresion.nombre);
    const deEnum = this.enumeradorDe(expresion.nombre);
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
    this.exigirUsable(expresion, conocido);
    if (conocido.que === 'miembro' && !conocido.estatico && !this.sinEjecutar) {
      throw this.mal(
        expresion,
        `${this.escrita(expresion)} es un dato de cada objeto: hay que decir de cuál, como en \`s.n\`.`,
        '[expr.prim.id.general] ¶3',
      );
    }
    return this.loNombrado(conocido);
  }

  private comprobarConocido(expresion: Expresion, { tipo, nombre, enPlantilla, bits }: Conocido): void {
    if (enPlantilla) {
      throw this.hayQueDeducir(
        expresion,
        `\`${nombre}\` es una plantilla, y deducir sus tipos es cosa de la otra mesa.`,
      );
    }
    if (marcadorDentroDe(tipo))
      throw this.hayQueDeducir(
        expresion,
        `El tipo de \`${nombre}\` lo deduce el compilador, y eso es cosa de la otra mesa.`,
      );
    if (capasDe(tipo).some(({ clase }) => clase === 'expresion'))
      throw this.limite(
        expresion,
        `El tipo de \`${nombre}\` sale de un \`decltype\` que esta mesa no sabe calcular.`,
      );
    if (Number.isNaN(bits))
      throw this.limite(expresion, `No se sabe cuántos bits ocupa \`${nombre}\`, y de eso depende su tipo.`);
  }

  private loNombrado(conocido: Conocido): Juicio {
    const { tipo } = conocido;
    const deReferencia = tipo.clase === 'referencia';
    const porque =
      tipo.clase === 'funcion'
        ? 'Es el nombre de una función: dice de cuál se habla.'
        : deReferencia && tipo.valor === 'rvalue'
          ? 'Tiene nombre, así que se puede volver a usar. Que se declarase con `&&` dice a qué se puede ligar, y no lo que es al nombrarlo.'
          : conocido.que === 'miembro' && !conocido.estatico
            ? 'Aquí dentro no se ejecuta nada: se pregunta por el miembro, y no hace falta decir de qué objeto.'
            : 'Es el nombre de una variable: dice de qué objeto se habla, y ese objeto sigue ahí después.';
    return juicioDe({
      tipo: deReferencia ? tipo.a : tipo,
      categoria: 'lvalue',
      porque,
      regla: '[expr.prim.id.unqual] ¶3',
      declarado: tipo,
      elegida: tipo.clase === 'funcion' ? conocido : null,
      bits: conocido.bits,
    });
  }

  // ─── Operadores de uno ──────────────────────────────────────────────────────────────────────

  private unaria(expresion: Unaria): Juicio {
    const { operador, operando } = expresion;
    if (operador === '&') return this.direccion(expresion);
    if (operador === 'throw' || operador === 'delete' || operador === 'new' || operador === 'co_await') {
      throw this.limite(expresion, `\`${operador}\` no se tasa en esta mesa.`);
    }
    const pregunta = operador === 'sizeof' || operador === 'alignof' || operador === 'noexcept';
    const suyo = pregunta ? this.juzgarSinEjecutar(operando) : this.juzgar(operando);
    if (operador === 'sizeof' || operador === 'alignof') {
      if (suyo.bits !== null)
        throw this.mal(
          expresion,
          `${this.escrita(sinParentesis(operando))} es un campo de bits. Su tamaño no se cuenta en bytes enteros, y \`${operador}\` solo sabe contar bytes.`,
          '[expr.sizeof] ¶1',
        );
      return this.medida(expresion, suyo.tipo);
    }
    if (operador === 'noexcept')
      return this.valor(
        BOOL,
        'Una pregunta al compilador: su respuesta es un valor.',
        '[expr.unary.noexcept] ¶2',
      );
    if (this.loDefineAlguien(operador, [suyo])) return this.operadorEscrito(expresion, operador, [suyo]);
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
          bits: suyo.bits,
        });
      case '!':
        this.exigirCondicion(expresion, operando, suyo);
        return this.valor(BOOL, 'El resultado es un `bool` recién calculado.', '[expr.unary.op] ¶9');
      default: {
        const sirve =
          esAritmetico(tipo) || esEnumSuelto(tipo) || (operador === '+' && tipo.clase === 'puntero');
        const calculado = promocionarBits(tipo, suyo.bits);
        if (!sirve || (operador === '~' && !esEntero(calculado))) {
          throw this.mal(
            expresion,
            `\`${operador}\` no se puede aplicar a un \`${escribirTipo(suyo.tipo)}\`.`,
            '[expr.unary.op] ¶7',
          );
        }
        return this.valor(
          calculado,
          'El resultado es un número recién calculado. No está en ningún objeto.',
          '[expr.unary.op] ¶2',
        );
      }
    }
  }

  private juzgarSinEjecutar(expresion: Expresion): Juicio {
    const antes = this.sinEjecutar;
    this.sinEjecutar = true;
    const juicio = this.juzgar(expresion);
    this.sinEjecutar = antes;
    return juicio;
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
        this.comprobarConocido(operando, conocido);
        this.exigirUsable(operando, conocido);
        if (conocido.tipo.clase === 'referencia') {
          throw this.mal(expresion, 'No hay punteros a un miembro que sea una referencia.', '[dcl.mptr] ¶4');
        }
        if (conocido.bits !== null)
          throw this.mal(
            expresion,
            `No hay punteros a \`${conocido.nombre}\`: es un campo de bits, comparte bytes con sus vecinos y no tiene dirección propia.`,
            '[class.bit] ¶3',
          );
        const prefijo = operando.nombre.slice(0, operando.nombre.lastIndexOf('::')).replace(/^::/u, '');
        const de = this.claseLlamada(prefijo)?.tipo.nombre ?? prefijo;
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
    if (suyo.bits !== null) throw this.sinDireccion(expresion, operando);
    if (this.hayOperador('&', [suyo]))
      throw this.limite(expresion, 'Su clase define qué hace `&`, y eso no se sigue en esta mesa.');
    return this.valor(
      { clase: 'puntero', a: suyo.tipo, cv: SIN_CV },
      'La dirección es un valor nuevo. El objeto del que se ha tomado sigue donde estaba.',
      '[expr.unary.op] ¶3',
    );
  }

  private sinDireccion(expresion: Expresion, operando: Expresion): FalloAlJuzgar {
    return this.mal(
      expresion,
      `${this.escrita(sinParentesis(operando))} es un campo de bits: comparte bytes con sus vecinos y no tiene dirección propia. Es un lvalue, y ni así se le puede poner un \`&\` delante.`,
      '[class.bit] ¶3',
    );
  }

  private sufija(expresion: Sufija): Juicio {
    const { operador, operando } = expresion;
    const suyo = this.juzgar(operando);
    if (operador !== '++' && operador !== '--')
      throw this.limite(expresion, `\`${operador}\` no se tasa en esta mesa.`);
    const cero = { tipo: fundamental('int'), categoria: 'prvalue', nulo: true } as const;
    if (this.loDefineAlguien(operador, [suyo, cero]))
      return this.operadorEscrito(expresion, operador, [suyo, cero]);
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
    // La coma es la única que, si nadie la ha escrito para esa clase, sigue haciendo lo de siempre.
    if (
      this.loDefineAlguien(operador, [una, otra]) &&
      (operador !== ',' || this.hayOperador(',', [una, otra]))
    )
      return this.operadorEscrito(expresion, operador, [una, otra]);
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
    const [a, b] = [enCuentas(una), enCuentas(otra)];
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
      if (deEnteros && ![a, b].every((tipo) => esEntero(tipoComun(tipo, tipo)))) throw no();
      const desplaza = operador === '<<' || operador === '>>';
      return this.valor(desplaza ? tipoComun(a, a) : tipoComun(a, b), porque, regla);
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
    // Al asignar solo cuenta la clase de la izquierda, salvo que haya una función escrita aparte.
    if ((esClase(tipo) && !esNulo(tipo)) || this.viables(operador, [una, otra]).length > 0)
      return this.operadorEscrito(expresion, operador, [una, otra]);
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
      bits: una.bits,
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
    if (numeros && (!deEnteros || (esEntero(destino) && esEntero(tipoComun(b, b))))) return;
    const mueve =
      (simple === '+' || simple === '-') && destino.clase === 'puntero' && !(b.clase === 'puntero');
    if (!mueve || this.aritmeticaDePunteros(simple, destino, b) === null) throw no();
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
      if (!this.llamadas.has(expresion.id))
        throw this.mal(
          expresion,
          `${this.escrita(expresion)} es un método ya unido a su objeto, y lo único que se puede hacer con él es llamarlo: \`(${this.programa.analisis.texto.slice(expresion.desde, expresion.hasta)})()\`.`,
          regla,
        );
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
    const ramas = [this.juzgar(siEs), this.juzgar(siNo)] as const;
    let [una, otra]: readonly [Operando, Operando] = ramas;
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
    if (glvaluesParecidos && !mismoTipo(una.tipo, otra.tipo) && ramas.some(({ bits }) => bits !== null))
      throw this.limite(
        expresion,
        'Con un campo de bits y distinto `const` a cada lado, la norma da un lvalue, y GCC y Clang no se ponen de acuerdo.',
      );
    if (!mismoTipo(una.tipo, otra.tipo) && (conClase || glvaluesParecidos)) {
      if (conClase && [[una, otra] as const, [otra, una] as const].some(([a, b]) => esElCasoDudoso(a, b)))
        throw this.limite(
          expresion,
          'Con un xvalue a un lado y un lvalue con más `const` al otro no hay una sola respuesta. La norma da un lvalue desde que se corrigió en 2024. GCC 15 y Clang 21 siguen dando un prvalue, como en C++14, y al ejecutarlo GCC mueve y Clang copia.',
        );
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
        bits: una.bits ?? otra.bits ?? null,
      });
    }
    const tipo = this.tipoDeLasRamas(expresion, una, otra);
    // El resultado es un objeto nuevo, y si la rama que toque ya era un objeto, hay que copiarlo.
    if (esClase(tipo)) for (const rama of ramas) this.exigirLlegada(expresion, rama, tipo);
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
    if ([a, b].every((tipo) => esAritmetico(tipo) || esEnumSuelto(tipo)))
      return tipoComun(enCuentas(una), enCuentas(otra));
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
      if (this.hayOperador('->', [{ tipo, categoria: 'lvalue', nulo: false }]))
        throw this.limite(expresion, 'Su clase define qué hace `->`, y eso no se sigue en esta mesa.');
      throw this.mal(
        expresion,
        `\`->\` va detrás de un puntero, y ${this.escrita(objeto)} es de tipo \`${escribirTipo(tipo)}\`${esClase(tipo) ? ', que no tiene ningún `operator->`' : ''}.`,
        '[expr.ref] ¶2',
      );
    }
    return { tipo: puntero.a, categoria: 'lvalue', nulo: false };
  }

  private miembros(expresion: AccesoAMiembro): {
    readonly objeto: Operando;
    readonly versiones: readonly Conocido[];
    /** Si lo que se nombra es uno de los valores de un `enum` de la clase. */
    readonly deEnum: Tipo | null;
  } {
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
    const versiones = (this.claseDe(tipo)?.miembros.get(expresion.miembro) ?? []).map((uno) =>
      this.resuelto(uno),
    );
    const deEnum = this.programa.enumeradores.get(`${tipo.nombre}::${expresion.miembro}`) ?? null;
    if (versiones.length === 0 && deEnum === null) {
      throw this.mal(
        expresion,
        `\`${tipo.nombre}\` no tiene ningún miembro \`${expresion.miembro}\`${tipo.completo ? '' : ': solo se conoce su nombre'}.`,
        '[expr.ref] ¶4',
      );
    }
    return { objeto, versiones, deEnum };
  }

  private acceso(expresion: AccesoAMiembro): Juicio {
    const { objeto, versiones, deEnum } = this.miembros(expresion);
    const [conocido, otro] = versiones;
    if (deEnum !== null)
      return this.valor(
        deEnum,
        'Es uno de los valores de un `enum` de la clase, y no una parte del objeto.',
        '[expr.ref] ¶6',
      );
    if (conocido === undefined || otro !== undefined)
      throw this.limite(
        expresion,
        `Hay varios \`${expresion.miembro}\`, y solo se sabe cuál es al llamarlo con sus argumentos.`,
      );
    this.comprobarConocido(expresion, conocido);
    this.exigirUsable(expresion, conocido);
    const { tipo, estatico, mutable, bits } = conocido;
    if (tipo.clase === 'funcion' && !estatico)
      throw this.mal(
        expresion,
        `\`${expresion.miembro}\` es un método, y lo único que se puede hacer con él detrás del punto es llamarlo.`,
        '[expr.ref] ¶6',
      );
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
        porque:
          tipo.clase === 'funcion'
            ? 'Es una función de la clase, y no necesita ningún objeto. Dice de cuál se habla.'
            : 'Es un dato de la clase y no del objeto: hay uno solo, y sigue ahí.',
        regla: '[expr.ref] ¶6',
        declarado: tipo,
      });
    }
    const cv = mutable ? cvDe(objeto.tipo).filter((cual) => cual !== 'const') : cvDe(objeto.tipo);
    return juicioDe({
      tipo: calificar(tipo, cv),
      categoria: objeto.categoria === 'lvalue' ? 'lvalue' : 'xvalue',
      porque:
        bits === null
          ? porqueDelMiembro(objeto.categoria)
          : `${porqueDelMiembro(objeto.categoria)} Ocupa ${bits === 1 ? 'un bit' : `${bits} bits`}, y no tiene dirección propia.`,
      regla: '[expr.ref] ¶6',
      declarado: tipo,
      bits,
    });
  }

  private indice(expresion: Indice): Juicio {
    const una = this.juzgar(expresion.array);
    const [indice, ...mas] = separados(expresion.indice);
    if (indice === undefined) throw this.limite(expresion, 'Entre los corchetes no hay nada.');
    const otra = this.juzgar(indice);
    if (esClase(una.tipo) && !esNulo(una.tipo))
      return this.operadorEscrito(expresion, '[]', [una, otra, ...mas.map((uno) => this.juzgar(uno))]);
    if (mas.length > 0)
      throw this.mal(
        expresion,
        'Desde C++23, la coma dentro de los corchetes separa argumentos, y un array solo admite uno. Entre paréntesis, `[(1, 2)]`, vuelve a ser la coma de siempre.',
        '[expr.sub] ¶2',
      );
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
    this.llamadas.add(funcion.id);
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
    return this.loQueDevuelve(expresion, elegida);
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
    if (this.hayOperador('()', [this.juzgar(funcion)]))
      throw this.limite(funcion, 'Su clase define qué pasa al llamarlo, y eso no se sigue en esta mesa.');
    throw this.mal(
      funcion,
      `${this.escrita(funcion)} es de tipo \`${escribirTipo(tipo)}\`, y eso no se puede llamar.`,
      '[expr.call] ¶1',
    );
  }

  /** De las candidatas, la que se llama. `quien` es como se la nombra en una frase: «el constructor de `C`». */
  private resolver(
    expresion: Expresion,
    quien: string,
    candidatas: readonly Llamable[],
    argumentos: readonly Operando[],
  ): Llamable {
    const dePlantilla = candidatas.find(({ conocido }) => conocido?.enPlantilla === true);
    if (dePlantilla !== undefined)
      throw this.hayQueDeducir(
        expresion,
        `${mayuscula(quien)} es una plantilla, y deducir sus tipos es cosa de la otra mesa.`,
      );
    if (argumentos.some(({ tipo }) => esVoid(tipo)))
      throw this.mal(
        expresion,
        `${mayuscula(aQuien(quien))} no se le puede pasar un \`void\`: no es nada.`,
        '[expr.call] ¶7',
      );
    const viables = candidatas.flatMap((llamable) => {
      const conversiones = this.conversionesDe(llamable, argumentos);
      return conversiones === null ? [] : [{ llamable, conversiones }];
    });
    const eleccion = elegir(viables.map(({ conversiones }) => conversiones));
    if (eleccion.clase === 'una') {
      const una = viables[eleccion.cual];
      if (una !== undefined) {
        this.exigirUso(expresion, una.llamable, argumentos);
        return una.llamable;
      }
    }
    if (eleccion.clase === 'ambigua') {
      const suyas = eleccion.entre.map((cual) => `\`${escribirTipo(viables[cual]?.llamable.tipo ?? BOOL)}\``);
      throw this.mal(
        expresion,
        `Hay varias versiones ${deQuien(quien)} igual de buenas: ${suyas.join(' y ')}. El compilador no elige por ti.`,
        '[over.match.best.general] ¶2',
      );
    }
    const impide = this.elObjetoNoVale(quien, candidatas, argumentos);
    if (impide !== null) throw this.mal(expresion, impide, '[over.match.funcs.general] ¶4');
    const dados = argumentos
      .map(({ tipo, categoria }) => `un ${categoria} de tipo \`${escribirTipo(tipo)}\``)
      .join(' y ');
    throw this.mal(
      expresion,
      candidatas.length > 1
        ? `Ninguna versión ${deQuien(quien)} ${dados === '' ? 'se puede llamar sin darle nada' : `admite ${dados}`}.`
        : `${mayuscula(quien)} es de tipo \`${escribirTipo(candidatas[0]?.tipo ?? BOOL)}\`, y ${dados === '' ? 'no se puede llamar sin darle nada' : `no admite ${dados}`}.`,
      '[over.match.viable] ¶1',
    );
  }

  /** Si lo que estorba es el objeto sobre el que se llama a un método, qué le pasa; o `null` si es otra cosa. */
  private elObjetoNoVale(
    quien: string,
    candidatas: readonly Llamable[],
    argumentos: readonly Operando[],
  ): string | null {
    const [una, otra] = candidatas.filter(({ conocido, tipo, objeto }) => {
      if (objeto === null) return false;
      // Con `this`, el objeto es el primer parámetro. Se quita, y se mira si los demás argumentos valían.
      const demas = conocido?.conObjeto === true ? { ...tipo, parametros: tipo.parametros.slice(1) } : tipo;
      const suyo =
        conocido === null
          ? null
          : {
              ...conocido,
              conObjeto: false,
              obligatorios: conocido.obligatorios - Number(conocido.conObjeto),
            };
      return this.conversionesDe({ conocido: suyo, tipo: demas, objeto: null }, argumentos) !== null;
    });
    if (una === undefined || una.objeto === null) return null;
    const { tipo, categoria } = una.objeto;
    if (otra !== undefined)
      return `Ninguna versión ${deQuien(quien)} se puede llamar sobre un ${categoria} de tipo \`${escribirTipo(tipo)}\`.`;
    if (una.conocido?.conObjeto === true)
      return `${mayuscula(quien)} recibe su objeto en un \`${escribirTipo(una.tipo.parametros[0]?.tipo ?? tipo)}\`, y eso no admite un ${categoria} de tipo \`${escribirTipo(tipo)}\`.`;
    const { cv, referencia } = una.tipo;
    const falta = cvDe(tipo).find((cual) => !cv.includes(cual));
    if (falta !== undefined)
      return `El objeto es \`${falta}\`, y ${quien} no lleva \`${falta}\` detrás de los paréntesis: no promete respetarlo.`;
    return referencia === 'rvalue'
      ? `${mayuscula(quien)} lleva \`&&\` detrás de los paréntesis: solo se puede llamar sobre algo que se pueda vaciar, y aquí el objeto es un lvalue.`
      : `${mayuscula(quien)} lleva \`&\` detrás de los paréntesis: solo se puede llamar sobre un lvalue, y aquí el objeto es un ${categoria}.`;
  }

  /** La que se ha elegido tiene que poder usarse, y cada argumento, llegar a su parámetro. */
  private exigirUso(
    expresion: Expresion,
    { conocido, tipo, objeto }: Llamable,
    argumentos: readonly Operando[],
  ): void {
    if (conocido !== null) this.exigirUsable(expresion, conocido);
    const dados = conocido?.conObjeto === true && objeto !== null ? [objeto, ...argumentos] : argumentos;
    for (const [posicion, dado] of dados.entries()) {
      const parametro = tipo.parametros[posicion];
      if (parametro !== undefined) this.exigirLlegada(expresion, dado, parametro.tipo);
      else if (this.claseDe(dado.tipo)?.conCopiaPropia === true)
        throw this.limite(
          expresion,
          'Pasar por los puntos suspensivos un objeto que se copia a su manera depende de cada compilador.',
        );
    }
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

  private loQueDevuelve(expresion: Expresion, { tipo: { devuelve }, conocido }: Llamable): Juicio {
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
    this.exigirQueMuera(expresion, tipo);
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
      const deFuncion = suyo.tipo.clase === 'funcion';
      if (suyo.categoria === 'lvalue')
        this.exigirLlegada(expresion, suyo, { clase: 'referencia', valor: 'lvalue', a: suyo.tipo });
      const que =
        suyo.categoria === 'prvalue' || suyo.bits !== null
          ? `Antes, el valor de ${this.escrita(argumento)} se guarda en un temporal, porque una referencia necesita un objeto. De ese temporal habla el resultado.`
          : 'El objeto es el mismo y no se ha movido: solo se da permiso para vaciarlo.';
      return juicioDe({
        tipo: suyo.tipo,
        categoria: deFuncion ? 'lvalue' : 'xvalue',
        porque: deFuncion
          ? 'Una referencia a una función da siempre un lvalue: una función no tiene nada que se pueda vaciar.'
          : `Es un \`static_cast\` a \`${escribirTipo({ clase: 'referencia', valor: 'rvalue', a: suyo.tipo })}\`, y nada más. ${que}`,
        regla: '[forward] ¶9',
      });
    }
    if (nombre === 'std::as_const') {
      if (suyo.categoria !== 'lvalue')
        throw this.mal(
          expresion,
          '`std::as_const` está borrada para lo que no es un lvalue: devolvería una referencia a algo que se va.',
          '[utility.as.const] ¶1',
        );
      this.exigirLlegada(expresion, suyo, { clase: 'referencia', valor: 'lvalue', a: suyo.tipo });
      return juicioDe({
        tipo: constante(suyo.tipo),
        categoria: 'lvalue',
        porque:
          suyo.bits === null
            ? 'El mismo objeto, visto con un `const` delante.'
            : 'Un campo de bits no tiene dirección: su valor se copia a un temporal, y de él habla el resultado.',
        regla: '[utility.as.const] ¶1',
      });
    }
    const pedido = this.programa.leerTipo(nombre.slice('std::forward<'.length, -1));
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
    this.exigirLlegada(expresion, suyo, { clase: 'referencia', valor: elegida.valor, a });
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

  private versionesDelOperador(operador: string, [objeto]: readonly Operando[]): readonly Llamable[] {
    const nombre = `operator${operador}`;
    const suya = objeto === undefined ? undefined : this.claseDe(objeto.tipo);
    const llamables = (conocidos: readonly Conocido[], suyo: Operando | null): Llamable[] =>
      conocidos.flatMap((escrito) => {
        const conocido = this.resuelto(escrito);
        return conocido.tipo.clase === 'funcion' ? [{ conocido, tipo: conocido.tipo, objeto: suyo }] : [];
      });
    return [
      ...llamables(suya?.miembros.get(nombre) ?? [], objeto ?? null),
      ...llamables(this.entorno.libres.get(nombre) ?? [], null),
    ];
  }

  private hayOperador(operador: string, operandos: readonly Operando[]): boolean {
    return this.versionesDelOperador(operador, operandos).length > 0;
  }

  /** Las versiones de un operador que admiten esos operandos, con las que se consiguen dándoles la vuelta. */
  private viables(operador: string, operandos: readonly Operando[]): readonly Viable[] {
    // Un miembro recibe su objeto por la izquierda; una función suelta los recibe todos.
    const admiten = (
      versiones: readonly Llamable[],
      dados: readonly Operando[],
      retoque: Retoque,
    ): Viable[] =>
      versiones.flatMap((llamable) => {
        const argumentos = llamable.objeto === null ? dados : dados.slice(1);
        const conversiones = this.conversionesDe(llamable, argumentos);
        if (conversiones === null) return [];
        const enOrden = retoque === 'al-reves' ? conversiones.toReversed() : conversiones;
        return [{ llamable, argumentos, conversiones: enOrden, retoque }];
      });
    const suyas = admiten(this.versionesDelOperador(operador, operandos), operandos, 'ninguno');
    if (operador !== '==' && operador !== '!=') return suyas;
    // Desde C++20, `a != b` se prueba también como `!(a == b)`, y los dos, con los operandos cambiados.
    const cambiados = operandos.toReversed();
    const reescribibles = (dados: readonly Operando[]) =>
      this.versionesDelOperador('==', dados).filter((version) => !this.tieneSuContrario(version));
    return [
      ...suyas,
      ...(operador === '!=' ? admiten(reescribibles(operandos), operandos, 'negado') : []),
      ...admiten(reescribibles(cambiados), cambiados, 'al-reves'),
    ];
  }

  /** Si junto a un `operator==` hay un `operator!=` igual, el `==` no se usa para otra cosa ([over.match.oper] ¶4). */
  private tieneSuContrario({ tipo, objeto }: Llamable): boolean {
    const contrarios =
      objeto === null
        ? (this.entorno.libres.get('operator!=') ?? [])
        : (this.claseDe(objeto.tipo)?.miembros.get('operator!=') ?? []);
    const recibe = (suyo: Tipo): string =>
      suyo.clase === 'funcion' ? escribirTipo({ ...suyo, devuelve: null, noLanza: false, noexcept: '' }) : '';
    return contrarios.some((otro) => recibe(this.resuelto(otro).tipo) === recibe(tipo));
  }

  /**
   * ¿Lo que hace ese operador lo decide una función? Con una clase, siempre. Con un `enum`, si hay alguna
   * escrita que lo admita; si no, vale el que trae el lenguaje ([over.match.oper] ¶1 y ¶3).
   */
  private loDefineAlguien(operador: string, operandos: readonly Operando[]): boolean {
    if (operandos.some(({ tipo }) => esClase(tipo) && !esNulo(tipo))) return true;
    return operandos.some(({ tipo }) => esEnum(tipo)) && this.viables(operador, operandos).length > 0;
  }

  private operadorEscrito(expresion: Expresion, operador: string, operandos: readonly Operando[]): Juicio {
    const [primero] = operandos;
    if (/^[<>]=?$/u.test(operador) && this.hayOperador('<=>', operandos))
      throw this.limite(
        expresion,
        `\`${operador}\` se puede sacar del \`operator<=>\`, y eso no se sigue en esta mesa.`,
      );
    const viables = this.viables(operador, operandos);
    const eleccion = elegir(
      viables.map(({ conversiones }) => conversiones),
      viables.map(({ retoque }) => RETOQUES.indexOf(retoque)),
    );
    const una = eleccion.clase === 'una' ? viables[eleccion.cual] : undefined;
    if (una === undefined) {
      const deConst =
        operador === '=' && primero !== undefined && cvDe(primero.tipo).length > 0
          ? `Lo de la izquierda es \`${cvDe(primero.tipo).join(' ')}\`, y el \`operator=\` de su clase no lo admite.`
          : null;
      throw this.mal(
        expresion,
        eleccion.clase === 'ambigua'
          ? `Hay varios \`operator${operador}\` igual de buenos.`
          : (deConst ??
              (this.hayOperador(operador, operandos)
                ? `Ningún \`operator${operador}\` admite esos operandos.`
                : `Nadie ha escrito un \`operator${operador}\` para eso.`)),
        '[over.match.oper] ¶2',
      );
    }
    const { llamable, argumentos, retoque } = una;
    this.exigirUso(expresion, llamable, argumentos);
    if (llamable.conocido !== null) this.comprobarConocido(expresion, llamable.conocido);
    if (retoque === 'ninguno') {
      const juicio = this.loQueDevuelve(expresion, llamable);
      const deQue = llamable.objeto === null ? 'escrita aparte' : 'de la clase';
      return { ...juicio, porque: `\`${operador}\` es aquí una función ${deQue}. ${juicio.porque}` };
    }
    const { devuelve } = llamable.tipo;
    if (devuelve === null || !mismoTipo(sinCv(devuelve), BOOL))
      throw this.limite(
        expresion,
        'El `operator==` que toca no devuelve un `bool`. La norma pide que lo devuelva para poder darle la vuelta, y no todos los compiladores lo exigen.',
      );
    const comoSeLee =
      retoque === 'negado'
        ? 'Nadie ha escrito un `operator!=`, y no hace falta: `a != b` se lee como `!(a == b)`.'
        : `El \`operator==\` que hay recibe los operandos en el otro orden, y el compilador les da la vuelta: \`a ${operador} b\` se lee como \`${operador === '==' ? 'b == a' : '!(b == a)'}\`.`;
    return { ...this.valor(BOOL, comoSeLee, '[over.match.oper] ¶10'), elegida: llamable.conocido };
  }

  // ─── Tipos escritos ─────────────────────────────────────────────────────────────────────────

  private tipoEscrito(expresion: Expresion, id: IdNodo): Tipo {
    const escrito = this.programa.tipos.get(id) ?? null;
    const tipo = escrito === null ? null : this.calcular(escrito);
    if (tipo === null || capasDe(tipo).some(({ clase }) => POR_CALCULAR.has(clase))) {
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
      return this.convertido(expresion, 'static_cast', tipo, argumento, primero);
    }
    if (tipo.clase === 'array' || tipo.clase === 'funcion')
      throw this.limite(expresion, 'Construir un array así no se tasa en esta mesa.');
    const porque = esVoid(tipo)
      ? 'Tira lo que le den y no es nada.'
      : 'Construye un valor nuevo. Todavía no es ningún objeto: lo será donde haga falta uno.';
    const valor = this.valor(esClase(tipo) ? tipo : sinCv(tipo), porque, '[expr.type.conv] ¶2');
    if (tipo.clase === 'nombrado' && esClase(tipo)) {
      this.construirClase(expresion, tipo, argumentos, expresion.llaves);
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
    return { ...this.convertido(expresion, '(tipo)', tipo, argumento, expresion), porque };
  }

  private construirClase(
    expresion: Expresion,
    tipo: Nombrado,
    argumentos: readonly Juicio[],
    llaves: boolean,
  ): void {
    const nombre = `\`${tipo.nombre}\``;
    const clase = this.claseDe(tipo);
    if (!tipo.completo)
      throw this.mal(
        expresion,
        `De ${nombre} solo se conoce el nombre: no se puede construir ninguno.`,
        '[expr.type.conv] ¶2',
      );
    const [base] = clase?.bases ?? [];
    if (clase === undefined || base !== undefined)
      throw this.limite(
        expresion,
        this.porQueNoSeSigue(tipo) ?? `Aquí no se sabe qué hay dentro de ${nombre}.`,
      );
    if (clase.abstracta)
      throw this.mal(
        expresion,
        `${nombre} tiene una función sin escribir, con \`= 0\`. Solo sirve de base para otras clases, y no se puede construir ninguno.`,
        '[class.abstract] ¶2',
      );
    this.exigirQueMuera(expresion, tipo);
    const [unico, otro] = argumentos;
    const deOtro = unico !== undefined && otro === undefined && mismoTipo(sinCv(unico.tipo), sinCv(tipo));
    // Un prvalue de la misma clase ya es la receta de lo que hay que construir ([dcl.init.general] ¶16.6).
    if (deOtro && unico.categoria === 'prvalue') return;
    const candidatas = clase.constructores.map((uno) => this.resuelto(uno));
    if (llaves && candidatas.some(({ tipo: suyo }) => escribirTipo(suyo).includes('std::initializer_list')))
      throw this.limite(
        expresion,
        'Con llaves se mira antes el constructor que recibe una lista, y aquí no.',
      );
    const valeAlguno = candidatas.some(
      (conocido) =>
        conocido.tipo.clase === 'funcion' &&
        this.conversionesDe({ conocido, tipo: conocido.tipo, objeto: null }, argumentos) !== null,
    );
    if (clase.esAgregado && !deOtro && (llaves || !valeAlguno)) {
      this.rellenarDatos(expresion, clase, argumentos, llaves);
      return;
    }
    const elegido = this.elegirConstructor(expresion, tipo, argumentos, true);
    const parametros = elegido?.tipo.parametros.map(({ tipo: suyo }) => suyo) ?? [];
    if (llaves) this.exigirQueQuepan(expresion, argumentos, parametros);
  }

  /** Un agregado se construye dando un valor a cada dato, en orden ([dcl.init.aggr] ¶4). */
  private rellenarDatos(
    expresion: Expresion,
    clase: Clase,
    argumentos: readonly Juicio[],
    llaves: boolean,
  ): void {
    const nombre = `\`${clase.tipo.nombre}\``;
    // De una unión solo se puede dar valor al primero.
    const datos = clase.esUnion ? clase.datos.slice(0, 1) : clase.datos;
    if (clase.conSinNombre && argumentos.length > 0)
      throw this.limite(
        expresion,
        `Dentro de ${nombre} hay algo sin nombre, y aquí no se reparte entre sus datos.`,
      );
    if (
      argumentos.length > datos.length &&
      !(llaves && datos.some(({ conocido }) => seReparte(conocido.tipo)))
    )
      throw this.mal(
        expresion,
        `${nombre} tiene ${datos.length === 1 ? 'un dato' : `${datos.length} datos`} a los que dar valor, y aquí hay ${argumentos.length}.`,
        '[dcl.init.aggr] ¶8',
      );
    const tipos = datos.map(({ conocido }) => this.calcular(conocido.tipo));
    for (const [posicion, dado] of argumentos.entries()) {
      const destino = tipos[posicion];
      if (destino !== undefined && convertir(dado, destino, this.constructores) !== null) {
        this.exigirLlegada(expresion, dado, destino);
        continue;
      }
      if (llaves && (destino === undefined || seReparte(destino)))
        throw this.limite(
          expresion,
          'Aquí los valores se reparten entre los datos de dentro, y eso no se sigue.',
        );
      throw this.mal(
        expresion,
        `\`${datos[posicion]?.conocido.nombre ?? ''}\` es de tipo \`${escribirTipo(destino ?? BOOL)}\`, y no admite un ${dado.categoria} de tipo \`${escribirTipo(dado.tipo)}\`.`,
        '[dcl.init.aggr] ¶4',
      );
    }
    for (const { conocido, conValor } of datos.slice(argumentos.length)) {
      if (conValor) continue;
      const suyo = elementoDe(this.calcular(conocido.tipo));
      if (suyo.clase === 'referencia')
        throw this.mal(
          expresion,
          `\`${conocido.nombre}\` es una referencia, y se queda sin ningún objeto al que ligarse.`,
          '[dcl.init.aggr] ¶5',
        );
      // Entre paréntesis, un dato sin valor se construye como `A()`, y entre llaves como `A{}`: si es otro
      // agregado, las llaves reparten dentro y no llaman a su constructor ([dcl.init.aggr] ¶5, [dcl.init.general] ¶16).
      if (suyo.clase === 'nombrado' && esClase(suyo) && !(llaves && this.claseDe(suyo)?.esAgregado === true))
        this.elegirConstructor(expresion, suyo, [], !llaves);
      else if (esClase(suyo)) {
        const dentro = this.claseDe(suyo);
        if (dentro !== undefined) this.rellenarDatos(expresion, dentro, [], true);
      }
    }
    if (llaves) this.exigirQueQuepan(expresion, argumentos, tipos);
  }

  /** Entre llaves no se admite un número que quizá no quepa. Si cabe depende de cuánto vale, y eso no se calcula. */
  private exigirQueQuepan(expresion: Expresion, dados: readonly Operando[], destinos: readonly Tipo[]): void {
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
    return this.convertido(
      expresion,
      expresion.operador,
      tipo,
      this.juzgar(expresion.operando),
      expresion.operando,
    );
  }

  /** El resultado de un molde: lo que diga el tipo al que se convierte ([expr.static.cast] ¶1). */
  private convertido(
    expresion: Expresion,
    operador: string,
    tipo: Tipo,
    suyo: Juicio,
    operando: Expresion,
  ): Juicio {
    const regla =
      {
        '(tipo)': '[expr.cast] ¶1',
        const_cast: '[expr.const.cast] ¶1',
        reinterpret_cast: '[expr.reinterpret.cast] ¶1',
      }[operador] ?? '[expr.static.cast] ¶1';
    if (operador === 'dynamic_cast')
      throw this.limite(expresion, '`dynamic_cast` necesita herencia, y aquí no se mira.');
    if (tipo.clase === 'nombrado' && esClase(tipo) && !esNulo(tipo) && !esVoid(suyo.tipo)) {
      if (operador === 'static_cast' || operador === '(tipo)') {
        this.construirClase(expresion, tipo, [suyo], false);
        return this.valor(tipo, 'Convertir a una clase es construir un objeto nuevo de ella.', regla);
      }
    }
    const vale = this.valeElMolde(operador, tipo, suyo);
    if (vale === null) throw this.limite(expresion, 'Esta conversión depende de cosas que la mesa no mira.');
    if (!vale && suyo.bits !== null && tipo.clase === 'referencia')
      throw this.mal(
        expresion,
        `Un campo de bits no tiene dirección, y \`${escribirTipo(tipo)}\` necesita un objeto al que ligarse.`,
        '[class.bit] ¶3',
      );
    if (!vale) {
      throw this.mal(
        expresion,
        `Un \`${escribirTipo(suyo.tipo)}\` no se puede convertir así en \`${escribirTipo(tipo)}\`.`,
        regla,
      );
    }
    if (tipo.clase === 'referencia') {
      const aLvalue = tipo.valor === 'lvalue' || tipo.a.clase === 'funcion';
      const deUnTemporal = convertir(suyo, tipo, this.constructores)?.enlace?.aUnTemporal === true;
      if (deUnTemporal) this.exigirLlegada(expresion, suyo, tipo);
      const que = aLvalue ? 'lvalue' : 'xvalue';
      const mismo = suyo.categoria !== 'prvalue' && suyo.bits === null && !deUnTemporal;
      const deQue = mismo
        ? `${que}: el mismo objeto, ${aLvalue ? 'nombrado de otra manera' : 'con permiso para vaciarlo'}.`
        : suyo.categoria === 'prvalue' && !deUnTemporal
          ? `${que}. ${this.escrita(operando)} no era ningún objeto todavía: su valor se guarda en un temporal, y la expresión habla de él.`
          : `${que} de un temporal nuevo, hecho con el valor de ${this.escrita(operando)}. A ${this.escrita(operando)} no le pasa nada.`;
      return juicioDe({
        tipo: tipo.a,
        categoria: que,
        porque: `Convertir a \`${escribirTipo(tipo)}\` da un ${deQue}`,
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
    // Los campos de bits se dejan leer por una referencia, y no que se les quite el `const` por ella.
    if (suyo.bits !== null && deReferencia && operador !== 'static_cast')
      return operador === '(tipo)' && estatico === true;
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
      return ligar(suyo, tipo, this.constructores) !== null;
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
    return false;
  }
}

/**
 * `c ? std::move(a) : b`, con `b` constante. En C++26 el xvalue pasa a ser un lvalue ([expr.cond] ¶4.3 con la
 * incidencia CWG 2865, resuelta en 2024). Con el texto de C++17 a C++23 cada rama se podía convertir en la
 * otra, y no compilaba. Los compiladores siguen con el de C++14, que pedía ligar la referencia a un lvalue.
 */
const esElCasoDudoso = (uno: Operando, otro: Operando): boolean =>
  uno.categoria === 'xvalue' &&
  otro.categoria === 'lvalue' &&
  mismoTipo(sinCv(uno.tipo), sinCv(otro.tipo)) &&
  admiteCalificar(uno.tipo, otro.tipo);

/** El tipo de un operando al entrar en una cuenta: sin `const`, y con sus bits promocionados si los tiene. */
const enCuentas = ({ tipo, bits }: Operando): Tipo =>
  (bits ?? null) === null ? comoValor(tipo) : promocionarBits(sinCv(tipo), bits);

/** `[1, 2]`: desde C++23, las comas sueltas de unos corchetes separan argumentos ([expr.sub] ¶1). */
const separados = (indice: Expresion): readonly Expresion[] =>
  indice.clase === 'binaria' && indice.operador === ','
    ? [...separados(indice.izquierda), indice.derecha]
    : [indice];

const sinParentesis = (expresion: Expresion): Expresion =>
  expresion.clase === 'parentesis' ? sinParentesis(expresion.dentro) : expresion;

const elementoDe = (tipo: Tipo): Tipo => (tipo.clase === 'array' ? elementoDe(tipo.de) : tipo);

/** Entre llaves, los valores de una lista se pueden repartir entre los datos de un dato ([dcl.init.aggr] ¶15). */
const seReparte = (tipo: Tipo): boolean => tipo.clase === 'array' || esClase(tipo);

const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);
const deQuien = (quien: string): string => (quien.startsWith('el ') ? `d${quien}` : `de ${quien}`);
const aQuien = (quien: string): string => (quien.startsWith('el ') ? `a${quien.slice(1)}` : `a ${quien}`);

/** ¿Lleva dentro, en algún sitio, un `auto` por deducir? */
const marcadorDentroDe = (tipo: Tipo): boolean =>
  marcadorDe(tipo) !== null || capasDe(tipo).some(({ clase }) => clase === 'marcador');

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

/** Un juez para lo que está escrito en `desde`: conoce los nombres de las sentencias de antes. */
function juezDe(
  desde: Pick<Expresion, 'desde' | 'hasta'>,
  analisis: Analisis,
  significado: Significado,
): Juez {
  const leerTipo = (escrito: string): Tipo | null => {
    const antes = analisis.texto.slice(0, sentenciaDe(desde, analisis));
    return (
      entender(analizar(`${antes}\nusing Tipo_ = ${escrito};`, 'cpp')).declarados.at(-1)?.lectura.tipo ?? null
    );
  };
  const { tipos, enumeradores } = significado;
  return new Juez({ analisis, entorno: entornoDe(analisis, significado), tipos, enumeradores, leerTipo });
}

/** El tipo con sus `decltype(e)` calculados, o `null` si hay alguno que no se sabe calcular. */
export function sinDecltypes(
  tipo: Tipo,
  donde: Pick<Expresion, 'desde' | 'hasta'>,
  analisis: Analisis,
  significado: Significado,
): Tipo | null {
  const suyo = juezDe(donde, analisis, significado).calcular(tipo);
  return capasDe(suyo).some(({ clase }) => clase === 'expresion') ? null : suyo;
}

/** Tasa una expresión que está en un programa ya analizado. */
export function juzgar(expresion: Expresion, analisis: Analisis, significado: Significado): Juicios {
  const juez = juezDe(expresion, analisis, significado);
  try {
    juez.juzgar(expresion);
    return { juicios: juez.juicios, fallo: null };
  } catch (error) {
    return { juicios: juez.juicios, fallo: conSusDudas(error, juez) };
  }
}

/** Decir que algo no compila pide estar seguro: si hay algo que aquí no se sigue, se dice eso. */
function conSusDudas(error: unknown, juez: Juez): FalloDeExpresion {
  if (!(error instanceof FalloAlJuzgar)) throw error;
  const { fallo } = error;
  const duda = fallo.clase === 'error' ? juez.loQueNoSeSigue(fallo) : null;
  return duda === null ? fallo : { ...fallo, clase: 'limite', mensaje: duda, regla: null };
}

/** ¿Puede ese valor acabar en algo de ese tipo? Puede que haya que copiarlo, y que no se deje. */
export function exigirQueLlegue(
  dado: Operando,
  destino: Tipo,
  donde: Expresion,
  analisis: Analisis,
  significado: Significado,
): FalloDeExpresion | null {
  const juez = juezDe(donde, analisis, significado);
  try {
    juez.exigirLlegada(donde, dado, destino);
    return null;
  } catch (error) {
    return conSusDudas(error, juez);
  }
}

/** Dónde empieza la sentencia que contiene la expresión: hasta ahí se conocen los nombres. */
function sentenciaDe(donde: Pick<Expresion, 'desde' | 'hasta'>, { sentencias }: Analisis): number {
  return sentencias.find(({ desde, hasta }) => desde <= donde.desde && donde.hasta <= hasta)?.desde ?? 0;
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
