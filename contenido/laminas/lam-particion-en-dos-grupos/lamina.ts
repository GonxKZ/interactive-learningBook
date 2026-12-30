import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const DEFINICIONES: Cita = {
  recurso: '16_pap_2002_gilbert_lynch_brewers_conjecture_cap',
  lugar: '§2, pp. 2-4',
};
const DEMOSTRACION: Cita = {
  recurso: '16_pap_2002_gilbert_lynch_brewers_conjecture_cap',
  lugar: 'teorema 1, pp. 4-5',
};
const TARDAR: Cita = {
  recurso: '16_pap_2002_gilbert_lynch_brewers_conjecture_cap',
  lugar: 'corolario 1.1, p. 5',
};
const DECIDIR: Cita = {
  recurso: '16_pap_2012_brewer_cap_twelve_years_later',
  lugar: '«Cap-latency connection»',
};
const CABLES: Cita = {
  recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes',
  lugar: 'p. 17',
};

const piezas: readonly Pieza[] = [
  {
    id: 'norte',
    padre: null,
    nombre: 'El grupo del norte',
    categoria: 'ilustracion',
    queEs: 'Unas cuantas máquinas que se oyen entre ellas. Basta con que haya una.',
    porQue:
      'La demostración vale para cualquier manera de partir el sistema en dos grupos que no estén vacíos.',
    cita: DEMOSTRACION,
  },
  {
    id: 'norte/copia',
    padre: 'norte',
    nombre: 'La copia del norte',
    categoria: 'ilustracion',
    queEs: 'Empieza en 0 y acaba en 1.',
    porQue: 'Le ha llegado la escritura de Ana, y como el sistema es disponible tiene que terminarla.',
    sinElla: 'Con una sola copia, la del sur, Ana no podría escribir durante el corte.',
  },
  {
    id: 'sur',
    padre: null,
    nombre: 'El grupo del sur',
    categoria: 'ilustracion',
    queEs: 'Las demás máquinas. Funcionan todas perfectamente.',
    porQue: 'Aquí no se ha caído nadie. Lo único que falla es la red.',
  },
  {
    id: 'sur/copia',
    padre: 'sur',
    nombre: 'La copia del sur',
    categoria: 'ilustracion',
    queEs: 'Sigue en 0. No sabe que hay algo nuevo ni puede saberlo.',
    porQue: 'Todo lo que ha visto es la petición de Bea. Contestará lo mismo que un día sin escrituras.',
    sinElla: 'Bea tendría que preguntar al norte, y durante el corte no le contestaría nadie.',
    cita: DEMOSTRACION,
  },
  {
    id: 'red',
    padre: null,
    nombre: 'La red entre los dos',
    categoria: 'norma',
    queEs: 'Pierde todos los mensajes que van de un grupo al otro.',
    porQue: 'El teorema deja que la red pierda los que quiera. Un cable cortado hace exactamente esto.',
    termino: 'teorema-cap',
    cita: DEFINICIONES,
  },
  {
    id: 'red/aviso',
    padre: 'red',
    nombre: 'El aviso que se pierde',
    categoria: 'ilustracion',
    queEs: 'Un mensaje que dice que `x` vale 1. Ha acabado en el agua.',
    porQue: 'Es la única manera que tiene el sur de enterarse de que alguien ha escrito.',
    sinElla: 'Las dos copias dejarían de parecerse en cuanto alguien escribiera en una.',
    cita: TARDAR,
  },
  {
    id: 'ana',
    padre: null,
    nombre: 'La escritura de Ana',
    categoria: 'ilustracion',
    queEs: '`x=1`. Empieza y acaba antes de que Bea pregunte.',
    porQue:
      'Que haya acabado es lo que obliga a que se vea después. Si aún estuviera en marcha, leer 0 valdría.',
  },
  {
    id: 'bea',
    padre: null,
    nombre: 'La lectura de Bea',
    categoria: 'ilustracion',
    queEs: 'Pregunta cuánto vale `x` y le dicen 0.',
    porQue: 'Con una sola copia le habrían dicho 1. Esta respuesta es la que rompe la consistencia.',
    termino: 'linealizabilidad',
  },
];

