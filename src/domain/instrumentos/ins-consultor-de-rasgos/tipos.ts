/** Las ocho maneras de escribir cada tipo, y lo que contesta cada pregunta. */
import type { Base, Capa, Rasgo, Tipo } from './estado.ts';

/** Las ocho, con el nombre por el que se eligen. */
export const FORMAS = [
  { id: 'sin-nada', capas: [] },
  { id: 'const', capas: ['const'] },
  { id: 'puntero', capas: ['puntero'] },
  { id: 'puntero-a-const', capas: ['puntero', 'const'] },
  { id: 'puntero-const', capas: ['const', 'puntero'] },
  { id: 'referencia', capas: ['referencia'] },
  { id: 'referencia-a-const', capas: ['referencia', 'const'] },
  { id: 'de-lo-que-se-va', capas: ['de-lo-que-se-va'] },
] as const satisfies readonly { readonly id: string; readonly capas: readonly Capa[] }[];

const SE_ESCRIBE: Readonly<Record<Capa, string>> = {
  const: ' const',
  puntero: '*',
  referencia: '&',
  'de-lo-que-se-va': '&&',
};

/** `int const&` se lee de derecha a izquierda, y las capas van de fuera adentro. */
export const escribir = ({ base, capas }: Tipo): string =>
  capas.reduceRight<string>((dentro, capa) => dentro + SE_ESCRIBE[capa], base);

const ENTEROS: ReadonlySet<Base> = new Set(['int', 'bool', 'char']);
const CLASES: ReadonlySet<Base> = new Set(['string', 'unique_ptr<int>', 'vector<unique_ptr<int>>']);

/**
 * La capa en la que se fija, contada desde fuera. Si son tantas como capas hay, se fija en la base. Casi todas se saltan un
 * `const` que esté por fuera.
 */
export function dondeMira(rasgo: Rasgo, { capas }: Tipo): number {
  if (rasgo === 'is_const' || rasgo === 'is_same' || rasgo === 'is_reference') return 0;
  return capas[0] === 'const' ? 1 : 0;
}

/** Lo que contesta, en una sola capa. */
export function contesta(rasgo: Rasgo, tipo: Tipo): boolean {
  const { base, capas } = tipo;
  const capa = capas[dondeMira(rasgo, tipo)];
  switch (rasgo) {
    case 'is_const':
      return capa === 'const';
    case 'is_reference':
      return capa === 'referencia' || capa === 'de-lo-que-se-va';
    case 'is_pointer':
      return capa === 'puntero';
    case 'is_class':
      return capa === undefined && CLASES.has(base);
    case 'is_integral':
      return capa === undefined && ENTEROS.has(base);
    case 'is_arithmetic':
      return capa === undefined && !CLASES.has(base);
    case 'is_same':
      return capa === undefined && base === 'int';
    case 'is_copy_constructible':
      return capa === undefined ? base !== 'unique_ptr<int>' : capa !== 'de-lo-que-se-va';
  }
}

export const QUITA: Readonly<Record<Capa, string>> = {
  const: 'remove_const_t',
  puntero: 'remove_pointer_t',
  referencia: 'remove_reference_t',
  'de-lo-que-se-va': 'remove_reference_t',
};

export const sinLoDeFuera = ({ base, capas }: Tipo): Tipo => ({ base, capas: capas.slice(1) });

/** El tipo y lo que va quedando al quitarle una capa detrás de otra. */
export const pelado = (tipo: Tipo): readonly Tipo[] =>
  tipo.capas.length === 0 ? [tipo] : [tipo, ...pelado(sinLoDeFuera(tipo))];
