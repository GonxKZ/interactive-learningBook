import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { queQueda } from './textos.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';
const CUANTAS = ['Ninguna', 'Una', 'Dos', 'Tres'] as const;

export const mesaDeSalidas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-caminos-de-salida',
    titulo: 'Los caminos de salida',
    resumen:
      'La función que guarda la nube de partículas, escrita con etiquetas, con un `return` en cada sitio y con objetos. En cada llamada eliges si va bien o mal, y ves por dónde se sale y qué se queda sin devolver.',
    representa: [
      'El cerrojo, el búfer y el archivo, y en qué orden se consiguen y se devuelven.',
      'A qué etiqueta se salta desde cada llamada, y qué destruye el compilador en la versión con objetos.',
      'Que una excepción abandona la función sin pasar por las etiquetas.',
    ],
    omite: [
      'Lo que se escribe en el archivo. Aquí solo importa si cada llamada va bien.',
      'Que también puede fallar lo que limpia, como un `close`.',
      'La versión de C++ que mezcla las dos cosas. Con objetos, las etiquetas sobran.',
    ],
    fuentes: [
      { recurso: NORMA, lugar: '§8.7.1, párr. 2, y §14.3' },
      { recurso: '07-paper-1989-koenig-stroustrup-exceptions', lugar: '§6' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'las-seis-salidas',
      titulo: 'Las seis salidas',
      invitacion:
        'La línea de cada llamada dice a dónde se salta si falla. Haz que falle una distinta cada vez y sigue el camino hasta la salida. Al lado está la misma función con objetos, sin ningún salto escrito.',
      configuracion: { version: 'goto', conAviso: false, falla: 'sincronizar' },
      comparar: {
        rotulos: ['Con etiquetas', 'Con objetos'],
        configuracion: { version: 'objetos', conAviso: false, falla: 'sincronizar' },
      },
      horizonte: 9,
      prediccion: {
        segun: 'todas-las-historias',
        pregunta: '¿En cuántas de las seis salidas hay que devolver el búfer?',
        opciones: ['En tres', 'En cuatro', 'En cinco', 'En las seis'],
        correcta: (finales) =>
          finales.filter(({ estado: { devueltos } }) => devueltos.includes('bufer')).length - 3,
        explicacion: (finales) =>
          `Son ${finales.filter(({ estado: { devueltos } }) => devueltos.includes('bufer')).length} de ${finales.length}. En las otras dos se sale antes de tenerlo, porque el cerrojo no se echa o porque no hay memoria. Quien escribe las etiquetas tiene que haber hecho esa cuenta en cada salto.`,
      },
      fotogramas: [0, 3, 5, 6, 7, 9],
    },
    {
      id: 'una-que-no-se-ve',
      titulo: 'Una salida que no se ve',
      invitacion:
        'Ahora hay una llamada más, `avisar`, y puede lanzar una excepción. Mira por dónde se sale en cada versión.',
      configuracion: { version: 'goto', conAviso: true, falla: 'avisar' },
      comparar: {
        rotulos: ['Con etiquetas', 'Con objetos'],
        configuracion: { version: 'objetos', conAviso: true, falla: 'avisar' },
      },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas cosas se quedan sin devolver en la de las etiquetas?',
        opciones: CUANTAS,
        correcta: ([etiquetas]) => etiquetas.estado.tiene.length,
        explicacion: ([etiquetas, objetos]) =>
          `La función se deja ${queQueda(etiquetas.estado.tiene)}. La excepción sale por la propia línea de \`avisar\`, donde no hay ningún \`goto\`. En la de los objetos se devuelven ${objetos.estado.devueltos.length}, porque se destruyen se salga por donde se salga.`,
      },
      fotogramas: [0, 3, 4, 5],
    },
    {
      id: 'tres-maneras',
      titulo: 'Tres maneras de escribirla',
      invitacion:
        'Elige cómo está escrita y busca una salida en la que se quede algo sin devolver. En una de las tres no la vas a encontrar.',
      configuracion: { version: 'returns', conAviso: true, falla: 'archivo' },
      horizonte: 10,
      fotogramas: [0, 2, 3, 4],
    },
  ],
};

export default registrar(mesaDeSalidas);
