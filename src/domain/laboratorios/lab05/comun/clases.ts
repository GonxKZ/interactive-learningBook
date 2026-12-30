/**
 * Lo que hay en una clase, también lo que nadie ha escrito.
 *
 * Una clase tiene siempre su constructor de copia y su `operator=`, y casi siempre los de movimiento: si no
 * los declara, los pone el compilador. Y a veces los pone borrados, porque algún dato no se deja copiar o
 * porque la clase declaró cómo se mueve ([class.copy.ctor] ¶6 y ¶10, [class.copy.assign] ¶2 y ¶7,
 * [class.default.ctor] ¶2). Por eso una línea puede no compilar sin que haya ningún `= delete` a la vista.
 */
import { convertir, elegir, esClase } from './conversiones.ts';
import type { Operando } from './conversiones.ts';
import type { ClaseDeDeclarado } from './significado.ts';
import { calificar, cvDe, identidadDe, mismoTipo, sinCv } from './tipos.ts';
import type { Nombrado, Tipo, TipoFuncion } from './tipos.ts';

export interface Impedimento {
  readonly mensaje: string;
  readonly regla: string;
}

export interface Conocido {
  readonly nombre: string;
  readonly que: ClaseDeDeclarado;
  readonly tipo: Tipo;
  readonly estatico: boolean;
  readonly mutable: boolean;
  readonly explicito: boolean;
  /** De una plantilla: sus tipos no se saben hasta que se deduzcan. */
  readonly enPlantilla: boolean;
  /** Si es una función, cuántos argumentos hay que darle: los que no tienen valor por omisión. */
  readonly obligatorios: number;
  /** Su primer parámetro es el objeto, escrito con `this`. */
  readonly conObjeto: boolean;
  /** Desde fuera de la clase se puede nombrar. */
  readonly publico: boolean;
  /** Los bits que ocupa, si es un campo de bits. */
  readonly bits: number | null;
  /** Por qué no se puede usar, aunque sea la que se elige: está borrada. */
  readonly borrada: Impedimento | null;
  /** Depende de una clase que no se conoce entera, y no se sabe si está borrada. */
  readonly dudosa: boolean;
}

export type Nombres = ReadonlyMap<string, readonly Conocido[]>;

/** Un dato de una clase, con lo que importa para construirla. */
export interface Dato {
  readonly conocido: Conocido;
  /** Tiene un valor escrito en la clase: `int n = 3;`. */
  readonly conValor: boolean;
}

export interface Clase {
  readonly tipo: Nombrado;
  readonly miembros: Nombres;
  /** Los escritos y los que pone el compilador. */
  readonly constructores: readonly Conocido[];
  /** En orden, y sin los `static`. */
  readonly datos: readonly Dato[];
  /** Como se escriben: «A», «std::vector<int>». */
  readonly bases: readonly string[];
  readonly esUnion: boolean;
  /** Dentro hay una unión o una estructura sin nombre, y sus datos se usan como si fueran de esta. */
  readonly conSinNombre: boolean;
  readonly esAgregado: boolean;
  /** Tiene una función virtual sin cuerpo: `= 0`. */
  readonly abstracta: boolean;
  /** Alguien ha escrito cómo se copia, cómo se mueve o qué hace al morir. */
  readonly conCopiaPropia: boolean;
  /** Por qué no se puede destruir un objeto suyo desde fuera, o `null` si se puede. */
  readonly alMorir: Impedimento | null;
}

/** Una clase como está escrita, antes de saber qué pone el compilador. */
export interface ClaseEscrita extends Omit<Clase, 'conCopiaPropia' | 'alMorir'> {
  /** Lo que se ha pedido con `= default`: se comporta como lo que pone el compilador. */
  readonly deOficio: ReadonlySet<Conocido>;
}

type Especial = 'omision' | 'copia' | 'movimiento' | 'asigna-copia' | 'asigna-movimiento';
type Estado = Pick<Conocido, 'borrada' | 'dudosa'>;

const LIBRE: Estado = { borrada: null, dudosa: false };
const DUDOSO: Estado = { borrada: null, dudosa: true };
const borrado = (mensaje: string, regla: string): Estado => ({ borrada: { mensaje, regla }, dudosa: false });

const ASIGNA = 'operator=';
export const esAsignacion = ({ nombre }: Pick<Conocido, 'nombre'>): boolean => /^operator\s*=$/u.test(nombre);

