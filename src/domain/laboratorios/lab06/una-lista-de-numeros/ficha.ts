import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab06/una-lista-de-numeros',
  titulo: 'Una lista de números',
  resumen:
    'La misma lista de enteros en C, C++, Java y Rust, byte a byte. Se ve dónde cae cada número, cuánta memoria pide cada lista y cuánta hay que traer para sumarla.',
  representa: [
    'Los bytes de cada lista y de cada número, comparados con programas de verdad compilados con GCC 15.2 y `rustc` 1.98.1 o ejecutados en el JDK 21.',
    'Lo que `malloc` añade a cada trozo en glibc 2.43: ocho bytes delante y un mínimo de 32 en total. Está medido en programas de verdad; la documentación de `dlmalloc`, del que viene, da 24.',
    'En Java, la cabecera de los objetos, las referencias de cuatro bytes y las cajas de −128 a 127, que ya están hechas y se comparten.',
    'Los `Option` de Rust, con marca o sin ella, y el valor con el que se escribe `None`.',
    'Las líneas de caché de 64 bytes que hay que traer para leer los números en el orden de la lista.',
  ],
  omite: [
    'Las direcciones son de ejemplo. El sistema las cambia en cada ejecución.',
    'Las listas piden de una vez todo el sitio que van a necesitar. Si crecieran poco a poco, dejarían por el camino arrays más pequeños.',
    'Se cuentan las líneas que hay que traer y no cuánto se tarda. El procesador adivina los recorridos seguidos y los pide antes de tiempo, y eso favorece todavía más a los números que van en orden.',
    'El recolector de Java mueve los objetos cuando limpia, y las cajas pueden acabar en otro orden que el de su creación.',
    'La JVM puede tener hechas más cajas si se le pide con `-XX:AutoBoxCacheMax`. Por debajo de 127 no se puede bajar.',
    'Las referencias de Java ocupan cuatro bytes con el montón de 8 GB de estas medidas. Con uno de 40 GB ocupan ocho.',
    'La JVM puede ahorrarse una caja si demuestra que nadie más la va a ver. A las de una lista las ve quien vea la lista, así que tendría que ahorrarse las dos cosas.',
    'El valor con el que Rust escribe `None` solo está prometido para unos cuantos tipos, como las referencias. En los demás es una decisión de esta versión de `rustc`.',
  ],
  fuentes: [
    { recurso: '09-2026-jls27', lugar: '§5.1.7, Boxing Conversion' },
    { recurso: '10-2026-the-rust-reference-print', lugar: 'Type layout' },
    { recurso: '10-2026-rustonomicon-print', lugar: 'repr(C)' },
    { recurso: '09-2019-shipilev-quark-23-compressed-references', lugar: '«"Zero-Based" Mode»' },
    { recurso: '04-especificacion-2000-dlmalloc-lea', lugar: 'Boundary Tags' },
  ],
};
