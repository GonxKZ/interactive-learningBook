/**
 * El código es el de `kernel/proc.h` de xv6, con el `#define` de `kernel/param.h`.
 * Copyright (c) 2006-2024 Frans Kaashoek, Robert Morris, Russ Cox, MIT. Licencia MIT, que está entera en
 * `ejemplos/procesos/la-ficha/LICENSE-xv6.txt`.
 */
import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const XV6 = '03-libro-2025-xv6-riscv-rev5';

const texto = `#define NOFILE 16  // open files per process

enum procstate { UNUSED, USED, SLEEPING, RUNNABLE, RUNNING, ZOMBIE };

// Per-process state
struct proc {
  struct spinlock lock;

  // p->lock must be held when using these:
  enum procstate state; // Process state
  void *chan;           // If non-zero, sleeping on chan
  int killed;           // If non-zero, have been killed
  int xstate;           // Exit status to be returned to parent's wait
  int pid;              // Process ID

  // wait_lock must be held when using this:
  struct proc *parent; // Parent process

  // these are private to the process, so p->lock need not be held.
  uint64 kstack;               // Virtual address of kernel stack
  uint64 sz;                   // Size of process memory (bytes)
  pagetable_t pagetable;       // User page table
  struct trapframe *trapframe; // data page for trampoline.S
  struct context context;      // swtch() here to run process
  struct file *ofile[NOFILE];  // Open files
  struct inode *cwd;           // Current directory
  char name[16];               // Process name (debugging)
};
`;

