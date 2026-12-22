/**
 * Ejecuta un programa en representación intermedia, esté o no en forma SSA. Con esto se comprueba que ningún
 * pase cambia lo que hace el programa.
 */
import {
  CONDICIONES,
  abrirLlamada,
  cargar,
  cuentaNueva,
  gastar,
  type Cuenta,
  type Devuelto,
  type Implementacion,
  type Limites,
} from '../anfitrion.ts';
import { Fallo, sitioDe, type Sitio } from '../fallos.ts';
import { globalesIniciales, simboloDe } from '../memoria.ts';
import {
  LLAMAR_A_NATIVA,
  OPERACIONES,
  OPERACIONES_DE_UNO,
  comoBool,
  comoEstructura,
  comoFuncion,
  gastoDe,
  type OperacionBinaria,
  type OperacionUnaria,
} from '../operaciones.ts';
import { buscar, en } from '../tablas.ts';
import type { NativaElegida } from '../tipos.ts';
import type { Valor } from '../valores.ts';
import { INDEFINIDO, type Instruccion, type Operacion, type Operando, type ProgramaIr } from './ir.ts';

/** Lo que cabe en un registro: un valor de L o la dirección de una celda. */
type Dato = Valor | { readonly clase: 'celda'; readonly numero: number };

const comoValor = (dato: Dato): Valor => {
  if (typeof dato === 'object' && dato?.clase === 'celda')
    throw new TypeError('Una celda no es un valor de L.');
  return dato;
};
const comoCelda = (dato: Dato): number => {
  if (typeof dato !== 'object' || dato?.clase !== 'celda') throw new TypeError('Aquí hacía falta una celda.');
  return dato.numero;
};

const esBinaria = (operacion: Operacion): operacion is OperacionBinaria =>
  Object.hasOwn(OPERACIONES, operacion);
const esUnaria = (operacion: Operacion): operacion is OperacionUnaria =>
  Object.hasOwn(OPERACIONES_DE_UNO, operacion);
const esNativa = (operacion: Operacion): operacion is NativaElegida =>
  Object.hasOwn(LLAMAR_A_NATIVA, operacion);

interface Memoria {
  readonly globales: Valor[];
  readonly celdas: Valor[];
}

/** Lo que tiene cada llamada para ella sola. */
interface Marco {
  readonly registros: Dato[];
  readonly pila: Dato[];
  readonly celdas: readonly number[];
}

const MUEVEN: ReadonlySet<Operacion> = new Set(['copia', 'a_la_pila', 'de_la_pila']);

/** Lo que hace una llamada del anfitrión de principio a fin. */
class Ejecucion {
  readonly cuenta: Cuenta = cuentaNueva();
  private readonly programa: ProgramaIr;
  private readonly memoria: Memoria;
  private readonly limites: Limites;
  /** Cuántas veces se ha ejecutado cada clase de instrucción. */
  private readonly veces: Map<Operacion, number> | null;

  constructor(
    programa: ProgramaIr,
    memoria: Memoria,
    limites: Limites,
    veces: Map<Operacion, number> | null,
  ) {
    this.programa = programa;
    this.memoria = memoria;
    this.limites = limites;
    this.veces = veces;
  }

  llamar(nodo: number, argumentos: readonly Valor[], celdas: readonly number[]): Valor {
    const { niveles } = buscar(this.programa.funciones, nodo);
    abrirLlamada(this.cuenta, this.limites, niveles);
    const valor = this.correr(nodo, argumentos, celdas);
    this.cuenta.niveles -= niveles;
    return valor;
  }

  /** El cuerpo de una función, sin lo que cuesta llamarla. */
  correr(nodo: number, argumentos: readonly Valor[], celdas: readonly number[]): Valor {
    const { parametros, enPila, bloques } = buscar(this.programa.funciones, nodo);
    const registros: Dato[] = [];
    const marco: Marco = { registros, pila: [], celdas };
    for (const [lugar, parametro] of parametros.entries()) {
      const hueco = enPila[lugar];
      if (hueco === undefined) registros[parametro] = en(argumentos, lugar);
      else marco.pila[hueco] = en(argumentos, lugar);
    }
    const donde = new Map(bloques.map((bloque) => [bloque.id, bloque]));
    let anterior = -1;
    let actual = en(bloques, 0);
    for (;;) {
      this.entrar(actual.instrucciones, anterior, marco);
      for (const instruccion of actual.instrucciones) {
        if (instruccion.operacion !== 'phi') this.hacer(instruccion, marco);
      }
      const { final } = actual;
      if (final.clase === 'devuelve') {
        return final.valor === null ? null : comoValor(this.leer(final.valor, marco));
      }
      anterior = actual.id;
      const sigue =
        final.clase === 'salta'
          ? final.a
          : comoBool(comoValor(this.leer(final.condicion, marco)))
            ? final.cierto
            : final.falso;
      actual = buscar(donde, sigue);
    }
  }

