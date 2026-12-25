/** Lo que se escribe al lado del reloj y debajo de los flancos, y lo que se dibuja en su esfera. */
import { flancosDe } from '#dominio/instrumentos/ins-reloj-y-camino-critico/flancos.ts';
import { correctoTras, estaSumando } from '#dominio/instrumentos/ins-reloj-y-camino-critico/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-reloj-y-camino-critico/motor.ts';
import type { Nota } from '../cronograma/Cronograma.tsx';

/** Un periodo por número, otro para que se vea lo último que se guardó, y el paso del principio. */
export const columnasDe = ({ periodo, lista }: Configuracion): number => periodo * (lista.length + 1) + 1;

export function comoVa(estado: Estado): readonly [reloj: string, suma: string] {
  const { paso, periodo, lista, guardados } = estado;
  const ultimo = guardados.at(-1);
  if (guardados.length >= lista.length) {
    const suma = correctoTras(estado, lista.length);
    if (ultimo === null || ultimo === undefined)
      return ['La lista ha acabado.', 'No queda ningún número: alguna cifra sigue cambiando.'];
    return [
      'La lista ha acabado.',
      `Queda ${ultimo}, ${ultimo === suma ? 'que es la suma' : `y la suma es ${suma}`}.`,
    ];
  }
  const fase = paso % periodo;
  const quedan = periodo - fase;
  let sube = `El reloj sube dentro de ${quedan} pasos.`;
  if (fase === 0 && paso > 0) sube = 'El reloj acaba de subir.';
  else if (quedan === 1) sube = 'El reloj sube en el paso siguiente.';
  return [sube, estaSumando(estado) ? 'La suma todavía cambia.' : 'La suma está quieta.'];
}

export interface Esfera {
  readonly periodo: number;
  /** Los pasos que han pasado desde el último flanco. */
  readonly fase: number;
  /** Si el sumador trabajaba, paso a paso desde el último flanco y con el de ahora. */
  readonly sumando: readonly boolean[];
}

export function laEsfera(estado: Estado): Esfera {
  const { paso, periodo, historia } = estado;
  const fase = paso % periodo;
  const pasados = historia.slice(paso - fase).map(({ sumando }) => sumando);
  return { periodo, fase, sumando: [...pasados, estaSumando(estado)] };
}

/** Lo que quedó en el registro después de cada flanco. El último no se sabe hasta el siguiente. */
export const notasDe = (estado: Estado): readonly Nota[] =>
  flancosDe(estado).flatMap(({ paso, guarda, correcto }) =>
    guarda === undefined
      ? []
      : [{ en: paso, texto: guarda === null ? 'x' : String(guarda), mal: guarda !== correcto }],
  );
