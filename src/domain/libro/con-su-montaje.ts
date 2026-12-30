/**
 * El plano de una lámina con su montaje: un guion como los que se escriben a mano. El plano se calcula al construir el
 * libro, en `plano.ts`, y viaja en la página; aquí está lo único que hace falta en el navegador.
 */
import type { MontajeLeido, Puestos } from '../montaje/contrato.ts';
import type { Montaje } from '../montaje/montaje.ts';
import { paradasCon } from './con-otros-numeros.ts';
import type { Topes } from './legible.ts';
import type { ConOtrosNumeros, Guion, Parada, Trazado } from './recorrido.ts';

export interface Plano {
  readonly reposo: Guion['reposo'];
  readonly paradas: readonly Parada[];
  /** Una parada por paso de cada recorrido. */
  readonly casos: Readonly<Record<string, readonly Parada[]>>;
  /** Lo que puede crecer cada letrero. */
  readonly topes: Topes;
}

/** Si lo que se ha leído de la página es un plano. Lo escribe el propio libro: basta con ver que está entero. */
export const esPlano = (algo: unknown): algo is Plano =>
  typeof algo === 'object' &&
  algo !== null &&
  'reposo' in algo &&
  'paradas' in algo &&
  Array.isArray(algo.paradas) &&
  'casos' in algo &&
  'topes' in algo;

/** Un camino en el que cada parada tiene su montaje. Se cambia a mitad, con la cámara ya cerca de lo que va a cambiar. */
export const aSaltos = (paradas: readonly Parada[], enLaParada: (cual: number) => Montaje): Trazado => ({
  paradas,
  aSaltos: true,
  montajeEn: (avance) => enLaParada(Math.min(paradas.length - 1, Math.max(0, Math.round(avance)))),
});

export function conSuMontaje({ reposo, paradas, casos, topes }: Plano, dibujo: MontajeLeido): Guion {
  const { enReposo, enElPaso, alMirar, contar = {} } = dibujo;
  return {
    reposo,
    topes,
    enElPapel: enReposo,
    ...(alMirar === undefined
      ? { paradas, montajeEn: () => enReposo }
      : aSaltos(paradas, (cual) => {
          const pieza = paradas[cual]?.pieza;
          return pieza === undefined ? enReposo : alMirar(pieza);
        })),
    casos: Object.fromEntries(
      Object.entries(casos).map(([id, suyas]) => [id, aSaltos(suyas, (cual) => enElPaso(id, cual))]),
    ),
    contar: Object.fromEntries(
      Object.entries(contar).map(([id, conOtros]) => [
        id,
        (con: Puestos): ConOtrosNumeros => {
          const { titulo, pasos, enElPaso: enSuPaso } = conOtros(con);
          return { titulo, pasos, ...aSaltos(paradasCon(pasos, casos[id] ?? [], paradas), enSuPaso) };
        },
      ]),
    ),
  };
}
