/**
 * El intérprete de árbol, pero capaz de pararse en cualquier punto.
 *
 * El intérprete normal se llama a sí mismo, y lo que le queda por hacer está escondido en la pila de
 * JavaScript. Aquí está a la vista: es una lista de tareas. Cada paso coge la de encima, y eso puede dejar
 * otras nuevas o un valor calculado. El estado entero son datos planos, así que se puede guardar y volver a él.
 */
import { implementacionDe, type Contexto, type Nucleo } from './a-pasos.ts';
import {
  abrirLlamada,
  cuentaNueva,
  gastar,
  type Cuenta,
  type Implementacion,
  type Limites,
} from './anfitrion.ts';
import type { FuncionDelArbol } from './arbol.ts';
import type { Expresion, ExpresionLlamada, FuncionConCuerpo, Nodo } from './ast.ts';
import { Fallo, sitioDe, type FalloSituado, type Sitio } from './fallos.ts';
import { globalesIniciales, simboloDe } from './memoria.ts';
import {
  LLAMAR_A_NATIVA,
  OPERACIONES,
  OPERACIONES_DE_UNO,
  comoBool,
  comoEnt,
  comoEstructura,
  comoFuncion,
  gastoDe,
  operacionDe,
  operacionUnariaDe,
} from './operaciones.ts';
import type { ProgramaPreparado } from './preparar.ts';
import type { Simbolo } from './resolutor.ts';
import { buscar, en } from './tablas.ts';
import { estructuraDe, lugarDeCampo, type NativaElegida, type TipoDeL } from './tipos.ts';
import type { Valor, ValorClausura } from './valores.ts';

/** Una variable de una llamada abierta. Si la comparte otra función, su valor está en una celda. */
export type Variable =
  { readonly simbolo: number; readonly valor: Valor } | { readonly simbolo: number; readonly celda: number };

export interface MarcoDeInterprete {
  /** El nodo de la función; `null` mientras se calcula una declaración del programa. */
  readonly funcion: number | null;
  /** Las que existen ahora, de la más antigua a la más reciente. */
  readonly variables: Variable[];
  /** Las celdas de las variables de fuera, en el orden de las capturas. */
  readonly capturas: readonly number[];
  /** Cuántas tareas y cuántos valores había antes de esta llamada. Son de quien la ha hecho. */
  readonly tareasDebajo: number;
  readonly valoresDebajo: number;
}

export type Tarea =
  /** Pasar por un nodo por primera vez. */
  | { readonly hacer: 'entrar'; readonly nodo: number }
  /** Terminar un nodo cuyas partes ya tienen valor. */
  | { readonly hacer: 'acabar'; readonly nodo: number }
  /** Dar otra vuelta a un `para`, si queda alguna. */
  | { readonly hacer: 'vuelta'; readonly nodo: number; readonly actual: bigint; readonly limite: bigint }
  /** Olvidar las variables de un bloque que se cierra. */
  | { readonly hacer: 'cerrar'; readonly nodo: number; readonly variables: number }
  /** Volver de una función que ha llegado al final sin ningún `devuelve`. */
  | { readonly hacer: 'volver'; readonly nodo: number };

export interface EstadoDeInterprete extends Cuenta {
  readonly globales: Valor[];
  readonly celdas: Valor[];
  readonly marcos: MarcoDeInterprete[];
  /** La última es la siguiente que se hace. */
  readonly tareas: Tarea[];
  /** Los valores ya calculados que esperan a que alguien los use. El último es el más reciente. */
  readonly valores: Valor[];
  fallo: FalloSituado | null;
}

class Paso {
  private readonly estado: EstadoDeInterprete;
  private readonly preparado: ProgramaPreparado;
  private readonly limites: Limites;
  /** Dónde se sitúa el fallo si lo que se hace ahora no se puede hacer. */
  private sitio: Sitio;

