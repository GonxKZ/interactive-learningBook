/**
 * Ejecuta un kernel como lo hace una GPU: los bloques se reparten entre los SM, los hilos de un bloque
 * van en warps de 32 carriles y cada warp lanza una sola instrucción para los carriles que están en
 * ella.
 *
 * Los carriles de un warp que van juntos forman un grupo. Un salto que no todos toman parte el grupo en
 * dos, y los dos quedan citados en el sitio donde sus caminos se vuelven a cruzar.
 */
import { CARRILES } from '../comun/bancos.ts';
import { Averia, evaluar, leeDeLaGlobal, operar } from './lenguaje/evaluar.ts';
import type { Entorno } from './lenguaje/evaluar.ts';
import type { Expresion, Kernel, RefDeVector, Simple } from './lenguaje/arbol.ts';
import { NINGUNO, carrilesDe, contar, juntar, mascaraDe, quitar } from './mascara.ts';
import { traducir } from './programa.ts';
import type { Instruccion, Programa } from './programa.ts';

/**
 * Cómo sigue un warp cuando sus carriles se separan. Con la pila, hasta Pascal, acaba con un grupo antes
 * de pasar al otro. Desde Volta cada hilo tiene su contador de programa, y el warp puede alternar.
 */
export type Planificacion = 'pila' | 'por-hilo';

export interface Grupo {
  readonly mascara: number;
  /** Número de la instrucción que le toca. */
  readonly instruccion: number;
  /** Posición, entre las citas del warp, de la que tiene pendiente; `null` si va suelto. */
  readonly cita: number | null;
  /** Ha llegado a `__syncthreads()` y espera a los demás hilos de su bloque. */
  readonly enBarrera: boolean;
  /** Cuántos cambios llevaba el kernel cuando dio la última vuelta a un bucle. */
  readonly ultimaVuelta: number | null;
  /** Dio una vuelta entera sin que cambiara nada: hasta que algo cambie, dará otra igual. */
  readonly enVano: boolean;
}

/** Un sitio donde se vuelven a juntar los carriles que se separaron. */
export interface Cita {
  readonly instruccion: number;
  /** Los que faltan por llegar y los que ya esperan allí. */
  readonly faltan: number;
  readonly esperan: number;
  /** La cita que tenía pendiente el grupo cuando se partió. */
  readonly anterior: number | null;
}

export interface Warp {
  readonly bloque: number;
  /** Los carriles que tienen hilo. El último warp de un bloque puede llevar carriles vacíos. */
  readonly hilos: number;
  /** Los que ya han acabado el kernel. */
  readonly acabados: number;
  /** El último es el que lanza ahora. */
  readonly grupos: readonly Grupo[];
  readonly citas: readonly Cita[];
  /** Variables de cada carril; `null` hasta que se declaran. */
  readonly variables: readonly (readonly (number | null)[])[];
  /** Ciclo de su SM en el que puede volver a lanzar. */
  readonly listoEn: number;
  readonly lanzadas: number;
  readonly ocupadas: number;
}

export interface Bloque {
  /** El SM que lo ejecuta; `null` si espera sitio. */
  readonly sm: number | null;
  readonly compartida: readonly (readonly number[])[];
}

/** Un SM y su reloj. Los ciclos en los que no lanza nada son los que pasa esperando a la memoria. */
export interface Sm {
  readonly ciclo: number;
  readonly vacios: number;
  /** El último warp que lanzó. */
  readonly ultimo: number | null;
}

/** Lo que se ha lanzado de una instrucción entre todos los warps. */
export interface Cuenta {
  readonly lanzadas: number;
  readonly ocupadas: number;
}

/** Por qué se para un kernel antes de acabar. */
export type Parada =
  | { readonly tipo: 'bloqueo'; readonly warp: number }
  | { readonly tipo: 'averia'; readonly warp: number; readonly carril: number; readonly que: string }
  /** Nadie puede avanzar, y en una barrera falta parte del warp. CUDA no dice qué pasa, y aquí no se inventa. */
  | {
      readonly tipo: 'barrera-a-medias';
      readonly warp: number;
      readonly instruccion: number;
      readonly llegan: number;
      readonly vivos: number;
    }
  /** Unos hilos del bloque esperan en una barrera y otros, en otra. Tampoco lo admite CUDA. */
  | {
      readonly tipo: 'barreras-distintas';
      readonly bloque: number;
      readonly instrucciones: readonly number[];
    };

