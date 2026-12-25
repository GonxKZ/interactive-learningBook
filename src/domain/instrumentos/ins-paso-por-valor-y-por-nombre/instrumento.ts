import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { conComa, motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const informe = (lugar: string) => ({ recurso: '05-1963-naur-backus-revised-report-algol60', lugar });

const devuelto = ({ estado }: Final<Estado>): number | null =>
  estado.memoria.dentro[estado.procedimiento] ?? null;

const SUMAS = ['10 las dos', '4 y 10', '10 y 4', '4 las dos'] as const;
const CAMBIOS = [
  '`i` vale 1 y `v[3]` vale 3',
  '`i` vale 1 y `v[1]` vale 3',
  'Todo se queda como estaba',
] as const;

export const mesaDelPaso: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-paso-por-valor-y-por-nombre',
    titulo: 'Qué llega cuando se pasa un argumento',
    resumen:
      'Escribe una llamada en ALGOL 60, elige qué argumentos van por valor y cuáles por nombre, y ejecuta lo que queda después de sustituirlos.',
    representa: [
      'Las tres operaciones del informe: guardar los valores, escribir los nombres en su sitio y ejecutar el cuerpo.',
      'Cuántas veces se calcula cada argumento.',
      'El cambio de nombre de una variable del procedimiento que se llame igual que algo de los argumentos.',
    ],
    omite: [
      'Que ningún compilador copia el texto. Pasa la dirección de un trozo de programa que calcula el argumento, y el resultado es el mismo.',
      'El informe pone entre paréntesis todos los argumentos que puede. Aquí, solo los que llevan operaciones.',
      'Aquí hay tres procedimientos, un array de cuatro elementos y dos variables. Lo que hay es siempre lo mismo al empezar.',
      'Cuando un `for` agota su lista, el informe deja sin definir lo que vale su variable. Aquí se queda con el valor que lo ha parado.',
    ],
    fuentes: [
      informe('§4.7.3.1 a §4.7.3.3'),
      informe('§4.6.4.2 y §4.6.5'),
      { recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§4.6, p. 17' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'una-formula',
      titulo: 'Sumar un array sin nombrarlo',
      invitacion:
        '`i` vale 3 y `v` es 2, 4, 1, 3. A la izquierda `v[i]` va por valor, y a la derecha, por nombre. Sigue cuántas veces se calcula.',
      configuracion: {
        procedimiento: 'suma',
        argumentos: { k: 'i', x: 'v[i]', n: '4' },
        porValor: ['x', 'n'],
        renombra: true,
      },
      comparar: {
        rotulos: ['`x` por valor', '`x` por nombre'],
        configuracion: {
          procedimiento: 'suma',
          argumentos: { k: 'i', x: 'v[i]', n: '4' },
          porValor: ['n'],
          renombra: true,
        },
      },
      horizonte: 38,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto da cada una?',
        opciones: SUMAS,
        correcta: ([valor, nombre]) => {
          const cual = `${devuelto(valor) ?? 0} y ${devuelto(nombre) ?? 0}`;
          return cual === '10 y 10' ? 0 : cual === '4 y 10' ? 1 : cual === '10 y 4' ? 2 : 3;
        },
        explicacion: ([valor, nombre]) =>
          `Dan ${conComa(devuelto(valor) ?? 0)} y ${conComa(devuelto(nombre) ?? 0)}. Por valor, \`v[i]\` se calcula una vez, antes de empezar, cuando \`i\` vale 3. Por nombre se calcula en cada vuelta, y para entonces el bucle ha cambiado \`i\`.`,
      },
      fotogramas: [0, 4, 8, 15],
    },
    {
      id: 'dos-calculos',
      titulo: 'El mismo resultado con más trabajo',
      invitacion:
        'Los dos lados dan lo mismo. Mira cuántas veces se calcula el argumento, y prueba con otros que lleven más operaciones.',
      configuracion: {
        procedimiento: 'cuadrado',
        argumentos: { x: 'v[i] + 1' },
        porValor: ['x'],
        renombra: true,
      },
      comparar: {
        rotulos: ['Por valor', 'Por nombre'],
        configuracion: {
          procedimiento: 'cuadrado',
          argumentos: { x: 'v[i] + 1' },
          porValor: [],
          renombra: true,
        },
      },
      horizonte: 4,
      fotogramas: [0, 1],
    },
    {
      id: 'cambiar-dos-cosas',
      titulo: 'Un cambio que sale mal',
      invitacion:
        '`cambia` guarda una cosa en `t` y pone cada una en el sitio de la otra. Con dos variables sueltas funciona. Aquí la segunda depende de la primera.',
      configuracion: {
        procedimiento: 'cambia',
        argumentos: { x: 'i', y: 'v[i]' },
        porValor: [],
        renombra: true,
      },
      horizonte: 8,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cómo queda todo, si al empezar `i` vale 3 y `v[3]` vale 1?',
        opciones: CAMBIOS,
        correcta: ([{ estado }]) =>
          estado.memoria.variables['i'] === 1 ? (estado.memoria.v[2] === 3 ? 0 : 1) : 2,
        explicacion: ([{ estado }]) =>
          `Cuando toca guardar en \`v[i]\`, \`i\` ya vale ${estado.memoria.variables['i'] ?? 0}. El 3 se escribe en \`v[1]\`, que no tenía nada que ver, y \`v[3]\` se queda con el ${estado.memoria.v[2] ?? 0} que tenía.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'dos-que-se-llaman-igual',
      titulo: 'Dos variables que se llaman `t`',
      invitacion:
        'Quien llama tiene una `t`, y el procedimiento, otra. El informe manda cambiarle el nombre a la de dentro. Quita esa regla y mira qué pasa.',
      configuracion: {
        procedimiento: 'cambia',
        argumentos: { x: 't', y: 'i' },
        porValor: [],
        renombra: true,
      },
      horizonte: 8,
      fotogramas: [0, 3],
    },
  ],
};

export default registrar(mesaDelPaso);
