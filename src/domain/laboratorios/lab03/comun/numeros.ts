/** Cantidades con su nombre, como las dicen los textos del laboratorio. */
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';

/** «10,1», «7,0»: siempre con un decimal, para que una columna de porcentajes no baile. */
export const conUnDecimal = escritor({ minimumFractionDigits: 1, maximumFractionDigits: 1 });
const hastaUnDecimal = escritor({ maximumFractionDigits: 1 });

/** «1 fallo», «12 000 fallos». */
export const unaOVarias = (cuantas: number, singular: string, plural: string): string =>
  `${numeroEscrito(cuantas)} ${cuantas === 1 ? singular : plural}`;

const UNIDADES = [
  { desde: 1e9, nombre: 's' },
  { desde: 1e6, nombre: 'ms' },
  { desde: 1e3, nombre: 'µs' },
] as const;

/** Nanosegundos en la unidad que deja entre una y tres cifras enteras: «100 ns», «10,1 µs», «2 s». */
export function duracion(nanosegundos: number): string {
  const unidad = UNIDADES.find(({ desde }) => nanosegundos >= desde);
  if (unidad === undefined) return `${numeroEscrito(nanosegundos)} ns`;
  return `${hastaUnDecimal(nanosegundos / unidad.desde)} ${unidad.nombre}`;
}

/** Une una lista como se dice en español: «1, 2 y 4». */
export function enumerar(partes: readonly string[]): string {
  const ultima = partes.at(-1);
  if (ultima === undefined) return '';
  const resto = partes.slice(0, -1);
  return resto.length === 0 ? ultima : `${resto.join(', ')} y ${ultima}`;
}
