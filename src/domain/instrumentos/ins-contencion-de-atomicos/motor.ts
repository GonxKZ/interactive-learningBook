/** Se prueba con más y con menos contadores, seguidos o separados, y lo que ha tardado cada prueba queda apuntado. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { L2, LANZAR, lineasPorWarp, MEDIDAS, ocupan, queToca, SUMAS, ULTIMA } from './medidas.ts';
import type { Sitio } from './medidas.ts';

export interface Configuracion {
  readonly sitio: Sitio;
}

export interface Estado {
  readonly sitio: Sitio;
  /** La medida que se está mirando, o `null` si no se ha hecho ninguna. */
  readonly cual: number | null;
  /** Las que se han hecho de cada manera, de menos a más contadores. */
  readonly hechas: Readonly<Record<Sitio, readonly number[]>>;
}

export type Accion =
  | { readonly tipo: 'seguir' }
  | { readonly tipo: 'medir'; readonly cual: number }
  | { readonly tipo: 'poner'; readonly sitio: Sitio };

export type Suceso =
  | {
      readonly tipo: 'mide';
      readonly contadores: number;
      readonly sitio: Sitio;
      readonly ms: number;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'no-se-puede' }
  | { readonly tipo: 'acabado' };

export const contadoresDe = ({ cual }: Estado): number =>
  cual === null ? 0 : (MEDIDAS[cual]?.contadores ?? 0);
export const tarda = ({ cual, sitio }: Estado): number => (cual === null ? 0 : (MEDIDAS[cual]?.[sitio] ?? 0));

export const enContadores = (cuantos: number): string =>
  cuantos === 1 ? 'un contador' : `${numeroEscrito(cuantos)} contadores`;
const COMO = { juntos: 'seguidos', separados: 'uno por línea' } as const;
const UNIDADES = [
  { mide: 2 ** 20, nombre: 'MiB' },
  { mide: 2 ** 10, nombre: 'KiB' },
] as const;
export function bytesEscritos(bytes: number): string {
  const unidad = UNIDADES.find(({ mide }) => bytes >= mide);
  return unidad === undefined
    ? `${String(bytes)} bytes`
    : `${numeroEscrito(bytes / unidad.mide)} ${unidad.nombre}`;
}
/** «67 millones de sumas», y de un millón para abajo, «64 sumas». */
export const sumasEscritas = (sumas: number): string =>
  sumas >= 1e6
    ? `${numeroEscrito(Math.round(sumas / 1e6))} millones de sumas`
    : `${numeroEscrito(Math.round(sumas))} sumas`;

/** Lo que tarda se dibuja en la gráfica, y hasta la primera prueba no hay nada que poner. */
const piezas = ({ cual }: Estado): readonly IdPieza[] => [
  'warp',
  'cola',
  'ocupan',
  ...(cual === null ? [] : ['tarda']),
];

