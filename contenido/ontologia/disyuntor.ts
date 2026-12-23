import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'disyuntor',
  nombre: 'disyuntor',
  ingles: 'circuit breaker',
  variantes: ['disyuntores', 'cortacircuitos'],
  necesidad:
    'Si las últimas veinte llamadas a un servicio han fallado, lo más probable es que la siguiente también, después de tener un hilo esperando varios segundos.',
  definicion:
    'Objeto que envuelve las llamadas a otro servicio y cuenta los fallos. Al llegar a un número deja de llamar y contesta un error en el acto. Pasado un tiempo prueba con una llamada, y según salga se cierra o sigue abierto.',
  frontera:
    'No arregla al que ha fallado. Protege al que llama, que no se queda esperando, y le quita trabajo al otro. Quien lo usa tiene que decidir qué contesta mientras está abierto.',
  falsosAmigos: [
    {
      palabra: 'abierto',
      idioma: 'es',
      aclaracion: 'Como en la electricidad, abierto quiere decir que no pasa nada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'presupuesto-de-reintentos',
      vinculo: 'alternativa-a',
      explicacion: 'Limita la carga sin tener un estado en el que no se llama.',
    },
  ],
  citas: [
    { recurso: '16_gui_2014_fowler_circuit_breaker', lugar: '«Circuit Breaker»' },
    { recurso: '16_gui_2026_microsoft_cloud_pattern_circuit_breaker', lugar: '«Solution»' },
  ],
});
