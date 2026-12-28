import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'retorno-directo-del-servidor',
  nombre: 'retorno directo del servidor',
  ingles: 'direct server return',
  variantes: ['retorno directo', 'direct server response', 'DSR'],
  necesidad:
    'Las respuestas ocupan mucho más que las peticiones, y si volvieran por el balanceador harían falta muchos más balanceadores.',
  definicion:
    'Manera de repartir en la que el balanceador solo ve los paquetes que entran. El servidor contesta a la persona sin pasar por él, y pone como remite la dirección virtual del servicio.',
  frontera:
    'El servidor tiene que recibir el paquete con las direcciones del principio, y por eso el balanceador no puede cambiarlas. Cambia solo la dirección de Ethernet, si los dos están en la misma red, o mete el paquete entero dentro de otro.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'direccion-ip-virtual',
      vinculo: 'presupone',
      explicacion: 'La respuesta sale con ella de remite, porque es a la que ha escrito la persona.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2016_google_sre_19_load_balancing_frontend',
      lugar: '«Load Balancing at the Virtual IP Address»',
    },
    { recurso: '16_pap_2016_eisenbud_maglev_software_load_balancer_nsdi', lugar: 'p. 4' },
  ],
});
