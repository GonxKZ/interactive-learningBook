import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const fichaDeReemplazo: FichaDeMesa = {
  id: 'lab03/reemplazo',
  titulo: 'Qué página sale cuando no cabe todo',
  resumen:
    'Unos procesos piden páginas, la memoria solo tiene marcos para unas pocas y una política decide cuál sale cada vez que falta una.',
  representa: [
    'FIFO, LRU, la óptima, el azar y el reloj eligen víctima como los describe OSTEP en su capítulo 22. Con su cadena de ejemplo, la óptima, FIFO y LRU repiten las figuras 22.1, 22.2 y 22.5 petición a petición.',
    'El reloj con bit de modificada prefiere las páginas limpias: en una vuelta busca una que ni se haya usado ni esté sucia, sin tocar nada, y en la siguiente acepta una sucia y apaga a su paso los bits de uso.',
    'Una página sucia se escribe en el disco antes de dejar su marco; una limpia sale sin escribir nada, porque el disco ya tiene una copia igual.',
    'El conjunto de trabajo es el de Denning: las páginas distintas de las últimas peticiones de cada proceso, contadas en su propio tiempo, que no corre mientras piden los demás.',
    'Con varios procesos, todos comparten los marcos y la política elige entre las páginas de cualquiera de ellos.',
    'La primera vez que se usa una página de memoria recién pedida, el sistema operativo llena un marco de ceros sin tocar el disco.',
  ],
  omite: [
    'Los tiempos son los del ejemplo de OSTEP: 100 ns por acceso a memoria y 10 ms por página leída o escrita en el disco. No son medidas de ninguna máquina.',
    'Mientras se espera al disco no avanza nadie. En un sistema real el proceso que espera queda bloqueado y otro aprovecha el procesador, así que, hasta que la memoria se llena, tener más procesos aprovecha mejor la máquina.',
    'Elegir qué página sale y mover la manecilla no cuestan tiempo.',
    'Cada fallo trae una sola página. Linux lee del espacio de intercambio varias páginas seguidas de una vez, ocho con el valor por omisión de `page-cluster`, así que en una máquina real hay menos fallos que páginas leídas.',
    'Ningún sistema de uso general implementa LRU exacto ni la óptima: se quedan con aproximaciones como el reloj.',
    'Con el conjunto de trabajo, si no queda ningún marco libre sale la página que lleva más tiempo sin usarse. Denning propone no dejar correr un proceso cuyo conjunto de trabajo no cabe; aquí eso lo decide el lector al suspender procesos, o la escena al limitar cuántos piden a la vez.',
    'Una página llena de ceros ocupa su marco desde la primera petición, aunque solo se lea.',
  ],
  fuentes: [
    { recurso: '03-libro-2023-ostep-22-vm-beyondphys-policy', lugar: '§22.1 a §22.11' },
    { recurso: '03-libro-2023-ostep-21-vm-beyondphys', lugar: '§21.3' },
    { recurso: '03-paper-1968-denning-ws-1968', lugar: 'pp. 324, 326, 329 y 332' },
    { recurso: '03-especificacion-2025-kdoc-admin_sysctl_vm', lugar: 'page-cluster' },
  ],
};