export interface Ejecucion {
  readonly programa: Programa;
  readonly planificacion: Planificacion;
  /** Ciclos que tarda en llegar un dato de la memoria global. */
  readonly latencia: number;
  readonly hilosPorBloque: number;
  readonly bloques: readonly Bloque[];
  readonly warps: readonly Warp[];
  readonly sms: readonly Sm[];
  readonly global: readonly (readonly number[])[];
  readonly parametros: readonly number[];
  readonly cuentas: readonly Cuenta[];
  /** Cuántas veces ha cambiado una variable o un elemento. Sirve para saber si un bucle da vueltas en vano. */
  readonly cambios: number;
  readonly parada: Parada | null;
}

export interface Preparacion {
  readonly kernel: Kernel;
  readonly planificacion: Planificacion;
  readonly latencia: number;
  readonly hilosPorBloque: number;
  readonly bloques: number;
  readonly sms: number;
  readonly global: readonly (readonly number[])[];
  readonly parametros: readonly number[];
}

/** Bloques que caben a la vez en un SM del modelo. */
export const BLOQUES_POR_SM = 2;

export type Ocurrido =
  | {
      readonly tipo: 'lanzada';
      readonly warp: number;
      readonly sm: number;
      readonly instruccion: number;
      readonly mascara: number;
      /** Ciclos en los que el SM no ha tenido ningún warp listo antes de esta. */
      readonly vacios: number;
      /** Hasta qué ciclo espera el warp a la memoria, si ha leído de ella. */
      readonly espera: number | null;
    }
  | {
      readonly tipo: 'separados';
      readonly warp: number;
      readonly instruccion: number;
      readonly si: number;
      readonly no: number;
      readonly cita: number | null;
    }
  | { readonly tipo: 'juntos'; readonly warp: number; readonly instruccion: number; readonly mascara: number }
  | { readonly tipo: 'cede'; readonly warp: number; readonly mascara: number }
  | { readonly tipo: 'en-barrera'; readonly warp: number; readonly mascara: number }
  | { readonly tipo: 'barrera-abierta'; readonly bloque: number }
  | { readonly tipo: 'hilos-acabados'; readonly warp: number; readonly mascara: number }
  | { readonly tipo: 'bloque-acabado'; readonly bloque: number; readonly entra: number | null }
  | { readonly tipo: 'parada'; readonly parada: Parada };

export interface Avance {
  readonly ejecucion: Ejecucion;
  readonly ocurrido: readonly Ocurrido[];
}

const conCambio = <T>(lista: readonly T[], posicion: number, nuevo: T): readonly T[] =>
  lista.map((valor, donde) => (donde === posicion ? nuevo : valor));

const vivos = ({ hilos, acabados }: Warp): number => quitar(hilos, acabados);

export function preparar(preparacion: Preparacion): Ejecucion {
  const { kernel, hilosPorBloque, bloques, sms, planificacion, latencia, global, parametros } = preparacion;
  const programa = traducir(kernel);
  const warpsPorBloque = Math.ceil(hilosPorBloque / CARRILES);
  const deBloque = (bloque: number): Warp[] =>
    Array.from({ length: warpsPorBloque }, (_, warp) => {
      const cuantos = Math.min(CARRILES, hilosPorBloque - warp * CARRILES);
      const hilos = mascaraDe(Array.from({ length: cuantos }, (__, carril) => carril));
      const vacio = programa.length === 0;
      return {
        bloque,
        hilos,
        acabados: vacio ? hilos : NINGUNO,
        grupos: vacio ? [] : [{ ...SUELTO, mascara: hilos }],
        citas: [],
        variables: Array.from({ length: CARRILES }, () => kernel.variables.map(() => null)),
        listoEn: 0,
        lanzadas: 0,
        ocupadas: 0,
      };
    });
  return {
    programa,
    planificacion,
    latencia,
    hilosPorBloque,
    bloques: Array.from({ length: bloques }, (_, bloque) => ({
      sm: bloque < sms * BLOQUES_POR_SM ? bloque % sms : null,
      compartida: kernel.compartidos.map(({ elementos }) => Array.from({ length: elementos }, () => 0)),
    })),
    warps: Array.from({ length: bloques }, (_, bloque) => deBloque(bloque)).flat(),
    sms: Array.from({ length: sms }, () => ({ ciclo: 0, vacios: 0, ultimo: null })),
    global,
    parametros,
    cuentas: programa.map(() => ({ lanzadas: 0, ocupadas: 0 })),
    cambios: 0,
    parada: null,
  };
}