function decir(estado: Estado, id: IdPieza): Pick<PiezaViva, 'nombre' | 'valor' | 'explicacion'> | null {
  const { sitio, cual } = estado;
  const contadores = contadoresDe(estado);
  const nada = cual === null;
  const [lineas, bytes] = [lineasPorWarp(contadores, sitio), ocupan(contadores, sitio)];
  switch (id) {
    case 'warp':
      return {
        nombre: 'Lo que pide un warp',
        valor: nada ? 'nada todavía' : lineas === 1 ? 'una línea' : `${String(lineas)} líneas`,
        explicacion: nada
          ? 'Falta elegir cuántos contadores hay.'
          : `Sus 32 carriles van a ${enContadores(queToca(contadores))}. ${
              lineas === 1
                ? 'Están todos en los mismos 128 bytes, y basta con un viaje.'
                : 'Cada uno está en su línea, y hay que hacer un viaje por cada una.'
            }`,
      };
    case 'cola':
      return {
        nombre: 'Lo que le toca a cada contador',
        valor: nada ? 'nada todavía' : sumasEscritas(SUMAS / contadores),
        explicacion: 'Las que van al mismo se hacen de una en una, las haya pedido quien las haya pedido.',
      };
    case 'ocupan':
      return {
        nombre: 'Lo que ocupan los contadores',
        valor: nada ? 'nada todavía' : bytesEscritos(bytes),
        explicacion:
          bytes > L2
            ? 'No caben en la L2, que mide 32 MiB, y muchos hay que ir a buscarlos a la memoria de la tarjeta.'
            : 'Caben en la L2, que es donde se hacen las sumas.',
      };
    case 'tarda':
      return {
        nombre: 'Lo que tarda el kernel',
        valor: nada ? 'sin medir' : `${numeroEscrito(tarda(estado))} ms`,
        explicacion: nada
          ? 'Se apunta al hacer la primera prueba.'
          : tarda(estado) <= LANZAR
            ? 'Es lo que tarda en lanzarse aunque no sume nada. La cola ya no se nota.'
            : `Lanzarlo sin sumar nada son ${numeroEscrito(LANZAR)}. El resto es esperar turno o ir a por líneas.`,
      };
    default:
      return null;
  }
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (!piezas(estado).includes(id)) return null;
  const dicho = decir(estado, id);
  return dicho === null ? null : { id, padre: null, partes: [], relaciones: [], ...dicho };
}

const apuntar = (hechas: readonly number[], cual: number): readonly number[] =>
  [...new Set([...hechas, cual])].toSorted((a, b) => a - b);

/** Lo que se va a mirar con una acción, o `null` si no hay más. */
function loSiguiente({ sitio, cual }: Estado, accion: Accion): readonly [Sitio, number] | null {
  if (accion.tipo === 'poner') return cual === null ? null : [accion.sitio, cual];
  const otra = accion.tipo === 'medir' ? accion.cual : (cual ?? -1) + 1;
  return otra >= 0 && otra <= ULTIMA && Number.isInteger(otra) ? [sitio, otra] : null;
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'mide':
      return `Con ${enContadores(suceso.contadores)}${suceso.contadores === 1 ? '' : `, ${COMO[suceso.sitio]},`} tarda ${numeroEscrito(suceso.ms)} milisegundos.`;
    case 'no-se-puede':
      return 'Esa prueba no se ha hecho.';
    case 'acabado':
      return 'No se ha medido con más de un millón.';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-contencion-de-atomicos',
  iniciar: ({ sitio }) => ({ sitio, cual: null, hechas: { juntos: [], separados: [] } }),
  reducir: (antes, accion) => {
    const siguiente = loSiguiente(antes, accion);
    if (siguiente === null)
      return { estado: antes, sucesos: [{ tipo: accion.tipo === 'seguir' ? 'acabado' : 'no-se-puede' }] };
    const [sitio, cual] = siguiente;
    const estado: Estado = {
      sitio,
      cual,
      hechas: { ...antes.hechas, [sitio]: apuntar(antes.hechas[sitio], cual) },
    };
    return {
      estado,
      sucesos: [
        {
          tipo: 'mide',
          contadores: contadoresDe(estado),
          sitio,
          ms: tarda(estado),
          piezas: piezas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id))),
        },
      ],
    };
  },
  siguiente: ({ cual }) => (cual === ULTIMA ? null : { tipo: 'seguir' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'poner')
      return accion.sitio === 'juntos' ? 'Ponerlos seguidos' : 'Ponerlos uno por línea';
    const siguiente = loSiguiente(estado, accion);
    return siguiente === null
      ? 'Ya ha acabado'
      : `Con ${enContadores(MEDIDAS[siguiente[1]]?.contadores ?? 0)}`;
  },
  narrar: (suceso) => ({ texto: narrar(suceso), ...('piezas' in suceso && { piezas: suceso.piezas }) }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'lo que se está mirando está apuntado, y nada dos veces',
      seCumple: ({ sitio, cual, hechas }) =>
        (cual === null || hechas[sitio].includes(cual)) &&
        Object.values(hechas).every((suyas) => new Set(suyas).size === suyas.length),
    },
  ],
};
