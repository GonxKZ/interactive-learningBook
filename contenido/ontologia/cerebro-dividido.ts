import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cerebro-dividido',
  nombre: 'cerebro dividido',
  ingles: 'split brain',
  variantes: ['split-brain'],
  necesidad:
    'Dos copias dejan de oírse, cada una da por muerta a la otra, y las dos empiezan a mandar sobre los mismos datos.',
  definicion:
    'Situación en la que un sistema que debería tener un solo líder tiene dos o más que creen serlo, y cada uno acepta cambios por su cuenta.',
  frontera:
    'Que dos máquinas se crean líderes un rato no es grave si para cambiar algo hace falta una mayoría, porque solo una la puede tener. Lo es cuando cada una puede cambiar cosas sola.',
  falsosAmigos: [
    {
      palabra: 'partición',
      idioma: 'es',
      aclaracion:
        'La partición es que la red se corta. El cerebro dividido es una mala respuesta a ese corte, y se puede evitar.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'detector-de-fallos',
      vinculo: 'presupone',
      explicacion: 'Empieza cuando uno se equivoca y da por muerta a una máquina que sigue viva.',
    },
  ],
  citas: [
    {
      recurso: '16_lib_2016_google_sre_23_managing_critical_state_consensus',
      lugar: '«Case Study 1: The Split-Brain Problem»',
    },
  ],
});
