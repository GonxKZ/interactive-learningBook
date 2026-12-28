/** Cuántas fibras hay, cuántos hilos y cuántos trabajos van a tener que esperar. */
import type { Configuracion } from '#dominio/instrumentos/ins-planificador-de-trabajos/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

/** Lo más que se puede pedir de cada cosa. El dibujo les guarda sitio desde el principio. */
export const TOPES = { fibras: 40, hilos: 8, esperan: 20 } as const;

const cuantos = (que: keyof typeof TOPES, rotulo: string, ayuda?: string): Ajuste<Configuracion> => ({
  clase: 'numero',
  id: que,
  rotulo,
  ...(ayuda === undefined ? {} : { ayuda }),
  minimo: 1,
  maximo: TOPES[que],
  leer: (configuracion) => configuracion[que],
  poner: (configuracion, valor) => ({ ...configuracion, [que]: valor }),
});

export const ajustes: readonly Ajuste<Configuracion>[] = [
  cuantos('fibras', 'Fibras'),
  cuantos('hilos', 'Hilos'),
  cuantos('esperan', 'Los que lanzan y esperan', 'Sin contar al que los lanza a ellos.'),
];

export const ajustables = ['seis-que-esperan', 'cuantas-fibras'];