  constructor(estado: EstadoDeInterprete, { preparado, limites }: Contexto, sitio: Sitio) {
    this.estado = estado;
    this.preparado = preparado;
    this.limites = limites;
    this.sitio = sitio;
  }

  /** Si el programa ha fallado, apunta por qué y dónde. Cualquier otro error es del intérprete. */
  apuntarFallo(error: unknown): void {
    if (!(error instanceof Fallo)) throw error;
    this.estado.fallo = { clase: error.clase, sitio: sitioDe(this.sitio) };
  }

  tarea(tarea: Tarea): void {
    const nodo = this.preparado.nodo(tarea.nodo);
    switch (tarea.hacer) {
      case 'entrar':
        this.entrar(nodo);
        break;
      case 'acabar':
        this.acabar(nodo);
        break;
      case 'vuelta':
        this.vuelta(nodo, tarea.actual, tarea.limite);
        break;
      case 'cerrar':
        this.olvidar(tarea.variables);
        break;
      case 'volver':
        this.volver(null);
        break;
    }
  }

  // Tareas y valores

  /** Deja por hacer estas cosas, en este orden. La lista de tareas crece por el final, así que van al revés. */
  private despues(...tareas: readonly Tarea[]): void {
    for (let lugar = tareas.length - 1; lugar >= 0; lugar -= 1) this.estado.tareas.push(en(tareas, lugar));
  }

  private sacar(): Valor {
    const valor = this.estado.valores.pop();
    if (valor === undefined) throw new RangeError('Falta un valor que ya debería estar calculado.');
    return valor;
  }

  private poner(valor: Valor): void {
    this.estado.valores.push(valor);
  }

  private get marco(): MarcoDeInterprete {
    return en(this.estado.marcos, this.estado.marcos.length - 1);
  }

  private tipoDe({ id }: Expresion): TipoDeL {
    return buscar(this.preparado.comprobado.tipos.tipos, id);
  }

  // Las variables

  private olvidar(quedan: number): void {
    this.marco.variables.length = quedan;
  }

  private nueva(declaracion: number, valor: Valor): Variable {
    const { id: simbolo, capturada } = simboloDe(this.preparado.comprobado, declaracion);
    return capturada ? { simbolo, celda: this.estado.celdas.push(valor) - 1 } : { simbolo, valor };
  }

  private estrenar(declaracion: number, valor: Valor): void {
    this.marco.variables.push(this.nueva(declaracion, valor));
  }

  /** El lugar que ocupa entre las de la llamada. Si hay varias iguales, vale la más reciente. */
  private lugarDe(simbolo: number): number {
    return this.marco.variables.findLastIndex((variable) => variable.simbolo === simbolo);
  }

  private simboloUsado(nodo: number): { readonly simbolo: Simbolo; readonly captura: number | null } {
    const { usos, simbolos } = this.preparado.comprobado.nombres;
    const uso = buscar(usos, nodo);
    if (uso.clase === 'sobrecargada') throw new TypeError(`\`${uso.nombre}\` no es un valor.`);
    return { simbolo: buscar(simbolos, uso.simbolo), captura: uso.captura };
  }

  private leer(nodo: number): Valor {
    const { simbolo, captura } = this.simboloUsado(nodo);
    const { celdas, globales } = this.estado;
    if (captura !== null) return en(celdas, en(this.marco.capturas, captura));
    if (simbolo.funcion === null) return en(globales, simbolo.ranura);
    const variable = en(this.marco.variables, this.lugarDe(simbolo.id));
    return 'celda' in variable ? en(celdas, variable.celda) : variable.valor;
  }

  private guardar(nodo: number, valor: Valor): void {
    const { simbolo, captura } = this.simboloUsado(nodo);
    const { celdas } = this.estado;
    if (captura !== null) {
      celdas[en(this.marco.capturas, captura)] = valor;
      return;
    }
    const lugar = this.lugarDe(simbolo.id);
    const variable = en(this.marco.variables, lugar);
    if ('celda' in variable) celdas[variable.celda] = valor;
    else this.marco.variables[lugar] = { simbolo: simbolo.id, valor };
  }

