import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ciclo-de-referencias',
  nombre: 'ciclo de referencias',
  ingles: 'reference cycle',
  variantes: [
    'ciclos de referencias',
    'referencias circulares',
    'referencia circular',
    'reference cycle',
    'cyclic garbage',
  ],
  necesidad:
    'Un disco guarda sus canciones y cada canción sabe de qué disco es. Los dos se apuntan, y al soltarlos ninguno se queda con la cuenta a cero.',
  definicion: 'Un grupo de objetos en el que, siguiendo referencias, se vuelve al punto de partida.',
  frontera:
    'Tener ciclos no es un error, y casi cualquier programa los tiene. Dan problemas a quien solo cuenta. A un recolector que sale de las raíces le da igual.',
  falsosAmigos: [
    {
      palabra: 'ciclo del recolector',
      idioma: 'es',
      aclaracion: 'Una pasada entera del recolector, desde que empieza a marcar hasta que ha liberado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'conteo-de-referencias',
      vinculo: 'se-distingue-de',
      explicacion: 'Es el caso que no resuelve.',
    },
    {
      termino: 'estructura-autorreferencial',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa se apunta a sí misma por dentro. Aquí hacen falta referencias entre objetos.',
    },
  ],
  citas: [{ recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.1.1, p. 7' }],
});
