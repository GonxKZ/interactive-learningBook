import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { estabaEn } from './lecturas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';
import { nombrar } from './palabras.ts';

const DEL_CAPITULO: Configuracion = { dibujo: 'capitulo', retirado: 6, manera: 'los-que-estaban' };
const SIN_PARAR: Configuracion = { dibujo: 'sin-parar', retirado: 6, manera: 'los-que-estaban' };

/** Quiénes estaban dentro cuando se retiró. */
const quienesEstaban = ({ lecturas, retirado }: Estado): string =>
  nombrar(lecturas.filter((lectura) => estabaEn(lectura, retirado)).map(({ quien }) => quien));

const seLiberan = ({ liberado }: Estado): string =>
  liberado === null ? 'no se liberan en todo el dibujo' : `se liberan en el ${liberado}`;

export const mesaDeLaEspera: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-periodo-de-gracia',
    titulo: 'A quién hay que esperar',
    resumen:
      'Cuatro hilos leen unos precios, y en un instante se cambian por otros. Los viejos se guardan hasta que nadie pueda estar mirándolos.',
    representa: [
      'Se espera a las lecturas que ya habían empezado y no habían acabado, como en el programa del capítulo.',
      'A quien entra después no se le espera. Los precios viejos ya no están puestos y no puede encontrarlos.',
      'La espera acaba siempre que acaben las lecturas, aunque mientras tanto entren otras.',
    ],
    omite: [
      'Aquí se ve cuándo sale cada uno. Un programa se entera más tarde, cuando mira las épocas o los reposos, y libera después.',
      'Se cambian una sola vez. Con muchos cambios seguidos, un periodo sirve para todo lo que se haya retirado antes de que empiece.',
      'No importa qué estaba leyendo cada uno. Se espera a todos, también a quien no haya mirado los precios.',
    ],
    fuentes: [{ recurso: 'desnoyers-mckenney-2012-urcu', lugar: 'p. 2' }],
  },
  motor,
  escenarios: [
    {
      id: 'no-paran-de-llegar',
      titulo: 'Entran otros antes de que salgan los de antes',
      invitacion:
        'Los precios se cambian en el instante 6 en las dos historias. Cambia a quién se espera para liberar los viejos.',
      configuracion: SIN_PARAR,
      comparar: {
        rotulos: ['Esperar a los que estaban', 'Esperar a que no quede nadie'],
        configuracion: { ...SIN_PARAR, manera: 'nadie-dentro' },
      },
      horizonte: 13,
      fotogramas: [0, 4, 7, 13],
      prediccion: {
        pregunta: '¿Cuándo se liberan los precios viejos si se espera a que no quede nadie dentro?',
        opciones: [
          'En el mismo instante que esperando a los que estaban',
          'Un poco después',
          'No llega a ocurrir en todo el dibujo',
        ],
        segun: 'las-dos-historias',
        correcta: ([{ estado: una }, { estado: otra }]) =>
          otra.liberado === null ? 2 : otra.liberado === una.liberado ? 0 : 1,
        explicacion: ([{ estado: una }, { estado: otra }]) =>
          `Esperando a que no quede nadie, ${seLiberan(otra)}. Cuando sale uno ya ha entrado otro, y siempre hay alguien dentro. Esperando a los que estaban, ${seLiberan(una)}. En el ${una.retirado} estaban dentro ${quienesEstaban(una)}, y los que han entrado después no cuentan.`,
      },
    },
    {
      id: 'dos-momentos',
      titulo: 'Retirar en el 6 o en el 11',
      invitacion:
        'Los cuatro hilos del dibujo de los corchetes. Lo único que cambia es el instante en que se retiran los precios.',
      configuracion: DEL_CAPITULO,
      comparar: {
        rotulos: ['En el 6', 'En el 11'],
        configuracion: { ...DEL_CAPITULO, retirado: 11 },
      },
      horizonte: 11,
      fotogramas: [0, 6, 11],
      prediccion: {
        pregunta:
          '¿Cuáles se pueden liberar antes, los que se retiran en el 6 o los que se retiran en el 11?',
        opciones: ['Los del 6', 'Los del 11', 'Los dos a la vez'],
        segun: 'las-dos-historias',
        correcta: ([{ estado: una }, { estado: otra }]) => {
          const [antes, despues] = [una.liberado ?? Infinity, otra.liberado ?? Infinity];
          return antes === despues ? 2 : antes < despues ? 0 : 1;
        },
        explicacion: ([{ estado: una }, { estado: otra }]) =>
          `Los del ${una.retirado} ${seLiberan(una)}, y los del ${otra.retirado} ${una.liberado === otra.liberado ? 'también' : seLiberan(otra)}. En el ${una.retirado} estaban dentro ${quienesEstaban(una)}, y en el ${otra.retirado}, ${quienesEstaban(otra)}. Lo que manda es cuándo sale la última de las que estaban, y las dos veces es la misma. Por eso una sola espera puede servir para cosas que se han retirado en momentos distintos.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Mueve el instante del cambio',
      invitacion:
        'El dibujo del ejercicio. Cambia el instante en que se retiran los precios y mira a quién se espera. También puedes elegir otro dibujo.',
      configuracion: { dibujo: 'ejercicio', retirado: 9, manera: 'los-que-estaban' },
      horizonte: 20,
      fotogramas: [0, 5, 11],
    },
  ],
};

export default registrar(mesaDeLaEspera);
