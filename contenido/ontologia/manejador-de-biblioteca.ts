import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'manejador-de-biblioteca',
  nombre: 'manejador de biblioteca',
  ingles: 'library handle',
  variantes: ['manejador', 'manejadores', 'handle', 'contexto de biblioteca'],
  necesidad:
    'Una biblioteca de GPU necesita acordarse de cosas entre una llamada y la siguiente, como la cola en la que lanza sus kernels o la memoria que ha reservado. Si las guardara en variables globales, dos hilos de la CPU se estorbarían.',
  definicion:
    'Objeto que se pide a la biblioteca antes de usarla y que se le pasa en cada llamada. Dentro está su estado, y el programa solo tiene un [[tipo-opaco|puntero a algo que no puede mirar]].',
  frontera:
    'No lleva los datos ni el resultado, que siguen siendo punteros tuyos a la memoria de la GPU. Tampoco se puede usar en otra tarjeta. Se crea uno por cada una.',
  falsosAmigos: [
    {
      palabra: 'handle',
      idioma: 'en',
      aclaracion:
        'En inglés es un asa, lo que se coge para llevar algo. En un sistema operativo se llama así al número con el que se pide un archivo o una ventana, y la idea es la misma.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tipo-opaco',
      vinculo: 'se-implementa-con',
      explicacion: 'Desde fuera se ve un puntero a una estructura que la cabecera no describe.',
    },
    {
      termino: 'plan-de-fft',
      vinculo: 'se-distingue-de',
      explicacion:
        'El de cuBLAS sirve para cualquier matriz. Un plan sirve para un tamaño y un tipo de transformada.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cublas-13-5', lugar: '§2.1.2' }],
});
