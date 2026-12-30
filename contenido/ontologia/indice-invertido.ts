import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'indice-invertido',
  nombre: 'índice invertido',
  ingles: 'inverted index',
  variantes: ['índices invertidos'],
  necesidad:
    'Un índice ordenado encuentra un documento por su título o por su número. Para saber cuáles contienen una palabra habría que leerlos todos.',
  definicion:
    'Mapa que va de cada término a la lista de los documentos en los que aparece. La lista está ordenada, y para buscar dos palabras a la vez se cruzan las suyas.',
  frontera:
    'Encuentra palabras y no significados. Si el texto dice «coche» y se busca «automóvil», no sale, salvo que alguien haya puesto las dos en la misma lista.',
  falsosAmigos: [
    {
      palabra: 'inverso',
      idioma: 'es',
      aclaracion:
        'No es el índice al revés, de mayor a menor. Lo que se invierte es la pregunta, que pasa de «qué palabras tiene este documento» a «qué documentos tienen esta palabra».',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arbol-b',
      vinculo: 'se-distingue-de',
      explicacion:
        'Un árbol B lleva de una clave a su fila. Aquí una fila sale en tantas listas como palabras tenga.',
    },
    {
      termino: 'arbol-lsm',
      vinculo: 'se-distingue-de',
      explicacion:
        'Los dos juntan los cambios antes de colocarlos, porque un documento nuevo toca muchas listas.',
    },
  ],
  citas: [{ recurso: '16_gui_2024_cmu_15445_09_indexes2', lugar: '§4, p. 4' }],
});
