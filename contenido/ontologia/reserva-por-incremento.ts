import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reserva-por-incremento',
  nombre: 'reserva por incremento',
  ingles: 'bump-pointer allocation',
  variantes: ['bump allocation', 'bump pointer', 'bump-the-pointer', 'pointer bump allocation'],
  necesidad:
    'Buscar un hueco del tamaño justo en una lista cuesta unas cuantas instrucciones, y un programa puede crear millones de objetos por segundo.',
  definicion:
    'Dar memoria sumando el tamaño de lo que se pide a una dirección que dice dónde empieza lo libre.',
  frontera:
    'Solo funciona si lo libre está todo seguido. Devolver un objeto suelto no sirve de nada, y hay que recuperar la zona entera de una vez.',
  falsosAmigos: [
    { palabra: 'incremento', idioma: 'es', aclaracion: 'No es sumar uno. Se suma lo que ocupa el objeto.' },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'asignador', vinculo: 'es-un', explicacion: 'Es el más sencillo que hay.' },
    {
      termino: 'recoleccion-por-copia',
      vinculo: 'se-distingue-de',
      explicacion: 'Deja lo libre junto, que es lo que hace falta.',
    },
  ],
  citas: [
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.3, p. 10' },
    { recurso: '09-2019-shipilev-quark-04-tlab-allocation', lugar: '«Theory»' },
  ],
});
