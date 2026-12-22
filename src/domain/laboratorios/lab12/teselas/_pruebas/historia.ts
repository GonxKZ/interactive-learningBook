/** Deja correr un montaje pequeño y guarda lo que se cuenta en cada paso. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { AccionDeTeselas, Cambio } from '../montaje.ts';
import { motorDeTeselas } from '../motor.ts';
import type { ConfiguracionDeTeselas, EstadoDeTeselas } from '../motor.ts';
import type { Atencion, Producto } from '../programa.ts';

/** Una tarjeta con números redondos: 100 GB/s de memoria y 1000 operaciones por nanosegundo. */
export const motor = motorDeTeselas({ memoria: 100, unidades: 1000 });

const PRODUCTO: Producto = { que: 'producto', lado: 6, orden: 'ijk', tesela: 1, grande: 0 };
const ATENCION: Atencion = { que: 'atencion', posiciones: 12, ancho: 2, manera: 'guardada', tesela: 4 };

type Resto = Partial<Omit<ConfiguracionDeTeselas, 'programa'>>;

export const multiplicar = (cambios: Partial<Producto> = {}, resto: Resto = {}): EstadoDeTeselas =>
  motor.iniciar({ programa: { ...PRODUCTO, ...cambios }, sitios: [25], guion: [], ...resto });
export const atender = (cambios: Partial<Atencion> = {}, resto: Resto = {}): EstadoDeTeselas =>
  motor.iniciar({ programa: { ...ATENCION, ...cambios }, sitios: [25], guion: [], ...resto });

export const avanzar = (bucle: number): AccionDeTeselas => ({ tipo: 'avanzar', bucle });
export const HASTA_EL_FINAL = avanzar(-1);
export const cambiar = (cambio: Cambio): AccionDeTeselas => ({ tipo: 'cambiar', cambio });

const linea = (suceso: Parameters<typeof motor.narrar>[0]): string => {
  const { texto, piezas } = motor.narrar(suceso);
  return piezas === undefined ? texto : `${texto} [${piezas.join(', ')}]`;
};

/** Hace unas acciones seguidas. El relato lleva lo que se anuncia antes de cada una y lo que se cuenta después. */
export function hacer(
  desde: EstadoDeTeselas,
  ...acciones: readonly AccionDeTeselas[]
): { readonly estado: EstadoDeTeselas; readonly relato: readonly string[] } {
  let estado = desde;
  const relato: string[] = [];
  for (const accion of acciones) {
    relato.push(`· ${motor.describir(accion, estado)}`);
    const hecho = motor.reducir(estado, accion);
    estado = hecho.estado;
    relato.push(...hecho.sucesos.map(linea));
  }
  return { estado, relato };
}

export function piezas(estado: EstadoDeTeselas): readonly PiezaViva[] {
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
