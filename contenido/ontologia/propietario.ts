import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'propietario',
  nombre: 'propietario',
  ingles: 'owner',
  variantes: ['dueño', 'propiedad', 'owner', 'ownership'],
  necesidad:
    'Si dos partes de un programa tienen la dirección de la misma memoria, las dos pueden liberarla, y también puede no hacerlo ninguna. Hace falta decir a quién le toca, y que el compilador lo pueda comprobar.',
  definicion:
    'En Rust, la variable, el campo o la casilla que tiene un valor y responde de él. Cada valor tiene uno, y al desaparecer el propietario se ejecuta el [[destructor]] del valor. Al mover el valor, el propietario pasa a ser otro.',
  frontera:
    'No es quien pidió la memoria ni quien la está usando. Una referencia usa el valor sin ser su propietaria, y una función que crea un valor y lo devuelve deja de serlo.',
  falsosAmigos: [
    {
      palabra: 'propiedad',
      idioma: 'es',
      aclaracion:
        'En programación orientada a objetos se llama propiedades a los datos de un objeto. Aquí es la relación entre un dueño y lo que tiene, como la de una casa.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Se dice en la documentación de cada función: «quien llama tiene que liberar el resultado». El compilador no lo sabe.',
    },
    cpp: {
      como: 'Lo es el objeto que libera en su destructor, como `std::unique_ptr` o `std::vector`. Es un acuerdo que se ve en los tipos, y se puede romper con un puntero corriente.',
    },
    java: {
      noExiste:
        'Un objeto dura mientras se pueda llegar a él, y ninguna variable responde de él más que las otras.',
    },
    python: {
      noExiste:
        'Todos los nombres que llevan a un objeto cuentan lo mismo. En CPython se destruye cuando se va el último.',
    },
    rust: {
      como: 'Lo tiene cada valor, y el compilador lleva la cuenta en todas las líneas.',
      codigo: 'let a = vec![7, 8, 9]; // la dueña es a\nlet b = a;             // ahora, b',
    },
    cuda: {
      noExiste:
        'La memoria de la GPU se pide y se libera con funciones. Quien quiera un dueño escribe una clase.',
    },
  },
  vecinos: [
    {
      termino: 'destructor',
      vinculo: 'presupone',
      explicacion: 'Ser propietario consiste en que, al irse, se ejecuta el destructor del valor.',
    },
    {
      termino: 'movimiento-destructivo',
      vinculo: 'presupone',
      explicacion: 'Es como la propiedad pasa de unas manos a otras sin que haya dos dueños.',
    },
  ],
  citas: [
    { recurso: '10-2026-the-rust-programming-language-print', lugar: '§4.1, «Ownership Rules»' },
    { recurso: '10-2026-rust-std-drop', lugar: 'introducción' },
  ],
});
