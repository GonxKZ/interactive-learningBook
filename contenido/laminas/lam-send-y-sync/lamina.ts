import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const send: Cita = { recurso: '10-2026-rust-std-send', lugar: 'Descripción de `Send`' };
const sync: Cita = { recurso: '10-2026-rust-std-sync', lugar: 'Descripción de `Sync`' };
const bos: Cita = { recurso: '10-2023-bos-basics', lugar: '«Thread Safety: Send and Sync»' };

const piezas: readonly Pieza[] = [
  {
    id: 'send',
    padre: null,
    nombre: '`Send`',
    categoria: 'norma',
    queEs: 'El valor se puede mandar a otro hilo. Aquí es la puerta.',
    porQue: 'Quien lo manda se queda sin él, así que lo usa uno solo.',
    sinElla: 'Se podrían mandar cosas que comparten algo con las que se quedan.',
    termino: 'send',
    cita: send,
  },
  {
    id: 'sync',
    padre: null,
    nombre: '`Sync`',
    categoria: 'norma',
    queEs: 'Varios hilos lo pueden mirar a la vez. Aquí es la ventana.',
    porQue: 'Es lo mismo que decir que `&T` se puede mandar.',
    sinElla: 'Se podría compartir algo que cambia al mirarlo.',
    termino: 'sync',
    cita: sync,
  },
  {
    id: 'las-dos',
    padre: null,
    nombre: 'Se mandan y se comparten',
    categoria: 'norma',
    queEs: 'Casi todos los tipos que se usan a diario.',
    porQue: 'El compilador lo decide mirando los campos.',
  },
  {
    id: 'numero',
    padre: 'las-dos',
    nombre: '`i32`, `String`, `Vec<i32>`',
    categoria: 'norma',
    queEs: 'Datos que solo se cambian con una `&mut`.',
    porQue: 'Con una `&` solo se leen, y leer a la vez no estropea nada.',
    cita: sync,
  },
  {
    id: 'arc',
    padre: 'las-dos',
    nombre: '`Arc<T>`',
    categoria: 'norma',
    queEs: 'Varios dueños, con un contador atómico.',
    porQue:
      'Lo es si `T` es las dos cosas, porque los demás dueños lo miran y cualquiera puede acabar destruyéndolo.',
    cita: { recurso: '10-2026-rust-std-arc', lugar: '«Thread Safety»' },
  },
  {
    id: 'mutex',
    padre: 'las-dos',
    nombre: '`Mutex<T>`',
    categoria: 'norma',
    queEs: 'Deja entrar de uno en uno.',
    porQue: 'A `T` le basta con ser `Send`, porque nunca lo miran dos a la vez.',
    cita: { recurso: '10-2026-rust-std-sync', lugar: '«Implementors», `Mutex<T>`' },
  },
  {
    id: 'solo-mandar',
    padre: null,
    nombre: 'Se mandan, pero no se comparten',
    categoria: 'norma',
    queEs: 'Los que se cambian con una `&` y no toman precauciones.',
    porQue: 'De uno en uno funcionan bien, en el hilo que sea.',
  },
  {
    id: 'cell',
    padre: 'solo-mandar',
    nombre: '`Cell<T>` y `RefCell<T>`',
    categoria: 'norma',
    queEs: 'Lo de dentro cambia, o la cuenta de los préstamos, sin instrucciones atómicas.',
    porQue: 'Dos hilos con la misma `&` harían una carrera.',
    cita: sync,
  },
  {
    id: 'solo-compartir',
    padre: null,
    nombre: 'Se comparten, pero no se mandan',
    categoria: 'norma',
    queEs: 'Son muy pocos.',
    porQue: 'Mirarlos está bien. Lo que tiene que hacerse en su hilo es destruirlos.',
  },
  {
    id: 'guardian',
    padre: 'solo-compartir',
    nombre: '`MutexGuard<T>`',
    categoria: 'norma',
    queEs: 'Lo que devuelve `lock`. Al desaparecer, suelta el cerrojo.',
    porQue: 'En los sistemas con hilos POSIX, un cerrojo lo tiene que soltar el mismo hilo que lo echó.',
    cita: { recurso: '10-2026-rust-std-send', lugar: '«Implementors», junto a `!Send for MutexGuard`' },
  },
  {
    id: 'ninguna',
    padre: null,
    nombre: 'Ni una cosa ni la otra',
    categoria: 'norma',
    queEs: 'No salen del hilo en que nacieron.',
    porQue: 'O tocan algo compartido sin cuidado, o el compilador no sabe qué son.',
  },
  {
    id: 'rc',
    padre: 'ninguna',
    nombre: '`Rc<T>`',
    categoria: 'norma',
    queEs: 'Varios dueños, con un contador corriente.',
    porQue: 'Dos copias en dos hilos sumarían en el mismo contador.',
    cita: send,
  },
  {
    id: 'crudo',
    padre: 'ninguna',
    nombre: '`*const T` y `*mut T`',
    categoria: 'norma',
    queEs: 'Una dirección y nada más.',
    porQue: 'El compilador no sabe a quién pertenece lo que hay al otro lado.',
    sinElla: 'No habría con qué construir tipos como `Arc`, que reparten la propiedad a mano.',
    cita: bos,
  },
];

