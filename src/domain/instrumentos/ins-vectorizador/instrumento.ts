import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { equivocados, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const TRES: Configuracion = { distancia: 3, carriles: 2, cuantos: 15 };
const SIETE: Configuracion = { distancia: 7, carriles: 4, cuantos: 23 };
const DELANTE: Configuracion = { distancia: -3, carriles: 1, cuantos: 11 };

export const mesaDelVectorizador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-vectorizador',
    titulo: 'Un bucle, de varios en varios',
    resumen:
      'El bucle lee unos sitios más atrás, o más adelante, de donde escribe. Un registro con varios carriles hace varias vueltas a la vez, y se ve cuándo sale lo mismo que yendo de una en una.',
    representa: [
      'El orden de un bucle vectorial. En cada vuelta, todas las lecturas van antes que todas las escrituras.',
      'La cola. Los números que no llenan el registro se hacen de uno en uno.',
      'Los números equivocados, comparados con los del mismo bucle sin vectores.',
    ],
    omite: [
      'Lo que tarda cada vuelta.',
      'Lo que hace el compilador antes de decidirse. Un compilador cuenta la distancia y no pone más carriles de los que caben, así que nunca saca un bucle que se equivoque.',
      'Los bucles que miden la distancia al entrar, porque no saben si dos arrays se pisan.',
    ],
    fuentes: [{ recurso: 'llvm-2026-vectorizers', lugar: '«The Loop Vectorizer»' }],
  },
  motor,
  escenarios: [
    {
      id: 'tres-atras',
      titulo: 'Tres atrás, con dos carriles y con cuatro',
      invitacion:
        'Es el bucle `a[i] = a[i - 3] + 1`, con quince números. A un lado va de dos en dos y al otro, de cuatro en cuatro.',
      configuracion: TRES,
      comparar: { rotulos: ['Dos carriles', 'Cuatro carriles'], configuracion: { ...TRES, carriles: 4 } },
      horizonte: 12,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta:
          '¿Cuántos de los cuatro carriles leerán, en cada vuelta, un sitio que aún no se ha escrito?',
        opciones: ['Uno', 'Dos', 'Tres'],
        correcta: ([, { estado }]) => estado.carriles - estado.distancia - 1,
        explicacion: ([{ estado: dos }, { estado: cuatro }]) =>
          `Es el último. Lee el sitio que está escribiendo el primero en esa misma vuelta. Al final hay ${equivocados(cuatro).length} números mal, y con dos carriles, ${equivocados(dos).length === 0 ? 'ninguno' : equivocados(dos).length}.`,
      },
      fotogramas: [0, 1, 2, 4, 6, 12],
    },
    {
      id: 'siete-atras',
      titulo: 'Siete atrás, y caben ocho',
      invitacion:
        'Ahora lee siete sitios más atrás. En el registro de la derecha hay ocho carriles, uno más de los que admite la distancia.',
      configuracion: SIETE,
      comparar: { rotulos: ['Cuatro carriles', 'Ocho carriles'], configuracion: { ...SIETE, carriles: 8 } },
      horizonte: 8,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántos números quedarán mal con ocho carriles?',
        opciones: ['Dos, uno por vuelta', 'Tres', 'Los dieciséis que escribe'],
        correcta: ([, { estado }]) => [2, 3, 16].indexOf(equivocados(estado).length),
        explicacion: ([, { estado }]) => {
          const [primero = 0, segundo = 0, tercero = 0] = equivocados(estado);
          return `Quedan mal ${equivocados(estado).length}. En los sitios ${primero} y ${tercero} escribe el último carril, que lee demasiado pronto. El ${segundo} se calcula con el ${segundo - estado.distancia}, que ya estaba mal.`;
        },
      },
      fotogramas: [0, 1, 2, 4, 8],
    },
    {
      id: 'hacia-delante',
      titulo: 'Tres más adelante',
      invitacion:
        'Este bucle lee de donde todavía no ha pasado, `a[i] = a[i + 3] + 1`. A un lado va de uno en uno y al otro, de ocho en ocho.',
      configuracion: DELANTE,
      comparar: { rotulos: ['De uno en uno', 'Ocho carriles'], configuracion: { ...DELANTE, carriles: 8 } },
      horizonte: 16,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Acabarán los dos arrays iguales?',
        opciones: ['Sí', 'No'],
        correcta: ([{ estado: uno }, { estado: ocho }]) =>
          uno.valores.join(' ') === ocho.valores.join(' ') ? 0 : 1,
        explicacion: ([, { estado }]) =>
          `Con ocho carriles hay ${equivocados(estado).length === 0 ? 'cero' : equivocados(estado).length} números mal. Cada vuelta lee un sitio que ninguna anterior ha tocado, así que da igual leerlo antes, y se pueden poner todos los carriles que haya.`,
      },
      fotogramas: [0, 1, 2, 8, 16],
    },
    {
      id: 'libre',
      titulo: 'Tu bucle',
      invitacion: 'Cambia la distancia y los carriles. Un número negativo hace que lea hacia delante.',
      configuracion: { distancia: 5, carriles: 4, cuantos: 24 },
      horizonte: 48,
      fotogramas: [0, 1, 2, 6, 14],
    },
  ],
};

export default registrar(mesaDelVectorizador);
