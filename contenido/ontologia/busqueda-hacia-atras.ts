import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'busqueda-hacia-atras',
  nombre: 'búsqueda hacia atrás',
  ingles: 'backward search',
  variantes: ['búsquedas hacia atrás'],
  necesidad:
    'En la primera columna están las filas en orden, y las letras de en medio, que son las que se compararían, no se guardan.',
  definicion:
    'Manera de buscar en un [[fm-index|índice FM]] leyendo el patrón de la última letra a la primera. Se llevan las filas que empiezan por lo leído, y con cada letra se pasa a las que empiezan por ella y siguen igual.',
  frontera:
    'Son dos cuentas por letra del patrón, mida lo que mida el texto. Si el intervalo se queda vacío, ese trozo no está.',
  falsosAmigos: [
    {
      palabra: 'vuelta atrás',
      idioma: 'es',
      aclaracion: 'Es otra cosa, probar un camino y deshacerlo si no lleva a nada.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transformada-de-burrows-wheeler',
      vinculo: 'presupone',
      explicacion: 'Las letras de la última columna dicen qué hay delante de cada fila.',
    },
  ],
  citas: [
    { recurso: 'ferragina-manzini-2000-fmindex', lugar: 'p. 3' },
    { recurso: 'jhu-langmead-2015-bwt', lugar: 'pp. 25-30' },
  ],
});