const lamina: Lamina = {
  id: 'lam-send-y-sync',
  titulo: 'Qué se puede mandar a otro hilo y qué se puede dejar mirar',
  pregunta: '¿Por qué una `Cell` puede cambiar de hilo y una `&Cell` no?',
  omite: [
    'Los tipos con parámetros dependen de lo que lleven dentro. Un `Vec<Rc<i32>>` está donde está `Rc`.',
    'Los límites de `RwLock`, que son los de `Mutex` y además piden que `T` sea `Sync`.',
  ],
  fuentes: [send, sync, bos],
  piezas,
  relaciones: [
    {
      tipo: 'describe',
      desde: 'send',
      hacia: 'numero',
      explicacion: 'Se mandan enteros, y no queda nada atrás.',
    },
    {
      tipo: 'necesita',
      desde: 'mutex',
      hacia: 'send',
      explicacion: 'Lo de dentro lo va a tocar un hilo y después otro.',
    },
    {
      tipo: 'necesita',
      desde: 'arc',
      hacia: 'send',
      explicacion: 'El último dueño destruye el valor, esté en el hilo que esté.',
    },
    { tipo: 'necesita', desde: 'arc', hacia: 'sync', explicacion: 'Todos los dueños lo miran a la vez.' },
    {
      tipo: 'protege',
      desde: 'mutex',
      hacia: 'cell',
      explicacion: 'Dentro de un `Mutex`, una `Cell` ya se puede compartir.',
    },
    {
      tipo: 'controla',
      desde: 'mutex',
      hacia: 'guardian',
      explicacion: 'Lo da al entrar, y se abre cuando desaparece.',
    },
    {
      tipo: 'equivale',
      desde: 'rc',
      hacia: 'arc',
      explicacion: 'Son la misma idea con dos maneras de contar.',
    },
    {
      tipo: 'necesita',
      desde: 'arc',
      hacia: 'crudo',
      explicacion: 'Por dentro lleva un puntero de estos, y quien lo escribió prometió lo demás a mano.',
    },
  ],
  recorridos: [
    {
      id: 'compartir-un-contador',
      titulo: 'Un contador para varios hilos',
      pasos: [
        { pieza: 'cell', texto: 'Se cambia con una `&`, pero no la pueden mirar dos.' },
        { pieza: 'mutex', texto: 'Metida en un `Mutex`, sí.' },
        { pieza: 'rc', texto: 'Falta que lo tengan todos, y un `Rc` no puede cambiar de hilo.' },
        { pieza: 'arc', texto: 'Con `Arc`, cada hilo tiene el suyo.' },
      ],
    },
  ],
};

export default lamina;
