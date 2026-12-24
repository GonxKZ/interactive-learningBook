import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conjunto-potencialmente-visible',
  nombre: 'conjunto potencialmente visible',
  ingles: 'potentially visible set',
  variantes: ['PVS', 'potentially visible set', 'conjuntos potencialmente visibles'],
  necesidad:
    'En un nivel de diez mil polígonos se ven unos cientos, y averiguar cuáles en cada imagen cuesta más que pintarlos.',
  definicion:
    'La lista de las partes de un nivel que se pueden ver desde algún punto de una parte concreta. Se calcula una vez para cada una y se guarda con el nivel, con un bit por parte.',
  frontera:
    'Vale para toda la parte y no para el sitio exacto del ojo, así que sobran cosas. En Quake se pinta, de media, la mitad más de lo que se ve.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sobredibujo',
      vinculo: 'se-distingue-de',
      explicacion: 'Lo reduce y no lo quita, porque dentro del conjunto unas cosas tapan a otras.',
    },
    {
      termino: 'arbol-bsp',
      vinculo: 'presupone',
      explicacion: 'En Quake las partes son las hojas de un árbol BSP.',
    },
  ],
  citas: [
    { recurso: '15_lib_1997_abrash_gpbb_ch64_quake_visible_surface_determination', lugar: '§ Breakthrough!' },
    {
      recurso: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps',
      lugar: '§ The Potentially Visible Set (PVS)',
    },
  ],
});
