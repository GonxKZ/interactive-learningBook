/**
 * Una copia de la figura para probar en ella qué cabe. Está en la página y mide lo mismo, pero fuera del texto: cambiar algo
 * dentro del texto obliga al navegador a colocar otra vez el capítulo entero antes de poder medirlo, y aquí se prueba
 * hasta con seis cortes. En la figura que se ve se escribe solo el que se elige.
 */

export interface Figura {
  readonly mesa: HTMLElement;
  readonly fuente: HTMLElement;
  readonly fondo: HTMLElement;
  readonly tiras: HTMLElement;
  readonly pie: HTMLElement;
}

export function partesDe(raiz: ParentNode): Figura | null {
  const [mesa, fuente, fondo, tiras, pie] = [
    '.rx-mesa',
    '.rx-fuente',
    '.rx-fondo',
    '.rx-tiras',
    '.rx-pie',
  ].map((cual) => raiz.querySelector<HTMLElement>(cual));
  return mesa && fuente && fondo && tiras && pie ? { mesa, fuente, fondo, tiras, pie } : null;
}

const vacio = (nodo: Element): HTMLElement => {
  const copia = nodo.cloneNode(false);
  return copia instanceof HTMLElement ? copia : document.createElement('div');
};

/** Hace la copia, deja probar en ella y la quita. Devuelve lo que se haya averiguado, o `null` si no hay figura. */
export function probar<Averiguado>(
  viva: HTMLElement,
  hacer: (copia: Figura) => Averiguado,
): Averiguado | null {
  const figura = viva.querySelector('.rayosx');
  const partes = partesDe(viva);
  const texto = viva.closest('.paginas') ?? viva;
  if (figura === null || partes === null || texto.parentElement === null) return null;

  // Partida entre dos páginas, su caja va de una a otra. El ancho es el de cualquiera de sus trozos.
  const ancho = viva.getClientRects()[0]?.width ?? 0;
  // Vacía y con sus clases, para que valgan las mismas reglas que en el texto.
  const hoja = texto === viva ? document.createElement('div') : vacio(texto);
  hoja.style.cssText += `;position:absolute;inset:0 auto auto 0;box-sizing:content-box;inline-size:${ancho}px;min-inline-size:0;max-inline-size:none;block-size:auto;margin:0;padding:0;border:0;columns:auto;overflow:hidden;visibility:hidden;pointer-events:none`;
  // Fuera del espacio de nombres de HTML, `es-rayosx` es un elemento cualquiera: no se pone en marcha, y sus reglas valen.
  const doble = document.createElementNS(null, viva.localName);
  doble.setAttribute('class', viva.className);
  const dentro = vacio(figura);
  dentro.append(partes.mesa.cloneNode(true), partes.pie.cloneNode(true));
  dentro.querySelector('.rx-hojas')?.remove();
  for (const uno of [hoja, dentro, ...dentro.querySelectorAll('[id]')]) uno.removeAttribute('id');
  doble.append(dentro);
  hoja.append(doble);
  hoja.inert = true;
  hoja.setAttribute('aria-hidden', 'true');
  // Al final. En medio, Chrome puede repasar los estilos de todo lo que hay en el libro, al ponerla y al quitarla.
  texto.parentElement.append(hoja);
  try {
    const copia = partesDe(dentro);
    return copia === null ? null : hacer(copia);
  } finally {
    hoja.remove();
  }
}
