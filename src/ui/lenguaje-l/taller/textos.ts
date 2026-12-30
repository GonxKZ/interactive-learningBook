/** Cómo se llaman las etapas en la página y cómo se dice lo que ha cambiado en ellas. */
import type { Cambio } from '#dominio/lenguaje-l/taller/comparar.ts';
import type { EtapaDeCodigo, NombreDeHoja } from '#dominio/lenguaje-l/taller/nombres-de-hojas.ts';

export const TITULOS: Readonly<Record<NombreDeHoja, string>> = {
  fichas: 'Fichas',
  arbol: 'Árbol',
  pila: 'Bytecode',
  llvm: 'LLVM IR',
  intermedio: 'Tres direcciones',
  procesador: 'x86-64',
  navegador: 'WebAssembly',
};

/** Cómo se lee la etapa que está abierta: va al lado de su nombre mientras no hay ningún cambio que contar. */
export const COMO_SE_LEE: Readonly<Record<EtapaDeCodigo, string>> = {
  pila: 'debajo, el byte en el que empieza',
  llvm: 'cada % es un valor',
  intermedio: 'una cuenta en cada línea',
  procesador: 'lo que ejecuta un PC',
  navegador: 'debajo, sus bytes',
};

/** Qué hace una pieza del árbol dentro de la que tiene encima. Las que faltan se explican por lo que son. */
const PAPELES: Readonly<Record<string, string>> = {
  izquierdo: 'El operando de la izquierda.',
  derecho: 'El operando de la derecha.',
  operando: 'Lo que hay detrás del signo.',
  función: 'La función a la que se llama.',
  argumento: 'Un argumento: lo que se le da a la función.',
  estructura: 'La estructura de la que se lee ese campo.',
  condición: 'De esto depende el camino que se sigue.',
  'si se cumple': 'Lo que se hace si se cumple.',
  'si no': 'Lo que se hace si no se cumple.',
  desde: 'El primer número de la cuenta.',
  hasta: 'Donde se para, sin llegar a dar esa vuelta.',
  cuerpo: 'Lo que hace.',
  original: 'La estructura que se copia.',
  cambio: 'Un campo que en la copia vale otra cosa.',
};
export const decirPapel = (papel: string): string | null => PAPELES[papel] ?? null;

const plural = (cuantas: number, que: string): string => `${cuantas} ${que}${cuantas === 1 ? '' : 's'}`;

/**
 * Cuánto ha cambiado una etapa: «cambia 1 línea», «entran 9 líneas y salen 14». `seVen` son las nuevas que están a la
 * vista: si hay más, se dice que la cuenta es la del programa entero.
 */
export function decirCambio({ nuevas: { size: entran }, quitadas: salen }: Cambio, seVen: number): string {
  if (entran + salen === 0) return 'igual';
  const enTotal = seVen < entran ? 'en total, ' : '';
  if (entran === salen) return `${enTotal}${entran === 1 ? 'cambia' : 'cambian'} ${plural(entran, 'línea')}`;
  if (salen === 0) return `${enTotal}${plural(entran, 'línea')} más`;
  if (entran === 0) return `${plural(salen, 'línea')} menos`;
  return `${enTotal}${entran === 1 ? 'entra' : 'entran'} ${plural(entran, 'línea')} y ${salen === 1 ? 'sale' : 'salen'} ${salen}`;
}

/** Lo mismo en una palabra, para donde no cabe la cuenta. Habla solo de lo que se ve al lado. */
export function decirSiCambia(
  { nuevas: { size: entran }, quitadas: salen }: Cambio,
  seVen: number,
): 'igual' | 'cambia' {
  // De unas líneas que solo se han ido no se sabe si eran de aquí.
  const seFueron = entran === 0 && salen > 0;
  return seVen > 0 || seFueron ? 'cambia' : 'igual';
}

/** Un trozo del programa en un solo renglón. Lo que no cabe se corta. */
export function enUnaLinea(texto: string, letras = 44): string {
  const seguido = Array.from(texto.replaceAll(/\s+/gu, ' '));
  return seguido.length <= letras ? seguido.join('') : `${seguido.slice(0, letras - 1).join('')}…`;
}
