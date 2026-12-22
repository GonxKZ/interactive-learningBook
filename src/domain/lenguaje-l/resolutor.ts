/**
 * Resolutor de nombres de L: a qué declaración se refiere cada nombre.
 *
 * Recorre el árbol con una pila de ámbitos. Da una ranura a cada variable y apunta cuáles usa una función de
 * dentro, porque esas tienen que seguir vivas cuando la de fuera ya ha vuelto.
 */
import type {
  Bloque,
  Declaracion,
  Expresion,
  FuncionConCuerpo,
  NombreConTipo,
  Programa,
  Sentencia,
  SentenciaPara,
} from './ast.ts';
import {
  declaradoDespues,
  dentroDeSiMisma,
  estructuraComoValor,
  fueraDeSuBloque,
  noCambia,
  nombreDeOtroLenguaje,
  nombreRepetido,
  sinDeclarar,
  type Fijo,
} from './errores-de-nombres.ts';
import type { ErrorDeL } from './errores.ts';
import { buscadorDeParecidos, enL, reservadaParecida } from './parecidos.ts';
import type { Tramo } from './posicion.ts';
import {
  CONSTANTES_DEL_ANFITRION,
  NATIVAS,
  PARTICULA,
  SOBRECARGADAS,
  comoSobrecargada,
  type Sobrecargada,
} from './tipos.ts';

export interface Simbolo {
  readonly id: number;
  readonly nombre: string;
  readonly origen: Fijo;
  /** Si se declaró con `var`. */
  readonly mutable: boolean;
  /** Su sitio: en la tabla de globales, o en el marco de la función a la que pertenece. */
  readonly ranura: number;
  /** Si la usa alguna función de dentro de la suya. */
  readonly capturada: boolean;
  /** El nodo de la función a la que pertenece; `null` si es global. */
  readonly funcion: number | null;
  /** Dónde está escrito su nombre al declararlo; `null` si ya venía con L. */
  readonly tramo: Tramo | null;
}

/** Una variable de fuera que una función se lleva consigo. */
export interface Captura {
  readonly simbolo: number;
  readonly nombre: string;
  /** Si es una variable de la función que la rodea. Si no, esa función también la había capturado. */
  readonly esLocal: boolean;
  /** La ranura de la variable, o el lugar que ocupa entre las capturas de la función que la rodea. */
  readonly indice: number;
}

export interface FuncionResuelta {
  readonly nodo: number;
  readonly nombre: string;
  /** Ranuras que necesita su marco. */
  readonly ranuras: number;
  readonly capturas: readonly Captura[];
}

export type Uso =
  | {
      readonly clase: 'simbolo';
      readonly simbolo: number;
      /** Su lugar entre las capturas de la función que la usa; `null` si es suya o global. */
      readonly captura: number | null;
    }
  | { readonly clase: 'sobrecargada'; readonly nombre: Sobrecargada };

export interface Ambito {
  readonly id: number;
  readonly clase: 'inicial' | 'programa' | 'funcion' | 'bloque' | 'para';
  /** Cómo se llama en el dibujo: «el programa», «la función `cuadrado`». */
  readonly nombre: string;
  readonly nodo: number | null;
}

/** Dónde ha encontrado lo que buscaba. */
export type Hallazgo = 'ranura' | 'captura' | 'global' | 'sobrecargada' | 'nada';

export type SucesoDeNombres =
  | { readonly tipo: 'abre'; readonly ambito: Ambito }
  | { readonly tipo: 'cierra'; readonly ambito: Ambito }
  | { readonly tipo: 'declara'; readonly simbolo: Simbolo; readonly ambito: number }
  | {
      readonly tipo: 'busca';
      readonly nombre: string;
      readonly nodo: number;
      readonly tramo: Tramo;
      /** Los ámbitos que ha mirado, del más interior al último. */
      readonly recorrido: readonly number[];
      readonly hallazgo: Hallazgo;
      readonly simbolo: number | null;
    }
  | { readonly tipo: 'captura'; readonly funcion: string; readonly captura: Captura; readonly lugar: number }
  | { readonly tipo: 'error'; readonly error: ErrorDeL };

