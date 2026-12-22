/** La mesa `lab08/tablas`: cuatro maneras de guardar claves según su huella. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import { GUARDA } from '../comun/piezas.ts';
import { escenarios } from './escenarios.ts';
import { motor } from './motor.ts';
import type { MesaDeTablas } from './tipos.ts';

export const mesaDeTablas: MesaDeTablas = {
  ficha: {
    id: 'lab08/tablas',
    titulo: 'Tablas hash por dentro',
    resumen:
      'Una tabla con listas enlazadas y tres que guardan las claves en sus propias casillas: con bytes de control, como las de Abseil, con sondeo lineal y con Robin Hood.',
    representa: [
      'Cada lectura y cada escritura del programa equivalente en C++, en el mismo orden y en los mismos bytes.',
      'Dónde deja el `malloc` de glibc 2.43 los arrays y los nodos, también cuando el montón ya se ha usado. Lo primero que da empieza a 16 bytes del principio de una línea, y se puede cambiar a 0, 32 o 48.',
      'Los bytes de control con siete bits de la huella, la comparación de dieciséis a la vez, las lápidas y el límite de siete octavos.',
      'El crecimiento entero: la tabla nueva, el traslado de cada clave y la devolución de la vieja.',
      'Una caché de un nivel con LRU, la del laboratorio de microarquitectura, por la que pasan todos los accesos.',
    ],
    omite: [
      'Lo que tarda cada acceso, y lo que el procesador adelanta mientras espera.',
      'Que en Abseil un grupo puede empezar en cualquier casilla. Aquí empiezan de dieciséis en dieciséis, que es como se explican mejor.',
      'Que Abseil limpia las lápidas sin pedir otra tabla mientras las claves no pasen de 25 de cada 32 casillas. Aquí solo se rehace del mismo tamaño si las claves, con la que entra, no pasan de la mitad de las que caben. Si pasan, se dobla.',
      'Los accesos del propio asignador, y los de la cabecera de la tabla, que se supone en registros.',
      'Una función hash resistente. La de la mesa mezcla bien, pero quien viera bastantes huellas podría averiguar la semilla. Para eso están funciones como SipHash.',
    ],
    matices: [GUARDA],
    fuentes: [
      {
        recurso: 'abseil-2026-swisstables',
        lugar: '«Metadata Layout», «Metadata Information» y «Metadata Lookup»',
      },
      {
        recurso: 'abseil-2026-containers',
        lugar: '`absl::flat_hash_map`, «Guarantees»: al crecer dejan de valer los punteros a sus elementos',
      },
      {
        recurso: 'mehlhorn-sanders-2007-toolbox',
        lugar: '§4.3, borrado con marcas y borrado que cierra el hueco',
      },
      {
        recurso: 'celis-1986-robin-hood',
        lugar:
          '§2.1, la regla al insertar y por qué la media no cambia; la tesis la analiza con sondeo al azar, y aquí se aplica al sondeo lineal',
      },
      {
        recurso: '07-spec-2023-wg21-cpp23-n4950',
        lugar:
          '§24.2.8.1: al crecer, las referencias a los elementos de `std::unordered_map` siguen valiendo',
      },
    ],
  },
  motor,
  escenarios,
};

export default registrar(mesaDeTablas);
