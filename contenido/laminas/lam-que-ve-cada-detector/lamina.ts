import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import { DETECTORES, ERRORES, VISTOS } from './matriz.ts';
import type { Detector, Fallo } from './matriz.ts';

type Ficha = Pick<Pieza, 'queEs' | 'porQue'> & Partial<Pick<Pieza, 'detalle' | 'termino' | 'cita'>>;

const DE_LOS_DETECTORES: Readonly<Record<Detector, Ficha>> = {
  memcheck: {
    queEs: 'La herramienta de Valgrind que traduce el programa mientras corre.',
    porQue:
      'Vigila lo que hay en el ejecutable, sin el código fuente. De las variables de la pila no sabe los límites.',
    cita: { recurso: '04-especificacion-2025-valgrind-mc-manual', lugar: '§4.2' },
  },
  asan: {
    queEs: 'AddressSanitizer. Pregunta a su sombra si cada byte se puede tocar.',
    porQue:
      'Ve los accesos que caen fuera de todo. No sabe si quien toca un byte bueno venía de otro bloque.',
    termino: 'memoria-sombra',
    cita: { recurso: '04-especificacion-2025-clang-asan', lugar: '«Introduction»' },
  },
  ubsan: {
    queEs: 'UndefinedBehaviorSanitizer. Comprueba una lista de operaciones, cada una en su sitio.',
    porQue: 'Casi no apunta nada, y por eso cuesta poco y se puede juntar con cualquier otro.',
    cita: { recurso: '04-especificacion-2025-clang-ubsan', lugar: '«Available checks»' },
  },
  msan: {
    queEs: 'MemorySanitizer. Sigue los bits a los que nadie ha dado valor.',
    porQue: 'Hace una sola pregunta. Le da igual que el bloque exista o que el acceso se salga.',
    cita: { recurso: '04-especificacion-2025-clang-msan', lugar: '«Introduction»' },
  },
  tsan: {
    queEs: 'ThreadSanitizer. Compara los accesos de unos hilos con los de otros.',
    porQue: 'Con un solo hilo no tendría nada que comparar.',
    cita: { recurso: '06-2026-clang-thread-sanitizer', lugar: '«Introduction»' },
  },
  tysan: {
    queEs: 'TypeSanitizer. Recuerda con qué tipo se escribió cada byte.',
    porQue: 'Es el único que comprueba la regla del aliasing estricto, y solo está en Clang.',
  },
};

const DE_LOS_ERRORES: Readonly<Record<Fallo, Ficha>> = {
  'fuera-del-bloque': {
    queEs: 'Escribir en el byte 24 de un bloque de 24.',
    porQue: 'Es el desbordamiento más corriente, el de un byte.',
    termino: 'desbordamiento-de-bufer',
  },
  'fuera-y-muy-lejos': {
    queEs: 'Escribir en `a` con un índice tan grande que cae dentro de `b`.',
    porQue: 'El byte es de alguien y está vivo. Haría falta saber de qué puntero se ha partido.',
    termino: 'desbordamiento-de-bufer',
  },
  'fuera-en-la-pila': {
    queEs: 'Leer la casilla 4 de un array local de cuatro.',
    porQue: 'En el ejecutable no queda ninguna frontera entre las variables. El compilador sí la conoce.',
    termino: 'desbordamiento-de-bufer',
  },
  'fuera-del-campo': {
    queEs: 'Copiar un apodo que no cabe en su miembro y pisar el siguiente de la misma `struct`.',
    porQue: 'La `struct` es un solo objeto, y dentro de ella todo se puede tocar.',
    detalle: ['Lo detecta `_FORTIFY_SOURCE`, que no es un detector, porque conoce el tamaño del miembro.'],
  },
  'uso-tras-liberar': {
    queEs: 'Escribir en un bloque justo después de liberarlo.',
    porQue: 'El bloque todavía no se lo ha llevado nadie, y eso ayuda a verlo.',
    termino: 'uso-tras-liberar',
  },
  'uso-mucho-despues': {
    queEs: 'Lo mismo, después de pedir y liberar 400 MB.',
    porQue: 'En esos 400 MB, la cola en la que esperan los bloques liberados se ha tenido que vaciar.',
    termino: 'uso-tras-liberar',
  },
  'libera-dos-veces': {
    queEs: 'Dos `free` seguidos con el mismo puntero.',
    porQue: 'glibc también lo ve sin ayuda. El detector añade en qué línea fue el primero.',
    termino: 'doble-liberacion',
  },
  'uso-tras-volver': {
    queEs: 'Escribir en una variable local de una función que ya ha vuelto.',
    porQue: 'La pila sigue siendo del programa. Lo que ha terminado es la variable.',
    termino: 'puntero-colgante',
  },
  'lee-sin-escribir': {
    queEs: 'Decidir un `if` con lo que hubiera en un bloque recién pedido.',
    porQue: 'El sitio es bueno y el momento también. Falta que alguien haya puesto un valor.',
  },
  'pierde-un-bloque': {
    queEs: 'Pisar el único puntero que llevaba a un bloque.',
    porQue: 'No hay ningún acceso malo. Solo se puede ver al final, buscando quién apunta a qué.',
  },
  'se-pasa-del-maximo': {
    queEs: 'Sumar 1 al `int` más grande que hay.',
    porQue:
      'No tiene que ver con la memoria. Está para que se vea que los demás detectores no hacen cuentas.',
  },
  carrera: {
    queEs: 'Dos hilos que suman uno a la misma variable sin ponerse de acuerdo.',
    porQue: 'Cada acceso, mirado solo, es correcto.',
  },
  'otro-tipo': {
    queEs: 'Escribir un `float` en una variable que es un `int`.',
    porQue: 'Los bytes son buenos y están vivos. Lo que está mal es el tipo del puntero.',
  },
  'misma-direccion': {
    queEs: 'Comparar la dirección de un bloque liberado con la de otro que ha nacido en su sitio.',
    porQue: 'Las dos direcciones son iguales y nadie toca la memoria. El error está en lo que se concluye.',
    termino: 'problema-aba',
  },
};

