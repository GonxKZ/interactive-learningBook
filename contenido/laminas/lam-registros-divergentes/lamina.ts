import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const en = (lugar: string): Cita => ({ recurso: '16_pap_2014_ongaro_ousterhout_raft_consensus', lugar });
const REGISTROS = en('§5.3, p. 7, figura 7');
const REPARAR = en('§5.3, pp. 7-8');

const piezas: readonly Pieza[] = [
  {
    id: 'lider',
    padre: null,
    nombre: 'El registro del líder',
    ingles: 'log',
    categoria: 'norma',
    queEs: 'Once entradas, con los mandatos 1 1 1 4 4 5 5 6 6 6 8. La última la acaba de poner él, al ganar.',
    porQue: 'Es el que vale. Los demás van a quedar como este, y el líder no toca nunca lo que ya tiene.',
    termino: 'registro-replicado',
    cita: REGISTROS,
  },
  {
    id: 'lider/previa',
    padre: 'lider',
    nombre: 'La entrada anterior',
    ingles: 'prevLogIndex, prevLogTerm',
    categoria: 'norma',
    queEs: 'La posición y el mandato de la que va justo delante de las que manda.',
    porQue: 'Si el otro la tiene igual, todo lo de antes también es igual, y no hace falta mirarlo.',
    sinElla: 'El líder no sabría si entre los dos registros queda un hueco.',
    cita: en('§5.3, p. 7'),
  },
  {
    id: 'lider/siguiente',
    padre: 'lider',
    nombre: 'La siguiente para cada uno',
    ingles: 'nextIndex',
    categoria: 'implementacion',
    queEs: 'Un número por seguidor, con la posición de la primera entrada que le va a mandar.',
    porQue: 'Empieza por el final y baja cada vez que le contestan que no.',
    cita: REPARAR,
  },
  {
    id: 'corto',
    padre: null,
    nombre: 'El que se quedó atrás',
    categoria: 'ilustracion',
    queEs: 'Cuatro entradas, 1 1 1 4. Es la b de la figura.',
    porQue: 'Estuvo apagado o incomunicado. Lo que tiene está bien, y le faltan siete.',
    cita: REGISTROS,
  },
  {
    id: 'corto/hueco',
    padre: 'corto',
    nombre: 'El hueco',
    categoria: 'ilustracion',
    queEs: 'De la 5 a la 11, donde no hay nada.',
    porQue: 'Contesta que no mientras le manden algo que deje un hueco delante.',
    cita: REPARAR,
  },
  {
    id: 'otra-historia',
    padre: null,
    nombre: 'El que vivió otra historia',
    categoria: 'ilustracion',
    queEs: 'Once entradas, 1 1 1 2 2 2 3 3 3 3 3. Es la f, y coincide en las tres primeras.',
    porQue:
      'Mandó en el 2, apuntó tres órdenes y se apagó sin copiarlas. Volvió, ganó el 3 y le pasó lo mismo.',
    cita: REGISTROS,
  },
  {
    id: 'otra-historia/borra',
    padre: 'otra-historia',
    nombre: 'Las ocho que va a perder',
    categoria: 'norma',
    queEs: 'Las de los mandatos 2 y 3, que solo tiene él.',
    porQue: 'Nunca estuvieron en la mayoría, y a ningún cliente se le dijo que estuvieran hechas.',
    sinElla: 'Si las conservara, aplicaría órdenes que los demás no tienen.',
    cita: REPARAR,
  },
  {
    id: 'de-mas',
    padre: null,
    nombre: 'El que tiene de más',
    categoria: 'ilustracion',
    queEs: 'Doce entradas, 1 1 1 4 4 5 5 6 6 6 7 7. Es la d, y las dos del 7 no las tiene nadie más.',
    porQue: 'Mandó en el 7 y se apagó. Su registro es el más largo de todos.',
    cita: REGISTROS,
  },
  {
    id: 'de-mas/ultima',
    padre: 'de-mas',
    nombre: 'Un 7 donde el líder tiene un 8',
    categoria: 'norma',
    queEs: 'La entrada 11. En la misma posición hay dos mandatos distintos.',
    porQue: 'Quien recibe una entrada que choca con la suya borra la suya y todas las que van detrás.',
    cita: en('§5.3, p. 7; figura 2'),
  },
];

