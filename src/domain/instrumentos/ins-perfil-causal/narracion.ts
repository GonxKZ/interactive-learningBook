import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Nombre, Tramo } from './estado.ts';

export type Suceso =
  | {
      readonly tipo: 'tramo';
      readonly hilo: Nombre;
      readonly tramo: Tramo;
      /** A quién se perdona, si este hilo está parado por eso. */
      readonly perdonado: Nombre | null;
      /** Las piezas que valen otra cosa que antes. */
      readonly cambian: readonly string[];
    }
  | {
      readonly tipo: 'acaba';
      readonly hilo: Nombre;
      readonly en: number;
      /** Lo que ha tardado la ronda, si era el último, y lo que suman las pausas. */
      readonly ronda: { readonly dura: number; readonly pausas: number } | null;
      readonly cambian: readonly string[];
    }
  | {
      readonly tipo: 'mejorada';
      readonly hilo: Nombre;
      readonly dura: number;
      readonly cambian: readonly string[];
    }
  | { readonly tipo: 'no-da-mas'; readonly hilo: Nombre }
  | { readonly tipo: 'se-acabo' };

function alAcabar({ hilo, en, ronda }: Extract<Suceso, { tipo: 'acaba' }>): string {
  if (ronda === null) return `${hilo} ha acabado en el ms ${en} y espera a los demás.`;
  const fin = `${hilo} acaba el último, y con él la ronda, en el ms ${ronda.dura}.`;
  return ronda.pausas === 0
    ? fin
    : `${fin} Las pausas suman ${ronda.pausas} ms, y sin ellas son ${ronda.dura - ronda.pausas}.`;
}

export function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'tramo': {
      const { hilo, perdonado, tramo } = suceso;
      const rato = `del ms ${tramo.desde} al ${tramo.hasta}`;
      return {
        texto:
          perdonado === null
            ? `${hilo} trabaja ${rato}.`
            : `${hilo} se queda parado ${rato}, porque ese tiempo se le perdona al hilo ${perdonado}.`,
        piezas: suceso.cambian,
      };
    }
    case 'acaba':
      return { texto: alAcabar(suceso), piezas: suceso.cambian };
    case 'mejorada':
      return {
        texto: `Desde ahora, cada trozo de ${suceso.hilo} que empiece dura ${suceso.dura} ms.`,
        piezas: suceso.cambian,
      };
    case 'no-da-mas':
      return {
        texto: `Cada trozo de ${suceso.hilo} dura ya 1 ms, y no se puede bajar más.`,
        piezas: [`hilo-${suceso.hilo.toLowerCase()}`],
      };
    case 'se-acabo':
      return { texto: 'La ronda ha acabado.', piezas: ['ronda'] };
  }
}