export interface NombresResueltos {
  readonly simbolos: ReadonlyMap<number, Simbolo>;
  /** El símbolo que declara cada nodo: una ligadura, una función, una regla, un parámetro o un `para`. */
  readonly declarados: ReadonlyMap<number, number>;
  /** A qué se refiere cada nodo que usa un nombre: un identificador o una asignación. */
  readonly usos: ReadonlyMap<number, Uso>;
  /** Por el nodo de cada función. */
  readonly funciones: ReadonlyMap<number, FuncionResuelta>;
  /** Los símbolos que ya vienen puestos, por su nombre. */
  readonly iniciales: ReadonlyMap<string, number>;
  readonly globales: number;
  readonly errores: readonly ErrorDeL[];
}

interface SimboloAbierto extends Simbolo {
  capturada: boolean;
}

/** Lo que hay que saber para declarar un nombre. */
interface PorDeclarar extends Pick<Simbolo, 'nombre' | 'origen' | 'mutable' | 'tramo'> {
  readonly nodo: number;
  readonly tramo: Tramo;
}

interface AmbitoAbierto {
  readonly datos: Ambito;
  /** Lo que se encuentra al buscar. Si un nombre se repite, su última declaración. */
  readonly nombres: Map<string, SimboloAbierto>;
  /** La primera declaración de los nombres que se repiten. */
  readonly primeras: Map<string, SimboloAbierto>;
}

interface FuncionAbierta {
  readonly nodo: number;
  readonly nombre: string;
  readonly capturas: Captura[];
  ocupadas: number;
  maximo: number;
}

/** Un `para` guarda en ranuras propias por dónde va y dónde acaba, aparte de la variable que ve el programa. */
export const RANURAS_OCULTAS_DE_PARA = 2;

class Resolutor {
  private readonly simbolos = new Map<number, SimboloAbierto>();
  private readonly declarados = new Map<number, number>();
  private readonly usos = new Map<number, Uso>();
  private readonly funciones = new Map<number, FuncionResuelta>();
  private readonly iniciales = new Map<string, number>();
  private readonly errores: ErrorDeL[] = [];
  private readonly ambitos: AmbitoAbierto[] = [];
  private readonly abiertas: FuncionAbierta[] = [];
  /** Lo que se está declarando en este momento, de fuera adentro. */
  private readonly enCurso: {
    readonly nombre: string;
    readonly tramo: Tramo;
    readonly esFuncion: boolean;
  }[] = [];
  /** Lo que se declara en el nivel superior, se haya llegado ya o no. */
  private readonly delPrograma: ReadonlyMap<string, Tramo>;
  private readonly estructuras: ReadonlyMap<string, readonly string[]>;
  /** Lo que se declaró en los bloques ya cerrados de la función en la que se está. */
  private cerrados: ReadonlyMap<string, Tramo> = new Map();
  /** El `sea` de cada variable local, para poder ofrecer que se cambie por `var`. */
  private readonly palabras = new Map<number, Tramo>();
  /** Los símbolos que son una función, para no aconsejar que se cambien por otra cosa. */
  private readonly sonFuncion = new Set<number>();
  /** De qué nombres se ha avisado ya en cada función: con una vez basta, aunque se usen diez. */
  private readonly avisados = new Set<string>();
  private readonly parecido = buscadorDeParecidos();
  /** Dónde está el nombre que es él solo una sentencia. En `devuelv;` lo que se quería era una palabra de L. */
  private solo: Tramo | null = null;
  private readonly alSuceder: (suceso: SucesoDeNombres) => void;
  private globales = 0;
  private ambitosAbiertos = 0;

