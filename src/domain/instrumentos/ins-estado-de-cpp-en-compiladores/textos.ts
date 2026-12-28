/** Lo que se lee al subir de versión. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Compilador, Estado, Suceso } from './estado.ts';
import { VERSIONES } from './estado.ts';
import { NOVEDADES } from './novedades.ts';

export const NOMBRE: Readonly<Record<Compilador, string>> = { gcc: 'GCC', clang: 'Clang' };

export const idDeNovedad = (id: string): IdPieza => `novedad-${id}`;
export const idDeCompilador = (cual: Compilador): IdPieza => `version-${cual}`;

const EN_LETRA = [
  'ninguna',
  'una',
  'dos',
  'tres',
  'cuatro',
  'cinco',
  'seis',
  'siete',
  'ocho',
  'nueve',
  'diez',
] as const;
const enLetra = (cuantas: number): string => EN_LETRA[cuantas] ?? String(cuantas);

/** Algunos nombres llevan una coma, así que se separan con punto y coma. */
const enLista = (textos: readonly string[]): string =>
  textos.length < 2 ? textos.join('') : `${textos.slice(0, -1).join('; ')}, y ${textos.at(-1) ?? ''}`;

export function describirAccion({ cual }: Accion, estado: Estado): string {
  const version = estado[cual] + 1;
  return version > VERSIONES[cual].ultima
    ? `No hay más versiones de ${NOMBRE[cual]} en la tabla`
    : `Se pasa a ${NOMBRE[cual]} ${version}`;
}

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'no-procede') return { texto: suceso.motivo };
  const { cual, version, llegan, aMedias, completan, tiene, comunes } = suceso;
  const nombres = NOVEDADES.filter(({ id }) => llegan.includes(id)).map(
    ({ id, nombre }) =>
      `${nombre}${aMedias.includes(id) ? ' (a medias)' : completan.includes(id) ? ' (ya del todo)' : ''}`,
  );
  const con = `Con ${NOMBRE[cual]} ${version}`;
  const trae =
    nombres.length === 0
      ? `${con} no llega ninguna.`
      : `${con} ${nombres.length === 1 ? 'llega una' : `llegan ${enLetra(nombres.length)}`}: ${enLista(nombres)}.`;
  return {
    texto: `${trae} ${comunes === null ? `Ya tiene ${tiene} de las ${NOVEDADES.length}.` : `En los dos valen ${comunes.cuantas}.`}`,
    categoria: 'implementacion',
    piezas: [idDeCompilador(cual), ...llegan.map(idDeNovedad), ...(comunes?.mas === true ? ['comunes'] : [])],
  };
}
