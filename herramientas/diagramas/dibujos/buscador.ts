/** Qué pasa mientras alguien escribe en el índice del libro. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'buscador',
  cuenta:
    'Cómo se busca. Lo que se escribe va a la vez a dos sitios. El índice de nombres, que cabe en la memoria del navegador, contesta en el acto. El texto entero de las páginas llega un poco después. Delante va lo que se llama así; detrás, lo que lo menciona.',
  ancho: 920,
  dibujar: (hoja) => {
    const escribe = hoja.caja(
      { x: 40, y: 116, ancho: 190, alto: 100 },
      {
        titulo: 'Escribes',
        icono: 'lupa',
        texto: '«lineas de cache», con prisa y sin tildes.',
        tono: 'acento',
      },
    );
    const marco = hoja.marco({ x: 300, y: 36, ancho: 330, alto: 214 }, 'El índice de nombres');
    const partes: readonly (readonly [string, string])[] = [
      ['1', 'Términos, capítulos, láminas y laboratorios'],
      ['2', 'Apartados y piezas de cada lámina'],
      ['3', 'Las obras, solo si alguien las busca'],
    ];
    partes.forEach(([numero, dicho], i) => {
      const y = 74 + i * 56;
      hoja.trazo({
        clase: 'rect',
        zona: { x: 316, y, ancho: 298, alto: 46 },
        radio: 5,
        relleno: 'elevado',
        borde: i === 2 ? 'linea' : 'firme',
        grosor: 1.2,
        ...(i === 2 && { rayas: '5 4' }),
      });
      hoja.trazo({
        clase: 'texto',
        x: 336,
        y: y + 30,
        tamano: 19,
        tinta: 'acento',
        ancla: 'middle',
        renglon: [{ texto: numero, cara: 'firme' }],
      });
      hoja.texto({ x: 356, y: y + (i === 0 ? 4 : 14), ancho: 246 }, dicho, { tamano: 14 });
    });
    const texto = hoja.caja(
      { x: 300, y: 282, ancho: 330 },
      {
        titulo: 'El texto de las páginas',
        icono: 'libro',
        texto: 'Todo lo escrito, para lo que no tiene nombre.',
      },
    );
    const sale = hoja.caja(
      { x: 706, y: 74, ancho: 174, alto: 152 },
      {
        titulo: 'Sale en orden',
        texto: 'Primero lo que se llama así. Después lo que lo menciona. Y a la derecha, su página.',
        tono: 'tinta',
      },
    );
    hoja.flecha(
      [escribe, 'derecha', 0.34],
      [marco, 'izquierda', (escribe.y + escribe.alto * 0.34 - marco.y) / marco.alto],
    );
    hoja.flecha([escribe, 'abajo'], [texto, 'izquierda']);
    hoja.flecha(
      [marco, 'derecha', (150 - marco.y) / marco.alto],
      [sale, 'izquierda', (150 - sale.y) / sale.alto],
      { texto: 'en el\nacto' },
    );
    hoja.flecha([texto, 'derecha'], [sale, 'abajo'], { texto: 'un poco\ndespués', lado: 'abajo' });
  },
};
export default diagrama;
