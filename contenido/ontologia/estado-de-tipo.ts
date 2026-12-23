import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estado-de-tipo',
  nombre: 'estado de tipo',
  ingles: 'typestate',
  variantes: ['estados de tipo', 'typestate', 'typestates'],
  necesidad:
    'A un archivo cerrado no se le puede pedir que lea. Si el tipo es el mismo abierto y cerrado, el error sale al ejecutar.',
  definicion:
    'Lo que se puede hacer con un valor según por dónde vaya su protocolo, puesto en su tipo. Cambiar de estado es cambiar de tipo, y llamar a un método que no toca no compila.',
  frontera:
    'Exige que nadie se quede con el valor en su estado anterior. En Rust se consigue con métodos que reciben `self` y se lo quedan.',
  falsosAmigos: [
    {
      palabra: 'estado',
      idioma: 'es',
      aclaracion:
        'El patrón State guarda el estado en un objeto y decide al ejecutar. Aquí se decide al compilar.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Se comprueba al ejecutar, con un código de error.' },
    cpp: {
      como: 'Se puede imitar con una plantilla y métodos que solo admiten `&&`. Después de mover, el objeto viejo se puede seguir usando.',
    },
    java: { noExiste: 'Se comprueba al ejecutar, con una `IllegalStateException`.' },
    python: { noExiste: 'Se comprueba al ejecutar, con una excepción.' },
    rust: {
      como: 'Con un parámetro que no ocupa nada y un `impl` para cada estado.',
      codigo: 'impl Archivo<Cerrado> {\n    fn abrir(self) -> Archivo<Abierto> { /* … */ }\n}',
    },
    cuda: { noExiste: 'Se comprueba al ejecutar.' },
  },
  vecinos: [
    {
      termino: 'movimiento-destructivo',
      vinculo: 'se-implementa-con',
      explicacion: 'Hace que el valor en el estado de antes ya no se pueda usar.',
    },
    { termino: 'generico', vinculo: 'se-implementa-con', explicacion: 'El estado es un parámetro de tipo.' },
  ],
  citas: [{ recurso: '10-2009-aldrich-et-al-typestate-oriented-programming-oopsla09', lugar: '§1' }],
});
