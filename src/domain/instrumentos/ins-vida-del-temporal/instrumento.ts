import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { cuelga } from './vidas.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';

/** Cuál de «en las dos», «solo en la primera», «solo en la segunda» y «en ninguna» es verdad. */
function enCual(finales: readonly [Final<Estado>, Final<Estado>], pasa: (estado: Estado) => boolean): number {
  const [una, otra] = finales.map(({ estado }) => pasa(estado));
  if (una === true) return otra === true ? 0 : 1;
  return otra === true ? 2 : 3;
}

const comoSeMira = ({ estado }: Final<Estado>): string => (cuelga(estado) ? 'apagado' : 'encendido');

export const mesaDelTemporal: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-vida-del-temporal',
    titulo: 'Lo que dura un temporal',
    resumen:
      'Un faro que se enciende en una línea y no tiene nombre. Según cómo se guarde, dura hasta el punto y coma o hasta la llave de cierre, y a veces lo que se guarda dura más que él.',
    representa: [
      'Cuándo se alarga la vida de un temporal y cuándo no, en nueve maneras de escribir la misma línea.',
      'Que en la cabecera de un bucle cambió con C++23.',
      'El tiempo que pasa entre que muere el objeto y se acaba lo que está ligado a él.',
    ],
    omite: [
      'Lo que se encuentra al mirar por una referencia que cuelga. Puede ser cualquier cosa, también lo que había.',
      'El orden en que mueren varios temporales de la misma línea.',
      'Las copias que el compilador se ahorra, menos la de `Faro f = encender();`.',
    ],
    fuentes: [{ recurso: NORMA, lugar: '§6.7.7, párrs. 4 a 7' }],
  },
  motor,
  escenarios: [
    {
      id: 'llaves-o-parentesis',
      titulo: 'Unas llaves y unos paréntesis',
      invitacion:
        '`Caseta` tiene un miembro que es una referencia a un faro. Las dos líneas la construyen con el mismo faro sin nombre. Mira las dos barras, la del faro y la de `f`.',
      configuracion: { forma: 'llaves', edicion: 'cpp23' },
      comparar: {
        rotulos: ['Con llaves', 'Con paréntesis'],
        configuracion: { forma: 'parentesis', edicion: 'cpp23' },
      },
      horizonte: 5,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿En cuál está encendido el faro cuando se mira por `f`?',
        opciones: ['En las dos', 'Solo con llaves', 'Solo con paréntesis', 'En ninguna'],
        correcta: (finales) => enCual(finales, (estado) => !cuelga(estado)),
        explicacion: ([llaves, parentesis]) =>
          `Con llaves está ${comoSeMira(llaves)}, porque el faro pasa a durar lo que \`f\`. Con paréntesis está ${comoSeMira(parentesis)}. Se escribe casi igual, y la norma lo deja fuera expresamente.`,
      },
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
    {
      id: 'en-un-bucle',
      titulo: 'En la cabecera de un bucle',
      invitacion:
        '`encender()` da un faro sin nombre, y `luces()`, una referencia a algo que está dentro. El bucle recorre esas luces, y para entonces quizá ya no haya faro.',
      configuracion: { forma: 'bucle', edicion: 'cpp20' },
      comparar: {
        rotulos: ['Con C++20', 'Con C++23'],
        configuracion: { forma: 'bucle', edicion: 'cpp23' },
      },
      horizonte: 5,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Con qué edición se recorren las luces de un faro apagado?',
        opciones: ['Con las dos', 'Solo con C++20', 'Solo con C++23', 'Con ninguna'],
        correcta: (finales) => enCual(finales, cuelga),
        explicacion: ([vieja, nueva]) =>
          `Con C++20 el faro está ${comoSeMira(vieja)} desde antes de la primera vuelta. Con C++23 está ${comoSeMira(nueva)}, porque todo lo que nace en la cabecera dura hasta que acaba el bucle.`,
      },
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
    {
      id: 'nueve-maneras',
      titulo: 'Nueve maneras de guardarlo',
      invitacion:
        'Elige cómo está escrita la línea y busca las que dejan a `f` ligada a un faro apagado. Con C++23 hay tres, y con C++20, una más.',
      configuracion: { forma: 'funcion', edicion: 'cpp23' },
      horizonte: 5,
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
  ],
};

export default registrar(mesaDelTemporal);
