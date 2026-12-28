/** Las líneas que se mueven en un paso: de un proceso a lo que escribe, y de lo que lee al proceso. */
import type { SucesoConPiezas } from '#dominio/instrumentos/ins-arbol-de-procesos/instrumento.ts';
import { abiertoDe, llamadaPendiente } from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import type { Estado } from '#dominio/instrumentos/ins-arbol-de-procesos/maquina.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

const LETRAS = 12;
const loQueSeVe = (lineas: readonly string[], cuantas: number): string => {
  const [una] = lineas;
  return cuantas === 1 && una !== undefined && una.length <= LETRAS
    ? una
    : `${String(cuantas)} ${cuantas === 1 ? 'línea' : 'líneas'}`;
};

export function viajes({
  sucesos,
  anterior,
}: {
  readonly sucesos: readonly SucesoConPiezas[];
  readonly anterior: Estado;
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap(({ que }): readonly Viaje[] => {
    if (que.tipo !== 'llamada' || (que.efecto.tipo !== 'read' && que.efecto.tipo !== 'write')) return [];
    const proceso = anterior.procesos.find(({ pid }) => pid === que.pid);
    const llamada = proceso === undefined ? null : llamadaPendiente(proceso);
    if (proceso === undefined || (llamada?.tipo !== 'read' && llamada?.tipo !== 'write')) return [];
    const abierto = abiertoDe(anterior, proceso, llamada.fd);
    if (abierto === undefined) return [];
    const descriptor = `proceso-${String(que.pid)}/descriptor-${String(llamada.fd)}`;
    if (llamada.tipo === 'write') {
      const hacia = abierto.clase === 'escritura' ? abierto.tuberia : abierto.id;
      return [{ desde: descriptor, hacia, que: loQueSeVe(llamada.lineas, que.efecto.cuantas) }];
    }
    const lineas =
      abierto.clase === 'lectura'
        ? (anterior.tuberias.find(({ id }) => id === abierto.tuberia)?.lineas ?? [])
        : [];
    const desde = abierto.clase === 'lectura' ? abierto.tuberia : abierto.id;
    return [{ desde, hacia: descriptor, que: loQueSeVe(lineas, que.efecto.cuantas) }];
  });
}
