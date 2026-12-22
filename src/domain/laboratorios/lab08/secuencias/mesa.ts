/** La mesa `lab08/secuencias`: una fila de números en un vector y en una lista. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import { GUARDA } from '../comun/piezas.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { MesaDeSecuencias } from './tipos.ts';

export const mesaDeSecuencias: MesaDeSecuencias = {
  ficha: {
    id: 'lab08/secuencias',
    titulo: 'Vectores y listas',
    resumen:
      'La misma fila de números en un `std::vector` y en una `std::list`: lo que cuesta recorrerla, meter uno en medio y añadir mil, y qué pasa con la dirección que alguien se había guardado.',
    representa: [
      'El `std::vector` y el `std::list` de la biblioteca de GCC 15, con números de 8 bytes: los mismos accesos a los mismos bytes, contrastados con los contenedores de verdad.',
      'El `malloc` de glibc 2.43, que decide dónde cae cada bloque y cada nodo y qué huecos se vuelven a usar.',
      'Un vector que crece la mitad y otro que crece de dieciséis en dieciséis. Hacen lo mismo que el de GCC y solo cambia cuánto piden.',
      'Una lista que se ha ordenado: los nodos siguen donde se crearon y se recorren en otro orden.',
      'Una caché de un nivel con LRU, la del laboratorio de microarquitectura, por la que pasan todos los accesos.',
    ],
    omite: [
      'Lo que tarda cada acceso. El procesador se adelanta a pedir las líneas que van seguidas y puede sumar varios números a la vez, y las dos cosas ayudan al vector más de lo que dicen las cuentas.',
      'El orden en que copia `memmove`. Aquí va de línea en línea; el de verdad depende del tamaño y del procesador. Los bytes que lee y escribe son los mismos.',
      'Los accesos que hace `malloc` por dentro, y las direcciones que da por encima de 128 KiB, que se piden aparte al sistema.',
      'Los elementos que no se pueden copiar byte a byte. Con ellos una mudanza llama a un constructor por cada uno.',
      'Las variantes entre el vector y la lista: el búfer circular, las listas por bloques y `std::deque`.',
    ],
    matices: [GUARDA],
    fuentes: [
      {
        recurso: '07-spec-2023-wg21-cpp23-n4950',
        lugar:
          '§24.3.11.5, qué punteros dejan de valer al meter y al quitar en un vector; §24.3.10.4 y §24.3.10.5, los de una lista, también al ordenarla; §6.7.5.1, usar un puntero a memoria devuelta',
      },
      {
        recurso: 'morin-ods-2015',
        lugar:
          '§2.1.2, el lema 2.1 sobre lo que cuestan todas las mudanzas juntas; §3.2, la lista con un nodo de relleno',
      },
      {
        recurso: 'mit-6006-2020-lec02',
        lugar: '«Dynamic Array Sequence», y la tabla de costes del final',
      },
      {
        recurso: 'slotin-2022-alg-06_prefetching',
        lugar: 'la prebúsqueda por hardware, que solo acierta con patrones sencillos',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeSecuencias);
