/**
 * De quién es cada región, cómo se llama y en qué se nota. Es lo que hace falta para la escena en la que
 * el mapa llega sin nombres y el lector los pone.
 */
import type { Forma } from './archivos.ts';
import type { Region } from './memoria.ts';

export type Dueno = 'programa' | 'biblioteca' | 'enlazador' | 'hilo' | 'monton' | 'pila' | 'nucleo';

/** En el orden en que se ofrecen. */
export const DUENOS: readonly { readonly id: Dueno; readonly rotulo: string }[] = [
  { id: 'programa', rotulo: 'El ejecutable' },
  { id: 'biblioteca', rotulo: 'La biblioteca de C' },
  { id: 'enlazador', rotulo: 'El enlazador dinámico' },
  { id: 'hilo', rotulo: 'El hilo principal' },
  { id: 'monton', rotulo: 'El montón' },
  { id: 'pila', rotulo: 'La pila' },
  { id: 'nucleo', rotulo: 'El núcleo del sistema operativo' },
];

const PRESTADAS: readonly string[] = ['vvar', 'vvar-reloj', 'vdso'];

export function duenoDe(id: string): Dueno {
  if (id.startsWith('programa')) return 'programa';
  if (id.startsWith('biblioteca')) return 'biblioteca';
  if (id === 'hilo' || id === 'monton' || id === 'pila') return id;
  return id === 'vsyscall' || PRESTADAS.includes(id) ? 'nucleo' : 'enlazador';
}

/** Las regiones que se nombran a la vez: las del mismo archivo, y las tres que Linux pone juntas. */
export function grupoDe({ id, archivo }: Region): string {
  if (archivo !== null) return archivo;
  return PRESTADAS.includes(id) ? 'prestado' : id;
}

export interface Nombre {
  readonly nombre: string;
  readonly explicacion: string;
}

const DE: Readonly<Record<string, string>> = {
  programa: 'del ejecutable',
  biblioteca: 'de la biblioteca de C',
  enlazador: 'del enlazador dinámico',
};

const PARTES: Readonly<Record<string, Nombre>> = {
  '0': {
    nombre: 'Cabeceras',
    explicacion:
      'La cabecera ELF, el índice de segmentos y las listas de símbolos que se consultan al cargar.',
  },
  '1': { nombre: 'Código', explicacion: 'Las instrucciones. Es la única parte que se puede ejecutar.' },
  '2': {
    nombre: 'Constantes',
    explicacion: 'Lo que hay en `.rodata`: los textos entre comillas y los datos que nadie va a cambiar.',
  },
  '3': { nombre: 'Datos', explicacion: 'Las variables con duración estática que empiezan con algún valor.' },
  '3-cerrada': {
    nombre: 'Tablas cerradas',
    explicacion:
      'Las direcciones que se rellenaron al cargar, como las de la GOT. Al terminar perdieron el permiso de escritura.',
  },
  ceros: {
    nombre: 'Ceros',
    explicacion:
      'El trozo de `.bss` que no cabía en la última página de los datos. No está en el archivo, así que es memoria anónima.',
  },
  '0-resto': {
    nombre: 'Reserva',
    explicacion:
      'Lo que queda de la primera llamada, que pidió sitio para todo el archivo. Los segmentos que faltan se pondrán encima.',
  },
};

