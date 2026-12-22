/** La máquina, con el contrato de los laboratorios: qué puede hacer el lector y qué pasa entonces. */
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { ampliar, arrancar, dar, type Maquina, type Objeto, type SucesoDeMaquina } from './maquina.ts';
import { examinar, piezas, repartoDe, type Mirada } from './piezas.ts';
import {
  BLOQUES,
  BYTES,
  programaDeOrdenes,
  programaElegido,
  PROGRAMAS,
  type Eleccion,
  type NombreDeBloque,
  type Orden,
  type ProgramaFijo,
  type Zona,
} from './programas.ts';
import { contar, narrar, type Suceso } from './sucesos.ts';

export type Configuracion =
  | { readonly clase: 'programa'; readonly programa: ProgramaFijo }
  /** El lector escribe el programa sobre la marcha: pide tres bloques y los devuelve. */
  | { readonly clase: 'parentesis'; readonly zona: Zona }
  | ({ readonly clase: 'libre' } & Eleccion);

/** Lo que el lector ha pedido y devuelto. Con ello se escribe el programa. */
interface Pedidos {
  readonly zona: Zona;
  readonly ordenes: readonly Orden[];
  readonly acabado: boolean;
}

export interface Estado {
  readonly maquina: Maquina;
  readonly pedidos: Pedidos | null;
}

export type Accion = { readonly tipo: 'paso' } | Orden | { readonly tipo: 'acaba' };

const PASO: Accion = { tipo: 'paso' };

const mirada = ({ maquina, pedidos }: Estado): Mirada => ({ maquina, conMemoria: pedidos !== null });

/** Da pasos hasta que la máquina espere otra orden o termine. */
function hastaQueEspere(maquina: Maquina): readonly [Maquina, readonly SucesoDeMaquina[]] {
  const sucesos: SucesoDeMaquina[] = [];
  let actual = maquina;
  for (let paso = dar(actual); paso !== null; paso = dar(actual)) {
    actual = paso.maquina;
    sucesos.push(...paso.sucesos);
  }
  return [actual, sucesos];
}

/** Los que están pedidos ahora, en el orden en que se pidieron. */
const vivos = ({ ordenes }: Pedidos): readonly NombreDeBloque[] =>
  BLOQUES.filter((cual) => ordenes.findLast(({ bloque }) => bloque === cual)?.tipo === 'pide');

const porPedir = ({ ordenes }: Pedidos): NombreDeBloque | undefined =>
  BLOQUES.find((cual) => !ordenes.some(({ bloque }) => bloque === cual));

/** Lo pedido hasta ahora, si el programa espera a que el lector escriba algo más. */
const enEspera = ({ maquina, pedidos }: Estado): Pedidos | null =>
  maquina.final === null && dar(maquina) === null ? pedidos : null;

/** En la pila solo se puede cerrar el último bloque que se abrió. La memoria dinámica se devuelve en cualquier orden. */
function ordenesPosibles(pedidos: Pedidos): readonly Accion[] {
  const [siguiente, ahora] = [porPedir(pedidos), vivos(pedidos)];
  const enLaPila = pedidos.zona === 'pila';
  const sePuedeAcabar = enLaPila ? ahora.length === 0 : true;
  return [
    ...(siguiente === undefined ? [] : [{ tipo: 'pide', bloque: siguiente } as const]),
    ...(enLaPila ? ahora.slice(-1) : ahora).map((bloque) => ({ tipo: 'devuelve', bloque }) as const),
    ...(sePuedeAcabar && pedidos.ordenes.length > 0 ? [{ tipo: 'acaba' } as const] : []),
  ];
}

function alternativas(estado: Estado): readonly Accion[] {
  if (estado.maquina.final !== null) return [];
  const pedidos = enEspera(estado);
  return pedidos === null ? [PASO] : ordenesPosibles(pedidos);
}

/** Pide dos, devuelve uno, pide el tercero y devuelve el resto: así se ve si queda un hueco y si se aprovecha. */
function siguiente(estado: Estado): Accion | null {
  if (estado.maquina.final !== null) return null;
  const pedidos = enEspera(estado);
  if (pedidos === null) return PASO;
  const [otro, ahora] = [porPedir(pedidos), vivos(pedidos)];
  const queSeDevuelve = pedidos.zona === 'pila' ? ahora.at(-1) : ahora[0];
  if (otro !== undefined && ahora.length < 2) return { tipo: 'pide', bloque: otro };
  return queSeDevuelve === undefined ? { tipo: 'acaba' } : { tipo: 'devuelve', bloque: queSeDevuelve };
}

const esLaMisma = (una: Accion, otra: Accion): boolean =>
  una.tipo === otra.tipo && ('bloque' in una ? una.bloque : null) === ('bloque' in otra ? otra.bloque : null);

