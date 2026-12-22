import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'llamada-al-sistema',
  nombre: 'llamada al sistema',
  ingles: 'system call',
  variantes: ['syscall', 'llamadas al sistema'],
  necesidad:
    'Un programa necesita cosas que solo puede hacer el núcleo, como leer un archivo, y no puede saltar al código del núcleo porque se saltaría sus comprobaciones. Hace falta una manera de pedir en la que el programa diga qué quiere y no por dónde entra.',
  definicion:
    'Petición de un programa al núcleo. El programa deja en unos registros el número de lo que pide y sus datos y ejecuta una instrucción que sube el nivel del procesador y salta a una dirección fijada por el núcleo.',
  frontera:
    'La función `write` de la biblioteca de C no es la llamada, aunque se llamen igual. Es una función corriente que prepara los registros, ejecuta la instrucción y convierte el número que vuelve en un −1 y un `errno`. Hay funciones que parecen llamadas y casi nunca entran en el núcleo, como `clock_gettime`, y otras, como `printf`, que hacen una de vez en cuando.',
  falsosAmigos: [
    {
      palabra: 'llamada',
      idioma: 'es',
      aclaracion:
        'Con una función, quien llama elige la dirección y las dos partes confían la una en la otra. Aquí la dirección la elige el núcleo, y el núcleo no se fía de nada de lo que recibe.',
    },
    {
      palabra: 'system',
      idioma: 'en',
      aclaracion:
        'La función `system` de C arranca un intérprete de órdenes para ejecutar un texto. Hace muchas llamadas al sistema y no es ninguna.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La biblioteca trae una función para casi cada petición. La función `syscall` hace una cualquiera a partir de su número.',
      codigo: 'write(1, "hola\\n", 5);\nsyscall(SYS_write, 1, "hola\\n", 5);',
    },
    cpp: {
      como: 'Igual que en C. Los flujos como `std::cout` guardan texto en la memoria y hacen una llamada cuando toca.',
    },
    java: {
      como: 'El lenguaje no las nombra. Las hace el código nativo de la biblioteca, por ejemplo al leer de un `InputStream` de un archivo.',
    },
    python: {
      como: 'El módulo `os` tiene funciones muy pegadas a ellas y convierte los errores en `OSError`.',
      codigo: 'import os\nos.write(1, b"hola\\n")',
    },
    rust: {
      como: 'La biblioteca estándar las esconde detrás de tipos como `File` y devuelve los errores en un `Result`. En Linux pasa por la biblioteca de C.',
    },
    cuda: {
      noExiste:
        'Un kernel que corre en la tarjeta gráfica no puede pedirle nada directamente al núcleo del sistema operativo. Quien lo hace es el programa que lo lanzó, a través del controlador.',
    },
  },
  vecinos: [
    {
      termino: 'trampa',
      vinculo: 'se-implementa-con',
      explicacion: 'La instrucción que hace la petición provoca una trampa, y por ahí se entra en el núcleo.',
    },
    {
      termino: 'nucleo-del-sistema-operativo',
      vinculo: 'presupone',
      explicacion: 'Es la manera de pedirle algo.',
    },
    {
      termino: 'excepcion-del-procesador',
      vinculo: 'se-distingue-de',
      explicacion:
        'Las dos las provoca una instrucción del programa. Esta la ejecuta a propósito y vuelve con una respuesta.',
    },
  ],
  citas: [
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: 'cap. 4, págs. 43 y 47' },
    { recurso: '03-especificacion-2025-man-man2_syscall', lugar: '«Architecture calling conventions»' },
  ],
});
