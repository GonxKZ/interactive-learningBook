/**
 * Un programa de L ejecutado con su máquina virtual, de lo que se ve en lo que se ve: una llamada, una vuelta, una
 * variable que nace o que cambia, una función que se crea. Las instrucciones de en medio se hacen de una vez.
 */
import {
  CONDICIONES,
  EXPLICACION_DE_FALLO,
  huecosDe,
  motorDeMaquina,
  preparar,
  trozoDe,
} from '#dominio/lenguaje-l/index.ts';
import type {
  DetalleDeInstruccion,
  EstadoDeEjecucion,
  Hueco,
  Maquina,
  ProgramaPreparado,
  Valor,
} from '#dominio/lenguaje-l/index.ts';

export interface Estado {
  readonly ejecucion: EstadoDeEjecucion<Maquina>;
  /** La línea de lo último que se ha hecho. */
  readonly linea: number | null;
  /** Cómo se llama en el programa la variable de cada enlace. */
  readonly nombres: readonly string[];
  readonly acabado: boolean;
}

/** Una función del programa. Las que no tienen nombre se distinguen por su línea. */
export interface Quien {
  readonly nombre: string;
  readonly linea: number;
  /** Su lugar entre las que empiezan en esa línea, o `null` si está sola. */
  readonly cual: number | null;
}

/** Una variable que se lleva una función al crearse, y de dónde saca el enlace. */
export interface Llevada {
  readonly nombre: string;
  readonly enlace: number;
  readonly como: 'nuevo' | 'compartido' | 'heredado';
  readonly ranura: number | null;
}
export interface Enlazada {
  readonly nombre: string;
  readonly enlace: number;
}

export type Hecho =
  | {
      readonly tipo: 'llama';
      /** Como está escrito en la llamada. */
      readonly como: string;
      readonly quien: Quien;
      readonly argumentos: readonly Valor[];
    }
  | { readonly tipo: 'nace'; readonly nombre: string; readonly ranura: number; readonly valor: Valor }
  | { readonly tipo: 'crea'; readonly quien: Quien; readonly lleva: readonly Llevada[] }
  | {
      readonly tipo: 'cambia';
      readonly nombre: string;
      readonly valor: Valor;
      /** Si la cambia una función que la buscaba fuera, por qué enlace y en qué ranura estaba. */
      readonly por: { readonly enlace: number; readonly ranura: number | null } | null;
      /** El enlace que mira su ranura, si la cambia su propia función. */
      readonly miradaPor: number | null;
    }
  | {
      readonly tipo: 'vuelve';
      readonly quien: Quien;
      readonly valor: Valor;
      readonly leidas: readonly Enlazada[];
      readonly muda: readonly Enlazada[];
      /** La variable que se queda con lo que devuelve. */
      readonly para: string | null;
      readonly acaba: boolean;
    }
  | { readonly tipo: 'sale'; readonly muda: readonly Enlazada[] }
  | { readonly tipo: 'escribe'; readonly texto: string }
  | { readonly tipo: 'falla'; readonly linea: number; readonly porque: string };

/** Lo bastante para cualquier programa que se pueda seguir a mano. */
const POCO = { ...CONDICIONES, limites: { presupuesto: 5000, niveles: 200 } };

export function programaDe({ ejecucion }: Pick<Estado, 'ejecucion'>): ProgramaPreparado {
  const { preparado } = preparar(ejecucion.fuente);
  if (preparado === null) throw new TypeError('El programa tiene errores.');
  return preparado;
}

export function quienEs({ funciones }: ProgramaPreparado, numero: number): Quien {
  const nodo = funciones.get(numero)?.nodo;
  if (nodo === undefined) throw new RangeError(`No hay ninguna función ${numero}`);
  const { linea } = nodo.tramo.inicio;
  const vecinas = [...funciones.values()].filter(
    (otra) => otra.nodo.clase === 'funcion-anonima' && otra.nodo.tramo.inicio.linea === linea,
  );
  const lugar = vecinas.findIndex((otra) => otra.nodo === nodo);
  return {
    nombre: nodo.clase === 'funcion-anonima' ? '' : nodo.nombre,
    linea,
    cual: vecinas.length > 1 ? lugar : null,
  };
}

