import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '../../laboratorios/nucleo/motor.ts';
import { comoNumero } from './mezcla.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const N4950 = '07-spec-2023-wg21-cpp23-n4950';

const ficha: FichaDeMesa = {
  id: 'ins-conversiones-aritmeticas',
  titulo: 'En qué tipo se hace la cuenta',
  resumen:
    'Dos números de tipos distintos en una suma o en una comparación, el tipo que elige C++ para los dos y lo que vale cada uno después de cambiar.',
  representa: [
    'Las conversiones aritméticas habituales de C++ entre los enteros, `float` y `double`, con sus tres casos cuando solo uno de los dos lleva signo.',
    'Que un `char` pasa a `int` antes de cualquier cuenta.',
    'Lo que vale cada número después de convertirlo, con el redondeo de `float` y de `double`.',
    'Que un `long` mide 64 bits en Linux y 32 en Windows, y que por eso la misma línea puede dar otra cosa.',
  ],
  omite: [
    'En las máquinas ARM con Linux, `char` no lleva signo. Aquí sí, como en x86-64. Pasa a `int` igualmente, pero un 200 valdría otra cosa.',
    'Los `short` y los `bool`, que pasan a `int` igual que un `char`, y las enumeraciones, `long double` y los campos de bits, que tienen reglas propias.',
    'Que el compilador avisa de algunas de estas mezclas con `-Wsign-compare` y con `-Wconversion`.',
    'Un entero que no cabe justo en un `float` se puede quedar en el de antes o en el de después, y la norma deja elegir a cada compilador. Aquí se queda en el más cercano, que es lo que hacen GCC y Clang.',
  ],
  fuentes: [
    { recurso: N4950, lugar: '§7.4, párr. 1' },
    { recurso: N4950, lugar: '§7.3.7, párr. 1' },
    { recurso: N4950, lugar: '§7.3.9, párr. 3' },
    { recurso: N4950, lugar: '§7.3.11, párr. 2' },
  ],
};

const cierto = (estado: Estado): boolean => estado.resultado?.clase === 'cierto' && estado.resultado.valor;

export const insConversionesAritmeticas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: [
    {
      id: 'menos-uno',
      titulo: 'Un −1 y un 1',
      invitacion:
        'Un `int` y un `unsigned`. Avanza y mira en qué punto de la regla cae cada uno. Después toca otro tipo para `b` y vuelve a hacer la cuenta.',
      configuracion: {
        plataforma: 'linux',
        operacion: '<',
        a: { tipo: 'int', numero: '−1' },
        b: { tipo: 'unsigned', numero: '1' },
      },
      horizonte: 12,
      fotogramas: [0, 2, 4],
      prediccion: {
        pregunta: '¿Es `a` menor que `b`?',
        opciones: ['Sí, porque −1 es menor que 1', 'No'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => (cierto(estado) ? 0 : 1),
        explicacion: ([{ estado }]) =>
          `La comparación se hace en \`unsigned\`, y ahí no hay negativos. El −1 pasa a ser ${comoNumero(estado.a.valor)}, el mayor de todos.`,
      },
    },
    {
      id: 'en-linux-y-en-windows',
      titulo: 'La misma línea en dos sistemas',
      invitacion:
        'Un `long` y un `unsigned`. En Windows un `long` mide la mitad. Fíjate en el momento de elegir el tipo de los dos.',
      configuracion: {
        plataforma: 'linux',
        operacion: '<',
        a: { tipo: 'long', numero: '−1' },
        b: { tipo: 'unsigned', numero: '1' },
      },
      comparar: {
        rotulos: ['En Linux', 'En Windows'],
        configuracion: {
          plataforma: 'windows',
          operacion: '<',
          a: { tipo: 'long', numero: '−1' },
          b: { tipo: 'unsigned', numero: '1' },
        },
      },
      horizonte: 4,
      fotogramas: [0, 3, 4],
    },
    {
      id: 'sumar-cero',
      titulo: 'Sumar un cero',
      invitacion:
        'A un `int` grande se le suma un 0 de tipo `float`. Mira lo que le pasa antes de sumar. Con `b` en `double` ya no ocurre.',
      configuracion: {
        plataforma: 'linux',
        operacion: '+',
        a: { tipo: 'int', numero: '16777217' },
        b: { tipo: 'float', numero: '0' },
      },
      horizonte: 12,
      fotogramas: [0, 3, 4],
    },
    {
      id: 'dos-letras',
      titulo: 'Dos letras que suman más que una',
      invitacion:
        'En un `char` caben los números del −128 al 127. Se suman un 100 y otro 100, y el resultado no es un `char`.',
      configuracion: {
        plataforma: 'linux',
        operacion: '+',
        a: { tipo: 'char', numero: '100' },
        b: { tipo: 'char', numero: '100' },
      },
      horizonte: 12,
      fotogramas: [0, 1, 4],
    },
    {
      id: 'tus-numeros',
      titulo: 'Tus números',
      invitacion:
        'Escribe dos números, elige la cuenta y pon a cada uno en el tipo que quieras. Busca una pareja en la que la máquina no diga lo mismo que un papel.',
      configuracion: {
        plataforma: 'linux',
        operacion: '-',
        a: { tipo: 'unsigned', numero: '2' },
        b: { tipo: 'unsigned long', numero: '3' },
      },
      horizonte: 40,
      fotogramas: [0, 4],
    },
  ],
};

export default registrar(insConversionesAritmeticas);