const SUELTO: Grupo = {
  mascara: NINGUNO,
  instruccion: 0,
  cita: null,
  enBarrera: false,
  ultimaVuelta: null,
  enVano: false,
};

/** Da vueltas sin que nada pueda sacarlo de ahí mientras no cambie algo. */
export const giraEnVano = ({ cambios }: Ejecucion, { enVano, ultimaVuelta }: Grupo): boolean =>
  enVano && ultimaVuelta === cambios;

const puedeSeguir = (ejecucion: Ejecucion, grupo: Grupo): boolean =>
  !grupo.enBarrera && !giraEnVano(ejecucion, grupo);

/**
 * El grupo que lanza. Con la pila, siempre el último que se separó. Con planificación por hilo, si ese
 * espera en una barrera o da vueltas en vano, el siguiente que pueda avanzar.
 */
export function grupoQueToca(ejecucion: Ejecucion, warp: Warp): number | null {
  const ultimo = warp.grupos.length - 1;
  if (ultimo < 0) return null;
  if (ejecucion.planificacion === 'pila') return warp.grupos[ultimo]?.enBarrera === true ? null : ultimo;
  const activo = warp.grupos.findLastIndex((grupo) => puedeSeguir(ejecucion, grupo));
  if (activo >= 0) return activo;
  const queGira = warp.grupos.findLastIndex(({ enBarrera }) => !enBarrera);
  return queGira < 0 ? null : queGira;
}

const smDe = (ejecucion: Ejecucion, warp: Warp): number | null => ejecucion.bloques[warp.bloque]?.sm ?? null;

/** Los warps de un SM que tienen algo que lanzar, aunque todavía esperen a la memoria. */
const conTrabajo = (ejecucion: Ejecucion, sm: number): readonly number[] =>
  ejecucion.warps.flatMap((warp, numero) =>
    smDe(ejecucion, warp) === sm && grupoQueToca(ejecucion, warp) !== null ? [numero] : [],
  );

/** ¿Queda algún warp que pueda llegar a algún sitio? Si no, el kernel no acabará nunca. */
const hayQuienAvance = (ejecucion: Ejecucion): boolean =>
  ejecucion.warps.some((warp) => {
    const grupo = warp.grupos[grupoQueToca(ejecucion, warp) ?? -1];
    return grupo !== undefined && smDe(ejecucion, warp) !== null && puedeSeguir(ejecucion, grupo);
  });

export const haAcabado = ({ warps, parada }: Ejecucion): boolean =>
  parada !== null || warps.every((warp) => vivos(warp) === NINGUNO);

/**
 * El warp que lanza después: en el SM que va más atrasado, el primero que esté listo, por turno a partir
 * del último que lanzó.
 */
export function warpQueToca(ejecucion: Ejecucion): number | null {
  if (haAcabado(ejecucion)) return null;
  const [elegido] = ejecucion.sms
    .flatMap(({ ciclo, ultimo }, sm) => {
      const [primero] = conTrabajo(ejecucion, sm)
        .map((numero) => ({
          numero,
          cuando: Math.max(ciclo, ejecucion.warps[numero]?.listoEn ?? 0),
          turno: (numero - (ultimo ?? -1) - 1 + ejecucion.warps.length) % ejecucion.warps.length,
        }))
        .sort((uno, otro) => uno.cuando - otro.cuando || uno.turno - otro.turno);
      return primero === undefined ? [] : [primero];
    })
    .sort((uno, otro) => uno.cuando - otro.cuando || uno.numero - otro.numero);
  return elegido?.numero ?? null;
}

