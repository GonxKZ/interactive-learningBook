import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo-del-pintor',
  nombre: 'algoritmo del pintor',
  ingles: "painter's algorithm",
  variantes: ["painter's algorithm", 'orden del pintor'],
  necesidad: 'Varias cosas caen en los mismos píxeles, y tiene que quedar a la vista la más cercana.',
  definicion:
    'Pintar de lo más lejano a lo más cercano. Cada cosa tapa lo que hubiera debajo, y al acabar queda encima lo que está delante.',
  frontera:
    'Hace falta saber el orden, y que lo haya. Tres vigas que se pisan una a otra en círculo no lo tienen, y hay que partir alguna.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sobredibujo',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que cuesta pintar así. Lo que acaba tapado también se ha pintado.',
    },
    {
      termino: 'arbol-bsp',
      vinculo: 'se-implementa-con',
      explicacion: 'El árbol da el orden desde cualquier sitio, y parte lo que haga falta.',
    },
  ],
  citas: [
    { recurso: '15_lib_1997_abrash_gpbb_ch64_quake_visible_surface_determination', lugar: '§ Overdraw' },
  ],
});
