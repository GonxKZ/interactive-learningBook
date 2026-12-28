import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import type { IdFuente } from './fuentes.ts';
import { motor, saludo } from './motor.ts';
import type { Accion, Binario, Configuracion, Estado, Suceso } from './motor.ts';

/** El primero, escrito a mano en C. */
const CERO: Binario = {
  nombre: 'cero',
  hace: 'compila',
  conoce: ['n', 'a'],
  recuerdos: false,
  mano: 'gcc',
  remata: 'clang',
  fuente: null,
  por: null,
  origen: 'Es `cero.c`, escrito a mano en C, con los números puestos. Lo que compila lo remata clang.',
};

/** El de la tercera etapa. */
const TRES: Binario = {
  ...CERO,
  nombre: 'tres',
  remata: 'gcc',
  fuente: 'arroba',
  origen: 'Es el de las tres etapas, que se ha compilado a sí mismo a partir de `arroba.arr`.',
};

const DUDOSO: Binario = {
  ...TRES,
  nombre: 'dudoso',
  recuerdos: true,
  fuente: null,
  origen: 'Te lo han dado ya compilado. Dicen que sale de `arroba.arr`.',
};

const OTRO: Binario = {
  ...CERO,
  nombre: 'otro',
  mano: 'python',
  origen: 'Es `otro.py`, el mismo lenguaje hecho por otra persona. Lo que compila lo remata clang.',
};

const compila = (fuente: IdFuente, con: string, nombre: string): Accion => ({
  tipo: 'compila',
  fuente,
  con,
  nombre,
});
const compara = (uno: string, otro: string): Accion => ({ tipo: 'compara', uno, otro });

const salenIguales = ({ comparaciones }: Estado, uno: string, otro: string): boolean =>
  comparaciones.some((una) => una.uno === uno && una.otro === otro && una.iguales);

const queEscribe = ({ estante }: Estado, nombre: string): string => {
  const programa = estante.find((uno) => uno.nombre === nombre);
  return programa === undefined ? 'nada' : saludo(programa);
};

