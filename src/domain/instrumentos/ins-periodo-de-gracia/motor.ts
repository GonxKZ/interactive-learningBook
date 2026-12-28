import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { elSiguiente, porAcabar, seHanRetirado } from './espera.ts';
import type { Manera, Momento } from './espera.ts';
import { estabaEn, haAcabado, lecturasDe } from './lecturas.ts';
import type { Lectura, NombreDeDibujo } from './lecturas.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';

export interface Accion {
  readonly tipo: 'avanza';
}

export interface Configuracion {
  readonly dibujo: NombreDeDibujo;
  /** En qué instante se cambian los precios. */
  readonly retirado: number;
  readonly manera: Manera;
}

export interface Estado extends Configuracion, Momento {
  /** Cuándo se liberaron los precios viejos. */
  readonly liberado: number | null;
}

export type Hecho =
  | {
      readonly tipo: 'entran';
      readonly quienes: readonly string[];
      readonly instante: number;
      readonly nuevos: boolean;
    }
  | { readonly tipo: 'retira'; readonly instante: number; readonly dentro: readonly string[] }
  | {
      readonly tipo: 'salen';
      readonly quienes: readonly string[];
      readonly instante: number;
      /** A quién se espera todavía después de salir. `null` si a estas lecturas no se las esperaba. */
      readonly faltan: readonly string[] | null;
    }
  | { readonly tipo: 'libera'; readonly instante: number; readonly manera: Manera }
  | { readonly tipo: 'acabado' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

interface Ocurrido {
  readonly hecho: Hecho;
  readonly suyas: readonly string[];
}

const nombres = (lecturas: readonly Lectura[]): readonly string[] => lecturas.map(({ quien }) => quien);
const ids = (lecturas: readonly Lectura[]): readonly string[] => lecturas.map(({ id }) => id);

/** Lo que ocurre al llegar a un instante. Primero entran, después se cambian los precios y al final salen. */
function alLlegar(estado: Estado, ahora: Estado): readonly Ocurrido[] {
  const { lecturas, retirado, manera, ahora: instante } = ahora;
  const entran = lecturas.filter(({ desde }) => desde === instante);
  const estaban = lecturas.filter((lectura) => estabaEn(lectura, retirado));
  const salen = lecturas.filter(({ hasta }) => hasta === instante);
  const seLosEsperaba =
    seHanRetirado(ahora) &&
    estado.liberado === null &&
    (manera === 'nadie-dentro' || salen.some((lectura) => estaban.includes(lectura)));
  const ocurridos: readonly (Ocurrido | null)[] = [
    entran.length === 0
      ? null
      : {
          hecho: { tipo: 'entran', quienes: nombres(entran), instante, nuevos: instante > retirado },
          suyas: ids(entran),
        },
    instante === retirado
      ? {
          hecho: { tipo: 'retira', instante, dentro: nombres(estaban) },
          suyas: ['viejos', 'nuevos', ...ids(estaban)],
        }
      : null,
    salen.length === 0
      ? null
      : {
          hecho: {
            tipo: 'salen',
            quienes: nombres(salen),
            instante,
            faltan: seLosEsperaba ? nombres(porAcabar(ahora)) : null,
          },
          suyas: [...ids(salen), 'viejos'],
        },
    ahora.liberado === null || estado.liberado !== null
      ? null
      : { hecho: { tipo: 'libera', instante, manera }, suyas: ['viejos'] },
  ];
  return ocurridos.filter((uno) => uno !== null);
}

function reducir(estado: Estado): Transicion<Estado, Suceso> {
  const instante = elSiguiente(estado);
  if (instante === null) return { estado, sucesos: [{ tipo: 'acabado', piezas: [] }] };
  const llegado: Estado = { ...estado, ahora: instante };
  const seLibera = estado.liberado === null && seHanRetirado(llegado) && porAcabar(llegado).length === 0;
  const ahora: Estado = seLibera ? { ...llegado, liberado: instante } : llegado;
  const cambian = new Set(
    piezas(estado).filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id))),
  );
  return {
    estado: ahora,
    sucesos: alLlegar(estado, ahora).map(({ hecho, suyas }): Suceso => ({
      ...hecho,
      piezas: suyas.filter((id) => cambian.has(id)),
    })),
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-periodo-de-gracia',
  iniciar: ({ dibujo, retirado, manera }) => ({
    ...{ dibujo, retirado, manera },
    ...{ lecturas: lecturasDe(dibujo), ahora: 0, liberado: null },
  }),
  reducir,
  siguiente: (estado) => (elSiguiente(estado) === null ? null : { tipo: 'avanza' }),
  describir,
  reloj: { momento: ({ ahora }) => ahora, describir: (momento) => `instante ${momento}` },
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'cuando se liberan, nadie que pudiera tenerlos sigue dentro',
      seCumple: ({ lecturas, retirado, ahora, liberado }) =>
        liberado === null ||
        !lecturas.some((lectura) => estabaEn(lectura, retirado) && !haAcabado(lectura, ahora)),
    },
    {
      nombre: 'se liberan en cuanto salen los que estaban, aunque hayan entrado otros',
      seCumple: (estado) =>
        !seHanRetirado(estado) ||
        estado.liberado !== null ||
        porAcabar({ ...estado, manera: 'los-que-estaban' }).length > 0,
      exigible: ({ manera }) => manera === 'los-que-estaban',
    },
  ],
};
