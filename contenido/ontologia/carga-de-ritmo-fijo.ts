import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'carga-de-ritmo-fijo',
  nombre: 'carga de ritmo fijo',
  ingles: 'open-loop load',
  variantes: ['carga abierta', 'open loop', 'bucle abierto', 'ritmo fijo'],
  necesidad:
    'La gente que usa un servicio no espera a que el de al lado reciba su respuesta para pedir la suya. Un programa que quiera imitarla tampoco puede esperar.',
  definicion:
    'Manera de probar un servicio en la que cada petición sale a una hora decidida de antemano, hayan llegado o no las respuestas de las anteriores.',
  frontera:
    'No hace falta que las horas estén todas a la misma distancia. Pueden sortearse, y muchas veces es más parecido a lo que pasa. Lo que cuenta es que no dependan de cómo le vaya al servidor.',
  falsosAmigos: [
    {
      palabra: 'open',
      idioma: 'en',
      aclaracion:
        'No quiere decir que el servicio esté abierto al público. Abierto es el bucle, porque la respuesta no vuelve a la entrada a decidir cuándo sale la petición siguiente.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'omision-coordinada',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que le pasa a un cliente que espera y lo que este evita.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2016_google_sre_22_addressing_cascading_failures',
      lugar: '«Load test components until they break»',
    },
  ],
});
