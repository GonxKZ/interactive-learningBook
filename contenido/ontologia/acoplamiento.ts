import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'acoplamiento',
  nombre: 'acoplamiento',
  ingles: 'coupling',
  variantes: ['acoplado', 'acoplados', 'coupling'],
  necesidad:
    'Se cambia un módulo y deja de funcionar otro que nadie ha tocado. Hace falta un nombre para lo que los une, para poder buscarlo.',
  definicion:
    'Lo que obliga a cambiar dos módulos a la vez. Es todo lo que uno da por sabido del otro, como un formato, un orden de llamadas o una unidad de medida.',
  frontera:
    'No se cuenta en llamadas. Un módulo puede llamar cien veces a otro sin saber nada de cómo está hecho. Y dos que no se llaman nunca están acoplados si leen el mismo archivo. Que no haya ninguno tampoco es posible, porque dos piezas de un mismo programa comparten al menos lo que se dicen.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cohesion',
      vinculo: 'se-distingue-de',
      explicacion: 'La cohesión mira lo que hay dentro de un módulo, y el acoplamiento lo que hay entre dos.',
    },
    {
      termino: 'ocultacion-de-informacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una de las maneras de que un módulo sepa menos de otro.',
    },
  ],
  citas: [
    { recurso: '16_gui_2014_lewis_fowler_microservices', lugar: '«Evolutionary Design»' },
    { recurso: '05-1972-parnas-criteria-decomposing-systems-into-modules', lugar: 'p. 3' },
  ],
});
