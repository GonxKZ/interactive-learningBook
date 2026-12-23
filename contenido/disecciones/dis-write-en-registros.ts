import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const MANUAL = '03-especificacion-2025-man-man2_syscall';

const texto = `_start:
        movl    $1, %eax
        movl    $1, %edi
        leaq    texto(%rip), %rsi
        movl    $5, %edx
        syscall
        movl    $60, %eax
        movl    $0, %edi
        syscall
`;

const diseccion: Diseccion = {
  id: 'dis-write-en-registros',
  titulo: 'Un programa entero que saluda y se va',
  pregunta: '¿Qué hace falta poner en cada registro para escribir cinco letras sin biblioteca?',
  gramatica: 'asm',
  texto,
  seLee:
    'Quiero la petición número 1, por el descriptor 1, con los bytes que hay a partir de esta dirección, y son cinco. Núcleo, hazlo. Ahora quiero la número 60, con un cero. Núcleo, hazlo.',
  tramos: {
    escribir: [{ linea: 2, columna: 9, lineaFinal: 6, columnaFinal: 16 }],
    'escribir/numero': [{ linea: 2, columna: 9, lineaFinal: 2, columnaFinal: 25 }],
    'escribir/donde': [{ linea: 3, columna: 9, lineaFinal: 3, columnaFinal: 25 }],
    'escribir/que': [{ linea: 4, columna: 9, lineaFinal: 4, columnaFinal: 34 }],
    'escribir/cuantos': [{ linea: 5, columna: 9, lineaFinal: 5, columnaFinal: 25 }],
    'escribir/cruzar': [{ linea: 6, columna: 9, lineaFinal: 6, columnaFinal: 16 }],
    salir: [{ linea: 7, columna: 9, lineaFinal: 9, columnaFinal: 16 }],
    'salir/numero': [{ linea: 7, columna: 9, lineaFinal: 7, columnaFinal: 26 }],
    'salir/codigo': [{ linea: 8, columna: 9, lineaFinal: 8, columnaFinal: 25 }],
    'salir/cruzar': [{ linea: 9, columna: 9, lineaFinal: 9, columnaFinal: 16 }],
  },
  piezas: [
    {
      id: 'escribir',
      padre: null,
      nombre: 'La primera petición, `write`',
      categoria: 'abi',
      queEs:
        'Cuatro datos en cuatro registros y la instrucción que cruza. En C sería `write(1, "hola\\n", 5)`.',
      porQue: 'La terminal solo la puede tocar el núcleo, así que saludar es pedírselo.',
      termino: 'llamada-al-sistema',
    },
    {
      id: 'escribir/numero',
      padre: 'escribir',
      nombre: 'El número de la petición',
      categoria: 'abi',
      queEs: 'Un 1 en `rax`, que en Linux sobre x86-64 es `write`.',
      porQue:
        'Todas las peticiones entran por la misma puerta. Este número es lo único que distingue escribir de borrar un archivo.',
      detalle: [
        'Se escribe `eax`, los 32 bits bajos de `rax`. Al escribir ahí, el procesador pone a cero los de arriba, y la instrucción ocupa menos bytes.',
        'En AArch64 y en RISC-V, `write` es la 64. Los números son de cada arquitectura.',
      ],
      cita: { recurso: MANUAL, lugar: '«Architecture calling conventions»' },
    },
    {
      id: 'escribir/donde',
      padre: 'escribir',
      nombre: 'Por dónde',
      categoria: 'abi',
      queEs: 'Un 1 en `rdi`, el primer argumento. Es el descriptor de la salida corriente.',
      porQue:
        'El núcleo no sabe nada de terminales con nombre. Busca el 1 en la lista de lo que este proceso tiene abierto.',
      detalle: [
        'Es el mismo 1 que en la línea de arriba por casualidad. Allí es una petición y aquí un descriptor.',
      ],
      termino: 'descriptor-de-archivo',
    },
    {
      id: 'escribir/que',
      padre: 'escribir',
      nombre: 'La dirección del texto',
      categoria: 'abi',
      queEs: 'En `rsi`, el segundo argumento, la dirección de la `h`.',
      porQue:
        'Un texto no cabe en un registro. Se manda dónde empieza, y el núcleo va a buscarlo a la memoria del programa.',
      sinElla:
        'Con una dirección en la que no hay nada, el núcleo contesta −14, `EFAULT`, en cuanto intenta copiar.',
      detalle: [
        '`leaq` calcula una dirección y no lee la memoria. `texto(%rip)` quiere decir «donde esté `texto`, contado desde esta instrucción», y así el programa funciona se cargue donde se cargue.',
      ],
    },
    {
      id: 'escribir/cuantos',
      padre: 'escribir',
      nombre: 'Cuántos bytes',
      categoria: 'abi',
      queEs: 'Un 5 en `rdx`, el tercer argumento: las cuatro letras y el salto de línea.',
      porQue:
        'Desde una dirección no se sabe dónde acaba lo que hay. Los textos de C terminan en un cero, y `write` no lo mira.',
      sinElla: 'Con un número mayor saldrían también los bytes que haya detrás, si son del programa.',
    },
    {
      id: 'escribir/cruzar',
      padre: 'escribir',
      nombre: '`syscall`',
      categoria: 'norma',
      queEs: 'Sube al nivel 0 y salta a la dirección que fijó el núcleo. No lleva ningún dato.',
      porQue: 'Si llevara una dirección, el programa podría elegir en qué línea del núcleo entra.',
      detalle: [
        'Deja en `rcx` la dirección de la instrucción siguiente y en `r11` las banderas, así que lo que hubiera en esos dos registros se pierde.',
        'Al volver, `rax` trae la respuesta. Aquí nadie la mira.',
      ],
      termino: 'trampa',
      cita: { recurso: 'intel-2026-sdm-vol3a', lugar: '§6.8.8, pág. 6-22' },
    },
    {
      id: 'salir',
      padre: null,
      nombre: 'La segunda petición, `exit`',
      categoria: 'abi',
      queEs: 'Le pide al núcleo que termine el programa.',
      porQue:
        'El procesador no sabe que se han acabado las instrucciones. Seguiría con los bytes que hubiera detrás.',
      sinElla: 'El programa saluda, sigue ejecutando lo que encuentra y muere con `SIGSEGV`.',
    },
    {
      id: 'salir/numero',
      padre: 'salir',
      nombre: 'El número 60',
      categoria: 'abi',
      queEs: '`exit` en Linux sobre x86-64.',
      porQue:
        'Es la petición que termina el hilo que la hace, y aquí solo hay uno. La biblioteca de C usa la 231, que termina todos los del proceso.',
    },
    {
      id: 'salir/codigo',
      padre: 'salir',
      nombre: 'El código de salida',
      categoria: 'abi',
      queEs: 'Un 0, que por costumbre quiere decir que todo ha ido bien.',
      porQue: 'Es lo que verá quien arrancó el programa. En el intérprete de órdenes, `echo $?` lo enseña.',
    },
    {
      id: 'salir/cruzar',
      padre: 'salir',
      nombre: 'El último `syscall`',
      categoria: 'norma',
      queEs: 'El mismo salto. De este no se vuelve.',
      porQue:
        'La instrucción es igual para todas las peticiones. Lo que cambia es el número que lleva `rax`.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'escribir/numero',
      hacia: 'escribir/cruzar',
      explicacion: 'Decide a qué función del núcleo se llega por la puerta de todos.',
    },
    {
      tipo: 'alimenta',
      desde: 'escribir/donde',
      hacia: 'escribir/cruzar',
      explicacion: 'El núcleo busca este descriptor en la lista de los que tiene abiertos el proceso.',
    },
    {
      tipo: 'alimenta',
      desde: 'escribir/que',
      hacia: 'escribir/cruzar',
      explicacion:
        'El núcleo mira que la dirección no sea de su mitad de la memoria y va a buscar allí los bytes.',
    },
    {
      tipo: 'describe',
      desde: 'escribir/cuantos',
      hacia: 'escribir/que',
      explicacion: 'Dice hasta dónde llega el texto, que en la dirección no se ve.',
    },
    {
      tipo: 'precede',
      desde: 'escribir/cruzar',
      hacia: 'salir/numero',
      explicacion: 'Al volver, el procesador sigue aquí. `rax` traía la respuesta y esta línea la borra.',
    },
    {
      tipo: 'controla',
      desde: 'salir/numero',
      hacia: 'salir/cruzar',
      explicacion: 'La misma instrucción de antes, que ahora termina el programa.',
    },
    {
      tipo: 'alimenta',
      desde: 'salir/codigo',
      hacia: 'salir/cruzar',
      explicacion: 'Es el único dato de esta petición, y va en `rdi`, como el primero de la otra.',
    },
    {
      tipo: 'equivale',
      desde: 'escribir/cruzar',
      hacia: 'salir/cruzar',
      explicacion: 'Los mismos dos bytes, `0f 05`. Lo que ocurre depende de los registros.',
    },
  ],
  recorridos: [
    {
      id: 'saludar',
      titulo: 'Qué lee el núcleo de cada registro',
      pasos: [
        {
          pieza: 'escribir/cruzar',
          texto: 'El procesador salta al núcleo. Los demás registros van como estaban.',
        },
        {
          pieza: 'escribir/numero',
          texto: 'Lo primero que mira el núcleo es el número, para saber a qué función llamar.',
        },
        {
          pieza: 'escribir/donde',
          texto: 'Con el 1 busca en la lista de descriptores y encuentra la terminal.',
        },
        { pieza: 'escribir/que', texto: 'Mira que la dirección no sea de la memoria del núcleo.' },
        { pieza: 'escribir/cuantos', texto: 'Copia cinco bytes desde ahí y contesta con un 5.' },
      ],
    },
  ],
  fuentes: [
    { recurso: MANUAL, lugar: '«Architecture calling conventions»' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: 'apéndice A.2.1' },
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§6.8.8, pág. 6-22' },
  ],
};

export default diseccion;
