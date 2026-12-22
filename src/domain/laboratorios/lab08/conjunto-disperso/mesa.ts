/** La mesa `lab08/conjunto-disperso`: un conjunto hecho con dos arrays que se señalan. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import { GUARDA } from '../comun/piezas.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { MesaDelConjunto } from './tipos.ts';

export const mesaDelConjunto: MesaDelConjunto = {
  ficha: {
    id: 'lab08/conjunto-disperso',
    titulo: 'El conjunto disperso',
    resumen:
      'Un conjunto de números pequeños hecho con dos arrays que se señalan el uno al otro, comparado con un mapa de bits y con una tabla hash.',
    representa: [
      'Las operaciones de Briggs y Torczon con enteros de 32 bits: cada lectura y cada escritura es la que hace el programa equivalente en C++, en el mismo orden y en las mismas direcciones.',
      'La memoria que nadie ha limpiado, que puede tener dentro cualquier índice.',
      'Una colocación en la que `n` y cada array empiezan en una línea de 64 bytes. Con `n` pegado a `denso`, algunas preguntas tocarían una línea menos.',
      'Los handles con generación, desde cero hasta ocho bits, y lo que pasa cuando la generación da la vuelta.',
      'Una caché de un nivel con LRU, la del laboratorio de microarquitectura, por la que pasan todos los accesos.',
    ],
    omite: [
      'La limpieza de `n`, de las generaciones, del mapa de bits y de la tabla antes de empezar. Con la memoria sin limpiar, lo sucio son `denso` y `disperso`, y su basura es siempre menor que el universo. En un programa podría ser cualquier número, y la comprobación lo descarta igual.',
      'Lo que tarda cada acceso. Un procesador real adelanta trabajo mientras espera, y dos operaciones con las mismas líneas pueden tardar distinto.',
      'La prebúsqueda del procesador, que al recorrer `denso` o el mapa de bits pediría la línea siguiente antes de que hiciera falta.',
      'La instrucción que cuenta ceros. El mapa de bits lee las mismas líneas con ella o sin ella, pero no mira los bits de uno en uno.',
      'Que en C++ leer memoria dinámica sin inicializar es comportamiento indefinido. El programa con el que se ha comprobado la mesa escribe antes la basura a propósito.',
    ],
    matices: [GUARDA],
    fuentes: [
      {
        recurso: 'briggs-torczon-1993-sparse-sets-ref',
        lugar: 'la estructura y las operaciones que recoge Cox: el artículo no es de acceso libre',
      },
      {
        recurso: 'cox-2008-sparse-sets',
        lugar:
          'la estructura y la comprobación `sparse[i] < n && dense[sparse[i]] == i`; el borrado, en el comentario de «drew» del 14 de marzo de 2008',
      },
      {
        recurso: '04-guia_curso-2018-floooh-handles',
        lugar: 'actualización del 28 de noviembre de 2018, sobre el contador de generación de cada ranura',
      },
      { recurso: 'mehlhorn-sanders-2007-toolbox', lugar: '§4.3, borrado en una tabla con sondeo lineal' },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDelConjunto);
