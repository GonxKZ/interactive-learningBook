import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pagina-con-ranuras',
  nombre: 'página con ranuras',
  ingles: 'slotted page',
  variantes: [],
  necesidad:
    'En una página hay registros de tamaños distintos, y al borrar uno queda un hueco. Moverlos para juntar los huecos rompería a quien tuviera apuntado dónde estaba cada uno.',
  definicion:
    'Forma de repartir una página de una base de datos. Al principio va una lista de ranuras, y cada una dice en qué byte empieza un registro. Los registros se colocan desde el final, y lo que queda en medio está libre.',
  frontera:
    'La ranura no lleva el registro dentro, solo dice dónde está. Un registro que no cabe en la página necesita otra cosa, como un número de otra página donde sigue.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pagina',
      vinculo: 'se-distingue-de',
      explicacion:
        'La página del sistema es el trozo de memoria que traduce el procesador. Esta es la que lee y escribe la base de datos, y puede medir otra cosa.',
    },
    {
      termino: 'puntero',
      vinculo: 'alternativa-a',
      explicacion:
        'Un puntero dice una dirección y deja de valer si se mueve lo que hay en ella. La ranura se queda quieta y se cambia lo que dice.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_03_database_storage_notes', lugar: 'p. 4' },
    { recurso: 'sqlite-2024-documentacion-3-46-1', lugar: '`fileformat2.html`, §1.6' },
  ],
});
