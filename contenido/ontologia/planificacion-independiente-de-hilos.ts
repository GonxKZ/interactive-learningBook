import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'planificacion-independiente-de-hilos',
  nombre: 'planificación independiente de hilos',
  ingles: 'independent thread scheduling',
  variantes: ['independent thread scheduling'],
  necesidad:
    'Con un solo contador de programa para los 32 hilos, una rama tenía que acabar antes de que empezara la otra. Si la primera esperaba algo de la segunda, el kernel no terminaba nunca.',
  definicion:
    'Desde Volta, cada hilo guarda su propio contador de programa y su propia pila de llamadas, y el [[sm|SM]] puede dejar una rama a medias y seguir por la otra.',
  frontera:
    'En cada ciclo el [[warp]] sigue lanzando una sola instrucción, así que dos ramas no van a la vez. Tampoco promete en qué orden avanzan los hilos ni que se vuelvan a juntar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'warp', vinculo: 'presupone', explicacion: 'Los hilos se siguen lanzando en grupos de 32.' },
    {
      termino: 'reconvergencia',
      vinculo: 'se-distingue-de',
      explicacion: 'Antes llegaba sola al final de cada rama, y ahora hay que pedirla si hace falta.',
    },
  ],
  citas: [
    { recurso: '17-2017-nvidia-volta-v100-whitepaper', lugar: 'págs. 26 a 28' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§3.2.2.1.1' },
  ],
});
