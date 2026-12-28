import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sycl',
  nombre: 'SYCL',
  ingles: 'SYCL',
  variantes: [],
  necesidad:
    'Con OpenCL, el kernel es un texto aparte que el compilador de C++ no mira, y los errores de tipos salen al ejecutar.',
  definicion:
    'Norma de Khronos para programar GPU en C++ normal, sin palabras nuevas. El kernel es una lambda que se manda a una cola, y el mismo archivo lleva lo que hace la CPU y lo que hace la GPU.',
  frontera:
    'Es una norma, y para usarla hace falta un compilador que la entienda, como DPC++. Qué GPU admite depende del compilador. Dentro de un kernel no se pueden lanzar excepciones ni llamar a funciones virtuales.',
  falsosAmigos: [
    {
      palabra: 'SYCL',
      idioma: 'en',
      aclaracion: 'Se pronuncia como «sickle», hoz en inglés. No son unas siglas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'opencl',
      vinculo: 'alternativa-a',
      explicacion: 'Nació encima de OpenCL y conserva sus palabras, y ya no lo necesita debajo.',
    },
    {
      termino: 'subgrupo',
      vinculo: 'presupone',
      explicacion: 'Se llama igual, y se le puede pedir un tamaño.',
    },
  ],
  citas: [{ recurso: '17-2025-khronos-sycl-2020-spec', lugar: 'págs. 19 y 20' }],
});
