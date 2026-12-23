/** Las cinco garantías de la figura 3 del artículo, comprobadas en cada estado. */
import type { Invariante } from '#dominio/laboratorios/nucleo/motor.ts';
import type { EstadoDeRaft } from './estado.ts';
import type { Entrada, Regla } from './reglas.ts';

const unLiderPorMandato = ({ historia }: EstadoDeRaft): boolean =>
  historia.lideres.every(({ quienes }) => quienes.length === 1);

const igual = (una: Entrada | undefined, otra: Entrada | undefined): boolean =>
  una !== undefined && una.orden === otra?.orden && una.mandato === otra.mandato;

/** Si comparten una entrada con la misma posición y el mismo mandato, son iguales de ahí para atrás. */
function coinciden(uno: readonly Entrada[], otro: readonly Entrada[]): boolean {
  let posicion = Math.min(uno.length, otro.length);
  while (posicion > 0 && uno[posicion - 1]?.mandato !== otro[posicion - 1]?.mandato) posicion -= 1;
  return uno.slice(0, posicion).every((entrada, indice) => igual(entrada, otro[indice]));
}

const registrosQueCoinciden = ({ servidores }: EstadoDeRaft): boolean =>
  servidores.every((uno, orden) =>
    servidores.slice(orden + 1).every((otro) => coinciden(uno.registro, otro.registro)),
  );

const elLiderEstaCompleto = ({ servidores, historia }: EstadoDeRaft): boolean =>
  servidores
    .filter(({ papel }) => papel === 'lider')
    .every(({ registro, mandato }) =>
      historia.confirmadas.every(
        (confirmada, indice) => confirmada.en >= mandato || registro[indice]?.orden === confirmada.orden,
      ),
    );

export const UN_LIDER = 'un líder por mandato';
export const SOLO_ANADE = 'el líder solo añade';
export const COINCIDEN = 'registros que coinciden';
export const COMPLETO = 'el líder está completo';
export const IGUALES = 'máquinas de estado iguales';

/**
 * Lo que cada regla sostiene. Al quitarla deja de exigirse, y la mesa enseña cómo se rompe. «El líder solo
 * añade» no depende de ninguna: es lo que hace un líder, no algo que haya que proteger de los demás.
 */
const SOSTIENE: Readonly<Record<Regla, readonly string[]>> = {
  'un-voto-por-mandato': [UN_LIDER, COINCIDEN, COMPLETO, IGUALES],
  'votar-al-que-esta-al-dia': [COMPLETO, IGUALES],
  'esperar-a-la-mayoria': [UN_LIDER, COINCIDEN, COMPLETO, IGUALES],
  'rechazar-al-lider-viejo': [COMPLETO, IGUALES],
  'comprobar-la-anterior': [COINCIDEN, COMPLETO, IGUALES],
  'borrar-lo-que-choca': [COINCIDEN, COMPLETO, IGUALES],
  'contar-solo-lo-de-su-mandato': [COMPLETO, IGUALES],
  'guardar-el-voto': [UN_LIDER, COINCIDEN, COMPLETO, IGUALES],
  'guardar-el-registro': [COMPLETO, IGUALES],
};

/** Volver con el disco vacío es como no haber guardado nada, ni el voto ni el registro. */
export const faltan = ({ escena, discosVacios }: EstadoDeRaft): readonly Regla[] =>
  discosVacios === 0 ? escena.quitadas : [...escena.quitadas, 'guardar-el-voto', 'guardar-el-registro'];

const vigilar = (nombre: string, seCumple: (estado: EstadoDeRaft) => boolean): Invariante<EstadoDeRaft> => ({
  nombre,
  seCumple,
  exigible: (estado) => !faltan(estado).some((regla) => SOSTIENE[regla].includes(nombre)),
});

export const invariantesDeRaft: readonly Invariante<EstadoDeRaft>[] = [
  vigilar(UN_LIDER, unLiderPorMandato),
  vigilar(SOLO_ANADE, ({ historia }) => historia.borro === null),
  vigilar(COINCIDEN, registrosQueCoinciden),
  vigilar(COMPLETO, elLiderEstaCompleto),
  vigilar(IGUALES, ({ historia }) => historia.choques.length === 0),
];
