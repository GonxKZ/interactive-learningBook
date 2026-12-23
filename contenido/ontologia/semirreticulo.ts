import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'semirreticulo',
  nombre: 'semirretículo',
  ingles: 'join semilattice',
  variantes: ['semirretículos', 'semilattice', 'join semilattice'],
  necesidad:
    'Los estados de dos copias se han separado, y hace falta un tercero que lleve lo de las dos y nada más.',
  definicion:
    'Conjunto ordenado en el que para cualquier pareja existe el más pequeño de los que están por encima de ambos. Buscarlo da igual en qué orden, cómo se agrupe y cuántas veces se haga.',
  frontera:
    'Que la mezcla sea esa no basta. Los cambios también tienen que subir, porque uno que baje lo deshace la siguiente mezcla con una copia atrasada.',
  falsosAmigos: [
    {
      palabra: 'retículo',
      idioma: 'es',
      aclaracion:
        'En un retículo también se puede bajar, buscando el mayor de los que están por debajo de los dos. Aquí solo hace falta subir.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'crdt',
      vinculo: 'parte-de',
      explicacion: 'Es lo que hace que las copias converjan.',
    },
    {
      termino: 'reloj-vectorial',
      vinculo: 'se-distingue-de',
      explicacion: 'Los vectores comparados casilla a casilla son un ejemplo.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2011_shapiro_preguica_baquero_zawirski_crdts_rr7506',
      lugar: '§2.3.1, p. 12',
    },
  ],
});
