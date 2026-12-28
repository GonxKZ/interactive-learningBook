import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sondeo-indirecto',
  nombre: 'sondeo indirecto',
  ingles: 'indirect probe',
  variantes: ['sondeos indirectos', 'ping-req'],
  necesidad: 'Una máquina no contesta, y puede que lo que falle sea el camino entre las dos.',
  definicion: 'Pedir a otras máquinas que le pregunten a la que no contesta, y dar su respuesta por buena.',
  frontera:
    'Quita los fallos que son de un solo camino. Si la máquina va muy lenta no contesta a nadie, y se la da por caída aunque funcione.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'detector-de-fallos',
      vinculo: 'parte-de',
      explicacion: 'Es lo que hace SWIM antes de sospechar.',
    },
  ],
  citas: [{ recurso: '16_pap_2002_das_gupta_motivala_swim_group_membership_dsn', lugar: '§3.1, p. 4' }],
});