  private leer(operando: Operando, marco: Marco): Dato {
    switch (operando.clase) {
      case 'registro':
        return en(marco.registros, operando.registro);
      case 'hueco':
        return en(marco.pila, operando.hueco);
      case 'constante':
        return operando.valor;
      case 'indefinido':
        return null;
      case 'cuenta': {
        const { cuenta } = operando;
        const datos = cuenta.operandos.map((suyo) => this.leer(suyo, marco));
        return this.calcular(cuenta, datos, marco.celdas);
      }
    }
  }

  /** Todas las `phi` de un bloque leen a la vez: una puede necesitar lo que otra va a cambiar. */
  private entrar(instrucciones: readonly Instruccion[], anterior: number, marco: Marco): void {
    const elegidos = instrucciones
      .filter(({ operacion }) => operacion === 'phi')
      .map(({ destino, operandos, vienen }) => {
        const operando = en(operandos, vienen.indexOf(anterior));
        return [destino, this.leer(operando, marco)] as const;
      });
    for (const [destino, dato] of elegidos) if (destino !== null) marco.registros[destino] = dato;
  }

  private hacer(instruccion: Instruccion, marco: Marco): void {
    const { operacion, destino, operandos, sitio } = instruccion;
    this.veces?.set(operacion, (this.veces.get(operacion) ?? 0) + 1);
    try {
      const dato = MUEVEN.has(operacion)
        ? this.mover(instruccion, marco)
        : this.calcular(
            instruccion,
            operandos.map((operando) => this.leer(operando, marco)),
            marco.celdas,
          );
      if (destino !== null) marco.registros[destino] = dato;
    } catch (error) {
      if (error instanceof Fallo && !(error instanceof FalloConSitio)) throw new FalloConSitio(error, sitio);
      throw error;
    }
  }

  /**
   * Lleva un dato de un sitio a otro. Puede que todavía no haya ninguno: es lo que queda de una `phi` que sobra,
   * y nadie llega a usarlo.
   */
  private mover({ operacion, operandos, datos }: Instruccion, marco: Marco): Dato {
    const { registros, pila } = marco;
    const [hueco = -1] = datos;
    if (operacion === 'de_la_pila') return pila[hueco] ?? null;
    const [origen = INDEFINIDO] = operandos;
    const dato =
      origen.clase === 'registro' ? (registros[origen.registro] ?? null) : this.leer(origen, marco);
    if (operacion === 'a_la_pila') pila[hueco] = dato;
    return dato;
  }

