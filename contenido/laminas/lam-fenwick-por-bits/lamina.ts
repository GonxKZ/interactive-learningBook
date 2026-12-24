import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const TR88 = 'fenwick-1993-bit-tr88';
const TABLA: Cita = { recurso: TR88, lugar: 'figuras 1 y 2, p. 1' };
const LEER: Cita = { recurso: TR88, lugar: '«The cumulative probability», p. 3' };
const CAMBIAR: Cita = { recurso: TR88, lugar: '«Updating the table», p. 4' };

const piezas: readonly Pieza[] = [
  {
    id: 'numeros',
    padre: null,
    nombre: 'Los números',
    categoria: 'ilustracion',
    queEs: 'Dieciséis números en fila, contados desde el 1. Son los que se quieren sumar.',
    porQue: 'No se guardan en ningún sitio. Si hace falta uno suelto, se saca restando.',
    cita: TABLA,
  },
  {
    id: 'casillas',
    padre: null,
    nombre: 'Las casillas',
    ingles: 'binary indexed tree',
    categoria: 'ilustracion',
    queEs: 'Dieciséis casillas, una por número. Cada una guarda la suma del tramo que tiene debajo.',
    porQue: 'Con los tramos bien elegidos, unos pocos bastan para sumar desde el principio hasta donde sea.',
    cita: TABLA,
  },
  {
    id: 'casillas/impares',
    padre: 'casillas',
    nombre: 'Las impares',
    categoria: 'ilustracion',
    queEs: 'Acaban en 1. Guardan solo su número.',
    porQue: 'Su último uno vale 1, y ese es el largo del tramo. Son la mitad de las casillas.',
    cita: TABLA,
  },
  {
    id: 'casillas/seis',
    padre: 'casillas',
    nombre: 'La 6',
    categoria: 'ilustracion',
    queEs: 'Es 00110. Su último uno vale 2 y guarda lo que suman el 5 y el 6.',
    porQue: 'Junta la impar que tiene delante con su propio número.',
    cita: TABLA,
  },
  {
    id: 'casillas/doce',
    padre: 'casillas',
    nombre: 'La 12',
    categoria: 'ilustracion',
    queEs: 'Es 01100. Su último uno vale 4 y guarda del 9 al 12.',
    porQue: 'Empieza justo donde acaba el tramo de la 8.',
    cita: TABLA,
  },
  {
    id: 'casillas/ocho',
    padre: 'casillas',
    nombre: 'La 8',
    categoria: 'ilustracion',
    queEs: 'Es 01000. Guarda del 1 al 8.',
    porQue: 'La usan todas las sumas que llegan del 8 al 15.',
    sinElla: 'Habría que juntar esos ocho números con otras casillas más cortas.',
    cita: TABLA,
  },
  {
    id: 'casillas/dieciseis',
    padre: 'casillas',
    nombre: 'La 16',
    categoria: 'ilustracion',
    queEs: 'Es 10000. Guarda la suma de los dieciséis.',
    porQue: 'Cambie el número que cambie, hay que corregirla.',
    cita: CAMBIAR,
  },
  {
    id: 'posicion',
    padre: null,
    nombre: 'La posición en binario',
    categoria: 'ilustracion',
    queEs: 'El número de la casilla, escrito con cinco bits.',
    porQue: 'De ahí salen el largo del tramo y la casilla a la que se va después. No hay punteros.',
    cita: LEER,
  },
  {
    id: 'posicion/ultimo-uno',
    padre: 'posicion',
    nombre: 'El último uno',
    ingles: 'least significant one bit',
    categoria: 'ilustracion',
    queEs: 'El uno que está más a la derecha, con los ceros que lleva detrás. Es `k & -k`.',
    porQue: 'Quitándolo se pasa al tramo de al lado, y sumándolo, a la casilla que cubre a esta.',
    sinElla: 'Habría que guardar en cada casilla dónde empieza y a cuál se va después.',
    cita: { recurso: TR88, lugar: 'pp. 2-3' },
  },
];

const lamina: Lamina = {
  id: 'lam-fenwick-por-bits',
  titulo: 'Lo que guarda cada casilla de un árbol de Fenwick',
  pregunta: '¿Qué tiene que ver el número de la casilla, en binario, con lo que hay dentro?',
  piezas,
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'numeros',
      hacia: 'casillas/impares',
      explicacion: 'Cada impar copia el suyo.',
    },
    {
      tipo: 'alimenta',
      desde: 'casillas/impares',
      hacia: 'casillas/seis',
      explicacion: 'Lo que cambie en la 5 cambia también en la 6.',
    },
    {
      tipo: 'alimenta',
      desde: 'casillas/seis',
      hacia: 'casillas/ocho',
      explicacion: 'Y de la 6 se pasa a la 8.',
    },
    {
      tipo: 'alimenta',
      desde: 'casillas/ocho',
      hacia: 'casillas/dieciseis',
      explicacion: 'La 16 cubre todo lo que cubre la 8.',
    },
    {
      tipo: 'precede',
      desde: 'casillas/ocho',
      hacia: 'casillas/doce',
      explicacion: 'El tramo de la 12 empieza donde acaba el de la 8.',
    },
    {
      tipo: 'controla',
      desde: 'posicion/ultimo-uno',
      hacia: 'casillas',
      explicacion: 'Lo que vale el último uno es la cantidad de números que suma la casilla.',
    },
  ],
  recorridos: [
    {
      id: 'sumar-trece',
      titulo: 'Sumar los 13 primeros',
      pasos: [
        { pieza: 'posicion', texto: 'Trece es 01101. Tiene tres unos, y se van a mirar tres casillas.' },
        {
          pieza: 'casillas/impares',
          texto: 'La 13 guarda solo el número 13. Se quita el último uno y queda 01100.',
        },
        { pieza: 'casillas/doce', texto: 'La 12 tiene del 9 al 12. Se quita otro uno y queda 01000.' },
        {
          pieza: 'casillas/ocho',
          texto: 'La 8 tiene del 1 al 8. Al quitar el último uno no queda nada, y se ha acabado.',
        },
      ],
    },
    {
      id: 'cambiar-el-cinco',
      titulo: 'Cambiar el quinto número',
      pasos: [
        { pieza: 'numeros', texto: 'El quinto número sube 3.' },
        {
          pieza: 'casillas/impares',
          texto: 'La 5 es 00101. Se le suman 3. Su último uno vale 1, y 5 + 1 es 6.',
        },
        {
          pieza: 'casillas/seis',
          texto: 'La 6 es 00110. Se le suman 3. Su último uno vale 2, y 6 + 2 es 8.',
        },
        { pieza: 'casillas/ocho', texto: 'La 8 también lo tiene debajo. Se le suman 3, y 8 + 8 es 16.' },
        { pieza: 'casillas/dieciseis', texto: 'Y la 16. La siguiente sería la 32, que no está.' },
      ],
    },
  ],
  omite: [
    'La casilla 0 de Fenwick, que guarda aparte el primer número. Aquí se cuenta desde el 1, como en casi todos los programas de ahora.',
    'Lo que ocupan en la memoria. Dieciséis enteros de 32 bits caben en una sola línea de caché.',
  ],
  fuentes: [TABLA, LEER, CAMBIAR],
};

export default lamina;
