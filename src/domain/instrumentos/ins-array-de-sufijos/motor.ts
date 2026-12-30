import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { arrayDeSufijos, comparar } from './finales.ts';
import type { Orden } from './finales.ts';
import { anotar, laDeEnMedio, porMirar } from './filas.ts';
import type { Fase, LoQueSeSabe } from './filas.ts';
import { describir, narrar } from './palabras.ts';
import { deFinal, examinar, piezas } from './piezas.ts';

export interface Accion {
  readonly tipo: 'mirar';
}

export interface Configuracion {
  readonly texto: string;
  readonly patron: string;
}

export interface Estado extends Configuracion, LoQueSeSabe {
  readonly sa: readonly number[];
  /** Las filas en las que se ha caído. */
  readonly miradas: readonly number[];
  readonly letras: number;
}

interface Mirada {
  readonly fase: Fase;
  readonly fila: number;
  readonly final: string;
  readonly patron: string;
  readonly orden: Orden;
  readonly letras: number;
}

export type Hecho =
  | ({ readonly tipo: 'mira' } & Mirada)
  | { readonly tipo: 'encuentra'; readonly patron: string; readonly sitios: readonly number[] }
  | { readonly tipo: 'acabado' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

const elFinal = ({ texto, sa }: Estado, fila: number): string => texto.slice(sa[fila] ?? texto.length);

/** Las filas que empiezan por el patrón, cuando ya no falta ninguna por mirar. */
export const encontradas = ({ sa, dentro }: Estado): readonly number[] =>
  dentro === null ? [] : sa.slice(dentro.desde, dentro.hasta);

function reducir(estado: Estado): Transicion<Estado, Suceso> {
  const tramo = porMirar(estado);
  if (tramo === null) return { estado, sucesos: [{ tipo: 'acabado', piezas: [] }] };
  const { patron, sa } = estado;
  const fila = laDeEnMedio(tramo);
  const final = elFinal(estado, fila);
  const { orden, letras } = comparar(final, patron);
  const ahora: Estado = {
    ...estado,
    ...anotar(estado, fila, orden),
    miradas: [...estado.miradas, fila],
    letras: estado.letras + letras,
  };
  const acaba = porMirar(ahora) === null;
  const cambian = piezas(estado).filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id)));
  const mira: Suceso = {
    ...{ tipo: 'mira', fase: tramo.fase, fila, final, patron, orden, letras },
    piezas: [...new Set([deFinal(sa[fila] ?? 0), ...cambian])],
  };
  if (!acaba) return { estado: ahora, sucesos: [mira] };
  const sitios = encontradas(ahora);
  return {
    estado: ahora,
    sucesos: [mira, { tipo: 'encuentra', patron, sitios, piezas: ['patron', ...sitios.map(deFinal)] }],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-array-de-sufijos',
  iniciar: ({ texto, patron }) => ({
    ...{ texto, patron, sa: arrayDeSufijos(texto) },
    ...{ antes: 0, despues: texto.length, dentro: null, miradas: [], letras: 0 },
  }),
  reducir,
  siguiente: (estado) => (porMirar(estado) === null ? null : { tipo: 'mirar' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'lo que se da por descartado no empieza por el patrón',
      seCumple: ({ texto, patron, sa, antes, despues }) =>
        [...sa.slice(0, antes), ...sa.slice(despues)].every((sitio) => !texto.startsWith(patron, sitio)),
    },
    {
      nombre: 'lo que se da por bueno empieza por el patrón, y las filas van seguidas',
      seCumple: (estado) =>
        encontradas(estado).every((sitio) => estado.texto.startsWith(estado.patron, sitio)),
    },
  ],
};
