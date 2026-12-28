import type { Mesa } from '../../laboratorios/nucleo/motor.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const SIN_USAR = `doble(x) = x + x
primero(x, y) = x
doble(primero(3 * 4, 5 * 6))`;

const REPETIDA = `doble(x) = x + x
doble(doble(3 * 4))`;

const PENDIENTES = `suma(n, a) = si n == 0 entonces a si no suma(n - 1, a + n)
suma(4, 0)`;

const ROTULOS = ['Por necesidad', 'De otra manera'] as const;
const una = (programa: string, rival: Configuracion['rival']): Configuracion => ({
  programa,
  papel: 'una',
  rival,
});
const otra = (programa: string, rival: Configuracion['rival']): Configuracion => ({
  programa,
  papel: 'otra',
  rival,
});

export const mesaDeLaPereza: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-thunks-y-pereza',
    titulo: 'Cuándo se hace cada cuenta',
    resumen:
      'El mismo programa evaluado de dos maneras, con las operaciones que hace y lo que tiene que guardar.',
    representa: [
      'Cuándo se calcula cada argumento por valor, por nombre y por necesidad, y cuántas veces.',
      'Que una cuenta pendiente conserva las cajas que necesita, y que al calcularse las suelta.',
      'Que `!` delante de un argumento obliga a calcularlo antes de llamar, de cualquiera de las tres maneras.',
    ],
    omite: [
      'La memoria de cada caja y de la pila. Aquí se cuentan cajas, y una pendiente ocupa bastante más que un número.',
      'Las listas y los demás datos. Solo hay números enteros, y el sí o no de una comparación.',
      'Lo que hacen los compiladores para averiguar qué argumentos se van a usar seguro y calcularlos antes.',
    ],
    fuentes: [
      {
        recurso: '09-1987-peyton-jones-implementation-of-functional-programming-languages',
        lugar: 'p. 194',
      },
      { recurso: '09-1992-peyton-jones-spineless-tagless-g-machine', lugar: 'pp. 11 y 12' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'lo-que-no-se-usa',
      titulo: 'Una cuenta que nadie necesita',
      invitacion:
        '`primero` no usa su segundo argumento. Mira cuándo se hace cada cuenta en las dos historias, y después escribe tu programa.',
      configuracion: una(SIN_USAR, 'valor'),
      comparar: { rotulos: ROTULOS, configuracion: otra(SIN_USAR, 'valor') },
      horizonte: 10,
      fotogramas: [0, 2, 4],
      prediccion: {
        pregunta: '¿Cuántas operaciones hace por valor que por necesidad no hacen falta?',
        opciones: ['Ninguna', 'Una', 'Dos'],
        segun: 'las-dos-historias',
        correcta: ([perezosa, rival]) => {
          const deMas = rival.estado.operaciones - perezosa.estado.operaciones;
          return deMas === 1 ? 1 : deMas === 2 ? 2 : 0;
        },
        explicacion: ([perezosa, rival]) =>
          `Por necesidad son ${perezosa.estado.operaciones} y por valor, ${rival.estado.operaciones}. La de más es \`5 * 6\`, que se calcula antes de llamar a \`primero\` y no la mira nadie. Las dos multiplican \`3 * 4\` una vez, aunque \`doble\` la use dos.`,
      },
    },
    {
      id: 'tantas-veces-como-se-use',
      titulo: 'Rehacer la cuenta en cada uso',
      invitacion:
        'La segunda historia va por nombre. Cada `doble` usa dos veces lo que le dan. Cuenta cuántas veces se multiplica.',
      configuracion: una(REPETIDA, 'nombre'),
      comparar: { rotulos: ROTULOS, configuracion: otra(REPETIDA, 'nombre') },
      horizonte: 12,
      fotogramas: [0, 3, 5],
      prediccion: {
        pregunta: '¿Cuántas operaciones se hacen por nombre?',
        opciones: ['Tres, las mismas que por necesidad', 'Cinco', 'Siete'],
        segun: 'las-dos-historias',
        correcta: ([, rival]) => ({ 3: 0, 5: 1 })[rival.estado.operaciones] ?? 2,
        explicacion: ([perezosa, rival]) =>
          `Son ${rival.estado.operaciones}, y por necesidad, ${perezosa.estado.operaciones}. El \`doble\` de fuera pide dos veces el de dentro, y cada una de esas pide dos veces el producto. Con otro \`doble\` más se harían quince.`,
      },
    },
    {
      id: 'sumas-pendientes',
      titulo: 'Sumas que nadie ha hecho',
      invitacion:
        '`suma` lleva la cuenta en `a`, y no la mira hasta el final. Fíjate en cuántas cajas hay a la vez en cada historia.',
      configuracion: una(PENDIENTES, 'valor'),
      comparar: { rotulos: ROTULOS, configuracion: otra(PENDIENTES, 'valor') },
      horizonte: 24,
      fotogramas: [0, 7, 13, 18],
      prediccion: {
        pregunta: '¿En cuál de las dos llega a haber más cajas a la vez?',
        opciones: ['Por necesidad', 'Por valor', 'Hay las mismas'],
        segun: 'las-dos-historias',
        correcta: ([perezosa, rival]) => {
          const deMas = perezosa.estado.maximo - rival.estado.maximo;
          return deMas > 0 ? 0 : deMas < 0 ? 1 : 2;
        },
        explicacion: ([perezosa, rival]) =>
          `Por necesidad llega a haber ${perezosa.estado.maximo}, y por valor nunca más de ${rival.estado.maximo}. En cada vuelta se mira \`n\`, y por eso se calcula. A \`a\` no la mira nadie, así que cada suma se queda pendiente y conserva la anterior.`,
      },
    },
  ],
};

export default registrar(mesaDeLaPereza);
