/**
 * Las plantillas con huecos de los laboratorios: `Quedan ${libres} trozos`. En la página se leen como una
 * sola frase, así que se leen enteras. Lo que saldrá en cada hueco no se sabe y cuenta como el código: ocupa
 * su sitio y ninguna regla lo mira.
 */
import type { Pieza } from '#dominio/prosa/documento.ts';
import type ts from 'typescript';
import { alinear } from './alinear.ts';
import { piezasDeMarcado } from './piezas.ts';

/** El carácter que Unicode reserva para «aquí va otra cosa». Nadie lo escribe en un texto. */
const HUECO = '\uFFFC';
/** Cómo se cita un hueco en un aviso. */
const HUECO_CITADO = '${…}';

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
    for (const tramo of alinear(nodo.text, fuente, desde + nodo.getStart() + 1)) {
      texto += tramo.texto;
      for (let indice = 0; indice < tramo.texto.length; indice += 1) sitios.push(tramo.inicio + indice);
    }
  };
  parte(plantilla.head);
  for (const { expression, literal } of plantilla.templateSpans) {
    texto += HUECO;
    sitios.push(desde + expression.getFullStart() - 2);
    parte(literal);
  }
  return { texto, sitios };
}

/** Las piezas de una plantilla, con su marcado, colocadas en el archivo. */
export function piezasDePlantilla(plantilla: ts.TemplateExpression, fuente: string, desde: number): Pieza[] {
  const { texto, sitios } = seguido(plantilla, fuente, desde);
  // El marcado se lee sobre el texto seguido: un código puede abrirse antes de un hueco y cerrarse después.
  return piezasDeMarcado(texto, texto, 0).flatMap((pieza) => {
    const trozos: Pieza[] = [];
    for (const [indice, caracter] of pieza.texto.split('').entries()) {
      const inicio = sitios[pieza.inicio + indice] ?? 0;
      const ultimo = trozos.at(-1);
      if (caracter === HUECO) trozos.push({ ...pieza, clase: 'codigo', texto: HUECO_CITADO, inicio });
      else if (
        ultimo !== undefined &&
        ultimo.texto !== HUECO_CITADO &&
        ultimo.inicio + ultimo.texto.length === inicio
      )
        trozos[trozos.length - 1] = { ...ultimo, texto: ultimo.texto + caracter };
      else trozos.push({ ...pieza, texto: caracter, inicio });
    }
    return trozos;
  });
}