  constructor({ declaraciones }: Programa, alSuceder: (suceso: SucesoDeNombres) => void) {
    this.alSuceder = alSuceder;
    const conNombre = declaraciones.filter((declaracion) => declaracion.clase !== 'estructura');
    // Si un nombre se repite cuenta el primero, que es el que se podría haber usado.
    this.delPrograma = new Map(conNombre.map((d) => [d.nombre, d.tramoNombre] as const).reverse());
    this.estructuras = new Map([
      [PARTICULA.nombre, PARTICULA.campos.map(({ nombre }) => nombre)],
      ...declaraciones
        .filter((declaracion) => declaracion.clase === 'estructura')
        .map(({ nombre, campos }) => [nombre, campos.map((campo) => campo.nombre)] as const),
    ]);
  }

  resolver(programa: Programa): NombresResueltos {
    this.enAmbito('inicial', 'lo que ya viene con L', null, () => {
      for (const nombre of CONSTANTES_DEL_ANFITRION) this.iniciar(nombre, 'anfitrion');
      for (const nombre of NATIVAS) this.iniciar(nombre, 'nativa');
      this.enAmbito('programa', 'el programa', programa.id, () => {
        for (const declaracion of programa.declaraciones) this.declaracion(declaracion);
      });
    });
    return {
      simbolos: this.simbolos,
      declarados: this.declarados,
      usos: this.usos,
      funciones: this.funciones,
      iniciales: this.iniciales,
      globales: this.globales,
      errores: this.errores,
    };
  }

  private error(error: ErrorDeL): void {
    this.errores.push(error);
    this.alSuceder({ tipo: 'error', error });
  }

  // Los ámbitos

  private enAmbito(clase: Ambito['clase'], nombre: string, nodo: number | null, recorrer: () => void): void {
    this.ambitosAbiertos += 1;
    const datos: Ambito = { id: this.ambitosAbiertos, clase, nombre, nodo };
    const ambito: AmbitoAbierto = { datos, nombres: new Map(), primeras: new Map() };
    const funcion = this.abiertas.at(-1);
    const ocupadas = funcion?.ocupadas ?? 0;
    this.ambitos.push(ambito);
    this.alSuceder({ tipo: 'abre', ambito: datos });
    recorrer();
    this.ambitos.pop();
    this.alSuceder({ tipo: 'cierra', ambito: datos });
    // Al cerrar un bloque sus ranuras quedan libres, y el siguiente las vuelve a usar.
    if (funcion !== undefined) funcion.ocupadas = ocupadas;
    this.cerrados = new Map([
      ...this.cerrados,
      ...Array.from(ambito.nombres.values()).flatMap(({ nombre: cerrado, tramo }) =>
        tramo === null ? [] : [[cerrado, tramo] as const],
      ),
    ]);
  }

  private iniciar(nombre: string, origen: 'anfitrion' | 'nativa'): void {
    const simbolo = this.crear({ nombre, origen, mutable: false, tramo: null });
    this.iniciales.set(nombre, simbolo.id);
  }

  private reservar(cuantas: number): number {
    const funcion = this.abiertas.at(-1);
    if (funcion === undefined) {
      this.globales += cuantas;
      return this.globales - cuantas;
    }
    funcion.ocupadas += cuantas;
    funcion.maximo = Math.max(funcion.maximo, funcion.ocupadas);
    return funcion.ocupadas - cuantas;
  }

  private crear(datos: Pick<Simbolo, 'nombre' | 'origen' | 'mutable' | 'tramo'>): SimboloAbierto {
    const simbolo: SimboloAbierto = {
      ...datos,
      id: this.simbolos.size + 1,
      ranura: this.reservar(1),
      capturada: false,
      funcion: this.abiertas.at(-1)?.nodo ?? null,
    };
    this.simbolos.set(simbolo.id, simbolo);
    const ambito = this.ambitos.at(-1);
    ambito?.nombres.set(simbolo.nombre, simbolo);
    this.alSuceder({ tipo: 'declara', simbolo: { ...simbolo }, ambito: ambito?.datos.id ?? 0 });
    return simbolo;
  }