/* — Lo que hay en la pila ——————————————————————————————————————————————————————————————— */

export interface Fila {
  readonly ranura: number;
  readonly marco: number;
  /** La función a la que se ha llamado, una de sus variables, o un valor que todavía no tiene nombre. */
  readonly clase: 'funcion' | 'variable' | 'paso';
  readonly nombre: string;
  readonly valor: Valor;
}

/** Las funciones que hay en un valor, también dentro de los campos de una estructura. */
function* funcionesEn(valor: Valor): Generator<Extract<Valor, { clase: 'clausura' }>> {
  if (typeof valor !== 'object' || valor === null) return;
  if (valor.clase === 'clausura') yield valor;
  if (valor.clase === 'estructura') for (const campo of valor.campos) yield* funcionesEn(campo);
}
const llevaAlgo = (valor: Valor): boolean => [...funcionesEn(valor)].some(({ celdas }) => celdas.length > 0);

function filaDe(hueco: Hueco): Fila | null {
  const { lugar: ranura, marco, valor } = hueco;
  if (hueco.clase === 'variable')
    return hueco.variable.oculta
      ? null
      : { ranura, marco, valor, clase: 'variable', nombre: hueco.variable.nombre };
  if (hueco.clase === 'funcion') return { ranura, marco, valor, clase: 'funcion', nombre: '' };
  // De los valores de paso solo interesan los que ya llevan un enlace.
  return hueco.clase === 'paso' && llevaAlgo(valor)
    ? { ranura, marco, valor, clase: 'paso', nombre: '' }
    : null;
}

export const filasDe = (estado: Estado): readonly Fila[] =>
  huecosDe(estado.ejecucion.nucleo, programaDe(estado)).flatMap((hueco) => filaDe(hueco) ?? []);

/** Los enlaces que todavía lleva alguna función, o que lleva una función que está en otro. */
export function enUso({ ejecucion: { nucleo } }: Estado): ReadonlySet<number> {
  const { pila, marcos, globales, celdas } = nucleo;
  const usados = new Set<number>();
  const pendientes = [
    ...marcos.flatMap(({ capturas }) => capturas),
    ...[...pila, ...globales].flatMap((valor) => [...funcionesEn(valor)].flatMap((una) => una.celdas)),
  ];
  for (let enlace = pendientes.pop(); enlace !== undefined; enlace = pendientes.pop()) {
    if (usados.has(enlace)) continue;
    usados.add(enlace);
    const celda = celdas[enlace];
    if (celda?.clase === 'cerrada')
      pendientes.push(...[...funcionesEn(celda.valor)].flatMap((una) => una.celdas));
  }
  return usados;
}

/* — Un paso ——————————————————————————————————————————————————————————————————————————— */

interface Vista {
  readonly antes: Maquina;
  readonly ahora: Maquina;
  readonly detalle: DetalleDeInstruccion;
  readonly preparado: ProgramaPreparado;
  readonly nombres: readonly string[];
  readonly leidas: readonly Enlazada[];
}

const cimaDe = ({ pila }: Maquina): Valor => pila.at(-1) ?? null;
const sinMarcas = (glosa: string | null): string => (glosa ?? '').replaceAll('`', '');

/** La variable que acaba de nacer, si ha nacido alguna. Las que llegan como argumentos no cuentan. */
function recienNacida({ antes, ahora, preparado }: Vista): Extract<Hueco, { clase: 'variable' }> | null {
  const nombrada = (hueco: Hueco | undefined): hueco is Extract<Hueco, { clase: 'variable' }> =>
    hueco?.clase === 'variable' && !hueco.variable.oculta;
  const deAntes = huecosDe(antes, preparado);
  const nueva = huecosDe(ahora, preparado).at(-1);
  return nombrada(nueva) && !nombrada(deAntes[nueva.lugar]) ? nueva : null;
}

/** Los enlaces que miraban la pila y se han quedado con el valor. */
const mudadas = ({ antes, ahora, nombres }: Vista): readonly Enlazada[] =>
  antes.celdas.flatMap((celda, enlace) =>
    celda.clase === 'abierta' && ahora.celdas[enlace]?.clase === 'cerrada'
      ? [{ nombre: nombres[enlace] ?? '', enlace }]
      : [],
  );

