import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'instanciacion',
  nombre: 'instanciación',
  ingles: 'instantiation',
  variantes: ['instanciar', 'instancia de una plantilla', 'template instantiation'],
  necesidad: 'Una plantilla tiene huecos, y el procesador necesita instrucciones para un tipo concreto.',
  definicion:
    'Escribir una función, una clase o una variable concretas a partir de una [[plantilla]], con los argumentos puestos. Lo hace el compilador cuando hacen falta.',
  frontera:
    'No ejecuta nada. Tampoco pasa cada vez que se llama a la función, porque con los mismos argumentos vale la que ya está escrita.',
  falsosAmigos: [
    {
      palabra: 'instanciar',
      idioma: 'es',
      aclaracion:
        'En los libros de objetos quiere decir crear un objeto de una clase. Aquí se crea la propia clase, o la función.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay plantillas.' },
    cpp: { como: 'Al usar la plantilla, o a mano con `template` delante.' },
    java: { noExiste: 'Un genérico se compila una vez, y no se escribe otra versión para cada tipo.' },
    python: { noExiste: 'Las funciones aceptan cualquier tipo.' },
    rust: { como: 'Se escribe una versión por cada tipo, después de comprobar el genérico entero.' },
    cuda: { como: 'Igual que en C++, también para las funciones de la GPU.' },
  },
  vecinos: [
    { termino: 'plantilla', vinculo: 'presupone', explicacion: 'Es de donde sale.' },
    {
      termino: 'argumento-de-plantilla',
      vinculo: 'presupone',
      explicacion: 'Es lo que se pone en los huecos.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.9.2' },
    { recurso: '08-paper-1988-stroustrup-parameterized-types', lugar: '§4, págs. 3 y 4' },
  ],
});
