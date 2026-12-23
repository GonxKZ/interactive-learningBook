import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

/** Dieciséis claves, cada una menor que todas las de antes. */
export const POR_DELANTE: readonly number[] = Array.from({ length: 16 }, (_, i) => 64 - 4 * i);

/** Las mismas, desordenadas. */
export const REVUELTAS: readonly number[] = [40, 12, 56, 24, 60, 4, 32, 48, 20, 52, 8, 36, 64, 16, 28, 44];

const deCadaCien = ([sin, con]: readonly [
  { readonly estado: Estado },
  { readonly estado: Estado },
]): number => Math.round((100 * con.estado.movidas) / Math.max(sin.estado.movidas, 1));

const tramo = (valor: number, limites: readonly number[]): number =>
  limites.filter((limite) => valor >= limite).length;

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'siempre-delante',
    titulo: 'Siempre por delante',
    invitacion:
      'Entran dieciséis claves, y cada una va delante de todas las que ya están. Un array las lleva seguidas y el otro deja huecos.',
    configuracion: { huecos: false, claves: POR_DELANTE },
    comparar: {
      rotulos: ['Sin huecos', 'Con huecos'],
      configuracion: { huecos: true, claves: POR_DELANTE },
    },
    horizonte: 16,
    fotogramas: [0, 4, 8, 12, 16],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: 'Por cada cien elementos que mueve el primero, ¿cuántos mueve el que deja huecos?',
      opciones: ['Menos de 35', 'Entre 35 y 75', 'Más de 75'],
      correcta: (historias) => tramo(deCadaCien(historias), [35, 75]),
      explicacion: ([sin, con]) =>
        `Sin huecos son ${sin.estado.movidas}, porque cada clave corre a todas las demás. Con huecos son ${con.estado.movidas}. Muchas veces basta con repartir un trozo de cuatro, y de vez en cuando hay que hacerlo con una ventana mayor. Con tan pocas claves se nota poco, y con un millón cambia mucho.`,
    },
  },
  {
    id: 'revueltas',
    titulo: 'Las mismas claves, revueltas',
    invitacion: 'Son las dieciséis de antes en otro orden. Ahora muchas entran en medio o al final.',
    configuracion: { huecos: false, claves: REVUELTAS },
    comparar: {
      rotulos: ['Sin huecos', 'Con huecos'],
      configuracion: { huecos: true, claves: REVUELTAS },
    },
    horizonte: 16,
    fotogramas: [0, 5, 9, 14, 16],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuál de los dos mueve menos elementos?',
      opciones: ['El que deja huecos', 'El que no los deja', 'Casi los mismos los dos'],
      correcta: (historias) => {
        const cien = deCadaCien(historias);
        if (cien < 85) return 0;
        return cien > 118 ? 1 : 2;
      },
      explicacion: ([sin, con]) =>
        `Son ${sin.estado.movidas} y ${con.estado.movidas}. Correr ocho elementos es poco trabajo, y repartir una ventana de vez en cuando cuesta más o menos lo mismo. Lo que se gana con los huecos crece con el tamaño del array.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Las que tú quieras',
    invitacion:
      'Mete las claves que quieras, del 0 al 99. Busca un orden con el que pronto haya que repartir el array entero.',
    configuracion: { huecos: true, claves: [50, 20, 80, 35, 65] },
    horizonte: 5,
    fotogramas: [0, 5],
  },
];
