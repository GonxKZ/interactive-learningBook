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
        { pieza: 'red', texto: 'Se corta. Ningún mensaje pasa de un lado al otro.' },
        {
          pieza: 'ana',
          texto: 'Escribe un 1 en el norte. El norte está vivo, así que tiene que acabar y contestarle.',
        },
        { pieza: 'norte/copia', texto: 'Vale 1. Avisa al sur, y el aviso se pierde.' },
        { pieza: 'sur/copia', texto: 'Vale 0. Para ella no ha pasado nada.' },
        {
          pieza: 'bea',
          texto: 'Lee, y le dicen 0. La escritura ya había acabado. No parece que haya una sola copia.',
        },
      ],
    },
    {
      id: 'callarse',
      titulo: 'Si el sur se calla',
      pasos: [
        { pieza: 'bea', texto: 'Lee, y no le contestan.' },
        { pieza: 'sur/copia', texto: 'Está viva y funciona. Espera a poder hablar con el norte.' },
        {
          pieza: 'red',
          texto:
            'Mientras dure el corte no se puede. Nadie ha leído nada viejo, y el sistema ha dejado de ser disponible.',
        },
      ],
    },
  ],
  omite: [
    'Cuántas máquinas hay en cada grupo. Dentro de un grupo se oyen todas, y para la demostración cuentan como una.',
    'La segunda historia de la demostración, en la que Ana no escribe nada. El sur vería lo mismo que en esta.',
  ],
  fuentes: [DEFINICIONES, DEMOSTRACION],
};

export default lamina;
