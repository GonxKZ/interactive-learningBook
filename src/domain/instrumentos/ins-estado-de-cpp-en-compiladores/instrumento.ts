import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { lasDeLosDos, lasQueTiene, NOVEDADES } from './novedades.ts';

const VALEN = [10, 13, 19, 21] as const;

export const mesaDeCompiladores: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-estado-de-cpp-en-compiladores',
    titulo: 'C++26, versión a versión',
    resumen:
      'Las veintiuna novedades del lenguaje que se prueban en el capítulo, en una tabla con una casilla para cada una. Al subir de versión un compilador se encienden las que ya acepta, y se ve cuáles valen en los dos.',
    representa: [
      'En qué versión llega cada novedad, según las tablas que publican GCC y Clang.',
      'Cuáles puede usar un programa que se compile con las dos versiones elegidas.',
      'Las que llegan a medias, con lo que les falta.',
    ],
    omite: [
      'Las demás novedades de C++26, y todas las de la biblioteca.',
      'Cuándo sale cada versión. Las últimas de las tablas pueden no haber salido todavía.',
      'Los demás compiladores.',
    ],
    fuentes: [
      { recurso: '07-spec-2026-gcc-cxx-status', lugar: '«C++26 Language Features»' },
      { recurso: '07-spec-2026-clang-cxx-status', lugar: '«C++2c implementation status»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'cada-uno-por-su-lado',
      titulo: 'Cada uno por su lado',
      invitacion:
        'Se empieza con una versión que no tiene ninguna de las veintiuna. Sube de una en una hasta la última de la tabla, primero con GCC y después con Clang.',
      configuracion: { gcc: 13, clang: 16, sube: 'gcc' },
      comparar: {
        rotulos: ['GCC', 'Clang'],
        configuracion: { gcc: 13, clang: 16, sube: 'clang' },
      },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuál de los dos acaba teniendo más?',
        opciones: ['GCC', 'Clang', 'Los dos, las mismas'],
        correcta: ([gcc, clang]) => {
          const [uno, otro] = [
            lasQueTiene('gcc', gcc.estado.gcc).length,
            lasQueTiene('clang', clang.estado.clang).length,
          ];
          if (uno === otro) return 2;
          return uno > otro ? 0 : 1;
        },
        explicacion: ([gcc, clang]) =>
          `GCC ${gcc.estado.gcc} tiene ${lasQueTiene('gcc', gcc.estado.gcc).length} y Clang ${clang.estado.clang}, ${lasQueTiene('clang', clang.estado.clang).length}. GCC da el salto con la 16, que trae los contratos y la reflexión. En la tabla de Clang, esas dos no están en ninguna versión.`,
      },
      fotogramas: [0, 1, 2, 3, 4],
    },
    {
      id: 'para-los-dos',
      titulo: 'Las que valen en los dos',
      invitacion:
        'Se empieza con las versiones del capítulo, GCC 15 y Clang 21, y ahí valen diez en los dos. Sube el que quieras y mira si aumentan.',
      configuracion: { gcc: 15, clang: 21, sube: 'los-dos' },
      horizonte: 5,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas valen en los dos con las últimas versiones de las tablas?',
        opciones: ['10', '13', '19', '21'],
        correcta: ([final]) => VALEN.findIndex((cuantas) => cuantas === lasDeLosDos(final.estado).length),
        explicacion: ([final]) =>
          `Son ${lasDeLosDos(final.estado).length} de ${NOVEDADES.length}. GCC tiene ${lasQueTiene('gcc', final.estado.gcc).length}, y a un programa que se compile también con Clang las demás no le sirven.`,
      },
      fotogramas: [0, 1, 2, 3, 5],
    },
    {
      id: 'tu-proyecto',
      titulo: 'Las de tu proyecto',
      invitacion:
        'Pon las versiones con las que se compila el tuyo y mira qué se puede usar en los dos. Busca la primera pareja que tiene `#embed` sin avisos, y la única que no está en ninguna de las dos tablas.',
      configuracion: { gcc: 15, clang: 21, sube: 'los-dos' },
      horizonte: 5,
      fotogramas: [0, 1, 3, 5],
    },
  ],
};

export default registrar(mesaDeCompiladores);
