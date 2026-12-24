/** Una tabla de programación dinámica que se rellena en el orden que se quiera. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { motor } from './motor.ts';
import type { Creciente, Edicion, Mochila } from './problemas.ts';

export const PALABRAS: Edicion = { tipo: 'edicion', de: 'maceta', a: 'carpeta' };
/** La mochila del capítulo. */
export const MOCHILA: Mochila = {
  tipo: 'mochila',
  cabe: 10,
  cosas: [
    { pesa: 6, vale: 30 },
    { pesa: 3, vale: 14 },
    { pesa: 4, vale: 16 },
    { pesa: 2, vale: 9 },
  ],
};
export const NUMEROS: Creciente = { tipo: 'creciente', numeros: [2, 5, 3, 7, 8, 1, 4] };

const porCalcular = ({ tabla: { casillas } }: Estado): number => casillas.filter(({ dada }) => !dada).length;
const calculadas = ({ turnos, dados }: Estado): number => turnos.slice(0, dados).flat().length;

export const mesaDeLaTabla: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-tabla-dinamica',
    titulo: 'Una tabla y tres maneras de rellenarla',
    resumen:
      'La distancia entre dos palabras, una mochila o la subsecuencia creciente más larga, en una tabla que se rellena por filas, varias casillas a la vez o preguntando solo lo que hace falta.',
    representa: [
      'Las casillas de cada problema, las que necesita cada una y el valor que sale de la mejor.',
      'Tres órdenes. De una en una por filas, todas las que ya se pueden a la vez, y el de una función que se llama a sí misma y apunta lo que contesta.',
      'La vuelta desde la respuesta por la casilla de la que vino cada una.',
    ],
    omite: [
      'Lo que tarda cada orden. Aquí todas las casillas cuestan lo mismo, y en un procesador importa mucho que la siguiente esté cerca y que se puedan hacer varias con una instrucción.',
      'Que a menudo basta con guardar una o dos filas. La tabla se queda entera para poder volver.',
      'Los empates. Si hay varias soluciones igual de buenas se enseña una.',
    ],
    fuentes: [
      {
        recurso: 'dpv-2006-ch06',
        lugar: '§6.2, p. 3, la subsecuencia creciente, y §6.3, pp. 7 a 9, la distancia de edición',
      },
      { recurso: 'dpv-2006-ch06', lugar: '§6.4, pp. 13 a 15, la mochila y la memoización' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'por-diagonales',
      titulo: 'Varias casillas a la vez',
      invitacion:
        'La misma tabla, rellenada de dos maneras. En la primera se calculan en cada turno todas las que ya tienen lo que necesitan. Mira qué forma hacen.',
      configuracion: { problema: PALABRAS, orden: 'a-la-vez' },
      comparar: {
        rotulos: ['Todas las que se puedan', 'Por filas'],
        configuracion: { problema: PALABRAS, orden: 'filas' },
      },
      horizonte: 43,
      fotogramas: [0, 3, 6, 13],
      prediccion: {
        pregunta: '¿Cuál de las dos calcula menos casillas?',
        opciones: ['La que hace varias a la vez', 'La que va por filas', 'Las dos calculan las mismas'],
        segun: 'las-dos-historias',
        correcta: ([juntas, filas]) => {
          const resta = calculadas(juntas.estado) - calculadas(filas.estado);
          return resta < 0 ? 0 : resta > 0 ? 1 : 2;
        },
        explicacion: ([juntas, filas]) =>
          `Las dos calculan ${calculadas(juntas.estado)}. La primera acaba antes porque en casi todos los turnos hace varias, y por filas son ${filas.estado.dados} turnos. Las que se hacen juntas forman una diagonal, y ninguna de ellas necesita a otra de la suya.`,
      },
    },
    {
      id: 'con-libreta',
      titulo: 'Solo lo que se pregunta',
      invitacion:
        'Cuatro cosas y una mochila en la que caben 10 kilos. La función empieza por la última casilla y solo calcula las que alguien le pide.',
      configuracion: { problema: MOCHILA, orden: 'libreta' },
      horizonte: 41,
      fotogramas: [0, 4, 8, 14],
      prediccion: {
        pregunta: '¿Cuántas casillas harán falta preguntando, si por filas se calculan 40?',
        opciones: ['Las 40', 'Unas 30', 'Menos de la mitad'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const parte = calculadas(estado) / porCalcular(estado);
          return parte === 1 ? 0 : parte > 0.5 ? 1 : 2;
        },
        explicacion: ([{ estado }]) =>
          `Han hecho falta ${calculadas(estado)} de las ${porCalcular(estado)}. Desde los 10 kilos solo se llega a los pesos que quedan al meter alguna cosa, y por los demás nadie pregunta.`,
      },
    },
    {
      id: 'la-mas-larga',
      titulo: 'La subsecuencia creciente más larga',
      invitacion:
        'Cada casilla dice cuántos números hay en la subsecuencia creciente más larga que acaba en ella. Mira de cuál viene cada una.',
      configuracion: { problema: NUMEROS, orden: 'filas' },
      horizonte: 8,
      fotogramas: [0, 3, 5, 8],
      prediccion: {
        pregunta: '¿Estará la respuesta en la última casilla?',
        opciones: ['Sí, como en las otras tablas', 'No, la mejor acaba antes'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (estado.tabla.respuesta === estado.tabla.casillas.length - 1 ? 0 : 1),
        explicacion: ([{ estado }]) => {
          const { respuesta, casillas, columnas } = estado.tabla;
          return `Está debajo del ${columnas[respuesta] ?? ''}, que vale ${casillas[respuesta]?.valor ?? 0}. La última solo dice cuál es la más larga que acaba en el ${columnas.at(-1) ?? ''}, y la mejor puede acabar en cualquier sitio.`;
        },
      },
    },
    {
      id: 'libre',
      titulo: 'Con tus datos',
      invitacion:
        'Escribe dos palabras, llena una mochila o pon unos números, y elige en qué orden se rellena la tabla.',
      configuracion: { problema: { tipo: 'edicion', de: 'tomate', a: 'maceta' }, orden: 'a-la-vez' },
      horizonte: 64,
      fotogramas: [0, 5, 12],
    },
  ],
};

export default registrar(mesaDeLaTabla);
