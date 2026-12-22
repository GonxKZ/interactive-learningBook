import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-tlb-y-recorrido',
  titulo: 'La TLB y el orden en que se lee',
  resumen:
    'Un bucle lee enteros de un array o de una matriz. En cada lectura se ve si la traducción estaba guardada, cuántas veces hay que ir a la memoria y qué traducción se pierde.',
  representa: [
    'Páginas de 4096 bytes con 1024 enteros cada una, y la página en la que cae cada elemento según el orden del bucle.',
    'Una TLB en la que cualquier página puede ocupar cualquier hueco, con dos maneras de elegir a quién se echa: la que lleva más tiempo sin usarse o una al azar.',
    'El recorrido de cuatro niveles que hace falta en cada fallo, contado en lecturas de memoria.',
    'Lo que ocurre al vaciarla entera, como en un cambio de proceso sin identificadores, y al invalidar una sola página.',
  ],
  omite: [
    'No hay TLB de segundo nivel ni caché de los niveles de arriba. En una máquina de verdad, muchos de estos fallos cuestan una lectura y no cuatro.',
    'Cuenta lecturas y no nanosegundos. No dice si cada una llega de la L1 o de la RAM, que cambia el tiempo cien veces.',
    'Las TLB del instrumento tienen pocos huecos para que se vean todos. La de datos de primer nivel de Zen 4 tiene 72.',
    'Los números de marco son inventados. Lo que importa es que no guardan ningún orden.',
  ],
  fuentes: [
    { recurso: '03-libro-2023-ostep-19-vm-tlbs', lugar: '§19.1, §19.2 y §19.6' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.7' },
  ],
};
