import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'constructor',
  nombre: 'constructor',
  ingles: 'constructor',
  variantes: ['constructores', 'constructors', 'ctor'],
  necesidad:
    'Una `struct` recién declarada tiene los bytes que hubiera por allí. Una función que los ponga en orden no arregla nada si a alguien se le olvida llamarla.',
  definicion:
    'Función de una clase, con su mismo nombre y sin tipo de respuesta, que se ejecuta al crear cada [[objeto]]. Cuando empieza su cuerpo, los miembros ya están inicializados, en el orden en que se declararon.',
  frontera:
    'El constructor no pide la memoria, que ya está reservada cuando empieza. Si lanza una excepción, el objeto no ha llegado a existir. Se destruyen los miembros que ya estaban hechos, y el destructor del conjunto no se ejecuta. Con un constructor que delega en otro cambia una cosa. Cuando el otro termina, el objeto ya está hecho, y si después lanza el que delega, sí se ejecuta su destructor. Hay clases sin ningún constructor escrito, y entonces el compilador pone los suyos.',
  falsosAmigos: [
    {
      palabra: 'new',
      idioma: 'en',
      aclaracion:
        '`new` pide memoria y después llama al constructor. Una variable corriente también llama al constructor y no pide memoria a nadie.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'Se escribe una función que rellena la `struct`, y llamarla es cosa de quien la usa. Declarar la variable no ejecuta nada.',
    },
    cpp: {
      como: 'Una función con el nombre de la clase y la lista de miembros detrás de los dos puntos.',
      codigo: 'Fraccion(int num, int den) : num_{num}, den_{den} {}',
    },
    java: {
      como: 'Se escribe casi igual y se llama con `new`. Los campos valen 0 o `null` antes de que empiece.',
    },
    python: {
      como: '`__init__` recibe un objeto que `__new__` acaba de crear, y le pone los atributos.',
    },
    rust: {
      noExiste:
        'Un valor se crea escribiendo todos sus campos de una vez. Por costumbre se pone eso dentro de una función llamada `new`, que es una función como otra.',
    },
    cuda: {
      como: 'Es el de C++. Para crear el objeto dentro de un kernel, el constructor que escribas tiene que llevar `__device__`.',
    },
  },
  vecinos: [
    {
      termino: 'destructor',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno se ejecuta al nacer el objeto y el otro, al morir.',
    },
    {
      termino: 'invariante-de-clase',
      vinculo: 'se-distingue-de',
      explicacion: 'El constructor es quien la hace cierta por primera vez.',
    },
    {
      termino: 'vida-util',
      vinculo: 'se-distingue-de',
      explicacion: 'La vida del objeto empieza cuando el constructor ha terminado, no cuando empieza.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§11.4.5 y §11.9.3' },
    { recurso: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991', lugar: '§2.4, págs. 6 y 7' },
  ],
});
