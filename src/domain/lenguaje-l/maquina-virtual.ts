/**
 * La máquina virtual de L: una pila, un marco por cada llamada abierta y una instrucción detrás de otra.
 *
 * Todo su estado son datos planos. Cada paso lo cambia, así que se puede dar un millón de pasos seguidos sin
 * copiar nada. Quien necesite conservar un estado hace antes una copia.
 *
 * Las variables que comparten varias funciones siguen el esquema de Lua. Mientras la variable está en la pila,
 * su celda solo dice en qué lugar (celda abierta). Cuando va a desaparecer de la pila, su valor se muda a la
 * celda (celda cerrada), y las funciones que la usan no notan la diferencia.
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
import {
  INSTRUCCIONES,
  NATIVAS_POR_NUMERO,
  leerCapturas,
  leerDosBytes,
  type FuncionCompilada,
  type NombreDeInstruccion,
} from './bytecode.ts';
import { Fallo, type FalloSituado, type Sitio } from './fallos.ts';
import { globalesIniciales } from './memoria.ts';
import {
  LLAMAR_A_NATIVA,
  OPERACIONES,
  OPERACIONES_DE_UNO,
  comoBool,
  comoEstructura,
  comoFuncion,
  gastoDe,
  type Exterior,
  type OperacionBinaria,
  type OperacionUnaria,
} from './operaciones.ts';
import { buscar, en } from './tablas.ts';
import type { NativaElegida } from './tipos.ts';
import type { Valor, ValorClausura } from './valores.ts';

export interface MarcoDeMaquina {
  /** El número de la función que se ejecuta. */
  readonly funcion: number;
  /** El byte por el que empieza la próxima instrucción. */
  donde: number;
  /** El lugar de la pila donde está su primera variable. */
  readonly base: number;
  /** Las celdas que se ha traído de fuera. */
  readonly capturas: readonly number[];
}

export type Celda =
  | { readonly clase: 'abierta'; readonly lugar: number }
  | { readonly clase: 'cerrada'; readonly valor: Valor };

export interface Maquina extends Cuenta {
  readonly globales: Valor[];
  readonly pila: Valor[];
  readonly marcos: MarcoDeMaquina[];
  readonly celdas: Celda[];
  /** Las celdas que todavía apuntan a la pila. */
  abiertas: number[];
  fallo: FalloSituado | null;
}

// La pila

const sacar = ({ pila }: Maquina): Valor => {
  const valor = pila.pop();
  if (valor === undefined) throw new RangeError('La pila de la máquina de L está vacía.');
  return valor;
};

const cima = ({ pila }: Maquina): Valor => en(pila, pila.length - 1);

// Las celdas

/** La celda de una variable que está en la pila. Si dos funciones se llevan la misma, comparten celda. */
function celdaDe({ celdas, abiertas }: Maquina, lugar: number): number {
  const conocida = abiertas.find((numero) => {
    const celda = celdas[numero];
    return celda?.clase === 'abierta' && celda.lugar === lugar;
  });
  if (conocida !== undefined) return conocida;
  const numero = celdas.push({ clase: 'abierta', lugar }) - 1;
  abiertas.push(numero);
  return numero;
}

/** Muda a su celda cada variable compartida que está en la pila desde `lugar` hacia arriba. */
function cerrarCeldas(maquina: Maquina, lugar: number): void {
  const { celdas, pila } = maquina;
  maquina.abiertas = maquina.abiertas.filter((numero) => {
    const celda = en(celdas, numero);
    if (celda.clase === 'abierta' && celda.lugar < lugar) return true;
    if (celda.clase === 'abierta') celdas[numero] = { clase: 'cerrada', valor: en(pila, celda.lugar) };
    return false;
  });
}

export const valorDeCelda = ({ celdas, pila }: Maquina, numero: number): Valor => {
  const celda = en(celdas, numero);
  return celda.clase === 'abierta' ? en(pila, celda.lugar) : celda.valor;
};

function guardarEnCelda({ celdas, pila }: Maquina, numero: number, valor: Valor): void {
  const celda = en(celdas, numero);
  if (celda.clase === 'abierta') pila[celda.lugar] = valor;
  else celdas[numero] = { clase: 'cerrada', valor };
}

