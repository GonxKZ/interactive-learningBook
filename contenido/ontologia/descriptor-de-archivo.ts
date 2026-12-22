import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'descriptor-de-archivo',
  nombre: 'descriptor de archivo',
  ingles: 'file descriptor',
  variantes: ['descriptor', 'file descriptor', 'fd'],
  necesidad:
    'Un programa que lee un archivo tiene que decirle al núcleo, en cada lectura, de cuál. Repetir el nombre obligaría a buscarlo y a comprobar los permisos cada vez, y no serviría para una tubería o una conexión, que no tienen nombre.',
  definicion:
    'Un entero pequeño que, dentro de un [[proceso|proceso]], designa algo que tiene abierto. Es la posición de una fila en una tabla que el núcleo guarda para ese proceso, y la fila lleva al archivo abierto, donde está apuntado por qué byte se va.',
  frontera:
    'El número solo vale en su proceso. El 3 de uno y el 3 de otro no tienen nada que ver, salvo que uno lo haya heredado del otro, y entonces comparten también la posición. Dos números distintos pueden llevar al mismo archivo abierto (es lo que hace `dup2`), y un mismo archivo abierto dos veces tiene dos posiciones.',
  falsosAmigos: [
    {
      palabra: 'FILE *',
      idioma: 'en',
      aclaracion:
        'Es de la biblioteca de C y vive en la memoria del programa. Guarda un descriptor y además lo que está pendiente de escribir o de entregar.',
    },
    {
      palabra: 'descriptor de segmento',
      idioma: 'es',
      aclaracion:
        'Es una entrada de las tablas con las que un x86 describe zonas de memoria. Solo comparten la palabra.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es un `int`, lo que devuelve `open`. La biblioteca estándar trabaja con `FILE *`, y `fileno` da el descriptor que lleva dentro. Todo esto es de POSIX. La norma de C solo conoce los `FILE *`.',
      codigo: 'int fd = open("notas.txt", O_RDONLY);\nread(fd, trozo, 512);\nclose(fd);',
    },
    cpp: {
      como: 'Los flujos como `std::ifstream` llevan uno dentro. Desde C++26 algunos flujos lo dejan ver con `native_handle`.',
    },
    java: {
      como: 'La clase `java.io.FileDescriptor` lo envuelve y no deja ver el número.',
    },
    python: {
      como: 'Cualquier archivo abierto lo da con `fileno()`, y el módulo `os` trabaja con el entero directamente. Desde Python 3.4 no se heredan al ejecutar otro programa, salvo que se pida.',
      codigo: 'f = open("notas.txt")\nprint(f.fileno())  # 3, si no había nada más abierto',
    },
    rust: {
      como: '`OwnedFd` es un descriptor con dueño, que se cierra solo al acabar su vida, y `BorrowedFd` es uno prestado. Así el compilador impide cerrar dos veces el mismo o usarlo después de cerrado.',
    },
    cuda: {
      noExiste:
        'El código que corre en la GPU no abre archivos. Los datos los trae el proceso de la CPU, o los lleva una biblioteca del disco a la GPU por encargo suyo.',
    },
  },
  vecinos: [
    {
      termino: 'proceso',
      vinculo: 'parte-de',
      explicacion: 'Cada proceso tiene su tabla, y un hijo empieza con una copia de la de su padre.',
    },
  ],
  citas: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§1.2' },
    { recurso: '03-libro-2010-tlpi-04', lugar: '§4.1 y §4.3' },
    { recurso: '03-especificacion-2025-man-man2_fork', lugar: '«DESCRIPTION»' },
  ],
});
