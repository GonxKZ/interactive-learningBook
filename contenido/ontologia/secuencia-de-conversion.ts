import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'secuencia-de-conversion',
  nombre: 'secuencia de conversión',
  ingles: 'conversion sequence',
  variantes: ['secuencias de conversión', 'secuencia de conversión estándar'],
  necesidad:
    'De un `Perro*` guardado en una variable a un `Animal const*` hay que leer la variable, cambiar de clase y añadir `const`. Son tres cambios en un solo argumento, y hace falta saber cuáles se pueden encadenar.',
  definicion:
    'Los pasos que hacen falta para llevar una expresión a un tipo. Una estándar tiene como mucho uno de categoría, uno de valor, uno de excepciones y uno de calificación, en ese orden.',
  frontera:
    'No es una búsqueda libre. Si hacen falta dos cambios de valor, o dos conversiones escritas por el programa, la conversión no existe.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      noExiste:
        'No hace falta el nombre, porque no hay sobrecarga ni conversiones propias. Los pasos sí ocurren.',
    },
    cpp: {
      como: 'Puede ser estándar, o llevar en medio una conversión del programa con una estándar a cada lado.',
    },
    java: {
      como: 'Cada sitio admite unas combinaciones. En una llamada se puede ensanchar un número o envolverlo en un objeto, y no las dos cosas.',
    },
    python: { noExiste: 'Al llamar a una función no se convierte nada.' },
    rust: {
      como: 'Una cadena de `Deref` puede tener varios pasos, de `&Box<String>` a `&String` y a `&str`.',
    },
    cuda: { como: 'Las mismas que en C++, en el código de la CPU y en el de la GPU.' },
  },
  vecinos: [
    { termino: 'conversion-implicita', vinculo: 'parte-de', explicacion: 'Es de lo que está hecha.' },
    { termino: 'conversion-de-calificacion', vinculo: 'presupone', explicacion: 'Es el último paso.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.3.1, párr. 1, y §12.2.4.2' }],
});
