import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fallo-parcial',
  nombre: 'fallo parcial',
  ingles: 'partial failure',
  variantes: ['fallos parciales'],
  necesidad:
    'Una petición no recibe respuesta, y quien la ha hecho sigue en marcha y tiene que decidir algo sin saber qué ha pasado.',
  definicion:
    'Fallo de una parte de un sistema mientras las demás siguen funcionando, sin que nadie pueda decir con seguridad cuál ha sido.',
  frontera:
    'Dentro de un programa casi no se da. Si el proceso muere, mueren a la vez quien llamaba y la función llamada. Tampoco es una excepción corriente, porque la excepción la lanza alguien que sigue vivo y sabe lo que ha hecho.',
  falsosAmigos: [
    {
      palabra: 'parcial',
      idioma: 'es',
      aclaracion:
        'No quiere decir que sea leve. Un cable cortado en un sitio puede dejar sin servicio a todo el mundo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'llamada-a-procedimiento-remoto',
      vinculo: 'presupone',
      explicacion: 'Aparece en cuanto las dos mitades de una llamada están en máquinas distintas.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_1994_waldo_wyant_wollrath_kendall_note_distributed_computing',
      lugar: '§4.3, pp. 7-8',
    },
  ],
});