const piezas: readonly Pieza[] = [
  ...DETECTORES.map(({ id, nombre }): Pieza => ({
    id,
    padre: null,
    nombre,
    categoria: 'implementacion',
    ...DE_LOS_DETECTORES[id],
  })),
  ...ERRORES.map(({ id, corto }): Pieza => ({
    id,
    padre: null,
    nombre: `${corto.charAt(0).toUpperCase()}${corto.slice(1)}`,
    categoria: 'observacion',
    ...DE_LOS_ERRORES[id],
  })),
];

/** Los errores que se parecen, y lo que cambia de uno a otro para que un detector deje de verlo. */
const PARIENTES: readonly Relacion[] = [
  {
    tipo: 'transforma',
    desde: 'fuera-del-bloque',
    hacia: 'fuera-y-muy-lejos',
    explicacion: 'Con un índice mayor, el mismo error pasa por encima de la zona roja.',
  },
  {
    tipo: 'equivale',
    desde: 'fuera-del-campo',
    hacia: 'fuera-del-bloque',
    explicacion: 'La línea que falla puede ser la misma. Cambia si detrás hay una zona roja u otro miembro.',
  },
  {
    tipo: 'transforma',
    desde: 'uso-tras-liberar',
    hacia: 'uso-mucho-despues',
    explicacion: 'Basta con que entre los dos pase bastante memoria.',
  },
  {
    tipo: 'equivale',
    desde: 'uso-tras-volver',
    hacia: 'uso-tras-liberar',
    explicacion: 'Un puntero a algo que ya terminó, en la pila en lugar del montón.',
  },
  {
    tipo: 'equivale',
    desde: 'misma-direccion',
    hacia: 'uso-mucho-despues',
    explicacion: 'Las dos parten de una dirección guardada de más. Aquí solo se compara.',
  },
];

const VISTAS: readonly Relacion[] = ERRORES.flatMap(({ id: hacia }) =>
  DETECTORES.flatMap(({ id: desde }): readonly Relacion[] => {
    const explicacion = VISTOS[hacia][desde];
    return explicacion === undefined ? [] : [{ tipo: 'describe', desde, hacia, explicacion }];
  }),
);

const lamina: Lamina = {
  id: 'lam-que-ve-cada-detector',
  titulo: 'Catorce errores y seis detectores',
  pregunta: 'Si pones los seis, ¿qué errores siguen pasando?',
  omite: [
    'Cada error es un solo programa, el más corto que lo provoca. Con otro, un detector puede ver lo que aquí se le escapa, o al revés.',
    'Todo está compilado con `-O0`. Al optimizar, varios de estos errores desaparecen del ejecutable.',
    'Los seis no se pueden poner a la vez en un mismo ejecutable. Las hojas en fila son seis ejecuciones distintas.',
  ],
  fuentes: [
    { recurso: '04-especificacion-2025-clang-asan', lugar: '«Introduction»' },
    { recurso: '04-especificacion-2025-valgrind-mc-manual', lugar: '§4.2' },
  ],
  piezas,
  relaciones: [...VISTAS, ...PARIENTES],
  recorridos: [
    {
      id: 'los-que-pasan',
      titulo: 'Los que no ve nadie',
      pasos: [
        { pieza: 'fuera-y-muy-lejos', texto: 'Cae en memoria buena, la de otro.' },
        { pieza: 'fuera-del-campo', texto: 'No llega a salir de su `struct`.' },
        { pieza: 'misma-direccion', texto: 'Ni siquiera toca la memoria.' },
      ],
    },
    {
      id: 'los-de-uno-solo',
      titulo: 'Los que dependen de una sola hoja',
      pasos: [
        { pieza: 'uso-mucho-despues', texto: 'Si quitas Memcheck, pasa.' },
        { pieza: 'uso-tras-volver', texto: 'Si quitas ASan, pasa.' },
        { pieza: 'se-pasa-del-maximo', texto: 'Si quitas UBSan, pasa.' },
        { pieza: 'carrera', texto: 'Si quitas TSan, pasa.' },
        { pieza: 'otro-tipo', texto: 'Si quitas TypeSanitizer, pasa. Con GCC no lo tienes.' },
      ],
    },
  ],
};

export default lamina;
