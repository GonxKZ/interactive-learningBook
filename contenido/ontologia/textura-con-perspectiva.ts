import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'textura-con-perspectiva',
  nombre: 'textura con perspectiva',
  ingles: 'perspective-correct texture mapping',
  variantes: ['perspective-correct texture mapping', 'corrección de perspectiva'],
  necesidad:
    'Una pared de tablas iguales que se aleja se ve con las del fondo más estrechas. Si se reparten por igual en la pantalla, la pared se tuerce.',
  definicion:
    'Averiguar qué punto de la textura le toca a cada píxel teniendo en cuenta la distancia. Lo que cambia a ritmo constante por la pantalla es 1/z y la posición partida por z, así que se avanzan esas dos cosas y se divide una entre otra.',
  frontera:
    'Si toda la fila o toda la columna está a la misma distancia no hace falta, y basta con ir a pasos iguales.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coma-flotante',
      vinculo: 'se-implementa-con',
      explicacion: 'Quake hace la división con ella cada 16 píxeles.',
    },
  ],
  citas: [{ recurso: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps', lugar: '§ Rasterization' }],
});
