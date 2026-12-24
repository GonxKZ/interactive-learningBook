import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Clase, Supuesto } from './apunte.ts';
import { gastado, motor, sinCompilar } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const repetir = (clase: Clase, veces: number): readonly Clase[] => Array.from({ length: veces }, () => clase);

/** El primer decimal es la cuarta llamada, y desde ahí va uno de cada dos. */
const MEZCLA: readonly Clase[] = [
  ...repetir('entero', 3),
  ...Array.from({ length: 21 }, (_, lugar): Clase => (lugar % 2 === 0 ? 'decimal' : 'entero')),
];

const SUPUESTOS: readonly (Supuesto | null)[] = ['enteros', 'cualquiera', null];

const compara = (estado: Estado): string =>
  `Se han gastado ${gastado(estado)} pasos, y con el intérprete solo habrían sido ${sinCompilar(estado)}.`;

export const mesaDeEspecularYVolver: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-especular-y-volver',
    titulo: 'Apostar y volver',
    resumen:
      'Una función que suma, y un programa que la llama. Al principio la hace un intérprete, que apunta de qué clase son los datos. Al llegar a un número de llamadas se compila suponiendo que seguirán siendo así. Se puede elegir ese número.',
    representa: [
      'Que el código compilado comprueba lo que supone, y que si no se cumple se vuelve al intérprete sin perder la llamada.',
      'Que lo apuntado se ensancha, y por eso el código nuevo supone menos que el anterior.',
      'Que compilar hay que pagarlo, y con pocas llamadas no se recupera.',
    ],
    omite: [
      'Los precios de verdad. Compilar una función cuesta lo que miles de llamadas y no lo que seis. Estos están puestos para que la historia quepa en veinte pasos.',
      'Los niveles intermedios. V8 y HotSpot tienen más de un compilador, y empiezan por el que tarda menos.',
      'Que se compila en otro hilo mientras el programa sigue.',
    ],
    fuentes: [
      { recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler', lugar: '§2 y §5' },
      { recurso: '05-2003-aycock-brief-history-of-jit', lugar: '§2.5, p. 100' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'solo-enteros',
      titulo: 'Siempre lo mismo',
      invitacion:
        'El programa llama veinte veces a `suma`, y le da siempre enteros. A la cuarta se compila la función.',
      configuracion: { cola: repetir('entero', 20), umbral: 4 },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Se gastará más o menos que si las veinte llamadas las hiciera el intérprete?',
        opciones: ['Más', 'Menos', 'Lo mismo'],
        correcta: ([{ estado }]) => {
          if (gastado(estado) === sinCompilar(estado)) return 2;
          return gastado(estado) > sinCompilar(estado) ? 0 : 1;
        },
        explicacion: ([{ estado }]) =>
          `${compara(estado)} Compilar se paga una vez, y cada llamada de las que vienen detrás ahorra un poco.`,
      },
      fotogramas: [0, 1, 3, 4, 5, 20],
    },
    {
      id: 'llega-un-texto',
      titulo: 'De pronto, un texto',
      invitacion:
        'Llegan ocho parejas de enteros, una de textos y otras once de enteros. La función se compila a la cuarta llamada del intérprete.',
      configuracion: {
        cola: [...repetir('entero', 8), 'texto', ...repetir('entero', 11)],
        umbral: 4,
      },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué supondrá el código que haya al final, si después del texto solo llegan enteros?',
        opciones: [
          'Que los dos son enteros',
          'Nada, valdrá para cualquier cosa',
          'No habrá código compilado',
        ],
        correcta: ([{ estado }]) => SUPUESTOS.indexOf(estado.codigo),
        explicacion: ([{ estado }]) =>
          `${estado.codigo === 'cualquiera' ? 'El texto se quedó apuntado, y el código nuevo ya no se fía.' : 'El texto no ha cambiado lo que se supone.'} ${compara(estado)}`,
      },
      fotogramas: [0, 4, 8, 9, 12, 20],
    },
    {
      id: 'acaba-pronto',
      titulo: 'Un programa corto',
      invitacion: 'El programa solo llama cinco veces a `suma`, y a la cuarta se compila.',
      configuracion: { cola: repetir('entero', 5), umbral: 4 },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Habrá valido la pena compilar?',
        opciones: ['Sí', 'No'],
        correcta: ([{ estado }]) => (gastado(estado) < sinCompilar(estado) ? 0 : 1),
        explicacion: ([{ estado }]) => compara(estado),
      },
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
    {
      id: 'elige-el-umbral',
      titulo: '¿Cuándo compilar?',
      invitacion:
        'Son veinticuatro llamadas. Las tres primeras traen enteros, y a partir de la cuarta va un decimal de cada dos. Cambia el número de llamadas que se esperan antes de compilar y mira lo que se gasta.',
      configuracion: { cola: MEZCLA, umbral: 2 },
      horizonte: 40,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas veces se compilará la función si se compila después de la segunda llamada?',
        opciones: ['Una', 'Dos', 'Ninguna'],
        correcta: ([{ estado }]) => [1, 2, 0].indexOf(estado.compilaciones),
        explicacion: ([{ estado }]) =>
          `${estado.vueltas === 0 ? 'El código que se hizo ha valido para todas.' : 'El primer código solo había visto enteros, y se tira al llegar un decimal.'} ${compara(estado)}`,
      },
      fotogramas: [0, 2, 3, 4, 5, 24],
    },
  ],
};

export default registrar(mesaDeEspecularYVolver);
