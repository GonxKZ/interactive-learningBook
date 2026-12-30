import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'marcado-tricolor',
  nombre: 'marcado con tres colores',
  ingles: 'tricolor marking',
  variantes: ['marcado tricolor', 'tricolor marking', 'tricolor abstraction'],
  necesidad:
    'Marcar puede quedarse a medias, y al seguir hay que saber qué falta. Con una sola marca no se distingue un objeto visto de uno del que ya se han seguido todas las referencias.',
  definicion:
    'Dar a cada objeto uno de tres colores. Blanco si no se ha llegado a él, gris si se ha llegado y faltan sus vecinos, y negro si ya está todo mirado.',
  frontera:
    'Son palabras para razonar. En la memoria puede haber un bit y una lista aparte, y un objeto es gris porque está en la lista.',
  falsosAmigos: [
    {
      palabra: 'árbol rojinegro',
      idioma: 'es',
      aclaracion:
        'Allí el color equilibra un árbol y dura siempre. Aquí dura lo que un ciclo del recolector.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'marcado-y-barrido',
      vinculo: 'parte-de',
      explicacion: 'Describe la primera de sus dos fases.',
    },
  ],
  citas: [
    { recurso: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc', lugar: 'EWD520-3 y EWD520-4' },
    { recurso: '06-2021-nystrom-crafting-interpreters-26-garbage-collection', lugar: '§26.4.1' },
  ],
});
