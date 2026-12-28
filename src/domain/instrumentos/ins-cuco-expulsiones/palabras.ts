/** Cómo se cuenta cada paso de una clave que busca sitio, antes de darlo y después. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Estado, Hecho, Suceso } from './motor.ts';
import { casillaDe, TOPE } from './tablas.ts';
import type { Tabla } from './tablas.ts';

export const NOMBRE_DE_TABLA: Readonly<Record<Tabla, string>> = { 0: 'primera', 1: 'segunda' };

const CON_LETRA = [
  ...['ninguna', 'una', 'dos', 'tres', 'cuatro', 'cinco'],
  ...['seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce'],
];

/** «una clave», «seis casillas». */
export const cuantas = (numero: number, cosa: 'clave' | 'casilla'): string =>
  `${CON_LETRA[numero] ?? String(numero)} ${cosa}${numero < 2 ? '' : 's'}`;

/** «1 clave», «6 casillas». */
export const enCifra = (numero: number, cosa: 'clave' | 'casilla'): string =>
  `${numero} ${cosa}${numero === 1 ? '' : 's'}`;

export function describir(accion: Accion, { enElAire }: Estado): string {
  if (accion.tipo === 'meter') return `Meter la ${accion.clave}`;
  if (enElAire === null) return 'Posar la que está en el aire';
  const { clave, hacia } = enElAire;
  return `Llevar la ${clave} a la casilla ${casillaDe(clave, hacia)} de la ${NOMBRE_DE_TABLA[hacia]} tabla`;
}

function alRendirse({ claves, casillas }: Hecho & { tipo: 'se-rinde' }): string {
  const van = `Van ${TOPE} expulsiones, y el programa se rinde.`;
  const hay = `En su grupo hay ${cuantas(claves, 'clave')} para ${cuantas(casillas, 'casilla')}`;
  return claves > casillas
    ? `${van} ${hay}, así que no caben de ninguna manera. Hay que rehacer las tablas con otras dos funciones.`
    : `${van} ${hay}, y habrían cabido dando más vueltas.`;
}

function contar(hecho: Hecho): string {
  switch (hecho.tipo) {
    case 'llega':
      return `Llega la ${hecho.clave}. Se prueba primero en la primera tabla, en la casilla ${casillaDe(hecho.clave, 0)}.`;
    case 'se-posa': {
      const donde = `la casilla ${hecho.casilla} de la ${NOMBRE_DE_TABLA[hecho.tabla]} tabla`;
      return hecho.sale === null
        ? `La ${hecho.clave} encuentra vacía ${donde}, y ahí se queda.`
        : `La ${hecho.clave} se queda ${donde} y echa a la ${hecho.sale}.`;
    }
    case 'se-rinde':
      return alRendirse(hecho);
    case 'ya-esta':
      return `La ${hecho.clave} ya está en las tablas.`;
    case 'no-vale':
      return hecho.clave === 0
        ? 'La 0 no se puede meter, porque en el programa un 0 quiere decir que la casilla está vacía.'
        : 'Esa clave no tiene sitio aquí. Una de sus dos casillas no existe.';
    case 'hay-una-en-el-aire':
      return `Antes hay que encontrarle sitio a la ${hecho.clave}.`;
    case 'nada-en-el-aire':
      return 'No hay ninguna clave en el aire.';
    case 'hay-que-rehacer':
      return 'Con estas dos funciones ya no se puede seguir. Hay que rehacer las tablas.';
  }
}

export const narrar = (suceso: Suceso): Narracion => ({ texto: contar(suceso), piezas: suceso.piezas });
