/** Cómo se cuenta cada esquina que se cierra. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { LLEGADA, SALIDA } from './ciudad.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';

export function describir(accion: Accion, { porCalle, cortadas, cerradas }: Estado): string {
  if (accion.tipo === 'cortar')
    return cortadas.includes(accion.esquina) ? 'Abrir esa esquina' : 'Cortar esa esquina';
  if (cerradas.length === 0) return 'Cerrar la salida';
  return porCalle === 0 ? 'Cerrar la que está más cerca de la salida' : 'Cerrar la que menos suma';
}

export const cuantas = (numero: number, una: string, varias: string): string =>
  `${numero} ${numero === 1 ? una : varias}`;

function alCerrar({ sale, porCalle, mejoran, fin }: Hecho & { readonly tipo: 'cierra' }): string {
  const { esquina, lleva, falta } = sale;
  if (esquina === LLEGADA) {
    return `Sale la llegada. Se tardan ${lleva} segundos, y ha habido que cerrar ${cuantas(fin?.cerradas ?? 0, 'esquina', 'esquinas')}.`;
  }
  const cual =
    esquina === SALIDA
      ? 'Se cierra la salida.'
      : porCalle === 0
        ? `Sale la que está más cerca, a ${lleva} segundos.`
        : `Sale la que menos suma, ${lleva} que se llevan y ${falta} que faltan según la pista.`;
  const vecinas =
    mejoran === 0
      ? ' No mejora a ninguna vecina.'
      : ` Da un camino mejor a ${cuantas(mejoran, 'vecina', 'vecinas')}.`;
  const atasco = fin === null || fin.llega ? '' : ' Ya no espera ninguna, así que no hay manera de llegar.';
  return `${cual}${vecinas}${atasco}`;
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'cierra':
      return alCerrar(hecho);
    case 'corta':
      return 'Por esa esquina ya no se pasa. Se empieza otra vez.';
    case 'abre':
      return 'Por esa esquina se vuelve a pasar. Se empieza otra vez.';
    case 'no-se-corta':
      return 'Esa no se puede cortar. La salida y la llegada tienen que estar abiertas.';
    case 'acabada':
      return 'La búsqueda ya ha acabado.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