const SUELTAS: Readonly<Record<string, Nombre>> = {
  trabajo: {
    nombre: 'Memoria de trabajo del enlazador dinámico',
    explicacion:
      'Lo primero que pide. Ahí apunta qué ha cargado y dónde, antes de que exista ningún `malloc`.',
  },
  cache: {
    nombre: 'Lista de bibliotecas',
    explicacion: '`/etc/ld.so.cache` dice en qué carpeta está cada biblioteca. Se consulta y se quita.',
  },
  hilo: {
    nombre: 'Memoria del hilo principal',
    explicacion: 'Aquí apunta el registro `%fs`. Lleva sus variables `thread_local`, y entre ellas `errno`.',
  },
  monton: {
    nombre: 'El montón',
    explicacion: 'La memoria que reparte `malloc`. Crece hacia arriba cada vez que se llama a `brk`.',
  },
  pila: {
    nombre: 'La pila',
    explicacion:
      'Las variables locales y las direcciones de vuelta. Arriba del todo están los argumentos y el entorno.',
  },
  vvar: {
    nombre: 'Datos del reloj',
    explicacion: 'Los pone al día el núcleo del sistema operativo. El programa solo puede leerlos.',
  },
  'vvar-reloj': {
    nombre: 'Datos de relojes virtuales',
    explicacion: 'Las páginas del reloj que solo hacen falta dentro de una máquina virtual.',
  },
  vdso: {
    nombre: 'El vDSO',
    explicacion:
      'Una biblioteca minúscula que presta Linux para preguntar la hora sin hacer una llamada al sistema.',
  },
  vsyscall: {
    nombre: 'La página `vsyscall`',
    explicacion:
      'La forma antigua de hacer lo que ahora hace el vDSO. Está en la misma dirección en todos los procesos.',
  },
};

export function nombreDe(id: string): Nombre {
  const [, archivo = '', parte = ''] = /^(programa|biblioteca|enlazador)-(.+)$/u.exec(id) ?? [];
  const suelta = SUELTAS[id];
  if (suelta !== undefined) return suelta;
  const { nombre, explicacion } = PARTES[parte] ?? {
    nombre: 'Región',
    explicacion: 'Un tramo de direcciones.',
  };
  return { nombre: `${nombre} ${DE[archivo] ?? 'sin nombre'}`, explicacion };
}

export const kib = ({ desde, hasta }: Pick<Region, 'desde' | 'hasta'>): string =>
  `${String((hasta - desde) / 1024)} KiB`;

/** En qué se nota de quién es, con lo que se ve en el mapa. */
export function pistaDe(region: Region): string {
  switch (grupoDe(region)) {
    case 'programa':
      return 'Sale de un archivo y es lo más bajo del mapa. Ahí es donde `execve` pone el ejecutable.';
    case 'biblioteca':
      return region.permisos === 'r-x'
        ? `Son ${kib(region)} de código. Ningún otro archivo de este mapa se le acerca, y además el primer tramo empieza en un múltiplo de 2 MiB.`
        : 'Sale del archivo que tiene el trozo de código más grande del mapa, y que empieza en un múltiplo de 2 MiB.';
    case 'enlazador':
      return 'Sale del archivo que está más arriba. Los huecos se dan de arriba abajo, así que se cargó antes que la biblioteca.';
    case 'biblioteca-ceros':
      return `No sale de ningún archivo y empieza justo donde acaban los datos de \`libc.so.6\`. Son ${kib(region)} de su \`.bss\`.`;
    case 'enlazador-ceros':
      return `Son ${kib(region)} de ceros pegados al final del enlazador dinámico, el resto de su \`.bss\`.`;
    case 'programa-ceros':
      return `Son ${kib(region)} de ceros pegados al final del ejecutable, el resto de su \`.bss\`.`;
    case 'hilo':
      return `Son ${kib(region)} anónimos que quedaron debajo de la lista de bibliotecas, cuando todavía estaba. Los pidió el enlazador dinámico para el hilo principal.`;
    case 'trabajo':
      return `Son ${kib(region)} anónimos pegados por debajo a lo que presta el núcleo del sistema operativo. Se pidieron cuando aún no había nada más.`;
    case 'monton':
      return 'Se puede escribir, no sale de ningún archivo y es lo primero que hay por encima del ejecutable.';
    case 'pila':
      return 'Se puede escribir, no sale de ningún archivo y por encima ya no hay nada del proceso.';
    case 'prestado':
      return 'Son tres seguidas sin archivo detrás. En ninguna se puede escribir, y una se puede ejecutar.';
    default:
      return 'Está lejísimos de todas las demás y solo se puede ejecutar. Esa dirección es la misma en todos los procesos.';
  }
}

const SE_PUEDE_ESCRIBIR = 'rw-';

/** Lo que tienen en común las tres que son memoria corriente: el montón, la pila y la del hilo. */
function noEsMemoriaCorriente(region: Region, donde: string): string | null {
  if (region.archivo !== null) return `${donde} no sale de ningún archivo, y esta región sí.`;
  if (region.permisos !== SE_PUEDE_ESCRIBIR)
    return `En ${minuscula(donde)} hay que poder escribir, y aquí no se puede.`;
  return null;
}

