/** Lo único que se mueve en este modelo: un bloque entero, de la memoria lejana a la de cerca. */
import type { Estado } from '#dominio/instrumentos/ins-memoria-externa/motor.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

/** Al leer de golpe una fila o una columna, vienen uno detrás de otro los que siguen cerca al acabar. */
export function viajes({
  anterior,
  estado,
}: {
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  const estaban = new Set(anterior.cerca.map(({ bloque }) => bloque));
  const nuevos = estado.cerca.filter(({ bloque }) => !estaban.has(bloque));
  return nuevos.map(({ bloque }, turno) => ({
    desde: `lejos/${bloque}`,
    hacia: `cerca/${bloque}`,
    que: `bloque ${bloque}`,
    tramo: [turno / nuevos.length, (turno + 1) / nuevos.length],
  }));
}
