import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tipado-de-pato',
  nombre: 'tipado de pato',
  ingles: 'duck typing',
  variantes: ['duck typing'],
  necesidad: 'Una función necesita que lo que recibe sepa hacer una cosa, y le da igual lo que sea.',
  definicion:
    'Aceptar un objeto por lo que sabe hacer, sin mirar de qué clase es ni si ha declarado algo. Si le falta lo que se le pide, el error sale en ese momento.',
  frontera:
    'Que tenga un método con ese nombre no quiere decir que haga lo mismo. Una pistola y un dibujante tienen los dos un `draw` en inglés.',
  falsosAmigos: [
    {
      palabra: 'duck typing',
      idioma: 'en',
      aclaracion: 'Viene de un dicho, que lo que anda y grazna como un pato se toma por un pato.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Hay que decir el tipo de cada cosa.' },
    cpp: { como: 'Las plantillas sin conceptos se le parecen, y lo comprueban al compilar.' },
    java: { noExiste: 'La clase tiene que haber declarado la interfaz.' },
    python: {
      como: 'Es lo normal. Se llama al método, y si no está, sale un `AttributeError`.',
      codigo: 'x.area()  # vale cualquier cosa que tenga area',
    },
    rust: { noExiste: 'Hace falta un `impl` del rasgo.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'tipado-dinamico', vinculo: 'presupone', explicacion: 'El método se busca al ejecutar.' },
    {
      termino: 'equivalencia-estructural',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella compara lo que tienen dos tipos antes de ejecutar.',
    },
  ],
  citas: [{ recurso: '08-guide-2026-python-datamodel', lugar: '§3.3' }],
});
