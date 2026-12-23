/** Deja correr una configuración en la GPU de juguete y guarda lo que se cuenta en cada paso. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { motorDeTecho } from '../motor.ts';
import type { AccionDeTecho, Cambio, EstadoDeTecho } from '../motor.ts';
import { PROGRAMA } from '../programa.ts';
import type { Programa } from '../programa.ts';
import { JUGUETE } from './juguete.ts';

export const motor = motorDeTecho(JUGUETE);

export const inicio = (cambios: Partial<Programa> = {}, guion: readonly Cambio[] = []): EstadoDeTecho =>
  motor.iniciar({ programa: { ...PROGRAMA, ...cambios }, guion });

const linea = (suceso: Parameters<typeof motor.narrar>[0]): string => {
  const { texto, piezas } = motor.narrar(suceso);
  return piezas === undefined ? texto : `${texto} [${piezas.join(', ')}]`;
};

/** Hace unas acciones seguidas y devuelve el estado final y lo que se ha contado. */
export function hacer(
  desde: EstadoDeTecho,
  ...acciones: readonly AccionDeTecho[]
): { readonly estado: EstadoDeTecho; readonly relato: readonly string[] } {
  let estado = desde;
  const relato: string[] = [];
  for (const accion of acciones) {
    const hecho = motor.reducir(estado, accion);
    estado = hecho.estado;
    relato.push(...hecho.sucesos.map(linea));
  }
  return { estado, relato };
}

export const CORRER = { tipo: 'correr' } as const;
export const cambiar = (cambio: Cambio): AccionDeTecho => ({ tipo: 'cambiar', cambio });

/** Lo que cuenta el piloto automático hasta que no queda nada, con lo que anuncia antes de cada paso. */
export function solo(desde: EstadoDeTecho): readonly string[] {
  const lineas: string[] = [];
  let estado = desde;
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    lineas.push(`· ${motor.describir(accion, estado)}`);
    const hecho = hacer(estado, accion);
    estado = hecho.estado;
    lineas.push(...hecho.relato);
  }
  return lineas;
}

export function piezas(estado: EstadoDeTecho): readonly PiezaViva[] {
  const vistas: PiezaViva[] = [];
  const ver = (id: string): void => {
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
    relaciones.map((una) => `${una.tipo} ${una.hacia}: ${una.explicacion}`).join('; '),
  ].join(' | ');
