import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-gestionada',
  nombre: 'memoria gestionada',
  ingles: 'managed memory, unified memory',
  variantes: ['memoria unificada', 'managed memory', 'unified memory', 'memoria gestionada por CUDA'],
  necesidad:
    'Con una memoria en la CPU y otra en la GPU hay que llevar dos punteros para los mismos datos, y acordarse de copiar cada vez que uno de los dos lados los cambia.',
  definicion:
    'Memoria con un solo puntero que vale en la CPU y en la GPU. En cuál de las dos está cada [[pagina|página]] lo decide el controlador, que las mueve según quién las toque. Se pide con `cudaMallocManaged`.',
  frontera:
    'Ahorra escribir las copias, y no ahorra el viaje. Los datos cruzan el mismo bus. En las máquinas que lo admiten, la memoria de `malloc` se comporta igual sin haberla pedido con CUDA.',
  falsosAmigos: [
    {
      palabra: 'espacio de direcciones virtual unificado',
      idioma: 'es',
      aclaracion:
        'Solo quiere decir que ninguna dirección se repite entre las dos memorias. Los datos se quedan donde están.',
    },
    {
      palabra: 'unified memory',
      idioma: 'en',
      aclaracion:
        'En un chip que lleva dentro la CPU y la GPU, con una sola RAM para las dos, se llama igual. Ahí no hay nada que mover.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'migracion-de-paginas-a-la-gpu',
      vinculo: 'se-implementa-con',
      explicacion: 'Desde Pascal. Antes se subía todo al lanzar un kernel.',
    },
    {
      termino: 'memoria-anfitrion-mapeada',
      vinculo: 'se-distingue-de',
      explicacion: 'La mapeada no se mueve de la CPU, y cada lectura de un kernel cruza el bus.',
    },
    {
      termino: 'memoria-virtual',
      vinculo: 'presupone',
      explicacion:
        'Sin direcciones virtuales no se podría cambiar una página de sitio sin que el programa lo note.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.6.2' },
    { recurso: '17-2017-harris-unified-memory', lugar: '§What is Unified Memory?' },
  ],
});
