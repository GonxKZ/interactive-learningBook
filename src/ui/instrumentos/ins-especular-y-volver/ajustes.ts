/** Cuántas llamadas hace el intérprete antes de compilar. */
import type { Configuracion } from '#dominio/instrumentos/ins-especular-y-volver/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'umbral',
    rotulo: 'Se compila después de',
    minimo: 1,
    maximo: 12,
    escribir: (llamadas) => (llamadas === 1 ? 'una llamada' : `${llamadas} llamadas`),
    leer: ({ umbral }) => umbral,
    poner: (configuracion, umbral) => ({ ...configuracion, umbral }),
  },
];
