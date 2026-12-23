import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cola-de-dos-extremos',
  nombre: 'cola de dos extremos',
  ingles: 'deque',
  variantes: ['colas de dos extremos', 'deque'],
  necesidad:
    'Una pila solo deja tocar lo último que se guardó, y una cola solo deja sacar lo primero. A veces hacen falta las dos cosas en el mismo sitio.',
  definicion:
    'Una fila en la que se puede meter y sacar por las dos puntas. La que se usa para robar trabajo tiene repartidas las puntas, una es del dueño y por la otra solo se puede sacar.',
  frontera:
    'No deja llegar al medio. Tampoco dice cómo está guardada. Puede ser un array que da la vuelta o una lista de trozos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pila',
      vinculo: 'se-distingue-de',
      explicacion: 'En la pila todo entra y sale por la misma punta.',
    },
  ],
  citas: [{ recurso: 'chase-lev-2005-work-stealing', lugar: '§1, p. 1, nota 1' }],
});