const pararse = (ejecucion: Ejecucion, parada: Parada): Avance => ({
  ejecucion: { ...ejecucion, parada },
  ocurrido: [{ tipo: 'parada', parada }],
});

/** Los que están en la barrera ya no esperan si han llegado todos los hilos del bloque que siguen vivos. */
function abrirBarrera(ejecucion: Ejecucion, bloque: number): Avance {
  const suyos = ejecucion.warps.filter((warp) => warp.bloque === bloque);
  const grupos = suyos.flatMap((warp) => warp.grupos);
  const enCamino = suyos.some(({ citas }) => citas.some(({ esperan }) => esperan !== NINGUNO));
  if (grupos.length === 0 || enCamino || grupos.some(({ enBarrera }) => !enBarrera)) {
    return { ejecucion, ocurrido: [] };
  }
  const instrucciones = [...new Set(grupos.map(({ instruccion }) => instruccion))];
  if (instrucciones.length > 1) {
    return pararse(ejecucion, { tipo: 'barreras-distintas', bloque, instrucciones });
  }
  const ocurrido: Ocurrido[] = [{ tipo: 'barrera-abierta', bloque }];
  const warps = ejecucion.warps.map((warp, numero) => {
    if (warp.bloque !== bloque) return warp;
    const libres = { ...warp, grupos: [] };
    return warp.grupos.reduce((actual: Warp, grupo) => {
      const sigue = ejecucion.programa[grupo.instruccion]?.sigue ?? 0;
      return colocar(
        ejecucion.programa,
        actual,
        numero,
        { ...grupo, enBarrera: false, instruccion: sigue },
        ocurrido,
      );
    }, libres);
  });
  return { ejecucion: { ...ejecucion, warps }, ocurrido };
}

/**
 * Pone un grupo en su instrucción siguiente. Si es la de su cita, espera allí; y si era el último que
 * faltaba, todos siguen juntos. Si es el final del kernel, sus hilos han acabado.
 */
function colocar(programa: Programa, warp: Warp, numero: number, grupo: Grupo, ocurrido: Ocurrido[]): Warp {
  const cita = grupo.cita === null ? undefined : warp.citas[grupo.cita];
  if (cita?.instruccion === grupo.instruccion && grupo.cita !== null) {
    const llegado = {
      ...cita,
      faltan: quitar(cita.faltan, grupo.mascara),
      esperan: juntar(cita.esperan, grupo.mascara),
    };
    return cerrarCita(
      programa,
      { ...warp, citas: conCambio(warp.citas, grupo.cita, llegado) },
      numero,
      grupo.cita,
      ocurrido,
    );
  }
  if (grupo.instruccion === programa.length) return retirar(programa, warp, numero, grupo, ocurrido);
  return { ...warp, grupos: [...warp.grupos, grupo] };
}

/** Si ya no falta nadie en una cita, los que esperaban siguen juntos desde allí. */
function cerrarCita(
  programa: Programa,
  warp: Warp,
  numero: number,
  cual: number,
  ocurrido: Ocurrido[],
): Warp {
  const cita = warp.citas[cual];
  if (cita?.faltan !== NINGUNO) return warp;
  // Las citas se cierran de dentro afuera, así que esta es siempre la última que sigue abierta en su rama.
  const vacia: Cita = { ...cita, esperan: NINGUNO };
  const sinElla = { ...warp, citas: conCambio(warp.citas, cual, vacia) };
  if (cita.esperan === NINGUNO) return sinElla;
  ocurrido.push({ tipo: 'juntos', warp: numero, instruccion: cita.instruccion, mascara: cita.esperan });
  const grupo = { ...SUELTO, mascara: cita.esperan, instruccion: cita.instruccion, cita: cita.anterior };
  return colocar(programa, sinElla, numero, grupo, ocurrido);
}

/** Los hilos de un grupo acaban el kernel: nadie tiene que esperarlos ya en ninguna cita. */
function retirar(programa: Programa, warp: Warp, numero: number, grupo: Grupo, ocurrido: Ocurrido[]): Warp {
  ocurrido.push({ tipo: 'hilos-acabados', warp: numero, mascara: grupo.mascara });
  let actual: Warp = { ...warp, acabados: juntar(warp.acabados, grupo.mascara) };
  for (let cual = grupo.cita; cual !== null;) {
    const cita = actual.citas[cual];
    if (cita === undefined) break;
    const sinEllos = { ...cita, faltan: quitar(cita.faltan, grupo.mascara) };
    const siguiente = cita.anterior;
    actual = cerrarCita(
      programa,
      { ...actual, citas: conCambio(actual.citas, cual, sinEllos) },
      numero,
      cual,
      ocurrido,
    );
    cual = siguiente;
  }
  return actual;
}

