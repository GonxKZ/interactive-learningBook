import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'omision-coordinada',
  nombre: 'omisión coordinada',
  ingles: 'coordinated omission',
  variantes: ['coordinated omission'],
  necesidad:
    'Un programa que mide un servidor espera cada respuesta antes de pedir otra vez. Cuando el servidor se atasca, el programa se calla, y las peticiones que habrían esperado ni se hacen ni se apuntan.',
  definicion:
    'Error de medida que aparece cuando quien mide deja de pedir mientras el sistema va lento, de modo que faltan justo las medidas malas.',
  frontera:
    'No es que se pierdan medidas al azar. Se pierden las del peor rato, y por eso no se arregla midiendo más tiempo. Tampoco es un fallo del servidor.',
  falsosAmigos: [
    {
      palabra: 'coordinada',
      idioma: 'es',
      aclaracion:
        'Nadie se ha puesto de acuerdo. El cliente y el servidor quedan coordinados porque uno espera al otro.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'carga-de-ritmo-fijo',
      vinculo: 'se-distingue-de',
      explicacion:
        'Si las peticiones salen a su hora aunque falten respuestas, las del atasco se hacen y se cuentan.',
    },
    {
      termino: 'percentil',
      vinculo: 'presupone',
      explicacion:
        'Los percentiles altos son los que más cambian, porque dependen de las medidas que faltan.',
    },
  ],
  citas: [{ recurso: '16_pap_2013_dean_barroso_the_tail_at_scale_cacm', lugar: 'p. 76, sobre las colas' }],
});
