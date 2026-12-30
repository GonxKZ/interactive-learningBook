/**
 * Un texto que no cabe en su sitio sigue a la vuelta.
 *
 * El texto va en columnas del alto que haya (`vuelta.css`) y las que no caben quedan a la derecha, tapadas. Se corta
 * siempre entre dos líneas, como en cualquier columna: nadie tiene que decir por dónde. Una palabra en la última
 * línea, «sigue», pasa a las columnas siguientes.
 */
export interface Vuelta {
  /** Mira si cabe todo y si hay que escribir «sigue». Se llama al cambiar el texto, el tamaño o lo que se lee. */
  readonly medir: () => void;
  /** Pasa a las columnas donde está algo de dentro del texto. */
  readonly irA: (donde: HTMLElement) => void;
}

/**
 * Escribe algo solo si no es lo que ya pone. Se cambian las letras y no el nodo: con un nodo nuevo, el navegador vuelve a
 * mirar los estilos con `:has()` de medio capítulo.
 */
export function escribir(donde: HTMLElement, que: string): void {
  if (donde.textContent === que) return;
  const { childNodes, firstChild } = donde;
  if (childNodes.length === 1 && firstChild instanceof Text) firstChild.data = que;
  else donde.textContent = que;
}

/**
 * @param raiz Lleva `data-sigue` cuando hay más: es lo que deja libre la última línea.
 * @param boton El que dice «sigue», escondido de partida con `hidden`.
 * @param leyendo El texto que se está leyendo, que puede cambiar.
 */
export function ponerVuelta(
  raiz: HTMLElement,
  boton: HTMLButtonElement,
  leyendo: () => HTMLElement | undefined,
): Vuelta {
  const pasoDe = (texto: HTMLElement): number =>
    texto.clientWidth + (Number.parseFloat(getComputedStyle(texto).columnGap) || 0);
  const acaba = (texto: HTMLElement, por: number): boolean => por >= texto.scrollWidth - 8;

  // De aquí en adelante se esconde con el estilo. Hay reglas con `:has([hidden])`, y tocarlo cuesta lo mismo que un nodo.
  boton.style.display = 'none';
  boton.hidden = false;
  const medir = (): void => {
    const texto = leyendo();
    if (texto === undefined) return;
    // Primero se mira si cabe todo sin la última línea. Al quitarla puede haber una columna menos, y el navegador echa el
    // texto atrás, así que después se vuelve a donde se iba.
    const donde = texto.scrollLeft;
    raiz.toggleAttribute('data-sigue', false);
    const sigue = !acaba(texto, texto.clientWidth);
    raiz.toggleAttribute('data-sigue', sigue);
    if (sigue && texto.scrollLeft !== donde) texto.scrollLeft = donde;
    boton.style.display = sigue ? '' : 'none';
    escribir(boton, acaba(texto, texto.scrollLeft + pasoDe(texto)) ? 'desde el principio' : 'sigue');
  };

  boton.addEventListener('click', () => {
    const texto = leyendo();
    if (texto === undefined) return;
    const siguiente = texto.scrollLeft + pasoDe(texto);
    texto.scrollLeft = acaba(texto, siguiente) ? 0 : siguiente;
    medir();
  });

  return {
    medir,
    irA: (donde) => {
      const texto = leyendo();
      if (texto === undefined) return;
      const paso = pasoDe(texto);
      texto.scrollLeft = Math.floor((donde.offsetLeft + 1) / paso) * paso;
      medir();
    },
  };
}
