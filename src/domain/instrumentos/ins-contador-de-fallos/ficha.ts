import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'ins-contador-de-fallos',
  titulo: 'Dos procesos, pocas páginas y todos los fallos',
  resumen:
    'Un proceso y su hijo leen y escriben en una región de cuatro páginas. En cada acceso se ve qué cambia en la tabla de cada uno, cuántos usan cada marco y cuántos fallos y copias ha habido.',
  representa: [
    'La primera lectura de una página, que lleva al marco de ceros sin permiso para escribir, y la primera escritura, que estrena un marco.',
    'El `fork` de Linux: tablas iguales, el permiso de escribir quitado en las dos y una cuenta de cuántas entradas usan cada marco.',
    'La copia en el momento de escribir, y el caso en el que ya no queda nadie más y basta con devolver el permiso.',
    'Que el hijo, al acabar, suelta sus marcos sin tocar la tabla del padre. `exec` hace lo mismo con la memoria de antes.',
  ],
  omite: [
    'No hay TLB. En una máquina de verdad, quitar un permiso obliga además a invalidar las traducciones guardadas.',
    'Cada página guarda un solo número. El padre escribe siempre un 1 y el hijo, un 2, para que se vea de quién es lo que hay.',
    'Pone una página en cada fallo. Un núcleo de verdad puede poner varias de una vez, o usar páginas de 2 MiB.',
    'Nunca se acaban los marcos. Hay dos por página, que es lo más que pueden gastar dos procesos.',
    '«Copiar todo al dividirse» no lo hace ningún Linux. Está para comparar.',
    'Si el padre solo ha leído, Linux no copia sus entradas y el hijo falla al leer. Aquí se copian siempre.',
  ],
  fuentes: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§5.1 y §5.3' },
    { recurso: '03-guia_curso-2024-mit-6.1810-cow', lugar: 'introducción' },
    { recurso: '03-especificacion-2025-man-man2_fork', lugar: 'NOTES' },
  ],
};
