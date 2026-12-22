/** Frases que se repiten en las narraciones del laboratorio. */
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';
import { CARRILES } from './bancos.ts';

export const plural = (cuantos: number, singular: string, varios: string): string =>
  `${numeroEscrito(cuantos)} ${cuantos === 1 ? singular : varios}`;

/** «0, 1 y 2». */
export const enumerar = (lista: readonly (number | string)[]): string => {
  const ultimo = lista.at(-1);
  if (ultimo === undefined) return '';
  return lista.length === 1 ? String(ultimo) : `${lista.slice(0, -1).join(', ')} y ${ultimo}`;
};

/** Con un decimal siempre, aunque sea cero: «62,0». */
export const conUnDecimal = escritor({ minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const mayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

/** Los carriles, dichos en corto cuando van seguidos o alternos. `carriles` va de menor a mayor. */
export function nombrarCarriles(carriles: readonly number[]): string {
  const [primero = 0] = carriles;
  const ultimo = carriles.at(-1) ?? primero;
  if (carriles.length === 1) return `el carril ${primero}`;
  if (carriles.length === CARRILES) return 'los 32 carriles';
  const seguidos = carriles.length > 2 && ultimo - primero === carriles.length - 1;
  if (seguidos) return `los carriles ${primero} a ${ultimo}`;
  if (carriles.length === CARRILES / 2 && carriles.every((carril) => carril % 2 === primero)) {
    return primero === 0 ? 'los carriles pares' : 'los carriles impares';
  }
  return carriles.length <= 4 ? `los carriles ${enumerar(carriles)}` : `${carriles.length} carriles`;
}
