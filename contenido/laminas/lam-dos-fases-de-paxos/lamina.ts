import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const INVARIANTE: Cita = { recurso: '16_pap_2001_lamport_paxos_made_simple', lugar: '§2.2, p. 7' };
const FASES: Cita = { recurso: '16_pap_2001_lamport_paxos_made_simple', lugar: '§2.2, pp. 8-9' };
const DISCO: Cita = { recurso: '16_pap_2001_lamport_paxos_made_simple', lugar: '§2.5, p. 11' };

const piezas: readonly Pieza[] = [
  {
    id: 'ana',
    padre: null,
    nombre: 'Ana',
    categoria: 'ilustracion',
    queEs: 'Una proponente. Quería el rojo y usaba el número 1.',
    porQue: 'Se quedó a medias. Lo que hizo sigue escrito en una de las cinco máquinas.',
  },
  {
    id: 'bea',
    padre: null,
    nombre: 'Bea',
    categoria: 'ilustracion',
    queEs: 'La otra proponente. Quería el azul y usa el número 2.',
    porQue: 'No sabe que Ana existe. Todo lo que averigua le llega en las promesas.',
    termino: 'paxos',
  },
  {
    id: 'preparar',
    padre: null,
    nombre: 'Prepara 2',
    ingles: 'prepare',
    categoria: 'norma',
    queEs: 'La primera pregunta. Lleva solo un número, y no dice qué color quiere Bea.',
    porQue: 'Antes de proponer hay que cerrar el paso a lo anterior y enterarse de lo que haya.',
    sinElla:
      'Bea propondría el azul, y C, D y E lo aceptarían. Si el rojo les llegara después a A y a B, con el voto que ya dio C serían tres, y habría dos colores elegidos.',
    cita: FASES,
  },
  {
    id: 'promesas',
    padre: null,
    nombre: 'Las promesas',
    ingles: 'promise',
    categoria: 'norma',
    queEs: 'Tres respuestas. Las de D y E vienen vacías, y la de C dice que tiene el rojo con el 1.',
    porQue: 'Con ellas Bea sabe qué puede haberse elegido con un número menor que el suyo.',
    sinElla: 'Tendría que adivinar qué van a aceptar las demás.',
    cita: INVARIANTE,
  },
  {
    id: 'aceptar',
    padre: null,
    nombre: 'Acepta 2, rojo',
    ingles: 'accept',
    categoria: 'norma',
    queEs: 'La propuesta. El número es de Bea y el color es el que le han contado.',
    porQue: 'Si el rojo ya estuviera elegido, cualquier otro color daría dos valores.',
    cita: FASES,
  },
  {
    id: 'mayoria-de-ana',
    padre: null,
    nombre: 'La mayoría de Ana',
    categoria: 'ilustracion',
    queEs: 'A, B y C, las tres que le prometieron el 1.',
    porQue: 'Tres de cinco. Cualquier otra mayoría tiene por lo menos a una de ellas.',
  },
  {
    id: 'mayoria-de-ana/a',
    padre: 'mayoria-de-ana',
    nombre: 'A',
    categoria: 'ilustracion',
    queEs: 'Prometió el 1. El rojo no le ha llegado todavía.',
    porQue: 'Cuando le llegue lo aceptará, porque Bea no le ha preguntado nada.',
  },
  {
    id: 'mayoria-de-ana/b',
    padre: 'mayoria-de-ana',
    nombre: 'B',
    categoria: 'ilustracion',
    queEs: 'Está igual que A.',
    porQue: 'Si se apagan A y B no pasa nada. Quedan tres.',
  },
  {
    id: 'comun',
    padre: null,
    nombre: 'C, la que está en las dos',
    categoria: 'ilustracion',
    queEs: 'La única máquina que ha hablado con Ana y con Bea.',
    porQue: 'Dos mayorías de cinco comparten por lo menos una máquina, y es la que lo cuenta.',
    sinElla: 'Bea no se enteraría de lo que hizo Ana.',
  },
  {
    id: 'comun/prometido',
    padre: 'comun',
    nombre: 'Lo prometido',
    categoria: 'norma',
    queEs: 'Un 2. Es un muro, y lo que lleve un número menor ya no entra.',
    porQue: 'Mientras Bea decide, nadie puede cambiar por detrás lo que le han contado.',
    sinElla: 'Podría aceptar una propuesta vieja después de haber dicho que no tenía nada.',
    cita: DISCO,
  },
  {
    id: 'comun/aceptado',
    padre: 'comun',
    nombre: 'Lo aceptado',
    categoria: 'norma',
    queEs: 'El rojo, con el número 1. El color va siempre con el número con que se propuso.',
    porQue: 'Si a Bea le contaran varios colores, los números le dirían cuál cuenta.',
    sinElla: 'El voto de C se perdería en cuanto alguien preguntara.',
    cita: DISCO,
  },
  {
    id: 'comun/disco',
    padre: 'comun',
    nombre: 'El disco de C',
    categoria: 'implementacion',
    queEs: 'Donde están escritas las dos cosas, desde antes de que C contestara.',
    porQue: 'Otros ya cuentan con lo que ha dicho. Tiene que seguir siendo verdad si se apaga y vuelve.',
    sinElla: 'Al volver podría prometer otra vez, o negar que había aceptado algo.',
    cita: DISCO,
  },
  {
    id: 'mayoria-de-bea',
    padre: null,
    nombre: 'Las otras dos de Bea',
    categoria: 'ilustracion',
    queEs: 'D y E. Con C hacen tres.',
    porQue: 'Han prometido el 2, y el rojo de Ana llegará cuando ya no lo pueden aceptar.',
  },
  {
    id: 'mayoria-de-bea/d',
    padre: 'mayoria-de-bea',
    nombre: 'D',
    categoria: 'ilustracion',
    queEs: 'Prometió el 2 y no tenía nada aceptado.',
    porQue: 'Que ella no tenga nada no quiere decir que nadie lo tenga.',
  },
  {
    id: 'mayoria-de-bea/e',
    padre: 'mayoria-de-bea',
    nombre: 'E',
    categoria: 'ilustracion',
    queEs: 'Está igual que D.',
    porQue: 'Podría contestar A en su lugar. A Bea le vale cualquier mayoría.',
  },
];

