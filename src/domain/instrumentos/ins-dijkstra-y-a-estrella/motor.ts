import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cerrar, colaDe, empezar, haLlegado, tiemposDeVerdad } from './busqueda.ts';
import type { Busqueda, EnCola } from './busqueda.ts';
import { ESQUINAS, LLEGADA, MINIMO, SALIDA } from './ciudad.ts';
import type { Esquina } from './ciudad.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';

export type Accion =
  | { readonly tipo: 'cerrar' }
  /** Corta una esquina o, si ya lo estaba, la abre. */
  | { readonly tipo: 'cortar'; readonly esquina: Esquina };

export interface Configuracion {
  readonly porCalle: number;
  readonly cortadas: readonly Esquina[];
}

export type Estado = Busqueda;

export type Hecho =
  | {
      readonly tipo: 'cierra';
      readonly sale: EnCola;
      readonly porCalle: number;
      readonly mejoran: number;
      /** Si con esta se acaba, cuántas se han cerrado y si se ha llegado. */
      readonly fin: { readonly cerradas: number; readonly llega: boolean } | null;
    }
  | { readonly tipo: 'corta' | 'abre' }
  | { readonly tipo: 'no-se-corta' }
  | { readonly tipo: 'acabada' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

const loQueCambia = (antes: Estado, ahora: Estado): readonly string[] =>
  piezas().filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function alCerrar(estado: Estado): Transicion<Estado, Suceso> {
  const cierre = cerrar(estado);
  if (cierre === null) return { estado, sucesos: [{ tipo: 'acabada', piezas: [] }] };
  const { busqueda, sale, mejoran } = cierre;
  const seAcaba = haLlegado(busqueda) || colaDe(busqueda).length === 0;
  return {
    estado: busqueda,
    sucesos: [
      {
        ...{ tipo: 'cierra', sale, porCalle: estado.porCalle, mejoran: mejoran.length },
        fin: seAcaba ? { cerradas: busqueda.cerradas.length, llega: haLlegado(busqueda) } : null,
        piezas: loQueCambia(estado, busqueda),
      },
    ],
  };
}

/** Cambiar la ciudad obliga a empezar otra vez, porque lo cerrado se cerró con las calles de antes. */
function alCortar(estado: Estado, esquina: Esquina): Transicion<Estado, Suceso> {
  const { porCalle, cortadas } = estado;
  const seCorta =
    Number.isInteger(esquina) && esquina >= 0 && esquina < ESQUINAS && ![SALIDA, LLEGADA].includes(esquina);
  if (!seCorta) return { estado, sucesos: [{ tipo: 'no-se-corta', piezas: [] }] };
  const estaba = cortadas.includes(esquina);
  const ahora = empezar(
    porCalle,
    estaba ? cortadas.filter((una) => una !== esquina) : [...cortadas, esquina],
  );
  return {
    estado: ahora,
    sucesos: [{ tipo: estaba ? 'abre' : 'corta', piezas: loQueCambia(estado, ahora) }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-dijkstra-y-a-estrella',
  iniciar: ({ porCalle, cortadas }) => empezar(porCalle, cortadas),
  reducir: (estado, accion) =>
    accion.tipo === 'cerrar' ? alCerrar(estado) : alCortar(estado, accion.esquina),
  siguiente: (estado) => (haLlegado(estado) || colaDe(estado).length === 0 ? null : { tipo: 'cerrar' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'a una esquina cerrada no se llega antes por ningún otro camino',
      seCumple: ({ cerradas, lleva, cortadas }) => {
        const deVerdad = tiemposDeVerdad(cortadas);
        return cerradas.every((esquina) => lleva[esquina] === deVerdad[esquina]);
      },
      // La pista no se pasa si promete, por calle, como mucho lo que tarda la más rápida que puede haber.
      exigible: ({ porCalle }) => porCalle <= MINIMO,
    },
    {
      nombre: 'ninguna esquina se cierra dos veces ni está cortada',
      seCumple: ({ cerradas, cortadas }) =>
        new Set(cerradas).size === cerradas.length && !cerradas.some((una) => cortadas.includes(una)),
    },
  ],
};
