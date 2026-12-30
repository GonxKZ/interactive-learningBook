import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { ARGUMENTOS, comoSeEscribe } from './ligar.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Puestas, Suceso } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'ins-tabla-de-ligaduras',
  titulo: 'En qué función acaba cada uno',
  resumen:
    'Cinco argumentos, cuatro funciones que solo se diferencian en la referencia que reciben, y con cuál se queda cada uno.',
  representa: [
    'A qué se liga cada una de las cuatro referencias a `int`, las veinte parejas de la tabla del capítulo.',
    'Cuál elige el compilador si a un argumento le valen varias, y qué pasa al quitar cualquiera de ellas.',
    'Que con otro tipo se hace antes un `int` nuevo, y ese es siempre un rvalue.',
  ],
  omite: [
    'Una función que reciba el `int` por valor. Con cualquiera de estas al lado, muchas llamadas serían ambiguas.',
    'Los tipos que no se convierten solos. Con un `std::string`, ninguna de las cuatro valdría.',
    'Los campos de bits, que son lvalues y no se ligan a una `int&`.',
  ],
  fuentes: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.4.4, párr. 5' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§12.2.4.3, párr. 3.2' },
  ],
};

const LAS_CUATRO: Puestas = { 'int&': true, 'int&&': true, 'const int&&': true, 'const int&': true };
const COPIAR_O_MOVER: Puestas = { 'int&': false, 'int&&': true, 'const int&&': false, 'const int&': true };

const losDe = ({ bolas, tipo }: Estado, en: string): readonly string[] =>
  ARGUMENTOS.filter((uno) => bolas[uno].en === en).map((uno) => comoSeEscribe(uno, tipo));

export const insTablaDeLigaduras: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: [
    {
      id: 'las-cuatro',
      titulo: 'Las cuatro funciones',
      invitacion:
        'Cada argumento cae hasta la primera función que le vale. Avanza, y después toca el nombre de una función para quitarla.',
      configuracion: { tipo: 'int', puestas: LAS_CUATRO },
      horizonte: 12,
      fotogramas: [0, 2, 4],
      prediccion: {
        pregunta: '¿Cuántos de los cinco acaban en `f(const int&)`?',
        opciones: ['Los cinco', 'Dos', 'Uno', 'Ninguno'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => [5, 2, 1, 0].indexOf(losDe(estado, 'const int&').length),
        explicacion: ([{ estado }]) =>
          `Los aceptaría a todos, y es la última en la que se piensa. Hasta ella solo llega \`${losDe(estado, 'const int&').join('`, `')}\`, que tiene nombre y es \`const\`.`,
      },
    },
    {
      id: 'copiar-o-mover',
      titulo: 'Solo dos, una para copiar y otra para mover',
      invitacion:
        'Es la pareja que tienen casi todas las clases. Mira dónde acaba cada uno, y fíjate en los dos que llevan `std::move`.',
      configuracion: { tipo: 'int', puestas: COPIAR_O_MOVER },
      horizonte: 12,
      fotogramas: [0, 2, 4],
      prediccion: {
        pregunta: '¿Dónde acaba `std::move(c)`, si `c` es `const`?',
        opciones: ['En `f(int&&)`', 'En `f(const int&)`', 'En ninguna, y no compila'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => ['int&&', 'const int&', 'suelo'].indexOf(estado.bolas['mover-c'].en),
        explicacion: ([{ estado }]) =>
          `Es un rvalue, pero \`const\`, y a una \`int&&\` no se liga. Acaba en \`f(${estado.bolas['mover-c'].en})\`, con \`${losDe(estado, 'const int&')[0] ?? ''}\`. Se ha pedido mover, se copia y nadie avisa.`,
      },
    },
    {
      id: 'otro-tipo',
      titulo: 'Con un `double`',
      invitacion:
        'Las funciones piden un `int` en los dos lados. A la derecha se les da un `double`, y hay que hacer un `int` con él.',
      configuracion: { tipo: 'int', puestas: LAS_CUATRO },
      comparar: {
        rotulos: ['Son `int`', 'Son `double`'],
        configuracion: { tipo: 'double', puestas: LAS_CUATRO },
      },
      horizonte: 12,
      fotogramas: [0, 2, 4],
      prediccion: {
        pregunta: '¿Dónde acaba `f(n)` si `n` es un `double`?',
        opciones: ['En `f(int&)`, como antes', 'En `f(int&&)`', 'En `f(const int&)`', 'No compila'],
        segun: 'las-dos-historias',
        correcta: ([, { estado }]) => ['int&', 'int&&', 'const int&', 'suelo'].indexOf(estado.bolas.n.en),
        explicacion: ([, { estado }]) =>
          `En \`f(${estado.bolas.n.en})\`, que nunca se ligaría a un \`int\` con nombre. Pero aquí no se liga a \`n\`. Se liga al \`int\` que se acaba de hacer con ella, y ese no tiene nombre ni es \`const\`.`,
      },
    },
    {
      id: 'tus-funciones',
      titulo: 'Tus funciones',
      invitacion:
        'Quita y pon las que quieras, y cambia el tipo de `n` y de `c`. ¿Cuántas funciones hacen falta para que compilen los cinco?',
      configuracion: {
        tipo: 'int',
        puestas: { 'int&': true, 'int&&': true, 'const int&&': false, 'const int&': false },
      },
      horizonte: 40,
      fotogramas: [0, 5],
    },
  ],
};

export default registrar(insTablaDeLigaduras);