const lamina: Lamina = {
  id: 'lam-dos-fases-de-paxos',
  titulo: 'Bea va a proponer y se encuentra un rojo',
  pregunta: '¿Cómo se entera Bea de algo que hizo Ana si nadie las ha presentado?',
  piezas,
  relaciones: [
    { tipo: 'alimenta', desde: 'bea', hacia: 'preparar', explicacion: 'Pone un número que nadie más usa.' },
    {
      tipo: 'transforma',
      desde: 'preparar',
      hacia: 'comun/prometido',
      explicacion: 'Lo sube de 1 a 2.',
    },
    {
      tipo: 'invalida',
      desde: 'comun/prometido',
      hacia: 'ana',
      explicacion: 'Con el número 1, C ya no le aceptará nada más. Lo que ya le aceptó sigue contando.',
    },
    {
      tipo: 'alimenta',
      desde: 'comun/aceptado',
      hacia: 'promesas',
      explicacion: 'Va copiado dentro de la promesa de C, con su número.',
    },
    {
      tipo: 'alimenta',
      desde: 'mayoria-de-bea/d',
      hacia: 'promesas',
      explicacion: 'Dice que no tiene nada.',
    },
    {
      tipo: 'alimenta',
      desde: 'mayoria-de-bea/e',
      hacia: 'promesas',
      explicacion: 'Dice lo mismo que D.',
    },
    {
      tipo: 'controla',
      desde: 'promesas',
      hacia: 'aceptar',
      explicacion: 'De aquí sale el color. Bea solo pone el suyo si todas vienen vacías.',
    },
    {
      tipo: 'precede',
      desde: 'preparar',
      hacia: 'aceptar',
      explicacion: 'No se puede proponer sin tener la mayoría de las promesas.',
    },
    {
      tipo: 'protege',
      desde: 'comun/disco',
      hacia: 'comun/prometido',
      explicacion: 'Sigue ahí después de un apagón.',
    },
    {
      tipo: 'protege',
      desde: 'comun/disco',
      hacia: 'comun/aceptado',
      explicacion: 'También sigue ahí.',
    },
    {
      tipo: 'transforma',
      desde: 'ana',
      hacia: 'comun/aceptado',
      explicacion: 'Es lo único que le dio tiempo a hacer.',
    },
    {
      tipo: 'alimenta',
      desde: 'mayoria-de-ana/a',
      hacia: 'ana',
      explicacion: 'Le prometió el 1, y no tenía nada.',
    },
    {
      tipo: 'alimenta',
      desde: 'mayoria-de-ana/b',
      hacia: 'ana',
      explicacion: 'También le prometió el 1.',
    },
    {
      tipo: 'invalida',
      desde: 'mayoria-de-bea',
      hacia: 'mayoria-de-ana',
      explicacion:
        'Con tres comprometidas con el 2, con el 1 solo puede salir lo que alguna de ellas ya hubiera aceptado.',
    },
  ],
  recorridos: [
    {
      id: 'enterarse',
      titulo: 'Cómo le llega el rojo a Bea',
      pasos: [
        { pieza: 'ana', texto: 'Tenía tres promesas y empezó a repartir el rojo.' },
        { pieza: 'comun/aceptado', texto: 'Solo le llegó a C, que lo aceptó con el número 1.' },
        { pieza: 'preparar', texto: 'Bea pregunta a C, D y E. No dice qué quiere.' },
        { pieza: 'comun/prometido', texto: 'C sube su promesa al 2 y la escribe en el disco.' },
        { pieza: 'promesas', texto: 'Dos vacías y una con el rojo.' },
        { pieza: 'aceptar', texto: 'Bea propone el rojo con el 2.' },
      ],
    },
    {
      id: 'cerrar-el-paso',
      titulo: 'Por qué Ana ya no puede estropearlo',
      pasos: [
        {
          pieza: 'mayoria-de-bea',
          texto: 'D y E han prometido el 2. El rojo de Ana lleva un 1, y ya no les entra.',
        },
        {
          pieza: 'comun/prometido',
          texto: 'C también lo ha prometido, pero ya tenía el rojo, y ese voto sigue contando.',
        },
        {
          pieza: 'mayoria-de-ana',
          texto:
            'A Ana le quedan A y B. Si les llega el rojo lo aceptan, y con C son tres. Sale el rojo, que es lo mismo que propone Bea.',
        },
      ],
    },
  ],
  omite: [
    'Los mensajes con que cada máquina dice que ha aceptado. Hacen falta para saber que el rojo está elegido, y no cambian nada de lo que se ve aquí.',
    'Que Ana y Bea suelen ser dos de las cinco máquinas. Aquí van aparte para que se vea quién hace cada cosa.',
  ],
  fuentes: [INVARIANTE, FASES, DISCO],
};

export default lamina;
