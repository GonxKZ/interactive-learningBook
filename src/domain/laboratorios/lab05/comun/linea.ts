/**
 * Una línea en la que el compilador tiene que deducir algo: una llamada a una plantilla, una variable con
 * `auto` o con `decltype(auto)`, o un objeto de una plantilla de clase a la que no se le dan argumentos.
 */
import type { DeclaradorCompleto, Expresion, Sentencia } from './arbol.ts';
import { juzgar } from './categorias.ts';
import type { Juicio } from './categorias.ts';
import { noSeLee } from './consejos.ts';
import { convertir } from './conversiones.ts';
import { conDecltypeAuto, deducir, leerArgumentoDado } from './deduccion.ts';
import type { Argumento, Deduccion } from './deduccion.ts';
import { elegirMolde } from './eleccion.ts';
import type { EleccionDeMolde } from './eleccion.ts';
import { desglosar } from './huecos.ts';
import type { Valor } from './huecos.ts';
import { conEscritos, esClaseSinArgumentos, guiasDe, moldeDe, moldeDeVariables } from './moldes.ts';
import type { Molde } from './moldes.ts';
import { marcadorDe } from './significado.ts';
import type { Declarado } from './significado.ts';
import { Taller } from './taller.ts';
import { escribirTipo, mismoTipo, sinCv } from './tipos.ts';
import type { Tipo } from './tipos.ts';

export interface FalloDeLinea {
  /** `error` si no compila; `limite` si aquí no se sabe leer. */
  readonly clase: 'error' | 'limite';
  readonly mensaje: string;
  readonly regla: string | null;
}

export type LineaEstudiada =
  | { readonly clase: 'fallo'; readonly fallo: FalloDeLinea }
  /** `decltype(auto) x = e;`: no hay molde. */
  | {
      readonly clase: 'copia';
      readonly nombre: string;
      readonly dado: string;
      readonly juicio: Juicio;
      readonly tipo: Tipo;
    }
  | {
      readonly clase: 'deduccion';
      /** Qué se deduce: los tipos de una llamada, los de unas variables o los argumentos de una clase. */
      readonly que: 'llamada' | 'variable' | 'clase';
      readonly nombre: string;
      readonly argumentos: readonly Argumento[];
      readonly candidatas: readonly Deduccion[];
      readonly eleccion: EleccionDeMolde;
      /** Con la clase ya decidida, si el objeto se puede construir. `null` si no se construye ninguno. */
      readonly construccion: Construccion | null;
    };

/** Las guías solo dicen qué clase es. El objeto lo hace después uno de sus constructores ([over.match.class.deduct] ¶3). */
export type Construccion =
  | { readonly clase: 'sale'; readonly suya: Tipo; readonly con: Deduccion | null }
  | {
      readonly clase: 'error' | 'limite';
      readonly suya: Tipo;
      readonly mensaje: string;
      readonly regla: string | null;
    };

class NoSeSigue extends Error {
  readonly fallo: FalloDeLinea;
  constructor(clase: FalloDeLinea['clase'], mensaje: string, regla: string | null = null) {
    super(mensaje);
    this.name = 'NoSeSigue';
    this.fallo = { clase, mensaje, regla };
  }
}

const QUE_ESCRIBIR =
  'Aquí va una llamada a una plantilla, como `f(x);`, o una variable con `auto`, como `auto y = x;`.';

export function estudiarLinea(cabecera: string, linea: string): LineaEstudiada {
  try {
    return new Lector(cabecera, linea).leer();
  } catch (error) {
    if (error instanceof NoSeSigue) return { clase: 'fallo', fallo: error.fallo };
    throw error;
  }
}

class Lector {
  private readonly taller: Taller;
  private readonly desde: number;

  constructor(cabecera: string, linea: string) {
    this.taller = new Taller(`${cabecera}\n${linea}`);
    this.desde = cabecera.length;
  }

  leer(): LineaEstudiada {
    const { analisis, significado } = this.taller;
    const [error] = significado.errores;
    if (error !== undefined)
      throw new NoSeSigue(noSeLee(error) ? 'limite' : 'error', error.mensaje, error.regla);
    const suyas = analisis.sentencias.filter(({ desde }) => desde > this.desde);
    const [sentencia, otra] = suyas;
    if (sentencia === undefined || otra !== undefined) throw new NoSeSigue('limite', QUE_ESCRIBIR);
    if (sentencia.clase === 'expresion') return this.llamada(sentencia.expresion);
    if (sentencia.clase === 'declaracion') return this.declaracion(sentencia);
    throw new NoSeSigue('limite', QUE_ESCRIBIR);
  }

