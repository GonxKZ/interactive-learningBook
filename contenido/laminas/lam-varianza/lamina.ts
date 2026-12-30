import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const referencia: Cita = { recurso: '10-2026-the-rust-reference-print', lugar: '«Variance»' };
const nomicon: Cita = { recurso: '10-2026-rustonomicon-print', lugar: '«Subtyping and Variance»' };

const pasaIgual: readonly Pieza[] = [
  {
    id: 'pasa-igual',
    padre: null,
    nombre: 'Sirve lo que dura más',
    ingles: 'covariant',
    categoria: 'norma',
    queEs: "Donde se pide uno con `&'a str` se puede dar uno con `&'static str`.",
    porQue: 'Quien lo recibe solo va a leer, o se queda con todo. Que dure de más no le estorba.',
    detalle: ['En negro va lo que das, y en blanco, lo que te piden.'],
    cita: referencia,
  },
  {
    id: 'compartida',
    padre: 'pasa-igual',
    nombre: "`&'a T`",
    categoria: 'norma',
    queEs: 'Una referencia para mirar.',
    porQue: 'Por ella no se puede escribir, así que nadie puede dejar dentro algo que dure menos.',
    cita: referencia,
  },
  {
    id: 'caja',
    padre: 'pasa-igual',
    nombre: '`Box<T>` y `Vec<T>`',
    categoria: 'norma',
    queEs: 'Un valor con dueño.',
    porQue: 'Al moverlo no queda nadie que recuerde cuánto duraba lo de dentro.',
    sinElla: 'Un vector de textos fijos no serviría para una función que pide un vector de textos.',
    cita: nomicon,
  },
  {
    id: 'resultado',
    padre: 'pasa-igual',
    nombre: '`fn() -> T`',
    categoria: 'norma',
    queEs: 'Una función que da un `T`.',
    porQue: 'Si da algo que dura más de lo pedido, quien la llama no sale perdiendo.',
    cita: referencia,
  },
];

const nadaSirve: readonly Pieza[] = [
  {
    id: 'solo-el-mismo',
    padre: null,
    nombre: 'Tiene que ser el mismo',
    ingles: 'invariant',
    categoria: 'norma',
    queEs: 'No se puede dar ni uno que dure más ni uno que dure menos.',
    porQue: 'Por ahí se puede escribir, y otra persona va a leer lo escrito.',
    cita: referencia,
  },
  {
    id: 'exclusiva',
    padre: 'solo-el-mismo',
    nombre: "`&'a mut T`",
    categoria: 'norma',
    queEs: 'Una referencia para cambiar lo que mira.',
    porQue: 'Se podría dejar dentro un texto corto, y la dueña seguiría creyendo que es fijo.',
    sinElla: 'Se podría acabar leyendo un texto ya destruido.',
    detalle: [
      "Habla de `T`. En `'a` sí sirve lo que dura más: un préstamo largo vale donde se pide uno corto.",
    ],
    cita: nomicon,
  },
  {
    id: 'celda',
    padre: 'solo-el-mismo',
    nombre: '`Cell<T>` y `RefCell<T>`',
    categoria: 'norma',
    queEs: 'Un valor que se puede cambiar con una referencia corriente.',
    porQue: 'Un `&Cell<T>` deja escribir, igual que un `&mut T`.',
    cita: nomicon,
  },
  {
    id: 'puntero-mut',
    padre: 'solo-el-mismo',
    nombre: '`*mut T`',
    categoria: 'norma',
    queEs: 'Un puntero crudo por el que se puede escribir.',
    porQue: 'Se trata como un `&mut T`, por si acaso. El de solo lectura, `*const T`, va con los que sirven.',
    cita: referencia,
  },
];

const alReves: readonly Pieza[] = [
  {
    id: 'al-reves',
    padre: null,
    nombre: 'Sirve la que pide menos',
    ingles: 'contravariant',
    categoria: 'norma',
    queEs: "Donde se pide una función que acepte `&'static str` se puede dar una que acepte cualquier texto.",
    porQue: 'Lo que cuenta en un parámetro es lo que la función exige, no lo que da.',
    detalle: [
      'En negro va lo que das, que aquí es la función con su ranura. La barra blanca es lo que le darán después.',
    ],
    cita: referencia,
  },
  {
    id: 'parametro',
    padre: 'al-reves',
    nombre: '`fn(T)`',
    categoria: 'norma',
    queEs: 'Una función que recibe un `T`.',
    porQue: 'Si exigiera un texto fijo y se le diera uno corto, podría guardarlo para más tarde.',
    detalle: ['Es el único sitio de Rust donde pasa esto.'],
    cita: nomicon,
  },
];

const lamina: Lamina = {
  id: 'lam-varianza',
  titulo: 'Dónde sirve algo que dura más',
  pregunta: "Tengo un `&'static str` y me piden un `&'a str`. ¿Y si va dentro de otra cosa?",
  omite: [
    'Se habla de tiempos de vida, que es lo único en lo que Rust tiene subtipos.',
    'Los tipos que hagas tú salen de sus campos. Si dos campos no se ponen de acuerdo, tiene que ser el mismo.',
  ],
  fuentes: [referencia, nomicon],
  piezas: [...pasaIgual, ...nadaSirve, ...alReves],
  relaciones: [
    {
      tipo: 'equivale',
      desde: 'caja',
      hacia: 'compartida',
      explicacion: 'Las dos dejan pasar lo que dura más, cada una por su motivo.',
    },
    {
      tipo: 'compite',
      desde: 'compartida',
      hacia: 'exclusiva',
      explicacion: 'Lo que las separa es si por ahí se puede escribir.',
    },
    {
      tipo: 'equivale',
      desde: 'celda',
      hacia: 'exclusiva',
      explicacion: 'Una celda deja escribir a través de un `&`, así que se trata igual.',
    },
    {
      tipo: 'equivale',
      desde: 'puntero-mut',
      hacia: 'exclusiva',
      explicacion: 'El compilador no sabe para qué se va a usar y elige lo más prudente.',
    },
    {
      tipo: 'compite',
      desde: 'resultado',
      hacia: 'parametro',
      explicacion: 'En lo que una función da sirve lo que dura más. En lo que pide es al revés.',
    },
  ],
  recorridos: [
    {
      id: 'mirar-o-escribir',
      titulo: 'Mirar o escribir',
      pasos: [
        { pieza: 'compartida', texto: 'Por aquí solo se mira. Lo que dura más sirve.' },
        { pieza: 'exclusiva', texto: 'Por aquí se escribe. Tiene que ser el mismo.' },
        { pieza: 'celda', texto: 'Parece que solo se mira, y también se escribe.' },
        { pieza: 'caja', texto: 'Se escribe, pero no hay nadie más mirando.' },
      ],
    },
    {
      id: 'las-funciones',
      titulo: 'Las funciones',
      pasos: [
        { pieza: 'resultado', texto: 'Lo que da puede durar más de lo pedido.' },
        { pieza: 'parametro', texto: 'Lo que pide puede ser menos de lo que se le va a dar.' },
      ],
    },
  ],
};

export default lamina;
