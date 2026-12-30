import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'decrease-key',
  nombre: 'bajar la clave',
  ingles: 'decrease-key',
  variantes: ['decrease-key', 'decreaseKey', 'decreasekey', 'baja la clave', 'bajarle la clave'],
  necesidad:
    'Un elemento que ya está en la cola se vuelve más urgente. Un viaje por una ciudad encuentra un camino más corto a una esquina que ya tenía apuntada.',
  definicion:
    'Operación de una [[cola-de-prioridad|cola de prioridad]] que pone una clave menor a un elemento que ya está dentro. En un montículo se cambia y se sube hasta su sitio, y para eso hay que saber en qué casilla está.',
  frontera:
    'Solo baja. Si la clave sube, el elemento tiene que ir hacia abajo, y es otra operación. `std::priority_queue` no la tiene, y en su lugar se suele meter el elemento otra vez y tirar el viejo cuando salga.',
  falsosAmigos: [
    {
      palabra: 'decremento',
      idioma: 'es',
      aclaracion: 'Restar uno. Aquí la clave nueva puede ser cualquiera que sea menor.',
    },
  ],
  lenguajes: null,
  vecinos: [{ termino: 'cola-de-prioridad', vinculo: 'parte-de', explicacion: 'No todas la ofrecen.' }],
  citas: [
    { recurso: 'stanford-cs166-2014-fib', lugar: 'p. 18' },
    { recurso: 'dpv-2006-ch04', lugar: 'p. 126' },
  ],
});
