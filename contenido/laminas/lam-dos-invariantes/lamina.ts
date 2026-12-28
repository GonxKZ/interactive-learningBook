import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const jung = (lugar: string): Cita => ({ recurso: '10-2018-jung-two-kinds-of-invariants', lugar });
const referencia: Cita = { recurso: '10-2026-the-rust-reference-print', lugar: '«Invalid values»' };

interface Tipo {
  readonly id: string;
  readonly nombre: string;
  readonly valido: string;
  readonly aprovecha: string;
  readonly siNo: string;
  readonly seguro: string;
  readonly permite: string;
  readonly deUnoAOtro: string;
}

const TIPOS: readonly Tipo[] = [
  {
    id: 'bool',
    nombre: '`bool`',
    valido: 'Su byte es un 0 o un 1.',
    aprovecha:
      'Un `Option<bool>` cabe en un byte, porque quedan 254 valores libres para decir que no hay nada.',
    siNo: 'El código generado puede ir a cualquiera de los dos casos, o a una mezcla de los dos.',
    seguro: 'Lo mismo. No hay nada más que pedirle.',
    permite: 'Usarlo en un `if` o en un `match`.',
    deUnoAOtro: 'Aquí los dos piden lo mismo.',
  },
  {
    id: 'referencia',
    nombre: '`&T`',
    valido: 'No es nula, está alineada y lleva a memoria viva en la que hay un `T` válido.',
    aprovecha: 'Un `Option<&T>` ocupa lo que un puntero. Y se puede leer antes de saber si hará falta.',
    siNo: 'Una lectura adelantada por el compilador puede ir a memoria que ya no existe.',
    seguro:
      'Además, lo que hay al otro lado es seguro y no cambia mientras dure el préstamo, salvo en una celda.',
    permite: 'Leer por ella las veces que haga falta.',
    deUnoAOtro: 'Se añade que lo de dentro también sea seguro y que nadie lo cambie.',
  },
  {
    id: 'str',
    nombre: '`str`',
    valido: 'Todos sus bytes se han escrito alguna vez.',
    aprovecha: 'Lo mismo que con cualquier porción de bytes.',
    siNo: 'Leer un byte sin escribir ya es indefinido.',
    seguro: 'Además, los bytes son UTF-8 bien formado.',
    permite: 'Recorrer sus letras sin comprobar si el último carácter está entero.',
    deUnoAOtro: 'Se añade UTF-8, que es cosa de la biblioteca y no del compilador.',
  },
  {
    id: 'nonnull',
    nombre: '`NonNull<T>`',
    valido: 'No es nulo.',
    aprovecha: 'Un `Option<NonNull<T>>` ocupa lo que un puntero.',
    siNo: 'Un nulo se confunde con el `None`.',
    seguro: 'Lo mismo. Puede apuntar a memoria que ya se ha liberado.',
    permite: 'Copiarlo y compararlo. Para leer por él hace falta `unsafe`.',
    deUnoAOtro: 'Aquí los dos piden lo mismo.',
  },
  {
    id: 'vec',
    nombre: '`Vec<T>`',
    valido:
      'Su puntero no es nulo, la longitud es un número escrito, y la capacidad, uno que no pasa de `isize::MAX`.',
    aprovecha: 'Un `Option<Vec<T>>` ocupa lo mismo que un `Vec<T>`.',
    siNo: 'Pasa lo que pase con el campo que esté mal.',
    seguro:
      'Además, el puntero lleva a un bloque con sitio para la capacidad, y los elementos hasta la longitud están escritos y son seguros.',
    permite: 'Leer cualquier elemento que quede por debajo de la longitud.',
    deUnoAOtro: 'Se añade todo lo que relaciona los tres campos, que el compilador no conoce.',
  },
];

const raices: readonly Pieza[] = [
  {
    id: 'validez',
    padre: null,
    nombre: 'Lo que da por hecho el compilador',
    categoria: 'norma',
    queEs: 'El invariante de validez. Está en la referencia del lenguaje, tipo a tipo.',
    porQue: 'Con lo que sabe de cada tipo, el compilador ahorra sitio y quita comprobaciones.',
    cita: jung('«An Invariant for the Compiler»'),
  },
  {
    id: 'seguridad',
    padre: null,
    nombre: 'Lo que da por hecho una función sin `unsafe`',
    categoria: 'norma',
    queEs: 'El invariante de seguridad. Lo decide quien escribe el tipo.',
    porQue: 'Con eso, una función sin `unsafe` puede hacer lo que quiera con el valor y no pasa nada grave.',
    cita: jung('«Safety Invariants»'),
  },
];

const piezas: readonly Pieza[] = [
  ...raices,
  ...TIPOS.flatMap(({ id, nombre, valido, aprovecha, siNo, seguro, permite }): readonly Pieza[] => [
    {
      id: `validez-${id}`,
      padre: 'validez',
      nombre: `${nombre} válido`,
      categoria: 'norma',
      queEs: valido,
      porQue: aprovecha,
      sinElla: siNo,
      cita: referencia,
    },
    {
      id: `seguridad-${id}`,
      padre: 'seguridad',
      nombre: `${nombre} seguro`,
      categoria: 'norma',
      queEs: seguro,
      porQue: permite,
    },
  ]),
];

const lamina: Lamina = {
  id: 'lam-dos-invariantes',
  titulo: 'Qué tiene que cumplir cada tipo, y para quién',
  pregunta: '¿Qué puede estar mal un momento dentro de un `unsafe`, y qué no puede estar mal nunca?',
  omite: [
    'Las uniones. Todavía no está decidido qué valores suyos son válidos.',
    'Si una `&T` que lleva a un valor mal hecho es ya indefinida, que también se discute.',
  ],
  fuentes: [jung('«Safety Invariants» y «Validity Invariants»'), referencia],
  piezas,
  relaciones: TIPOS.map(({ id, deUnoAOtro }) => ({
    tipo: 'necesita',
    desde: `seguridad-${id}`,
    hacia: `validez-${id}`,
    explicacion: deUnoAOtro,
  })),
  recorridos: [
    {
      id: 'de-menos-a-mas',
      titulo: 'Del que pide lo mismo dos veces al que pide mucho más',
      pasos: [
        { pieza: 'validez-bool', texto: 'Un `bool` con un 2 ya es indefinido, aunque nadie lo mire.' },
        { pieza: 'seguridad-bool', texto: 'Para usarlo no hace falta saber nada más.' },
        { pieza: 'validez-str', texto: 'Al compilador le basta con que los bytes estén escritos.' },
        { pieza: 'seguridad-str', texto: 'Las funciones de texto cuentan además con que sean UTF-8.' },
        { pieza: 'validez-vec', texto: 'Para el compilador, tres campos sin relación entre ellos.' },
        { pieza: 'seguridad-vec', texto: 'Lo que hace que sea un `Vec` solo lo sabe quien lo escribió.' },
      ],
    },
  ],
};

export default lamina;
