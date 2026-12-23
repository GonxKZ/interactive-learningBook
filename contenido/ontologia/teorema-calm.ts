import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'teorema-calm',
  nombre: 'teorema CALM',
  ingles: 'CALM theorem',
  variantes: ['CALM', 'CALM theorem'],
  necesidad:
    'Un programa repartido se equivoca según en qué orden lleguen los datos, y hay que saber en qué puntos esperar.',
  definicion:
    'Dice que los programas monótonos, en los que saber más nunca obliga a retirar algo ya dicho, dan lo mismo en cualquier orden y no necesitan coordinarse.',
  frontera:
    'Afirmar que algo falta, contar un total o buscar el mayor no son monótonos, porque suponen que ya ha llegado todo. Ahí hay que esperar, o avisar de que lo dicho puede cambiar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'crdt',
      vinculo: 'se-distingue-de',
      explicacion: 'Un CRDT es monótono por dentro, y lo que se lee de él puede cambiar.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2013_takada_distributed_systems_for_fun_and_profit',
      lugar: '«The CALM theorem»',
    },
    {
      recurso: '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506',
      lugar: '§6.3, p. 45',
    },
  ],
});
