import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Escenario, FichaDeMesa, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { CITA_GCC, CITA_REGLA, motor } from './motor.ts';
import type { Accion, Estado, Suceso } from './motor.ts';
import type { Programa } from './reglas.ts';

const escenarios: readonly [Escenario<Programa, Estado, Accion>, ...Escenario<Programa, Estado, Accion>[]] = [
  {
    id: 'float',
    titulo: 'El programa del principio, por dentro',
    invitacion: 'Avanza sentencia a sentencia y fíjate en la nota. ¿Quién la borra?',
    configuracion: { tipo: 'float', forma: 'asignar', opcion: 'o2' },
    horizonte: 4,
    fotogramas: [1, 2, 3, 4],
  },
  {
    id: 'unsigned',
    titulo: 'Con un unsigned detrás del segundo puntero',
    invitacion: 'La misma función con otro tipo. Compara lo que decide en la segunda sentencia.',
    configuracion: { tipo: 'unsigned', forma: 'asignar', opcion: 'o2' },
    comparar: {
      rotulos: ['Con un unsigned', 'Con un float'],
      configuracion: { tipo: 'float', forma: 'asignar', opcion: 'o2' },
    },
    horizonte: 4,
    fotogramas: [2, 4],
  },
  {
    id: 'libre',
    titulo: 'Cambia una sola cosa',
    invitacion:
      'Parte del programa del principio y consigue que `f` devuelva 0 sin tocar las opciones de compilación. Hay más de una manera.',
    configuracion: { tipo: 'float', forma: 'asignar', opcion: 'o2' },
    horizonte: 4,
    prediccion: {
      pregunta: '¿Qué devuelve `f` si no cambias nada y los dos punteros coinciden?',
      opciones: ['0', '1'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => estado.devuelve ?? 0,
      explicacion: ([{ estado }]) =>
        `Devuelve ${String(estado.devuelve)} y en la memoria queda un ${String(estado.x)}. Con un \`float\` detrás del segundo puntero, la nota del compilador sobrevive a la segunda escritura.`,
    },
    fotogramas: [4],
  },
];

const ficha: FichaDeMesa = {
  id: 'ins-el-compilador-supone',
  titulo: 'Lo que da por hecho el compilador',
  resumen: 'Tres sentencias traducidas una a una, con lo que el compilador sabe después de cada una.',
  representa: [
    'La decisión que toma un compilador ante dos punteros de tipos distintos, con catorce tipos, dos maneras de escribir y tres juegos de opciones.',
    'Lo que devuelve la función en cada caso. Coincide con lo que devolvieron GCC 15.2 y Clang 21 en las 168 combinaciones.',
  ],
  omite: [
    'El tamaño. Los dos punteros apuntan al principio de un trozo de 16 bytes. En un `int` suelto, copiar los ocho bytes de un `double` se saldría.',
    'Todo lo demás que hace un compilador al optimizar. Si puede ver de dónde salen los dos punteros, a veces descubre que coinciden y lee de todas formas.',
    'El orden de las instrucciones. GCC y Clang pueden colocar la constante antes o después de la segunda escritura.',
  ],
  fuentes: [CITA_REGLA, CITA_GCC],
};

export const mesaDelCompilador: Mesa<Programa, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios,
};

export default registrar(mesaDelCompilador);
