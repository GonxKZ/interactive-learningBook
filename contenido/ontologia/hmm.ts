import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hmm',
  nombre: 'HMM',
  ingles: 'heterogeneous memory management',
  variantes: ['heterogeneous memory management', 'gestión de memoria heterogénea'],
  necesidad:
    'La memoria gestionada solo sirve si se pide con CUDA. La que ha pedido una biblioteca con `malloc`, o un `std::vector`, se quedaba fuera, y había que copiarla.',
  definicion:
    'Parte del núcleo de Linux que deja al controlador de la GPU seguir los cambios de la tabla de páginas de un proceso. Con ella, un kernel puede usar cualquier puntero de la CPU, y las páginas se mueven como las de la [[memoria-gestionada|memoria gestionada]].',
  frontera:
    'Hay dos tablas de páginas, la de la CPU y la de la GPU, y se mantienen de acuerdo a base de fallos. Necesita un Linux reciente, una GPU de arquitectura Turing o posterior y el controlador con los módulos abiertos.',
  falsosAmigos: [
    {
      palabra: 'HMM',
      idioma: 'en',
      aclaracion:
        'En reconocimiento de voz y en estadística son las siglas de *hidden Markov model*, y no tiene nada que ver.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ats',
      vinculo: 'alternativa-a',
      explicacion: 'Hace lo mismo en hardware. Donde lo hay, HMM se apaga.',
    },
    {
      termino: 'tabla-de-paginas',
      vinculo: 'presupone',
      explicacion: 'La de la GPU copia lo que le hace falta de la del proceso.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.6.2.2.2' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.1.1' },
  ],
});