/** Lo que cuenta cada suceso solo nombra las piezas que han cambiado de verdad. */
function llegar(
  antes: Estado,
  maquina: Maquina,
  sucesos: readonly SucesoDeMaquina[],
): Transicion<Estado, Suceso> {
  const estado = { ...antes, maquina };
  const haCambiadoLa = (id: string): boolean =>
    haCambiado(examinar(mirada(antes), id), examinar(mirada(estado), id));
  return {
    estado,
    sucesos: contar(maquina, sucesos).map((suceso) => ({
      ...suceso,
      piezas: suceso.piezas.filter(haCambiadoLa),
    })),
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { maquina } = estado;
  if (!alternativas(estado).some((posible) => esLaMisma(posible, accion))) {
    const porque =
      maquina.final !== null
        ? 'acabado'
        : enEspera(estado) === null || accion.tipo === 'paso'
          ? 'espera'
          : 'orden';
    return { estado, sucesos: [{ tipo: 'no-procede', porque, piezas: [] }] };
  }
  const { pedidos } = estado;
  if (accion.tipo === 'paso' || pedidos === null) {
    const paso = dar(maquina);
    return llegar(estado, paso?.maquina ?? maquina, paso?.sucesos ?? []);
  }
  const nuevos: Pedidos =
    accion.tipo === 'acaba'
      ? { ...pedidos, acabado: true }
      : { ...pedidos, ordenes: [...pedidos.ordenes, { tipo: accion.tipo, bloque: accion.bloque }] };
  const ampliada = ampliar(maquina, programaDeOrdenes(nuevos.zona, nuevos.ordenes, nuevos.acabado));
  const [siguienteMaquina, sucesos] = hastaQueEspere(ampliada);
  return llegar({ ...estado, pedidos: nuevos }, siguienteMaquina, sucesos);
}

function describirPaso(maquina: Maquina): string {
  const columna = dar(maquina)?.maquina.columnas.at(-1);
  if (columna === undefined) return 'No queda nada por ejecutar';
  if (columna.linea === null) return 'El programa termina';
  return `La ejecución ${columna.clase === 'vuelta' ? 'vuelve' : 'pasa'} a la línea ${columna.linea}`;
}

function describir(accion: Accion, { maquina, pedidos }: Estado): string {
  if (accion.tipo === 'paso') return describirPaso(maquina);
  if (accion.tipo === 'acaba') return 'Se cierra `main`';
  const cual = `\`${accion.bloque}\``;
  if (pedidos?.zona === 'pila')
    return accion.tipo === 'pide'
      ? `Se abre un bloque con ${cual}, de ${BYTES[accion.bloque]} bytes`
      : `Se cierra el bloque de ${cual}`;
  return accion.tipo === 'pide' ? `Se piden ${BYTES[accion.bloque]} bytes para ${cual}` : `Se libera ${cual}`;
}

function iniciar(configuracion: Configuracion): Estado {
  if (configuracion.clase === 'programa')
    return { maquina: arrancar(PROGRAMAS[configuracion.programa]), pedidos: null };
  if (configuracion.clase === 'libre')
    return { maquina: arrancar(programaElegido(configuracion)), pedidos: null };
  const pedidos: Pedidos = { zona: configuracion.zona, ordenes: [], acabado: false };
  return { maquina: arrancar(programaDeOrdenes(pedidos.zona, [], false)), pedidos };
}

const dentro = (dentroDe: Objeto['sitio'], intervalo: Objeto['sitio']): boolean =>
  intervalo.desde >= dentroDe.desde &&
  (dentroDe.hasta === null || (intervalo.hasta !== null && intervalo.hasta <= dentroDe.hasta));

/** Dos intervalos se cruzan si uno empieza dentro del otro y acaba fuera. */
function seCruzan(uno: Objeto['sitio'], otro: Objeto['sitio']): boolean {
  const separados =
    (uno.hasta !== null && uno.hasta <= otro.desde) || (otro.hasta !== null && otro.hasta <= uno.desde);
  return !separados && !dentro(uno, otro) && !dentro(otro, uno);
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-texto-y-tiempo',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar,
  piezas: (estado) => piezas(mirada(estado)),
  examinar: (estado, id) => examinar(mirada(estado), id),
  invariantes: [
    {
      nombre: 'nada vive fuera del tiempo en que tiene sitio',
      seCumple: ({ maquina }) =>
        maquina.objetos.every(({ sitio, vida }) => vida === null || dentro(sitio, vida)),
    },
    {
      nombre: 'los sitios de las variables automáticas encajan como paréntesis',
      seCumple: ({ maquina }) => {
        const automaticas = maquina.objetos.filter(({ duracion }) => duracion === 'automatica');
        return automaticas.every((una) => !automaticas.some((otra) => seCruzan(una.sitio, otra.sitio)));
      },
    },
    {
      nombre: 'dos bloques que existen a la vez no comparten ningún byte',
      seCumple: ({ maquina }) => {
        const { trozos } = repartoDe(maquina);
        return trozos.every((trozo, lugar) => {
          const encima = trozos[lugar + 1];
          return encima === undefined || trozo.desde + trozo.bytes <= encima.desde;
        });
      },
    },
  ],
};
