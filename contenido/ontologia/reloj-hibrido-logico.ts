import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reloj-hibrido-logico',
  nombre: 'reloj híbrido',
  ingles: 'hybrid logical clock',
  variantes: ['relojes híbridos', 'reloj híbrido lógico', 'HLC', 'hybrid logical clock'],
  necesidad:
    'El número de un reloj de Lamport ordena bien y no dice qué hora era. La hora del ordenador lo dice, y puede ponerle a la respuesta una menor que a la pregunta.',
  definicion:
    'Reloj cuya marca lleva delante la hora de la máquina y detrás un contador. Al recibir un mensaje se queda con la marca mayor de las dos, y cuenta uno más si su hora no la supera.',
  frontera:
    'Ordena lo que se ha comunicado con mensajes. De dos sucesos en dos máquinas que no se han dicho nada solo sabe lo que digan sus horas, con lo que se equivoquen.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reloj-de-lamport',
      vinculo: 'es-un',
      explicacion: 'Hace lo mismo, empezando por la hora en vez de por el cero.',
    },
    {
      termino: 'deriva-del-reloj',
      vinculo: 'presupone',
      explicacion:
        'Los relojes se tienen que poner en hora de vez en cuando, o la marca se aleja de la verdad.',
    },
  ],
  citas: [{ recurso: '16_pap_2020_taft_cockroachdb_geo_distributed_sql_sigmod', lugar: '§4.1, p. 7' }],
});
