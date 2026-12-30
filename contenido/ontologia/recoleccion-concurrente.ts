import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'recoleccion-concurrente',
  nombre: 'recolección concurrente',
  ingles: 'concurrent garbage collection',
  variantes: [
    'recolector concurrente',
    'recolectores concurrentes',
    'concurrent garbage collection',
    'concurrent collector',
  ],
  necesidad:
    'Con cien gigas de objetos vivos, recorrerlos con el programa parado son muchos segundos en los que nadie contesta.',
  definicion:
    'Que el recolector marque o mude objetos mientras el programa sigue ejecutándose, con pausas que solo sirven para que los dos se pongan de acuerdo.',
  frontera:
    'No quiere decir que tenga varios hilos, que es ser paralelo, ni que no haya pausas. Las hay, muy cortas.',
  falsosAmigos: [
    {
      palabra: 'concurrente',
      idioma: 'es',
      aclaracion:
        'En una recolección paralela también hay varios hilos a la vez, pero son todos del recolector y el programa está parado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'recoleccion-de-basura',
      vinculo: 'es-un',
      explicacion: 'Hace lo mismo, con el programa en marcha.',
    },
    {
      termino: 'mutador',
      vinculo: 'presupone',
      explicacion: 'Es el nombre del programa cuando se le mira desde el recolector.',
    },
  ],
  citas: [
    { recurso: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc', lugar: 'EWD520-3' },
    { recurso: '09-2018-jep-333-zgc-experimental', lugar: '«Description»' },
  ],
});