const diseccion: Diseccion = {
  id: 'dis-struct-proc',
  titulo: 'Todo lo que xv6 sabe de un proceso',
  pregunta: '¿Qué hay que apuntar de un programa para poder pararlo y seguirlo como si nada?',
  gramatica: 'c',
  texto,
  seLee:
    'Una ficha con un cerrojo, el estado, lo que espera, si está condenado, con qué acabó, su número, su padre, su pila dentro del núcleo, su memoria, sus registros, los archivos que tiene abiertos, la carpeta en la que está y su nombre.',
  tramos: {
    nofile: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 18 }],
    estados: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 70 }],
    'estados/libre': [{ linea: 3, columna: 18, lineaFinal: 3, columnaFinal: 30 }],
    'estados/dormido': [{ linea: 3, columna: 32, lineaFinal: 3, columnaFinal: 40 }],
    'estados/listo': [{ linea: 3, columna: 42, lineaFinal: 3, columnaFinal: 50 }],
    'estados/en-marcha': [{ linea: 3, columna: 52, lineaFinal: 3, columnaFinal: 59 }],
    'estados/zombi': [{ linea: 3, columna: 61, lineaFinal: 3, columnaFinal: 67 }],
    ficha: [{ linea: 6, columna: 1, lineaFinal: 28, columnaFinal: 3 }],
    'ficha/cerrojo': [{ linea: 7, columna: 3, lineaFinal: 7, columnaFinal: 24 }],
    'ficha/estado': [{ linea: 10, columna: 3, lineaFinal: 10, columnaFinal: 24 }],
    'ficha/espera': [{ linea: 11, columna: 3, lineaFinal: 11, columnaFinal: 14 }],
    'ficha/sentencia': [{ linea: 12, columna: 3, lineaFinal: 12, columnaFinal: 14 }],
    'ficha/codigo': [{ linea: 13, columna: 3, lineaFinal: 13, columnaFinal: 14 }],
    'ficha/pid': [{ linea: 14, columna: 3, lineaFinal: 14, columnaFinal: 11 }],
    'ficha/padre': [{ linea: 17, columna: 3, lineaFinal: 17, columnaFinal: 23 }],
    'ficha/pila-del-nucleo': [{ linea: 20, columna: 3, lineaFinal: 20, columnaFinal: 17 }],
    'ficha/tamano': [{ linea: 21, columna: 3, lineaFinal: 21, columnaFinal: 13 }],
    'ficha/tablas': [{ linea: 22, columna: 3, lineaFinal: 22, columnaFinal: 25 }],
    'ficha/registros': [{ linea: 23, columna: 3, lineaFinal: 23, columnaFinal: 31 }],
    'ficha/contexto': [{ linea: 24, columna: 3, lineaFinal: 24, columnaFinal: 26 }],
    'ficha/archivos': [{ linea: 25, columna: 3, lineaFinal: 25, columnaFinal: 30 }],
    'ficha/carpeta': [{ linea: 26, columna: 3, lineaFinal: 26, columnaFinal: 21 }],
    'ficha/nombre': [{ linea: 27, columna: 3, lineaFinal: 27, columnaFinal: 17 }],
  },
  piezas: [
    {
      id: 'nofile',
      padre: null,
      nombre: '`NOFILE`',
      categoria: 'implementacion',
      queEs: 'Un nombre para el número 16, los archivos que un proceso puede tener abiertos a la vez.',
      porQue:
        'El número hace falta aquí, en `fork` y en cada llamada que busca un hueco. Con un nombre se cambia en un solo sitio.',
      sinElla: 'El array de archivos abiertos no tendría tamaño y la ficha no se podría declarar.',
      detalle: [
        'El preprocesador lo sustituye por `16` antes de que el compilador vea nada.',
        'Linux empieza con una tabla de 64 filas y la agranda cuando hace falta, hasta el límite del proceso.',
      ],
    },
    {
      id: 'estados',
      padre: null,
      nombre: 'Los seis estados',
      categoria: 'implementacion',
      queEs: 'Una lista cerrada de palabras. Detrás de cada una hay un número, del 0 al 5.',
      porQue:
        'Con palabras se lee qué le pasa a un proceso. C no comprueba que el número sea uno de estos seis, y es el núcleo quien se cuida de no poner otro.',
      sinElla: 'El campo `state` no tendría tipo.',
      cita: { recurso: XV6, lugar: '§2.5, pág. 27' },
    },
    {
      id: 'estados/libre',
      padre: 'estados',
      nombre: '`UNUSED` y `USED`',
      categoria: 'implementacion',
      queEs: 'Una ficha en blanco, y una recién cogida que todavía se está rellenando.',
      porQue:
        'xv6 tiene 64 fichas hechas desde el arranque. Crear un proceso es buscar una en blanco, y `USED` evita que otro la coja a medias.',
    },
    {
      id: 'estados/dormido',
      padre: 'estados',
      nombre: '`SLEEPING`',
      categoria: 'implementacion',
      queEs: 'Bloqueado. No puede seguir hasta que ocurra algo.',
      porQue: 'Darle el procesador sería tirar un turno, así que el núcleo se lo salta.',
    },
    {
      id: 'estados/listo',
      padre: 'estados',
      nombre: '`RUNNABLE`',
      categoria: 'implementacion',
      queEs: 'Listo. Podría ejecutarse ahora mismo y no le ha tocado.',
      porQue: 'Entre los que están así elige el núcleo cada vez que se queda libre un procesador.',
    },
    {
      id: 'estados/en-marcha',
      padre: 'estados',
      nombre: '`RUNNING`',
      categoria: 'implementacion',
      queEs: 'Un procesador está ejecutando sus instrucciones.',
      porQue: 'Hay como mucho uno por procesador, y nadie más debe cogerlo mientras tanto.',
    },
    {
      id: 'estados/zombi',
      padre: 'estados',
      nombre: '`ZOMBIE`',
      categoria: 'implementacion',
      queEs: 'Ha terminado. Solo queda la ficha, porque su padre no ha preguntado aún cómo acabó.',
      porQue: 'Si la ficha se borrara al terminar, no habría dónde guardar el código de salida.',
      cita: { recurso: XV6, lugar: '§9.4, pág. 85' },
    },
    {
      id: 'ficha',
      padre: null,
      nombre: 'La ficha de un proceso',
      ingles: 'process control block',
      categoria: 'implementacion',
      queEs:
        'Un `struct` de 360 bytes por cada proceso, en la memoria del núcleo, donde el proceso no llega.',
      porQue:
        'El núcleo tiene que acordarse de cada programa mientras ejecuta los demás, y tiene que poder fiarse de lo apuntado.',
      termino: 'proceso',
      cita: { recurso: XV6, lugar: '§2.5, págs. 26 y 27' },
    },
    {
      id: 'ficha/cerrojo',
      padre: 'ficha',
      nombre: '`lock`',
      categoria: 'implementacion',
      queEs: 'Un cerrojo. Solo puede tenerlo un procesador a la vez.',
      porQue:
        'Un procesador puede estar quitándole el turno a este proceso mientras otro intenta matarlo. Sin orden, la ficha quedaría a medias.',
      capitulo: 'cerrojos',
    },
    {
      id: 'ficha/estado',
      padre: 'ficha',
      nombre: '`state`',
      categoria: 'implementacion',
      queEs: 'En cuál de los seis estados está.',
      porQue: 'Es lo primero que mira el núcleo cuando busca a quién darle el procesador.',
    },
    {
      id: 'ficha/espera',
      padre: 'ficha',
      nombre: '`chan`',
      categoria: 'implementacion',
      queEs:
        'Qué está esperando. Es una dirección cualquiera que hace de contraseña, por ejemplo la de la tubería vacía.',
      porQue:
        'Cuando llegan datos a esa tubería, el núcleo recorre las fichas y despierta a los que tengan apuntada esa misma dirección.',
      detalle: ['Es un `void *` porque da igual a qué apunte. Nunca se sigue, solo se compara.'],
    },
    {
      id: 'ficha/sentencia',
      padre: 'ficha',
      nombre: '`killed`',
      categoria: 'implementacion',
      queEs: 'Un aviso de que tiene que morir.',
      porQue:
        'Matarlo de golpe sería peligroso, porque podría estar dentro del núcleo con un cerrojo cogido. Se apunta aquí, y muere él mismo la próxima vez que vaya a volver al modo usuario. Si estaba dormido, xv6 lo despierta para que llegue hasta ahí.',
      cita: { recurso: XV6, lugar: '§9.4, pág. 85' },
    },
    {
      id: 'ficha/codigo',
      padre: 'ficha',
      nombre: '`xstate`',
      categoria: 'implementacion',
      queEs: 'Con qué código terminó: lo que devolvió su `main` o le dio a `exit`, y −1 si lo mataron.',
      porQue: 'Su padre lo preguntará más tarde, cuando de él ya no quede nada más que esta ficha.',
      termino: 'codigo-de-salida',
    },
    {
      id: 'ficha/pid',
      padre: 'ficha',
      nombre: '`pid`',
      categoria: 'implementacion',
      queEs: 'Su número.',
      porQue:
        'Los programas no pueden manejar punteros a esta memoria. Cuando uno quiere hablar de otro, da este número y el núcleo busca la ficha.',
    },
    {
      id: 'ficha/padre',
      padre: 'ficha',
      nombre: '`parent`',
      categoria: 'implementacion',
      queEs: 'La ficha del proceso que lo creó.',
      porQue: 'Al terminar hay que saber a quién avisar.',
      detalle: [
        'Con este puntero basta para dibujar el árbol entero. Para encontrar a los hijos de alguien, xv6 recorre las 64 fichas y mira cuáles lo tienen apuntado aquí.',
      ],
    },
    {
      id: 'ficha/pila-del-nucleo',
      padre: 'ficha',
      nombre: '`kstack`',
      categoria: 'implementacion',
      queEs: 'Dónde está la pila que usa el núcleo cuando trabaja para este proceso.',
      porQue:
        'El proceso puede haber estropeado la suya. Y si se queda bloqueado a mitad de una llamada, lo que estaba haciendo el núcleo por él tiene que guardarse en algún sitio que no use nadie más.',
      termino: 'pila',
      cita: { recurso: XV6, lugar: '§2.5, pág. 27' },
    },
    {
      id: 'ficha/tamano',
      padre: 'ficha',
      nombre: '`sz`',
      categoria: 'implementacion',
      queEs: 'Cuántos bytes ocupa su memoria.',
      porQue: '`fork` tiene que saber cuánto hay que copiar.',
    },
    {
      id: 'ficha/tablas',
      padre: 'ficha',
      nombre: '`pagetable`',
      categoria: 'implementacion',
      queEs: 'Las tablas que dicen en qué parte de la memoria física está cada trozo de la suya.',
      porQue:
        'El procesador las usa en cada acceso. Al cambiar de proceso se cambian las tablas, y con ellas la memoria que se ve.',
      capitulo: 'traducir-direcciones',
      cita: { recurso: XV6, lugar: '§2.5, pág. 27' },
    },
    {
      id: 'ficha/registros',
      padre: 'ficha',
      nombre: '`trapframe`',
      categoria: 'implementacion',
      queEs: 'Los registros del programa, copiados tal como estaban al entrar en el núcleo.',
      porQue: 'El núcleo va a usar los mismos registros, así que primero guarda los del programa.',
      detalle: ['`fork` hace volver al hijo con un 0 escribiéndolo aquí, en la copia de `a0`.'],
      cita: { recurso: XV6, lugar: '§4.2' },
    },
    {
      id: 'ficha/contexto',
      padre: 'ficha',
      nombre: '`context`',
      categoria: 'implementacion',
      queEs: 'Catorce registros más, los que tenía el núcleo cuando dejó de trabajar para este proceso.',
      porQue: 'Sirven para seguir por ese punto cuando le vuelva a tocar.',
      capitulo: 'hilos',
    },
    {
      id: 'ficha/archivos',
      padre: 'ficha',
      nombre: '`ofile`',
      categoria: 'implementacion',
      queEs: 'Dieciséis punteros, uno por cada descriptor, a los archivos que tiene abiertos.',
      porQue: 'El número que devuelve `open` es la posición en este array.',
      termino: 'descriptor-de-archivo',
      cita: { recurso: XV6, lugar: '§1.2' },
    },
    {
      id: 'ficha/carpeta',
      padre: 'ficha',
      nombre: '`cwd`',
      categoria: 'implementacion',
      queEs: 'La carpeta en la que está.',
      porQue: '`open("notas.txt")` no dice en qué carpeta. Se busca en esta.',
    },
    {
      id: 'ficha/nombre',
      padre: 'ficha',
      nombre: '`name`',
      categoria: 'implementacion',
      queEs: 'El nombre del programa, cortado a quince letras.',
      porQue: 'Para que lo lea una persona. El núcleo no lo usa para nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'ficha/archivos',
      hacia: 'nofile',
      explicacion: 'Es el tamaño del array, y tiene que saberse al compilar.',
    },
    {
      tipo: 'necesita',
      desde: 'ficha/estado',
      hacia: 'estados',
      explicacion: 'El campo solo puede valer una de estas palabras.',
    },
    {
      tipo: 'protege',
      desde: 'ficha/cerrojo',
      hacia: 'ficha/estado',
      explicacion:
        'Hay que tenerlo para leer o cambiar el estado, y también `chan`, `killed`, `xstate` y `pid`.',
    },
    {
      tipo: 'describe',
      desde: 'ficha/espera',
      hacia: 'estados/dormido',
      explicacion: 'Un proceso bloqueado siempre espera algo, y este campo dice qué.',
    },
    {
      tipo: 'describe',
      desde: 'ficha/codigo',
      hacia: 'estados/zombi',
      explicacion: 'Es lo único que interesa ya de un proceso que ha terminado.',
    },
    {
      tipo: 'apunta',
      desde: 'ficha/padre',
      hacia: 'ficha',
      explicacion: 'A otra ficha como esta, la del proceso que llamó a `fork`.',
    },
    {
      tipo: 'describe',
      desde: 'ficha/tamano',
      hacia: 'ficha/tablas',
      explicacion: 'Dice hasta dónde hay que mirar en ellas.',
    },
    {
      tipo: 'precede',
      desde: 'estados/libre',
      hacia: 'estados/listo',
      explicacion: '`fork` coge una ficha en blanco, la rellena y la deja en la cola.',
    },
    {
      tipo: 'precede',
      desde: 'estados/listo',
      hacia: 'estados/en-marcha',
      explicacion: 'Solo se empieza a ejecutar a quien estaba en la cola de los listos.',
    },
    {
      tipo: 'precede',
      desde: 'ficha/sentencia',
      hacia: 'estados/zombi',
      explicacion: 'Quien lleva este aviso termina en cuanto vaya a volver al modo usuario.',
    },
    {
      tipo: 'describe',
      desde: 'ficha/pid',
      hacia: 'ficha',
      explicacion: 'Es como la llaman los programas, que no pueden dar su dirección.',
    },
    {
      tipo: 'describe',
      desde: 'ficha/nombre',
      hacia: 'ficha',
      explicacion: 'Es como la llaman las personas en un listado. Puede haber muchas con el mismo.',
    },
    {
      tipo: 'precede',
      desde: 'ficha/registros',
      hacia: 'ficha/contexto',
      explicacion:
        'Los del programa se guardan al entrar en el núcleo. Los del núcleo, más tarde, y solo si le da el procesador a otro.',
    },
    {
      tipo: 'apunta',
      desde: 'ficha/contexto',
      hacia: 'ficha/pila-del-nucleo',
      explicacion: 'Uno de los catorce registros es el puntero de pila, y señala un punto de esta.',
    },
    {
      tipo: 'alimenta',
      desde: 'ficha/carpeta',
      hacia: 'ficha/archivos',
      explicacion:
        '`open` empieza a buscar por aquí los nombres que no llevan una barra delante, y lo que encuentra acaba en el array.',
    },
  ],
  recorridos: [
    {
      id: 'fork-campo-a-campo',
      titulo: 'Lo que hace `fork` con cada campo',
      pasos: [
        {
          pieza: 'estados/libre',
          texto: 'Busca una ficha en blanco entre las 64 y la marca como `USED`.',
        },
        { pieza: 'ficha/pid', texto: 'Le pone un número que no haya usado nadie.' },
        {
          pieza: 'ficha/tablas',
          texto:
            'Copia toda la memoria del padre en páginas nuevas y apunta en unas tablas nuevas dónde están.',
        },
        {
          pieza: 'ficha/registros',
          texto:
            'Copia los registros del padre, así que el hijo está en la misma instrucción. Luego cambia uno, `a0`, y pone un 0. Es lo que `fork` devolverá en el hijo.',
        },
        {
          pieza: 'ficha/archivos',
          texto:
            'Copia los dieciséis punteros. Desde aquí, los dos procesos comparten los archivos que estuvieran abiertos.',
        },
        { pieza: 'ficha/padre', texto: 'Apunta quién es el padre.' },
        {
          pieza: 'estados/listo',
          texto:
            'Pasa el estado a `RUNNABLE`. Desde aquí el hijo puede ejecutarse, y puede que lo haga antes de que el padre vuelva de `fork`.',
        },
      ],
    },
    {
      id: 'lo-que-queda-al-morir',
      titulo: 'Lo que queda cuando termina',
      pasos: [
        { pieza: 'ficha/archivos', texto: 'Se cierran todos sus archivos y suelta la carpeta.' },
        { pieza: 'ficha/codigo', texto: 'Se apunta el código de salida.' },
        { pieza: 'estados/zombi', texto: 'El estado pasa a `ZOMBIE` y se despierta al padre.' },
        {
          pieza: 'ficha/padre',
          texto:
            'Si el padre ha terminado antes, este campo apunta ya a otro proceso, el primero que arrancó.',
        },
        {
          pieza: 'ficha/tablas',
          texto:
            'En xv6, la memoria la libera el padre cuando llama a `wait`. Un proceso no puede tirar la pila sobre la que está de pie. Linux suelta antes la del programa, y deja para el final esa pila.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: XV6, lugar: '§2.5, §4.2 y §9.4' }],
};

export default diseccion;
