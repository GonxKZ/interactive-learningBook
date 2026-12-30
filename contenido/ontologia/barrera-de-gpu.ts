import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'barrera-de-gpu',
  nombre: 'barrera',
  ingles: 'pipeline barrier',
  variantes: ['barrera de la GPU', 'barreras de la GPU', 'barrera de cauce', 'pipeline barrier'],
  necesidad:
    'Una GPU empieza un pase antes de haber acabado el anterior. Si el segundo lee lo que pinta el primero, o pinta donde el primero todavía lee, la imagen sale mal unas veces sí y otras no.',
  definicion:
    'Orden que se pone entre dos trabajos de una cola. Lo que se diga de los de después no empieza hasta que ha acabado lo que se diga de los de antes, y lo recién pintado queda donde se puede leer. Puede cambiar también la manera en que está colocada una imagen.',
  frontera:
    'Ordena dentro de una cola. Entre colas hace falta un semáforo, y para que lo sepa la CPU, una valla.',
  falsosAmigos: [
    {
      palabra: 'barrera',
      idioma: 'es',
      aclaracion:
        'En la CPU, una barrera de memoria ordena los accesos de un solo hilo. Y entre hilos se llama barrera a un punto en el que se esperan todos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion:
        'Aquella ordena los accesos de un hilo de la CPU y no espera a nadie. Esta hace esperar a un trabajo entero.',
    },
  ],
  citas: [
    { recurso: '15_lib_2024_overvoorde_vulkan_tutorial_complete_book', lugar: 'pp. 143 y 150–153' },
    { recurso: '15_pap_2017_odonnell_framegraph_frostbite_gdc', lugar: 'p. 50' },
  ],
});
