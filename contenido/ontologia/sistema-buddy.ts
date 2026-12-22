import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sistema-buddy',
  nombre: 'sistema buddy',
  ingles: 'buddy system',
  variantes: ['buddy allocator', 'buddy system', 'asignador buddy'],
  necesidad:
    'Para volver a juntar los huecos hay que saber si el vecino está libre. Anotarlo junto a cada bloque gasta memoria y obliga a escribir en ella, algo que un asignador de páginas no quiere hacer.',
  definicion:
    'Asignador que solo reparte bloques cuyo tamaño es una potencia de dos. Parte un bloque en dos mitades iguales, que son pareja, y las vuelve a juntar cuando las dos están libres. La dirección de la pareja se obtiene cambiando un bit de la del bloque.',
  frontera:
    'Dos huecos pegados del mismo tamaño solo se juntan si nacieron del mismo corte. Y una petición que pase por poco de una potencia de dos ocupa casi el doble de lo que pide.',
  falsosAmigos: [
    {
      palabra: 'buddy',
      idioma: 'en',
      aclaracion:
        'Es «compañero». Cada bloque tiene uno solo de su mismo tamaño, y que otro bloque esté pegado a él no lo convierte en su compañero.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'asignador',
      vinculo: 'es-un',
      explicacion: 'Es un asignador con una sola regla para partir y juntar.',
    },
    {
      termino: 'fragmentacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Combate la externa juntando parejas y paga con la interna, porque redondea cada petición a una potencia de dos.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-17-vm-freespace', lugar: 'pp. 14 y 15' },
    { recurso: '04-paper-1995-wilson-alloc-1995', lugar: '§3.7' },
    { recurso: '03-libro-2004-gorman-understand', lugar: 'cap. 6' },
  ],
});
