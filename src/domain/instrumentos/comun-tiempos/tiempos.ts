/** Tiempos en milisegundos, escritos en la unidad que les va: los de los simuladores que comparan la CPU y la GPU. */
import { escritor, numeroEscrito } from '#dominio/texto/numeros.ts';

const MICROSEGUNDOS = { nombre: 'µs', ms: 1e-3 } as const;
const UNIDADES = [{ nombre: 's', ms: 1000 }, { nombre: 'ms', ms: 1 }, MICROSEGUNDOS] as const;
const conTresCifras = escritor({ maximumSignificantDigits: 3 });

/** La mayor en la que ese tiempo, con tres cifras, llega a uno. */
const unidadDe = (ms: number): (typeof UNIDADES)[number] =>
  UNIDADES.find((una) => ms >= 0.9995 * una.ms) ?? MICROSEGUNDOS;

export function enTiempo(ms: number): string {
  const unidad = unidadDe(ms);
  return `${conTresCifras(ms / unidad.ms)} ${unidad.nombre}`;
}

/** Un eje de tiempo. La unidad se dice una vez, en el título, y los números van solos: con ella no cabrían en un teléfono. */
export function ejeDe(hasta: number): { readonly unidad: string; readonly escribir: (ms: number) => string } {
  const { nombre, ms: cada } = unidadDe(hasta);
  return { unidad: nombre, escribir: (ms) => numeroEscrito(Number((ms / cada).toPrecision(6))) };
}