  // Entrar en un nodo: hacer lo que no necesita nada antes y dejar apuntado lo demás

  private entrar(nodo: Nodo): void {
    const { id } = nodo;
    const luego = (...partes: readonly Nodo[]): void => {
      this.despues(...partes.map((parte) => ({ hacer: 'entrar', nodo: parte.id }) as const), {
        hacer: 'acabar',
        nodo: id,
      });
    };
    switch (nodo.clase) {
      case 'entero':
      case 'real':
      case 'texto':
      case 'bool':
        this.poner(nodo.valor);
        break;
      case 'identificador':
        this.poner(this.leer(id));
        break;
      case 'funcion-anonima':
        this.poner(this.clausura(nodo));
        break;
      case 'bloque':
        this.despues(
          ...nodo.sentencias.map((sentencia) => ({ hacer: 'entrar', nodo: sentencia.id }) as const),
          { hacer: 'cerrar', nodo: id, variables: this.marco.variables.length },
        );
        break;
      case 'unaria':
        luego(nodo.operando);
        break;
      case 'binaria':
        if (nodo.operador === 'y' || nodo.operador === 'o') luego(nodo.izquierdo);
        else luego(nodo.izquierdo, nodo.derecho);
        break;
      case 'llamada':
        // El nombre de una nativa no se evalúa: al compilar ya se sabe cuál es.
        if (this.preparado.comprobado.tipos.nativas.has(id)) luego(...nodo.argumentos);
        else luego(nodo.funcion, ...nodo.argumentos);
        break;
      case 'campo':
        luego(nodo.objeto);
        break;
      case 'literal-estructura':
        luego(...nodo.campos.map(({ valor }) => valor));
        break;
      case 'con':
        luego(nodo.base, ...nodo.campos.map(({ valor }) => valor));
        break;
      case 'ligadura':
      case 'asignacion':
        luego(nodo.valor);
        break;
      case 'expresion':
        luego(nodo.expresion);
        break;
      case 'si':
        luego(nodo.condicion);
        break;
      case 'para':
        luego(nodo.desde, nodo.hasta);
        break;
      case 'devuelve':
        if (nodo.valor === null) this.volver(null);
        else luego(nodo.valor);
        break;
      case 'programa':
      case 'estructura':
      case 'funcion':
      case 'regla':
      case 'parametro':
      case 'campo-declarado':
      case 'inicializador':
      case 'tipo-con-nombre':
      case 'tipo-funcion':
        throw new TypeError(`Un nodo «${nodo.clase}» no se ejecuta.`);
    }
  }

  // Acabar un nodo con los valores de sus partes

