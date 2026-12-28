/** Las piezas del dibujo: cada lectura, los precios viejos y los nuevos. */
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { porAcabar, seHanRetirado } from './espera.ts';
import { estabaEn, estaDentro } from './lecturas.ts';
import type { Lectura } from './lecturas.ts';
import type { Estado } from './motor.ts';
import { nombrar } from './palabras.ts';

export const piezas = ({ lecturas }: Estado): readonly string[] => [
  ...lecturas.map(({ id }) => id),
  'viejos',
  'nuevos',
];

/** Cómo va una lectura, y con qué precios. */
export type Como = 'por-empezar' | 'con-los-que-hay' | 'se-la-espera' | 'con-los-nuevos' | 'acabada';

export function comoVa(estado: Estado, lectura: Lectura): Como {
  const { ahora, retirado } = estado;
  if (lectura.desde > ahora) return 'por-empezar';
  if (!estaDentro(lectura, ahora)) return 'acabada';
  if (!seHanRetirado(estado)) return 'con-los-que-hay';
  return estabaEn(lectura, retirado) ? 'se-la-espera' : 'con-los-nuevos';
}

const PORQUE: Readonly<Record<Como, string>> = {
  'por-empezar': 'Todavía no tiene nada entre manos.',
  'con-los-que-hay':
    'Ha entrado con los precios de ahora. Si se cambian antes de que acabe, habrá que esperar.',
  'se-la-espera':
    'Había empezado antes del cambio, así que podría tener los viejos. No se liberan mientras no acabe.',
  'con-los-nuevos': 'Ha empezado después del cambio, y los viejos ya no estaban puestos. No puede tenerlos.',
  acabada: 'Al acabar ya no tiene nada.',
};

function examinarLectura(estado: Estado, lectura: Lectura): PiezaViva {
  const { id, quien, desde, hasta } = lectura;
  const como = comoVa(estado, lectura);
  const valor: Readonly<Record<Como, string>> = {
    'por-empezar': `empieza en el ${desde}`,
    'con-los-que-hay': 'dentro',
    'se-la-espera': 'dentro, con los precios viejos',
    'con-los-nuevos': 'dentro, con los precios nuevos',
    acabada: `acabó en el ${String(hasta)}`,
  };
  const relaciones: readonly RelacionViva[] =
    como === 'con-los-nuevos'
      ? [{ tipo: 'apunta', hacia: 'nuevos', explicacion: 'Los ha encontrado puestos al entrar.' }]
      : como === 'con-los-que-hay' || como === 'se-la-espera'
        ? [{ tipo: 'apunta', hacia: 'viejos', explicacion: 'Eran los que había al entrar.' }]
        : [];
  return {
    ...{ id, padre: null, nombre: `La lectura de ${quien} que empieza en el ${desde}` },
    ...{ valor: valor[como], explicacion: PORQUE[como], partes: [], relaciones },
  };
}

/** Dónde están los precios viejos, que es también lo que se escribe debajo de su barra. */
export function comoVanLosViejos(estado: Estado): string {
  const { retirado, liberado } = estado;
  if (!seHanRetirado(estado)) return 'puestos';
  if (liberado !== null) return `retirados en el ${retirado} y liberados en el ${liberado}`;
  const quienes = new Set(porAcabar(estado).map(({ quien }) => quien));
  return `retirados en el ${retirado}, y ${quienes.size === 1 ? 'falta' : 'faltan'} ${nombrar([...quienes])}`;
}

function examinarViejos(estado: Estado): PiezaViva {
  const { liberado, manera } = estado;
  const puestos = !seHanRetirado(estado);
  return {
    ...{ id: 'viejos', padre: null, nombre: 'Los precios viejos', valor: comoVanLosViejos(estado) },
    explicacion: puestos
      ? 'Quien entra ahora coge estos.'
      : liberado !== null
        ? 'Su memoria ya se puede usar para otra cosa.'
        : manera === 'los-que-estaban'
          ? 'Se liberan cuando acaben las lecturas que estaban abiertas al retirarlos.'
          : 'Se liberan cuando no haya nadie dentro, aunque los de ahora no puedan tenerlos.',
    partes: [],
    relaciones:
      puestos || liberado !== null
        ? []
        : porAcabar(estado).map(({ id, quien }): RelacionViva => ({
            ...{ tipo: 'espera', hacia: id },
            explicacion: `No se liberan mientras ${quien} siga dentro.`,
          })),
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  if (id === 'viejos') return examinarViejos(estado);
  if (id === 'nuevos') {
    return {
      ...{ id, padre: null, nombre: 'Los precios nuevos' },
      valor: seHanRetirado(estado) ? `puestos desde el ${estado.retirado}` : 'sin poner',
      explicacion: seHanRetirado(estado)
        ? 'Quien entra ahora encuentra estos.'
        : 'Se ponen en el mismo instante en que se retiran los viejos.',
      ...{ partes: [], relaciones: [] },
    };
  }
  const lectura = estado.lecturas.find((una) => una.id === id);
  return lectura === undefined ? null : examinarLectura(estado, lectura);
}
