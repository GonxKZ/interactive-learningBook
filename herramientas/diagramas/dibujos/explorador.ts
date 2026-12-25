/** Cómo se filtran miles de obras sin que se note: cada filtro es una fila de casillas, y cruzar dos es compararlas. */
import type { Diagrama } from '../diagrama.ts';
import type { Tinta } from '../tema.ts';

const ARTICULOS = '110101100101101001011011';
const CARPETA = '010100110001011100010110';
const LOS_DOS = Array.from(ARTICULOS, (bit, i) => (bit === '1' && CARPETA[i] === '1' ? '1' : '0')).join('');

const diagrama: Diagrama = {
  id: 'explorador',
  cuenta:
    'Cómo filtra el explorador de la biblioteca, en tres momentos. Al construir, el catálogo se reduce a lo que hace falta para filtrar. Al llegar al navegador, cada opción se convierte en una fila de casillas, una por obra, encendida o apagada. Con cada cambio, se cruzan las filas: queda encendido lo que lo está en todas.',
  ancho: 920,
  dibujar: (hoja) => {
    const [construir, llegar, cambiar] = hoja.fila({ x: 40, y: 40, ancho: 840, hueco: 44 }, [
      {
        numero: 1,
        titulo: 'Al construir',
        icono: 'tuerca',
        texto: 'Del catálogo se queda lo justo para filtrar y escribir cada renglón.',
        pie: 'compactar()',
      },
      {
        numero: 2,
        titulo: 'Al llegar',
        icono: 'mundo',
        texto: 'Cada opción pasa a ser una fila de casillas, una por obra.',
        pie: 'indexar()',
      },
      {
        numero: 3,
        titulo: 'Con cada clic',
        icono: 'dedo',
        texto: 'Se cruzan las filas de lo elegido y se cuenta lo que queda.',
        pie: 'explorar()',
      },
    ]);
    if (construir === undefined || llegar === undefined || cambiar === undefined) return;
    hoja.flecha([construir, 'derecha'], [llegar, 'izquierda']);
    hoja.flecha([llegar, 'derecha'], [cambiar, 'izquierda']);
    const arriba = construir.y + construir.alto + 40;
    const marco = hoja.marco(
      { x: 40, y: arriba, ancho: 840, alto: 180 },
      'Una casilla por obra: aquí, las veinticuatro primeras',
    );
    const fila = (y: number, nombre: string, bits: string, tinta: Tinta, cuantas: string): void => {
      hoja.texto({ x: 60, y: y + 2, ancho: 170 }, nombre, { tamano: 15 });
      Array.from(bits).forEach((bit, i) => {
        hoja.trazo({
          clase: 'rect',
          zona: { x: 236 + i * 21.5, y, ancho: 18, alto: 24 },
          radio: 2.5,
          relleno: bit === '1' ? tinta : 'elevado',
          borde: bit === '1' ? tinta : 'firme',
          grosor: 1.1,
        });
      });
      hoja.texto({ x: 866, y: y + 2, ancho: 100 }, cuantas, { tamano: 15, cara: 'cursiva', ancla: 'end' });
    };
    const contar = (bits: string): number => Array.from(bits).filter((bit) => bit === '1').length;
    fila(marco.y + 44, 'Es un artículo', ARTICULOS, 'firme', `${contar(ARTICULOS)} obras`);
    fila(marco.y + 82, 'Está en la carpeta 12', CARPETA, 'firme', `${contar(CARPETA)} obras`);
    hoja.trazo({
      clase: 'camino',
      d: `M60 ${marco.y + 121}H866`,
      relleno: null,
      borde: 'firme',
      grosor: 1.2,
    });
    fila(marco.y + 136, 'Las dos cosas', LOS_DOS, 'acento', `${contar(LOS_DOS)} obras`);
  },
};
export default diagrama;