function funcionDe(parametros: readonly Tipo[], devuelve: Tipo | null): TipoFuncion {
  return {
    clase: 'funcion',
    parametros: parametros.map((tipo) => ({ tipo, cvPropio: [], paquete: false })),
    variadica: false,
    cv: [],
    referencia: null,
    noLanza: false,
    noexcept: '',
    retornoFinal: false,
    devuelve,
  };
}

/** Lo que recibe una función que solo necesita un argumento, o `null` si no es de esas. */
function unicoParametro({ tipo, obligatorios, enPlantilla }: Conocido): Tipo | null {
  if (tipo.clase !== 'funcion' || enPlantilla || obligatorios > 1) return null;
  return tipo.parametros[0]?.tipo ?? null;
}

/** ¿Es la que copia o la que mueve? Lo dice su parámetro: `const X&`, `X&` o `X` copian, y `X&&` mueve. */
function deQueTipo(funcion: Conocido, clase: Tipo): 'copia' | 'movimiento' | null {
  const suyo = unicoParametro(funcion);
  if (suyo === null) return null;
  const a = suyo.clase === 'referencia' ? suyo.a : suyo;
  if (!mismoTipo(sinCv(a), clase)) return null;
  return suyo.clase === 'referencia' && suyo.valor === 'rvalue' ? 'movimiento' : 'copia';
}

/** Entre varias versiones de una función de un argumento, la que se llama con ese operando. */
function laQueSeLlama(versiones: readonly Conocido[], operando: Operando): Conocido | null {
  const viables = versiones.flatMap((version) => {
    const parametro = unicoParametro(version);
    const conversion = parametro === null ? null : convertir(operando, parametro, () => []);
    return conversion === null ? [] : [{ version, conversion }];
  });
  const eleccion = elegir(viables.map(({ conversion }) => [conversion]));
  return eleccion.clase === 'una' ? (viables[eleccion.cual]?.version ?? null) : null;
}

const elementoDe = (tipo: Tipo): Tipo => (tipo.clase === 'array' ? elementoDe(tipo.de) : tipo);

const SIN_CONOCER = new Set<Tipo['clase']>(['marcador', 'expresion', 'parametro']);

class Taller {
  readonly hechas = new Map<string, Clase>();
  private readonly escritas: ReadonlyMap<string, ClaseEscrita>;
  private readonly enCurso = new Set<string>();

  constructor(escritas: ReadonlyMap<string, ClaseEscrita>) {
    this.escritas = escritas;
  }

  /** La clase completa, o `null` si no está escrita aquí. */
  clase(cual: string): Clase | null {
    const hecha = this.hechas.get(cual);
    if (hecha !== undefined) return hecha;
    const escrita = this.escritas.get(cual);
    // Una clase no puede tener dentro otra igual. Si el texto lo dice, eso ya es un error.
    if (escrita === undefined || this.enCurso.has(cual)) return null;
    this.enCurso.add(cual);
    const { deOficio: _deOficio, ...clase } = escrita;
    const constructores = this.constructoresDe(escrita);
    const miembros = new Map(clase.miembros).set(ASIGNA, this.asignacionesDe(escrita));
    const [copia, movimiento] = this.declaradas(escrita);
    const conCopiaPropia = copia.constructor || movimiento.constructor || copia.muere;
    const alMorir = this.alMorir(escrita);
    const nueva: Clase = { ...clase, constructores, miembros, conCopiaPropia, alMorir };
    this.enCurso.delete(cual);
    this.hechas.set(cual, nueva);
    return nueva;
  }

  /** Un objeto que nace tiene que poder morir. Si su destructor no se puede usar, tampoco se puede crear. */
  private alMorir({ tipo, miembros, datos }: ClaseEscrita): Impedimento | null {
    const nombre = `Un \`${tipo.nombre}\` no se puede destruir`;
    const suyo = [...miembros.values()].flat().find(({ que }) => que === 'destructor');
    if (suyo !== undefined) {
      if (suyo.borrada !== null)
        return {
          mensaje: `${nombre}: su destructor está borrado con \`= delete\`.`,
          regla: '[class.dtor] ¶14',
        };
      return suyo.publico
        ? null
        : {
            mensaje: `${nombre} desde fuera de su clase: su destructor no es público.`,
            regla: '[class.dtor] ¶14',
          };
    }
    const culpable = datos.find(({ conocido }) => (this.claseDelDato(conocido)?.alMorir ?? null) !== null);
    return culpable === undefined
      ? null
      : {
          mensaje: `${nombre}: su miembro \`${culpable.conocido.nombre}\` no lo permite.`,
          regla: '[class.dtor] ¶7',
        };
  }

