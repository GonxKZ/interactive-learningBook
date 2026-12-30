import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'requisito-de-subtipo',
  nombre: 'requisito de subtipo',
  ingles: 'subtype requirement',
  variantes: ['principio de sustitución de Liskov', 'Liskov substitution principle', 'LSP'],
  necesidad:
    'El compilador acepta un tipo en lugar de otro si las funciones se llaman igual y reciben lo mismo. No sabe si hacen lo que espera quien las llama.',
  definicion:
    'Condición que pide que todo lo que se puede demostrar de los objetos de un tipo siga siendo verdad para los de cualquiera de sus subtipos.',
  frontera:
    'Lo que se puede demostrar sale de la especificación del tipo, y no de cómo esté escrita una clase. Un subtipo puede hacer cosas de más. Lo que no puede es dejar de cumplir algo que el otro prometía.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'invariante',
      vinculo: 'presupone',
      explicacion:
        'Los invariantes del tipo son parte de lo que tiene que seguir siendo verdad. Liskov y Wing añaden las propiedades que comparan un momento con otro posterior.',
    },
  ],
  citas: [{ recurso: '05-1994-liskov-wing-behavioral-notion-of-subtyping', lugar: 'p. 1812' }],
});