/** La memoria mientras se ejecuta una instrucción. Copia un vector la primera vez que lo cambia. */
class Memoria {
  cambios: number;
  global: readonly (readonly number[])[];
  compartida: readonly (readonly number[])[];

  constructor({ cambios, global, bloques }: Ejecucion, bloque: number) {
    this.cambios = cambios;
    this.global = global;
    this.compartida = bloques[bloque]?.compartida ?? [];
  }

  leer({ espacio, numero }: RefDeVector, posicion: number): number {
    const valor = this[espacio][numero]?.[posicion];
    if (valor === undefined) throw new Averia(`usa el elemento ${posicion}, que no existe en ese vector`);
    return valor;
  }

  cambiar(vector: RefDeVector, posicion: number, nuevo: (antes: number) => number): number {
    const antes = this.leer(vector, posicion);
    const despues = nuevo(antes);
    if (despues === antes) return antes;
    const { espacio, numero } = vector;
    this[espacio] = this[espacio].map((elementos, cual) =>
      cual === numero ? conCambio(elementos, posicion, despues) : elementos,
    );
    this.cambios += 1;
    return antes;
  }
}

/** Lo que hace una instrucción en los carriles de un grupo. */
interface Hecho {
  readonly variables: Warp['variables'];
  /** Los carriles que toman el salto, si la instrucción es una condición. */
  readonly si: number;
}

/** Se lanza cuando un carril hace algo que en C no está definido. */
class AveriaDeCarril extends Error {
  readonly carril: number;
  constructor(carril: number, que: string) {
    super(que);
    this.carril = carril;
  }
}

function hacer(
  ejecucion: Ejecucion,
  warp: Warp,
  numero: number,
  mascara: number,
  { operacion }: Instruccion,
  memoria: Memoria,
): Hecho {
  const primerHilo = (numero % Math.ceil(ejecucion.hilosPorBloque / CARRILES)) * CARRILES;
  const carriles = carrilesDe(mascara);
  const conCadaUno = <T>(calcular: (entorno: Entorno, carril: number) => T): { carril: number; valor: T }[] =>
    carriles.map((carril) => {
      const entorno: Entorno = {
        variables: warp.variables[carril] ?? [],
        parametros: ejecucion.parametros,
        indices: {
          'threadIdx.x': primerHilo + carril,
          'blockIdx.x': warp.bloque,
          'blockDim.x': ejecucion.hilosPorBloque,
          'gridDim.x': ejecucion.bloques.length,
        },
        leer: (vector, posicion) => memoria.leer(vector, posicion),
        cambiar: (vector, posicion, nuevo) => memoria.cambiar(vector, posicion, nuevo),
      };
      try {
        return { carril, valor: calcular(entorno, carril) };
      } catch (error) {
        if (error instanceof Averia) throw new AveriaDeCarril(carril, error.message);
        throw error;
      }
    });
  if (operacion.tipo === 'salto') {
    const { expresion } = operacion.condicion;
    const ciertos = conCadaUno((entorno) => evaluar(expresion, entorno)).filter(({ valor }) => valor !== 0);
    return { variables: warp.variables, si: mascaraDe(ciertos.map(({ carril }) => carril)) };
  }
  const intacto = { variables: warp.variables, si: mascara };
  if (operacion.tipo !== 'simple') return intacto;
  const { simple } = operacion;
  switch (simple.tipo) {
    case 'evaluar':
      conCadaUno((entorno) => evaluar(simple.expresion, entorno));
      return intacto;
    case 'guardar': {
      // Primero leen y calculan todos, y después guardan todos: es una sola instrucción para el warp.
      const calculados = conCadaUno((entorno) => {
        const posicion = evaluar(simple.posicion, entorno);
        const antes = memoria.leer(simple.vector, posicion);
        const valor = evaluar(simple.valor, entorno);
        return { posicion, valor: simple.operador === null ? valor : operar(simple.operador, antes, valor) };
      });
      // De mayor a menor: si varios van al mismo sitio, en la RTX 4070 queda el del carril más bajo.
      for (const { valor: uno } of calculados.reverse()) {
        memoria.cambiar(simple.vector, uno.posicion, () => uno.valor);
      }
      return intacto;
    }
    case 'asignar': {
      const calculados = conCadaUno((entorno) => {
        const valor = evaluar(simple.valor, entorno);
        const antes = entorno.variables[simple.sitio] ?? 0;
        return simple.operador === null ? valor : operar(simple.operador, antes, valor);
      });
      const nuevas = new Map(calculados.map(({ carril, valor }) => [carril, valor]));
      return {
        si: mascara,
        variables: warp.variables.map((suyas, carril) => {
          const valor = nuevas.get(carril);
          if (valor === undefined || suyas[simple.sitio] === valor) return suyas;
          memoria.cambios += 1;
          return conCambio(suyas, simple.sitio, valor);
        }),
      };
    }
  }
}

