import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const LD = '06-2026-gnu-ld-linker-manual';
const GCCINT = '06-2026-gcc-internals-manual-gccint';

const texto = `/usr/bin/ld -z relro --hash-style=gnu --build-id
  --eh-frame-hdr -m elf_x86_64 -pie
  -dynamic-linker /lib64/ld-linux-x86-64.so.2
  -o particulas
  /lib/x86_64-linux-gnu/Scrt1.o
  /lib/x86_64-linux-gnu/crti.o
  /usr/lib/gcc/x86_64-linux-gnu/15/crtbeginS.o
  -L/usr/lib/gcc/x86_64-linux-gnu/15
  -L/usr/lib/gcc/x86_64-linux-gnu/15/../../../../lib64
  -L/lib/x86_64-linux-gnu -L/lib/../lib64
  -L/usr/lib/x86_64-linux-gnu -L/usr/lib64
  -L/lib -L/usr/lib
  principal.o fisica.o -lm
  -lgcc --as-needed -lgcc_s --no-as-needed
  -lc
  -lgcc --as-needed -lgcc_s --no-as-needed
  /usr/lib/gcc/x86_64-linux-gnu/15/crtendS.o
  /lib/x86_64-linux-gnu/crtn.o
`;

const renglones = texto.split('\n');

/** Dónde está un trozo de la orden: el renglón, contado desde 1, y lo que pone. */
function sitio(linea: number, trozo: string) {
  const columna = (renglones[linea - 1] ?? '').indexOf(trozo) + 1;
  return { linea, columna, lineaFinal: linea, columnaFinal: columna + trozo.length };
}

