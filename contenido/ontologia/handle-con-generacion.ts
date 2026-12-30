import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'handle-con-generacion',
  nombre: 'Handle con generación',
  ingles: 'generational handle',
  variantes: [
    'handles con generación',
    'generational handle',
    'generational index',
    'número de generación',
    'handle caducado',
  ],
  necesidad:
    'Los objetos de una tabla se borran y sus lugares se vuelven a usar. Quien guardó el número de lugar de uno borrado encuentra allí a otro, y nada le dice que ha cambiado.',
  definicion:
    '[[handle|Handle]] que lleva dos números, el lugar del objeto en la tabla y cuántas veces se había vaciado ese lugar cuando se creó. La tabla guarda la cuenta de cada lugar y solo da el objeto si coincide con la del handle.',
  frontera:
    'Protege mientras se pase por la tabla. El puntero que devuelve la búsqueda es corriente, y si se guarda puede quedarse viejo. El contador tiene un tamaño fijo y, si da la vuelta, un handle antiguo vuelve a valer.',
  falsosAmigos: [
    {
      palabra: 'generación de un recolector de basura',
      idioma: 'es',
      aclaracion:
        'Ahí las generaciones son grupos de objetos según su edad. Aquí es un contador de cada lugar de la tabla.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'handle',
      vinculo: 'es-un',
      explicacion: 'Es un handle que además sabe si su objeto sigue siendo el mismo.',
    },
    {
      termino: 'uso-tras-liberar',
      vinculo: 'presupone',
      explicacion: 'Preguntar por un objeto borrado da «no está» en vez de otro objeto.',
    },
  ],
  citas: [
    {
      recurso: '04-guia_curso-2018-floooh-handles',
      lugar: 'nota del 28 de noviembre de 2018',
    },
  ],
});