const lamina: Lamina = {
  id: 'lam-registros-divergentes',
  titulo: 'Tres registros que no son como el del líder',
  pregunta: '¿Cómo encuentra el líder el sitio donde empiezan a ser distintos, sin leerlos enteros?',
  piezas,
  relaciones: [
    {
      tipo: 'controla',
      desde: 'lider/siguiente',
      hacia: 'lider/previa',
      explicacion: 'La anterior es la que va justo delante de la siguiente. Bajan a la vez.',
    },
    {
      tipo: 'equivale',
      desde: 'lider/previa',
      hacia: 'corto',
      explicacion: 'Con la 4, que es del mandato 4 en los dos, contesta que sí.',
    },
    {
      tipo: 'copia',
      desde: 'lider',
      hacia: 'corto/hueco',
      explicacion: 'Las siete que faltan van en el mismo mensaje.',
    },
    {
      tipo: 'equivale',
      desde: 'lider/previa',
      hacia: 'otra-historia',
      explicacion: 'Coinciden en la 3. Hasta llegar ahí ha dicho que no siete veces.',
    },
    {
      tipo: 'invalida',
      desde: 'lider',
      hacia: 'otra-historia/borra',
      explicacion: 'Lo que manda desde la 4 choca con lo que hay, y lo sustituye.',
    },
    {
      tipo: 'equivale',
      desde: 'lider/previa',
      hacia: 'de-mas',
      explicacion: 'Coinciden en la 10 a la primera.',
    },
    {
      tipo: 'invalida',
      desde: 'lider',
      hacia: 'de-mas/ultima',
      explicacion: 'El 8 ocupa el sitio del primer 7, y el segundo desaparece con él.',
    },
  ],
  recorridos: [
    {
      id: 'el-atrasado',
      titulo: 'El que se quedó atrás',
      pasos: [
        { pieza: 'lider/siguiente', texto: 'El líder prueba con lo último, la entrada 11.' },
        { pieza: 'corto', texto: 'Contesta que no. No tiene nada en la 10.' },
        { pieza: 'lider/previa', texto: 'Baja de una en una, y a la séptima llega a la 4.' },
        { pieza: 'corto/hueco', texto: 'La 4 es igual en los dos. Recibe las siete de golpe.' },
      ],
    },
    {
      id: 'el-de-otra-historia',
      titulo: 'El que vivió otra historia',
      pasos: [
        { pieza: 'otra-historia', texto: 'Tiene tantas entradas como el líder, y aun así contesta que no.' },
        { pieza: 'lider/previa', texto: 'En la 10 el líder tiene un 6, y él, un 3.' },
        { pieza: 'lider/siguiente', texto: 'Sigue bajando hasta la 3, donde los dos tienen un 1.' },
        { pieza: 'otra-historia/borra', texto: 'Se borran ocho y se ponen las ocho del líder.' },
      ],
    },
    {
      id: 'el-mas-largo',
      titulo: 'El más largo',
      pasos: [
        { pieza: 'de-mas', texto: 'Contesta que sí a la primera, porque la 10 es igual.' },
        { pieza: 'de-mas/ultima', texto: 'En la 11 choca un 7 con un 8, y se quedan fuera las dos últimas.' },
        {
          pieza: 'lider',
          texto: 'Los cuatro registros son iguales, y al líder no se le ha movido ni una entrada.',
        },
      ],
    },
  ],
  omite: [
    'Las órdenes. De cada entrada solo se ve el mandato, que es lo que se compara.',
    'Los otros tres seguidores de la figura, que son casos parecidos.',
    'Cuáles están confirmadas. Lo estén o no, se reparan igual.',
  ],
  fuentes: [REGISTROS, REPARAR],
};

export default lamina;
