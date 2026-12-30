import type { Relacion } from '#dominio/anatomia/relacion.ts';
import { en } from './fuentes.ts';

export const relaciones: readonly Relacion[] = [
  {
    tipo: 'describe',
    desde: 'nucleo/zonas',
    hacia: 'programa',
    explicacion: 'Una zona por cada trozo del archivo, con sus permisos y el sitio del archivo del que sale.',
    cita: en('maps', '«DESCRIPTION»'),
  },
  {
    tipo: 'describe',
    desde: 'nucleo/zonas',
    hacia: 'monton',
    explicacion: 'Una sola zona, que se alarga cada vez que el asignador pide más.',
  },
  {
    tipo: 'describe',
    desde: 'nucleo/zonas',
    hacia: 'zona-de-mmap',
    explicacion:
      'Una zona por cada cosa que se ha pedido. Las que están juntas y tienen los mismos permisos se unen.',
  },
  {
    tipo: 'describe',
    desde: 'nucleo/zonas',
    hacia: 'pila',
    explicacion: 'Está marcada como pila, y por eso el núcleo la agranda cuando se toca justo debajo.',
    cita: en('vma', '«Virtual Memory Areas»'),
  },
  {
    tipo: 'alimenta',
    desde: 'nucleo/zonas',
    hacia: 'nucleo/tablas',
    explicacion:
      'Cuando se toca una página por primera vez, la zona dice qué hay que traer y la tabla se queda con el resultado.',
  },
  {
    tipo: 'traduce',
    desde: 'nucleo/tablas',
    hacia: 'programa/codigo',
    explicacion:
      'Cada instrucción que se busca lleva una dirección de estas, y las tablas dicen en qué página física está.',
  },
  {
    tipo: 'invalida',
    desde: 'no-canonicas',
    hacia: 'nucleo/tablas',
    explicacion: 'Una dirección que no existe se rechaza antes de mirar las tablas.',
  },
  {
    tipo: 'protege',
    desde: 'guarda-final',
    hacia: 'no-canonicas',
    explicacion: 'Impide que una instrucción empiece en el lado bueno y acabe en el que no existe.',
  },
  {
    tipo: 'protege',
    desde: 'pagina-nula',
    hacia: 'programa',
    explicacion: 'Un puntero sin rellenar cae aquí y el error sale a la luz antes de estropear nada.',
    cita: en('sysctl', 'mmap_min_addr'),
  },
  {
    tipo: 'apunta',
    desde: 'programa/cabeceras',
    hacia: 'zona-de-mmap/enlazador',
    explicacion: 'Llevan escrito el nombre del enlazador que hay que cargar.',
    cita: en('elf', '«Program header (Phdr)», PT_INTERP'),
  },
  {
    tipo: 'describe',
    desde: 'programa/cabeceras',
    hacia: 'programa/variables-a-cero',
    explicacion: 'Dicen que un trozo ocupa en memoria más que en el archivo. La diferencia son los ceros.',
    cita: en('elf', '«Program header (Phdr)»'),
  },
  {
    tipo: 'alimenta',
    desde: 'pila/arranque',
    hacia: 'zona-de-mmap/enlazador',
    explicacion:
      'El enlazador lee la lista de avisos al empezar. Ahí pone dónde han quedado las cabeceras del programa.',
    cita: en('abi', '§3.4.3, p. 37'),
  },
  {
    tipo: 'posee',
    desde: 'zona-de-mmap/enlazador',
    hacia: 'zona-de-mmap/libc',
    explicacion: 'La busca en el disco, la pone en memoria con `mmap` y anota dónde está cada función.',
  },
  {
    tipo: 'alimenta',
    desde: 'zona-de-mmap/enlazador',
    hacia: 'programa/direcciones-de-fuera',
    explicacion:
      'Escribe en la tabla la dirección de cada función, y después le quita el permiso de escritura.',
    cita: en('dso', '§2.6, p. 32'),
  },
  {
    tipo: 'necesita',
    desde: 'programa/codigo',
    hacia: 'programa/direcciones-de-fuera',
    explicacion: 'Cada llamada a una biblioteca salta a la dirección que haya en su casilla.',
    cita: en('dso', '§1.5.5, p. 11'),
  },
  {
    tipo: 'apunta',
    desde: 'programa/direcciones-de-fuera',
    hacia: 'zona-de-mmap/libc/codigo',
    explicacion: 'En esta ejecución, la casilla de `printf` lleva a la dirección 0x7de4d4064080.',
  },
  {
    tipo: 'alimenta',
    desde: 'programa/constantes',
    hacia: 'programa/codigo',
    explicacion: 'El texto de cada `printf` se lee de aquí, por su dirección.',
  },
  {
    tipo: 'precede',
    desde: 'programa/variables',
    hacia: 'programa/variables-a-cero',
    explicacion:
      'Van seguidas a propósito. Así el trozo del archivo acaba donde empiezan los ceros, y basta con alargarlo.',
  },
  {
    tipo: 'posee',
    desde: 'zona-de-mmap/libc/datos',
    hacia: 'monton',
    explicacion: 'Aquí está apuntado qué bloques del montón están libres y dónde empieza lo que queda.',
  },
  {
    tipo: 'transforma',
    desde: 'monton/por-repartir',
    hacia: 'monton/bloque',
    explicacion: 'De la punta se corta un trozo a la medida, y la punta empieza un poco más arriba.',
  },
  {
    tipo: 'equivale',
    desde: 'zona-de-mmap/arena',
    hacia: 'monton',
    explicacion: 'Hace lo mismo para otro hilo. Cambia de dónde sale: `mmap` en vez de `brk`.',
    cita: en('malloc', '«NOTES»'),
  },
  {
    tipo: 'compite',
    desde: 'zona-de-mmap/reserva-grande',
    hacia: 'monton',
    explicacion:
      'Cuando en el montón no queda sitio, decide el tamaño. Por debajo de 128 KiB se agranda el montón. Desde ahí se pide una zona aparte.',
    cita: en('mallopt', 'M_MMAP_THRESHOLD'),
  },
  {
    tipo: 'precede',
    desde: 'pila/arranque',
    hacia: 'pila/marcos',
    explicacion: 'Está ya puesto cuando empieza la primera función, y los marcos se apilan debajo.',
    cita: en('abi', '§3.4.1, figura 3.9, p. 36'),
  },
  {
    tipo: 'apunta',
    desde: 'pila/marcos',
    hacia: 'programa/codigo',
    explicacion: 'Cada marco guarda la dirección de la instrucción por la que hay que seguir al volver.',
    cita: en('abi', '§3.2.2, figura 3.3, p. 22'),
  },
  {
    tipo: 'equivale',
    desde: 'zona-de-mmap/pila-del-hilo',
    hacia: 'pila',
    explicacion:
      'Sirve para lo mismo. La del hilo principal crece según hace falta y esta tiene un tamaño fijo desde el principio.',
  },
  {
    tipo: 'protege',
    desde: 'zona-de-mmap/pila-del-hilo/guarda',
    hacia: 'zona-de-mmap/arena',
    explicacion: 'Debajo de una pila puede haber otra cosa. La guarda detiene a la que se desborda.',
  },
  {
    tipo: 'equivale',
    desde: 'zona-de-mmap/variables-del-hilo',
    hacia: 'zona-de-mmap/pila-del-hilo',
    explicacion:
      'El otro hilo tiene las suyas en lo más alto de su pila. El principal, que ya tenía pila, las lleva aparte.',
    cita: en('tls', '§3.4.6'),
  },
  {
    tipo: 'alimenta',
    desde: 'zona-de-mmap/hora',
    hacia: 'zona-de-mmap/vdso',
    explicacion:
      'Las funciones leen de aquí el último instante que apuntó el núcleo y le suman lo que ha pasado desde entonces.',
    cita: en('vdso', '«Example background»'),
  },
  {
    tipo: 'alimenta',
    desde: 'nucleo/codigo',
    hacia: 'zona-de-mmap/hora',
    explicacion: 'El núcleo actualiza estas páginas por su lado, y todos los procesos ven el cambio.',
  },
  {
    tipo: 'controla',
    desde: 'zona-de-mmap/libc/codigo',
    hacia: 'nucleo/codigo',
    explicacion: 'La biblioteca ejecuta `syscall`, y el procesador pasa a ejecutar el código del núcleo.',
  },
  {
    tipo: 'equivale',
    desde: 'nucleo/vsyscall',
    hacia: 'zona-de-mmap/vdso',
    explicacion:
      'Las dos sirven para preguntar la hora sin entrar en el núcleo. La nueva cae en un sitio distinto en cada ejecución, para que quien ataca no sepa dónde está. La vieja no se mueve nunca.',
    cita: en('vdso', '«Finding the vDSO»'),
  },
  {
    tipo: 'posee',
    desde: 'nucleo/codigo',
    hacia: 'nucleo/toda-la-memoria',
    explicacion: 'Por ahí llega a cualquier página física, también a las de los procesos.',
    cita: en('mapa', '§30.2.1'),
  },
  {
    tipo: 'describe',
    desde: 'nucleo/una-ficha-por-pagina',
    hacia: 'nucleo/toda-la-memoria',
    explicacion: 'Una ficha por cada página que se ve allí, en el mismo orden.',
    cita: en('mapa', '§30.2.1'),
  },
  {
    tipo: 'alimenta',
    desde: 'nucleo/tablas',
    hacia: 'nucleo/vmalloc',
    explicacion: 'Páginas físicas sueltas parecen seguidas porque las tablas las ponen una detrás de otra.',
  },
  {
    tipo: 'controla',
    desde: 'nucleo/codigo',
    hacia: 'nucleo/modulos',
    explicacion: 'Se llaman unos a otros con saltos cortos, y por eso van a menos de 2 GiB.',
    cita: en('mapa', '§30.2.1'),
  },
];