const expresionesDe = (simple: Simple): readonly Expresion[] => {
  if (simple.tipo === 'evaluar') return [simple.expresion];
  return simple.tipo === 'guardar' ? [simple.posicion, simple.valor] : [simple.valor];
};

/** Las escrituras no hacen esperar al warp; las lecturas, sí, y `v[i] += …` también lee. */
export function esperaALaMemoria({ operacion }: Instruccion): boolean {
  if (operacion.tipo === 'salto') return leeDeLaGlobal(operacion.condicion.expresion);
  if (operacion.tipo !== 'simple') return false;
  const { simple } = operacion;
  const acumula = simple.tipo === 'guardar' && simple.operador !== null && simple.vector.espacio === 'global';
  return acumula || expresionesDe(simple).some(leeDeLaGlobal);
}

/** Parte un grupo entre los que toman el salto y los que no, y los cita donde se vuelven a cruzar. */
function separar(
  warp: Warp,
  grupo: Grupo,
  cita: number | null,
): { readonly warp: Warp; readonly cita: number | null } {
  const pendiente = grupo.cita === null ? undefined : warp.citas[grupo.cita];
  // Un bucle que se parte en cada vuelta tiene siempre la misma cita: su salida.
  if (cita === null || pendiente?.instruccion === cita) return { warp, cita: grupo.cita };
  const nueva: Cita = { instruccion: cita, faltan: grupo.mascara, esperan: NINGUNO, anterior: grupo.cita };
  const libre = warp.citas.findIndex(({ faltan, esperan }) => faltan === NINGUNO && esperan === NINGUNO);
  return libre < 0
    ? { warp: { ...warp, citas: [...warp.citas, nueva] }, cita: warp.citas.length }
    : { warp: { ...warp, citas: conCambio(warp.citas, libre, nueva) }, cita: libre };
}

