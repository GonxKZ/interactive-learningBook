/**
 * El plano de una lámina con su montaje: un guion como los que se escriben a mano. El plano se calcula al construir el
 * libro, en `plano.ts`, y viaja en la página; aquí está lo único que hace falta en el navegador.
 */
import type { MontajeLeido } from '../montaje/contrato.ts';
import type { Guion, Parada } from './recorrido.ts';

export interface Plano {
  readonly reposo: Guion['reposo'];
  readonly paradas: readonly Parada[];
  /** Una parada por paso de cada recorrido. */
  readonly casos: Readonly<Record<string, readonly Parada[]>>;
}

/** Si lo que se ha leído de la página es un plano. Lo escribe el propio libro: basta con ver que está entero. */
export const esPlano = (algo: unknown): algo is Plano =>
  typeof algo === 'object' &&
  algo !== null &&
  'reposo' in algo &&
  'paradas' in algo &&
  Array.isArray(algo.paradas) &&
  'casos' in algo;

export const conSuMontaje = ({ reposo, paradas, casos }: Plano, dibujo: MontajeLeido): Guion => ({
  reposo,
  paradas,
  montajeEn: () => dibujo.enReposo,
  casos: Object.fromEntries(
    Object.entries(casos).map(([id, suyas]) => [
      id,
      {
        paradas: suyas,
        aSaltos: true,
        // A mitad de camino, con la cámara ya cerca de lo que va a cambiar.
        montajeEn: (avance: number) =>
          dibujo.enElPaso(id, Math.min(suyas.length - 1, Math.max(0, Math.round(avance)))),
      },
    ]),
  ),
});
