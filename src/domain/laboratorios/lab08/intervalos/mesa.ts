/** La mesa `lab08/intervalos`: cuánto suman unos elementos seguidos, guardados de cinco maneras. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import { GUARDA } from '../comun/piezas.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { MesaDeIntervalos } from './tipos.ts';

export const mesaDeIntervalos: MesaDeIntervalos = {
  ficha: {
    id: 'lab08/intervalos',
    titulo: 'Sumas de intervalos',
    resumen:
      'Cuánto suman los elementos del 3 al 60 cuando los números no paran de cambiar: en un array, en una tabla de sumas, en un árbol de Fenwick y en uno de segmentos, con notas y sin ellas.',
    representa: [
      'Un array, una tabla con las sumas ya hechas, un árbol de Fenwick, un árbol de segmentos que se recorre de abajo arriba y otro con notas, que se recorre de arriba abajo.',
      'Cada lectura y cada escritura del programa equivalente en C++, en el mismo orden y en los mismos bytes.',
      'Números de 8 bytes en un array que empieza en una línea de caché. La nota va al lado de su suma.',
      'Una caché de un nivel con LRU, la del laboratorio de microarquitectura, por la que pasan todos los accesos.',
    ],
    omite: [
      'Lo que tarda cada acceso. El procesador puede sumar varios números de un array a la vez y adelantarse a pedir las líneas que siguen, así que leer más no siempre es tardar más.',
      'Las cantidades que no son una potencia de dos. El árbol de Fenwick y el de segmentos de abajo arriba también valen para ellas, pero entonces no sale un solo árbol, sino varios juntos.',
      'Otras maneras de añadir algo a un tramo sin dejar notas: con dos árboles de Fenwick, o rehaciendo cada casilla del de segmentos una sola vez. Aquí se va elemento por elemento.',
      'Los nodos anchos, con tantos números como caben en una línea, que bajan mucho la altura del árbol de segmentos.',
      'Lo que cuesta construir cada estructura, y los accesos a la pila del árbol con notas, que se llama a sí mismo.',
    ],
    matices: [GUARDA],
    fuentes: [
      {
        recurso: 'fenwick-1993-bit-tr88',
        lugar: 'pp. 1-4, la tabla, la lectura de una suma acumulada y el cambio de un elemento',
      },
      {
        recurso: 'slotin-2022-alg-12_segment_trees',
        lugar: '«Bottom-Up Implementation» y «Fenwick trees»',
      },
      {
        recurso: 'cpalg-2026-segment_tree',
        lugar: '«More complex queries», el máximo de un tramo, y «Range updates (Lazy Propagation)»',
      },
      {
        recurso: 'cpalg-2026-fenwick_tree_bit',
        lugar: '«One-based indexing approach» y «Range operations»',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeIntervalos);
