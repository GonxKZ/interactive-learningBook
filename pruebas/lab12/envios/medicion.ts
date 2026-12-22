/** La curva que se dibuja en el libro, sacada de los tiempos de `medido.json`. */
import type { EntornoDeMedicion, Medicion } from '#dominio/evidencia/evidencia.ts';
import { casos } from './casos.ts';

export interface Medido {
  readonly huella: string;
  readonly entorno: EntornoDeMedicion;
  readonly alAzar: number;
  /** Nanosegundos de cada repetición de cada plan, en el orden de `casos`. */
  readonly ns: readonly (readonly number[])[];
}

function curva({ alAzar, ns }: Medido, calculo: 'ligero' | 'pesado') {
  const [primero, ...resto] = casos(alAzar).flatMap(({ grupo, plan }, i) => {
    const [una, ...otras] = ns[i] ?? [];
    return grupo === 'trozos' && plan.calculo === calculo && una !== undefined
      ? [{ x: plan.trozos, repeticiones: [una, ...otras] as const }]
      : [];
  });
  if (primero === undefined) throw new Error('No se ha medido la curva de los trozos');
  return [primero, ...resto] as const;
}

export const medicionDe = (medido: Medido): Medicion => ({
  id: 'streams-y-grafos/tiempo-por-trozos',
  huella: medido.huella,
  pregunta: '¿Cuánto se tarda en subir, calcular y bajar los mismos 16 MiB partidos en más y más trozos?',
  magnitud: 'Tiempo total',
  unidad: 'ns',
  variable: 'Trozos, repartidos entre 4 streams',
  entorno: medido.entorno,
  series: [
    { nombre: 'Kernel de 16 vueltas por elemento', puntos: curva(medido, 'ligero') },
    { nombre: 'Kernel de 2048 vueltas por elemento', puntos: curva(medido, 'pesado') },
  ],
  amenazas: [
    'El reloj de la GPU cambia con la carga y la temperatura, y con él lo que tardan los kernels; las copias dependen del enlace PCIe y apenas cambian.',
    'El procesador comparte la máquina con otros programas: con cientos de trozos, lo que tardan las llamadas pesa tanto como la GPU.',
  ],
});