  private dado(expresion: Expresion): Argumento {
    const leido = leerArgumentoDado(expresion, this.taller);
    if (leido.ok) return leido.argumento;
    const { clase, mensaje, regla } = leido.fallo;
    throw new NoSeSigue(clase === 'limite' ? 'limite' : 'error', mensaje, regla);
  }

  private deducirTodas(
    moldes: readonly Molde[],
    argumentos: readonly Argumento[],
    escritos: readonly Valor[],
  ) {
    const candidatas = moldes.map((molde) => deducir(molde, { argumentos, escritos }, this.taller));
    return { candidatas, eleccion: elegirMolde(candidatas, argumentos.length, this.taller) };
  }

  // ─── Llamadas ───────────────────────────────────────────────────────────────────────────────

  private llamada(expresion: Expresion): LineaEstudiada {
    if (expresion.clase !== 'llamada') throw new NoSeSigue('limite', QUE_ESCRIBIR);
    const { funcion, argumentos } = expresion;
    const { nombre, declarados, objeto } =
      funcion.clase === 'acceso' ? this.metodo(funcion) : { ...this.funcion(funcion), objeto: null };
    const partes = desglosar(nombre);
    const escritos = (partes?.argumentos ?? []).map((texto) => {
      const valor = this.taller.leerArgumento(texto);
      if (valor === null) throw new NoSeSigue('limite', `Esta mesa no sabe qué es \`${texto}\`.`);
      return valor;
    });
    const moldes = declarados.flatMap((uno) => {
      const molde = moldeDe(uno, this.taller);
      return molde === null ? [] : [molde];
    });
    if (moldes.every(({ huecos }) => huecos.length === 0))
      throw new NoSeSigue('limite', `\`${nombre}\` no es una plantilla: no hay nada que deducir.`);
    if (objeto !== null && moldes.some(({ conObjeto }) => !conObjeto))
      throw new NoSeSigue(
        'limite',
        'De los métodos, esta mesa solo mira los que reciben su objeto como un parámetro, escrito con `this`.',
      );
    const dados = [...(objeto === null ? [] : [objeto]), ...argumentos.map((uno) => this.dado(uno))];
    const suyas = this.deducirTodas(
      partes === null ? moldes : moldes.filter(({ huecos }) => huecos.length > 0),
      dados,
      escritos,
    );
    return {
      clase: 'deduccion',
      que: 'llamada',
      nombre: partes?.plantilla ?? nombre,
      argumentos: dados,
      ...suyas,
      construccion: null,
    };
  }

  private funcion(funcion: Expresion): { nombre: string; declarados: readonly Declarado[] } {
    let suya = funcion;
    while (suya.clase === 'parentesis') suya = suya.dentro;
    if (suya.clase !== 'nombre') throw new NoSeSigue('limite', QUE_ESCRIBIR);
    const nombre = suya.nombre.replace(/^::/u, '');
    const base = desglosar(nombre)?.plantilla ?? nombre;
    const declarados = this.taller.significado.declarados.filter(
      (uno) => uno.que === 'funcion' && `${uno.ruta}${uno.nombre}` === base,
    );
    if (declarados.length === 0)
      throw new NoSeSigue(
        'limite',
        `\`${base}\` no es una plantilla de las de arriba: no hay nada que deducir.`,
      );
    return { nombre, declarados };
  }

  /** `s.yo()`: el objeto es el primer argumento. */
  private metodo({ objeto, operador, miembro }: Extract<Expresion, { clase: 'acceso' }>) {
    const dado = this.dado(objeto);
    const { operando } = dado;
    if (operando === null) throw new NoSeSigue('limite', QUE_ESCRIBIR);
    const { tipo } = operando;
    const suyo: Argumento =
      operador === '->' && tipo.clase === 'puntero'
        ? { ...dado, texto: `*${dado.texto}`, operando: { tipo: tipo.a, categoria: 'lvalue', nulo: false } }
        : dado;
    const clase = suyo.operando?.tipo.clase === 'nombrado' ? suyo.operando.tipo.nombre : '';
    const nombre = desglosar(miembro)?.plantilla ?? miembro;
    const declarados = this.taller.significado.declarados.filter(
      (uno) => uno.que === 'metodo' && uno.ruta === `${clase}::` && uno.nombre === nombre,
    );
    if (declarados.length === 0)
      throw new NoSeSigue('error', `\`${clase}\` no tiene ningún método \`${nombre}\`.`, '[expr.ref] ¶6');
    return { nombre: miembro, declarados, objeto: suyo };
  }

  // ─── Variables ──────────────────────────────────────────────────────────────────────────────

