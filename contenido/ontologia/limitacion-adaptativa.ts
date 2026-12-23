import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'limitacion-adaptativa',
  nombre: 'limitación adaptativa',
  ingles: 'adaptive throttling',
  variantes: ['client-side throttling', 'limitación en el cliente'],
  necesidad:
    'Decir que no también cuesta. Un servidor al que le llegan diez veces más peticiones de las que puede atender se cansa solo de rechazarlas.',
  definicion:
    'Que cada cliente compare cuántas peticiones ha querido hacer con cuántas le han aceptado, y cuando la diferencia es grande tire él mismo una parte antes de mandarlas.',
  frontera:
    'No hace falta que los clientes se pongan de acuerdo ni que el servidor les cuente nada. Con un cliente que pregunta una vez cada hora no funciona, porque no tiene de dónde sacar la cuenta.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'descarte-de-carga',
      vinculo: 'es-un',
      explicacion: 'La carga se tira en el cliente, que es donde sale más barato.',
    },
  ],
  citas: [{ recurso: '16_lib_2016_google_sre_21_handling_overload', lugar: '«Client-Side Throttling»' }],
});
