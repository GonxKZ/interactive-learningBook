/** Por dónde va cada tubo en el dibujo. Se mide en casillas, de arriba abajo, con el origen encima y el destino debajo. */
import { deNudo } from '#dominio/instrumentos/ins-flujo-y-corte/piezas.ts';
import { redDe } from '#dominio/instrumentos/ins-flujo-y-corte/red.ts';
import type { IdRed } from '#dominio/instrumentos/ins-flujo-y-corte/red.ts';

export interface Punto {
  readonly x: number;
  readonly y: number;
}

export const ANCHO = 8;

/** Lo que mide de alto cada red. */
export const ALTO: Readonly<Record<IdRed, number>> = { agua: 9.4, mala: 7.4 };

const p = (x: number, y: number): Punto => ({ x, y });

const SITIOS: Readonly<Record<IdRed, readonly Punto[]>> = {
  // Presa, Arco, Canal, Balsa, Dique y Villa.
  agua: [p(4, 0.75), p(1.7, 3.2), p(6.3, 3.2), p(1.7, 6.2), p(6.3, 6.2), p(4, 8.65)],
  // Fuente, Alto, Bajo y Destino.
  mala: [p(4, 0.7), p(1.4, 3.7), p(6.6, 3.7), p(4, 6.7)],
};

/** Dónde se escribe lo que lleva cada tubo: a un lado, para no taparlo. Al más largo se le escribe encima. */
const ROTULOS: Readonly<Record<IdRed, readonly Punto[]>> = {
  agua: [
    ...[p(1.6, 1.6), p(6.4, 1.6), p(4, 4.7), p(0.72, 4.7)],
    ...[p(7.28, 4.7), p(3.7, 6.85), p(6.4, 7.8), p(1.6, 7.8)],
  ],
  mala: [p(1.55, 1.65), p(6.45, 1.65), p(4, 3.05), p(1.55, 5.75), p(6.45, 5.75)],
};

/** Por dónde pasa la raya del corte, de lado a lado. Con lo que cabe en estas redes es siempre el mismo. */
export const CORTES: Readonly<Record<IdRed, readonly Punto[]>> = {
  agua: [
    ...[p(0.1, 5.35), p(1.7, 5.24), p(3.6, 5.45), p(4.97, 6.2)],
    ...[p(4.72, 7.1), p(4.87, 7.72), p(5.5, 8.35), p(7.9, 8.6)],
  ],
  mala: [p(0.1, 2.75), p(2.39, 2.5), p(4, 2.2), p(5.61, 2.5), p(7.9, 2.75)],
};

export const sitioDe = (red: IdRed, nudo: string): Punto =>
  SITIOS[red][redDe(red).nudos.indexOf(nudo)] ?? { x: 0, y: 0 };

const redondo = (numero: number): number => Math.round(numero * 1000) / 1000;

/** El punto que está a esa parte del camino entre dos. */
export const entre = (uno: Punto, otro: Punto, parte: number): Punto => ({
  x: redondo(uno.x + (otro.x - uno.x) * parte),
  y: redondo(uno.y + (otro.y - uno.y) * parte),
});

/** Los tubos más anchos, y lo que mide como poco uno por el que casi no cabe nada. */
const [EL_MAS_ANCHO, EL_MAS_ESTRECHO] = [0.62, 0.13];

export interface TuboDibujado {
  readonly id: number;
  readonly desde: string;
  readonly hacia: string;
  readonly de: Punto;
  readonly a: Punto;
  readonly ancho: number;
  /** Lo ancha que es el agua que lleva dentro. */
  readonly agua: number;
  /** Dónde va escrito lo que lleva. */
  readonly rotulo: Punto;
  /** Los grados que está girado, contando desde la horizontal. */
  readonly giro: number;
}

export function tubosDe(
  red: IdRed,
  caben: readonly number[],
  llevan: readonly number[],
): readonly TuboDibujado[] {
  const mayor = Math.max(...caben);
  return redDe(red).tubos.map((tubo, id) => {
    const [de, a] = [sitioDe(red, tubo.de), sitioDe(red, tubo.a)];
    const cabe = caben[id] ?? 0;
    const ancho = Math.max(EL_MAS_ESTRECHO, (EL_MAS_ANCHO * cabe) / mayor);
    return {
      ...{ id, de, a, desde: deNudo(tubo.de), hacia: deNudo(tubo.a) },
      ancho: redondo(ancho),
      agua: redondo((ancho * (llevan[id] ?? 0)) / Math.max(1, cabe)),
      rotulo: ROTULOS[red][id] ?? entre(de, a, 0.5),
      giro: redondo((Math.atan2(a.y - de.y, a.x - de.x) * 180) / Math.PI),
    };
  });
}

export const recta = ({ de, a }: Pick<TuboDibujado, 'de' | 'a'>): string => `M${de.x} ${de.y}L${a.x} ${a.y}`;

/** Una curva suave que pasa por todos los puntos. */
export function curva(puntos: readonly Punto[]): string {
  const en = (i: number): Punto => puntos[Math.min(Math.max(i, 0), puntos.length - 1)] ?? { x: 0, y: 0 };
  return puntos
    .map(({ x, y }, i) => {
      if (i === 0) return `M${x} ${y}`;
      const [antes, desde, despues] = [en(i - 2), en(i - 1), en(i + 1)];
      const [uno, otro] = [
        { x: redondo(desde.x + (x - antes.x) / 6), y: redondo(desde.y + (y - antes.y) / 6) },
        { x: redondo(x - (despues.x - desde.x) / 6), y: redondo(y - (despues.y - desde.y) / 6) },
      ];
      return `C${uno.x} ${uno.y} ${otro.x} ${otro.y} ${x} ${y}`;
    })
    .join('');
}
