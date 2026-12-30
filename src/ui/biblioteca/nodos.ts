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

/**
 * Escribe un texto con sus marcas donde ya había otro, aprovechando los nodos que hay. Con reglas `:has()` en la página,
 * vaciar un elemento obliga al navegador a repasar los estilos de medio capítulo, y cambiar unas letras por otras, no.
 */
export function reescribir(donde: Element, texto: string): void {
  const viejos = [...donde.childNodes];
  const nuevos = conMarcado(texto);
  nuevos.forEach((nuevo, i) => {
    const viejo = viejos[i];
    const [clase, letras] = nuevo instanceof Node ? [nuevo.nodeName, nuevo.textContent] : ['#text', nuevo];
    const suyas = viejo instanceof Text ? viejo : viejo?.firstChild;
    if (viejo === undefined) donde.append(nuevo);
    else if (viejo.nodeName === clase && suyas instanceof Text) suyas.data = letras ?? '';
    else viejo.replaceWith(nuevo);
  });
  for (const sobra of viejos.slice(nuevos.length)) sobra.remove();
}
