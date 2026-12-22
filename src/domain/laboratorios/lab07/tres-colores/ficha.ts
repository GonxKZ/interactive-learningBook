import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab07/tres-colores',
  titulo: 'Tres colores',
  resumen:
    'Un recolector busca lo que sigue vivo mientras el programa cambia los punteros, y después decide qué hacer con ello.',
  representa: [
    'El marcado con tres colores de Dijkstra y otros: blanco sin ver, gris visto y pendiente, negro terminado.',
    'El programa y el recolector avanzan a la vez en cualquier orden, y se pueden recorrer todos los órdenes de una escena.',
    'La barrera de inserción pinta de gris el destino de cada puntero nuevo y obliga a leer otra vez las raíces antes de acabar.',
    'La barrera de borrado pinta de gris el destino de cada puntero que se pisa, y lo que nace durante el marcado nace negro.',
    'Barrer deja huecos, compactar junta los objetos sin cambiar su orden y copiar los coloca en el orden en que se llega a ellos.',
    'La recolección joven copia lo que cuelga de las raíces y de las tarjetas sucias, y pasa a la generación vieja lo que cumple la edad.',
    'El tiempo se cuenta en celdas: una por cada celda que se lee y otra por cada celda que se escribe, también para pintar. El trabajo de una barrera se le apunta al programa.',
  ],
  omite: [
    'El programa solo avanza a la vez que el marcado. Barrer, compactar y copiar lo paran entero; ZGC y Shenandoah también mueven objetos sin pararlo, con una barrera en cada lectura.',
    'Hay un solo hilo de programa y uno de recolector. Con varios hilos, además de una barrera hacen falta operaciones atómicas para pintar.',
    'Cada paso ocurre entero: entre escribir un puntero y pintar su destino no se cuela nadie. La primera solución de Dijkstra y los demás también lo daba por hecho; el artículo sigue hasta separar las dos cosas sin perder nada.',
    'La recolección joven solo recoge la generación joven. Cuando la vieja se llena, el programa se queda sin memoria; HotSpot haría entonces una recolección completa.',
    'Usar la cola de grises y buscar sitio en la lista de huecos no se cuenta.',
    'Una celda leída cuesta lo mismo que una escrita, esté o no en la caché. En una máquina, recorrer objetos dispersos puede costar varias veces más que recorrerlos seguidos.',
    'El programa se para al instante. En la JVM cada hilo tiene que llegar antes a un punto seguro, y un bucle sin comprobaciones hace esperar a todos los demás.',
    'La barrera marca la tarjeta de la celda escrita, como la de Wilson. La de Hölzle marca la del principio del objeto, que se calcula antes, y el recolector mira un poco más allá de cada tarjeta sucia.',
    'Cada puntero lleva al principio de un objeto. Un recolector de verdad encuentra también los que apuntan al interior o prohíbe que existan.',
  ],
  fuentes: [
    { recurso: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc', lugar: 'EWD520-1 a EWD520-11' },
    {
      recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques',
      lugar: '§2.2 a §2.4, §3.2 y §3.3',
    },
    { recurso: '09-1984-ungar-generation-scavenging', lugar: '§8' },
    { recurso: '09-1993-holzle-fast-write-barrier-generational-gc', lugar: 'p. 1 y 2' },
  ],
};
