import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'inodo',
  nombre: 'inodo',
  ingles: 'inode',
  variantes: ['inodos', 'nodo-i', 'i-node', 'inode'],
  necesidad:
    'Los bloques de un archivo pueden estar en cualquier parte del disco y ninguno lleva escrito de quién es. Hace falta un sitio fijo donde apuntar cuáles son, cuántos bytes valen y quién puede leerlos.',
  definicion:
    'Ficha de tamaño fijo que un [[sistema-de-archivos]] guarda por cada archivo, con su tipo, su tamaño, sus permisos, sus fechas, cuántos nombres tiene y dónde están los bloques de su contenido. Se la conoce por su número.',
  frontera:
    'Mucha gente espera encontrar en él el nombre del archivo, y ese lo guarda el directorio, al lado del número. Por eso un archivo puede tener varios nombres, o ninguno. El número solo identifica a un inodo dentro de su sistema de archivos; en otro, el mismo número es de otro archivo.',
  falsosAmigos: [
    {
      palabra: 'inode',
      idioma: 'en',
      aclaracion:
        'En el código de Linux también se llama así la copia en memoria del inodo, que guarda además datos que no están en el disco. Y la tienen todos los archivos, también los de sistemas que en el disco no usan inodos, como FAT.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sistema-de-archivos',
      vinculo: 'parte-de',
      explicacion: 'Vive en una tabla de tamaño fijo dentro de él.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-40-file-implementation', lugar: '§40.3, pp. 4-6' },
    { recurso: '03-paper-1974-ritchie-unix-1974', lugar: '§4, p. 369' },
  ],
});
