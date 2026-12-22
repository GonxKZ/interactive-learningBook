/** Lo que se lee del árbol: cada paso, antes y después de darlo. */
import { leToca, listas, PESO_DE_CERO } from './maquina.ts';
import type { Accion, Estado, Suceso } from './maquina.ts';

export const conComa = (numero: number, decimales = 1): string =>
  String(Math.round(numero * 10 ** decimales) / 10 ** decimales).replace('.', ',');

const conMillares = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replace(/\B(?=(\d{3})+$)/gu, '\u202F');

export const enMs = (micros: number): string => `${conComa(micros / 1000, 2)} ms`;
/** Sin redondear. */
export const justo = (micros: number): string => `${conComa(micros / 1000, 3)} ms`;
export const enTanto = (parte: number): string => `${conComa(100 * parte)} %`;
export const peso = (numero: number): string => conMillares(numero);

export const conSigno = (nice: number): string => (nice < 0 ? `−${String(-nice)}` : String(nice));
export const deNice = (nice: number): string => `nice ${conSigno(nice)}`;

export function describir(accion: Accion, estado: Estado): string {
  if (accion.tipo === 'nice')
    return `${accion.quien} pasa a ${deNice(Math.min(19, Math.max(-20, Math.trunc(accion.valor) || 0)))}`;
  const tarea = leToca(estado);
  if (tarea === undefined) return 'El procesador se queda parado hasta que despierte alguna';
  if (listas(estado).length === 1) return `Corre ${tarea.nombre}, que es la única despierta`;
  return estado.reglas.reparto === 'cfs'
    ? `Corre ${tarea.nombre}, que es la que lleva menos tiempo virtual`
    : `Corre ${tarea.nombre}, que tiene el plazo más próximo entre las que pueden elegirse`;
}

const FINALES = {
  porcion: '',
  duerme: ' Después se duerme.',
  despiertan: ' Se para ahí porque alguien despierta.',
} as const;

export function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'corre': {
      const reloj =
        suceso.peso === PESO_DE_CERO
          ? 'Su reloj avanza lo mismo.'
          : `Su reloj avanza ${enMs(suceso.avanza)}, porque su peso es ${peso(suceso.peso)}.`;
      return `${suceso.quien} corre ${enMs(suceso.hasta - suceso.desde)}. ${reloj}${FINALES[suceso.motivo]}`;
    }
    case 'parado':
      return `El procesador está parado ${enMs(suceso.hasta - suceso.desde)}, porque duermen todas.`;
    case 'despierta':
      return `${suceso.quien} despierta y entra en el árbol con ${enMs(suceso.virtual)} de tiempo virtual.`;
    case 'nice':
      return `${suceso.quien} tiene ahora ${deNice(suceso.valor)} y peso ${peso(suceso.peso)}. Si quieren correr todas, le toca el ${enTanto(suceso.parte)}.`;
    case 'no-existe':
      return `No hay ninguna tarea ${suceso.quien}.`;
    case 'nadie':
      return 'No queda ninguna tarea que quiera correr.';
  }
}
