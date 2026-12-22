import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'proyeccion-de-memoria',
  nombre: 'proyección de memoria',
  ingles: 'memory mapping',
  variantes: ['memory mapping', 'proyección', 'proyecciones', 'proyecciones de memoria', 'mapping'],
  necesidad:
    'Un programa lee un archivo copiándolo de la caché de páginas a su propia memoria, y los mismos bytes quedan dos veces en la RAM. Si sus direcciones pudieran llevar a las páginas que ya están cargadas, la copia sobraría.',
  definicion:
    'Tramo del [[espacio-de-direcciones|espacio de direcciones]] de un proceso cuyo contenido sale de un mismo sitio, un trozo de un archivo o memoria nueva llena de ceros. En Linux se crea con `mmap`, se deshace con `munmap` y ocupa páginas enteras.',
  frontera:
    'Crear la proyección no lee el archivo ni ocupa memoria física. Las páginas se unen a sus marcos cuando se tocan. Reservar direcciones, tener memoria y tener datos son tres cosas distintas.',
  falsosAmigos: [
    {
      palabra: 'mapping',
      idioma: 'en',
      aclaracion:
        'En inglés sirve también para la correspondencia entre una página y su marco, que aquí se llama traducción. En español se ve a menudo «mapear» y «mapeo», que son calcos.',
    },
  ],
  lenguajes: {
    c: {
      como: 'No está en el lenguaje. Se usa la función `mmap` de POSIX, que devuelve la dirección del principio.',
      codigo: 'char *p = mmap(NULL, 4096, PROT_READ, MAP_SHARED, fd, 0);',
    },
    cpp: {
      como: 'Tampoco está en la biblioteca estándar, y se usa la misma función que en C.',
    },
    java: {
      como: 'El método `map` de un `FileChannel` devuelve un `MappedByteBuffer`, que comprueba los límites en cada acceso.',
      codigo: 'MappedByteBuffer p = canal.map(FileChannel.MapMode.READ_ONLY, 0, 4096);',
    },
    python: {
      como: 'El módulo `mmap` de la biblioteca estándar da un objeto que se usa como un `bytearray`.',
      codigo: 'p = mmap.mmap(f.fileno(), 0, access=mmap.ACCESS_READ)',
    },
    rust: {
      noExiste:
        'La biblioteca estándar no la ofrece. Se llama a la función de C desde un bloque `unsafe`, porque otro proceso puede cambiar los datos mientras el programa los mira.',
    },
    cuda: {
      noExiste:
        'El código que corre en la GPU no puede crear proyecciones. Lo hace el programa de la CPU antes de lanzarlo.',
    },
  },
  vecinos: [
    {
      termino: 'espacio-de-direcciones',
      vinculo: 'parte-de',
      explicacion:
        'El espacio de direcciones de un proceso es la lista de sus proyecciones, con huecos en medio.',
    },
    {
      termino: 'cache-de-paginas',
      vinculo: 'presupone',
      explicacion: 'Las proyecciones de archivos llevan a páginas de la caché.',
    },
    {
      termino: 'copia-en-escritura',
      vinculo: 'presupone',
      explicacion: 'Una proyección privada comparte las páginas hasta que el proceso escribe en ellas.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-man-man2_mmap', lugar: 'DESCRIPTION' },
    { recurso: '03-guia_curso-2009-duarte-pagecache', lugar: 'todo el artículo' },
  ],
});