// Las instrucciones

interface Orden {
  readonly maquina: Maquina;
  readonly contexto: Contexto;
  readonly marco: MarcoDeMaquina;
  readonly funcion: FuncionCompilada;
  /** El primer operando, o los dos bytes que haya si no tiene ninguno. */
  readonly operando: number;
  /** El byte que hay después de los operandos de dos bytes. */
  readonly despues: number;
}

type Manejador = (orden: Orden) => void;

const cargarDe =
  (valor: (orden: Orden) => Valor): Manejador =>
  (orden) => {
    orden.maquina.pila.push(valor(orden));
    orden.marco.donde = orden.despues;
  };

/** Deja un valor que no depende de nada. No lleva operandos. */
const poner =
  (valor: Valor): Manejador =>
  ({ maquina, marco }) => {
    maquina.pila.push(valor);
    marco.donde += 1;
  };

const conDos =
  (operacion: OperacionBinaria): Manejador =>
  ({ maquina, contexto, marco }) => {
    const b = sacar(maquina);
    const a = sacar(maquina);
    gastar(maquina, contexto.limites, gastoDe(operacion, a, b));
    maquina.pila.push(OPERACIONES[operacion](a, b));
    marco.donde += 1;
  };

const conUno =
  (operacion: OperacionUnaria): Manejador =>
  ({ maquina, marco }) => {
    maquina.pila.push(OPERACIONES_DE_UNO[operacion](sacar(maquina)));
    marco.donde += 1;
  };

const saltar =
  (salta: (maquina: Maquina) => boolean): Manejador =>
  ({ maquina, marco, operando, despues }) => {
    marco.donde = salta(maquina) ? despues + operando : despues;
  };

const exteriorDe = (maquina: Maquina, limites: Limites): Exterior => ({
  escribir: (linea) => {
    maquina.salida.push(linea);
  },
  gastar: (unidades) => {
    gastar(maquina, limites, unidades);
  },
});

/** Empieza a ejecutar una función que está en la pila con sus argumentos encima. */
function entrar(
  maquina: Maquina,
  { preparado: { modulo }, limites }: Contexto,
  { funcion, celdas }: ValorClausura,
  argumentos: number,
): void {
  abrirLlamada(maquina, limites, buscar(modulo.funciones, funcion).niveles);
  maquina.marcos.push({ funcion, donde: 0, base: maquina.pila.length - argumentos, capturas: celdas });
}

function llamarANativa(maquina: Maquina, limites: Limites, nombre: NativaElegida, cuantos: number): Valor {
  const argumentos = maquina.pila.splice(maquina.pila.length - cuantos);
  return LLAMAR_A_NATIVA[nombre](argumentos, exteriorDe(maquina, limites));
}