/** Lleva el grupo, o los dos en que se parte, a la instrucción que les toca después de lanzar. */
function repartir(
  { programa, planificacion }: Ejecucion,
  warp: Warp,
  numero: number,
  grupo: Grupo,
  si: number,
  cambios: number,
  ocurrido: Ocurrido[],
): Warp {
  const instruccion = programa[grupo.instruccion];
  if (instruccion === undefined) return warp;
  const { operacion, sigue } = instruccion;
  if (operacion.tipo === 'volver') return retirar(programa, warp, numero, grupo, ocurrido);
  if (operacion.tipo === 'barrera') {
    ocurrido.push({ tipo: 'en-barrera', warp: numero, mascara: grupo.mascara });
    return { ...warp, grupos: [...warp.grupos, { ...grupo, enBarrera: true }] };
  }
  const llevar = (actual: Warp, suyo: Grupo, destino: number): Warp => {
    if (destino > grupo.instruccion) {
      return colocar(programa, actual, numero, { ...suyo, instruccion: destino }, ocurrido);
    }
    // Vuelve atrás: es otra vuelta de un bucle.
    const otraVuelta: Grupo = {
      ...suyo,
      instruccion: destino,
      ultimaVuelta: cambios,
      enVano: suyo.ultimaVuelta === cambios,
    };
    const puesto = colocar(programa, actual, numero, otraVuelta, ocurrido);
    const otros = puesto.grupos.slice(0, -1);
    if (planificacion === 'pila' || otros.length === 0 || !instruccion.cede) return puesto;
    ocurrido.push({ tipo: 'cede', warp: numero, mascara: suyo.mascara });
    return { ...puesto, grupos: [...puesto.grupos.slice(-1), ...otros] };
  };
  const no = quitar(grupo.mascara, si);
  if (operacion.tipo !== 'salto' || no === NINGUNO) return llevar(warp, grupo, sigue);
  if (si === NINGUNO) return llevar(warp, grupo, operacion.sino);
  const separado = separar(warp, grupo, planificacion === 'pila' ? operacion.relevo : operacion.cita);
  ocurrido.push({
    tipo: 'separados',
    warp: numero,
    instruccion: grupo.instruccion,
    si,
    no,
    cita: operacion.cita,
  });
  const conLosDelSi = (actual: Warp): Warp =>
    llevar(actual, { ...grupo, mascara: si, cita: separado.cita }, sigue);
  const conLosDelNo = (actual: Warp): Warp =>
    llevar(actual, { ...grupo, mascara: no, cita: separado.cita }, operacion.sino);
  // Lanza antes el último que se pone. En la RTX 4070 es la rama con menos carriles; hasta Pascal no se sabe, y si van
  // los mismos por las dos depende de cómo coloque nvcc el salto. Entonces, la que cumple la condición.
  return planificacion === 'por-hilo' && contar(no) < contar(si)
    ? conLosDelNo(conLosDelSi(separado.warp))
    : conLosDelSi(conLosDelNo(separado.warp));
}

/** Si todos los hilos del bloque han acabado, deja su sitio en el SM al siguiente que espera. */
function relevar(ejecucion: Ejecucion, bloque: number): Avance {
  const sm = ejecucion.bloques[bloque]?.sm ?? null;
  const acabado = ejecucion.warps.every((warp) => warp.bloque !== bloque || vivos(warp) === NINGUNO);
  if (!acabado || sm === null) return { ejecucion, ocurrido: [] };
  const primero = ejecucion.bloques.findIndex((otro) => otro.sm === null);
  const entra = primero < 0 ? null : primero;
  const ciclo = ejecucion.sms[sm]?.ciclo ?? 0;
  return {
    ejecucion: {
      ...ejecucion,
      bloques: ejecucion.bloques.map((otro, cual) => (cual === entra ? { ...otro, sm } : otro)),
      warps: ejecucion.warps.map((warp) => (warp.bloque === entra ? { ...warp, listoEn: ciclo } : warp)),
    },
    ocurrido: [{ tipo: 'bloque-acabado', bloque, entra }],
  };
}

/** Si un grupo está en una barrera a la que no han llegado los demás carriles vivos de su warp. */
const faltaAlguien = ({ warps }: Ejecucion, numero: number, { enBarrera, mascara }: Grupo): boolean => {
  const warp = warps[numero];
  return enBarrera && warp !== undefined && mascara !== vivos(warp);
};

/** Si ya nadie puede avanzar, el kernel no va a acabar. */
function mirarSiSeBloquea(ejecucion: Ejecucion): Avance {
  if (haAcabado(ejecucion) || hayQuienAvance(ejecucion)) return { ejecucion, ocurrido: [] };
  const deDentro = ejecucion.warps.map((warp) => (smDe(ejecucion, warp) === null ? [] : warp.grupos));
  const aMedias = deDentro.findIndex((grupos, warp) =>
    grupos.some((grupo) => faltaAlguien(ejecucion, warp, grupo)),
  );
  const [parado] = (deDentro[aMedias] ?? []).filter(({ enBarrera }) => enBarrera);
  const warp = ejecucion.warps[aMedias];
  if (parado !== undefined && warp !== undefined) {
    const { instruccion, mascara } = parado;
    return pararse(ejecucion, {
      tipo: 'barrera-a-medias',
      warp: aMedias,
      instruccion,
      llegan: mascara,
      vivos: vivos(warp),
    });
  }
  // Si no es por una barrera, es que alguien da vueltas en vano.
  const queGira = deDentro.findIndex((grupos) => grupos.some((grupo) => giraEnVano(ejecucion, grupo)));
  return pararse(ejecucion, { tipo: 'bloqueo', warp: queGira });
}

