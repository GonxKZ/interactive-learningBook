/**
 * Los colores con los que pinta el lienzo. Salen todos de `tokens.css`, tal como los resuelve el navegador
 * para el volumen y el tema en que está la caja. Quien quiera cambiar el aspecto de la caja cambia esto,
 * `lienzo.ts` y la hoja de estilos, y no toca ni el motor ni la geometría.
 */
export interface Tinta {
  readonly papel: string;
  readonly hundido: string;
  readonly tinta: string;
  readonly secundaria: string;
  readonly linea: string;
  readonly acento: string;
  readonly acentoSuave: string;
  readonly acentoTenue: string;
}

const TOKENS: Readonly<Record<keyof Tinta, string>> = {
  papel: '--papel-elevado',
  hundido: '--papel-hundido',
  tinta: '--tinta',
  secundaria: '--tinta-secundaria',
  linea: '--linea-firme',
  acento: '--acento',
  acentoSuave: '--acento-suave',
  acentoTenue: '--acento-tenue',
};

/**
 * Un token es un texto como `light-dark(…)`, que el lienzo no entiende. Puesto como color de un elemento, el
 * navegador lo resuelve.
 */
export function leerTinta(donde: HTMLElement): Tinta {
  const muestra = document.createElement('span');
  muestra.hidden = true;
  donde.append(muestra);
  const leer = (token: string): string => {
    muestra.style.color = `var(${token})`;
    return getComputedStyle(muestra).color;
  };
  const tinta: Tinta = {
    papel: leer(TOKENS.papel),
    hundido: leer(TOKENS.hundido),
    tinta: leer(TOKENS.tinta),
    secundaria: leer(TOKENS.secundaria),
    linea: leer(TOKENS.linea),
    acento: leer(TOKENS.acento),
    acentoSuave: leer(TOKENS.acentoSuave),
    acentoTenue: leer(TOKENS.acentoTenue),
  };
  muestra.remove();
  return tinta;
}
