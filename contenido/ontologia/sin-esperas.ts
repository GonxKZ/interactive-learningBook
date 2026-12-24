import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sin-esperas',
  nombre: 'sin esperas',
  ingles: 'wait-free',
  variantes: ['wait-free'],
  necesidad:
    'Con un cerrojo, un hilo que se para en mal momento deja parados a los demás. A veces hace falta poder asegurar que cada uno acabará lo suyo hagan lo que hagan los otros.',
  definicion:
    'Garantía de una estructura compartida en la que cada hilo que empieza una operación la acaba en un número finito de pasos suyos, vayan como vayan los demás.',
  frontera:
    'Habla de pasos y no de tiempo. Si el sistema saca al hilo de su núcleo, tardará lo que tarde en volver. Tampoco dice que sea rápida.',
  falsosAmigos: [
    {
      palabra: 'wait',
      idioma: 'en',
      aclaracion:
        'No quiere decir que el hilo no duerma nunca. Quiere decir que ningún paso suyo depende de que otro dé el suyo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sin-cerrojos',
      vinculo: 'se-distingue-de',
      explicacion: 'En las sin cerrojos siempre acaba alguno, y puede haber uno que no acabe nunca.',
    },
    {
      termino: 'inanicion',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que esta garantía hace imposible.',
    },
  ],
  citas: [
    { recurso: 'herlihy-1991-wait-free', lugar: 'p. 1' },
    { recurso: 'herlihy-2003-obstruction-free', lugar: 'p. 1' },
  ],
});