const lamina: Lamina = {
  id: 'lam-particion-en-dos-grupos',
  titulo: 'Un corte, una escritura y una lectura',
  pregunta: '¿Qué puede contestar el sur si no le llega nada del norte?',
  piezas,
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'ana',
      hacia: 'norte/copia',
      explicacion: 'La deja en 1, y a Ana le contestan que está hecho.',
    },
    {
      tipo: 'copia',
      desde: 'norte/copia',
      hacia: 'sur/copia',
      explicacion: 'Es lo que haría si pudiera. Los mensajes que lo intentan se pierden.',
    },
    {
      tipo: 'alimenta',
      desde: 'norte/copia',
      hacia: 'red/aviso',
      explicacion: 'Lo manda en cuanto apunta el 1.',
    },
    {
      tipo: 'controla',
      desde: 'red',
      hacia: 'red/aviso',
      explicacion: 'Con el cable cortado lo pierde, y no le dice a nadie que lo ha perdido.',
    },
    {
      tipo: 'controla',
      desde: 'red',
      hacia: 'sur/copia',
      explicacion: 'Mientras no deje pasar nada, el sur se queda como estaba.',
    },
    {
      tipo: 'alimenta',
      desde: 'sur/copia',
      hacia: 'bea',
      explicacion: 'Le contesta lo que tiene, que es 0.',
    },
    {
      tipo: 'precede',
      desde: 'ana',
      hacia: 'bea',
      explicacion:
        'La escritura ya había acabado cuando empezó la lectura. Las dos lo saben si miran el reloj de la pared, y el sistema no.',
    },
    {
      tipo: 'posee',
      desde: 'norte',
      hacia: 'norte/copia',
      explicacion: 'Es la que atiende a quien está de este lado.',
    },
    {
      tipo: 'posee',
      desde: 'sur',
      hacia: 'sur/copia',
      explicacion: 'Es la que atiende a quien está de este otro.',
    },
  ],
  recorridos: [
    {
      id: 'contestar',
      titulo: 'Si el sur contesta',
      pasos: [
        { pieza: 'red', texto: 'El cable está partido. Todo lo que se manda por él se pierde.' },
        {
          pieza: 'ana',
          texto: 'Ana escribe un 1 en el norte. El norte funciona, así que tiene que acabar y contestarle.',
        },
        { pieza: 'norte/copia', texto: 'Ya vale 1. Avisa al sur, y el aviso se pierde.' },
        { pieza: 'sur/copia', texto: 'Bea pregunta. Esta copia sigue en 0, y no sabe que haya nada nuevo.' },
        {
          pieza: 'bea',
          texto: 'Le dicen 0, y la escritura ya había acabado. No parece que haya una sola copia.',
        },
      ],
    },
    {
      id: 'nadie-escribe',
      titulo: 'Si Ana no hubiera escrito',
      pasos: [
        { pieza: 'bea', texto: 'El cable sigue partido y nadie ha escrito nada. Bea pregunta.' },
        { pieza: 'sur/copia', texto: 'Le contesta 0, y esta vez es verdad.' },
        {
          pieza: 'norte/copia',
          texto: 'Ahora Ana sí ha escrito. En el sur no ha cambiado nada, y contesta lo mismo.',
        },
      ],
    },
    {
      id: 'callarse',
      titulo: 'Si el sur se calla',
      pasos: [
        { pieza: 'bea', texto: 'Bea pregunta y no le contestan.' },
        {
          pieza: 'sur/copia',
          texto:
            'Funciona perfectamente. Antes de contestar quiere preguntar al norte, y lo que manda se pierde.',
        },
        {
          pieza: 'red/aviso',
          texto: 'Vuelve a preguntar, y otra vez. Nadie ha leído nada viejo, y Bea sigue esperando.',
        },
      ],
    },
    {
      id: 'espera-el-norte',
      titulo: 'Si el norte no contesta hasta que el sur lo tenga',
      pasos: [
        {
          pieza: 'ana',
          texto: 'Ana escribe un 1. El norte manda el aviso y no le dice nada a Ana todavía.',
        },
        { pieza: 'red/aviso', texto: 'Lo manda tres veces y no le contestan ninguna.' },
        {
          pieza: 'bea',
          texto: 'Bea lee un 0 y está bien, porque la escritura no ha acabado. La que espera es Ana.',
        },
      ],
    },
    {
      id: 'se-pierde-la-vuelta',
      titulo: 'Si llega el aviso y se pierde la contestación',
      pasos: [
        {
          pieza: 'red/aviso',
          texto: 'El cable está entero y el aviso va de camino. A Ana todavía no le han dicho nada.',
        },
        {
          pieza: 'sur/copia',
          texto: 'El sur lo guarda y contesta que lo tiene. Justo entonces se corta el cable.',
        },
        {
          pieza: 'ana',
          texto: 'Bea ya lee un 1, y Ana sigue esperando. En el norte no saben que el aviso ha llegado.',
        },
      ],
    },
    {
      id: 'la-mayoria',
      titulo: 'Si para contestar hacen falta cuatro',
      pasos: [
        {
          pieza: 'norte',
          texto: 'Son seis máquinas y hacen falta cuatro. Con tres en cada lado no contesta nadie.',
        },
        {
          pieza: 'norte',
          texto: 'Si el corte deja cuatro en el norte, se bastan, y a Ana le dicen que está hecho.',
        },
        {
          pieza: 'sur',
          texto: 'Las dos del sur saben que no son bastantes y se callan. Bea se queda sin respuesta.',
        },
      ],
    },
    {
      id: 'con-la-red-entera',
      titulo: 'Un día sin cortes',
      pasos: [
        { pieza: 'red', texto: 'El cable está entero y las dos copias valen 0.' },
        { pieza: 'ana', texto: 'Ana escribe un 1. El norte lo guarda y avisa al sur antes de contestarle.' },
        { pieza: 'sur/copia', texto: 'El sur lo guarda y manda la contestación. Lo tiene.' },
        { pieza: 'bea', texto: 'A Ana le dicen que está hecho. Bea pregunta después, y le dicen 1.' },
      ],
    },
    {
      id: 'solo-tarda',
      titulo: 'Si el aviso llega tarde',
      pasos: [
        {
          pieza: 'red/aviso',
          texto: 'El cable está entero y el aviso va por la mitad. A Ana ya le han dicho que está hecho.',
        },
        {
          pieza: 'bea',
          texto: 'Bea pregunta antes de que llegue y le dicen 0, igual que con el cable partido.',
        },
        { pieza: 'sur/copia', texto: 'Llega después. El sur no podía saber que venía algo de camino.' },
      ],
    },
    {
      id: 'se-para-la-copia',
      titulo: 'Se para la copia del sur',
      pasos: [
        {
          pieza: 'sur/copia',
          texto: 'El cable está entero y la copia del sur se ha parado. Bea pregunta y no contesta nadie.',
        },
        { pieza: 'red/aviso', texto: 'Arranca otra vez y le pide al norte lo que se ha perdido.' },
        { pieza: 'bea', texto: 'Contesta 1. Con el cable partido no habría tenido a quién preguntar.' },
      ],
    },
    {
      id: 'vuelve-la-red',
      titulo: 'Arreglan el cable',
      pasos: [
        { pieza: 'red', texto: 'El norte manda otra vez el aviso, y ahora pasa.' },
        { pieza: 'sur/copia', texto: 'Las dos copias valen 1. Si nadie escribe más, se quedan iguales.' },
        { pieza: 'bea', texto: 'Bea vuelve a preguntar y le dicen 1. El 0 de antes ya lo había leído.' },
      ],
    },
    {
      id: 'escriben-las-dos',
      titulo: 'Escriben las dos durante el corte',
      pasos: [
        { pieza: 'ana', texto: 'Ana escribe un 1 en el norte y le dicen que está hecho.' },
        { pieza: 'bea', texto: 'Bea escribe un 2 en el sur, y también le dicen que está hecho.' },
        {
          pieza: 'red',
          texto: 'Vuelve la red y se cruzan los avisos. Cada copia tiene dos valores y hay que elegir.',
        },
        {
          pieza: 'norte/copia',
          texto: 'Si gana la hora más alta queda el 2. El 1 de Ana desaparece, y nadie se lo dice.',
        },
      ],
    },
  ],
  omite: [
    'Que en un grupo puede haber muchas más máquinas. Dentro de él se oyen todas, y para la demostración cuentan como una.',
    'Cómo se guarda el dato en cada máquina. Aquí es un solo número, y lo que se demuestra con uno vale para muchos.',
  ],
  fuentes: [DEFINICIONES, DEMOSTRACION, TARDAR, DECIDIR, CABLES],
};

export default lamina;
