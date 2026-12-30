import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sistema-de-trabajos',
  nombre: 'sistema de trabajos',
  ingles: 'job system',
  variantes: ['sistemas de trabajos', 'job system'],
  necesidad:
    'Un juego tiene cientos de cosas que hacer en cada fotograma y unos pocos núcleos. Crear un hilo para cada una costaría más que hacerlas.',
  definicion:
    'Parte de un programa que reparte funciones cortas entre un grupo fijo de hilos. Las funciones se apuntan en una cola, cada hilo coge la siguiente cuando queda libre, y se puede esperar a que acabe un grupo de ellas.',
  frontera:
    'Reparte el trabajo que le dan. No sabe si dos trabajos escriben en el mismo sitio, y quien los lanza tiene que ocuparse de que no se estorben.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'hilo',
      vinculo: 'se-implementa-con',
      explicacion:
        'Los trabajos los ejecutan unos pocos hilos que se crean al arrancar, normalmente uno por núcleo.',
    },
    {
      termino: 'planificador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El del sistema operativo reparte hilos y los puede interrumpir. Este reparte funciones, y cada una corre hasta que acaba o cede.',
    },
  ],
  citas: [{ recurso: '15_pap_2015_gyrling_parallelizing_naughty_dog_engine_fibers', lugar: 'pp. 5–7 y 18' }],
});
