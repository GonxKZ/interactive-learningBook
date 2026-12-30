import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'propagacion-de-plazos',
  nombre: 'propagación de plazos',
  ingles: 'deadline propagation',
  variantes: ['propagar el plazo', 'pasar el plazo'],
  necesidad:
    'Una petición atraviesa cinco servicios, y el que está al final no sabe si la persona que la hizo sigue esperando.',
  definicion:
    'Poner el plazo una vez, arriba, y que cada servicio le pase al siguiente lo que queda. Así todos dejan de trabajar en una petición en el mismo momento.',
  frontera:
    'Se envía el tiempo que queda y no una hora, porque los relojes de dos máquinas no coinciden. El tiempo que el mensaje pasa en la red no lo cuenta nadie, y conviene restar algo.',
  falsosAmigos: [
    {
      palabra: 'timeout',
      idioma: 'en',
      aclaracion:
        'Es lo que un cliente decide esperar en una llamada. Aquí el número lo hereda de la llamada anterior.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'plazo',
      vinculo: 'presupone',
      explicacion: 'Lo que se pasa es el plazo de la petición entera.',
    },
  ],
  citas: [
    { recurso: '16_lib_2016_google_sre_22_addressing_cascading_failures', lugar: '«Deadline propagation»' },
  ],
});