  /** La clase de un dato, o la de sus elementos si es un array. */
  private claseDelDato({ tipo }: Conocido): Clase | null {
    const suyo = elementoDe(tipo);
    return suyo.clase === 'nombrado' && esClase(suyo) ? this.clase(identidadDe(suyo)) : null;
  }

  /** Los escritos, con los `= default` mirados por dentro, y sin los de movimiento que saldrían borrados. */
  private repasar(clase: ClaseEscrita, versiones: readonly Conocido[], deAsignar: boolean): Conocido[] {
    return versiones.flatMap((version) => {
      if (!clase.deOficio.has(version)) return [version];
      const cual = deQueTipo(version, clase.tipo);
      const especial = deAsignar ? (`asigna-${cual ?? 'copia'}` as const) : (cual ?? 'omision');
      const estado = this.pideDeMas(clase, version, especial) ?? this.estado(clase, especial);
      return cual === 'movimiento' && estado.borrada !== null ? [] : [{ ...version, ...estado }];
    });
  }

  /** `X(const X&) = default;` donde el compilador pondría `X(X&)`: queda borrado ([dcl.fct.def.default] ¶2.6). */
  private pideDeMas(clase: ClaseEscrita, version: Conocido, cual: Especial): Estado | null {
    if (cual !== 'copia' && cual !== 'asigna-copia') return null;
    const [suyo, delCompilador] = [unicoParametro(version), this.loQueCopia(clase, cual)];
    const conConst = (tipo: Tipo | null): boolean =>
      tipo?.clase === 'referencia' && cvDe(tipo.a).includes('const');
    if (!conConst(suyo) || conConst(delCompilador)) return null;
    return borrado(
      `Un \`${clase.tipo.nombre}\` no se puede ${cual === 'copia' ? 'copiar' : 'asignar'}: se ha pedido que se haga desde un \`const\`, y uno de sus miembros no se deja.`,
      '[dcl.fct.def.default] ¶2.6',
    );
  }

  private constructoresDe(clase: ClaseEscrita): readonly Conocido[] {
    const { tipo } = clase;
    const [copia, movimiento] = this.declaradas(clase);
    const nuevo = (parametros: readonly Tipo[], estado: Estado): Conocido => ({
      ...PUESTA,
      ...estado,
      nombre: tipo.nombre,
      que: 'constructor',
      tipo: funcionDe(parametros, null),
      obligatorios: parametros.length,
    });
    const todos = this.repasar(clase, clase.constructores, false);
    if (clase.constructores.length === 0) todos.push(nuevo([], this.estado(clase, 'omision')));
    if (!copia.constructor)
      todos.push(nuevo([this.loQueCopia(clase, 'copia')], this.copiaImplicita(clase, 'copia')));
    if (
      !copia.constructor &&
      !copia.asigna &&
      !movimiento.constructor &&
      !movimiento.asigna &&
      !copia.muere
    ) {
      const estado = this.estado(clase, 'movimiento');
      if (estado.borrada === null)
        todos.push(nuevo([{ clase: 'referencia', valor: 'rvalue', a: tipo }], estado));
    }
    return todos;
  }

  private asignacionesDe(clase: ClaseEscrita): readonly Conocido[] {
    const { tipo } = clase;
    const [copia, movimiento] = this.declaradas(clase);
    const devuelve: Tipo = { clase: 'referencia', valor: 'lvalue', a: tipo };
    const nueva = (parametro: Tipo, estado: Estado): Conocido => ({
      ...PUESTA,
      ...estado,
      nombre: ASIGNA,
      que: 'metodo',
      tipo: funcionDe([parametro], devuelve),
      obligatorios: 1,
    });
    const todas = this.repasar(clase, this.asignacionesEscritas(clase), true);
    if (!copia.asigna)
      todas.push(nueva(this.loQueCopia(clase, 'asigna-copia'), this.copiaImplicita(clase, 'asigna-copia')));
    if (
      !copia.constructor &&
      !copia.asigna &&
      !movimiento.constructor &&
      !movimiento.asigna &&
      !copia.muere
    ) {
      const estado = this.estado(clase, 'asigna-movimiento');
      if (estado.borrada === null)
        todas.push(nueva({ clase: 'referencia', valor: 'rvalue', a: tipo }, estado));
    }
    return todas;
  }

