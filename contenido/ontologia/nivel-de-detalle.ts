import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nivel-de-detalle',
  nombre: 'nivel de detalle',
  ingles: 'level of detail',
  variantes: ['niveles de detalle', 'level of detail', 'LOD'],
  necesidad:
    'Un edificio a dos kilómetros ocupa unos pocos píxeles y tiene los mismos triángulos que uno al lado.',
  definicion:
    'Cada una de las versiones de un objeto, de la más fina a la más basta, entre las que se elige según lo que se vaya a notar la diferencia.',
  frontera:
    'Lo que decide es el tamaño en la pantalla. La distancia sirve mientras no cambien ni el objeto ni el campo de visión.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'descarte-por-frustum',
      vinculo: 'se-distingue-de',
      explicacion: 'Aquel quita el objeto entero. Este lo deja con menos triángulos.',
    },
  ],
  citas: [
    { recurso: '15_lib_2018_fabian_dodbook_05_hierarchical_lod', lugar: '«The true measure»' },
    { recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'pp. 63 y 67' },
  ],
});
