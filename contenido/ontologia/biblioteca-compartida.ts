import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'biblioteca-compartida',
  nombre: 'biblioteca compartida',
  ingles: 'shared library',
  variantes: ['bibliotecas compartidas', 'shared library', 'shared object', 'biblioteca dinámica'],
  necesidad:
    'Si cada programa llevase dentro su copia de `printf`, habría cientos de copias iguales en el disco y en la memoria, y corregir un error obligaría a volver a construirlos todos.',
  definicion:
    'Archivo con código y datos que varios programas usan a la vez sin llevarlo dentro. Cada proceso lo proyecta en su espacio de direcciones al arrancar o mientras corre, y todos comparten las páginas que nadie modifica.',
  frontera:
    'Solo se comparte lo que no se escribe. Las variables globales de la biblioteca están repetidas en cada proceso, así que cambiarlas en uno no se nota en los demás. Y que varios programas usen el mismo archivo los ata a la vez: una versión nueva que cambie el tamaño de una `struct` pública o quite una función los rompe a todos.',
  falsosAmigos: [
    {
      palabra: 'librería',
      idioma: 'es',
      aclaracion:
        'Es la traducción por parecido de *library*, muy extendida. Una librería vende libros. En este libro se dice biblioteca.',
    },
    {
      palabra: 'biblioteca estática',
      idioma: 'es',
      aclaracion:
        'Es un paquete de archivos objeto del que el enlazador copia al ejecutable lo que hace falta. Al ejecutar el programa ya no hay ninguna biblioteca que buscar.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se construye con `gcc -shared -fPIC` y se usa declarando sus funciones y nombrándola al enlazar. En Linux, un programa también puede abrirla mientras corre con `dlopen`.',
      codigo: 'gcc -shared -fPIC caja.c -o libcaja.so\ngcc main.c -L. -lcaja -o main',
    },
    cpp: {
      como: 'Igual que en C. El compilador codifica los tipos de los parámetros en el nombre de cada función, y lo que se quiere usar desde C se declara `extern "C"` para que conserve el suyo.',
    },
    java: {
      como: 'La propia JVM es una biblioteca compartida que carga el programa `java`. El código nativo se trae con `System.loadLibrary`. Las clases llegan por otro camino, el del cargador de clases.',
    },
    python: {
      como: 'Un módulo de extensión es una biblioteca compartida, y `import` la carga en el proceso del intérprete. El módulo `_ctypes`, por ejemplo, está en un archivo `.so`.',
    },
    rust: {
      como: 'Las bibliotecas de Rust se enlazan de forma estática si no se pide otra cosa, pero el ejecutable que sale en Linux sigue usando la `libc.so.6` del sistema. Para que otros lenguajes puedan usar código de Rust se compila como `cdylib`.',
    },
    cuda: {
      como: '`nvcc` mete en el ejecutable la parte de apoyo de CUDA, y esta abre durante la ejecución `libcuda.so.1`, la biblioteca del controlador, que tiene que ser la de la máquina en la que corre.',
    },
  },
  vecinos: [
    {
      termino: 'proyeccion-de-memoria',
      vinculo: 'se-implementa-con',
      explicacion:
        'Cada proceso proyecta el mismo archivo, y las páginas de código salen de la misma copia que el sistema tiene en la caché de páginas.',
    },
    {
      termino: 'cargador',
      vinculo: 'presupone',
      explicacion:
        'El ejecutable solo lleva el nombre de la biblioteca. Hace falta alguien que la busque, la coloque y apunte las direcciones de sus funciones.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2011-drepper-dsohowto', lugar: '§1 y §1.3' },
    { recurso: '03-especificacion-1995-tis-elf-1.2', lugar: 'libro I, p. 1-1' },
  ],
});