const MANEJADORES: Readonly<Record<NombreDeInstruccion, Manejador>> = {
  CONST: cargarDe(({ funcion, operando }) => {
    const constante = en(funcion.constantes, operando);
    if (typeof constante === 'object') throw new TypeError('`CONST` no carga funciones.');
    return constante;
  }),
  CIERTO: poner(true),
  FALSO: poner(false),
  NADA: poner(null),
  LOCAL_CARGA: cargarDe(({ maquina, marco, operando }) => en(maquina.pila, marco.base + operando)),
  LOCAL_GUARDA: ({ maquina, marco, operando, despues }) => {
    maquina.pila[marco.base + operando] = sacar(maquina);
    marco.donde = despues;
  },
  GLOBAL_CARGA: cargarDe(({ maquina, operando }) => en(maquina.globales, operando)),
  CAPTURA_CARGA: cargarDe(({ maquina, marco, operando }) =>
    valorDeCelda(maquina, en(marco.capturas, operando)),
  ),
  CAPTURA_GUARDA: ({ maquina, marco, operando, despues }) => {
    guardarEnCelda(maquina, en(marco.capturas, operando), sacar(maquina));
    marco.donde = despues;
  },
  CIERRA_CAPTURA: ({ maquina, marco }) => {
    cerrarCeldas(maquina, maquina.pila.length - 1);
    maquina.pila.pop();
    marco.donde += 1;
  },
  SUMA_E: conDos('SUMA_E'),
  RESTA_E: conDos('RESTA_E'),
  MUL_E: conDos('MUL_E'),
  DIV_E: conDos('DIV_E'),
  MOD_E: conDos('MOD_E'),
  NEG_E: conUno('NEG_E'),
  SUMA_N: conDos('SUMA_N'),
  RESTA_N: conDos('RESTA_N'),
  MUL_N: conDos('MUL_N'),
  DIV_N: conDos('DIV_N'),
  MOD_N: conDos('MOD_N'),
  NEG_N: conUno('NEG_N'),
  UNE: conDos('UNE'),
  IGUAL_E: conDos('IGUAL_E'),
  MENOR_E: conDos('MENOR_E'),
  MENOR_IG_E: conDos('MENOR_IG_E'),
  MAYOR_E: conDos('MAYOR_E'),
  MAYOR_IG_E: conDos('MAYOR_IG_E'),
  IGUAL_N: conDos('IGUAL_N'),
  MENOR_N: conDos('MENOR_N'),
  MENOR_IG_N: conDos('MENOR_IG_N'),
  MAYOR_N: conDos('MAYOR_N'),
  MAYOR_IG_N: conDos('MAYOR_IG_N'),
  IGUAL_B: conDos('IGUAL_B'),
  IGUAL_T: conDos('IGUAL_T'),
  NO: conUno('NO'),
  SALTA: saltar(() => true),
  SALTA_SI_FALSO: saltar((maquina) => !comoBool(sacar(maquina))),
  SALTA_SI_FALSO_QUEDA: saltar((maquina) => !comoBool(cima(maquina))),
  SALTA_SI_CIERTO_QUEDA: saltar((maquina) => comoBool(cima(maquina))),
  VUELTA: ({ marco, operando, despues }) => {
    marco.donde = despues - operando;
  },
  GASTA: ({ maquina, contexto, marco }) => {
    gastar(maquina, contexto.limites, 1);
    marco.donde += 1;
  },
  NUEVO: cargarDe(({ contexto, operando }) => {
    const { nombre, campos } = en(contexto.preparado.modulo.estructuras, operando);
    return { clase: 'estructura', numero: operando, nombre, campos: campos.map(() => null) };
  }),
  COPIA: ({ maquina, marco }) => {
    const original = comoEstructura(sacar(maquina));
    maquina.pila.push({ ...original, campos: [...original.campos] });
    marco.donde += 1;
  },
  FIJA: ({ maquina, marco, operando, despues }) => {
    const valor = sacar(maquina);
    const estructura = comoEstructura(sacar(maquina));
    maquina.pila.push({ ...estructura, campos: estructura.campos.with(operando, valor) });
    marco.donde = despues;
  },
  CAMPO: ({ maquina, marco, operando, despues }) => {
    maquina.pila.push(en(comoEstructura(sacar(maquina)).campos, operando));
    marco.donde = despues;
  },
  CLAUSURA: ({ maquina, contexto, marco, funcion, operando, despues }) => {
    const constante = en(funcion.constantes, operando);
    if (typeof constante !== 'object') throw new TypeError('`CLAUSURA` solo carga funciones.');
    const { capturas } = buscar(contexto.preparado.modulo.funciones, constante.funcion);
    const celdas = leerCapturas(funcion.codigo, despues, capturas).map(({ esLocal, indice }) =>
      esLocal ? celdaDe(maquina, marco.base + indice) : en(marco.capturas, indice),
    );
    const { nombre } = constante;
    maquina.pila.push({ clase: 'clausura', funcion: constante.funcion, nombre, celdas });
    marco.donde = despues + 3 * capturas;
  },
  LLAMA: ({ maquina, contexto, marco, funcion }) => {
    const argumentos = funcion.codigo[marco.donde + 1] ?? 0;
    const quien = comoFuncion(maquina.pila[maquina.pila.length - argumentos - 1]);
    if (quien.clase === 'clausura') entrar(maquina, contexto, quien, argumentos);
    else {
      const resultado = llamarANativa(maquina, contexto.limites, quien.nombre, argumentos);
      maquina.pila[maquina.pila.length - 1] = resultado;
    }
    marco.donde += 2;
  },
  NATIVA: ({ maquina, contexto, marco, funcion }) => {
    const nombre = en(NATIVAS_POR_NUMERO, funcion.codigo[marco.donde + 1] ?? -1);
    const argumentos = funcion.codigo[marco.donde + 2] ?? 0;
    maquina.pila.push(llamarANativa(maquina, contexto.limites, nombre, argumentos));
    marco.donde += 3;
  },
  DEVUELVE: ({ maquina, marco, funcion }) => {
    const resultado = sacar(maquina);
    cerrarCeldas(maquina, marco.base);
    // Se van sus variables y también la función, que estaba debajo de ellas.
    maquina.pila.length = marco.base - 1;
    maquina.pila.push(resultado);
    maquina.niveles -= funcion.niveles;
    maquina.marcos.pop();
  },
  SACA: ({ maquina, marco }) => {
    sacar(maquina);
    marco.donde += 1;
  },
};

