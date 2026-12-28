/** Cómo se cuenta cada búsqueda y cada unión, antes de hacerla y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Hecho, Suceso } from './motor.ts';

const CON_LETRA = [
  ...['ningún', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'],
  ...['once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis'],
];

/** «un enlace», «cuatro enlaces». */
export const enLetra = (cuantos: number, cosa: string): string =>
  `${CON_LETRA[cuantos] ?? String(cuantos)} ${cosa}${cuantos < 2 ? '' : 's'}`;

/** «1 enlace», «21 enlaces». */
export const enCifra = (cuantos: number, cosa: string): string =>
  `${cuantos} ${cosa}${cuantos === 1 ? '' : 's'}`;

const FILA = new Intl.ListFormat('es');
const enFila = (elementos: readonly number[]): string => FILA.format(elementos.map((quien) => `el ${quien}`));

export function describir(accion: Accion): string {
  return accion.tipo === 'unir'
    ? `Unir el ${accion.uno} con el ${accion.otro}`
    : `Buscar al jefe del ${accion.quien}`;
}

function alSubir({ camino, aplanados }: Hecho & { tipo: 'sube' }): string {
  const [desde = 0, ...arriba] = camino;
  const jefe = arriba.at(-1);
  if (jefe === undefined) return `El ${desde} se apunta a sí mismo, así que es el jefe de su grupo.`;
  const medio = arriba.slice(0, -1);
  if (medio.length === 0) return `Del ${desde} se sube al ${jefe}, que es su jefe. Es un enlace.`;
  const sube = `Del ${desde} se sube por ${enFila(medio)} hasta el ${jefe}, que es su jefe. Son ${enLetra(arriba.length, 'enlace')}.`;
  if (aplanados.length === 0) return sube;
  return `${sube} A la vuelta, ${enFila(aplanados)} ${aplanados.length === 1 ? 'se queda' : 'se quedan'} colgando de él.`;
}

function alColgar({ quien, de, motivo, rango }: Hecho & { tipo: 'cuelga' }): string {
  switch (motivo) {
    case 'sin-mirar':
      return `El ${quien} pasa a colgar del ${de}.`;
    case 'menos-rango':
      return `El ${quien} tiene menos rango que el ${de}, y cuelga de él.`;
    case 'empate':
      return `Los dos tienen el mismo rango. El ${quien} pasa a colgar del ${de}, que ahora tiene rango ${rango}.`;
  }
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'sube':
      return alSubir(hecho);
    case 'cuelga':
      return alColgar(hecho);
    case 'ya-juntos':
      return `Los dos llegan al ${hecho.jefe}, así que ya estaban juntos.`;
    case 'no-existe':
      return `No hay ningún elemento que sea el ${hecho.quien}.`;
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
