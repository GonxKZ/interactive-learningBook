import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'llamada-a-procedimiento-remoto',
  nombre: 'llamada a procedimiento remoto',
  ingles: 'remote procedure call',
  variantes: ['llamada remota', 'llamadas remotas', 'RPC'],
  necesidad:
    'Un programa necesita algo que solo sabe hacer otra máquina, y nadie quiere escribir a mano los paquetes y los reintentos cada vez.',
  definicion:
    'Llamada a una función que se ejecuta en otro proceso, casi siempre en otra máquina. Se escribe como una llamada corriente, y por debajo se convierte en un paquete de ida y otro de vuelta.',
  frontera:
    'Se parece a una llamada local mientras todo va bien. Tarda miles de veces más, no puede pasar direcciones de memoria y puede acabar sin que se sepa si la función se ejecutó.',
  falsosAmigos: [
    {
      palabra: 'RPC',
      idioma: 'en',
      aclaracion:
        'Unas veces es la idea y otras un protocolo concreto, el de Sun o el de Google, y no se entienden entre ellos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cabo-de-rpc',
      vinculo: 'se-implementa-con',
      explicacion: 'Hay uno en cada lado, y son los que convierten la llamada en bytes.',
    },
    {
      termino: 'comunicacion-entre-procesos',
      vinculo: 'es-un',
      explicacion: 'Es una de las maneras de que dos procesos se hablen, con forma de función.',
    },
    {
      termino: 'llamada-al-sistema',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquella pide algo al sistema operativo de la misma máquina, y no se puede perder.',
    },
  ],
  citas: [
    { recurso: '16_pap_1984_birrell_nelson_implementing_remote_procedure_calls', lugar: 'pp. 5-8' },
    { recurso: 'thurlow-2009-rfc5531-onc-rpc', lugar: '§4' },
  ],
});
