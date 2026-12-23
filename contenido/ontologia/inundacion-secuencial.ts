import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inundacion-secuencial',
  nombre: 'inundación secuencial',
  ingles: 'sequential flooding',
  variantes: [],
  necesidad:
    'Alguien lee una tabla entera, y durante un rato todo lo demás va lento sin que nadie sepa por qué.',
  definicion:
    'Lo que pasa cuando un recorrido llena la memoria de páginas que se leen una sola vez y echa a las que se estaban usando. Le ocurre a cualquier política que se fije solo en cuál se ha usado hace menos.',
  frontera:
    'El recorrido no hace nada mal, porque tiene que leer todas las páginas. El fallo es tratar las suyas igual que las demás.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'politica-de-reemplazo',
      vinculo: 'presupone',
      explicacion: 'Hay una traza que hace fallar a cada política, y para LRU es esta.',
    },
    {
      termino: 'localidad',
      vinculo: 'se-distingue-de',
      explicacion:
        'Haberse usado hace poco suele querer decir que se va a usar otra vez. En un recorrido quiere decir lo contrario.',
    },
  ],
  citas: [
    { recurso: '16_gui_2024_cmu_15445_06_bufferpool', lugar: 'pp. 4-5' },
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§5.3, p. 75',
    },
  ],
});