  private declaracion(sentencia: Extract<Sentencia, { clase: 'declaracion' }>): LineaEstudiada {
    const { declarados } = this.taller.significado;
    const variables = sentencia.declaradores.flatMap((completo) => {
      const declarado = declarados.find(({ nodo }) => nodo === completo.id);
      return declarado?.que === 'variable' ? [{ declarado, completo }] : [];
    });
    const [primera] = variables;
    if (primera === undefined) throw new NoSeSigue('limite', QUE_ESCRIBIR);
    const { tipo } = primera.declarado.lectura;
    const clase = esClaseSinArgumentos(tipo, this.taller);
    if (clase !== null) return this.objeto(clase, primera.completo);
    const conAuto = variables.filter(({ declarado }) => {
      const suyo = declarado.lectura.tipo;
      return suyo !== null && marcadorDe(suyo) !== null;
    });
    if (tipo === null || conAuto.length === 0) throw new NoSeSigue('limite', QUE_ESCRIBIR);
    if (marcadorDe(tipo) === 'decltype(auto)') return this.copia(primera);
    const datos = conAuto.map(({ declarado, completo }) => {
      const { valor, deLista } = elValor(completo, declarado.nombre);
      return { declarado, deLista, argumento: this.dado(valor) };
    });
    const molde = moldeDeVariables(datos);
    const argumentos = datos.map(({ argumento }) => argumento);
    return {
      clase: 'deduccion',
      que: 'variable',
      nombre: molde.nombre,
      argumentos,
      ...this.deducirTodas([molde], argumentos, []),
      construccion: null,
    };
  }

  private copia({
    declarado,
    completo,
  }: {
    declarado: Declarado;
    completo: DeclaradorCompleto;
  }): LineaEstudiada {
    const { analisis, significado } = this.taller;
    const { valor } = elValor(completo, declarado.nombre);
    if (valor.clase === 'llaves')
      throw new NoSeSigue(
        'error',
        'Una lista entre llaves no es una expresión: no hay tipo que copiar.',
        '[dcl.type.decltype] ¶1',
      );
    const { juicios, fallo } = juzgar(valor, analisis, significado);
    const juicio = juicios.get(valor.id);
    if (juicio === undefined || fallo !== null)
      throw new NoSeSigue(
        fallo?.clase ?? 'error',
        fallo?.mensaje ?? 'Eso no es una expresión.',
        fallo?.regla ?? null,
      );
    const dado = analisis.texto.slice(valor.desde, valor.hasta).replace(/\s+/gu, ' ');
    const tipo = conDecltypeAuto(juicio);
    // Una `int&&` con nombre es un lvalue: se copia el tipo, y luego no se le puede ligar.
    if (tipo.clase === 'referencia' && convertir(juicio, tipo, () => []) === null)
      throw new NoSeSigue(
        'error',
        `\`${declarado.nombre}\` queda de tipo ${enTexto(tipo)}, y \`${dado}\` es un ${juicio.categoria}: esa referencia no se le liga.`,
        '[dcl.init.ref] ¶5',
      );
    return { clase: 'copia', nombre: declarado.nombre, dado, juicio, tipo };
  }

  /** `Caja c(3);` ([over.match.class.deduct]). */
  private objeto(clase: string, { inicializador }: DeclaradorCompleto): LineaEstudiada {
    const { forma, valores } = inicializador ?? { forma: 'parentesis', valores: [] };
    const [primero] = valores;
    const elementos = primero?.clase === 'llaves' && forma !== 'parentesis' ? primero.elementos : valores;
    const argumentos = elementos.map((uno) => this.dado(uno));
    const guias =
      guiasDe(clase, this.taller, forma === 'igual' && primero?.clase !== 'llaves' ? 0 : argumentos.length) ??
      [];
    const deLlaves = primero?.clase === 'llaves';
    const recibeLista = guias.some(({ parametros }) =>
      parametros.some(
        ({ tipo }) => tipo.clase === 'nombrado' && tipo.nombre.startsWith('std::initializer_list<'),
      ),
    );
    if (deLlaves && recibeLista)
      throw new NoSeSigue(
        'limite',
        'Con llaves y un `std::initializer_list` de por medio se elige en dos vueltas, y esta mesa solo da una.',
      );
    // Con `=`, un constructor `explicit` no cuenta ([over.match.funcs.general] ¶8).
    const moldes = forma === 'igual' ? guias.filter(({ explicito }) => !explicito) : guias;
    const todas = this.deducirTodas(moldes, argumentos, []);
    const { candidatas, eleccion } = todas;
    const elegida = eleccion.clase === 'una' ? candidatas[eleccion.cual] : undefined;
    const suya = elegida?.tipo?.devuelve ?? null;
    return {
      clase: 'deduccion',
      que: 'clase',
      nombre: clase,
      argumentos,
      ...todas,
      construccion: suya === null ? null : this.construir(suya, moldes, argumentos),
    };
  }