  private declarar({ nodo, ...datos }: PorDeclarar): SimboloAbierto {
    const { nombre, tramo, origen, mutable } = datos;
    const ambito = this.ambitos.at(-1);
    const primera = ambito?.primeras.get(nombre) ?? ambito?.nombres.get(nombre);
    if (ambito !== undefined && primera !== undefined && primera.tramo !== null) {
      ambito.primeras.set(nombre, primera);
      const sonVariables =
        primera.origen === 'local' && origen === 'local' && !this.sonFuncion.has(primera.id);
      const palabra = mutable ? 'var' : 'sea';
      const { tramo: antes, mutable: cambia } = primera;
      this.error(
        nombreRepetido(nombre, { tramo: antes, mutable: cambia }, sonVariables ? palabra : null, tramo),
      );
    }
    const simbolo = this.crear(datos);
    this.declarados.set(nodo, simbolo.id);
    return simbolo;
  }

  // La búsqueda

  /** Mira los ámbitos de dentro afuera hasta que uno tenga ese nombre. */
  private buscar(nombre: string): {
    readonly simbolo: SimboloAbierto | null;
    readonly recorrido: readonly number[];
  } {
    const recorrido: number[] = [];
    for (const { datos, nombres } of this.ambitos.toReversed()) {
      recorrido.push(datos.id);
      const simbolo = nombres.get(nombre);
      if (simbolo !== undefined) return { simbolo, recorrido };
    }
    return { simbolo: null, recorrido };
  }

  /**
   * El lugar que ocupa una variable entre las capturas de una función, o `null` si es de esa misma función. Si
   * hay funciones por medio, también la capturan ellas: se la van pasando de fuera adentro.
   */
  private capturar(simbolo: SimboloAbierto, nivel: number): number | null {
    const funcion = this.abiertas[nivel];
    if (funcion === undefined || simbolo.funcion === funcion.nodo) return null;
    const existente = funcion.capturas.findIndex((captura) => captura.simbolo === simbolo.id);
    if (existente !== -1) return existente;
    simbolo.capturada = true;
    const enLaDeFuera = this.capturar(simbolo, nivel - 1);
    const captura: Captura = {
      simbolo: simbolo.id,
      nombre: simbolo.nombre,
      esLocal: enLaDeFuera === null,
      indice: enLaDeFuera ?? simbolo.ranura,
    };
    const lugar = funcion.capturas.push(captura) - 1;
    this.alSuceder({ tipo: 'captura', funcion: funcion.nombre, captura, lugar });
    return lugar;
  }

  private usar(nodo: number, nombre: string, tramo: Tramo): SimboloAbierto | null {
    const { simbolo, recorrido } = this.buscar(nombre);
    const suceso = { tipo: 'busca', nombre, nodo, tramo, recorrido } as const;
    if (simbolo === null) {
      const sobrecargada = comoSobrecargada(nombre);
      const hallazgo = sobrecargada === null ? 'nada' : 'sobrecargada';
      this.alSuceder({ ...suceso, hallazgo, simbolo: null });
      if (sobrecargada === null) this.avisar(this.porQueNoEsta(nombre, tramo), nombre);
      else this.usos.set(nodo, { clase: 'sobrecargada', nombre: sobrecargada });
      return null;
    }
    const deEsta = simbolo.funcion === (this.abiertas.at(-1)?.nodo ?? null);
    const hallazgo = simbolo.funcion === null ? 'global' : deEsta ? 'ranura' : 'captura';
    this.alSuceder({ ...suceso, hallazgo, simbolo: simbolo.id });
    const captura = hallazgo === 'captura' ? this.capturar(simbolo, this.abiertas.length - 1) : null;
    this.usos.set(nodo, { clase: 'simbolo', simbolo: simbolo.id, captura });
    return simbolo;
  }

