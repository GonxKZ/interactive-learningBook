import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cluster-de-bloques',
  nombre: 'clúster de bloques',
  ingles: 'thread block cluster',
  variantes: ['clúster', 'clústeres', 'clústeres de bloques', 'grupo de bloques'],
  necesidad: 'Un bloque no puede pasar de 1024 hilos, y fuera de él nadie puede contar con nadie.',
  definicion:
    'Bloques vecinos de la rejilla que se ejecutan a la vez en SM cercanos. Se pueden esperar y leer la memoria compartida unos de otros.',
  frontera: 'Solo lo tienen las GPU de capacidad 9.0 en adelante. La de este libro es 8.9.',
  falsosAmigos: [
    {
      palabra: 'clúster',
      idioma: 'es',
      aclaracion:
        'Un clúster de ordenadores son máquinas unidas por una red. Este cabe en una esquina de un chip.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bloque-de-hilos',
      vinculo: 'se-implementa-con',
      explicacion:
        'Son unos cuantos, ocho como mucho si tiene que valer en todas las tarjetas que lo admiten.',
    },
    {
      termino: 'rejilla',
      vinculo: 'parte-de',
      explicacion: 'La rejilla no cambia de tamaño ni de numeración.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.2.2.1.1 y §2.1.10' }],
});
