/**
 * Qué detector vio cada error, copiado de `ejemplos/detectores-de-memoria/matriz`. Una prueba comprueba que es lo
 * mismo que escribió el programa.
 */
export const DETECTORES = [
  { id: 'memcheck', nombre: 'Memcheck' },
  { id: 'asan', nombre: 'ASan' },
  { id: 'ubsan', nombre: 'UBSan' },
  { id: 'msan', nombre: 'MSan' },
  { id: 'tsan', nombre: 'TSan' },
  { id: 'tysan', nombre: 'TySan' },
] as const;
export type Detector = (typeof DETECTORES)[number]['id'];

/** Los errores, en el orden en que los provoca el programa, con lo que se escribe en su tarjeta. */
export const ERRORES = [
  { id: 'fuera-del-bloque', corto: 'fuera del bloque' },
  { id: 'fuera-y-muy-lejos', corto: 'fuera, en otro bloque' },
  { id: 'fuera-en-la-pila', corto: 'fuera, en la pila' },
  { id: 'fuera-del-campo', corto: 'fuera del miembro' },
  { id: 'uso-tras-liberar', corto: 'uso tras liberar' },
  { id: 'uso-mucho-despues', corto: 'uso, 400 MB después' },
  { id: 'libera-dos-veces', corto: 'liberar dos veces' },
  { id: 'uso-tras-volver', corto: 'local que ya no existe' },
  { id: 'lee-sin-escribir', corto: 'leer sin valor' },
  { id: 'pierde-un-bloque', corto: 'bloque perdido' },
  { id: 'se-pasa-del-maximo', corto: 'int que se desborda' },
  { id: 'carrera', corto: 'carrera de datos' },
  { id: 'otro-tipo', corto: 'puntero de otro tipo' },
  { id: 'misma-direccion', corto: 'tomar uno por otro' },
] as const;
export type Fallo = (typeof ERRORES)[number]['id'];

/** Quién avisa de cada uno, y en qué se fija para hacerlo. */
export const VISTOS: Readonly<Record<Fallo, Readonly<Partial<Record<Detector, string>>>>> = {
  'fuera-del-bloque': {
    memcheck: 'Sabe dónde acaba cada bloque, porque los reparte él.',
    asan: 'El byte 24 cae en la zona roja.',
  },
  'fuera-y-muy-lejos': {},
  'fuera-en-la-pila': {
    asan: 'El compilador ha puesto una zona roja detrás del array.',
    ubsan: 'El tamaño del array está en su declaración, y el índice no cabe.',
  },
  'fuera-del-campo': {},
  'uso-tras-liberar': {
    memcheck: 'El bloque está apuntado como liberado.',
    asan: 'Su sombra es `fd` y sigue en cuarentena.',
    tsan: 'Al liberarlo apunta que el bloque ha dejado de existir.',
  },
  'uso-mucho-despues': {
    memcheck:
      'El bloque sigue en su cola, porque para hacer sitio suelta primero los de un millón de bytes o más.',
  },
  'libera-dos-veces': {
    memcheck: 'Su `free` mira si el bloque está vivo.',
    asan: 'Su `free` mira si el bloque está vivo.',
  },
  'uso-tras-volver': {
    asan: 'Guarda las variables de la función en otro sitio y lo marca al volver.',
  },
  'lee-sin-escribir': {
    memcheck: 'Un salto depende de bits a los que nadie ha dado valor.',
    msan: 'Un salto depende de bits a los que nadie ha dado valor.',
  },
  'pierde-un-bloque': {
    memcheck: 'Al terminar busca punteros al bloque y no encuentra ninguno.',
    asan: 'Al terminar busca punteros al bloque y no encuentra ninguno.',
  },
  'se-pasa-del-maximo': { ubsan: 'Sumar con signo está en su lista.' },
  carrera: { tsan: 'Dos hilos escriben y nada obliga a uno a ir antes que el otro.' },
  'otro-tipo': { tysan: 'Recuerda con qué tipo se escribió cada byte.' },
  'misma-direccion': {},
};

export const loVe = (detector: Detector, error: Fallo): boolean => VISTOS[error][detector] !== undefined;
