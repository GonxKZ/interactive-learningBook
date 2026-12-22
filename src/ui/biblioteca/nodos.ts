import { analizarMarcado } from '#dominio/texto/marcado.ts';

/** Crea un elemento con su clase, su texto y lo que lleve dentro. El texto nunca se lee como HTML. */
export function nodo<Etiqueta extends keyof HTMLElementTagNameMap>(
  etiqueta: Etiqueta,
  clase: string,
  ...dentro: readonly (Node | string)[]
): HTMLElementTagNameMap[Etiqueta] {
  const elemento = document.createElement(etiqueta);
  if (clase !== '') elemento.className = clase;
  elemento.append(...dentro);
  return elemento;
}

const ETIQUETAS = { codigo: 'code', enfasis: 'em', fuerza: 'strong' } as const;

/** Un texto de los datos, con su código y sus realces como elementos. Lo mismo que `Marcado.tsx`, sin React. */
export const conMarcado = (texto: string): readonly (Node | string)[] =>
  analizarMarcado(texto).fragmentos.map((fragmento) => {
    if (fragmento.clase === 'texto') return fragmento.texto;
    if (fragmento.clase === 'termino') return fragmento.texto ?? fragmento.id;
    return nodo(ETIQUETAS[fragmento.clase], '', fragmento.texto);
  });
