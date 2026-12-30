import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { disponer } from './lambda.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const PASOS = 4;

const pide = ({ estado }: Final<Estado>): boolean => estado.peticiones > 0;
const mide = ({ estado }: Final<Estado>): number => disponer(estado.capturas).bytes;

/** 0, las dos; 1, solo la primera; 2, ninguna; 3, solo la segunda. */
const quienPide = ([una, otra]: readonly [Final<Estado>, Final<Estado>]): number =>
  pide(una) ? (pide(otra) ? 0 : 1) : pide(otra) ? 3 : 2;

const QUIEN_PIDE = ['Las dos', 'Solo `std::function`', 'Ninguna'] as const;
const LAS_DOS_CAJAS = ['En `std::function`', 'En la que solo se mueve'] as const;

export const mesaDeLasCajas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-memoria-que-pide-function',
    titulo: 'La memoria que pide una función',
    resumen:
      'Elige qué captura una lambda y en qué caja se guarda, y mira si cabe dentro o hay que pedir memoria.',
    representa: [
      'Lo que mide una lambda en x86-64, con el orden de sus datos y su relleno, igual en GCC y en Clang.',
      'Lo que decide la biblioteca de GCC 15 con `std::function` y `std::move_only_function`. Con todas las lambdas de hasta tres capturas se ha comparado con el compilador.',
    ],
    omite: [
      'Otras bibliotecas. La norma recomienda no pedir memoria para los objetos pequeños y no dice cuánto es pequeño, así que la de LLVM y la de Microsoft tienen otros huecos.',
      '`std::copyable_function`, que es de C++26. `std::function_ref`, que también lo es y no está en GCC 15, va con las dos direcciones que pide la norma.',
      'El orden en el que una lambda guarda sus datos, que la norma deja sin decir. Aquí van en el de los corchetes, como en GCC y en Clang.',
      'Las lambdas con datos que piden más alineación de 8 bytes, como un `long double`, o que pueden fallar al moverse, que van siempre al montón.',
      'Lo que el asignador añade a cada bloque.',
    ],
    fuentes: [
      {
        recurso: '07-spec-2023-wg21-cpp23-n4950',
        lugar: '§22.10.17.3.2, párr. 15, §22.10.17.4.2, párr. 2, y §22.10.17.4.3',
      },
      { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§22.10.17.6' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dos-numeros',
      titulo: 'Dos números',
      invitacion:
        'La lambda y la caja están a la misma escala. Mira si la primera cabe en el hueco de la segunda.',
      configuracion: { capturas: ['largo', 'largo'], caja: 'function' },
      horizonte: PASOS,
      fotogramas: [0, 2, 4],
    },
    {
      id: 'uno-mas',
      titulo: 'Un número más',
      invitacion: 'La misma lambda, que ahora captura tres números, en dos cajas distintas.',
      configuracion: { capturas: ['largo', 'largo', 'largo'], caja: 'function' },
      comparar: {
        rotulos: LAS_DOS_CAJAS,
        configuracion: { capturas: ['largo', 'largo', 'largo'], caja: 'solo-mover' },
      },
      horizonte: PASOS,
      fotogramas: [0, 2, 3],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál de las dos cajas pide memoria?',
        opciones: QUIEN_PIDE,
        correcta: quienPide,
        explicacion: ([una]) =>
          `La lambda mide ${String(mide(una))} bytes. El hueco de \`std::function\` es de 16 y el de \`std::move_only_function\`, de 24.`,
      },
    },
    {
      id: 'un-puntero-compartido',
      titulo: 'Un puntero compartido',
      invitacion: 'Esta lambda mide 16 bytes, lo mismo que el hueco de `std::function`.',
      configuracion: { capturas: ['compartido'], caja: 'function' },
      comparar: {
        rotulos: LAS_DOS_CAJAS,
        configuracion: { capturas: ['compartido'], caja: 'solo-mover' },
      },
      horizonte: PASOS,
      fotogramas: [0, 3, 4],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál de las dos cajas pide memoria?',
        opciones: QUIEN_PIDE,
        correcta: quienPide,
        explicacion: ([una]) =>
          `Mide ${String(mide(una))} bytes y cabe en las dos. \`std::function\` solo guarda dentro lo que se copia byte a byte, y al copiar un \`std::shared_ptr\` hay que sumar uno a la cuenta de dueños.`,
      },
    },
    {
      id: 'en-otro-orden',
      titulo: 'Las mismas capturas en otro orden',
      invitacion: 'A los dos lados hay un `long` y dos `int`. Fíjate en los bytes que no son de nadie.',
      configuracion: { capturas: ['entero', 'largo', 'entero'], caja: 'function' },
      comparar: {
        rotulos: ['El `long`, en medio', 'El `long`, al final'],
        configuracion: { capturas: ['entero', 'entero', 'largo'], caja: 'function' },
      },
      horizonte: PASOS,
      fotogramas: [0, 2, 3],
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál de los dos casos se pide memoria?',
        opciones: ['En los dos', 'Con el `long` en medio', 'En ninguno'],
        correcta: quienPide,
        explicacion: ([medio, final]) =>
          `Un \`long\` tiene que empezar en un múltiplo de 8. En medio deja 4 bytes vacíos delante y otros 4 detrás, y la lambda mide ${String(mide(medio))}. Al final no deja ninguno, y mide ${String(mide(final))}.`,
      },
    },
    {
      id: 'solo-se-mueve',
      titulo: 'Algo que no se copia',
      invitacion: 'La lambda se ha quedado con un `std::unique_ptr`. Mide 8 bytes.',
      configuracion: { capturas: ['unico'], caja: 'function' },
      horizonte: PASOS,
      fotogramas: [0, 1],
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué hace `std::function` con ella?',
        opciones: ['La guarda en el hueco', 'Pide memoria', 'No compila'],
        correcta: ([final]) => (final.estado.fase === 'rechazada' ? 2 : pide(final) ? 1 : 0),
        explicacion: ([final]) =>
          `Mide ${String(mide(final))} bytes, y por tamaño cabría. Pero una \`std::function\` se puede copiar, y al copiarla hay que copiar lo que lleva. El error sale al compilar, aunque nadie la copie nunca.`,
      },
    },
    {
      id: 'tres-referencias',
      titulo: 'Capturar por referencia',
      invitacion: 'Con `[&]` se guardan las direcciones de las tres variables que se usan.',
      configuracion: { capturas: ['referencia', 'referencia', 'referencia'], caja: 'function' },
      comparar: {
        rotulos: ['En `std::function`', 'En `std::function_ref`'],
        configuracion: { capturas: ['referencia', 'referencia', 'referencia'], caja: 'prestada' },
      },
      horizonte: PASOS,
      fotogramas: [0, 2, 3],
    },
    {
      id: 'libre',
      titulo: 'A tu aire',
      invitacion: '¿Cuál es la lambda más grande que cabe dentro?',
      configuracion: { capturas: ['largo', 'entero'], caja: 'function' },
      horizonte: PASOS,
      fotogramas: [0, 4],
    },
  ],
};

export default registrar(mesaDeLasCajas);
