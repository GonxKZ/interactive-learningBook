import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const fichaDeTraduccion: FichaDeMesa = {
  id: 'lab03/traduccion',
  titulo: 'De una dirección a un marco',
  resumen:
    'Un programa usa una dirección. El procesador la parte en trozos, lee una línea de cada tabla y averigua en qué sitio de la RAM está. Lo que averigua lo recuerda en la TLB.',
  representa: [
    'Cada línea de las tablas son sus 64 bits de verdad, y se leen como los lee cada procesador: x86-64 con cuatro y con cinco niveles, RISC-V con Sv39 y AArch64 con páginas de 4 KiB.',
    'Páginas de 4 KiB, 2 MiB y 1 GiB. Con las grandes el recorrido acaba antes.',
    'En x86-64, los permisos de todas las tablas del camino se suman: basta con que una lo prohíba. En Sv39 y en AArch64 decide la última línea.',
    'La excepción que recibe el sistema operativo: #GP o #PF con su código de error en x86-64, scause en Sv39, la clase de fallo y su nivel en AArch64.',
    'Qué bits de acceso y de modificada enciende el procesador. En x86-64 se ha copiado lo que hace un Zen 4: enciende el de acceso en las líneas intermedias aunque el recorrido acabe en fallo, y en la última solo si el acceso se permite. También da por mala una línea de la PML4 con el bit 8 encendido, que Intel ignora.',
    'Una TLB pequeña, una grande y una caché de líneas intermedias en cada núcleo, con el número de proceso (PCID o ASID) o sin él.',
    'Al quitar una página, el orden real: borrar la línea, borrar la propia TLB, avisar a los demás núcleos, esperar a que contesten y soltar el marco.',
  ],
  omite: [
    'Los tamaños de la TLB son de juguete, para que se llene a la vista. La de datos de un Zen 4 tiene 72 entradas en el primer nivel y 3072 en el segundo.',
    'Al llenarse, se olvida la entrada que lleva más tiempo sin usarse, y cualquier página cabe en cualquier hueco. La TLB grande de verdad se divide en conjuntos, y los fabricantes no publican a quién echan.',
    'Un procesador real adelanta trabajo: recorre las tablas de direcciones que quizá no use y recuerda varias páginas seguidas en una sola entrada. Aquí solo se busca lo que se pide.',
    'Las líneas de las tablas pasan por las cachés como cualquier otro dato, así que leerlas no siempre cuesta un viaje a la RAM.',
    'Las claves de protección, la traducción anidada de las máquinas virtuales y el aislamiento de las tablas del sistema operativo frente a Meltdown.',
    'En AArch64, los límites que pueden poner las tablas intermedias, la protección que impide al sistema operativo leer páginas de los programas y la regla que impide al sistema operativo ejecutar lo que un programa puede escribir.',
    'En Sv39, el procesador enciende él mismo los bits de acceso y de modificada. La especificación también permite que salte una excepción y los encienda el sistema operativo.',
    'Si el núcleo recuerda menos permisos de los que hay ahora en las tablas, aquí salta la excepción, como permite Intel. Un Zen 4 vuelve a leer las tablas y sigue.',
    'La TLB es la misma para los datos y para las instrucciones. En un Zen 4 son dos, y lo que aprende una no lo sabe la otra.',
    'Con PCID, escribir en CR3 borra también lo que se recordaba del proceso que llega, a no ser que se encienda el bit 63 del valor. Aquí se enciende siempre.',
    'En AArch64 los avisos van también por interrupción. Uno de verdad puede usar `TLBI` con el sufijo `IS`, que llega a los demás núcleos sin interrumpirlos.',
  ],
  fuentes: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.5 a §5.10' },
    { recurso: '03-especificacion-2021-riscv-priv', lugar: '§4.3 y §4.4' },
    { recurso: '03-especificacion-2019-arm-mmu-guide-2020', lugar: '§2 a §4, §7, §8 y §10' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.7' },
    { recurso: '03-paper-2010-barr-pwc-2010', lugar: '§3' },
    { recurso: '03-paper-2013-clements-radixvm-2013', lugar: '§3.3' },
    { recurso: '03-especificacion-2025-kdoc-x86_64_5level_paging', lugar: '§30.3.1' },
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§2.5' },
    { recurso: '03-libro-2023-ostep-19-vm-tlbs', lugar: '§19.1 a §19.5' },
  ],
};