  private acabar(nodo: Nodo): void {
    switch (nodo.clase) {
      case 'unaria': {
        this.sitio = nodo.tramoOperador.inicio;
        const operacion = operacionUnariaDe(nodo.operador, this.tipoDe(nodo.operando));
        this.poner(OPERACIONES_DE_UNO[operacion](this.sacar()));
        break;
      }
      case 'binaria': {
        const { operador, izquierdo, derecho, tramoOperador } = nodo;
        if (operador === 'y' || operador === 'o') {
          const valor = comoBool(this.sacar());
          // `y` solo sigue si la izquierda es cierta, y `o` solo si es falsa.
          if (valor === (operador === 'y')) this.despues({ hacer: 'entrar', nodo: derecho.id });
          else this.poner(valor);
          break;
        }
        const b = this.sacar();
        const a = this.sacar();
        const { operacion, niega } = operacionDe(operador, this.tipoDe(izquierdo));
        this.sitio = tramoOperador.inicio;
        gastar(this.estado, this.limites, gastoDe(operacion, a, b));
        const resultado = OPERACIONES[operacion](a, b);
        this.poner(niega ? !comoBool(resultado) : resultado);
        break;
      }
      case 'llamada':
        this.llamar(nodo);
        break;
      case 'campo': {
        const lugar = lugarDeCampo(estructuraDe(this.tipoDe(nodo.objeto)), nodo.campo);
        this.poner(en(comoEstructura(this.sacar()).campos, lugar));
        break;
      }
      case 'literal-estructura':
      case 'con': {
        const { numero, nombre, campos: declarados } = estructuraDe(this.tipoDe(nodo));
        const dados = this.sacarVarios(nodo.campos.length);
        const originales = nodo.clase === 'con' ? comoEstructura(this.sacar()).campos : [];
        const campos = declarados.map((campo, lugar) => {
          const dado = nodo.campos.findIndex((inicializador) => inicializador.nombre === campo.nombre);
          return dado === -1 ? en(originales, lugar) : en(dados, dado);
        });
        this.poner({ clase: 'estructura', numero, nombre, campos });
        break;
      }
      case 'ligadura':
        this.estrenar(nodo.id, this.sacar());
        break;
      case 'asignacion':
        this.guardar(nodo.id, this.sacar());
        break;
      case 'expresion':
        this.sacar();
        break;
      case 'si': {
        const elegido = comoBool(this.sacar()) ? nodo.entonces : nodo.sino;
        if (elegido !== null) this.despues({ hacer: 'entrar', nodo: elegido.id });
        break;
      }
      case 'para': {
        const limite = comoEnt(this.sacar());
        const actual = comoEnt(this.sacar());
        this.despues({ hacer: 'vuelta', nodo: nodo.id, actual, limite });
        break;
      }
      case 'devuelve':
        this.volver(this.sacar());
        break;
      case 'entero':
      case 'real':
      case 'texto':
      case 'bool':
      case 'identificador':
      case 'funcion-anonima':
      case 'bloque':
      case 'programa':
      case 'estructura':
      case 'funcion':
      case 'regla':
      case 'parametro':
      case 'campo-declarado':
      case 'inicializador':
      case 'tipo-con-nombre':
      case 'tipo-funcion':
        throw new TypeError(`Un nodo «${nodo.clase}» no se acaba.`);
    }
  }

  private sacarVarios(cuantos: number): readonly Valor[] {
    return this.estado.valores.splice(this.estado.valores.length - cuantos);
  }

  private vuelta(nodo: Nodo, actual: bigint, limite: bigint): void {
    if (nodo.clase !== 'para') throw new TypeError(`Un nodo «${nodo.clase}» no da vueltas.`);
    if (actual >= limite) return;
    const { id, cuerpo, tramo } = nodo;
    this.sitio = tramo.inicio;
    gastar(this.estado, this.limites, 1);
    const antes = this.marco.variables.length;
    this.estrenar(id, actual);
    this.despues(
      { hacer: 'entrar', nodo: cuerpo.id },
      { hacer: 'cerrar', nodo: id, variables: antes },
      { hacer: 'vuelta', nodo: id, actual: actual + 1n, limite },
    );
  }

  // Las funciones

  private clausura({ id }: FuncionConCuerpo): ValorClausura {
    const { nombre, capturas } = buscar(this.preparado.comprobado.nombres.funciones, id);
    const celdas = capturas.map(({ simbolo, esLocal, indice }) => {
      if (!esLocal) return en(this.marco.capturas, indice);
      const variable = en(this.marco.variables, this.lugarDe(simbolo));
      if ('celda' in variable) return variable.celda;
      throw new TypeError(`\`${nombre}\` captura una variable que no está en una celda.`);
    });
    return { clase: 'clausura', funcion: id, nombre, celdas };
  }

  private llamar({ id, argumentos, sitio }: ExpresionLlamada): void {
    const valores = this.sacarVarios(argumentos.length);
    const nativa = this.preparado.comprobado.tipos.nativas.get(id);
    const quien = nativa ?? comoFuncion(this.sacar());
    if (typeof quien === 'string') this.nativa(quien, valores, sitio);
    else if (quien.clase === 'nativa') this.nativa(quien.nombre, valores, sitio);
    else this.abrir(quien, valores, sitio);
  }

