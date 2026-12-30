import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pimpl',
  nombre: 'PImpl',
  ingles: 'pointer to implementation',
  variantes: ['pimpl', 'puntero a la implementación', 'pointer to implementation'],
  necesidad:
    'Una clase muy usada cambia por dentro, y hay que volver a compilar todos los archivos que la incluyen aunque no usen nada de lo que ha cambiado.',
  definicion:
    'Una clase cuyo único miembro es un puntero a otra que solo se declara. La otra, con los datos de verdad, está definida en el `.cpp`.',
  frontera:
    'Los datos dejan de estar en el objeto. Cada uno pide memoria al crearse, y para llegar a ellos hay que seguir un puntero.',
  falsosAmigos: [],
  lenguajes: {
    c: { como: 'Un puntero a una `struct` declarada y no definida, como `FILE *`.' },
    cpp: {
      como: 'Con `std::unique_ptr`, y el destructor escrito en el `.cpp`.',
      codigo: 'struct Dentro;\nstd::unique_ptr<Dentro> dentro_;',
    },
    java: { noExiste: 'Quien usa una clase no necesita saber cuánto ocupan sus objetos.' },
    python: { noExiste: 'No se compila contra las clases de otros.' },
    rust: {
      como: 'No es costumbre, porque un paquete se compila entero con sus dependencias. Se puede hacer con un `Box`.',
    },
    cuda: { como: 'Igual que en C++, y suele servir para que el código de CUDA no salga de su archivo.' },
  },
  vecinos: [
    {
      termino: 'tipo-incompleto',
      vinculo: 'presupone',
      explicacion: 'Es lo que se ve de la clase escondida.',
    },
    {
      termino: 'cortafuegos-de-compilacion',
      vinculo: 'alternativa-a',
      explicacion: 'Es la manera más corriente de hacer uno.',
    },
  ],
  citas: [
    { recurso: '07-guide-1997-sutter-gotw024', lugar: '«Solution»' },
    {
      recurso: '07-guide-2011-sutter-gotw100',
      lugar: '«2. What is the best way to express the basic Pimpl Idiom in C++11?»',
    },
  ],
});