  private avisar(error: ErrorDeL, nombre: string): void {
    const clave = `${this.abiertas.at(-1)?.nodo ?? 0} ${error.codigo} ${nombre}`;
    if (this.avisados.has(clave)) return;
    this.avisados.add(clave);
    this.error(error);
  }

  private porQueNoEsta(nombre: string, tramo: Tramo): ErrorDeL {
    const declarandose = this.enCurso.findLast((declaracion) => declaracion.nombre === nombre);
    if (declarandose !== undefined) return dentroDeSiMisma(nombre, declarandose, tramo);
    const despues = this.delPrograma.get(nombre);
    if (despues !== undefined) return declaradoDespues(nombre, despues, tramo);
    const campos = this.estructuras.get(nombre);
    if (campos !== undefined) {
      const ejemplo = `${nombre} { ${campos.map((campo) => `${campo}: …`).join(', ')} }`;
      return estructuraComoValor(nombre, ejemplo, tramo);
    }
    const cerrado = this.cerrados.get(nombre);
    if (cerrado !== undefined) return fueraDeSuBloque(nombre, cerrado, tramo);
    const traducido = enL(nombre);
    if (traducido !== null) return nombreDeOtroLenguaje(nombre, traducido, tramo);
    const visibles = this.ambitos.toReversed().flatMap(({ nombres }) => Array.from(nombres.keys()));
    const parecido = this.parecido(nombre, [...visibles, ...SOBRECARGADAS]);
    const palabra = parecido === null && this.solo === tramo ? reservadaParecida(nombre) : null;
    return sinDeclarar(nombre, parecido ?? palabra, tramo);
  }

  // El árbol

  private declaracion(declaracion: Declaracion): void {
    if (declaracion.clase === 'estructura') return;
    const { id, nombre, tramoNombre: tramo } = declaracion;
    const esFuncion = declaracion.clase !== 'ligadura' || declaracion.valor.clase === 'funcion-anonima';
    this.declarando({ nombre, tramo, esFuncion }, () => {
      if (declaracion.clase === 'ligadura') this.expresion(declaracion.valor);
      else this.funcion(declaracion, nombre);
    });
    const simbolo = this.declarar({ nodo: id, nombre, origen: 'global', mutable: false, tramo });
    if (esFuncion) this.sonFuncion.add(simbolo.id);
  }

  /** Recorre una declaración antes de que su nombre exista. */
  private declarando(declaracion: (typeof this.enCurso)[number], recorrer: () => void): void {
    this.enCurso.push(declaracion);
    recorrer();
    this.enCurso.pop();
  }

  private funcion(funcion: FuncionConCuerpo, nombre: string): void {
    const { id, parametros, cuerpo } = funcion;
    const abierta: FuncionAbierta = {
      nodo: id,
      nombre,
      capturas: [],
      ocupadas: 0,
      maximo: 0,
    };
    this.abiertas.push(abierta);
    const { cerrados } = this;
    this.enAmbito(
      'funcion',
      nombre === '' ? 'una función sin nombre' : `la función \`${nombre}\``,
      id,
      () => {
        for (const parametro of parametros) this.parametro(parametro);
        for (const sentencia of cuerpo.sentencias) this.sentencia(sentencia);
      },
    );
    this.abiertas.pop();
    // Lo que había dentro es de esa función: desde fuera no se podría haber usado nunca.
    this.cerrados = cerrados;
    this.funciones.set(id, { nodo: id, nombre, ranuras: abierta.maximo, capturas: abierta.capturas });
  }

  private parametro({ id, nombre, tramoNombre }: NombreConTipo): void {
    this.declarar({ nodo: id, nombre, origen: 'parametro', mutable: false, tramo: tramoNombre });
  }

  private bloque({ id, sentencias }: Bloque): void {
    this.enAmbito('bloque', 'un bloque', id, () => {
      for (const sentencia of sentencias) this.sentencia(sentencia);
    });
  }

