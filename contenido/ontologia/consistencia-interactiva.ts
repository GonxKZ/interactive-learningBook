import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'consistencia-interactiva',
  nombre: 'consistencia interactiva',
  ingles: 'interactive consistency',
  variantes: ['problema de los generales bizantinos'],
  necesidad:
    'Alguien reparte un dato entre varias máquinas, y puede que dé uno distinto a cada una. Si cada máquina usa el suyo, las que funcionan bien acaban haciendo cosas distintas.',
  definicion:
    'Lo que se pide al repartir un dato entre varios cuando alguno puede mentir. Todos los que son de fiar acaban con el mismo dato, y si quien lo reparte es de fiar, es el suyo.',
  frontera:
    'No asegura que el dato sea bueno. Si quien lo reparte miente, solo se consigue que los demás coincidan.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fallo-bizantino',
      vinculo: 'presupone',
      explicacion: 'Si nadie pudiera mentir bastaría con mandar el dato.',
    },
    {
      termino: 'consenso',
      vinculo: 'se-distingue-de',
      explicacion:
        'En el consenso todos proponen algo y sale una de esas cosas. Aquí hay uno que habla y los demás tienen que coincidir en qué ha dicho.',
    },
  ],
  citas: [
    { recurso: '16_pap_1982_lamport_shostak_pease_byzantine_generals_problem', lugar: '§1, p. 3' },
    { recurso: '16_pap_1982_lamport_shostak_pease_byzantine_generals_problem', lugar: '§6, p. 16' },
  ],
});
