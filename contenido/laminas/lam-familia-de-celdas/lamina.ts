import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const celda = (lugar: string): Cita => ({ recurso: '10-2026-rust-std-cell', lugar });
const base: Cita = { recurso: '10-2026-rust-std-unsafecell', lugar: 'Descripción de `UnsafeCell`' };

const unHilo: readonly Pieza[] = [
  {
    id: 'un-hilo',
    padre: null,
    nombre: 'Para un hilo',
    categoria: 'norma',
    queEs:
      'Las que no cuestan ninguna instrucción especial. El compilador no deja pasarlas a otro hilo por referencia.',
    porQue: 'Si solo hay un hilo, entre mirar y cambiar no se mete nadie.',
    cita: celda('«Shareable mutable containers»'),
  },
  {
    id: 'cell',
    padre: 'un-hilo',
    nombre: '`Cell<T>`',
    categoria: 'norma',
    queEs: 'Se mete un valor y se saca otro. No hay manera de pedir una referencia a lo de dentro.',
    porQue: 'Va bien con números y cosas pequeñas. No comprueba nada porque no hay nada que comprobar.',
    cita: celda('«Cell<T>»'),
  },
  {
    id: 'refcell',
    padre: 'un-hilo',
    nombre: '`RefCell<T>`',
    categoria: 'norma',
    queEs: 'Presta lo de dentro, y lleva apuntado cuántos leen y si alguien escribe.',
    porQue: 'Para lo que es grande o se cambia por partes. Si se incumple la regla, el programa se para.',
    cita: celda('«RefCell<T>»'),
  },
  {
    id: 'oncecell',
    padre: 'un-hilo',
    nombre: '`OnceCell<T>`',
    categoria: 'norma',
    queEs: 'Empieza vacía, se rellena una vez y ya solo se lee.',
    porQue: 'Para lo que se calcula la primera vez que alguien lo pide.',
    cita: celda('«OnceCell<T>»'),
  },
];

const variosHilos: readonly Pieza[] = [
  {
    id: 'varios-hilos',
    padre: null,
    nombre: 'Para varios hilos',
    categoria: 'norma',
    queEs: 'Las mismas ideas, hechas con instrucciones que los demás núcleos respetan.',
    porQue: 'Con más de un hilo, entre mirar y cambiar se puede meter otro.',
  },
  {
    id: 'atomico',
    padre: 'varios-hilos',
    nombre: '`AtomicU32` y los demás',
    categoria: 'norma',
    queEs: 'Un número que se lee, se escribe o se suma de una vez.',
    porQue: 'Para contadores y avisos. Ningún hilo espera a otro.',
  },
  {
    id: 'rwlock',
    padre: 'varios-hilos',
    nombre: '`RwLock<T>`',
    categoria: 'norma',
    queEs: 'Deja entrar a muchos lectores o a uno que escribe.',
    porQue: 'Para lo que se lee mucho y se cambia poco. Quien no puede entrar espera.',
    cita: celda('«RefCell<T>»'),
  },
  {
    id: 'mutex',
    padre: 'varios-hilos',
    nombre: '`Mutex<T>`',
    categoria: 'norma',
    queEs: 'Deja entrar de uno en uno, para leer o para escribir.',
    porQue: 'Es la más sencilla de las que prestan. Quien no puede entrar espera.',
  },
  {
    id: 'oncelock',
    padre: 'varios-hilos',
    nombre: '`OnceLock<T>`',
    categoria: 'norma',
    queEs: 'La rellena el primero que llega, y los demás esperan a que acabe.',
    porQue: 'Para un dato de todo el programa que cuesta preparar.',
    cita: celda('«OnceCell<T>»'),
  },
];

const cimiento: readonly Pieza[] = [
  {
    id: 'unsafecell',
    padre: null,
    nombre: '`UnsafeCell<T>`',
    categoria: 'norma',
    queEs:
      'El único tipo que el compilador conoce. Le dice que lo de dentro puede cambiar aunque haya una `&` delante.',
    porQue: 'No comprueba nada. Da un puntero crudo, y lo demás es cosa de quien lo use.',
    sinElla:
      'El compilador daría por hecho que lo que hay detrás de una `&` no cambia, y quitaría lecturas que hacen falta.',
    cita: base,
  },
];

const seApoya = (desde: string, explicacion: string) =>
  ({ tipo: 'necesita', desde, hacia: 'unsafecell', explicacion }) as const;

const lamina: Lamina = {
  id: 'lam-familia-de-celdas',
  titulo: 'Las celdas y quién comprueba la regla en cada una',
  pregunta: 'Si todas dejan cambiar algo a través de una `&`, ¿en qué se distinguen?',
  omite: [
    '`LazyCell` y `LazyLock`, que son una `OnceCell` y un `OnceLock` con la función de rellenar ya puesta.',
    'Lo que pasa con un `Mutex` cuando el hilo que lo tiene entra en pánico.',
    'En qué orden van los campos y qué bytes son relleno. Las medidas son con un `u32` dentro, en Linux.',
  ],
  fuentes: [celda('«Shareable mutable containers»'), base],
  piezas: [...unHilo, ...variosHilos, ...cimiento],
  relaciones: [
    seApoya('cell', 'Guarda el valor en una y solo lo copia o lo cambia entero.'),
    seApoya('refcell', 'Guarda el valor en una y, al lado, la cuenta de los préstamos.'),
    seApoya('oncecell', 'Escribe en ella una sola vez, cuando nadie ha podido pedir una referencia.'),
    seApoya('atomico', 'El número está en una, y se toca con instrucciones atómicas.'),
    seApoya('rwlock', 'El valor está en una, detrás de la cuenta de lectores.'),
    seApoya('mutex', 'El valor está en una, detrás del cerrojo.'),
    seApoya('oncelock', 'Como `OnceCell`, con una marca que ven todos los hilos.'),
    {
      tipo: 'equivale',
      desde: 'refcell',
      hacia: 'rwlock',
      explicacion: 'La misma regla. Donde una se para, la otra espera.',
    },
    {
      tipo: 'equivale',
      desde: 'oncecell',
      hacia: 'oncelock',
      explicacion: 'Las dos se rellenan una vez.',
    },
  ],
  recorridos: [
    {
      id: 'quien-comprueba',
      titulo: 'De la que no comprueba nada a la que hace esperar',
      pasos: [
        { pieza: 'cell', texto: 'No comprueba nada, porque nadie puede estar mirando dentro.' },
        { pieza: 'oncecell', texto: 'Mira si ya está llena.' },
        { pieza: 'refcell', texto: 'Mira y apunta en cada préstamo. Si no se puede, se para.' },
        { pieza: 'mutex', texto: 'Mira y apunta con una instrucción atómica. Si no se puede, espera.' },
        {
          pieza: 'unsafecell',
          texto: 'Debajo de todas está la que no comprueba nada y avisa al compilador.',
        },
      ],
    },
  ],
};

export default lamina;
