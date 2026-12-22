import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const GCC = { recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar: '§3.2' };
const C23 = '04-especificacion-2024-wg14-c23-n3220';

/** Lo que ocupa un archivo, tal como lo ha medido `ejemplos/leer-un-programa/etapas`. */
const bytes = (valor: string): Cifra => ({
  nombre: 'Tamaño',
  valor: `${valor} bytes`,
  categoria: 'observacion',
  matiz: 'con GCC 15.2 y `-O0`, en un Linux de 64 bits',
});

const lamina: Lamina = {
  id: 'lam-del-texto-al-programa',
  titulo: 'De `particulas.c` a `particulas`',
  pregunta:
    '¿Qué le pasa a una llamada a `printf` por el camino, desde que la escribes hasta que se ejecuta?',
  omite: [
    'GCC hace las cuatro etapas de una vez y borra los archivos de en medio. Aquí se han pedido de una en una para poder verlos.',
    'De cada archivo se enseña el sitio de la primera llamada a `printf`. Las otras seis siguen el mismo camino.',
    'El ejecutable lleva también cosas que ha puesto el enlazador para arrancar y para acabar, y de ellas solo se señala el arranque.',
  ],
  fuentes: [GCC, { recurso: C23, lugar: '§5.1.1.2' }],
  piezas: [
    {
      id: 'fuente',
      padre: null,
      nombre: '`particulas.c`',
      categoria: 'norma',
      queEs: 'El texto que ha escrito una persona. Es lo único de esta lámina que se toca a mano.',
      porQue: 'Se escribe para que lo lea alguien, y por eso lleva nombres, comentarios y sangría.',
      sinElla:
        'No habría de dónde sacar el programa. El ejecutable ya hecho seguiría funcionando, pero no se podría cambiar.',
      termino: 'codigo-fuente',
      cifras: [bytes('2614')],
    },
    {
      id: 'fuente/llamada',
      padre: 'fuente',
      nombre: 'La línea 25',
      categoria: 'norma',
      queEs: '`printf("t=%d %s\\n", t, fila);`, la orden de escribir una fila de la hoja.',
      porQue: 'Es la línea que se sigue por toda la lámina, encendida en cada hoja.',
    },
    {
      id: 'preprocesador',
      padre: null,
      nombre: 'Preprocesador',
      ingles: 'preprocessor',
      categoria: 'norma',
      queEs: 'Obedece las líneas que empiezan por `#`, quita los comentarios y deja un texto nuevo.',
      porQue: 'Así un programa puede traer las declaraciones de otros sin copiarlas a mano.',
      sinElla: 'El compilador se encontraría con `#include` y con `ANCHO`, y no sabría qué son.',
      capitulo: 'unidades-de-traduccion',
      cita: { recurso: C23, lugar: '§5.1.1.2, fases 3 y 4' },
    },
    {
      id: 'preprocesado',
      padre: null,
      nombre: '`particulas.i`',
      categoria: 'implementacion',
      queEs: 'El mismo programa sin comentarios ni `#define`, con todo lo que ha traído `#include` delante.',
      porQue: 'El compilador necesita un solo texto en el que todo esté ya presentado.',
      sinElla: 'El compilador no tendría qué leer.',
      cifras: [bytes('16\u202F955')],
    },
    {
      id: 'preprocesado/cabecera',
      padre: 'preprocesado',
      nombre: 'Lo que trae `stdio.h`',
      categoria: 'implementacion',
      queEs: 'Las declaraciones de la biblioteca. Una de ellas es la de `printf`.',
      porQue:
        'Dice cuántos argumentos admite `printf` y qué devuelve, para que el compilador pueda revisar cada llamada.',
      sinElla:
        'GCC se negaría a compilar, porque en C23 no se puede llamar a una función que nadie ha declarado.',
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '14\u202F993 bytes, casi nueve de cada diez',
          categoria: 'observacion',
          matiz: 'con la biblioteca de C de GNU',
        },
      ],
    },
    {
      id: 'preprocesado/llamada',
      padre: 'preprocesado',
      nombre: 'La llamada, igual',
      categoria: 'norma',
      queEs: 'La línea 25 ha pasado sin cambios. Solo está mucho más abajo.',
      porQue: 'El preprocesador trabaja con palabras y no sabe qué es una llamada.',
    },
    {
      id: 'compilador',
      padre: null,
      nombre: 'Compilador',
      ingles: 'compiler',
      categoria: 'norma',
      queEs:
        'Lee el texto entero, comprueba que tiene sentido y escribe las instrucciones que hacen lo que dice.',
      porQue:
        'Pasar de `for` y de `struct` a sumas y copias es la parte difícil, y aquí se hace una vez para todas las ejecuciones.',
      sinElla: 'Habría que escribir a mano cada instrucción, y otra vez entera para cada procesador.',
      termino: 'compilador',
      capitulo: 'compilar-un-programa-en-c',
    },
    {
      id: 'ensamblador',
      padre: null,
      nombre: '`particulas.s`',
      ingles: 'assembly',
      categoria: 'implementacion',
      queEs: 'Las instrucciones del procesador, escritas todavía con letras y una por línea.',
      porQue: 'Se puede leer y comparar. Es donde se mira lo que ha decidido el compilador.',
      sinElla: 'El ensamblador no tendría qué traducir.',
      capitulo: 'leer-ensamblador',
      cifras: [bytes('6390')],
    },
    {
      id: 'ensamblador/llamada',
      padre: 'ensamblador',
      nombre: '`call printf@PLT`',
      categoria: 'implementacion',
      queEs:
        'La línea 25 se ha convertido en unas cuantas instrucciones que preparan los argumentos y en esta, que salta a `printf`.',
      porQue: 'Aquí la función sigue siendo un nombre. Dónde está no lo sabe todavía nadie.',
    },
    {
      id: 'programa-ensamblador',
      padre: null,
      nombre: 'Ensamblador',
      ingles: 'assembler',
      categoria: 'implementacion',
      queEs: 'Cambia cada instrucción escrita con letras por los bytes que entiende el procesador.',
      porQue: 'Es una traducción de uno a uno, casi con un diccionario.',
      sinElla: 'Habría que buscar en el manual los bytes de cada instrucción.',
    },
    {
      id: 'objeto',
      padre: null,
      nombre: '`particulas.o`',
      ingles: 'object file',
      categoria: 'abi',
      queEs:
        'Las instrucciones ya en bytes, con los huecos de lo que falta y una lista que dice dónde está cada uno.',
      porQue: 'Un programa se puede compilar por partes, y una parte no sabe dónde acabarán las otras.',
      sinElla: 'El enlazador no tendría nada que juntar.',
      cifras: [bytes('3352')],
    },
    {
      id: 'objeto/hueco',
      padre: 'objeto',
      nombre: '`e8 00 00 00 00`',
      categoria: 'implementacion',
      queEs:
        'La misma llamada. `e8` es «llama a», y los cuatro ceros son el sitio de la distancia hasta `printf`.',
      porQue: 'El ensamblador deja el hueco porque no tiene con qué rellenarlo.',
    },
    {
      id: 'objeto/nota',
      padre: 'objeto',
      nombre: 'La lista de huecos',
      ingles: 'relocation',
      categoria: 'abi',
      queEs:
        'Dieciocho líneas, una por hueco. La de esta llamada dice «en ese hueco va la distancia hasta `printf`».',
      porQue: 'Sin ella no se distinguiría un hueco de cuatro ceros de verdad.',
      sinElla: 'El hueco se quedaría a cero, y la llamada saltaría a la instrucción de al lado.',
    },
    {
      id: 'enlazador',
      padre: null,
      nombre: 'Enlazador',
      ingles: 'linker',
      categoria: 'norma',
      queEs: 'Junta los archivos objeto, les da su lugar definitivo y rellena los huecos.',
      porQue:
        'Es el primero que ve el programa entero, y el primero que puede decir a qué distancia está cada cosa.',
      sinElla: 'Cada archivo se quedaría con sus huecos, y no habría nada que ejecutar.',
      cita: { recurso: C23, lugar: '§5.1.1.2, fase 8' },
    },
    {
      id: 'ejecutable',
      padre: null,
      nombre: '`particulas`',
      ingles: 'executable',
      categoria: 'abi',
      queEs: 'El archivo que se pone en marcha con `./particulas`.',
      porQue: 'Lleva todo lo que el sistema operativo necesita para cargarlo, y ya no hace falta el texto.',
      sinElla: 'No habría programa que ejecutar.',
      termino: 'ejecutable',
      cifras: [
        bytes('16\u202F104'),
        {
          nombre: 'Relleno',
          valor: '8027 bytes, casi la mitad',
          categoria: 'observacion',
          matiz:
            'ceros entre un trozo y el siguiente, para que cada uno empiece donde le conviene al sistema',
        },
      ],
    },
    {
      id: 'ejecutable/llamada',
      padre: 'ejecutable',
      nombre: '`e8 64 fe ff ff`',
      categoria: 'implementacion',
      queEs:
        'La llamada con su hueco relleno. Es una distancia hacia atrás, 412 bytes antes de la instrucción siguiente.',
      porQue: 'Lo que hay ahí es una parada intermedia, porque `printf` no está en este archivo.',
    },
    {
      id: 'ejecutable/parada',
      padre: 'ejecutable',
      nombre: 'La parada de `printf`',
      ingles: 'procedure linkage table',
      categoria: 'abi',
      queEs:
        'Un salto que lleva a la dirección que haya apuntada en una casilla. La casilla se rellena al arrancar.',
      porQue:
        'Con una sola parada, las siete llamadas a `printf` se arreglan apuntando una dirección una vez.',
      sinElla: 'Habría que corregir cada llamada del programa al arrancar.',
    },
    {
      id: 'ejecutable/arranque',
      padre: 'ejecutable',
      nombre: 'El arranque',
      categoria: 'implementacion',
      queEs: 'Unas instrucciones que tú no has escrito, `_start`. Preparan lo necesario y llaman a `main`.',
      porQue: 'Alguien tiene que llamar a `main` y recoger lo que devuelve.',
    },
    {
      id: 'biblioteca',
      padre: null,
      nombre: 'La biblioteca de C',
      ingles: 'libc',
      categoria: 'implementacion',
      queEs: 'Otro archivo, que ya estaba en el ordenador, con el código de `printf` dentro.',
      porQue:
        'Casi todos los programas la usan. Con una sola copia para todos no hay que meterla en cada uno.',
      sinElla: 'Al arrancar sale un error y no se llega a `main`.',
      termino: 'biblioteca-estandar',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'fuente',
      hacia: 'preprocesador',
      explicacion: 'Lee el archivo línea a línea.',
    },
    {
      tipo: 'alimenta',
      desde: 'preprocesador',
      hacia: 'preprocesado',
      explicacion: 'Escribe un texto más de seis veces mayor, casi todo declaraciones de la biblioteca.',
    },
    {
      tipo: 'alimenta',
      desde: 'preprocesado',
      hacia: 'compilador',
      explicacion: 'Le llega un solo texto en el que ya no hay ninguna línea que empiece por `#include`.',
    },
    {
      tipo: 'alimenta',
      desde: 'compilador',
      hacia: 'ensamblador',
      explicacion: 'De las declaraciones de `stdio.h` no queda nada. Solo servían para comprobar.',
    },
    {
      tipo: 'alimenta',
      desde: 'ensamblador',
      hacia: 'programa-ensamblador',
      explicacion: 'Lee una instrucción por línea.',
    },
    {
      tipo: 'alimenta',
      desde: 'programa-ensamblador',
      hacia: 'objeto',
      explicacion: 'Escribe los bytes y apunta dónde ha dejado huecos.',
    },
    {
      tipo: 'alimenta',
      desde: 'objeto',
      hacia: 'enlazador',
      explicacion: 'Si el programa estuviera repartido en varios archivos, aquí entrarían todos.',
    },
    {
      tipo: 'alimenta',
      desde: 'enlazador',
      hacia: 'ejecutable',
      explicacion: 'Coloca cada parte en su lugar y escribe las distancias.',
    },
    {
      tipo: 'transforma',
      desde: 'fuente/llamada',
      hacia: 'preprocesado/llamada',
      explicacion: 'No cambia ni una letra.',
    },
    {
      tipo: 'transforma',
      desde: 'preprocesado/llamada',
      hacia: 'ensamblador/llamada',
      explicacion: 'De una línea salen varias. La última es la que salta.',
    },
    {
      tipo: 'transforma',
      desde: 'ensamblador/llamada',
      hacia: 'objeto/hueco',
      explicacion: 'La palabra `call` pasa a ser el byte `e8`, y el nombre, cuatro ceros.',
    },
    {
      tipo: 'transforma',
      desde: 'objeto/hueco',
      hacia: 'ejecutable/llamada',
      explicacion: 'Los cuatro ceros pasan a ser `64 fe ff ff`.',
    },
    {
      tipo: 'describe',
      desde: 'objeto/nota',
      hacia: 'objeto/hueco',
      explicacion: 'Dice en qué byte está el hueco y qué nombre le toca.',
    },
    {
      tipo: 'necesita',
      desde: 'enlazador',
      hacia: 'objeto/nota',
      explicacion: 'Es la lista de lo que tiene que rellenar.',
    },
    {
      tipo: 'describe',
      desde: 'preprocesado/cabecera',
      hacia: 'preprocesado/llamada',
      explicacion: 'Con esa declaración el compilador comprueba la llamada antes de traducirla.',
    },
    {
      tipo: 'apunta',
      desde: 'ejecutable/llamada',
      hacia: 'ejecutable/parada',
      explicacion: 'La distancia que ha escrito el enlazador lleva hasta aquí.',
    },
    {
      tipo: 'apunta',
      desde: 'ejecutable/parada',
      hacia: 'biblioteca',
      explicacion: 'Al arrancar se apunta en la casilla dónde ha quedado `printf`.',
    },
    {
      tipo: 'necesita',
      desde: 'ejecutable',
      hacia: 'biblioteca',
      explicacion: 'Lleva escrito que hace falta `libc.so.6`. Si no aparece, no arranca.',
    },
    {
      tipo: 'precede',
      desde: 'ejecutable/arranque',
      hacia: 'ejecutable/llamada',
      explicacion: 'Primero corre el arranque, que llama a `main`, y `main` acaba llegando a la llamada.',
    },
  ],
  recorridos: [
    {
      id: 'una-llamada',
      titulo: 'Una llamada a `printf`, de la línea 25 a la biblioteca',
      pasos: [
        { pieza: 'fuente/llamada', texto: 'Escribes la llamada en la línea 25.' },
        { pieza: 'preprocesado/llamada', texto: 'El preprocesador la copia tal cual, 565 líneas más abajo.' },
        {
          pieza: 'preprocesado/cabecera',
          texto: 'Antes ha puesto la declaración de `printf`, que estaba en `stdio.h`.',
        },
        {
          pieza: 'ensamblador/llamada',
          texto:
            'El compilador comprueba la llamada y la traduce. Al final salta a algo que se llama `printf`.',
        },
        { pieza: 'objeto/hueco', texto: 'El ensamblador escribe `e8` y deja cuatro bytes vacíos.' },
        { pieza: 'objeto/nota', texto: 'En una lista aparte apunta qué va en ese hueco.' },
        { pieza: 'ejecutable/llamada', texto: 'El enlazador lo rellena con una distancia.' },
        {
          pieza: 'ejecutable/parada',
          texto: 'Al ejecutar, la llamada llega a la parada, que mira su casilla.',
        },
        {
          pieza: 'biblioteca',
          texto: 'Y desde ahí se salta a `printf`, que estaba en otro archivo y es quien escribe la fila.',
        },
      ],
    },
    {
      id: 'los-archivos',
      titulo: 'Los cinco archivos, por su tamaño',
      pasos: [
        { pieza: 'fuente', texto: 'El texto ocupa 2614 bytes, con comentarios y todo.' },
        { pieza: 'preprocesado', texto: 'Al traer las declaraciones de la biblioteca pasa a 16\u202F955.' },
        { pieza: 'ensamblador', texto: 'Las instrucciones escritas con letras ocupan 6390.' },
        { pieza: 'objeto', texto: 'En bytes caben en 3352, contando la lista de huecos.' },
        {
          pieza: 'ejecutable',
          texto:
            'El ejecutable vuelve a crecer, hasta 16\u202F104. Casi la mitad, 8027 bytes, es relleno entre un trozo y el siguiente.',
        },
      ],
    },
  ],
};

export default lamina;
