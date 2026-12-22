/** Lo que se lee en la mesa, puesto en líneas de texto para poder compararlo de un vistazo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { AccionDeEnvios } from '../motor.ts';
import type { Plan } from '../programa.ts';
import type { EstadoDeEnvios } from '../simulacion.ts';
import { correr, motor } from './historia.ts';

const linea = (suceso: Parameters<typeof motor.narrar>[0]): string => {
  const { texto, piezas } = motor.narrar(suceso);
  return piezas === undefined ? texto : `${texto} [${piezas.join(', ')}]`;
};

/** Todo lo que se cuenta de un plan, con las piezas que señala cada frase. */
export const relato = (plan: Plan): readonly string[] =>
  correr(motor.iniciar(plan)).flatMap(({ sucesos }) => sucesos.map(linea));

/** Lo que se cuenta al hacer una sola cosa. */
export const alHacer = (estado: EstadoDeEnvios, accion: AccionDeEnvios): readonly string[] =>
  motor.reducir(estado, accion).sucesos.map(linea);

/** Todas las piezas que se pueden señalar, cada una detrás de la que la contiene. */
export function piezas(estado: EstadoDeEnvios): readonly PiezaViva[] {
  const vistas: PiezaViva[] = [];
  const ver = (id: IdPieza): void => {
    const pieza = motor.examinar(estado, id);
    if (pieza === null) throw new Error(`No se puede examinar «${id}»`);
    vistas.push(pieza);
    pieza.partes.forEach(ver);
  };
  motor.piezas(estado).forEach(ver);
  return vistas;
}

export const ficha = ({ id, padre, nombre, valor, cifras = [], relaciones }: PiezaViva): string =>
  [
    id,
    padre ?? 'suelta',
    nombre,
    valor,
    cifras.map((una) => `${una.nombre}: ${una.valor}`).join('; '),
    relaciones.map((una) => `${una.tipo} ${una.hacia}`).join('; '),
  ].join(' | ');

/** Las explicaciones de las piezas y de sus relaciones. */
export const explicaciones = ({ explicacion, relaciones }: PiezaViva): readonly string[] => [
  explicacion,
  ...relaciones.map((una) => `${una.tipo} ${una.hacia}: ${una.explicacion}`),
];
