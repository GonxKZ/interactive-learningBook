import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { aLosQueSeLlega, cabenPorElCorte, caminosDe, llegan, llenar } from './flujo.ts';
import type { Camino, ConAgua } from './flujo.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';
import { redDe } from './red.ts';
import type { IdRed } from './red.ts';

export interface Configuracion {
  readonly red: IdRed;
  /** Los litros que caben en cada tubo. */
  readonly caben: readonly number[];
  /** Si nadie elige, qué camino se coge de los que quedan. */
  readonly elige: 'el-mas-corto' | 'el-mas-largo';
}

export interface Estado extends Configuracion {
  readonly llevan: readonly number[];
  readonly caminos: number;
  /** El último que se ha llenado. */
  readonly ultimo: Camino | null;
  /** Los nudos a los que se llega desde el origen, cuando ya se ha mirado. */
  readonly lado: readonly string[] | null;
}

export type Accion =
  /** Por los nudos de ese camino, separados por guiones. */
  { readonly tipo: 'llenar'; readonly por: string } | { readonly tipo: 'mirar-hasta-donde' };

export type Hecho =
  | {
      readonly tipo: 'llena';
      readonly red: IdRed;
      readonly camino: Camino;
      readonly llegan: number;
    }
  | {
      readonly tipo: 'corta';
      readonly red: IdRed;
      readonly lado: readonly string[];
      readonly caben: number;
    }
  | { readonly tipo: 'no-cabe' }
  | { readonly tipo: 'aun-quedan' }
  | { readonly tipo: 'acabado' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

export const conAgua = ({ red, caben, llevan }: Pick<Estado, 'red' | 'caben' | 'llevan'>): ConAgua => ({
  red: redDe(red),
  caben,
  llevan,
});

export const claveDe = ({ nudos }: Pick<Camino, 'nudos'>): string => nudos.join('-');

const loQueCambia = (antes: Estado, ahora: Estado): readonly string[] =>
  piezas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const no = (tipo: 'no-cabe' | 'aun-quedan' | 'acabado'): Transicion<Estado, Suceso> => ({
    estado,
    sucesos: [{ tipo, piezas: [] }],
  });
  if (estado.lado !== null) return no('acabado');
  const agua = conAgua(estado);
  if (accion.tipo === 'mirar-hasta-donde') {
    if (caminosDe(agua).length > 0) return no('aun-quedan');
    const lado = aLosQueSeLlega(agua);
    const ahora: Estado = { ...estado, lado };
    return {
      estado: ahora,
      sucesos: [
        {
          ...{ tipo: 'corta', red: estado.red, lado, caben: cabenPorElCorte(agua, lado) },
          piezas: loQueCambia(estado, ahora),
        },
      ],
    };
  }
  const camino = caminosDe(agua).find((uno) => claveDe(uno) === accion.por);
  if (camino === undefined) return no('no-cabe');
  const ahora: Estado = {
    ...estado,
    llevan: llenar(agua, camino),
    caminos: estado.caminos + 1,
    ultimo: camino,
  };
  return {
    estado: ahora,
    sucesos: [
      {
        ...{ tipo: 'llena', red: estado.red, camino, llegan: llegan(conAgua(ahora)) },
        piezas: loQueCambia(estado, ahora),
      },
    ],
  };
}

function alternativas(estado: Estado): readonly Accion[] {
  if (estado.lado !== null) return [];
  const caminos = caminosDe(conAgua(estado));
  return caminos.length === 0
    ? [{ tipo: 'mirar-hasta-donde' }]
    : caminos.map((camino) => ({ tipo: 'llenar', por: claveDe(camino) }));
}

/** El primero de los más cortos, o el primero de los más largos, como en los programas del capítulo. */
function siguiente(estado: Estado): Accion | null {
  const [primera] = alternativas(estado);
  if (primera?.tipo !== 'llenar' || estado.elige === 'el-mas-corto') return primera ?? null;
  const caminos = caminosDe(conAgua(estado));
  const largo = Math.max(...caminos.map(({ pasos }) => pasos.length));
  const suyo = caminos.find(({ pasos }) => pasos.length === largo);
  return suyo === undefined ? primera : { tipo: 'llenar', por: claveDe(suyo) };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-flujo-y-corte',
  iniciar: (configuracion) => ({
    ...configuracion,
    llevan: configuracion.caben.map(() => 0),
    ...{ caminos: 0, ultimo: null, lado: null },
  }),
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'por ningún tubo pasa más de lo que cabe, ni menos que nada',
      seCumple: ({ caben, llevan }) =>
        llevan.every((lleva, tubo) => lleva >= 0 && lleva <= (caben[tubo] ?? 0)),
    },
    {
      nombre: 'en los nudos de en medio sale lo mismo que entra',
      seCumple: ({ red, llevan }) => {
        const { nudos, tubos } = redDe(red);
        return nudos.slice(1, -1).every((nudo) => {
          const balance = tubos.reduce<number>(
            (suma, { de, a }, tubo) =>
              suma + (Number(a === nudo) - Number(de === nudo)) * (llevan[tubo] ?? 0),
            0,
          );
          return balance === 0;
        });
      },
    },
    {
      nombre: 'cuando ya no quedan caminos, llega lo mismo que cabe por el corte',
      seCumple: (estado) =>
        estado.lado === null || cabenPorElCorte(conAgua(estado), estado.lado) === llegan(conAgua(estado)),
    },
  ],
};