  private sentencia(sentencia: Sentencia): void {
    switch (sentencia.clase) {
      case 'ligadura': {
        const { id, nombre, tramoNombre: tramo, tramoPalabra, mutable, valor } = sentencia;
        const esFuncion = valor.clase === 'funcion-anonima';
        this.declarando({ nombre, tramo, esFuncion }, () => this.expresion(valor));
        const { id: simbolo } = this.declarar({ nodo: id, nombre, origen: 'local', mutable, tramo });
        if (esFuncion) this.sonFuncion.add(simbolo);
        else this.palabras.set(simbolo, tramoPalabra);
        return;
      }
      case 'asignacion':
        this.expresion(sentencia.valor);
        this.asignar(sentencia.id, sentencia.nombre, sentencia.tramoNombre);
        return;
      case 'si':
        this.expresion(sentencia.condicion);
        this.bloque(sentencia.entonces);
        if (sentencia.sino?.clase === 'bloque') this.bloque(sentencia.sino);
        else if (sentencia.sino !== null) this.sentencia(sentencia.sino);
        return;
      case 'para':
        this.para(sentencia);
        return;
      case 'devuelve':
        if (sentencia.valor !== null) this.expresion(sentencia.valor);
        return;
      case 'expresion':
        this.solo = sentencia.expresion.tramo;
        this.expresion(sentencia.expresion);
    }
  }

  private para({ id, desde, hasta, variable, tramoVariable, cuerpo }: SentenciaPara): void {
    this.expresion(desde);
    this.expresion(hasta);
    this.enAmbito('para', `las vueltas de \`${variable}\``, id, () => {
      this.reservar(RANURAS_OCULTAS_DE_PARA);
      const datos = { nombre: variable, mutable: false, tramo: tramoVariable };
      this.declarar({ nodo: id, origen: 'para', ...datos });
      for (const sentencia of cuerpo.sentencias) this.sentencia(sentencia);
    });
  }

  private asignar(nodo: number, nombre: string, tramo: Tramo): void {
    const simbolo = this.usar(nodo, nombre, tramo);
    const uso = this.usos.get(nodo);
    if (uso?.clase === 'sobrecargada') {
      this.error(noCambia(nombre, 'nativa', { declaracion: null, palabra: null }, tramo));
    }
    if (simbolo === null || simbolo.mutable) return;
    const palabra = this.palabras.get(simbolo.id) ?? null;
    const fijo = this.sonFuncion.has(simbolo.id) ? 'funcion' : simbolo.origen;
    this.error(noCambia(nombre, fijo, { declaracion: simbolo.tramo, palabra }, tramo));
  }

  private expresion(expresion: Expresion): void {
    switch (expresion.clase) {
      case 'entero':
      case 'real':
      case 'texto':
      case 'bool':
        return;
      case 'identificador':
        this.usar(expresion.id, expresion.nombre, expresion.tramo);
        return;
      case 'unaria':
        this.expresion(expresion.operando);
        return;
      case 'binaria':
        this.expresion(expresion.izquierdo);
        this.expresion(expresion.derecho);
        return;
      case 'llamada':
        this.expresion(expresion.funcion);
        for (const argumento of expresion.argumentos) this.expresion(argumento);
        return;
      case 'campo':
        this.expresion(expresion.objeto);
        return;
      case 'con':
        this.expresion(expresion.base);
        for (const { valor } of expresion.campos) this.expresion(valor);
        return;
      case 'literal-estructura':
        for (const { valor } of expresion.campos) this.expresion(valor);
        return;
      case 'funcion-anonima':
        this.funcion(expresion, '');
    }
  }
}

export const resolverNombres = (
  programa: Programa,
  alSuceder: (suceso: SucesoDeNombres) => void = () => undefined,
): NombresResueltos => new Resolutor(programa, alSuceder).resolver(programa);