const diseccion: Diseccion = {
  id: 'dis-orden-del-enlazador',
  titulo: 'La orden que recibe `ld`',
  pregunta: '¿Qué ha añadido el controlador a los dos objetos y al `-lm` que habías escrito?',
  gramatica: 'bash',
  texto,
  seLee:
    'Haz un ejecutable que se pueda cargar en cualquier dirección y que se llame particulas. Empieza por el código de arranque, sigue con principal.o y fisica.o, busca lo que falte en la biblioteca de matemáticas, en la de GCC y en la de C, y acaba con los dos archivos de cierre.',
  tramos: {
    programa: [sitio(1, '/usr/bin/ld')],
    relro: [sitio(1, '-z relro')],
    identidad: [sitio(1, '--build-id')],
    'indice-de-nombres': [sitio(1, '--hash-style=gnu')],
    desenrollar: [sitio(2, '--eh-frame-hdr')],
    formato: [sitio(2, '-m elf_x86_64')],
    pie: [sitio(2, '-pie')],
    interprete: [sitio(3, '-dynamic-linker /lib64/ld-linux-x86-64.so.2')],
    salida: [sitio(4, '-o particulas')],
    arranque: [sitio(5, '/lib/x86_64-linux-gnu/Scrt1.o')],
    'apertura-de-c': [sitio(6, '/lib/x86_64-linux-gnu/crti.o')],
    'apertura-de-gcc': [sitio(7, '/usr/lib/gcc/x86_64-linux-gnu/15/crtbeginS.o')],
    carpetas: [{ ...sitio(8, '-L/usr/lib/gcc'), lineaFinal: 12, columnaFinal: 20 }],
    tuyos: [sitio(13, 'principal.o fisica.o')],
    matematicas: [sitio(13, '-lm')],
    'ayuda-de-gcc': [
      sitio(14, '-lgcc --as-needed -lgcc_s --no-as-needed'),
      sitio(16, '-lgcc --as-needed -lgcc_s --no-as-needed'),
    ],
    'biblioteca-de-c': [sitio(15, '-lc')],
    'cierre-de-gcc': [sitio(17, '/usr/lib/gcc/x86_64-linux-gnu/15/crtendS.o')],
    'cierre-de-c': [sitio(18, '/lib/x86_64-linux-gnu/crtn.o')],
  },
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'El enlazador',
      ingles: 'linker',
      categoria: 'implementacion',
      queEs: 'El programa al que se llama. Es el de GNU, que no es de Clang ni de GCC.',
      porQue: 'Junta los objetos, decide las direcciones y rellena los huecos.',
      sinElla: 'Quedarían dos objetos sueltos, cada uno con sus nombres por resolver.',
      detalle: [
        'Con `-fuse-ld=lld` el controlador pone aquí el enlazador de LLVM y casi todo lo demás sigue igual.',
      ],
      termino: 'enlazador',
      capitulo: 'enlazador',
    },
    {
      id: 'relro',
      padre: null,
      nombre: '`-z relro`',
      ingles: 'relocation read-only',
      categoria: 'implementacion',
      queEs: 'Pide que las tablas que se rellenan antes de empezar queden después en solo lectura.',
      porQue:
        'Entre ellas están las listas de funciones que se ejecutan antes y después de `main`. Quien consiguiera cambiarlas podría meter la suya.',
      capitulo: 'del-archivo-al-proceso',
      detalle: [
        'Las casillas de `printf` y de `hypotf` se quedan fuera, porque se rellenan más tarde, en la primera llamada. Para protegerlas hace falta también `-z now`. El GCC de Ubuntu lo pasa y Clang no.',
      ],
      cita: { recurso: LD, lugar: '§2.1, `-z relro` y `-z now`' },
    },
    {
      id: 'identidad',
      padre: null,
      nombre: '`--build-id`',
      categoria: 'implementacion',
      queEs: 'Guarda en el ejecutable un número que lo identifica.',
      porQue:
        'Con él se encuentra la información de depuración que corresponde a un ejecutable concreto, aunque se guarde aparte.',
      cita: { recurso: LD, lugar: '§2.1, `--build-id`' },
    },
    {
      id: 'indice-de-nombres',
      padre: null,
      nombre: '`--hash-style=gnu`',
      categoria: 'implementacion',
      queEs: 'Elige el formato del índice con el que el cargador busca los nombres.',
      porQue: 'Hay dos formatos, el antiguo y el de GNU, y basta con uno.',
      cita: { recurso: LD, lugar: '§2.1, `--hash-style`' },
    },
    {
      id: 'desenrollar',
      padre: null,
      nombre: '`--eh-frame-hdr`',
      categoria: 'implementacion',
      queEs: 'Añade un índice de cómo deshacer la pila desde cada punto del código.',
      porQue:
        'Lo usan las excepciones de C++ y los depuradores. En C se pone igual, porque el programa podría llevar algo de C++ dentro.',
      cita: { recurso: LD, lugar: '§2.1, `--eh-frame-hdr`' },
    },
    {
      id: 'formato',
      padre: null,
      nombre: '`-m elf_x86_64`',
      categoria: 'implementacion',
      queEs: 'Para qué procesador y en qué formato se escribe el ejecutable.',
      porQue: 'El mismo `ld` sabe hacer varios, y no adivina cuál quieres.',
    },
    {
      id: 'pie',
      padre: null,
      nombre: '`-pie`',
      ingles: 'position-independent executable',
      categoria: 'implementacion',
      queEs: 'El ejecutable se podrá cargar en cualquier dirección.',
      porQue:
        'Así el sistema puede ponerlo cada vez en un sitio distinto, y a un atacante le cuesta más saber dónde está cada cosa.',
      sinElla: 'El ejecutable tendría que ir siempre en la misma dirección.',
      detalle: [
        'Hace pareja con el `-pic-is-pie` que recibió `cc1`. Si el código no se ha compilado para esto, aquí ya no tiene arreglo.',
      ],
      capitulo: 'del-archivo-al-proceso',
      cita: { recurso: LD, lugar: '§2.1, `-pie`' },
    },
    {
      id: 'interprete',
      padre: null,
      nombre: 'El enlazador dinámico',
      ingles: 'dynamic linker',
      categoria: 'abi',
      queEs:
        'La ruta del programa que traerá las bibliotecas cada vez que se ejecute el nuestro. Se copia tal cual en el ejecutable.',
      porQue:
        'El sistema operativo no sabe de bibliotecas. Solo mira esta ruta y pone en marcha lo que haya en ella.',
      sinElla: 'Nadie buscaría `libm.so.6` ni `libc.so.6` al arrancar.',
      termino: 'cargador',
      capitulo: 'del-archivo-al-proceso',
    },
    {
      id: 'salida',
      padre: null,
      nombre: '`-o particulas`',
      categoria: 'implementacion',
      queEs: 'El nombre del ejecutable.',
      porQue: 'Es una de las pocas cosas que habías escrito tú, y ha llegado sin cambios.',
    },
    {
      id: 'arranque',
      padre: null,
      nombre: '`Scrt1.o`',
      ingles: 'C runtime startup',
      categoria: 'implementacion',
      queEs: 'Un objeto ya compilado que trae la biblioteca de C. Define `_start` y le falta `main`.',
      porQue: 'Alguien tiene que preparar los argumentos, llamar a `main` y recoger lo que devuelve.',
      sinElla: 'El ejecutable no tendría por dónde empezar.',
    },
    {
      id: 'apertura-de-c',
      padre: null,
      nombre: '`crti.o`',
      categoria: 'implementacion',
      queEs: 'El principio de dos funciones, `_init` y `_fini`.',
      porQue: 'Otros objetos podían añadir trozos en medio, y el final viene en `crtn.o`.',
      sinElla: 'A `crtn.o` le faltaría la parte que cierra.',
      cita: { recurso: GCCINT, lugar: '§19.22.5, p. 723' },
    },
    {
      id: 'apertura-de-gcc',
      padre: null,
      nombre: '`crtbeginS.o`',
      categoria: 'implementacion',
      queEs: 'Lo que GCC necesita ejecutar antes de `main`. Clang usa el mismo.',
      porQue: 'Está en la carpeta de GCC porque depende del compilador y no de la biblioteca de C.',
      detalle: [
        'Por eso el paquete de Clang de Ubuntu instala también los archivos de GCC, aunque nunca vayas a llamar a `gcc`.',
      ],
      cita: { recurso: GCCINT, lugar: '§19.22.5, p. 723' },
    },
    {
      id: 'carpetas',
      padre: null,
      nombre: 'Las carpetas',
      categoria: 'implementacion',
      queEs: 'Dónde buscar lo que se pide con `-l`, en el orden en que hay que mirar.',
      porQue:
        '`-lm` es un nombre y no una ruta. Hay sistemas con varias `libm`, una por procesador o por versión.',
      sinElla: '`ld` diría que no encuentra `-lgcc`, que está en la primera.',
      detalle: [
        'Cada `..` sube una carpeta. `15/../../../../lib64` es una manera larga de escribir `/usr/lib64`.',
      ],
    },
    {
      id: 'tuyos',
      padre: null,
      nombre: 'Tus dos objetos',
      categoria: 'implementacion',
      queEs: 'Lo que ha salido de `principal.c` y de `fisica.c`.',
      porQue: 'Es lo único de la orden que está compilado hoy.',
      sinElla: 'Faltaría `main`, y `Scrt1.o` lo echaría de menos.',
      termino: 'archivo-objeto',
    },
    {
      id: 'matematicas',
      padre: null,
      nombre: '`-lm`',
      categoria: 'implementacion',
      queEs: 'La biblioteca de matemáticas, `libm`.',
      porQue: '`fisica.o` pide `hypotf` y ella lo tiene.',
      sinElla: '*undefined reference to* `hypotf`.',
      detalle: ['Sigue en el mismo lugar relativo en que la escribiste, detrás de los objetos.'],
      cita: { recurso: LD, lugar: '§2.1, `-l namespec`' },
    },
    {
      id: 'ayuda-de-gcc',
      padre: null,
      nombre: '`libgcc`, dos veces',
      categoria: 'implementacion',
      queEs:
        'Funciones a las que el compilador llama por su cuenta, como la división de enteros de 128 bits.',
      porQue:
        'El procesador no sabe hacer todas las operaciones de C, y las que faltan se hacen llamando a una función.',
      detalle: [
        'Va antes y después de la biblioteca de C porque cada una puede necesitar a la otra, y las estáticas se miran una sola vez.',
        '`--as-needed` y `--no-as-needed` rodean a `libgcc_s` para que solo se apunte si alguien la usa.',
      ],
    },
    {
      id: 'biblioteca-de-c',
      padre: null,
      nombre: '`-lc`',
      ingles: 'libc',
      categoria: 'implementacion',
      queEs: 'La biblioteca de C. De aquí sale `printf`.',
      porQue: 'La necesitan casi todos los programas, y por eso la añade el controlador sin que se la pidan.',
      sinElla: 'Faltarían `printf` y `__libc_start_main`, la función a la que llama `_start`.',
      termino: 'biblioteca-estandar',
    },
    {
      id: 'cierre-de-gcc',
      padre: null,
      nombre: '`crtendS.o`',
      categoria: 'implementacion',
      queEs: 'La pareja de `crtbeginS.o`.',
      porQue:
        'Marca dónde acaban las listas que empezó el otro, y solo funciona si va detrás de todos los objetos.',
      sinElla: 'Quien recorre esas listas no sabría dónde parar.',
    },
    {
      id: 'cierre-de-c',
      padre: null,
      nombre: '`crtn.o`',
      categoria: 'implementacion',
      queEs: 'El final de `_init` y de `_fini`, dos instrucciones en cada una.',
      porQue: 'Devuelve la pila a su sitio y vuelve. Tiene que ser el último.',
      sinElla: '`_init` empezaría y no tendría un `ret`.',
      cita: { recurso: GCCINT, lugar: '§19.22.5, p. 723' },
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'formato',
      hacia: 'salida',
      explicacion: 'Decide qué clase de archivo se escribe con ese nombre, un ELF de 64 bits para x86-64.',
    },
    {
      tipo: 'describe',
      desde: 'identidad',
      hacia: 'salida',
      explicacion:
        'Es un número que sale del contenido, así que dos ejecutables distintos llevan números distintos.',
    },
    {
      tipo: 'alimenta',
      desde: 'indice-de-nombres',
      hacia: 'interprete',
      explicacion:
        'Es el enlazador dinámico quien lee ese índice, cuando otra biblioteca pregunta por un nombre de este ejecutable.',
    },
    {
      tipo: 'describe',
      desde: 'desenrollar',
      hacia: 'tuyos',
      explicacion: 'Dice, para cada función de tus objetos, dónde quedó guardada la dirección de vuelta.',
    },
    {
      tipo: 'necesita',
      desde: 'ayuda-de-gcc',
      hacia: 'biblioteca-de-c',
      explicacion:
        'La parte de `libgcc` que deshace la pila llama a funciones de la biblioteca de C, como `abort`.',
    },
    {
      tipo: 'necesita',
      desde: 'arranque',
      hacia: 'tuyos',
      explicacion: '`_start` llama a `main`, que está en `principal.o`.',
    },
    {
      tipo: 'necesita',
      desde: 'tuyos',
      hacia: 'matematicas',
      explicacion: '`fisica.o` usa `hypotf`, que está en `libm`.',
    },
    {
      tipo: 'necesita',
      desde: 'tuyos',
      hacia: 'biblioteca-de-c',
      explicacion: '`principal.o` usa `printf`, que está en la biblioteca de C.',
    },
    {
      tipo: 'necesita',
      desde: 'arranque',
      hacia: 'biblioteca-de-c',
      explicacion: 'La función que llama a `main`, `__libc_start_main`, es de la biblioteca de C.',
    },
    {
      tipo: 'necesita',
      desde: 'apertura-de-c',
      hacia: 'cierre-de-c',
      explicacion: 'Una lleva el principio de `_init` y la otra, el final.',
    },
    {
      tipo: 'necesita',
      desde: 'apertura-de-gcc',
      hacia: 'cierre-de-gcc',
      explicacion: 'Una abre las listas y la otra las cierra.',
    },
    {
      tipo: 'controla',
      desde: 'carpetas',
      hacia: 'matematicas',
      explicacion: '`libm` se busca en estas carpetas, y vale la primera que aparezca.',
    },
    {
      tipo: 'necesita',
      desde: 'matematicas',
      hacia: 'interprete',
      explicacion:
        'De `libm` solo queda el nombre en el ejecutable. Quien la trae al arrancar es el enlazador dinámico.',
    },
    {
      tipo: 'necesita',
      desde: 'pie',
      hacia: 'interprete',
      explicacion:
        'En este ejecutable, las direcciones que dependen de dónde se haya cargado las corrige el enlazador dinámico.',
    },
    {
      tipo: 'protege',
      desde: 'relro',
      hacia: 'interprete',
      explicacion:
        'Lo que el enlazador dinámico ha escrito antes de que empiece el programa pasa a ser de solo lectura.',
    },
    {
      tipo: 'controla',
      desde: 'programa',
      hacia: 'salida',
      explicacion: 'Es el archivo que escribe, y si ya había uno con ese nombre lo sustituye.',
    },
  ],
  recorridos: [
    {
      id: 'lo-tuyo',
      titulo: 'Lo que habías escrito tú',
      pasos: [
        { pieza: 'tuyos', texto: 'Los dos objetos, que con `-c` habías dejado hechos.' },
        { pieza: 'matematicas', texto: 'El `-lm`, en el mismo orden.' },
        { pieza: 'salida', texto: 'Y el nombre. Todo lo demás lo ha puesto el controlador.' },
      ],
    },
    {
      id: 'antes-de-main',
      titulo: 'De la primera instrucción a `main`',
      pasos: [
        { pieza: 'interprete', texto: 'Al ejecutar, primero corre este programa, que trae las bibliotecas.' },
        { pieza: 'arranque', texto: 'Después salta a `_start`, la primera instrucción del ejecutable.' },
        { pieza: 'biblioteca-de-c', texto: '`_start` llama a una función de la biblioteca de C.' },
        { pieza: 'tuyos', texto: 'Y esa función llama a tu `main`.' },
      ],
    },
  ],
  fuentes: [
    { recurso: LD, lugar: '§2.1' },
    { recurso: GCCINT, lugar: '§19.22.5, p. 723' },
  ],
};

export default diseccion;
