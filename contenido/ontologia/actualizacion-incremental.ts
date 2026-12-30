import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'actualizacion-incremental',
  nombre: 'actualización incremental',
  ingles: 'incremental update',
  variantes: ['incremental update', 'barrera de inserción'],
  necesidad:
    'Mientras se marca, el programa cuelga un objeto sin marcar de otro que el recolector ya ha dado por terminado.',
  definicion:
    'Manera de marcar con el programa en marcha en la que este avisa de las referencias que pone. Lo que se pone en un objeto ya mirado se vuelve a mirar.',
  frontera: 'Las variables locales no avisan, así que hay que parar al final y repasarlas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'marcado-tricolor',
      vinculo: 'presupone',
      explicacion: 'Mantiene la regla de que ningún negro apunte a un blanco.',
    },
    {
      termino: 'instantanea-al-inicio',
      vinculo: 'alternativa-a',
      explicacion: 'Vigila lo que se pone. La otra, lo que se quita.',
    },
  ],
  citas: [
    { recurso: '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc', lugar: 'EWD520-4' },
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§3.3.2, p. 21' },
  ],
});
