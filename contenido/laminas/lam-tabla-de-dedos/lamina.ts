import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const CHORD = '16_pap_2001_stoica_morris_karger_chord_sigcomm';
const SUCESOR: Cita = { recurso: CHORD, lugar: '§4.2, p. 3' };
const DEDOS: Cita = { recurso: CHORD, lugar: '§4.3, p. 4' };
const BUSCAR: Cita = { recurso: CHORD, lugar: '§4.3 y figura 4, pp. 4-5' };

const nodo = (numero: number, guarda: string, porQue: string): Pieza => ({
  id: `circulo/n${String(numero)}`,
  padre: 'circulo',
  nombre: `El nodo ${String(numero)}`,
  categoria: 'ilustracion',
  queEs: `Guarda ${guarda}.`,
  porQue,
  cita: SUCESOR,
});

const piezas: readonly Pieza[] = [
  {
    id: 'circulo',
    padre: null,
    nombre: 'El círculo de dieciséis',
    ingles: 'identifier circle',
    categoria: 'implementacion',
    queEs: 'Los números del 0 al 15, y después del 15, otra vez el 0.',
    porQue: 'Así siempre hay alguien hacia delante, también desde el último nodo.',
    termino: 'hashing-consistente',
    cita: SUCESOR,
  },
  nodo(3, 'las claves 1, 2 y 3', 'Es el que hace la búsqueda.'),
  nodo(5, 'las claves 4 y 5', 'Es el siguiente al 3, y su primer dedo.'),
  nodo(8, 'las claves 6, 7 y 8', 'El tercer dedo del 3 pide el 7, y el primero que hay desde ahí es este.'),
  nodo(11, 'las claves 9, 10 y 11', 'Es lo más lejos que llega el 3 de un salto.'),
  nodo(14, 'las claves 12, 13 y 14', 'Es el último antes de la clave 15, así que sabe quién la tiene.'),
  nodo(0, 'las claves 15 y 0', 'La 15 es suya porque entre el 14 y él no hay nadie más.'),
  {
    id: 'dedos',
    padre: null,
    nombre: 'La tabla de dedos',
    ingles: 'finger table',
    categoria: 'implementacion',
    queEs:
      'Cuatro filas, una por cada bit de los números del círculo. Cada nodo tiene la suya, y se ve la del que está buscando.',
    porQue: 'Con cuatro direcciones llega a cualquiera de los otros en pocos saltos.',
    sinElla: 'El 3 solo conocería al 5, y para llegar al 0 tendría que pasar por todos.',
    termino: 'tabla-de-dedos',
    cita: DEDOS,
  },
  {
    id: 'dedos/uno',
    padre: 'dedos',
    nombre: 'A distancia 1',
    categoria: 'implementacion',
    queEs: 'Quien tenga el número siguiente. El 3 pregunta por el 4, que es del nodo 5.',
    porQue: 'Es su sucesor. Si los otros tres están mal, con este se llega igual, andando.',
    cita: DEDOS,
  },
  {
    id: 'dedos/dos',
    padre: 'dedos',
    nombre: 'A distancia 2',
    categoria: 'implementacion',
    queEs:
      'Quien tenga el número que está dos más allá. Cubre ese y el siguiente. Para el 3 son el 5 y el 6, y el primero es otra vez del nodo 5.',
    porQue: 'Los dedos cortos se repiten mucho, porque hay menos nodos que números.',
    cita: DEDOS,
  },
  {
    id: 'dedos/cuatro',
    padre: 'dedos',
    nombre: 'A distancia 4',
    categoria: 'implementacion',
    queEs: 'Quien tenga el que está cuatro más allá. El 3 pregunta por el 7, que es del nodo 8.',
    porQue: 'Cubre lo que hay entre un cuarto y medio círculo.',
    cita: DEDOS,
  },
  {
    id: 'dedos/ocho',
    padre: 'dedos',
    nombre: 'A distancia 8',
    categoria: 'implementacion',
    queEs: 'Quien tenga el que está justo enfrente. El 3 pregunta por el 11, y ahí hay un nodo.',
    porQue: 'Cubre medio círculo, tanto como los otros tres juntos y uno más.',
    cita: DEDOS,
  },
  {
    id: 'clave',
    padre: null,
    nombre: 'La clave 15',
    categoria: 'ilustracion',
    queEs: 'Lo que está buscando el nodo 3. En oro va lo que falta para llegar a ella.',
    porQue: 'El número sale del hash de su nombre. No dice en qué nodo está, solo por dónde cae.',
    cita: BUSCAR,
  },
];

