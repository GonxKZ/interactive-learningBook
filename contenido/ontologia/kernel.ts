import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'kernel',
  nombre: 'kernel',
  ingles: 'kernel',
  variantes: ['kernels', 'función kernel'],
  necesidad: 'Hay que dar trabajo a miles de hilos, y no se puede escribir una función para cada uno.',
  definicion:
    'Función que se ejecuta en la GPU y se lanza desde fuera de ella. Se escribe para un hilo, la ejecutan muchos, y cada uno averigua con su número qué parte le toca.',
  frontera:
    'No devuelve nada. Deja los resultados en la memoria, y quien la ha lanzado tiene que ir a buscarlos.',
  falsosAmigos: [
    {
      palabra: 'kernel',
      idioma: 'en',
      aclaracion:
        'También se llama así al núcleo de un sistema operativo, como el de Linux. No tienen nada que ver.',
    },
    {
      palabra: 'kernel',
      idioma: 'en',
      aclaracion: 'En matemáticas y en tratamiento de imágenes es la tabla de pesos de una convolución.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hilo-cuda',
      vinculo: 'se-implementa-con',
      explicacion: 'Lo ejecuta entero cada uno de los hilos del lanzamiento.',
    },
    {
      termino: 'configuracion-de-ejecucion',
      vinculo: 'presupone',
      explicacion: 'No se puede lanzar sin decir cuántos hilos lo van a ejecutar.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.1.2' }],
});