  private asignacionesEscritas({ miembros }: ClaseEscrita): readonly Conocido[] {
    return [...miembros.values()].flat().filter(esAsignacion);
  }

  /** Qué ha declarado quien escribió la clase: si copia, si mueve y si tiene destructor. */
  private declaradas(clase: ClaseEscrita) {
    const asignaciones = this.asignacionesEscritas(clase);
    const hay = (cual: 'copia' | 'movimiento') => ({
      constructor: clase.constructores.some((uno) => deQueTipo(uno, clase.tipo) === cual),
      asigna: asignaciones.some((una) => deQueTipo(una, clase.tipo) === cual),
      muere: [...clase.miembros.values()].flat().some(({ que }) => que === 'destructor'),
    });
    return [hay('copia'), hay('movimiento')] as const;
  }

  private copiaImplicita(clase: ClaseEscrita, cual: 'copia' | 'asigna-copia'): Estado {
    const [, movimiento] = this.declaradas(clase);
    if (!movimiento.constructor && !movimiento.asigna) return this.estado(clase, cual);
    const { nombre } = clase.tipo;
    return cual === 'copia'
      ? borrado(
          `\`${nombre}\` declara cómo se mueve y no cómo se copia. Entonces el compilador borra la copia.`,
          '[class.copy.ctor] ¶6',
        )
      : borrado(
          `\`${nombre}\` declara cómo se mueve y no cómo se asigna una copia. Entonces el compilador borra esa asignación.`,
          '[class.copy.assign] ¶2',
        );
  }

  /** `const X&`; o `X&`, si algún dato solo se deja copiar desde algo que no sea `const`. */
  private loQueCopia(clase: ClaseEscrita, cual: 'copia' | 'asigna-copia'): Tipo {
    const admite = clase.datos.every(({ conocido }) => {
      const dentro = this.claseDelDato(conocido);
      if (dentro === null) return true;
      return this.versiones(dentro, cual).some((version) => {
        const parametro = unicoParametro(version);
        if (deQueTipo(version, dentro.tipo) !== 'copia' || parametro === null) return false;
        return parametro.clase !== 'referencia' || cvDe(parametro.a).includes('const');
      });
    });
    return {
      clase: 'referencia',
      valor: 'lvalue',
      a: admite ? calificar(clase.tipo, ['const']) : clase.tipo,
    };
  }

  private versiones(clase: Clase, cual: Especial): readonly Conocido[] {
    return cual.startsWith('asigna') ? (clase.miembros.get(ASIGNA) ?? []) : clase.constructores;
  }

  /** Lo que pasa si el compilador escribe esa función: la hace, la borra o aquí no se sabe. */
  private estado(clase: ClaseEscrita, cual: Especial): Estado {
    if (clase.bases.length > 0) return DUDOSO;
    const estados = clase.datos.map((dato) => this.estadoPorUnDato(clase, dato, cual));
    return estados.find(({ borrada }) => borrada !== null) ?? estados.find(({ dudosa }) => dudosa) ?? LIBRE;
  }

  private estadoPorUnDato(clase: ClaseEscrita, { conocido, conValor }: Dato, cual: Especial): Estado {
    const suyo = elementoDe(conocido.tipo);
    const nombre = `\`${conocido.nombre}\``;
    const deOmision = cual === 'omision';
    if (deOmision && conValor) return LIBRE;
    if (SIN_CONOCER.has(suyo.clase)) return DUDOSO;
    const asigna = cual.startsWith('asigna');
    if (suyo.clase === 'referencia') {
      if (deOmision)
        return this.sinValor(clase, `${nombre} es una referencia y necesita un objeto al que ligarse`, '2.3');
      if (asigna)
        return this.sinAsignar(clase, `${nombre} es una referencia, y una referencia no cambia de objeto`);
      return cual === 'copia' && suyo.valor === 'rvalue'
        ? borrado(
            `Un \`${clase.tipo.nombre}\` no se puede copiar: su miembro ${nombre} es una referencia \`&&\`, y no se liga a lo que tiene el otro.`,
            '[class.copy.ctor] ¶10',
          )
        : LIBRE;
    }
    const constante = cvDe(suyo).includes('const');
    if (suyo.clase === 'nombrado' && esClase(suyo))
      return this.estadoPorUnaClase(clase, conocido, suyo, cual);
    if (!constante) return LIBRE;
    if (asigna) return this.sinAsignar(clase, `${nombre} es \`const\``);
    // En una unión basta con que haya un dato que no sea `const`.
    if (deOmision && (clase.esUnion || clase.conSinNombre)) return DUDOSO;
    return deOmision ? this.sinValor(clase, `${nombre} es \`const\` y se quedaría sin valor`, '2.4') : LIBRE;
  }

