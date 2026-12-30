/** Los programas que se ensamblan en el capítulo. */

/** El de multiplicar sumando, tal como salió la primera vez. */
export const PRODUCTO = [
  'otra: LOAD suma',
  'ADD siete',
  'STORE suma',
  'LOAD vueltas',
  'ADD menosuno',
  'STORE vueltas',
  'JZ fin',
  'JUMP otra',
  'fin: HALT',
  'cero: 0',
  'menosuno: 255',
  'suma: 0',
  'siete: 7',
  'vueltas: 3',
] as const;

/** El mismo, con las dos órdenes que borran la suma antes de empezar. */
export const PRODUCTO_QUE_BORRA = ['LOAD cero', 'STORE suma', ...PRODUCTO] as const;

/** Doblar un número. Cabe tres veces en la memoria, así que se puede poner en varios sitios. */
export const DOBLE = ['LOAD dato', 'ADD dato', 'STORE dato', 'HALT', 'dato: 21'] as const;
