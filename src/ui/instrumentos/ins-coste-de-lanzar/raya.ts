/** La raya de lo que lleva ahorrado la excepción: sube con cada tanda de llamadas y cae a plomo con cada fallo. */
import { cuestaDeMas, seAhorra } from '#dominio/instrumentos/ins-coste-de-lanzar/cuenta.ts';
import { costeDeLanzar } from '#dominio/instrumentos/ins-coste-de-lanzar/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-coste-de-lanzar/instrumento.ts';

/** Lo que vale la raya en un paso: después de las llamadas buenas y después de los fallos. */
export interface Tramo {
  readonly sube: number;
  readonly cae: number;
}

export function tramosDe({ niveles, tandas }: Pick<Estado, 'niveles' | 'tandas'>): readonly Tramo[] {
  let queda = 0;
  return tandas.map(({ bien, mal }) => {
    const sube = queda + bien * seAhorra(niveles);
    queda = sube - mal * cuestaDeMas(niveles);
    return { sube, cae: queda };
  });
}

/** El primer número redondo que no se queda corto. */
export function redondo(valor: number): number {
  const potencia = 10 ** Math.floor(Math.log10(Math.max(1, valor)));
  const veces = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8].find((una) => una * potencia >= valor) ?? 10;
  return veces * potencia;
}

/**
 * Hasta dónde llega el eje, hacia arriba y hacia abajo por igual, para no adelantar quién gana. Es el mismo en todos los pasos
 * de la historia, y solo crece si el lector hace que falle alguna más.
 */
export function alcance(estado: Estado, pasos: number): number {
  let entera = estado;
  while (entera.tandas.length < pasos) {
    entera = costeDeLanzar.motor.reducir(entera, { tipo: 'seguir' }).estado;
  }
  return redondo(
    Math.max(1, ...tramosDe(entera).flatMap(({ sube, cae }) => [Math.abs(sube), Math.abs(cae)])),
  );
}

/** En un cuadro de 100 por 100 con el cero en medio. */
export function camino(tramos: readonly Tramo[], pasos: number, tope: number): string {
  const y = (valor: number): string => (50 - (50 * valor) / tope).toFixed(2);
  return ['M0 50']
    .concat(
      tramos.map(({ sube, cae }, i) => {
        const x = ((100 * (i + 1)) / Math.max(1, pasos)).toFixed(2);
        return sube === cae ? `L${x} ${y(sube)}` : `L${x} ${y(sube)}V${y(cae)}`;
      }),
    )
    .join('');
}