  private estadoPorUnaClase(clase: ClaseEscrita, dato: Conocido, suya: Nombrado, cual: Especial): Estado {
    const dentro = this.clase(identidadDe(suya));
    if (dentro === null || clase.esUnion || clase.conSinNombre) return DUDOSO;
    const nombre = `\`${dato.nombre}\``;
    const versiones = this.versiones(dentro, cual);
    if (dentro.alMorir !== null && !cual.startsWith('asigna'))
      return borrado(
        `El compilador no puede escribir ese constructor de \`${clase.tipo.nombre}\`: su miembro ${nombre} no se puede destruir.`,
        cual === 'omision' ? '[class.default.ctor] ¶2.8' : '[class.copy.ctor] ¶10',
      );
    if (cual === 'omision') {
      if (cvDe(suya).includes('const')) return DUDOSO;
      const sirven = versiones.filter(({ obligatorios }) => obligatorios === 0);
      const [unica, otra] = sirven;
      if (unica !== undefined && otra === undefined && sirve(unica)) return seSabe(unica);
      return this.sinValor(clase, `${nombre} no se puede construir sin darle nada`, '2.7');
    }
    if (cual.startsWith('asigna') && cvDe(suya).includes('const'))
      return this.sinAsignar(clase, `${nombre} es \`const\``);
    const copia = cual === 'copia' || cual === 'asigna-copia';
    const parametro = copia ? this.loQueCopia(clase, cual) : null;
    const conConst = parametro?.clase === 'referencia' && cvDe(parametro.a).includes('const');
    const tipo = conConst && !dato.mutable ? calificar(suya, ['const']) : suya;
    const elegida = laQueSeLlama(versiones, { tipo, categoria: copia ? 'lvalue' : 'xvalue', nulo: false });
    if (elegida !== null && sirve(elegida)) return seSabe(elegida);
    return cual.startsWith('asigna')
      ? this.sinAsignar(clase, `${nombre} no lo permite`)
      : borrado(
          `Un \`${clase.tipo.nombre}\` no se puede ${copia ? 'copiar' : 'mover'}: su miembro ${nombre} no lo permite.`,
          '[class.copy.ctor] ¶10',
        );
  }

  private sinAsignar({ tipo }: ClaseEscrita, porque: string): Estado {
    return borrado(
      `A un \`${tipo.nombre}\` no se le puede asignar otro: su miembro ${porque}.`,
      '[class.copy.assign] ¶7',
    );
  }

  private sinValor({ tipo }: ClaseEscrita, porque: string, punto: string): Estado {
    return borrado(
      `Un \`${tipo.nombre}\` no se puede construir sin darle nada: su miembro ${porque}.`,
      `[class.default.ctor] ¶${punto}`,
    );
  }
}

const sirve = ({ borrada, publico }: Conocido): boolean => borrada === null && publico;
const seSabe = ({ dudosa }: Conocido): Estado => (dudosa ? DUDOSO : LIBRE);

/** Una función de las que pone el compilador: pública y sin nada especial. */
const PUESTA = {
  estatico: false,
  mutable: false,
  explicito: false,
  enPlantilla: false,
  conObjeto: false,
  publico: true,
  bits: null,
} as const;

/** Cada clase con sus constructores y sus `operator=`, los escritos y los que nadie ha escrito. */
export function conLoQuePoneElCompilador(
  escritas: ReadonlyMap<string, ClaseEscrita>,
): ReadonlyMap<string, Clase> {
  const taller = new Taller(escritas);
  for (const cual of escritas.keys()) taller.clase(cual);
  return taller.hechas;
}

/** La clase de un tipo, o `undefined` si no es una clase o no está escrita aquí. */
export const claseDelTipo = (clases: ReadonlyMap<string, Clase>, tipo: Tipo): Clase | undefined =>
  tipo.clase === 'nombrado' ? clases.get(identidadDe(tipo)) : undefined;