const minuscula = (texto: string): string => texto.charAt(0).toLowerCase() + texto.slice(1);

const MUCHO_MAS_ARRIBA =
  'va en la zona de `mmap`, mucho más arriba que el montón, y esta región está pegada a él.';

function noEsDelPrograma({ archivo }: Region): string {
  return archivo === null
    ? 'El ejecutable sale de un archivo, y esta región no.'
    : 'El ejecutable está por debajo del montón, y este archivo se ha proyectado mucho más arriba.';
}

function noEsDeLaBiblioteca(region: Region): string {
  if (region.archivo === 'programa') return `La biblioteca de C ${MUCHO_MAS_ARRIBA}`;
  if (region.archivo === 'enlazador')
    return 'La biblioteca de C tiene 1632 KiB de código. El archivo de esta región, solo 188 KiB.';
  return 'No sale del archivo de la biblioteca de C ni empieza donde ese acaba.';
}

function noEsDelEnlazador({ id, archivo }: Region): string {
  if (archivo === 'programa') return `El enlazador dinámico ${MUCHO_MAS_ARRIBA}`;
  if (archivo === 'biblioteca')
    return 'El enlazador dinámico ya estaba cargado cuando llegó este archivo, así que está más arriba.';
  if (id === 'biblioteca-ceros') return 'Empieza justo donde acaban los datos de `libc.so.6`.';
  if (id === 'hilo') return 'La pidió el enlazador dinámico, pero no para él. Aquí apunta `%fs`.';
  if (duenoDe(id) === 'nucleo')
    return 'Lo que el enlazador dinámico no puede escribir sale de su archivo, y aquí no hay ningún archivo.';
  return 'La memoria del enlazador dinámico está en la zona de `mmap`, y esta región queda fuera.';
}

function noEsElMonton(region: Region): string {
  const corriente = noEsMemoriaCorriente(region, 'El montón');
  if (corriente !== null) return corriente;
  return region.id === 'programa-ceros'
    ? 'Está pegada al ejecutable y la puso `execve`. El montón viene justo después.'
    : 'El montón es lo primero que hay por encima del ejecutable, y esta región está mucho más arriba.';
}

function noEsDelHilo(region: Region, forma: Forma): string {
  const corriente = noEsMemoriaCorriente(region, 'La memoria del hilo');
  if (corriente !== null) return corriente;
  if (forma !== 'estatico')
    return `La memoria del hilo principal mide 12 KiB, y esta región, ${kib(region)}.`;
  return region.id === 'monton'
    ? 'Casi. En un ejecutable estático la memoria del hilo está al principio del montón, y la región es del montón.'
    : 'En un ejecutable estático la memoria del hilo está dentro de otra región, al principio del montón.';
}

/** Por qué una región no es de quien dice el lector. `null` si lo es. */
export function porQueNo(region: Region, dueno: Dueno, forma: Forma): string | null {
  if (duenoDe(region.id) === dueno) return null;
  if (forma === 'estatico' && (dueno === 'biblioteca' || dueno === 'enlazador'))
    return 'Este ejecutable es estático. No carga ninguna biblioteca ni necesita al enlazador dinámico.';
  switch (dueno) {
    case 'programa':
      return noEsDelPrograma(region);
    case 'biblioteca':
      return noEsDeLaBiblioteca(region);
    case 'enlazador':
      return noEsDelEnlazador(region);
    case 'monton':
      return noEsElMonton(region);
    case 'hilo':
      return noEsDelHilo(region, forma);
    case 'pila':
      return (
        noEsMemoriaCorriente(region, 'La pila') ??
        'La pila es lo último del proceso, y por encima de esta región quedan otras suyas.'
      );
    case 'nucleo':
      return region.archivo === null
        ? 'En lo que presta el núcleo del sistema operativo no se puede escribir, y en esta región sí.'
        : 'Lo que presta el núcleo del sistema operativo no sale de ningún archivo, y esta región sí.';
  }
}
