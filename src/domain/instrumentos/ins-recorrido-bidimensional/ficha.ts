import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-recorrido-bidimensional',
  titulo: 'Un recorrido dentro de otro',
  resumen:
    'Una dirección de un programa que corre en una máquina virtual se traduce entrada a entrada, con las tablas del invitado y las del hipervisor. Se ve cuántas lecturas hacen falta, para qué es cada una y cuáles se ahorran si el procesador recuerda parte del camino.',
  representa: [
    'Que cada dirección que da el invitado, también la de sus propias tablas, se traduce con las tablas del hipervisor.',
    'El orden de las lecturas y su número, con los niveles que se elijan a cada lado.',
    'Dos cosas que un procesador puede recordar de una página a otra: en qué marco está una página «física» y dónde está una tabla del invitado.',
  ],
  omite: [
    'Cuenta lecturas y no nanosegundos. Casi todas estas entradas suelen estar en la caché de datos, y entonces cada una cuesta unos pocos ciclos.',
    'No está la TLB, que guarda la traducción completa. Aquí se cuenta lo que pasa cuando falla.',
    'Un procesador puede recordar también entradas de los niveles de arriba de las tablas del hipervisor. Aquí o se recuerda la traducción entera de una página «física» o nada.',
    'Lo que se guarda no se echa nunca. En el procesador hay sitio para unas decenas.',
    'Los números de página «física» y de marco son inventados. Lo que importa es que no guardan ningún orden.',
  ],
  fuentes: [
    { recurso: '03-especificacion-2017-intel-5level-wp', lugar: '§1.3, pág. 14' },
    { recurso: '03-paper-2010-barr-pwc-2010', lugar: '§8' },
  ],
};
