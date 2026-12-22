import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cargador',
  nombre: 'cargador',
  ingles: 'loader',
  variantes: ['program loader'],
  necesidad:
    'Un ejecutable es un archivo ordenado para caber en el disco. Alguien tiene que convertirlo en memoria con sus permisos, corregir las direcciones que dependen de dónde ha caído y saltar a la primera instrucción.',
  definicion:
    'Lo que prepara en la memoria un programa guardado en un archivo y le cede el procesador. Lee qué tramos hay que llevar a qué direcciones y con qué permisos, los coloca y completa lo que falte.',
  frontera:
    'En Linux no es un solo programa. La primera mitad la hace el núcleo del sistema operativo dentro de `execve`, y la segunda, si el ejecutable usa bibliotecas compartidas, el enlazador dinámico, que es un programa sin privilegios dentro del propio proceso. En un microcontrolador puede no existir, porque el programa ya está en la memoria flash y lo que hace falta lo copia su código de arranque.',
  falsosAmigos: [
    {
      palabra: 'class loader',
      idioma: 'en',
      aclaracion:
        'En Java, el cargador de clases busca y lee los bytes de una clase mientras el programa ya está en marcha. Al proceso de la JVM lo ha cargado antes el sistema operativo.',
    },
    {
      palabra: 'bootloader',
      idioma: 'en',
      aclaracion:
        'El gestor de arranque es el primer programa que ejecuta una máquina al encenderse, y su trabajo es traer el sistema operativo. No interviene cuando se lanza un proceso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'biblioteca-compartida',
      vinculo: 'se-distingue-de',
      explicacion:
        'El cargador hace un trabajo y la biblioteca es uno de los archivos sobre los que lo hace. En Linux el enlazador dinámico es las dos cosas, un archivo ELF como el de una biblioteca que, al ejecutarse, carga las demás.',
    },
    {
      termino: 'proyeccion-de-memoria',
      vinculo: 'se-implementa-con',
      explicacion:
        'No copia el archivo entero. Proyecta cada tramo, y los bytes llegan del disco cuando alguien los lee por primera vez.',
    },
    {
      termino: 'aleatorizacion-de-direcciones',
      vinculo: 'se-distingue-de',
      explicacion:
        'Elegir una dirección al azar es una de las decisiones que toma al cargar. También sabe cargar sin sorteo, como en un ejecutable de posición fija.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-1995-tis-elf-1.2', lugar: 'libro III, p. 2-6' },
    { recurso: '03-especificacion-2011-drepper-dsohowto', lugar: '§1.3 a §1.5' },
    { recurso: '03-especificacion-2025-man-man2_execve', lugar: '«Description»' },
  ],
});
