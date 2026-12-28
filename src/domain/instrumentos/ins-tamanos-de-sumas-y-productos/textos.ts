/** Lo que se lee al poner cada trozo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { MIDE } from './disposicion.ts';
import type { Forma, Suceso, Trozo } from './estado.ts';

export const idDeTrozo = (trozo: Trozo): IdPieza =>
  trozo.clase === 'parte'
    ? `memoria/parte-${trozo.cual + 1}`
    : trozo.clase === 'final'
      ? 'memoria/final'
      : 'memoria/cual-hay';

export const enBytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${cuantos} bytes`);

function contar(trozo: Trozo, forma: Forma, primero: boolean): string {
  switch (trozo.clase) {
    case 'parte': {
      const { tipo, desde, salta } = trozo;
      const nombre = `El \`${tipo}\``;
      if (forma === 'variant' || forma === 'optional') {
        return primero
          ? `${nombre} empieza en el byte 0 y ocupa ${enBytes(trozo.mide)}.`
          : `${nombre} empieza también en el 0, encima de lo anterior, porque nunca van a estar los dos.`;
      }
      const antes =
        forma === 'tuple' && primero ? 'En esta biblioteca, la tupla empieza por la última parte. ' : '';
      if (salta === 0) return `${antes}${nombre} empieza en el byte ${desde} y ocupa ${enBytes(trozo.mide)}.`;
      return `${nombre} tiene que empezar en un múltiplo de ${MIDE[tipo].alineacion}. Se ${salta === 1 ? 'deja 1 byte' : `dejan ${salta} bytes`} sin usar, y empieza en el ${desde}.`;
    }
    case 'indice':
      return `Detrás va el índice, que dice cuál de ellas hay. Es un byte, el ${trozo.desde}.`;
    case 'bandera':
      return `Detrás va un byte que dice si hay algo, el ${trozo.desde}.`;
    case 'final': {
      const total = trozo.desde + trozo.mide;
      return trozo.mide === 0
        ? `Mide ${total}, que ya es múltiplo de ${trozo.alineacion}. No hay que añadir nada.`
        : `Van ${trozo.desde} y se rellena hasta ${total}, para que el siguiente de un array empiece en un múltiplo de ${trozo.alineacion}.`;
    }
  }
}

export function narrar(suceso: Suceso): Narracion {
  if (suceso.tipo === 'acabado') return { texto: 'Ya está todo en su sitio.' };
  const { trozo, forma, primero } = suceso;
  return {
    texto: contar(trozo, forma, primero),
    categoria: 'implementacion',
    piezas: ['memoria', idDeTrozo(trozo)],
  };
}
