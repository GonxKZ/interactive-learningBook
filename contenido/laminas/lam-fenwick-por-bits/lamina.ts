import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const tr88 = (lugar: string): Cita => ({ recurso: 'fenwick-1993-bit-tr88', lugar });
const tr110 = (lugar: string): Cita => ({ recurso: 'fenwick-1995-bit-tr110', lugar });
const cpalg = (lugar: string): Cita => ({ recurso: 'cpalg-2026-fenwick_tree_bit', lugar });
const TABLA = tr88('figuras 1 y 2, p. 1');
const LEER = tr88('«The cumulative probability», p. 3');
const CAMBIAR = tr88('«Updating the table», p. 4');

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
    id: 'casillas/de-dos',
    padre: 'casillas',
    nombre: 'Las de dos',
    categoria: 'ilustracion',
    queEs: 'La 2, la 6, la 10 y la 14. Su último uno vale 2, y guardan lo que suman dos números.',
    porQue: 'Cada una junta la impar que tiene delante con su propio número.',
    cita: TABLA,
  },
  {
    id: 'casillas/de-cuatro',
    padre: 'casillas',
    nombre: 'Las de cuatro',
    categoria: 'ilustracion',
    queEs: 'La 4 y la 12. Su último uno vale 4, y guardan del 1 al 4 y del 9 al 12.',
    porQue: 'El tramo de la 12 empieza justo donde acaba el de la 8.',
    cita: TABLA,
  },
  {
    id: 'casillas/ocho',
    padre: 'casillas',
    nombre: 'La 8',
    categoria: 'ilustracion',
    queEs: 'Es 01000. Guarda del 1 al 8.',
    porQue: 'La usan todas las sumas que acaban entre el 8 y el 15.',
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
    cita: tr88('pp. 2-3'),
  },
  {
    id: 'cuenta',
    padre: null,
    nombre: 'El recuadro y la cuenta',
    categoria: 'ilustracion',
    queEs: 'Dónde está el programa y lo que lleva sumado. Son dos variables.',
    porQue: 'El siguiente sitio sale del de ahora, así que no hay que acordarse de nada más.',
    cita: LEER,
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
      hacia: 'casillas/de-dos',
      explicacion: 'Lo que cambie en la 5 cambia también en la 6.',
    },
    {
      tipo: 'alimenta',
      desde: 'casillas/de-dos',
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
      hacia: 'casillas/de-cuatro',
      explicacion: 'El tramo de la 12 empieza donde acaba el de la 8.',
    },
    {
      tipo: 'controla',
      desde: 'posicion/ultimo-uno',
      hacia: 'casillas',
      explicacion: 'Lo que vale el último uno es la cantidad de números que suma la casilla.',
    },
    {
      tipo: 'controla',
      desde: 'posicion/ultimo-uno',
      hacia: 'cuenta',
      explicacion: 'Al quitarlo o al sumarlo sale el sitio al que va el recuadro después.',
    },
  ],
  recorridos: [
    {
      id: 'sumar-trece',
      titulo: 'Sumar los trece primeros',
      pasos: [
        { pieza: 'cuenta', texto: '13 es 01101. Tiene tres unos, el del 8, el del 4 y el del 1.' },
        {
          pieza: 'cuenta',
          texto: 'Se empieza por la casilla 13, que lleva solo el decimotercero. Van 9.',
        },
        {
          pieza: 'cuenta',
          texto:
            '13 sin su último uno es 01100, el 12. La casilla 12 lleva cuatro números, que suman 21. Van 30.',
        },
        {
          pieza: 'cuenta',
          texto: '12 sin el suyo es 01000, el 8. La 8 lleva los ocho que faltaban, que suman 31. Van 61.',
        },
        { pieza: 'cuenta', texto: '8 sin el suyo es 0, y ahí se acaba. Trece números con tres lecturas.' },
      ],
    },
    {
      id: 'sumar-doce',
      titulo: 'Sumar los doce primeros',
      pasos: [
        {
          pieza: 'cuenta',
          texto: 'La casilla 12 lleva 21. Son cuatro números, del noveno al duodécimo.',
        },
        { pieza: 'cuenta', texto: 'Los ocho de delante están en la 8. 21 + 31 son 52.' },
      ],
    },
    {
      id: 'quince-y-dieciseis',
      titulo: 'Sumar dieciséis y sumar quince',
      pasos: [
        { pieza: 'cuenta', texto: '16 es 10000. Tiene un solo uno, y con una lectura están todos.' },
        { pieza: 'cuenta', texto: '15 es 01111. Se empieza por la 15, que lleva un número.' },
        { pieza: 'cuenta', texto: 'Sin su último uno queda 01110, el 14, y la 14 lleva dos. Van 25.' },
        { pieza: 'cuenta', texto: 'Del 14 se pasa al 12, que es 01100, y la 12 lleva cuatro. Van 46.' },
        {
          pieza: 'cuenta',
          texto: 'Y del 12, al 8. La 8 lleva ocho y sale 77, con un número menos y cuatro lecturas.',
        },
      ],
    },
    {
      id: 'un-tramo',
      titulo: 'Sumar del cuarto al decimotercero',
      pasos: [
        { pieza: 'numeros', texto: 'Son diez números, y no hay ninguna casilla que empiece en el 4.' },
        { pieza: 'cuenta', texto: 'Se suman los trece primeros, como antes. 61.' },
        {
          pieza: 'cuenta',
          texto: 'Sobran los tres de delante, que están en la 3 y en la 2. 4 + 4 son 8, y quedan 53.',
        },
      ],
    },
    {
      id: 'uno-suelto',
      titulo: 'Sacar el octavo, que no está apuntado',
      pasos: [
        {
          pieza: 'cuenta',
          texto: 'Los números están tapados, porque no se guardan. El octavo va en la 8 con otros siete.',
        },
        {
          pieza: 'cuenta',
          texto: 'Hay que quitarle los siete primeros. La 7 lleva el séptimo, que es 2. Quedan 29.',
        },
        { pieza: 'cuenta', texto: 'La 6 lleva el quinto y el sexto, que suman 14. Quedan 15.' },
        { pieza: 'cuenta', texto: 'La 4 lleva los cuatro primeros, que suman 9. El octavo es 6.' },
      ],
    },
    {
      id: 'de-uno-en-uno',
      titulo: 'Ir siempre a la casilla de al lado',
      pasos: [
        { pieza: 'cuenta', texto: 'Se quieren sumar trece y se empieza bien. La 13 lleva 9.' },
        {
          pieza: 'cuenta',
          texto: 'Restando 1 se llega a la 12, que es la que toca. En un impar, el último uno vale 1.',
        },
        {
          pieza: 'cuenta',
          texto: 'Restando 1 otra vez sale la 11. El undécimo ya estaba en la 12, y se cuenta dos veces.',
        },
        {
          pieza: 'cuenta',
          texto: 'Al llegar a la 1 salen 120, y eran 61. El primero se ha contado cuatro veces.',
        },
      ],
    },
    {
      id: 'cambiar-el-cinco',
      titulo: 'Cambiar el quinto número',
      pasos: [
        { pieza: 'numeros', texto: 'El quinto pasa de 5 a 8. Todavía no lo sabe ninguna casilla.' },
        { pieza: 'cuenta', texto: 'La 5 lo lleva a él solo. Tenía 5, y con 3 más son 8.' },
        {
          pieza: 'cuenta',
          texto: 'El último uno de 5 vale 1, y 5 + 1 es 6. La 6 lo lleva junto al sexto. 14 + 3 son 17.',
        },
        {
          pieza: 'cuenta',
          texto: 'El de 6 vale 2, y 6 + 2 es 8. La 7 no lo lleva y no se toca. 31 + 3 son 34.',
        },
        {
          pieza: 'cuenta',
          texto: 'El de 8 vale 8, y 8 + 8 es 16. 80 + 3 son 83. La siguiente sería la 32, que no está.',
        },
      ],
    },
    {
      id: 'el-que-mas-toca',
      titulo: 'El cambio que más toca y el que menos',
      pasos: [
        {
          pieza: 'cuenta',
          texto: 'El primero sube 1. Lo llevan la 1, la 2, la 4, la 8 y la 16, una de cada renglón.',
        },
        { pieza: 'cuenta', texto: 'Ahora sube 1 el decimosexto. Solo lo lleva la 16.' },
      ],
    },
    {
      id: 'llenar',
      titulo: 'Llenarlas la primera vez',
      pasos: [
        { pieza: 'cuenta', texto: 'Las dieciséis casillas empiezan a cero.' },
        {
          pieza: 'cuenta',
          texto: 'La 1 coge su número, que es 3, y se lo da a la 2, la siguiente que lo lleva.',
        },
        {
          pieza: 'cuenta',
          texto: 'La 2 tenía esos 3. Les suma su número, que es 1, y le da los 4 a la casilla 4.',
        },
        {
          pieza: 'cuenta',
          texto: 'La 4 tenía 4 de la 2 y 4 de la 3. Con su 1 son 9, y se los da a la 8.',
        },
        {
          pieza: 'cuenta',
          texto: 'A la 8 le han llegado 9 de la 4, 14 de la 6 y 2 de la 7. Con su 6 son 31.',
        },
        {
          pieza: 'cuenta',
          texto: 'Al acabar van 31 sumas. Cambiando los números de uno en uno habrían sido 48.',
        },
      ],
    },
    {
      id: 'un-tramo-de-golpe',
      titulo: 'Subir uno del quinto al décimo',
      pasos: [
        { pieza: 'numeros', texto: 'Ahora no son cantidades. Son escalones, y no hay ninguno.' },
        { pieza: 'cuenta', texto: 'En el 5 se sube uno. Lo apuntan la 5, la 6, la 8 y la 16.' },
        {
          pieza: 'cuenta',
          texto: 'En el 11 se baja. Lo apuntan la 11, la 12 y la 16, que se queda otra vez a 0.',
        },
        {
          pieza: 'cuenta',
          texto: '¿Cuánto vale el noveno? Lo que sumen los escalones que hay hasta él. 0 + 1 es 1.',
        },
        { pieza: 'cuenta', texto: 'El decimotercero está después de la bajada. 0 − 1 + 1 es 0.' },
      ],
    },
    {
      id: 'doce-casillas',
      titulo: 'Con doce números',
      pasos: [
        { pieza: 'cuenta', texto: 'Con doce no hay casilla 16, ni ninguna que los lleve todos.' },
        {
          pieza: 'cuenta',
          texto: 'El quinto sube 3. Se corrigen la 5, la 6 y la 8. Luego tocaría la 16, y se acaba.',
        },
        { pieza: 'cuenta', texto: 'Para sumar los doce hay que leer dos. 21 + 34 son 55.' },
      ],
    },
    {
      id: 'la-casilla-cero',
      titulo: 'Preguntar por el 0 y cambiar el 0',
      pasos: [
        {
          pieza: 'cuenta',
          texto: '00000 no tiene ningún uno. Sumar los 0 primeros es no leer nada, y sale 0.',
        },
        { pieza: 'cuenta', texto: 'Si se manda cambiar el sitio 0, el programa le suma 3 a la casilla 0.' },
        {
          pieza: 'cuenta',
          texto: 'Para seguir suma el último uno. No hay, vale 0, y 0 + 0 es 0. Le suma otros 3.',
        },
        { pieza: 'cuenta', texto: 'Y otros 3. De aquí no sale nunca.' },
      ],
    },
    {
      id: 'buscar-la-mitad',
      titulo: 'Buscar dónde se llega a 40',
      pasos: [
        {
          pieza: 'cuenta',
          texto: 'Todos suman 80, y se busca la mitad. Los ocho primeros suman 31. No llegan, y faltan 9.',
        },
        {
          pieza: 'cuenta',
          texto: 'Se prueba con cuatro más. La 12 lleva 21 y se pasa, así que es uno de esos cuatro.',
        },
        { pieza: 'cuenta', texto: 'Con dos más. La 10 lleva 8, no llega, y falta 1.' },
        { pieza: 'cuenta', texto: 'Con uno más. La 11 lleva 5 y ya llega. No queda nada que probar.' },
        { pieza: 'cuenta', texto: 'Con diez no se llegaba y con once sí. Es el undécimo.' },
      ],
    },
    {
      id: 'con-dos-ceros',
      titulo: 'Buscar 31 con dos ceros en medio',
      pasos: [
        {
          pieza: 'numeros',
          texto: 'El noveno y el décimo valen 0. Se llega a 31 en el octavo, y ahí tiene que salir.',
        },
        {
          pieza: 'cuenta',
          texto: 'El programa de 1993 avanza mientras no se pase. La 8 lleva 31 justos, y avanza.',
        },
        {
          pieza: 'cuenta',
          texto: 'La 12 se pasa. La 10 lleva 0, que no es pasarse, y vuelve a avanzar.',
        },
        { pieza: 'cuenta', texto: 'La 11 se pasa. Contesta el décimo, donde no hay nada.' },
        {
          pieza: 'cuenta',
          texto: 'El de 1995 avanza solo si todavía no llega. La 8 llega. La 4 no, y faltan 22.',
        },
        { pieza: 'cuenta', texto: 'La 6 no llega. Faltan 8.' },
        { pieza: 'cuenta', texto: 'La 7 tampoco. Faltan 6.' },
        { pieza: 'cuenta', texto: 'Con siete no llega, así que contesta el siguiente. El octavo.' },
      ],
    },
  ],
  omite: [
    'En el programa de 1993, la casilla 0 guarda aparte el primer número. Aquí se cuenta desde el 1, como en casi todos los de ahora, y su columna está para ver dónde se acaba.',
    'Lo que ocupan en la memoria. Dieciséis enteros de 32 bits caben en una sola línea de caché.',
  ],
  fuentes: [
    TABLA,
    LEER,
    CAMBIAR,
    tr110('«The improved algorithm», pp. 2-3'),
    cpalg('«Linear construction» y «Range Update and Point Query»'),
  ],
};

export default lamina;
