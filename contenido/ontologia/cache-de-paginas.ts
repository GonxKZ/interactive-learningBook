import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cache-de-paginas',
  nombre: 'caché de páginas',
  ingles: 'page cache',
  variantes: ['page cache', 'cachés de páginas'],
  necesidad:
    'Un disco tarda decenas de microsegundos o milisegundos en dar unos bytes que la memoria da en una fracción de microsegundo, y los programas vuelven una y otra vez a los mismos archivos. Alguien tiene que guardar lo ya leído, y no puede ser el proceso que lo leyó, porque ese termina.',
  definicion:
    'Conjunto de páginas de archivos que el sistema operativo tiene en [[marco-de-pagina|marcos]] de la memoria física. Cada una se identifica por su archivo y su número de página, la comparten todos los procesos y se puede vaciar cuando falta memoria.',
  frontera:
    'La maneja el sistema operativo por programa y guarda trozos de archivo en la RAM. La caché del procesador la maneja el hardware, está dentro del chip y guarda líneas de cualquier parte de la memoria, incluidas las de estas páginas. Tampoco es el búfer de la biblioteca de C, que pertenece a un proceso y desaparece con él.',
  falsosAmigos: [
    {
      palabra: 'cached',
      idioma: 'en',
      aclaracion:
        'La línea `Cached` de `/proc/meminfo` cuenta estas páginas. Casi toda esa memoria se puede recuperar en cuanto un programa la pida.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'marco-de-pagina',
      vinculo: 'se-implementa-con',
      explicacion:
        'Cada página de la caché ocupa un marco de la memoria física, como las de cualquier proceso.',
    },
    {
      termino: 'proyeccion-de-memoria',
      vinculo: 'se-distingue-de',
      explicacion:
        'La caché guarda las páginas del archivo. La proyección es lo que hace que las direcciones de un proceso lleven a ellas.',
    },
    {
      termino: 'espacio-de-intercambio',
      vinculo: 'se-distingue-de',
      explicacion:
        'La caché tiene en la memoria lo que está en el disco. El intercambio tiene en el disco lo que no cabe en la memoria.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-kdoc-mm_page_cache', lugar: 'Page Cache' },
    { recurso: '03-especificacion-2025-linux-mm-concepts', lugar: 'Page cache' },
    { recurso: '03-guia_curso-2009-duarte-pagecache', lugar: 'todo el artículo' },
  ],
});
