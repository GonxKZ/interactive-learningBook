/**
 * De una escena compuesta con el juego de dibujo sale la estampa de una lámina: el SVG, dónde ha quedado
 * cada pieza y a qué anchura deja de leerse cada letra.
 */
import { LETRA_MINIMA } from '#dominio/anatomia/camara.ts';
import type { Estampa } from '../anatomia/estampa.ts';
import { piezasDe, rotulosDe } from './escena.ts';
import type { Escena } from './escena.ts';
import { anchoParaSuNumero, cuerposDe, Dibujo } from './pintar.tsx';
import type { VinculoPintado } from './pintar.tsx';

/** Anchura en píxeles a la que un cuerpo del lienzo se ve a `LETRA_MINIMA`. */
const anchoParaLeer = (escena: Escena, cuerpo: number): number =>
  Math.ceil((LETRA_MINIMA * escena.ancho) / cuerpo);

/**
 * Anchura a la que se leen los números de la leyenda en el dibujo entero: por debajo, el dibujo se
 * desliza en lugar de encoger, porque sin sus números la leyenda no serviría de nada.
 */
export function anchoMinimoDe(escena: Escena): number {
  const numerados = rotulosDe(escena.elementos).filter((rotulo) => rotulo.numero !== null);
  if (numerados.length === 0) return 0;
  return anchoParaLeer(escena, Math.max(...numerados.map((rotulo) => rotulo.cuerpo)));
}

/**
 * Sin JavaScript, un rótulo que en pantalla mediría menos de `LETRA_MINIMA` se esconde con una consulta
 * de contenedor. Con JavaScript lo decide la cámara, que además sabe cuánto se ha acercado.
 */
export function estiloDeLegibilidad(escena: Escena, lamina: string): string {
  const suya = `.lamina[data-lamina="${lamina}"]:not([data-viva])`;
  // En su propia página, el dibujo nunca es más estrecho que su anchura mínima: lo que se lee a esa anchura se
  // lee siempre. En una página del libro entra entero, y puede ser más estrecho.
  const minimo = anchoMinimoDe(escena);
  const nombres = cuerposDe(escena)
    .map((cuerpo) => ({ cuerpo, umbral: anchoParaLeer(escena, cuerpo) }))
    .map(({ cuerpo, umbral }) => {
      const dentro = umbral > minimo ? suya : `.paginas ${suya}`;
      const con = (atributo: string): string => `${dentro} [${atributo}="${String(cuerpo)}"]`;
      return `@container (width < ${String(umbral)}px){${con('data-cuerpo')}{visibility:hidden}${con('data-en-vez-de')}{visibility:visible}}`;
    });
  // Van detrás: el número de una pieza que se quita se quita con ella.
  const sinSitio = piezasDe(escena.elementos).flatMap(
    (pieza) => anchoParaSuNumero(pieza, escena.ancho) ?? [],
  );
  const piezas = [...new Set(sinSitio)].map((ancho) => {
    const sin = `.paginas ${suya} [data-cabe-desde="${String(ancho)}"]`;
    return `@container (width < ${String(ancho)}px){${sin},${sin} *{visibility:hidden}}`;
  });
  return [...nombres, ...piezas].join('');
}

export function estampar(escena: Escena, lamina: string, vinculos: readonly VinculoPintado[]): Estampa {
  return {
    nodo: <Dibujo escena={escena} prefijo={lamina} vinculos={vinculos} />,
    titulo: escena.titulo,
    ancho: escena.ancho,
    alto: escena.alto,
    anchoMinimo: anchoMinimoDe(escena),
    estilos: estiloDeLegibilidad(escena, lamina),
    piezas: piezasDe(escena.elementos).map(({ id, dentroDe, caja }) => ({ id, dentroDe, caja })),
    rotulos: rotulosDe(escena.elementos)
      .filter(({ cuerpo }) => cuerpo >= LETRA_MINIMA)
      .map(({ renglones, para, clase, caja, cuerpo }) => ({
        texto: renglones.map(({ texto }) => texto).join(' '),
        pieza: clase === 'nombre' ? para : null,
        caja,
        cuerpo,
      })),
  };
}
