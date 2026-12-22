import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sistema-de-archivos',
  nombre: 'sistema de archivos',
  ingles: 'file system',
  variantes: ['sistemas de archivos', 'sistema de ficheros', 'filesystem'],
  necesidad:
    'Un disco solo entiende de bloques numerados. Para guardar cosas con nombre hace falta apuntar, en el propio disco, qué bloques son de cada una, cuáles están libres y cómo se llama todo.',
  definicion:
    'Estructura que se escribe en un dispositivo de almacenamiento para guardar en él archivos con nombre, y código del núcleo que sabe leerla y modificarla. Incluye los datos y también lo que hace falta para encontrarlos: los [[inodo|inodos]], los directorios y los mapas de lo que está libre.',
  frontera:
    'No es el disco. En un mismo disco puede haber varios, y hay algunos que no guardan nada en ningún disco, como el que enseña los procesos en `/proc`. Tampoco es el árbol de directorios que ves desde un programa, porque ese árbol suele estar hecho con varios sistemas de archivos montados unos dentro de otros.',
  falsosAmigos: [
    {
      palabra: 'filesystem',
      idioma: 'en',
      aclaracion:
        'En inglés, y también en español, nombra a la vez el formato (ext4), el contenido de una partición con ese formato y el árbol entero que empieza en `/`. Casi siempre se distingue por el contexto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'inodo',
      vinculo: 'se-implementa-con',
      explicacion: 'Guarda uno por cada archivo y por cada directorio, todos en una tabla.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-40-file-implementation', lugar: '§40.2, pp. 2-4' },
    { recurso: '03-especificacion-2025-kdoc-vfs', lugar: '«Introduction»' },
  ],
});
