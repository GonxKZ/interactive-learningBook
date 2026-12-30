import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'imposibilidad-flp',
  nombre: 'imposibilidad de FLP',
  ingles: 'FLP impossibility',
  variantes: ['FLP', 'teorema FLP', 'resultado de Fischer, Lynch y Paterson'],
  necesidad:
    'Hacía falta saber si los protocolos de acuerdo que se quedaban colgados estaban mal hechos o si no podía haber otros mejores.',
  definicion:
    'Teorema que dice que, sin nada que limite lo que tardan las cosas, ningún protocolo determinista de consenso puede garantizar que acaba si puede caerse una sola máquina.',
  frontera:
    'Prohíbe la garantía. Los protocolos de verdad acaban casi siempre, y no deciden mal cuando tardan. Deja de valer si se pueden tirar monedas o si la red se acaba portando bien.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'consenso', vinculo: 'presupone', explicacion: 'Es el problema del que habla.' },
    {
      termino: 'teorema-cap',
      vinculo: 'se-distingue-de',
      explicacion:
        'Allí la red pierde mensajes y no se cae nadie. Aquí llegan todos y puede caerse una máquina.',
    },
  ],
  citas: [
    { recurso: '16_pap_1985_fischer_lynch_paterson_impossibility_consensus_flp', lugar: 'pp. 2-6 y p. 8' },
  ],
});
