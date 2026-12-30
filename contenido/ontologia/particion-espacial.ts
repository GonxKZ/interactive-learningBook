import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'particion-espacial',
  nombre: 'partición espacial',
  ingles: 'spatial partition',
  variantes: ['particiones espaciales', 'spatial partition', 'rejilla uniforme'],
  necesidad:
    'En una lista de objetos no se ve cuáles están cerca de un sitio, y para saberlo hay que recorrerla entera.',
  definicion:
    'Estructura que guarda los objetos según dónde están, para poder preguntar por los de una zona sin mirar los demás. La más sencilla es una rejilla con una lista por casilla.',
  frontera:
    'Cuando un objeto se mueve, la estructura tiene que enterarse. Con pocos objetos sale más caro mantenerla que recorrer la lista.',
  falsosAmigos: [
    {
      palabra: 'partition',
      idioma: 'en',
      aclaracion:
        'En un disco es un trozo del disco con su sistema de archivos. Aquí se reparte el espacio del juego.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'jerarquia-de-volumenes-envolventes',
      vinculo: 'se-distingue-de',
      explicacion:
        'La partición reparte el sitio y deja en cada trozo lo que haya. La jerarquía agrupa los objetos, y dos grupos pueden solaparse.',
    },
  ],
  citas: [
    { recurso: '15_lib_2014_nystrom_gpp_spatial_partition', lugar: '«The Pattern» y «Design Decisions»' },
  ],
});
