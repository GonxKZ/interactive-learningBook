import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'union-por-difusion',
  nombre: 'unión por difusión',
  ingles: 'broadcast join',
  variantes: ['difundir la tabla', 'broadcast join'],
  necesidad:
    'Para unir dos tablas repartidas, las filas que casan tienen que estar en la misma máquina, y mover la grande sale caro.',
  definicion:
    'Manera de unir una tabla grande con una pequeña. La pequeña se manda entera a todas las máquinas, y cada una la une con las filas de la grande que ya tiene.',
  frontera:
    'La pequeña viaja una vez por máquina. Con muchas máquinas, o si no es tan pequeña, puede salir más barato redistribuir las dos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'particion-horizontal',
      vinculo: 'presupone',
      explicacion: 'La tabla grande está partida y no se mueve.',
    },
  ],
  citas: [{ recurso: '16_gui_2024_cmu_15445_24_distributedolap', lugar: '§4, p. 4' }],
});
