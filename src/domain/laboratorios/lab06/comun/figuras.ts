/** Las figuras de las que habla todo el laboratorio: qué miden y cuánto vale su área. */

export type TipoDeFigura = 'circulo' | 'rectangulo' | 'triangulo';

export interface Figura {
  readonly tipo: TipoDeFigura;
  /** Una por campo, en el orden de `campos`. */
  readonly medidas: readonly number[];
}

export interface FichaDeFigura {
  /** Cómo se nombra en una frase, con su artículo. */
  readonly conArticulo: string;
  readonly delArticulo: string;
  readonly clase: string;
  readonly campos: readonly string[];
}

export const FIGURAS: Readonly<Record<TipoDeFigura, FichaDeFigura>> = {
  circulo: { conArticulo: 'el círculo', delArticulo: 'del círculo', clase: 'Circulo', campos: ['r'] },
  rectangulo: {
    conArticulo: 'el rectángulo',
    delArticulo: 'del rectángulo',
    clase: 'Rectangulo',
    campos: ['ancho', 'alto'],
  },
  triangulo: {
    conArticulo: 'el triángulo',
    delArticulo: 'del triángulo',
    clase: 'Triangulo',
    campos: ['base', 'altura'],
  },
};

export const TIPOS_DE_FIGURA = ['circulo', 'rectangulo', 'triangulo'] as const;

/** En el mismo orden en que multiplican los cuatro programas: con decimales, el orden cuenta. */
export function areaDe(tipo: TipoDeFigura, [una = 0, otra = 0]: readonly number[]): number {
  switch (tipo) {
    case 'circulo':
      return Math.PI * una * una;
    case 'rectangulo':
      return una * otra;
    case 'triangulo':
      return (una * otra) / 2;
  }
}

/** Los tipos que hay en una lista, por orden de aparición. */
export const tiposDe = (figuras: readonly Figura[]): readonly TipoDeFigura[] => [
  ...new Set(figuras.map(({ tipo }) => tipo)),
];
