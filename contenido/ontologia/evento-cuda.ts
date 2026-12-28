import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'evento-cuda',
  nombre: 'evento de CUDA',
  ingles: 'CUDA event',
  variantes: ['CUDA event', 'eventos de CUDA', 'cudaEvent_t'],
  necesidad:
    'Un stream tiene que esperar a lo que hace otro, y sería una pena parar la CPU solo para eso. Además, el reloj de la CPU no sabe cuándo empieza un kernel.',
  definicion:
    'Marca que se mete en un [[stream-cuda|stream]]. Cuando la GPU llega a ella, apunta la hora y la da por cumplida. Otro stream puede esperarla, la CPU puede preguntar por ella, y entre dos se puede medir el tiempo.',
  frontera:
    'Dice que se ha llegado hasta ahí, y nada de lo que viene detrás. Si entre dos marcas la GPU ha estado también con otro stream, el tiempo que sale lo incluye.',
  falsosAmigos: [
    {
      palabra: 'evento',
      idioma: 'es',
      aclaracion:
        'En un servidor o en una interfaz es algo que ocurre fuera y hay que atender, como un clic. Este lo pone el propio programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'stream-cuda',
      vinculo: 'presupone',
      explicacion: 'Se apunta en uno, y es la manera de poner en orden dos.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.5.3' },
    { recurso: '17-2026-nvidia-cuda-runtime-api-13-5', lugar: '«cudaEventElapsedTime»' },
  ],
});
