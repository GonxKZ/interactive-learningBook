import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dibujo-indirecto',
  nombre: 'dibujo indirecto',
  ingles: 'indirect draw',
  variantes: ['dibujo indirecto', 'indirect draw', 'llamada de dibujo indirecta', 'llamadas indirectas'],
  necesidad:
    'Quien sabe cuántas cosas hay que dibujar es la GPU, y esperar a que se lo cuente a la CPU deja paradas a las dos.',
  definicion:
    '[[llamada-de-dibujo|Llamada de dibujo]] que lee sus argumentos de la memoria de la GPU. La CPU dice en qué dirección están, y los números puede escribirlos un sombreador un momento antes.',
  frontera:
    'La orden la sigue dando la CPU, aunque al final haya cero que dibujar. Y si el dibujo empieza antes de que se terminen de escribir los argumentos, lee otros, así que entre las dos cosas va una barrera.',
  falsosAmigos: [
    {
      palabra: 'indirecto',
      idioma: 'es',
      aclaracion: 'No tiene que ver con la luz indirecta, que es la que llega después de rebotar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'llamada-de-dibujo',
      vinculo: 'es-un',
      explicacion: 'Es la misma orden, con los números en otro sitio.',
    },
    {
      termino: 'dibujo-por-instancias',
      vinculo: 'presupone',
      explicacion: 'Lo que el sombreador va contando son las copias.',
    },
    {
      termino: 'barrera-de-gpu',
      vinculo: 'presupone',
      explicacion: 'Separa la escritura de los argumentos de su lectura.',
    },
  ],
  citas: [
    { recurso: '15_pap_2015_haar_aaltonen_gpu_driven_rendering_pipelines', lugar: 'pp. 10 y 12' },
    { recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'p. 15' },
  ],
});
