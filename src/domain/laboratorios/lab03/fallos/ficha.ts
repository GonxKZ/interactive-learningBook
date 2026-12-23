import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const fichaDeFallos: FichaDeMesa = {
  id: 'lab03/fallos',
  titulo: 'La primera vez que se toca una página',
  resumen:
    'Un programa pide memoria y recibe direcciones. Los marcos llegan después, uno a uno, cuando el programa usa cada página y el sistema operativo atiende el fallo.',
  representa: [
    'Regiones privadas y compartidas, sin archivo o de un archivo, para leer y escribir o solo para leer, como las que da `mmap`.',
    'De dónde sale cada marco: la página de ceros prestada, un marco nuevo lleno de ceros, una copia, la página del archivo que ya estaba en la memoria o una lectura del disco.',
    'Qué fallos cuenta Linux como menores y cuáles como mayores. Los accesos que acaban en una señal no los cuenta.',
    'En `fork`, el hijo recibe las líneas de la tabla de páginas solo en las regiones donde ya hay páginas propias. Las demás las vuelve a llenar él. Quien escribe primero en una página compartida se lleva la copia, y el último se queda con la original.',
    'Al leer de un archivo, Linux apunta de paso las páginas vecinas que ya están en la memoria, normalmente hasta 16.',
    '`madvise` con MADV_DONTNEED, que devuelve los marcos y conserva las direcciones, y `munmap`, que devuelve las dos cosas.',
    'Lo reservado, lo comprometido, lo residente (Rss) y la parte que le toca a cada proceso de lo compartido (Pss).',
    'Las tres respuestas de Linux a quien pide más memoria de la que hay (vm.overcommit_memory).',
  ],
  omite: [
    'La lectura por adelantado. Cuando un programa recorre un archivo, Linux lee del disco más páginas de las que hacen falta y se ahorra muchos fallos mayores. Aquí se lee una cada vez.',
    'Si el archivo se leyó seguido, Linux puede tenerlo en trozos mayores y apuntar más de 16 páginas de una vez.',
    'Un fallo menor también puede esperar al disco, si la página ya venía de camino porque la había pedido otro. Aquí solo esperan los mayores.',
    'Un programa puede atender SIGSEGV o SIGBUS y seguir. Aquí la señal lo termina siempre.',
    'El espacio de intercambio. Con él, las páginas sin archivo pueden ir al disco y volver, y también dan fallos mayores. Aquí, cuando no queda nada que soltar, termina un proceso.',
    'Quitarle un marco a quien lo está usando. Linux lo hace cuando falta sitio, y se ve en la mesa de reemplazo. Aquí solo se sueltan las páginas de archivos que no usa nadie.',
    'Las páginas enormes. Con ellas, un solo fallo puede poner 2 MiB.',
    'Los marcos que gastan las propias tablas de páginas. Los cuenta el instrumento de «Traducir una dirección a mano».',
    'En el modo que no promete de más, el límite de Linux es una parte de la RAM, la mitad si nadie lo cambia, más el espacio de intercambio. Aquí es la RAM entera.',
    'Linux escribe en el disco las páginas cambiadas cada pocos segundos. Aquí, solo cuando hace falta su marco.',
    'La elección de a quién terminar. Linux cuenta también las tablas de páginas y lo que haya en el espacio de intercambio, y el administrador puede proteger a un proceso. Aquí solo cuentan las páginas que tiene en la memoria.',
  ],
  fuentes: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§5.1 a §5.5' },
    { recurso: '03-libro-2023-ostep-21-vm-beyondphys', lugar: '§21.3 a §21.5' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.7 y §7.15, «Event 14»' },
    { recurso: '03-especificacion-2025-man-man2_mmap', lugar: 'DESCRIPTION' },
    { recurso: '03-especificacion-2025-man-man2_madvise', lugar: 'MADV_DONTNEED' },
    { recurso: '03-especificacion-2025-man-man2_getrusage', lugar: 'ru_minflt y ru_majflt' },
    { recurso: '03-especificacion-2025-man-man5_proc_pid_smaps', lugar: 'Rss y Pss' },
    { recurso: '03-especificacion-2025-kdoc-mm_overcommit_accounting', lugar: 'introducción' },
  ],
};
