import type { Nodo } from './arbol.ts';
import { EN_MEDIO } from './expresiones.ts';

const fuerza = (n: Nodo) =>
  n.clase === 'binaria' ? (EN_MEDIO.get(n.texto)?.fuerza ?? 99) : 99;

/** Un trozo de programa otra vez como texto, en una línea. */
export function comoTexto(nodo: Nodo): string {
  const { clase, texto: t, hijos } = nodo;
  const [a = '', b = '', c = ''] = hijos.map(comoTexto);
  switch (clase) {
    case 'binaria':
      return hijos
        .map((h, i) =>
          fuerza(h) < fuerza(nodo) + i
            ? `(${comoTexto(h)})`
            : comoTexto(h),
        )
        .join(` ${t} `);
    case 'unaria': {
      const dentro = hijos.some((h) => h.clase === 'binaria')
        ? `(${a})`
        : a;
      return t === '-' ? `-${dentro}` : `${t} ${dentro}`;
    }
    case 'llamada':
      return `${a}(${hijos.slice(1).map(comoTexto).join(', ')})`;
    case 'sea':
    case 'var':
      return `${clase} ${t} = ${a};`;
    case 'asigna':
      return `${t} = ${a};`;
    case 'bloque':
      return hijos.length === 0
        ? '{ }'
        : `{ ${hijos.map(comoSentencia).join(' ')} }`;
    case 'si':
      return `si ${a} ${b}${c === '' ? '' : ` sino ${c}`}`;
    case 'para':
      return `para ${t} en ${a}..${b} ${c}`;
    default:
      return t;
  }
}
export const comoSentencia = (n: Nodo): string =>
  ['llamada', 'binaria', 'nombre'].includes(n.clase)
    ? `${comoTexto(n)};`
    : comoTexto(n);