  private calcular(instruccion: Instruccion, leidos: readonly Dato[], celdas: readonly number[]): Dato {
    const { operacion, datos } = instruccion;
    const { memoria, cuenta, limites } = this;
    const [primero = null, segundo = null] = leidos;
    if (esBinaria(operacion)) {
      const [a, b] = [comoValor(primero), comoValor(segundo)];
      const gasto = gastoDe(operacion, a, b);
      if (gasto > 0) gastar(cuenta, limites, gasto);
      return OPERACIONES[operacion](a, b);
    }
    if (esUnaria(operacion)) return OPERACIONES_DE_UNO[operacion](comoValor(primero));
    if (esNativa(operacion)) return this.nativa(operacion, leidos.map(comoValor));
    switch (operacion) {
      case 'global':
        return en(memoria.globales, en(datos, 0));
      case 'celda':
        return { clase: 'celda', numero: memoria.celdas.push(comoValor(primero)) - 1 };
      case 'lee':
        return en(memoria.celdas, comoCelda(primero));
      case 'guarda':
        memoria.celdas[comoCelda(primero)] = comoValor(segundo);
        return null;
      case 'captura':
        return { clase: 'celda', numero: en(celdas, en(datos, 0)) };
      case 'clausura': {
        const [nodo = -1] = datos;
        const { nombre } = buscar(this.programa.funciones, nodo);
        return { clase: 'clausura', funcion: nodo, nombre, celdas: leidos.map(comoCelda) };
      }
      case 'estructura': {
        const [numero = -1] = datos;
        const tipo = this.programa.estructuras.find((uno) => uno.numero === numero);
        return { clase: 'estructura', numero, nombre: tipo?.nombre ?? '', campos: leidos.map(comoValor) };
      }
      case 'con': {
        const original = comoEstructura(comoValor(primero));
        const campos = [...original.campos];
        for (const [lugar, campo] of datos.entries()) campos[campo] = comoValor(en(leidos, lugar + 1));
        return { ...original, campos };
      }
      case 'campo':
        return en(comoEstructura(comoValor(primero)).campos, en(datos, 0));
      case 'llama':
        return this.llamar(en(datos, 0), leidos.map(comoValor), []);
      case 'llama_valor': {
        const [valor = null, ...argumentos] = leidos.map(comoValor);
        const funcion = comoFuncion(valor);
        if (funcion.clase === 'nativa') return this.nativa(funcion.nombre, argumentos);
        return this.llamar(funcion.funcion, argumentos, funcion.celdas);
      }
      case 'gasta':
        gastar(cuenta, limites, 1);
        return null;
      case 'abre':
        abrirLlamada(cuenta, limites, en(datos, 0));
        return null;
      case 'cierra':
        cuenta.niveles -= en(datos, 0);
        return null;
      case 'copia':
      case 'a_la_pila':
      case 'phi':
      case 'de_la_pila':
        throw new TypeError(`\`${operacion}\` no se resuelve aquí.`);
    }
  }

  private nativa(nombre: NativaElegida, argumentos: readonly Valor[]): Valor {
    const { cuenta, limites } = this;
    return LLAMAR_A_NATIVA[nombre](argumentos, {
      escribir: (linea) => {
        cuenta.salida.push(linea);
      },
      gastar: (unidades) => {
        gastar(cuenta, limites, unidades);
      },
    });
  }
}

/** Un fallo que ya sabe dónde ha sido. Las llamadas que hay por encima no se lo cambian. */
class FalloConSitio extends Fallo {
  readonly sitio: Sitio;

  constructor({ clase }: Fallo, sitio: Sitio) {
    super(clase);
    this.sitio = sitio;
  }
}

/**
 * Ejecuta `programa`, que tiene que salir de `comprobado`. En `veces`, si se da, cuenta las instrucciones que
 * se han ejecutado de cada clase.
 */
export const ejecutarIr =
  (programa: ProgramaIr, veces: Map<Operacion, number> | null = null): Implementacion =>
  (comprobado, { caja, limites } = CONDICIONES) => {
    const globales = globalesIniciales(caja);
    let alCargar: readonly Valor[] = [];
    const acabar = (memoria: Memoria, sitio: Sitio, hacer: (ejecucion: Ejecucion) => Valor): Devuelto => {
      const ejecucion = new Ejecucion(programa, memoria, limites, veces);
      const { cuenta } = ejecucion;
      try {
        const valor = hacer(ejecucion);
        return { valor, salida: cuenta.salida, fallo: null, gastado: cuenta.gastado };
      } catch (error) {
        if (!(error instanceof Fallo)) throw error;
        const suyo = error instanceof FalloConSitio ? error.sitio : sitio;
        return {
          valor: null,
          salida: cuenta.salida,
          fallo: { clase: error.clase, sitio: suyo },
          gastado: cuenta.gastado,
        };
      }
    };
    return cargar(comprobado, {
      declarar: (declaracion) => {
        const { ranura } = simboloDe(comprobado, declaracion.id);
        const { id, nombre } = declaracion;
        if (declaracion.clase !== 'ligadura') {
          globales[ranura] = { clase: 'clausura', funcion: id, nombre, celdas: [] };
          return { salida: [], fallo: null, gastado: 0 };
        }
        const celdas = [...alCargar];
        const { valor, ...resultado } = acabar(
          { globales, celdas },
          sitioDe(declaracion.tramoNombre.inicio),
          (ejecucion) => ejecucion.correr(id, [], []),
        );
        globales[ranura] = valor;
        alCargar = celdas;
        return resultado;
      },
      llamar: ({ id, tramoNombre }, argumentos) =>
        acabar({ globales, celdas: [...alCargar] }, sitioDe(tramoNombre.inicio), (ejecucion) =>
          ejecucion.llamar(id, argumentos, []),
        ),
    });
  };