function alLlamar({ antes, ahora, detalle, preparado }: Vista): Hecho {
  const { funcion = 0, base = 0 } = ahora.marcos.at(-1) ?? {};
  const nodo = preparado.nodo(detalle.nodo);
  return {
    tipo: 'llama',
    como: nodo.clase === 'llamada' ? trozoDe(preparado.comprobado.texto, nodo.funcion.tramo) : '',
    quien: quienEs(preparado, funcion),
    argumentos: antes.pila.slice(base),
  };
}

function alCrear({ antes, ahora, preparado }: Vista): Hecho | null {
  const nueva = cimaDe(ahora);
  if (typeof nueva !== 'object' || nueva?.clase !== 'clausura') return null;
  const capturas = preparado.comprobado.nombres.funciones.get(nueva.funcion)?.capturas ?? [];
  const base = antes.marcos.at(-1)?.base ?? 0;
  return {
    tipo: 'crea',
    quien: quienEs(preparado, nueva.funcion),
    lleva: nueva.celdas.map((enlace, lugar): Llevada => {
      const celda = ahora.celdas[enlace];
      const ranura = celda?.clase === 'abierta' ? celda.lugar : null;
      const propia = ranura !== null && ranura >= base;
      return {
        nombre: capturas[lugar]?.nombre ?? '',
        enlace,
        ranura,
        como: enlace >= antes.celdas.length ? 'nuevo' : propia ? 'compartido' : 'heredado',
      };
    }),
  };
}

function alCambiar({ antes, ahora, detalle, nombres, preparado }: Vista, captura: number | null): Hecho {
  const { capturas = [] } = antes.marcos.at(-1) ?? {};
  const valor = cimaDe(antes);
  if (captura !== null) {
    const enlace = capturas[captura] ?? 0;
    const celda = ahora.celdas[enlace];
    const ranura = celda?.clase === 'abierta' ? celda.lugar : null;
    return { tipo: 'cambia', nombre: nombres[enlace] ?? '', valor, por: { enlace, ranura }, miradaPor: null };
  }
  const nombre = sinMarcas(detalle.glosa);
  // Si hay dos con el mismo nombre, la que se ve es la de más adentro.
  const ranura = huecosDe(antes, preparado).findLast(
    (hueco) =>
      hueco.clase === 'variable' &&
      hueco.variable.nombre === nombre &&
      hueco.marco === antes.marcos.length - 1,
  )?.lugar;
  const miradaPor = ahora.celdas.findIndex((celda) => celda.clase === 'abierta' && celda.lugar === ranura);
  return { tipo: 'cambia', nombre, valor, por: null, miradaPor: miradaPor === -1 ? null : miradaPor };
}

function alVolver(vista: Vista): Hecho {
  const { antes, ahora, preparado, leidas } = vista;
  return {
    tipo: 'vuelve',
    quien: quienEs(preparado, antes.marcos.at(-1)?.funcion ?? -1),
    valor: cimaDe(ahora),
    leidas,
    muda: mudadas(vista),
    para: recienNacida(vista)?.variable.nombre ?? null,
    acaba: ahora.marcos.length === 0,
  };
}

/** El lugar que ocupa una variable entre las que se llevó la función que la usa. */
function capturaDe({ antes, detalle, preparado }: Vista): number {
  const nombre = sinMarcas(detalle.glosa);
  const funcion = antes.marcos.at(-1)?.funcion ?? -1;
  const capturas = preparado.comprobado.nombres.funciones.get(funcion)?.capturas ?? [];
  return Math.max(
    0,
    capturas.findIndex((captura) => captura.nombre === nombre),
  );
}

function alNacer(vista: Vista): Hecho | null {
  const nueva = recienNacida(vista);
  return nueva === null
    ? null
    : { tipo: 'nace', nombre: nueva.variable.nombre, ranura: nueva.lugar, valor: nueva.valor };
}

function alSalir(vista: Vista): Hecho | null {
  const muda = mudadas(vista);
  return muda.length === 0 ? null : { tipo: 'sale', muda };
}

