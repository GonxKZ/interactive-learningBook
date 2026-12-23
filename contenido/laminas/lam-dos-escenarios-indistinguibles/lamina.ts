import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const LAMPORT = '16_pap_1982_lamport_shostak_pease_byzantine_generals_problem';
const CASOS: Cita = { recurso: LAMPORT, lugar: '§2, figuras 1 y 2, pp. 3-4' };
const CONDICIONES: Cita = { recurso: LAMPORT, lugar: '§1, p. 3' };

const piezas: readonly Pieza[] = [
  {
    id: 'miente-ciro',
    padre: null,
    nombre: 'El campamento donde miente Ciro',
    categoria: 'ilustracion',
    queEs: 'El comandante es leal y ha dado a los dos la misma orden.',
    porQue: 'Aquí Berta tiene que atacar, porque es lo que ha mandado un comandante leal.',
    cita: CASOS,
  },
  {
    id: 'miente-ciro/comandante',
    padre: 'miente-ciro',
    nombre: 'El comandante leal',
    categoria: 'ilustracion',
    queEs: 'Dice «atacar» a Berta y «atacar» a Ciro.',
    porQue: 'Da su orden una vez y ya no vuelve a hablar.',
  },
  {
    id: 'miente-ciro/ciro',
    padre: 'miente-ciro',
    nombre: 'Ciro, el traidor',
    categoria: 'ilustracion',
    queEs: 'Ha oído «atacar» y cuenta que le han dicho «retirada».',
    porQue: 'El mensaje es suyo y puede poner en él lo que quiera.',
  },
  {
    id: 'miente-comandante',
    padre: null,
    nombre: 'El campamento donde miente el comandante',
    categoria: 'ilustracion',
    queEs: 'Los dos tenientes son leales y cada uno ha recibido una orden.',
    porQue: 'Aquí da igual lo que hagan, con tal de que hagan lo mismo.',
    cita: CASOS,
  },
  {
    id: 'miente-comandante/comandante',
    padre: 'miente-comandante',
    nombre: 'El comandante traidor',
    categoria: 'ilustracion',
    queEs: 'Dice «atacar» a Berta y «retirada» a Ciro.',
    porQue: 'Le basta con esto. A partir de aquí los otros dos se confunden solos.',
  },
  {
    id: 'miente-comandante/ciro',
    padre: 'miente-comandante',
    nombre: 'Ciro, leal',
    categoria: 'ilustracion',
    queEs: 'Ha oído «retirada» y es lo que cuenta.',
    porQue: 'Dice la verdad, y a Berta le suena igual que la mentira del otro campamento.',
  },
  {
    id: 'berta',
    padre: null,
    nombre: 'Berta',
    categoria: 'ilustracion',
    queEs: 'La otra teniente, que es leal en los dos campamentos.',
    porQue: 'Tiene que decidir sin saber en cuál de los dos está.',
  },
  {
    id: 'berta/orden',
    padre: 'berta',
    nombre: 'Lo que le dice el comandante',
    categoria: 'ilustracion',
    queEs: '«Atacar».',
    porQue: 'Es la misma palabra en los dos campamentos.',
  },
  {
    id: 'berta/cuento',
    padre: 'berta',
    nombre: 'Lo que le cuenta Ciro',
    categoria: 'ilustracion',
    queEs: '«A mí me ha dicho retirada».',
    porQue: 'También es igual en los dos.',
    sinElla:
      'Berta no sabría que algo va mal. Atacaría en los dos campamentos, y en el segundo Ciro se retiraría.',
  },
  {
    id: 'decide',
    padre: null,
    nombre: 'Lo que hace',
    categoria: 'norma',
    queEs: 'Atacar, en los dos.',
    porQue:
      'Ha oído lo mismo, así que hará lo mismo. En el primer campamento tiene que ser lo que dijo el comandante.',
    termino: 'consistencia-interactiva',
    cita: CONDICIONES,
  },
];

const lamina: Lamina = {
  id: 'lam-dos-escenarios-indistinguibles',
  titulo: 'Berta no sabe quién le miente',
  pregunta: '¿En qué se diferencia, para Berta, que mienta Ciro de que mienta el comandante?',
  piezas,
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'miente-ciro/comandante',
      hacia: 'berta/orden',
      explicacion: 'Le dice «atacar», que es lo que quiere de verdad.',
    },
    {
      tipo: 'alimenta',
      desde: 'miente-ciro/ciro',
      hacia: 'berta/cuento',
      explicacion: 'Se inventa que le han dicho «retirada».',
    },
    {
      tipo: 'alimenta',
      desde: 'miente-comandante/comandante',
      hacia: 'berta/orden',
      explicacion: 'Le dice «atacar», después de haberle dicho lo contrario a Ciro.',
    },
    {
      tipo: 'alimenta',
      desde: 'miente-comandante/ciro',
      hacia: 'berta/cuento',
      explicacion: 'Le cuenta «retirada», que es lo que ha oído.',
    },
    {
      tipo: 'equivale',
      desde: 'miente-ciro',
      hacia: 'miente-comandante',
      explicacion: 'Desde donde está Berta. Los dos mensajes que le llegan son los mismos.',
    },
    {
      tipo: 'controla',
      desde: 'berta/orden',
      hacia: 'decide',
      explicacion: 'Si el comandante es leal hay que obedecerlo, y puede que lo sea.',
    },
    {
      tipo: 'compite',
      desde: 'berta/cuento',
      hacia: 'berta/orden',
      explicacion: 'Se contradicen, y no hay un tercero a quien preguntar.',
    },
  ],
  recorridos: [
    {
      id: 'si-miente-ciro',
      titulo: 'Si el que miente es Ciro',
      pasos: [
        { pieza: 'miente-ciro/comandante', texto: 'Manda atacar a los dos.' },
        { pieza: 'miente-ciro/ciro', texto: 'Dice que a él le ha mandado retirarse.' },
        { pieza: 'berta', texto: 'Tiene un «atacar» y un «retirada».' },
        { pieza: 'decide', texto: 'Tiene que atacar, y ataca. Bien.' },
      ],
    },
    {
      id: 'si-miente-el-comandante',
      titulo: 'Si el que miente es el comandante',
      pasos: [
        { pieza: 'miente-comandante/comandante', texto: 'A Berta le manda atacar, y a Ciro, retirarse.' },
        { pieza: 'miente-comandante/ciro', texto: 'Cuenta lo que ha oído.' },
        { pieza: 'berta', texto: 'Otra vez un «atacar» y un «retirada».' },
        {
          pieza: 'decide',
          texto: 'Ataca, como antes. Ciro razona igual con su orden y se retira.',
        },
      ],
    },
  ],
  omite: [
    'Lo que Berta le cuenta a Ciro. Le dice la verdad en los dos campamentos.',
    'Que se podrían volver a preguntar. Cada respuesta nueva sería igual en los dos, porque quien miente puede seguir haciéndolo.',
  ],
  fuentes: [CASOS, CONDICIONES],
};

export default lamina;
