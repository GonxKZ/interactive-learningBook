import type { Sitio } from './fichas.ts';

// region: nodo
export type Nodo = {
  clase: string; // «binaria», «si», «llamada»…
  texto: string; // el operador, el nombre o el número
  sitio: Sitio; // dónde está la ficha que lo ha creado
  hijos: Nodo[];
};
// endregion

/** Un árbol tumbado, con cada hijo más a la derecha que su padre. */
export function dibuja(
  nodo: Nodo,
  conSitios = false,
  sangria = '',
): string {
  const { linea, columna } = nodo.sitio;
  const yo = `${sangria}${nodo.clase} ${nodo.texto}`.trimEnd();
  const donde = conSitios ? `${yo.padEnd(34)}${linea}:${columna}` : yo;
  const hijos = nodo.hijos.map((h) =>
    dibuja(h, conSitios, `${sangria}  `),
  );
  return [donde, ...hijos].join('\n');
}

/** El mismo árbol en una línea, con todos los paréntesis. */
export function agrupa({ clase, texto, hijos }: Nodo): string {
  const [a = '', b = '', c = ''] = hijos.map(agrupa);
  if (clase === 'binaria') return `(${a} ${texto} ${b})`;
  if (clase === 'unaria')
    return `(${texto}${texto === '-' ? '' : ' '}${a})`;
  if (clase === 'campo') return `${a}.${texto}`;
  if (clase === 'condicional') return `(${b} si ${a} sino ${c})`;
  return texto;
}