const encadenar = (avance: Avance, ...pasos: ((ejecucion: Ejecucion) => Avance)[]): Avance =>
  pasos.reduce((hasta, paso) => {
    const { ejecucion, ocurrido } = paso(hasta.ejecucion);
    return { ejecucion, ocurrido: [...hasta.ocurrido, ...ocurrido] };
  }, avance);

/** Un warp lanza una instrucción. `null` si ahora no puede. */
export function lanzar(ejecucion: Ejecucion, numero: number): Avance | null {
  const warp = ejecucion.warps[numero];
  if (warp === undefined || haAcabado(ejecucion)) return null;
  const cual = grupoQueToca(ejecucion, warp);
  const grupo = warp.grupos[cual ?? -1];
  const sm = smDe(ejecucion, warp);
  const suSm = ejecucion.sms[sm ?? -1];
  const instruccion = ejecucion.programa[grupo?.instruccion ?? -1];
  if (grupo === undefined || sm === null || suSm === undefined || instruccion === undefined) return null;

  const memoria = new Memoria(ejecucion, warp.bloque);
  let hecho: Hecho;
  try {
    hecho = hacer(ejecucion, warp, numero, grupo.mascara, instruccion, memoria);
  } catch (error) {
    if (!(error instanceof AveriaDeCarril)) throw error;
    return pararse(ejecucion, {
      tipo: 'averia',
      warp: numero,
      carril: error.carril,
      que: error.message,
    });
  }

  const cuando = Math.max(suSm.ciclo, warp.listoEn);
  const vacios = cuando - suSm.ciclo;
  const espera =
    ejecucion.latencia > 0 && esperaALaMemoria(instruccion) ? cuando + 1 + ejecucion.latencia : null;
  const carriles = contar(grupo.mascara);
  const ocurrido: Ocurrido[] = [
    {
      tipo: 'lanzada',
      warp: numero,
      sm,
      instruccion: grupo.instruccion,
      mascara: grupo.mascara,
      vacios,
      espera,
    },
  ];
  const emisor: Warp = {
    ...warp,
    variables: hecho.variables,
    grupos: warp.grupos.filter((_, otro) => otro !== cual),
    listoEn: espera ?? cuando + 1,
    lanzadas: warp.lanzadas + 1,
    ocupadas: warp.ocupadas + carriles,
  };
  const despues: Ejecucion = {
    ...ejecucion,
    global: memoria.global,
    cambios: memoria.cambios,
    bloques: ejecucion.bloques.map((bloque, otro) =>
      otro === warp.bloque ? { ...bloque, compartida: memoria.compartida } : bloque,
    ),
    warps: conCambio(
      ejecucion.warps,
      numero,
      repartir(ejecucion, emisor, numero, grupo, hecho.si, memoria.cambios, ocurrido),
    ),
    sms: conCambio(ejecucion.sms, sm, {
      ciclo: cuando + 1,
      vacios: suSm.vacios + vacios,
      ultimo: numero,
    }),
    cuentas: ejecucion.cuentas.map((cuenta, cualquiera) =>
      cualquiera === grupo.instruccion
        ? { lanzadas: cuenta.lanzadas + 1, ocupadas: cuenta.ocupadas + carriles }
        : cuenta,
    ),
  };
  return encadenar(
    { ejecucion: despues, ocurrido },
    (actual) => abrirBarrera(actual, warp.bloque),
    (actual) => relevar(actual, warp.bloque),
    mirarSiSeBloquea,
  );
}

/** El ciclo por el que va el SM más adelantado. */
export const cicloDe = ({ sms }: Ejecucion): number => Math.max(...sms.map(({ ciclo }) => ciclo));

export const lanzadasDe = ({ warps }: Ejecucion): number =>
  warps.reduce((suma, { lanzadas }) => suma + lanzadas, 0);

export const ocupadasDe = ({ warps }: Ejecucion): number =>
  warps.reduce((suma, { ocupadas }) => suma + ocupadas, 0);