const POR_NUMERO: readonly Manejador[] = INSTRUCCIONES.map(([nombre]) => MANEJADORES[nombre]);

/** Si el programa ha fallado, la máquina apunta por qué y dónde. Cualquier otro error es del compilador. */
function apuntarFallo(maquina: Maquina, error: unknown, sitio: Sitio): void {
  if (!(error instanceof Fallo)) throw error;
  maquina.fallo = { clase: error.clase, sitio };
}

function ejecutarInstruccion(maquina: Maquina, contexto: Contexto): void {
  const marco = en(maquina.marcos, maquina.marcos.length - 1);
  const funcion = buscar(contexto.preparado.modulo.funciones, marco.funcion);
  const { codigo, origenes } = funcion;
  const { donde } = marco;
  const orden = {
    maquina,
    contexto,
    marco,
    funcion,
    operando: leerDosBytes(codigo, donde + 1),
    despues: donde + 3,
  };
  try {
    en(POR_NUMERO, codigo[donde] ?? -1)(orden);
  } catch (error) {
    apuntarFallo(maquina, error, buscar(origenes, donde).sitio);
  }
}

/** Una máquina sin nada en marcha. */
const enReposo = (globales: Valor[], celdas: Celda[]): Maquina => ({
  ...cuentaNueva(),
  globales,
  pila: [],
  marcos: [],
  celdas,
  abiertas: [],
  fallo: null,
});

export const nucleoDeMaquina: Nucleo<Maquina> = {
  nuevo: (caja) => enReposo(globalesIniciales(caja), []),
  copiar: (maquina) => ({
    ...maquina,
    salida: [...maquina.salida],
    globales: [...maquina.globales],
    pila: [...maquina.pila],
    marcos: maquina.marcos.map((marco) => ({ ...marco })),
    celdas: [...maquina.celdas],
    abiertas: [...maquina.abiertas],
  }),
  reponer: ({ globales, celdas }) => enReposo(globales, [...celdas]),
  calcular: (maquina, { id }) => {
    // Una llamada deja debajo de sus variables la función. Aquí no hay ninguna, y su sitio se queda vacío.
    maquina.pila.push(null);
    maquina.marcos.push({ funcion: id, donde: 0, base: 1, capturas: [] });
  },
  llamar: (maquina, contexto, funcion, argumentos, sitio) => {
    maquina.pila.push(funcion, ...argumentos);
    try {
      entrar(maquina, contexto, funcion, argumentos.length);
    } catch (error) {
      apuntarFallo(maquina, error, sitio);
    }
  },
  sigue: ({ marcos, fallo }) => fallo === null && marcos.length > 0,
  paso: ejecutarInstruccion,
  resultado: cima,
};

/** Compila el programa y lo ejecuta en la máquina virtual. */
export const ejecutarEnMaquina: Implementacion = implementacionDe(nucleoDeMaquina);
