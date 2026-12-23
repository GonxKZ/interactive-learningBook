import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cerrojo-de-lectores-y-escritores',
  nombre: 'cerrojo de lectores y escritores',
  ingles: 'reader-writer lock',
  variantes: ['cerrojos de lectores y escritores', 'reader-writer lock', 'rwlock', 'shared mutex'],
  necesidad:
    'Una tabla de precios se consulta miles de veces por cada una que cambia. Dos consultas no se molestan, y con un cerrojo corriente una espera a la otra.',
  definicion:
    '[[cerrojo|Cerrojo]] que se puede coger de dos maneras. Para leer lo pueden tener muchos hilos a la vez, y para escribir, uno solo y sin nadie leyendo.',
  frontera:
    'Quien lee también escribe, porque tiene que apuntar que ha entrado y que ha salido. Con lecturas muy cortas, eso cuesta más que lo que se gana leyendo a la vez.',
  falsosAmigos: [
    {
      palabra: 'RCU',
      idioma: 'en',
      aclaracion:
        'Tampoco para a quien lee, y de otra manera. No hay que esperar a que salgan los lectores para escribir, y sí para borrar lo viejo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cerrojo',
      vinculo: 'es-un',
      explicacion: 'Usado solo para escribir es un cerrojo corriente.',
    },
    {
      termino: 'seqlock',
      vinculo: 'alternativa-a',
      explicacion: 'Los lectores no escriben nada, y a cambio puede que repitan.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-31-threads-sema', lugar: '§31.5, p. 11 y 12' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§33.6.4.4.1, párr. 2' },
  ],
});
