import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'direccion-ip-virtual',
  nombre: 'dirección IP virtual',
  ingles: 'virtual IP address',
  variantes: ['direcciones IP virtuales', 'dirección virtual', 'direcciones virtuales', 'VIP'],
  necesidad:
    'Un servicio lo atienden cientos de máquinas que se rompen, se cambian y se añaden, y a la gente hay que darle una dirección que no cambie.',
  definicion:
    'Dirección IP que no es de la tarjeta de red de ninguna máquina. La red lleva sus paquetes a unos balanceadores, y ellos se los pasan a las máquinas que atienden el servicio.',
  frontera:
    'Desde fuera es una dirección como las demás, y nadie puede saber cuántas máquinas hay detrás. No tiene que ver con las direcciones virtuales de la memoria de un proceso.',
  falsosAmigos: [
    {
      palabra: 'dirección virtual',
      idioma: 'es',
      aclaracion: 'En un proceso es la que usa el programa y la MMU traduce. Aquí se habla de la red.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'proxy',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un proxy contesta con su propia dirección y abre otra conexión con el servidor. Aquí la conexión es una sola, de la persona al servidor.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2016_google_sre_19_load_balancing_frontend',
      lugar: '«Load Balancing at the Virtual IP Address»',
    },
    { recurso: '16_pap_2016_eisenbud_maglev_software_load_balancer_nsdi', lugar: 'p. 3' },
  ],
});
