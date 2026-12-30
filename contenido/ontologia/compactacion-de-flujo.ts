import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'compactacion-de-flujo',
  nombre: 'compactación',
  ingles: 'stream compaction',
  variantes: ['stream compaction', 'compactar un vector'],
  necesidad:
    'Miles de hilos deciden cada uno si su elemento se queda o se va, y los que se quedan tienen que acabar juntos, sin huecos y sin que dos escriban en el mismo sitio.',
  definicion:
    'Pasar a otro vector solo los elementos que cumplen una condición, seguidos y en el mismo orden. El sitio de cada uno es el número de elegidos que hay delante, y se saca con una suma de prefijos.',
  frontera:
    'Que conserve el orden depende de cómo se numeren los sitios. Repartiéndolos con un contador atómico también quedan juntos, en el orden en que llegue cada hilo.',
  falsosAmigos: [
    {
      palabra: 'compactar',
      idioma: 'es',
      aclaracion:
        'Un recolector de basura también compacta, moviendo los objetos vivos para juntar el hueco libre. Aquí se quitan elementos de un vector.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'suma-de-prefijos-paralela',
      vinculo: 'se-implementa-con',
      explicacion: 'Con un 1 en los que se quedan y un 0 en los demás, el prefijo es el sitio de cada uno.',
    },
  ],
  citas: [{ recurso: '17-2007-harris-sengupta-owens-scan', lugar: '§39.3.1' }],
});
