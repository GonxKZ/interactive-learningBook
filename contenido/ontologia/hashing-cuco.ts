import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'hashing-cuco',
  nombre: 'hashing cuco',
  ingles: 'cuckoo hashing',
  variantes: ['cuckoo hashing', 'tabla cuco'],
  necesidad:
    'En las demás tablas una búsqueda es corta de media, y siempre puede tocar una larga. A veces hace falta un tope que no dependa de la suerte.',
  definicion:
    'Tabla hash con dos funciones, en la que cada clave solo puede estar en una de dos casillas. Al insertar se echa a la que ocupe la suya, y la expulsada se va a su otra casilla, donde puede echar a otra.',
  frontera:
    'Buscar mira dos casillas como mucho. Insertar puede entrar en un ciclo, y entonces hay que rehacer la tabla con funciones nuevas. Con dos tablas y una clave por casilla deja de funcionar cuando se llena más o menos la mitad.',
  falsosAmigos: [
    {
      palabra: 'cuco',
      idioma: 'es',
      aclaracion:
        'El nombre viene del pájaro que pone sus huevos en nidos ajenos y cuya cría echa a las otras.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'direccionamiento-abierto',
      vinculo: 'es-un',
      explicacion: 'Las claves están en los propios arrays, con solo dos sitios posibles para cada una.',
    },
    {
      termino: 'hashing-perfecto',
      vinculo: 'se-distingue-de',
      explicacion: 'También acota la peor búsqueda, para un conjunto de claves que no cambia.',
    },
  ],
  citas: [{ recurso: 'mit-6851-lec10', lugar: '§6, pp. 7 a 9' }],
});
