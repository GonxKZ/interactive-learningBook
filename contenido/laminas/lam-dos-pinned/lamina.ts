import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const pin: Cita = { recurso: '10-2026-rust-std-pin', lugar: '«Pinning as a library contract»' };
const cuda: Cita = {
  recurso: '10-2012-nvidia-how-to-optimize-data-transfers-cuda-pinned-memory',
  lugar: '«Pinned Host Memory»',
};

const piezas: readonly Pieza[] = [
  {
    id: 'de-rust',
    padre: null,
    nombre: '`Pin`, en Rust',
    categoria: 'norma',
    queEs: 'Un tipo que envuelve a un puntero.',
    porQue: 'Hay valores que guardan la dirección de una de sus partes.',
    termino: 'anclaje',
    cita: pin,
  },
  {
    id: 'programa',
    padre: 'de-rust',
    nombre: 'El resto del programa',
    categoria: 'norma',
    queEs: 'A quien se le prohíbe moverlo.',
    porQue: 'Un valor lo mueve el propio código, al asignarlo o al pasarlo a una función.',
    cita: pin,
  },
  {
    id: 'lo-que-no-da',
    padre: 'de-rust',
    nombre: 'La `&mut` que no se da',
    categoria: 'norma',
    queEs: 'Todo lo que hace `Pin`. En el programa ya compilado queda un puntero corriente.',
    porQue: 'Sin una `&mut` no hay manera de sacar el valor de donde está.',
    cita: { recurso: '10-2026-rust-std-pin', lugar: '«How Pin prevents misuse in safe code»' },
  },
  {
    id: 'direccion',
    padre: 'de-rust',
    nombre: 'La dirección guardada',
    categoria: 'norma',
    queEs: 'El puntero que el valor lleva dentro, hacia sí mismo.',
    porQue: 'Es una dirección virtual, y cambia cuando el valor se copia a otro sitio.',
    cita: { recurso: '10-2026-rust-std-pin', lugar: '«A self-referential struct»' },
  },
  {
    id: 'de-cuda',
    padre: null,
    nombre: 'Memoria fijada, en CUDA',
    categoria: 'implementacion',
    queEs: 'Un trozo de la memoria de la CPU que se pide con `cudaMallocHost`.',
    porQue: 'Acelera las copias entre la CPU y la tarjeta.',
    cita: cuda,
  },
  {
    id: 'sistema',
    padre: 'de-cuda',
    nombre: 'El sistema operativo',
    categoria: 'implementacion',
    queEs: 'A quien se le prohíbe moverlo.',
    porQue: 'Podría llevarse una página al disco y dar su marco a otro.',
    cita: cuda,
  },
  {
    id: 'paginas',
    padre: 'de-cuda',
    nombre: 'Las páginas apartadas',
    categoria: 'implementacion',
    queEs: 'Páginas que no se mueven de su marco hasta que se liberan.',
    porQue: 'Existen mientras el programa corre, y nadie más puede usar esa memoria.',
    sinElla: 'La tarjeta podría estar copiando de un marco que ya es de otro.',
    cita: cuda,
  },
  {
    id: 'tarjeta',
    padre: 'de-cuda',
    nombre: 'La tarjeta',
    categoria: 'implementacion',
    queEs: 'Copia por su cuenta, sin que la CPU lleve los datos.',
    porQue: 'En 2012 no podía leer directamente de una memoria que el sistema pudiera mover.',
    cita: cuda,
  },
  {
    id: 'trozo-de-paso',
    padre: 'de-cuda',
    nombre: 'El trozo de paso',
    categoria: 'implementacion',
    queEs: 'Una memoria fijada que se busca la propia biblioteca.',
    porQue:
      'Si los datos no están fijados, se copian primero aquí. Nada se rompe, y se hace una copia de más.',
    cita: cuda,
  },
];

const lamina: Lamina = {
  id: 'lam-dos-pinned',
  titulo: 'Dos cosas que en inglés se llaman *pinned*',
  pregunta: '¿Qué tienen que ver `Pin` y la memoria fijada de una tarjeta gráfica?',
  omite: [
    '`mlock` es una tercera. Pide al sistema que unas páginas no salgan de la memoria, sin tarjeta de por medio.',
    'Las medidas de velocidad, que son cosa del capítulo sobre cruzar el bus.',
    'Los equipos en los que la tarjeta llega a toda la memoria del sistema, fijada o no.',
  ],
  fuentes: [pin, cuda, { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.6.2.2' }],
  piezas,
  relaciones: [
    {
      tipo: 'controla',
      desde: 'lo-que-no-da',
      hacia: 'programa',
      explicacion: 'Sin ella, el código que intenta mover el valor no compila.',
    },
    {
      tipo: 'invalida',
      desde: 'programa',
      hacia: 'direccion',
      explicacion: 'Si pudiera mover el valor, la dirección de dentro sería la de antes.',
    },
    {
      tipo: 'controla',
      desde: 'sistema',
      hacia: 'paginas',
      explicacion: 'Las aparta cuando se las piden, y deja de tocarlas.',
    },
    {
      tipo: 'necesita',
      desde: 'tarjeta',
      hacia: 'paginas',
      explicacion: 'Tienen que seguir en su marco hasta que acabe de copiar.',
    },
    {
      tipo: 'alimenta',
      desde: 'trozo-de-paso',
      hacia: 'tarjeta',
      explicacion: 'De él lee cuando los datos estaban en memoria corriente.',
    },
  ],
  recorridos: [
    {
      id: 'lo-que-se-mueve',
      titulo: 'Lo que se mueve en cada una',
      pasos: [
        { pieza: 'programa', texto: 'Una asignación copia un valor a otra dirección del programa.' },
        { pieza: 'lo-que-no-da', texto: 'Rust lo impide al compilar.' },
        {
          pieza: 'sistema',
          texto: 'El sistema puede cambiar una página de marco, y el programa no se entera.',
        },
        { pieza: 'paginas', texto: 'CUDA lo impide apartando esas páginas mientras el programa corre.' },
      ],
    },
  ],
};

export default lamina;