/** Lo que se cuenta de cada instrucción. De las que no están solo importa si dejan una variable nueva. */
const LO_QUE_CUENTA: Readonly<Partial<Record<Vista['detalle']['nombre'], (vista: Vista) => Hecho | null>>> = {
  LLAMA: (vista) => (vista.ahora.marcos.length > vista.antes.marcos.length ? alLlamar(vista) : null),
  DEVUELVE: alVolver,
  CLAUSURA: alCrear,
  // El contador de un `para` lo cambia el propio bucle, y el programa no lo ve.
  LOCAL_GUARDA: (vista) =>
    vista.preparado.nodo(vista.detalle.nodo).clase === 'asignacion' ? alCambiar(vista, null) : null,
  CAPTURA_GUARDA: (vista) => alCambiar(vista, capturaDe(vista)),
  CIERRA_CAPTURA: alSalir,
  NATIVA: (vista) =>
    vista.ahora.salida.length > vista.antes.salida.length
      ? { tipo: 'escribe', texto: vista.ahora.salida.at(-1) ?? '' }
      : alNacer(vista),
};

/** Lo que merece un paso de lo que acaba de hacer la máquina, o `null` si se puede seguir. */
const loVisto = (vista: Vista): Hecho | null => (LO_QUE_CUENTA[vista.detalle.nombre] ?? alNacer)(vista);

function nombresTras({ ahora, nombres }: Vista, hecho: Hecho | null): readonly string[] {
  if (hecho?.tipo !== 'crea') return nombres;
  const nuevos = hecho.lleva.filter(({ como }) => como === 'nuevo');
  return ahora.celdas.map(
    (_, enlace) => nombres[enlace] ?? nuevos.find((una) => una.enlace === enlace)?.nombre ?? '',
  );
}

/** Se para en el siguiente momento que merece la pena mirar. */
export function darPaso(estado: Estado): { readonly estado: Estado; readonly hecho: Hecho | null } {
  if (estado.acabado) return { estado, hecho: null };
  const preparado = programaDe(estado);
  const { nombres } = estado;
  const leidas: Enlazada[] = [];
  let { ejecucion } = estado;
  while (motorDeMaquina.siguiente(ejecucion) !== null) {
    const antes = ejecucion.nucleo;
    const { estado: despues, sucesos } = motorDeMaquina.reducir(ejecucion, 'paso');
    ejecucion = despues;
    for (const suceso of sucesos) {
      if (suceso.tipo === 'falla') {
        const { clase, sitio } = suceso.fallo;
        const { mensaje } = EXPLICACION_DE_FALLO[clase];
        return {
          estado: { ...estado, ejecucion, linea: sitio.linea, acabado: true },
          hecho: { tipo: 'falla', linea: sitio.linea, porque: mensaje },
        };
      }
      if (suceso.tipo !== 'paso') continue;
      const { detalle } = suceso;
      const vista = { antes, ahora: despues.nucleo, detalle, preparado, nombres, leidas };
      if (detalle.nombre === 'CAPTURA_CARGA') {
        const enlace = antes.marcos.at(-1)?.capturas[capturaDe(vista)] ?? 0;
        if (leidas.every((leida) => leida.enlace !== enlace))
          leidas.push({ nombre: nombres[enlace] ?? '', enlace });
      }
      const hecho = loVisto(vista);
      if (hecho === null) continue;
      const acabado = hecho.tipo === 'vuelve' && hecho.acaba;
      return {
        estado: { ejecucion, linea: detalle.sitio.linea, nombres: nombresTras(vista, hecho), acabado },
        hecho,
      };
    }
  }
  return { estado: { ...estado, ejecucion, acabado: true }, hecho: null };
}

/** Se para al entrar en `principal`, con lo de fuera ya calculado. */
export function arrancar(fuente: string): Estado {
  let ejecucion = motorDeMaquina.iniciar({ fuente, condiciones: POCO });
  while (motorDeMaquina.siguiente(ejecucion) !== null && ejecucion.fallo === null) {
    const { estado, sucesos } = motorDeMaquina.reducir(ejecucion, 'paso');
    ejecucion = estado;
    if (sucesos.some((suceso) => suceso.tipo === 'llama' && suceso.nombre === 'principal'))
      return { ejecucion, linea: null, nombres: [], acabado: false };
  }
  return { ejecucion, linea: null, nombres: [], acabado: true };
}
