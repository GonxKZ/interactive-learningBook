/**
 * Las plantillas con huecos de los laboratorios: `Quedan ${libres} trozos`. En la página se leen como una
 * sola frase, así que se leen enteras. Lo que saldrá en cada hueco no se sabe y cuenta como el código: ocupa
 * su sitio y ninguna regla lo mira.
 */
import type { Pieza } from '#dominio/prosa/documento.ts';
import type ts from 'typescript';
import { sitiosDe } from './alinear.ts';
import { enSuSitio, piezasDeMarcado } from './piezas.ts';

/** El carácter que Unicode reserva para «aquí va otra cosa». Nadie lo escribe en un texto. */
const HUECO = '\uFFFC';
const ENTRE_HUECOS = /(\uFFFC)/u;
/** Cómo se cita un hueco en un aviso. */
export const HUECO_CITADO = '${…}';

interface Colocado {
  readonly texto: string;
  /** Dónde está en el archivo cada carácter del texto. */
  readonly sitios: readonly number[];
}

/** El texto de la plantilla seguido, con un solo carácter en cada hueco. */
function seguido(plantilla: ts.TemplateExpression, fuente: string, desde: number): Colocado {
  let texto = '';
  const sitios: number[] = [];
  const parte = (nodo: ts.TemplateLiteralLikeNode): void => {
    texto += nodo.text;
    sitios.push(...sitiosDe(nodo.text, fuente, desde + nodo.getStart() + 1));
  };
  parte(plantilla.head);
  for (const { expression, literal } of plantilla.templateSpans) {
    texto += HUECO;
    sitios.push(desde + expression.getFullStart() - 2);
    parte(literal);
  }
  return { texto, sitios };
}

/** Las piezas de una plantilla, con sus marcas, colocadas en el archivo. */
export function piezasDePlantilla(
  plantilla: ts.TemplateExpression,
  fuente: string,
  desde: number,
  partir = piezasDeMarcado,
): Pieza[] {
  const { texto, sitios } = seguido(plantilla, fuente, desde);
  // Las marcas se leen sobre el texto seguido: un código puede abrirse antes de un hueco y cerrarse después.
  return partir(texto, texto, 0).flatMap((pieza) => {
    let siguiente = pieza.inicio;
    return pieza.texto.split(ENTRE_HUECOS).flatMap((trozo): Pieza[] => {
      const suyos = sitios.slice(siguiente, siguiente + trozo.length);
      siguiente += trozo.length;
      return trozo === HUECO
        ? suyos.map((inicio) => ({ ...pieza, clase: 'codigo', texto: HUECO_CITADO, inicio }))
        : enSuSitio({ ...pieza, texto: trozo }, suyos);
    });
  });
}
