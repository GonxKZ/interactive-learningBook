/** La mesa `lab08/arboles`: un rojinegro, un B-tree y un array ordenado con las mismas claves. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import { GUARDA } from '../comun/piezas.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { MesaDeArboles } from './tipos.ts';

export const mesaDeArboles: MesaDeArboles = {
  ficha: {
    id: 'lab08/arboles',
    titulo: 'Árboles y líneas de caché',
    resumen:
      'Las mismas claves en un árbol rojinegro, en un B-tree y en un array ordenado: cómo se busca, cómo se equilibran al poner y al quitar, y qué líneas de memoria toca cada uno.',
    representa: [
      'Un árbol rojinegro con el nodo de `std::set` en libstdc++, de cuarenta bytes. Después de cada operación tiene la misma forma, los mismos colores y los nodos en las mismas direcciones.',
      'Un B-tree de 4, 8, 16 o 32 hijos, con las particiones, los préstamos y las fusiones completas.',
      'Dónde deja cada nodo el `malloc` de glibc 2.43, recién hecho el árbol y después de quitar y poner muchas claves. Lo primero que da empieza a 16 bytes del principio de una línea, y se puede cambiar a 0, 32 o 48.',
      'Cada lectura y cada escritura del programa equivalente en C++, en el mismo orden y en los mismos bytes.',
      'Una caché de un nivel con LRU, la del laboratorio de microarquitectura, por la que pasan todos los accesos.',
    ],
    omite: [
      'Lo que tarda cada acceso, y lo que el procesador adelanta mientras espera: puede empezar a bajar por una rama antes de saber si es la buena.',
      'La prebúsqueda, que al recorrer un array o unos nodos seguidos trae las líneas antes de que hagan falta.',
      'Que las hojas de un B-tree no necesitan sitio para los hijos, y hay programas que se lo ahorran. Aquí todos los nodos miden lo mismo.',
      'La búsqueda binaria o vectorial dentro del nodo. Aquí se miran las claves de una en una, que es lo que cuenta la mesa como comparaciones.',
      'El reparto a partes iguales entre dos hermanos, que es como lo describieron Bayer y McCreight. Aquí el que tiene de más pasa una sola clave.',
      'Los accesos del asignador, y la raíz y la cuenta, que se suponen en registros.',
    ],
    matices: [GUARDA],
    fuentes: [
      {
        recurso: 'guibas-sedgewick-1978-rbtree',
        lugar: '§1, los nodos rojos como parte del nodo de arriba, y el cambio de color como partición',
      },
      {
        recurso: 'bayer-mccreight-1970-btrees',
        lugar:
          '§4, partir una página al insertar, y §6, juntar dos hermanas o repartir entre ellas al borrar',
      },
      {
        recurso: '07-spec-2023-wg21-cpp23-n4950',
        lugar:
          '§24.2.7.1, párr. 175: al borrar de un `std::set` solo dejan de valer las referencias a lo borrado',
      },
      {
        recurso: 'rao-ross-2000-csb',
        lugar: '§2, en los B+-tree, el nodo del tamaño de una línea de caché',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeArboles);
