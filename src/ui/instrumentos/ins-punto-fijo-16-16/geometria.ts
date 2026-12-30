/** Qué cifra va en cada casilla, y dónde se dibuja la coma. */
import { CIFRAS, cifraEn, enBits } from '#dominio/instrumentos/ins-punto-fijo-16-16/fijo.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-punto-fijo-16-16/motor.ts';
import { cifrasDelMedio, cifrasEnMedio } from '#dominio/instrumentos/ins-punto-fijo-16-16/piezas.ts';
import type { Viaje } from '#ui/laboratorio/vista.ts';

export interface Casilla {
  /** La pieza, o `null` si en ese sitio no hay nada. */
  readonly id: string | null;
  readonly bits: string;
  /** La coma va justo a su derecha. */
  readonly coma: boolean;
  readonly entera: boolean;
}

const LUGARES = Array.from({ length: CIFRAS }, (_, desde) => CIFRAS - 1 - desde);

/** Las ocho casillas de un número de 32 bits. */
export const casillasDe = (id: string, numero: number | null): readonly Casilla[] =>
  LUGARES.map((lugar) => ({
    id: numero === null ? null : `${id}/cifra-${lugar}`,
    bits: numero === null ? '' : enBits(cifraEn(BigInt(numero), lugar)),
    coma: lugar === CIFRAS / 2,
    entera: lugar >= CIFRAS / 2,
  }));

/** Las dos filas de en medio, primero la de arriba. Con 32 bits, la de arriba no existe. */
export function casillasDelMedio(estado: Estado): readonly [readonly Casilla[], readonly Casilla[]] {
  const cifras = new Map(cifrasDelMedio(estado).map((cifra) => [cifra.lugar, cifra]));
  const coma = estado.coma / 4;
  const fila = (primero: number): readonly Casilla[] =>
    LUGARES.map((enSuFila) => {
      const lugar = primero + enSuFila;
      const cifra = cifras.get(lugar);
      return {
        id: cifra === undefined ? null : `medio/${cifra.cual}`,
        bits: cifra === undefined ? '' : enBits(cifra.bits),
        coma: estado.medio !== null && lugar === coma,
        entera: lugar >= coma,
      };
    });
  return [cifrasEnMedio(estado) > CIFRAS ? fila(CIFRAS) : [], fila(0)];
}

/** Las cuatro que se han caído por la derecha. */
export const casillasCaidas = (estado: Estado): readonly Casilla[] =>
  cifrasDelMedio(estado)
    .filter(({ lugar }) => lugar < 0)
    .map(({ cual, bits }) => ({ id: `medio/${cual}`, bits: enBits(bits), coma: false, entera: false }));

/** Los dos números bajan a la cuenta, y de ella sale el resultado. */
export function viajes({
  sucesos,
  estado,
}: {
  readonly sucesos: readonly Suceso[];
  readonly estado: Estado;
}): readonly Viaje[] {
  return sucesos.flatMap((suceso): readonly Viaje[] => {
    const a: Viaje = { desde: 'a', hacia: 'medio', que: 'a' };
    const b: Viaje = { desde: 'b', hacia: 'medio', que: 'b' };
    switch (suceso.tipo) {
      case 'opera':
        return suceso.operacion === 'division' ? [b] : [a, b];
      case 'sube':
        return [a];
      case 'recorta':
        return [{ desde: 'medio', hacia: 'resultado', que: `${Math.min(32, estado.ancho)} bits` }];
      case 'divide-entre-cero':
      case 'baja':
      case 'otro-numero':
      case 'no-sube':
      case 'ya-esta':
        return [];
    }
  });
}
