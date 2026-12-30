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
        {
          pieza: 'ana',
          texto: 'Tres máquinas le han dicho que puede proponer con el 1, y Ana les manda el rojo.',
        },
        { pieza: 'comun/aceptado', texto: 'Solo ha llegado a C, que lo acepta y lo apunta con su número.' },
        {
          pieza: 'preparar',
          texto: 'Bea quiere el azul. Pregunta a C, a D y a E con el número 2, sin decir qué quiere.',
        },
        { pieza: 'comun/prometido', texto: 'C sube su muro al 2. Ya no aceptará nada que lleve un 1.' },
        {
          pieza: 'promesas',
          texto: 'Las tres contestan. D y E no tienen nada, y C cuenta que tiene el rojo.',
        },
        { pieza: 'aceptar', texto: 'El rojo puede estar elegido. Bea lo propone con su número, el 2.' },
      ],
    },
    {
      id: 'queda-elegido',
      titulo: 'Cómo queda elegido un color',
      pasos: [
        { pieza: 'aceptar', texto: 'Bea manda «acepta 2, rojo» a las tres que le contestaron.' },
        {
          pieza: 'mayoria-de-bea/d',
          texto: 'D lo acepta. C pone el 2 encima del 1 que tenía. Son dos votos.',
        },
        {
          pieza: 'mayoria-de-bea/e',
          texto: 'Con el de E son tres. El rojo está elegido, y en este momento no lo sabe nadie.',
        },
      ],
    },
    {
      id: 'ya-estaba-elegido',
      titulo: 'Si el rojo ya estaba elegido',
      pasos: [
        {
          pieza: 'mayoria-de-ana',
          texto: 'El rojo de Ana ha llegado también a A y a B. Son tres votos, y está elegido.',
        },
        {
          pieza: 'promesas',
          texto: 'Bea pregunta a C, a D y a E, y le contestan lo mismo que si solo lo tuviera C.',
        },
        {
          pieza: 'aceptar',
          texto: 'Propone el rojo. Era lo único que podía proponer, y lo hace sin saber que ya está elegido.',
        },
      ],
    },
    {
      id: 'cerrar-el-paso',
      titulo: 'Si el rojo de Ana llega tarde',
      pasos: [
        {
          pieza: 'mayoria-de-bea',
          texto: 'D y E han prometido el 2. El rojo de Ana lleva un 1 y se queda detrás del muro.',
        },
        {
          pieza: 'comun/prometido',
          texto: 'C también ha prometido el 2. El rojo ya lo tenía de antes, y ese voto sigue contando.',
        },
        {
          pieza: 'mayoria-de-ana',
          texto: 'A y B sí lo aceptan, y con el de C son tres. Sale el rojo, lo mismo que propone Bea.',
        },
      ],
    },
    {
      id: 'nadie-tenia-nada',
      titulo: 'Si nadie tuviera nada',
      pasos: [
        { pieza: 'promesas', texto: 'Ana todavía no ha mandado el rojo. Las tres respuestas vienen vacías.' },
        { pieza: 'aceptar', texto: 'No hay ningún color que respetar, y Bea propone el suyo.' },
        {
          pieza: 'mayoria-de-bea',
          texto: 'Sale el azul. Cuando llega el rojo de Ana solo lo aceptan A y B, y con dos votos no sale.',
        },
      ],
    },
    {
      id: 'sin-preguntar',
      titulo: 'Si Bea no preguntara',
      pasos: [
        { pieza: 'bea', texto: 'Bea se salta la pregunta y propone el azul con el 2.' },
        {
          pieza: 'mayoria-de-bea',
          texto: 'C, D y E lo aceptan, porque ninguna ha prometido nada mayor. El azul está elegido.',
        },
        {
          pieza: 'mayoria-de-ana',
          texto: 'El rojo llega a A y a B. Con el voto que ya dio C son tres, y hay dos colores elegidos.',
        },
      ],
    },
    {
      id: 'se-apaga-c',
      titulo: 'Se apaga C',
      pasos: [
        {
          pieza: 'comun',
          texto: 'C se apaga con el rojo apuntado en su disco. A Bea le contestan dos, y necesita tres.',
        },
        {
          pieza: 'mayoria-de-ana/a',
          texto: 'Le pregunta también a A, que sube su muro al 2 y dice que no tiene nada.',
        },
        { pieza: 'aceptar', texto: 'Las tres venían vacías. Bea propone el azul, y lo aceptan A, D y E.' },
        {
          pieza: 'mayoria-de-ana',
          texto: 'C vuelve con su rojo y a B le llega el suyo. Son dos votos, y ya no puede haber más.',
        },
      ],
    },
    {
      id: 'dos-colores',
      titulo: 'Si le cuentan dos colores',
      pasos: [
        {
          pieza: 'promesas',
          texto: 'El azul del 2 solo llegó a D, y Bea vuelve con el 4. C tiene un rojo con el 1.',
        },
        { pieza: 'aceptar', texto: 'Cuenta el del número más alto. Bea propone el azul.' },
      ],
    },
    {
      id: 'c-se-olvida',
      titulo: 'Si C no lo apuntara en el disco',
      pasos: [
        { pieza: 'mayoria-de-ana', texto: 'El rojo ha llegado a las tres de Ana. Está elegido.' },
        {
          pieza: 'comun/disco',
          texto: 'C se apaga un momento. Como no lo había escrito, vuelve sin acordarse de nada.',
        },
        { pieza: 'promesas', texto: 'Bea pregunta a C, a D y a E, y las tres dicen que no tienen nada.' },
        {
          pieza: 'mayoria-de-bea',
          texto: 'Propone el azul y lo aceptan. El rojo ya estaba elegido, y ahora hay dos colores.',
        },
      ],
    },
    {
      id: 'quitarse-el-turno',
      titulo: 'Dos que se quitan el turno',
      pasos: [
        {
          pieza: 'ana',
          texto: 'Ana no sabe nada de su propuesta y vuelve con el 3. A, B y C suben el muro.',
        },
        {
          pieza: 'comun/prometido',
          texto: 'El «acepta» de Bea lleva un 2 y no entra en C. Se queda con dos votos.',
        },
        { pieza: 'bea', texto: 'Bea vuelve con el 4, y C, D y E suben el muro otra vez.' },
        {
          pieza: 'mayoria-de-ana',
          texto: 'Ahora el que no entra en C es el de Ana. Pueden seguir así sin acabar nunca.',
        },
      ],
    },
    {
      id: 'quedan-dos',
      titulo: 'Se apagan tres',
      pasos: [
        { pieza: 'comun', texto: 'Con A, B y C apagadas solo contestan dos. Bea espera y no propone nada.' },
        {
          pieza: 'comun/disco',
          texto: 'C arranca, lee su disco y contesta lo que tenía. Ya son tres, y se puede seguir.',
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
