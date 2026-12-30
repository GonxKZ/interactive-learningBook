import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'detector-de-fallos',
  nombre: 'detector de fallos',
  ingles: 'failure detector',
  variantes: ['detectores de fallos', 'failure detector'],
  necesidad:
    'Una máquina se ha caído y hay que poner a otra en su sitio, pero desde fuera solo se ve que no contesta.',
  definicion:
    'Parte de un sistema que dice de cada máquina si la da por viva o por muerta. Casi siempre escucha latidos y pone un plazo.',
  frontera:
    'Con plazos no puede acertar siempre, porque no distingue a una muerta de una lenta. Lo más que se consigue, si la red acaba calmándose, es que a partir de algún momento deje de equivocarse.',
  falsosAmigos: [
    {
      palabra: 'fault detector',
      idioma: 'en',
      aclaracion:
        'En inglés se distingue *fault*, que falla una pieza, de *failure*, que falla el sistema. Con este nombre no se respeta, y lo que detecta es lo primero.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consenso',
      vinculo: 'se-distingue-de',
      explicacion: 'El consenso usa detectores que se equivocan sin decidir mal por ello.',
    },
  ],
  citas: [{ recurso: '16_lib_2021_kleppmann_distributed_systems_cambridge_notes', lugar: '§2.4, pp. 22-23' }],
});
