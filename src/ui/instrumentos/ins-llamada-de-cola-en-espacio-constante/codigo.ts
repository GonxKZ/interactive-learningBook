/**
 * El programa en renglones que caben en media página. En la rama que llama va marcada la llamada y, aparte, lo que la
 * rodea, que es lo que queda por hacer cuando vuelva. En una llamada de cola no la rodea nada.
 */
import type { IdPrograma } from '#dominio/instrumentos/ins-llamada-de-cola-en-espacio-constante/programas.ts';

export type Parte = 'acaba' | 'llama' | 'queda';

export interface Trozo {
  readonly texto: string;
  readonly parte: Parte | null;
}

export interface Funcion {
  readonly nombre: string;
  readonly renglones: readonly (readonly Trozo[])[];
}

/** Entre ‹ › va lo que devuelve si no llama a nadie; entre « », la llamada, y entre llaves, lo que la rodea. */
const ESCRITAS: Readonly<Record<IdPrograma, Readonly<Record<string, readonly string[]>>>> = {
  suma: {
    suma: ['(define (suma n)', '  (if (= n 0)', '    ‹0›', '    {(+ n }«(suma (- n 1))»{)}))'],
  },
  'suma-y-sigue': {
    'suma-y-sigue': [
      '(define (suma-y-sigue n llevo)',
      '  (if (= n 0)',
      '    ‹llevo›',
      '    «(suma-y-sigue»',
      '      «(- n 1)»',
      '      «(+ llevo n))»))',
    ],
  },
  'par-o-impar': {
    'par?': ['(define (par? n)', '  (if (= n 0) ‹#t›', '    «(impar? (- n 1))»))'],
    'impar?': ['(define (impar? n)', '  (if (= n 0) ‹#f›', '    «(par? (- n 1))»))'],
  },
};

const PARTES: Readonly<Record<string, Parte>> = { '‹': 'acaba', '«': 'llama', '{': 'queda' };

function trocear(renglon: string): readonly Trozo[] {
  return renglon.split(/(?=[‹«{])|(?<=[›»}])/u).map((trozo) => {
    const parte = PARTES[trozo.charAt(0)] ?? null;
    return { texto: parte === null ? trozo : trozo.slice(1, -1), parte };
  });
}

export const funcionesDe = (programa: IdPrograma): readonly Funcion[] =>
  Object.entries(ESCRITAS[programa]).map(([nombre, renglones]) => ({
    nombre,
    renglones: renglones.map(trocear),
  }));
