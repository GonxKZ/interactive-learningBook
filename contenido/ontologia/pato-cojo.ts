import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pato-cojo',
  nombre: 'pato cojo',
  ingles: 'lame duck',
  variantes: ['patos cojos', 'estado de pato cojo'],
  necesidad:
    'Un servidor que se apaga sin decir nada deja a medias las peticiones que estaba atendiendo, y a las que vienen detrás les da un error.',
  definicion:
    'Estado de un servidor que todavía contesta y ha pedido a sus clientes que no le manden nada nuevo. Termina lo que tiene y se apaga.',
  frontera: 'Hace falta que alguien le avise con tiempo. Si se corta la luz no llega a serlo.',
  falsosAmigos: [
    {
      palabra: 'lame duck',
      idioma: 'en',
      aclaracion:
        'En la política de Estados Unidos es quien sigue en el cargo cuando ya se ha elegido a su sucesor.',
    },
  ],
  lenguajes: null,
  vecinos: [],
  citas: [
    {
      recurso: '16_lib_2016_google_sre_20_load_balancing_datacenter',
      lugar: '«A Robust Approach to Unhealthy Tasks: Lame Duck State»',
    },
  ],
});
