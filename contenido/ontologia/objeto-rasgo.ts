import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto-rasgo',
  nombre: 'objeto rasgo',
  ingles: 'trait object',
  variantes: ['objetos rasgo', 'trait object', 'trait objects', 'dyn'],
  necesidad:
    'En una lista tienen que caber figuras de tipos distintos, y cada una ocupa lo suyo y calcula su área a su manera.',
  definicion:
    'Un valor del que solo se sabe que cumple un [[rasgo]]. Su tipo se escribe `dyn Rasgo`, y como no se sabe cuánto ocupa, se maneja a través de un puntero, como `&dyn Forma` o `Box<dyn Forma>`.',
  frontera:
    'El valor es el de siempre y no lleva nada añadido. Lo que cambia es el puntero, que lleva además la dirección de una tabla.',
  falsosAmigos: [
    {
      palabra: 'objeto',
      idioma: 'es',
      aclaracion:
        'No hace falta que sea de una clase. Un `u32` puede ser un objeto rasgo si se mira a través de `&dyn`.',
    },
  ],
  lenguajes: {
    c: { como: 'Una estructura con un puntero a los datos y otro a una tabla de funciones.' },
    cpp: {
      como: 'Un puntero a una clase con funciones virtuales. La dirección de la tabla va dentro del objeto.',
    },
    java: { como: 'Es lo que hay siempre que se usa una interfaz. Cada objeto sabe de qué clase es.' },
    python: { como: 'Todos los valores se manejan así.' },
    rust: {
      como: 'Se crea al poner un valor donde se espera un `dyn`.',
      codigo: 'let forma: &dyn Forma = &Cuadrado(3);\nforma.area();',
    },
    cuda: { noExiste: 'Las funciones virtuales de C++ funcionan si el objeto se ha creado en la GPU.' },
  },
  vecinos: [
    {
      termino: 'puntero-ancho',
      vinculo: 'se-implementa-con',
      explicacion: 'Es el que lleva a la vez al dato y a la tabla.',
    },
    {
      termino: 'despacho-dinamico',
      vinculo: 'presupone',
      explicacion: 'La función a la que se llama se busca al ejecutar.',
    },
  ],
  citas: [{ recurso: '10-2026-the-rust-reference-print', lugar: '«Trait objects»' }],
});
