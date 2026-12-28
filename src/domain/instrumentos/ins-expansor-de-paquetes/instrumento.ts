import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Final, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escribir, llamadasA, valorDe } from './arbol.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { motor } from './motor.ts';

const NORMA = '07-spec-2023-wg21-cpp23-n4950';
const TRES = ['a', 'b', 'c'] as const;
const NUMEROS = ['10', '3', '2'] as const;

const cuantas = ({ estado: { arbol } }: Final<Estado>, funcion: string): number => llamadasA(arbol, funcion);
const queda = ({ estado: { arbol } }: Final<Estado>): string => escribir(arbol);
const vale = ({ estado: { arbol } }: Final<Estado>): number => valorDe(arbol) ?? 0;

const LLAMADAS = [
  [3, 1],
  [1, 3],
  [3, 3],
  [1, 1],
] as const;
const VALORES = [5, 9, 15, -5] as const;
const VECES = ['ninguna vez', 'una vez', 'dos veces', 'tres veces'] as const;

export const mesaDelExpansor: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-expansor-de-paquetes',
    titulo: 'El expansor de paquetes',
    resumen:
      'Una expresión con puntos suspensivos y un paquete de argumentos. Se expande copia a copia, y se ve qué trozo se repite y qué queda al final.',
    representa: [
      'Hasta dónde llega el patrón de cada juego de puntos, que es lo que se copia.',
      'Una copia por elemento, separadas con comas, y nada si el paquete está vacío.',
      'Por qué lado empieza a juntar un plegado, y dónde caen los paréntesis.',
    ],
    omite: [
      'Los paquetes de tipos. Aquí se reparten valores, y con los tipos pasa lo mismo.',
      'Los plegados con otros operadores. Con `&&`, `||` y la coma, el paquete vacío sí compila.',
      'El orden en que se evalúan los argumentos de la llamada que queda.',
    ],
    fuentes: [
      { recurso: NORMA, lugar: '§13.7.4' },
      { recurso: '08-spec-2026-eel-expr-prim-fold', lugar: 'párrs. 1 a 3' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'dentro-o-fuera',
      titulo: 'Los puntos, fuera o dentro',
      invitacion:
        'Las dos líneas se distinguen en dónde están los puntos. Lo subrayado es el patrón, y se copia una vez por cada elemento del paquete.',
      configuracion: { texto: 'mostrar(doble(n)...)', elementos: TRES },
      comparar: {
        rotulos: ['Fuera del paréntesis', 'Dentro'],
        configuracion: { texto: 'mostrar(suma(n...))', elementos: TRES },
      },
      horizonte: 3,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuántas veces se llama a `doble` y cuántas a `suma`?',
        opciones: ['Tres y una', 'Una y tres', 'Tres y tres', 'Una y una'],
        correcta: ([fuera, dentro]) =>
          LLAMADAS.findIndex(([a, b]) => a === cuantas(fuera, 'doble') && b === cuantas(dentro, 'suma')),
        explicacion: ([fuera, dentro]) =>
          `A \`doble\` se la llama ${VECES[cuantas(fuera, 'doble')] ?? ''}, porque el patrón es \`doble(n)\` y se copia entero. A \`suma\`, ${VECES[cuantas(dentro, 'suma')] ?? ''}. Su patrón es \`n\`, y lo que se copia va todo a la misma llamada.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'por-que-lado',
      titulo: 'Por qué lado se empieza',
      invitacion:
        'El paquete son 10, 3 y 2. Los puntos están delante en una y detrás en la otra. Fíjate en por cuál se empieza y en lo que queda dentro de cada paréntesis.',
      configuracion: { texto: '(... - n)', elementos: NUMEROS },
      comparar: {
        rotulos: ['Puntos delante', 'Puntos detrás'],
        configuracion: { texto: '(n - ...)', elementos: NUMEROS },
      },
      horizonte: 3,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto vale la que tiene los puntos detrás?',
        opciones: ['5', '9', '15', '−5'],
        correcta: ([, detras]) => VALORES.findIndex((valor) => valor === vale(detras)),
        explicacion: ([delante, detras]) =>
          `\`${queda(detras)}\` son ${vale(detras)}, porque se empieza por el final y al 10 se le quita lo que queda de los otros dos. \`${queda(delante)}\` son ${vale(delante)}, que es lo que da la resta de siempre.`,
      },
      fotogramas: [0, 1, 2, 3],
    },
    {
      id: 'tu-patron',
      titulo: 'Tu propio patrón',
      invitacion:
        'Escribe una expresión con `n` y con sus puntos. Prueba dos juegos, uno dentro de otro, y prueba también a dejar el paquete vacío.',
      configuracion: { texto: 'mostrar(n + suma(n...)...)', elementos: TRES },
      horizonte: 6,
      fotogramas: [0, 1, 3, 4, 6],
    },
  ],
};

export default registrar(mesaDelExpansor);
