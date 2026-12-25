import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { nombreDe } from './memoria.ts';
import { motor } from './motor.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

const loQueCambia = ({ estado: { rota, a } }: Final<Estado>): string =>
  rota === null ? 'no se cambia nada constante' : `se cambia \`${nombreDe(rota, a)}\`, que era constante`;

export const mesaDeLaTabla: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tabla-de-calificacion',
    titulo: 'La tabla de los `const`',
    resumen:
      'Dieciséis conversiones entre punteros a puntero que solo se distinguen en sus `const`. Con cada una se puede probar a cambiar algo que era constante, solo con líneas que compilan.',
    representa: [
      'Qué conversiones compilan en C++ y cuáles en C.',
      'Qué se puede hacer por un puntero, que depende solo de su tipo.',
      'Cómo se llega a escribir en una constante cuando una conversión deja un hueco.',
    ],
    omite: [
      'El `const` del propio nombre, que no cuenta en una conversión porque lo que se copia es la dirección.',
      'Lo que pasa después de cambiar una constante. El comportamiento es indefinido, y puede que ni se note.',
      'Los punteros con más pisos. La regla es la misma, y mira todos los que hay entre el `const` nuevo y el nombre.',
    ],
    fuentes: [
      { recurso: NORMA, lugar: '§7.3.6, párr. 3' },
      { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.17.2, párr. 1' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'el-hueco',
      titulo: 'Un `const` de más',
      invitacion:
        'La conversión no compila, y aquí se obliga con un molde. Ejecuta las demás líneas, que compilan todas, y mira a quién le toca la `X`. Al lado está la misma con un `const` más.',
      configuracion: { de: 'abierto', a: 'letra', lenguaje: 'cpp' },
      comparar: {
        rotulos: ['A `char const**`', 'A `char const* const*`'],
        configuracion: { de: 'abierto', a: 'cerrado', lenguaje: 'cpp' },
      },
      horizonte: 3,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Con cuál se acaba cambiando una letra constante?',
        opciones: ['Con las dos', 'Solo con `char const**`', 'Solo con `char const* const*`', 'Con ninguna'],
        correcta: ([hueco, cerrado]) =>
          hueco.estado.rota === null
            ? cerrado.estado.rota === null
              ? 3
              : 2
            : cerrado.estado.rota === null
              ? 1
              : 0,
        explicacion: ([hueco, cerrado]) =>
          `Con la primera ${loQueCambia(hueco)}. \`q\` guarda en \`p\` la dirección de una constante, y \`p\` puede escribir en ella. Con la segunda ${loQueCambia(cerrado)}, porque \`*q\` está cerrado y esa línea ya no compila.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'en-c',
      titulo: 'La misma en C',
      invitacion:
        'Compara las dos tablas. La conversión que está marcada compila en C++ y no en C. Prueba todas las líneas en los dos lados.',
      configuracion: { de: 'abierto', a: 'cerrado', lenguaje: 'cpp' },
      comparar: {
        rotulos: ['En C++', 'En C'],
        configuracion: { de: 'abierto', a: 'cerrado', lenguaje: 'c' },
      },
      horizonte: 2,
      prediccion: {
        segun: 'todas-las-historias',
        pregunta: '¿Qué constante se puede cambiar con esa conversión?',
        opciones: ['`p`', '`fija`', 'Cualquiera de las dos', 'Ninguna'],
        correcta: (finales) => {
          const rotas = new Set(finales.flatMap(({ estado: { rota } }) => rota ?? []));
          if (rotas.has('p')) return rotas.has('otra') ? 2 : 0;
          return rotas.has('otra') ? 1 : 3;
        },
        explicacion: ([final]) =>
          `Al final ${loQueCambia(final)}. C rechaza dos conversiones que no tienen ningún peligro, esta y la de \`char* const*\` a \`char const* const*\`.`,
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'elige-dos-tipos',
      titulo: 'Elige dos tipos',
      invitacion:
        'Elige una casilla que no compile y busca las líneas con las que se cambia una constante. Después prueba con una que sí, y verás que no hay manera.',
      configuracion: { de: 'medio', a: 'abierto', lenguaje: 'cpp' },
      horizonte: 4,
      fotogramas: [0, 1, 2],
    },
  ],
};

export default registrar(mesaDeLaTabla);
