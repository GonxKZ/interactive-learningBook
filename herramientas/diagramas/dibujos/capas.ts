/** Las capas del programa: quién puede usar a quién. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'capas',
  cuenta:
    'Las capas del programa, de fuera adentro. Las páginas juntan todas las piezas. Debajo están lo que se ve y lo que lee y guarda datos. Más adentro, lo que se puede pedir. En el centro, lo que calcula, que no conoce a ninguna de las demás. Las flechas van siempre hacia dentro.',
  ancho: 920,
  dibujar: (hoja) => {
    const juntan = hoja.caja(
      { x: 150, y: 34, ancho: 620, alto: 92 },
      {
        ...{ titulo: 'Donde se junta todo', icono: 'red' },
        texto: 'Las páginas, y el único sitio que enchufa unas piezas con otras.',
        pie: 'src/pages/ · src/ui/composicion/',
      },
    );
    const seVe = hoja.caja(
      { x: 40, y: 186, ancho: 400, alto: 112 },
      {
        ...{ titulo: 'Lo que se ve', icono: 'ojo' },
        texto: 'El papel, los dibujos, los botones y cómo se mueve cada cosa.',
        pie: 'src/ui/',
      },
    );
    const guarda = hoja.caja(
      { x: 480, y: 186, ancho: 400, alto: 112 },
      {
        ...{ titulo: 'Lo que lee y guarda', icono: 'servidor' },
        texto: 'El disco cuando se construye. La memoria del navegador cuando se lee.',
        pie: 'src/infrastructure/',
      },
    );
    const pide = hoja.caja(
      { x: 210, y: 354, ancho: 500, alto: 74 },
      { titulo: 'Lo que se puede pedir', icono: 'lista', pie: 'src/application/', tono: 'acento' },
    );
    const calcula = hoja.caja(
      { x: 210, y: 466, ancho: 500, alto: 74 },
      { titulo: 'Lo que calcula: reglas y simulaciones', icono: 'chip', pie: 'src/domain/', tono: 'tinta' },
    );
    hoja.flecha([juntan, 'abajo', 90 / 620], [seVe, 'arriba', 0.5]);
    hoja.flecha([juntan, 'abajo', 530 / 620], [guarda, 'arriba', 0.5]);
    hoja.flecha([seVe, 'abajo', 0.65], [pide, 'arriba', 90 / 500]);
    hoja.flecha([guarda, 'abajo', 0.35], [pide, 'arriba', 410 / 500]);
    hoja.flecha([pide, 'abajo'], [calcula, 'arriba']);
    hoja.texto(
      { x: 40, y: 468, ancho: 150 },
      'Aquí no hay navegador, ni reloj, ni azar. Por eso una simulación puede volver atrás y repetirse.',
      { tamano: 13.5, cara: 'cursiva', tinta: 'secundaria' },
    );
    hoja.texto(
      { x: 736, y: 468, ancho: 150 },
      'Las flechas van siempre hacia dentro. El compilador y una regla lo vigilan.',
      { tamano: 13.5, cara: 'cursiva', tinta: 'secundaria' },
    );
  },
};
export default diagrama;
