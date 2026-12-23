import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cabo-de-rpc',
  nombre: 'cabo',
  ingles: 'stub',
  variantes: ['cabos', 'stub', 'stubs'],
  necesidad:
    'Meter los argumentos en un paquete y sacarlos al otro lado es siempre igual, y a mano se copia mal.',
  definicion:
    'Función que hace de una que está en otra máquina. La del cliente guarda los argumentos en bytes y espera la respuesta. La del servidor los saca, llama a la función de verdad y guarda lo que devuelve.',
  frontera:
    'No repite paquetes ni sabe si se han perdido. De eso se ocupa el programa de comunicaciones que tiene debajo. Los dos cabos se generan a partir de la misma interfaz, y si uno se queda viejo leen los bytes mal.',
  falsosAmigos: [
    {
      palabra: 'stub',
      idioma: 'en',
      aclaracion:
        'En las pruebas, un *stub* es un objeto de mentira que contesta siempre lo mismo. Este contesta de verdad.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'llamada-a-procedimiento-remoto',
      vinculo: 'parte-de',
      explicacion: 'Son dos de sus cinco piezas.',
    },
  ],
  citas: [{ recurso: '16_pap_1984_birrell_nelson_implementing_remote_procedure_calls', lugar: 'pp. 7-8' }],
});
