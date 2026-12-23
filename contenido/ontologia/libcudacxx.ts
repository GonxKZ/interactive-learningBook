import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'libcudacxx',
  nombre: 'libcu++',
  ingles: 'libcu++',
  variantes: ['libcudacxx', 'cuda::std', 'biblioteca estándar de CUDA C++'],
  necesidad:
    'Las funciones de `std::` están compiladas para la CPU, y un kernel no las puede llamar. Hace falta otra copia de la biblioteca que se compile para los dos lados.',
  definicion:
    'La biblioteca estándar de C++ que trae CUDA, en el espacio de nombres `cuda::std`. Sus funciones se pueden llamar desde la CPU y desde un kernel. En `cuda::`, sin `std`, añade cosas que solo tienen sentido en una GPU, como operaciones atómicas que dicen entre qué hilos valen.',
  frontera: 'No está todo. Falta lo que necesita pedir memoria para crecer, como `vector` o `string`.',
  falsosAmigos: [
    {
      palabra: 'libc++',
      idioma: 'en',
      aclaracion: 'Es la biblioteca estándar del proyecto LLVM, para la CPU.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'biblioteca-estandar',
      vinculo: 'se-distingue-de',
      explicacion: 'La corriente la trae el compilador de la CPU, y sus funciones solo valen allí.',
    },
    {
      termino: 'monton-del-dispositivo',
      vinculo: 'se-distingue-de',
      explicacion: 'Sus contenedores tienen un tamaño fijo y no lo usan.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.3.6, págs. 546 y 547' },
    { recurso: '17-2026-nvidia-cccl-overview', lugar: '«Overview»' },
  ],
});