  private nativa(nombre: NativaElegida, argumentos: readonly Valor[], sitio: Sitio): void {
    this.sitio = sitio;
    const { estado, limites } = this;
    const resultado = LLAMAR_A_NATIVA[nombre](argumentos, {
      escribir: (linea) => {
        estado.salida.push(linea);
      },
      gastar: (unidades) => {
        gastar(estado, limites, unidades);
      },
    });
    this.poner(resultado);
  }

  abrir({ funcion, celdas }: ValorClausura, argumentos: readonly Valor[], sitio: Sitio): void {
    const { nodo, niveles }: FuncionDelArbol = buscar(this.preparado.funciones, funcion);
    this.sitio = sitio;
    abrirLlamada(this.estado, this.limites, niveles);
    this.estado.marcos.push({
      funcion,
      variables: nodo.parametros.map(({ id }, lugar) => this.nueva(id, en(argumentos, lugar))),
      capturas: celdas,
      tareasDebajo: this.estado.tareas.length,
      valoresDebajo: this.estado.valores.length,
    });
    this.despues({ hacer: 'entrar', nodo: nodo.cuerpo.id }, { hacer: 'volver', nodo: funcion });
  }

  /** Cierra la llamada: lo que le quedaba por hacer ya no se hace. */
  private volver(valor: Valor): void {
    const { funcion, tareasDebajo, valoresDebajo } = this.marco;
    const { estado } = this;
    estado.tareas.length = tareasDebajo;
    estado.valores.length = valoresDebajo;
    estado.marcos.pop();
    if (funcion !== null) estado.niveles -= buscar(this.preparado.funciones, funcion).niveles;
    this.poner(valor);
  }
}

const enReposo = (globales: Valor[], celdas: Valor[]): EstadoDeInterprete => ({
  ...cuentaNueva(),
  globales,
  celdas,
  marcos: [],
  tareas: [],
  valores: [],
  fallo: null,
});

export const nucleoDeInterprete: Nucleo<EstadoDeInterprete> = {
  nuevo: (caja) => enReposo(globalesIniciales(caja), []),
  copiar: (estado) => ({
    ...estado,
    salida: [...estado.salida],
    globales: [...estado.globales],
    celdas: [...estado.celdas],
    marcos: estado.marcos.map((marco) => ({ ...marco, variables: [...marco.variables] })),
    tareas: [...estado.tareas],
    valores: [...estado.valores],
  }),
  reponer: ({ globales, celdas }) => enReposo(globales, [...celdas]),
  calcular: (estado, { valor }) => {
    estado.marcos.push({ funcion: null, variables: [], capturas: [], tareasDebajo: 0, valoresDebajo: 0 });
    estado.tareas.push({ hacer: 'entrar', nodo: valor.id });
  },
  llamar: (estado, contexto, funcion, argumentos, sitio) => {
    const paso = new Paso(estado, contexto, sitio);
    try {
      paso.abrir(funcion, argumentos, sitio);
    } catch (error) {
      paso.apuntarFallo(error);
    }
  },
  sigue: ({ tareas, fallo }) => fallo === null && tareas.length > 0,
  paso: (estado, contexto) => {
    const tarea = estado.tareas.pop();
    if (tarea === undefined) return;
    const paso = new Paso(estado, contexto, contexto.preparado.nodo(tarea.nodo).tramo.inicio);
    try {
      paso.tarea(tarea);
    } catch (error) {
      paso.apuntarFallo(error);
    }
  },
  resultado: ({ valores }) => en(valores, valores.length - 1),
};

/** Ejecuta un programa entero tarea a tarea. */
export const interpretarAPasos: Implementacion = implementacionDe(nucleoDeInterprete);