const lamina: Lamina = {
  id: 'lam-tabla-de-dedos',
  titulo: 'Seis nodos, dieciséis posiciones y una clave que está lejos',
  pregunta: '¿Cómo encuentra el nodo 3 quién tiene la clave 15, si solo conoce a otros tres?',
  piezas,
  relaciones: [
    {
      tipo: 'posee',
      desde: 'circulo/n3',
      hacia: 'dedos',
      explicacion: 'Empieza por la suya. La del 11 y la del 14 son distintas.',
    },
    {
      tipo: 'apunta',
      desde: 'dedos/uno',
      hacia: 'circulo/n5',
      explicacion: 'En la tabla del 3. Desde el 4, el primero es el 5.',
    },
    {
      tipo: 'apunta',
      desde: 'dedos/dos',
      hacia: 'circulo/n5',
      explicacion: 'El 5 tiene un nodo justo encima.',
    },
    {
      tipo: 'apunta',
      desde: 'dedos/cuatro',
      hacia: 'circulo/n8',
      explicacion: 'En el 7 no hay nadie, y el siguiente es el 8.',
    },
    {
      tipo: 'apunta',
      desde: 'dedos/ocho',
      hacia: 'circulo/n11',
      explicacion: 'Justo enfrente, a medio círculo.',
    },
    {
      tipo: 'apunta',
      desde: 'circulo/n11',
      hacia: 'circulo/n14',
      explicacion: 'Dos de los dedos del 11 van a parar a él.',
    },
    {
      tipo: 'apunta',
      desde: 'circulo/n14',
      hacia: 'circulo/n0',
      explicacion: 'Es su sucesor, porque después del 15 viene el 0.',
    },
    {
      tipo: 'posee',
      desde: 'circulo/n0',
      hacia: 'clave',
      explicacion: 'Es el primero que hay a partir del 15.',
    },
  ],
  recorridos: [
    {
      id: 'busca-la-15',
      titulo: 'El 3 busca la clave 15',
      pasos: [
        { pieza: 'clave', texto: 'Está a doce posiciones.' },
        { pieza: 'dedos/ocho', texto: 'De los que conoce, el 11 es el más cercano a la clave sin pasarse.' },
        { pieza: 'circulo/n11', texto: 'El 11 mira su tabla. Conoce al 14, al 0 y al 3, y el 0 ya se pasa.' },
        { pieza: 'circulo/n14', texto: 'El sucesor del 14 es el 0, y la 15 cae entre los dos.' },
        { pieza: 'circulo/n0', texto: 'Es suya. Se ha llegado en tres saltos.' },
      ],
    },
    {
      id: 'sin-dedos',
      titulo: 'La misma búsqueda sin dedos',
      pasos: [
        { pieza: 'circulo/n3', texto: 'Solo conoce al siguiente. La 15 está a doce posiciones.' },
        { pieza: 'circulo/n5', texto: 'Un salto, y quedan diez. El 5 solo conoce al 8.' },
        { pieza: 'circulo/n8', texto: 'Dos, y quedan siete.' },
        { pieza: 'circulo/n11', texto: 'Tres, y quedan cuatro.' },
        { pieza: 'circulo/n14', texto: 'Cuatro, y queda una.' },
        {
          pieza: 'circulo/n0',
          texto: 'Y cinco. Con seis nodos se nota poco, y con un millón serían medio millón.',
        },
      ],
    },
    {
      id: 'busca-la-10',
      titulo: 'Una clave de alguien que ya conoce',
      pasos: [
        {
          pieza: 'circulo/n11',
          texto: 'La 10 es del 11, y el 3 lo tiene apuntado. Lo que no sabe es si hay otro nodo en el 10.',
        },
        {
          pieza: 'dedos/cuatro',
          texto: 'El 11 se pasa de la 10. De los demás, el que llega más lejos es el 8.',
        },
        {
          pieza: 'circulo/n8',
          texto: 'El siguiente del 8 es el 11, y en medio no hay nadie. La 10 cae ahí.',
        },
        {
          pieza: 'circulo/n11',
          texto: 'Era suya. El único que podía asegurarlo es el nodo anterior.',
        },
      ],
    },
    {
      id: 'busca-la-2',
      titulo: 'Una clave que ya tenía',
      pasos: [
        {
          pieza: 'clave',
          texto: 'La 2 es del propio 3, y la tiene a un paso hacia atrás. Hacia delante quedan quince.',
        },
        {
          pieza: 'circulo/n11',
          texto: 'El 3 solo mira si la clave cae entre él y el siguiente. No cae, y salta todo lo que puede.',
        },
        { pieza: 'circulo/n0', texto: 'Del 11 al 0. El siguiente del 0 es el 3, y la 2 cae entre los dos.' },
        {
          pieza: 'circulo/n3',
          texto: 'Tres saltos para volver a casa. Se ahorran mirando antes si la clave es de uno mismo.',
        },
      ],
    },
    {
      id: 'se-apaga-el-11',
      titulo: 'Se apaga el 11',
      pasos: [
        {
          pieza: 'circulo/n11',
          texto: 'El 3 le pregunta al 11, porque es su mejor dedo, y no contesta nadie.',
        },
        {
          pieza: 'circulo/n8',
          texto:
            'Prueba con un dedo más corto, el que lleva al 8. En la tabla del 8, el que más se acerca es el 14.',
        },
        { pieza: 'circulo/n14', texto: 'El siguiente del 14 es el 0, y la 15 cae entre los dos.' },
        {
          pieza: 'circulo/n0',
          texto: 'Tres saltos, los mismos que antes, y el rato que se ha esperado al 11.',
        },
      ],
    },
    {
      id: 'se-apaga-el-5',
      titulo: 'Se apaga el siguiente',
      pasos: [
        {
          pieza: 'circulo/n5',
          texto: 'La 4 era del 5, y el 5 no contesta. Ahora es del primero que haya después.',
        },
        {
          pieza: 'dedos/cuatro',
          texto:
            'Este dedo lleva al 8, pero pregunta desde el 7. Si hubiera un nodo en el 6, el 3 no lo sabría.',
        },
        {
          pieza: 'dedos/uno',
          texto:
            'Por eso apunta también a los tres que le siguen, en orden. Después del 5 va el 8, y la 4 es suya.',
        },
      ],
    },
    {
      id: 'entra-el-13',
      titulo: 'Entra uno nuevo',
      pasos: [
        {
          pieza: 'circulo',
          texto:
            'Llega el 13, que solo conoce al 3. Le pide que busque su número, y así sabe que su siguiente es el 14.',
        },
        {
          pieza: 'circulo/n11',
          texto: 'El 11 no se ha enterado. Quien busque la 12 acabará en el 14, y la 12 ya es del 13.',
        },
        {
          pieza: 'circulo/n14',
          texto:
            'El 11 le pregunta al 14 quién va antes que él. Le dice que el 13, y lo apunta en la primera fila.',
        },
        {
          pieza: 'circulo',
          texto: 'Ahora la 12 sale bien. Las otras filas se arreglan después, una cada vez.',
        },
      ],
    },
  ],
  omite: [
    'Las listas de los siguientes. Todos tienen la suya, y solo se ve la del 3 cuando le hace falta.',
    'El nodo anterior, que cada uno también apunta y que solo hace falta cuando entra otro.',
  ],
  fuentes: [SUCESOR, DEDOS, BUSCAR],
};

export default lamina;
