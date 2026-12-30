import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'barrera-de-bloque',
  nombre: 'barrera de bloque',
  ingles: 'thread block barrier',
  variantes: ['__syncthreads', 'barrera del bloque'],
  necesidad:
    'Los warps de un bloque van cada uno a su paso. Si uno lee lo que otro tenía que escribir, puede llegar antes de que esté.',
  definicion:
    'Punto del kernel que ningún hilo del bloque pasa hasta que han llegado todos. Lo que se escribió antes de la barrera lo ven todos después.',
  frontera:
    'Solo sirve dentro de un bloque. Los hilos que ya han terminado el kernel no cuentan, y si unos hilos pasan por más barreras que otros se emparejan mal.',
  falsosAmigos: [
    {
      palabra: 'barrera',
      idioma: 'es',
      aclaracion:
        'Una [[barrera-de-memoria|barrera de memoria]] ordena las lecturas y las escrituras de un hilo y no espera a nadie. Esta espera a los demás.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-compartida-de-bloque',
      vinculo: 'presupone',
      explicacion: 'Casi siempre separa el momento de escribir en ella del de leer.',
    },
    {
      termino: 'barrera-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion: 'La de memoria solo pone orden. La de bloque, además, hace esperar.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.4.4.1' }],
});