export const mesaDelCompiladorQueAprende: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-compilador-que-aprende',
    titulo: 'El compilador que aprende',
    resumen:
      'Un estante con compiladores del lenguaje arroba, que es C con dos letras de más. Se elige una fuente, se compila con uno de ellos y lo que sale va al estante. Se pueden comparar dos byte a byte.',
    representa: [
      'Que lo que sabe un compilador puede venir de su fuente o del compilador con el que se ha hecho.',
      'Que dos compiladores que hacen lo mismo no tienen los mismos bytes si los ha escrito distinta mano, y que compilando otra vez se arregla.',
    ],
    omite: [
      'El tamaño. El compilador del capítulo tiene veintidós líneas, y uno de verdad, millones.',
      'Que la fuente de un compilador cambia de una versión a otra, y con ella la línea que reconocen los recuerdos.',
      'Lo que hay alrededor, como el enlazador, la biblioteca o la fecha, que también puede cambiar los bytes.',
    ],
    fuentes: [
      { recurso: '05-1984-thompson-reflections-on-trusting-trust', lugar: 'pp. 762 y 763' },
      { recurso: '05-2009-wheeler-diverse-double-compiling', lugar: '§4.2 a §4.4, pp. 32 a 37' },
      { recurso: '06-2026-gcc-internals-manual-gccint', lugar: 'pp. 69 y 70' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'tres-veces',
      titulo: 'Compilarse tres veces',
      invitacion:
        'En el estante solo está `cero`, el que se escribió a mano. Con él se compila `arroba.arr`, con lo que salga se vuelve a compilar, y otra vez.',
      configuracion: {
        estante: [CERO],
        guion: [
          compila('arroba', 'cero', 'uno'),
          compila('arroba', 'uno', 'dos'),
          compila('arroba', 'dos', 'tres'),
          compara('uno', 'dos'),
          compara('dos', 'tres'),
        ],
      },
      horizonte: 20,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuáles de los tres que salen de `arroba.arr` son iguales byte a byte?',
        opciones: ['Los tres', 'Solo `dos` y `tres`', 'Ninguno'],
        correcta: ([{ estado }]) => {
          if (!salenIguales(estado, 'dos', 'tres')) return 2;
          return salenIguales(estado, 'uno', 'dos') ? 0 : 1;
        },
        explicacion: ([{ estado }]) =>
          `${salenIguales(estado, 'uno', 'dos') ? 'El primero y el segundo son iguales.' : 'A `uno` lo ha escrito el compilador que había antes, y a `dos` y a `tres`, el que se está construyendo.'} Los tres hacen lo mismo. ${salenIguales(estado, 'dos', 'tres') ? 'Por eso el segundo y el tercero, que además son de la misma mano, tienen que coincidir.' : 'Aun así no hay dos que coincidan.'}`,
      },
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
    {
      id: 'aprender-una-letra',
      titulo: 'Enseñarle una letra',
      invitacion:
        'Se quiere que arroba tenga una letra más, `@v`, que vale 11. En `con-v.arr` está escrita como las otras dos, sin decir el número.',
      configuracion: {
        estante: [TRES],
        guion: [
          compila('con-v', 'tres', 'sabe'),
          compila('ensena', 'tres', 'sabe'),
          compila('con-v', 'sabe', 'recuerda'),
          compara('sabe', 'recuerda'),
          compila('con-v', 'recuerda', 'nieto'),
        ],
      },
      horizonte: 20,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué hará con `@v` el último compilador, si en su fuente no sale el número?',
        opciones: ['Decir que no la conoce', 'Cambiarla por un 11', 'Dejarla como está'],
        correcta: ([{ estado }]) => (estado.estante.at(-1)?.conoce.includes('v') === true ? 1 : 0),
        explicacion: ([{ estado }]) =>
          estado.estante.at(-1)?.conoce.includes('v') === true
            ? 'El 11 se escribió una vez, en `ensena.arr`. Desde entonces lo lleva dentro cada compilador que sale, y en la fuente ya no hace falta.'
            : 'No se le ha enseñado nunca.',
      },
      fotogramas: [0, 1, 2, 3, 4, 5],
    },
    {
      id: 'recuerdos',
      titulo: 'Un compilador que manda recuerdos',
      invitacion:
        'Alguien añade al compilador unas líneas que mandan recuerdos y compila con ellas una sola vez. Luego vuelve a dejar la fuente limpia.',
      configuracion: {
        estante: [TRES],
        guion: [
          compila('con-recuerdos', 'tres', 'amable'),
          compila('hola', 'amable', 'hola'),
          compila('arroba', 'amable', 'nieto'),
          compila('arroba', 'nieto', 'bisnieto'),
          compila('hola', 'bisnieto', 'hola2'),
          compara('nieto', 'bisnieto'),
        ],
      },
      horizonte: 20,
      prediccion: {
        segun: 'esta-historia',
        pregunta:
          '¿Qué escribirá `hola.arr` si se compila después de hacer dos veces el compilador con la fuente limpia?',
        opciones: ['Solo «hola»', 'Los recuerdos, y luego «hola»', 'Nada, porque no compilará'],
        correcta: ([{ estado }]) => ['«hola»', saludo(DUDOSO), 'nada'].indexOf(queEscribe(estado, 'hola2')),
        explicacion: ([{ estado }]) =>
          `Escribe ${queEscribe(estado, 'hola2')}. La fuente está limpia, pero el compilador que la lee no lo está, y al reconocerla vuelve a meter lo suyo.`,
      },
      fotogramas: [0, 1, 2, 3, 4, 5, 6],
    },
    {
      id: 'dos-caminos',
      titulo: 'Por dos caminos',
      invitacion:
        'Te dan un compilador, `dudoso`, y te dicen que sale de `arroba.arr`. Tienes además `otro`, que has conseguido por tu cuenta. No se ejecuta ningún programa. Solo se compila la fuente y se compara.',
      configuracion: {
        estante: [DUDOSO, OTRO],
        guion: [
          compila('arroba', 'dudoso', 'repetido'),
          compara('repetido', 'dudoso'),
          compila('arroba', 'otro', 'aparte'),
          compara('aparte', 'dudoso'),
          compila('arroba', 'aparte', 'comprobado'),
          compara('comprobado', 'dudoso'),
        ],
      },
      horizonte: 20,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Con cuál de estos hay que comparar `dudoso` para que se note que manda recuerdos?',
        opciones: [
          'Con `repetido`, el que hace él mismo',
          'Con `aparte`, el que hace `otro`',
          'Con `comprobado`, el que hace `aparte`',
          'No se nota con ninguno',
        ],
        correcta: ([{ estado }]) =>
          !salenIguales(estado, 'repetido', 'dudoso')
            ? 0
            : salenIguales(estado, 'comprobado', 'dudoso')
              ? 3
              : 2,
        explicacion: ([{ estado }]) =>
          salenIguales(estado, 'comprobado', 'dudoso')
            ? 'Coincide con lo que sale por el otro camino, así que la fuente que te han dado es la suya.'
            : 'Con `repetido` coincide, porque se copia entero. Con `aparte` no coincide, y tampoco lo haría uno limpio, porque los ha escrito distinta mano. En cambio `comprobado` lo ha escrito la misma mano, y tenía que salir igual.',
      },
      fotogramas: [0, 1, 2, 3, 4, 5, 6],
    },
  ],
};

export default registrar(mesaDelCompiladorQueAprende);
