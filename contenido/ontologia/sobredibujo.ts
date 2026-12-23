import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sobredibujo',
  nombre: 'sobredibujo',
  ingles: 'overdraw',
  variantes: ['overdraw', 'sobredibujado'],
  necesidad:
    'Un programa tarda el doble al mirar hacia un lado que al mirar hacia el otro, y en los dos sitios la pantalla tiene los mismos píxeles.',
  definicion:
    'Las veces de más que se escribe un píxel en una imagen. Se mide en escrituras por píxel, y con una de media no hay ninguno.',
  frontera: 'Cuenta escrituras, y no polígonos. Mil muy pequeños que no se pisan no tienen sobredibujo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'algoritmo-del-pintor',
      vinculo: 'presupone',
      explicacion: 'Con el pintor lo hay siempre que algo tape a algo.',
    },
  ],
  citas: [
    { recurso: '15_lib_1997_abrash_gpbb_ch64_quake_visible_surface_determination', lugar: '§ Overdraw' },
  ],
});
