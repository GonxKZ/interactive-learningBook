/**
 * Lo que se ve de una lámina en un momento, contado con cajas, y lo que está mal en ello.
 *
 * Un dibujo hecho en un lienzo no se puede inspeccionar desde fuera: tiene que decir él qué textos ha
 * escrito y dónde. Con eso basta para comprobar, con cada pieza elegida, cada vista abierta y cada paso
 * de cada recorrido, que nada se pisa, se corta, se queda sin leer o tapa lo que el lector mira.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { IndiceDeAnatomia } from './anatomia.ts';
import { LETRA_MINIMA } from './camara.ts';
import { ampliar, contiene, seSolapan } from './geometria.ts';
import type { Caja } from './geometria.ts';

export interface RotuloVisto {
  readonly texto: string;
  /** Pieza a la que nombra; `null` si es una nota, una cota o el verbo de un vínculo. */
  readonly pieza: IdPieza | null;
  readonly caja: Caja;
  /** Cuerpo de la letra tal como se ve, en píxeles. */
  readonly cuerpo: number;
}

export interface LoQueSeVe {
  /** Superficie del dibujo: lo que se salga de ella no se ve entero. */
  readonly marco: Caja;
  /** Las piezas cuyo nombre se lee. */
  readonly piezas: readonly { readonly id: IdPieza; readonly caja: Caja }[];
  readonly rotulos: readonly RotuloVisto[];
  readonly elegida: IdPieza | null;
  /** Lo que está puesto encima del dibujo: la ficha en un teléfono, el paso de un recorrido. */
  readonly tapas: readonly Caja[];
}

/** Lo que dos cajas pueden montarse sin que se note: los navegadores redondean a su manera. */
const HOLGURA = 1;

const entre = (texto: string): string => `«${texto}»`;

export function defectosALaVista(visto: LoQueSeVe, indice: IndiceDeAnatomia): readonly string[] {
  const { marco, piezas, rotulos, elegida, tapas } = visto;
  const defectos: string[] = [];
  const apretados = rotulos.map((rotulo) => ({ ...rotulo, caja: ampliar(rotulo.caja, -HOLGURA / 2) }));
  apretados.forEach((rotulo, i) => {
    const { texto, pieza, caja, cuerpo } = rotulo;
    if (cuerpo < LETRA_MINIMA - 0.05) {
      defectos.push(`${entre(texto)} mide ${cuerpo.toFixed(1).replace('.', ',')} píxeles y no se lee`);
    }
    if (!contiene(ampliar(marco, HOLGURA / 2), caja)) defectos.push(`${entre(texto)} se sale del dibujo`);
    for (const otro of apretados.slice(i + 1)) {
      if (seSolapan(caja, otro.caja)) defectos.push(`${entre(texto)} y ${entre(otro.texto)} se pisan`);
    }
    if (pieza === null) return;
    const suyas = new Set([pieza, ...indice.ancestros(pieza).map(({ id }) => id)]);
    for (const otra of piezas) {
      if (!suyas.has(otra.id) && seSolapan(caja, otra.caja)) {
        defectos.push(`${entre(texto)} está escrito encima de la pieza ${entre(otra.id)}`);
      }
    }
    if (pieza === elegida && tapas.some((tapa) => seSolapan(caja, tapa))) {
      defectos.push(`La ficha tapa el nombre de la pieza elegida, ${entre(pieza)}`);
    }
  });
  return defectos;
}