  /** Lo mismo que una llamada, con los argumentos de la clase ya escritos. */
  private construir(suya: Tipo, moldes: readonly Molde[], argumentos: readonly Argumento[]): Construccion {
    const [primero, segundo] = argumentos;
    const dado = primero?.operando?.tipo;
    // Copiar o mover otro igual siempre se puede: esta mesa no lee clases que lo prohíban.
    if (dado !== undefined && segundo === undefined && mismoTipo(sinCv(dado), sinCv(suya)))
      return { clase: 'sale', suya, con: null };
    const propios = moldes.filter(({ origen }) => origen === 'constructor' || origen === 'agregado');
    const deClase = propios[0]?.huecos.filter((hueco) => hueco.deClase) ?? [];
    const escritos = this.argumentosDe(suya, deClase.at(-1)?.paquete === true ? deClase.length - 1 : null);
    if (escritos === null)
      return { clase: 'limite', suya, mensaje: `Esta mesa no sabe leer ${enTexto(suya)}.`, regla: null };
    const { candidatas } = this.deducirTodas(propios, argumentos, escritos);
    const yaEscrita = new Map(
      escritos.flatMap((valor, cual) => {
        const hueco = deClase[cual];
        return hueco === undefined ? [] : [[hueco.nombre, valor] as const];
      }),
    );
    const eleccion = elegirMolde(
      candidatas.map((una) => ({ ...una, molde: conEscritos(una.molde, yaEscrita, this.taller) })),
      argumentos.length,
      this.taller,
    );
    if (eleccion.clase === 'una') {
      const con = candidatas[eleccion.cual];
      return { clase: 'sale', suya, con: con ?? null };
    }
    if (eleccion.clase === 'limite') return { clase: 'limite', suya, mensaje: eleccion.mensaje, regla: null };
    if (eleccion.clase === 'ambigua')
      return {
        clase: 'error',
        suya,
        mensaje: `La clase es ${enTexto(suya)}, y ${eleccion.entre.length} de sus constructores valen igual de bien.`,
        regla: '[over.match.best.general] ¶2',
      };
    const [sola, otra] = candidatas;
    return {
      clase: 'error',
      suya,
      mensaje:
        `La clase es ${enTexto(suya)}, y no tiene ningún constructor que valga. ${otra === undefined ? (sola?.fallo?.mensaje ?? '') : ''}`.trim(),
      regla: '[dcl.init.general] ¶16.6',
    };
  }

  /** Lo que hay entre los `<…>` de una clase. Lo que toca a un paquete va junto, detrás de los `fijos`. */
  private argumentosDe(suya: Tipo, fijos: number | null): readonly Valor[] | null {
    const partes = suya.clase === 'nombrado' ? desglosar(suya.nombre) : null;
    const leidos = (partes?.argumentos ?? []).map((texto) => this.taller.leerArgumento(texto));
    const valores = leidos.flatMap((uno) => (uno === null ? [] : [uno]));
    if (valores.length !== leidos.length) return null;
    return fijos === null
      ? valores
      : [...valores.slice(0, fijos), { clase: 'lista', valores: valores.slice(fijos) }];
  }
}

const enTexto = (tipo: Tipo): string => `\`${escribirTipo(tipo)}\``;

/** Con qué se da valor a una variable con `auto` ([dcl.type.auto.deduct] ¶2.2). */
function elValor(
  { inicializador }: DeclaradorCompleto,
  nombre: string,
): { valor: Expresion; deLista: boolean } {
  const [primero, segundo] = inicializador?.valores ?? [];
  const uno = (valor: Expresion | undefined, otro: Expresion | undefined): Expresion => {
    if (valor !== undefined && otro === undefined) return valor;
    throw new NoSeSigue(
      'error',
      valor === undefined
        ? `De \`${nombre}\` no se dice cuánto vale, y sin eso no hay de dónde sacar su tipo.`
        : `Para deducir el tipo de \`${nombre}\` hace falta un valor, y aquí hay varios.`,
      '[dcl.type.auto.deduct] ¶2.2',
    );
  };
  if (inicializador?.forma === 'llaves' && primero?.clase === 'llaves')
    return { valor: uno(primero.elementos[0], primero.elementos[1]), deLista: false };
  const valor = uno(primero, segundo);
  return { valor, deLista: inicializador?.forma === 'igual' && valor.clase === 'llaves' };
}
