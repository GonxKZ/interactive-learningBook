import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const compilador = (lugar: string): Cita => ({ recurso: '09-2026-cpython-compiler', lugar });
const codigo = (lugar: string): Cita => ({ recurso: '09-2026-cpython-code-objects', lugar });
const interprete = (lugar: string): Cita => ({ recurso: '09-2026-cpython-interpreter', lugar });
const gramatica = (lugar: string): Cita => ({
  recurso: '06-2026-python-full-grammar-specification',
  lugar,
});
const letras = (lugar: string): Cita => ({ recurso: 'python-2026-lexical-analysis-3-14-4', lugar });
const instruccion = (lugar: string): Cita => ({ recurso: 'python-2026-dis-3-14-4', lugar });
const importar = (lugar: string): Cita => ({ recurso: 'python-2026-import-3-14-4', lugar });
const arreglos = (lugar: string): Cita => ({ recurso: 'cpython-2026-flowgraph-c-3-14-4', lugar });
const ejecuta = (lugar: string): Cita => ({ recurso: 'cpython-2026-bytecodes-c-3-14-4', lugar });
const optimizador = (lugar: string): Cita => ({ recurso: 'cpython-2026-optimizer-c-3-14-4', lugar });
const ejecucion = (lugar: string): Cita => ({ recurso: '09-2026-python-executionmodel', lugar });

const delTextoAlArbol: readonly Pieza[] = [
  {
    id: 'texto',
    padre: null,
    nombre: 'El archivo',
    categoria: 'observacion',
    queEs: '`mitad.py`, cuatro renglones con 66 letras, contando los espacios y los finales de línea.',
    porQue: 'Es lo único que ha escrito una persona. Todo lo demás se calcula a partir de él.',
    sinElla: 'No habría nada que compilar.',
  },
  {
    id: 'cuenta-escrita',
    padre: 'texto',
    nombre: '`2 * 3`',
    categoria: 'norma',
    queEs: 'Cinco letras del segundo renglón, de la columna 11 a la 16.',
    porQue: 'La cuenta no depende de `x`, así que se puede hacer antes de llamar a la función.',
    sinElla: 'El 6 que hay al final no se sabría de dónde ha salido.',
  },
  {
    id: 'piezas',
    padre: null,
    nombre: 'Las piezas',
    ingles: 'tokens',
    categoria: 'implementacion',
    queEs: 'El texto cortado en 28 trozos, que son palabras, números, signos y unas marcas sin letra.',
    porQue: 'Desde aquí nadie vuelve a mirar letras sueltas ni a contar espacios.',
    sinElla: 'Quien hace el árbol tendría que trabajar letra a letra.',
    termino: 'token',
    cita: compilador('«Abstract», paso 1'),
  },
  {
    id: 'sangrado',
    padre: 'piezas',
    nombre: 'El sangrado',
    ingles: 'INDENT, DEDENT',
    categoria: 'norma',
    queEs: 'Una flecha hacia la derecha donde el texto entra, y otra hacia la izquierda donde sale.',
    porQue: 'En Python no hay llaves que digan dónde acaba el `if`. Lo dicen los espacios del principio.',
    sinElla: 'No se sabría qué líneas son del `if` y cuáles van detrás.',
    cita: letras('«Indentation»'),
  },
  {
    id: 'arbol',
    padre: null,
    nombre: 'El árbol',
    ingles: 'AST',
    categoria: 'implementacion',
    queEs: 'Cada operación con lo que necesita colgando debajo.',
    porQue: 'En la fila de piezas no se ve si va antes el `*` o el `>`. Aquí el `*` está más abajo.',
    sinElla: 'El orden de las cuentas habría que decidirlo mientras se escriben las instrucciones.',
    termino: 'arbol-de-sintaxis-abstracta',
    cita: compilador('«Abstract syntax trees (AST)»'),
  },
  {
    id: 'multiplicacion-en-el-arbol',
    padre: 'arbol',
    nombre: 'El `*` con su 2 y su 3',
    ingles: 'BinOp',
    categoria: 'implementacion',
    queEs: 'Un nodo con dos hojas, y las dos son números.',
    porQue: 'El compilador puede adelantar una cuenta si en el árbol sus números están juntos.',
    sinElla: 'Al `>` le faltaría uno de sus dos lados.',
    cita: gramatica('reglas `comparison` y `term`'),
  },
  {
    id: 'nombres',
    padre: null,
    nombre: 'De quién es cada nombre',
    ingles: 'symbol table',
    categoria: 'implementacion',
    queEs: 'La lista de los nombres de la función, con lo que es suyo y lo que viene de fuera.',
    porQue: 'La `x` se lee de una manera si es de la función y de otra si es del archivo.',
    sinElla: 'No se sabría qué instrucción poner para leer un nombre.',
    termino: 'tabla-de-simbolos',
    cita: compilador('«AST to CFG to bytecode»'),
  },
];

const deLaFilaAlGrafo: readonly Pieza[] = [
  {
    id: 'secuencia',
    padre: null,
    nombre: 'La primera secuencia',
    ingles: 'instruction sequence',
    categoria: 'implementacion',
    queEs: 'Diecisiete instrucciones, que salen de recorrer el árbol en orden.',
    porQue: 'Se escribe sin pensar en ahorrar, que es más fácil de hacer bien.',
    sinElla: 'No habría nada que cortar en bloques.',
    cita: compilador('«AST to CFG to bytecode»'),
  },
  {
    id: 'multiplicacion-en-la-secuencia',
    padre: 'secuencia',
    nombre: 'Un 2, un 3 y a multiplicar',
    categoria: 'implementacion',
    queEs: 'Tres instrucciones. Dos ponen los números y la tercera los multiplica.',
    porQue: 'Es la traducción literal del árbol. El 6 no está en ningún sitio todavía.',
    sinElla: 'La cuenta se habría perdido por el camino.',
  },
  {
    id: 'salto-a-una-fila',
    padre: 'secuencia',
    nombre: 'Un salto a una fila',
    categoria: 'implementacion',
    queEs: 'La instrucción que se salta el `return x / 2`. Dice a qué fila va, y no a qué byte.',
    porQue: 'Entre el salto y su destino se van a quitar y a poner instrucciones.',
    cita: compilador('«AST to CFG to bytecode»'),
  },
  {
    id: 'grafo',
    padre: null,
    nombre: 'Los bloques',
    ingles: 'control flow graph',
    categoria: 'implementacion',
    queEs: 'Las mismas instrucciones, cortadas por donde se puede saltar.',
    porQue: 'Dentro de un bloque se pasa siempre por todas, y así se sabe cuáles se pueden juntar.',
    sinElla: 'El bytecode tendría las diecisiete instrucciones de la primera secuencia.',
    termino: 'grafo-de-flujo-de-control',
    cita: compilador('«Control flow graphs»'),
  },
  {
    id: 'bloque-condicion',
    padre: 'grafo',
    nombre: 'La condición',
    categoria: 'implementacion',
    queEs: 'El bloque que compara la `x` con un 6 y salta si no es mayor.',
    porQue: 'Con él empieza la función, y acaba en el único salto que hay.',
    termino: 'bloque-basico',
  },
  {
    id: 'cuenta-hecha',
    padre: 'grafo',
    nombre: 'La cuenta, hecha',
    ingles: 'constant folding',
    categoria: 'implementacion',
    queEs: 'La instrucción en la que se han quedado las tres. Pone un 6.',
    porQue: 'La cuenta se hace una vez, al compilar, y no en cada llamada.',
    sinElla: 'Cada llamada multiplicaría 2 por 3 y saldría siempre lo mismo.',
    cita: arreglos('`fold_const_binop`'),
  },
  {
    id: 'bloque-mitad',
    padre: 'grafo',
    nombre: 'Si es mayor',
    categoria: 'implementacion',
    queEs: 'El `return x / 2`, en cuatro instrucciones.',
    porQue: 'Se llega sin saltar, porque va justo detrás de la condición.',
  },
  {
    id: 'bloque-cero',
    padre: 'grafo',
    nombre: 'Si no lo es',
    categoria: 'implementacion',
    queEs: 'El `return 0`. Es el destino del salto.',
    porQue: 'Empieza un bloque, porque a él se puede llegar desde otro sitio.',
  },
  {
    id: 'bloque-muerto',
    padre: 'grafo',
    nombre: 'El `return None` del final',
    categoria: 'implementacion',
    queEs: 'Dos instrucciones que no ha escrito nadie. Aquí están apartadas.',
    porQue: 'El compilador las pone al final de todas las funciones, por si se acaban sin un `return`.',
    termino: 'eliminacion-de-codigo-muerto',
    cita: compilador('«AST to CFG to bytecode»'),
  },
];

const loQueSeGuarda: readonly Pieza[] = [
  {
    id: 'objeto',
    padre: null,
    nombre: 'El objeto de código',
    ingles: 'code object',
    categoria: 'implementacion',
    queEs: 'Lo que queda al acabar, que son los bytes y las tablas que hacen falta para ejecutarlos.',
    porQue: 'Con él se puede llamar a la función sin tener el archivo.',
    sinElla: 'Habría que volver a compilar en cada llamada.',
    termino: 'objeto-de-codigo',
    cita: codigo('introducción'),
  },
  {
    id: 'bytecode',
    padre: 'objeto',
    nombre: 'Dos bytes cada una',
    ingles: 'code units',
    categoria: 'implementacion',
    queEs:
      'El primer byte dice qué instrucción es, y el segundo es su dato. Delante está dónde empieza cada una.',
    porQue: 'Midiendo todas lo mismo, el intérprete las lee sin tener que buscar dónde acaba cada una.',
    sinElla: 'No habría nada que ejecutar.',
    termino: 'bytecode',
    cita: interprete('«Instruction decoding»'),
  },
  {
    id: 'seis',
    padre: 'bytecode',
    nombre: '`5e 06`',
    categoria: 'implementacion',
    queEs: 'Los dos bytes en los que ha acabado `2 * 3`. El segundo es el 6.',
    porQue: 'El número va dentro de la instrucción, y no hay que ir a buscarlo a ninguna tabla.',
    sinElla: 'La comparación no tendría con qué comparar.',
    cita: instruccion('`LOAD_SMALL_INT`'),
  },
  {
    id: 'huecos',
    padre: 'bytecode',
    nombre: 'Los huecos',
    ingles: 'inline caches',
    categoria: 'implementacion',
    queEs: 'Sitio vacío detrás de algunas instrucciones. Detrás de la división hay cinco parejas de bytes.',
    porQue: 'Ahí apunta el intérprete lo que va viendo, para ir más deprisa la próxima vez.',
    sinElla: 'Lo que averigua en una llamada tendría que volver a averiguarlo en la siguiente.',
    termino: 'cache-en-linea',
    cita: instruccion('`CACHE`'),
  },
  {
    id: 'salto-contado',
    padre: 'bytecode',
    nombre: 'El salto, ya contado',
    categoria: 'implementacion',
    queEs: 'Ahora dice cuántas parejas de bytes hay que saltarse. Son diez.',
    porQue: 'Hasta aquí no se podía saber, porque faltaba decidir qué instrucciones quedaban.',
    cita: instruccion('`POP_JUMP_IF_FALSE`'),
  },
  {
    id: 'constantes',
    padre: 'objeto',
    nombre: 'Las constantes',
    ingles: 'co_consts',
    categoria: 'implementacion',
    queEs: 'Los valores que no caben en una instrucción. Aquí hay un 2 que ya no usa nadie.',
    porQue: 'Un texto o un número grande no se pueden escribir en un byte. Su casilla, sí.',
    cita: arreglos('`remove_unused_consts`'),
  },
  {
    id: 'variables',
    padre: 'objeto',
    nombre: 'Las variables',
    ingles: 'co_varnames',
    categoria: 'implementacion',
    queEs: 'Los nombres de las variables de la función, en orden. La `x` es la 0.',
    porQue: 'La instrucción lleva el número. El nombre queda aquí para quien quiera leerlo.',
    cita: instruccion('`LOAD_FAST_BORROW`'),
  },
  {
    id: 'de-fuera',
    padre: 'objeto',
    nombre: 'Los nombres de fuera',
    ingles: 'co_names',
    categoria: 'implementacion',
    queEs: 'Los nombres que habrá que buscar al ejecutar. En `mitad` no hay ninguno.',
    porQue: 'Lo que es de fuera puede cambiar entre una llamada y otra, y se busca por su nombre.',
    cita: instruccion('`LOAD_GLOBAL`'),
  },
  {
    id: 'tamano-de-pila',
    padre: 'objeto',
    nombre: 'Cuánta pila hace falta',
    ingles: 'co_stacksize',
    categoria: 'implementacion',
    queEs: 'Un 2, porque en ningún momento hay más de dos valores esperando.',
    porQue: 'Así se aparta el sitio una vez, al llamar, y no hay que mirar en cada instrucción si queda.',
    termino: 'pila-de-operandos',
    cita: interprete('«The evaluation stack»'),
  },
  {
    id: 'lineas',
    padre: 'objeto',
    nombre: 'La tabla de líneas',
    ingles: 'co_linetable',
    categoria: 'implementacion',
    queEs: 'De qué línea y de qué columnas ha salido cada instrucción.',
    porQue: 'Cuando algo falla, el mensaje puede señalar el trozo exacto.',
    cita: codigo('«Source code locations»'),
  },
  {
    id: 'guardado',
    padre: null,
    nombre: 'El archivo `.pyc`',
    categoria: 'implementacion',
    queEs: 'El objeto de código guardado en el disco, con la hora y el tamaño del archivo del que salió.',
    porQue: 'La próxima vez que se importe no hay que compilar.',
    cita: importar('«Cached bytecode invalidation»'),
  },
];

const lamina: Lamina = {
  id: 'lam-de-texto-a-bytecode',
  titulo: 'Del texto de mitad.py a su bytecode',
  pregunta: '¿En qué momento se convierte `2 * 3` en un 6?',
  omite: [
    'Solo está el código de la función. El del archivo, que hace la función y le pone el nombre `mitad`, es otro objeto y no sale.',
    'En el árbol falta el parámetro. CPython apunta la `x` en el nodo del `def`.',
    'Del grafo se ve lo que cambia en este programa. CPython prueba muchos más arreglos.',
    'La hora del archivo es de ejemplo.',
    'Es CPython 3.14.4. En otras versiones cambian las instrucciones, y en la 3.13 la cuenta se hacía ya en el árbol.',
  ],
  fuentes: [
    compilador('«Abstract», «Control flow graphs» y «AST to CFG to bytecode»'),
    codigo('introducción y «Source code locations»'),
    interprete('«Instruction decoding» y «The evaluation stack»'),
    gramatica('reglas `if_stmt`, `block`, `comparison` y `term`'),
    letras('«Indentation»'),
    instruccion('«Python Bytecode Instructions»'),
    importar('«Cached bytecode invalidation»'),
    arreglos('`optimize_cfg`, `fold_const_binop` y `remove_unused_consts`'),
    ejecuta('`LOAD_SMALL_INT`, `BINARY_OP_EXTEND` y `_POP_JUMP_IF_FALSE`'),
    optimizador('`translate_bytecode_to_trace`'),
    ejecucion('§4.2.2'),
  ],
  piezas: [...delTextoAlArbol, ...deLaFilaAlGrafo, ...loQueSeGuarda],
  relaciones: [
    { tipo: 'transforma', desde: 'texto', hacia: 'piezas', explicacion: 'Se corta en palabras y signos.' },
    {
      tipo: 'transforma',
      desde: 'piezas',
      hacia: 'arbol',
      explicacion: 'Se comprueba que están en un orden permitido y se cuelgan unas de otras.',
    },
    {
      tipo: 'necesita',
      desde: 'arbol',
      hacia: 'sangrado',
      explicacion: 'Lo que hay entre una flecha de entrar y la que la cierra cuelga del mismo nodo.',
    },
    {
      tipo: 'transforma',
      desde: 'arbol',
      hacia: 'secuencia',
      explicacion: 'Se recorre, y cada nodo deja sus instrucciones.',
    },
    {
      tipo: 'necesita',
      desde: 'secuencia',
      hacia: 'nombres',
      explicacion: 'Para leer una variable suya y una de fuera hay instrucciones distintas.',
    },
    {
      tipo: 'transforma',
      desde: 'secuencia',
      hacia: 'grafo',
      explicacion: 'Se corta por los saltos.',
    },
    {
      tipo: 'transforma',
      desde: 'grafo',
      hacia: 'bytecode',
      explicacion: 'Los bloques se vuelven a poner en fila, ya arreglados.',
    },
    {
      tipo: 'transforma',
      desde: 'cuenta-escrita',
      hacia: 'multiplicacion-en-el-arbol',
      explicacion: 'Cinco letras que pasan a ser un nodo con dos hojas.',
    },
    {
      tipo: 'transforma',
      desde: 'multiplicacion-en-el-arbol',
      hacia: 'multiplicacion-en-la-secuencia',
      explicacion: 'El nodo y sus dos hojas dejan una instrucción cada uno.',
    },
    {
      tipo: 'transforma',
      desde: 'multiplicacion-en-la-secuencia',
      hacia: 'cuenta-hecha',
      explicacion: 'Las tres se quedan en una.',
    },
    {
      tipo: 'transforma',
      desde: 'cuenta-hecha',
      hacia: 'seis',
      explicacion: 'Se escribe en dos bytes.',
    },
    {
      tipo: 'transforma',
      desde: 'salto-a-una-fila',
      hacia: 'salto-contado',
      explicacion: 'Cuando ya se sabe qué hay en medio, la fila pasa a ser un número de parejas.',
    },
    {
      tipo: 'precede',
      desde: 'bloque-condicion',
      hacia: 'bloque-mitad',
      explicacion: 'Se sigue por aquí si la `x` es mayor que 6.',
    },
    {
      tipo: 'precede',
      desde: 'bloque-condicion',
      hacia: 'bloque-cero',
      explicacion: 'Se salta aquí si no lo es.',
    },
    {
      tipo: 'necesita',
      desde: 'bloque-condicion',
      hacia: 'cuenta-hecha',
      explicacion: 'Es el número con el que compara.',
    },
    {
      tipo: 'necesita',
      desde: 'salto-contado',
      hacia: 'huecos',
      explicacion: 'Al contar cuentan también las parejas vacías.',
    },
    {
      tipo: 'posee',
      desde: 'bloque-mitad',
      hacia: 'huecos',
      explicacion: 'Su división lleva cinco, y es la que más.',
    },
    {
      tipo: 'compite',
      desde: 'bloque-muerto',
      hacia: 'bloque-cero',
      explicacion: 'Los dos van al final de la función. Al que no llega nadie se le quita.',
    },
    {
      tipo: 'describe',
      desde: 'lineas',
      hacia: 'texto',
      explicacion: 'Dice de dónde salió cada instrucción.',
    },
    {
      tipo: 'describe',
      desde: 'tamano-de-pila',
      hacia: 'bytecode',
      explicacion: 'Se calcula siguiendo lo que pone y lo que quita cada instrucción.',
    },
    {
      tipo: 'describe',
      desde: 'variables',
      hacia: 'nombres',
      explicacion: 'Aquí acaban los que son de la función.',
    },
    {
      tipo: 'describe',
      desde: 'de-fuera',
      hacia: 'nombres',
      explicacion: 'Y aquí, los que no lo son.',
    },
    {
      tipo: 'necesita',
      desde: 'constantes',
      hacia: 'multiplicacion-en-la-secuencia',
      explicacion: 'El primero que se usó fue el 2 de la cuenta, y por ser el primero se queda.',
    },
    {
      tipo: 'copia',
      desde: 'guardado',
      hacia: 'objeto',
      explicacion: 'Lo lleva dentro, detrás de cuatro números.',
    },
    {
      tipo: 'describe',
      desde: 'guardado',
      hacia: 'texto',
      explicacion: 'De él guarda la hora y el tamaño, y con eso decide si ha cambiado.',
    },
  ],
  recorridos: [
    {
      id: 'todas',
      titulo: 'Las cinco etapas',
      pasos: [
        { pieza: 'texto', texto: 'El archivo, como lo ha dejado quien lo escribió.' },
        {
          pieza: 'piezas',
          texto: 'Se corta en 28 piezas. Los espacios que separan las palabras se quedan en el texto.',
        },
        {
          pieza: 'arbol',
          texto:
            'Con ellas se hace un árbol. Las flechas y los dos puntos no suben a él, porque ya se ve qué cuelga de qué.',
        },
        {
          pieza: 'secuencia',
          texto: 'Se mira de quién es cada nombre, se recorre el árbol y sale una fila de 17 instrucciones.',
        },
        { pieza: 'grafo', texto: 'La fila se corta en cuatro bloques, por donde se puede saltar.' },
        {
          pieza: 'grafo',
          texto: 'Se arregla lo que se pueda. De 17 quedan 12, y `2 * 3` ya es un 6.',
        },
        {
          pieza: 'objeto',
          texto: 'Y se escriben en 38 bytes, con unas tablas al lado para poder ejecutarlos.',
        },
      ],
    },
    {
      id: 'dos-por-tres',
      titulo: 'En qué se queda `2 * 3`',
      pasos: [
        {
          pieza: 'cuenta-escrita',
          texto: 'En el archivo son cinco letras: un 2, un espacio, un asterisco, otro espacio y un 3.',
        },
        { pieza: 'piezas', texto: 'Al cortar salen tres piezas. Los dos espacios ya no están.' },
        { pieza: 'multiplicacion-en-el-arbol', texto: 'En el árbol, el 2 y el 3 cuelgan del asterisco.' },
        {
          pieza: 'multiplicacion-en-la-secuencia',
          texto: 'En la secuencia son tres instrucciones. Todavía no se ha multiplicado nada.',
        },
        { pieza: 'cuenta-hecha', texto: 'Al arreglar los bloques se quedan en una, que pone un 6.' },
        { pieza: 'seis', texto: 'En el bytecode son dos bytes, `5e 06`.' },
        {
          pieza: 'cuenta-escrita',
          texto: 'Y al lado queda apuntado de dónde salió. Línea 2, de la columna 11 a la 16.',
        },
      ],
    },
    {
      id: 'un-comentario',
      titulo: 'Con un comentario',
      pasos: [
        { pieza: 'texto', texto: 'Un renglón más, que empieza por `#`.' },
        { pieza: 'piezas', texto: 'Salen las mismas 28 piezas. El comentario no da ninguna.' },
        {
          pieza: 'lineas',
          texto:
            'Y los mismos 38 bytes. Lo que cambia es la tabla de líneas, porque el `if` está ahora en la 3.',
        },
      ],
    },
    {
      id: 'un-seis-a-mano',
      titulo: 'Con el 6 escrito a mano',
      pasos: [
        { pieza: 'cuenta-escrita', texto: 'Alguien ha hecho la cuenta de cabeza y ha escrito el resultado.' },
        { pieza: 'secuencia', texto: 'Salen 15 instrucciones en lugar de 17. No hay nada que multiplicar.' },
        {
          pieza: 'objeto',
          texto:
            'Y al final, las mismas 12, en los mismos 38 bytes. Solo cambian la constante que sobra y las columnas que hay apuntadas al lado.',
        },
      ],
    },
    {
      id: 'entre-cero',
      titulo: 'Con un `2 / 0`',
      pasos: [
        { pieza: 'cuenta-escrita', texto: 'Tampoco depende de `x`, pero esta cuenta no se puede hacer.' },
        {
          pieza: 'cuenta-hecha',
          texto: 'El compilador lo intenta y le da un error. Se olvida de él y deja las tres como estaban.',
        },
        {
          pieza: 'objeto',
          texto:
            'Compila sin quejarse, con 14 instrucciones en 52 bytes y sitio en la pila para tres valores.',
        },
        {
          pieza: 'tamano-de-pila',
          texto: 'Se la llama con un 7. Cuando le toca a la división, en la pila esperan el 7, el 2 y el 0.',
        },
        {
          pieza: 'texto',
          texto:
            'Ahí sale el error, `ZeroDivisionError: division by zero`, con el trozo del archivo subrayado.',
        },
      ],
    },
    {
      id: 'una-comilla',
      titulo: 'Con una comilla de más',
      pasos: [
        { pieza: 'cuenta-escrita', texto: 'Delante del 2 se ha colado una comilla.' },
        {
          pieza: 'piezas',
          texto:
            'Con una comilla empieza un texto, que dura hasta la siguiente. En este renglón no hay otra, así que todo lo de detrás se queda dentro y no llega a cortarse.',
        },
        {
          pieza: 'arbol',
          texto: 'Con 11 piezas no se empieza ningún árbol. En su sitio queda el mensaje.',
        },
      ],
    },
    {
      id: 'sin-sangrar',
      titulo: 'Sin sangrar el `return`',
      pasos: [
        { pieza: 'texto', texto: 'El `return x / 2` está a la misma altura que el `if`.' },
        {
          pieza: 'sangrado',
          texto: 'Se corta sin problemas, con una sola flecha de entrar y una de salir. Son 26 piezas.',
        },
        {
          pieza: 'arbol',
          texto: 'Detrás de los dos puntos del `if` tenía que haber una flecha de entrar, y hay un `return`.',
        },
      ],
    },
    {
      id: 'a-medio-sangrar',
      titulo: 'Volver a una columna que no estaba',
      pasos: [
        { pieza: 'texto', texto: 'El último `return` tiene dos espacios delante.' },
        {
          pieza: 'sangrado',
          texto: 'Estaban abiertas la 4 y la 8. Se cierran las dos, y la 2 no era ninguna.',
        },
        {
          pieza: 'arbol',
          texto: 'Quien corta el texto lo deja ahí, con 22 piezas, y tampoco se hace el árbol.',
        },
      ],
    },
    {
      id: 'dos-puntos',
      titulo: 'Sin los dos puntos',
      pasos: [
        { pieza: 'texto', texto: 'Falta el signo del final del `if`.' },
        { pieza: 'piezas', texto: 'Son 27 piezas en lugar de 28, y a quien corta le da igual.' },
        {
          pieza: 'arbol',
          texto: 'Detrás de la condición de un `if` van dos puntos. Lo que hay es un final de línea.',
        },
      ],
    },
    {
      id: 'parentesis',
      titulo: 'Con `(x > 2) * 3`',
      pasos: [
        { pieza: 'cuenta-escrita', texto: 'Los mismos números y los mismos signos, con dos paréntesis.' },
        {
          pieza: 'arbol',
          texto:
            'El árbol se da la vuelta. Abajo está la comparación, y por 3 se multiplica lo que conteste.',
        },
        {
          pieza: 'objeto',
          texto: 'No hay ninguna cuenta entre dos números, y nada que ahorrar: 15 instrucciones en 60 bytes.',
        },
        {
          pieza: 'tamano-de-pila',
          texto: 'Se la llama con un 5. Como es mayor que 2, en la pila queda un `True`.',
        },
        {
          pieza: 'tamano-de-pila',
          texto:
            'Al multiplicar, un `True` vale 1, y sale un 3. El `if` lo toma por un sí y la función contesta 2.5.',
        },
      ],
    },
    {
      id: 'parentesis-de-mas',
      titulo: 'Con paréntesis de más',
      pasos: [
        { pieza: 'piezas', texto: 'Hay dos piezas más, una por paréntesis. Son 30.' },
        { pieza: 'arbol', texto: 'El árbol es el de siempre, porque el 2 y el 3 ya colgaban juntos.' },
        { pieza: 'objeto', texto: 'Y los 38 bytes también.' },
      ],
    },
    {
      id: 'la-x-delante',
      titulo: '`x * 2 * 3` y `2 * 3 * x`',
      pasos: [
        {
          pieza: 'multiplicacion-en-el-arbol',
          texto: '`x * 2 * 3`. Se agrupa de izquierda a derecha, y al 2 le toca con la `x`.',
        },
        {
          pieza: 'objeto',
          texto: 'En ningún nodo están solos el 2 y el 3. Cada llamada multiplica dos veces, y son 68 bytes.',
        },
        {
          pieza: 'multiplicacion-en-el-arbol',
          texto: '`2 * 3 * x`. Ahora el 2 y el 3 cuelgan del mismo asterisco.',
        },
        { pieza: 'cuenta-hecha', texto: 'Una de las dos se hace al compilar, y quedan 54 bytes.' },
      ],
    },
    {
      id: 'otro-nombre',
      titulo: 'Con una `y`',
      pasos: [
        { pieza: 'texto', texto: 'Alguien ha escrito `y` donde quería poner `x`.' },
        {
          pieza: 'nombres',
          texto:
            'La función no le da valor a ninguna `y`, así que vendrá de fuera. Si existe no se puede saber.',
        },
        {
          pieza: 'objeto',
          texto: 'La instrucción es otra, `LOAD_GLOBAL`, y lleva cuatro huecos detrás. Son 46 bytes.',
        },
        {
          pieza: 'texto',
          texto: "Al llamarla se busca una `y` y no está: `NameError: name 'y' is not defined`.",
        },
      ],
    },
    {
      id: 'del-arbol-a-la-fila',
      titulo: 'Del árbol a la fila',
      pasos: [
        {
          pieza: 'secuencia',
          texto:
            'Delante de todo va `RESUME`. Después se baja por la izquierda hasta la primera hoja, la `x`, que deja la instrucción que la pone en la pila.',
        },
        {
          pieza: 'secuencia',
          texto: 'Detrás van el 2 y el 3 y, cuando ya están puestos, el asterisco que los multiplica.',
        },
        {
          pieza: 'secuencia',
          texto:
            'Ya están los dos lados del `>`. El `if` pone otras dos, que preguntan si lo que ha salido es verdad y saltan si no lo es.',
        },
        {
          pieza: 'secuencia',
          texto: 'La división va igual: `x`, 2, `/` y, detrás, el `return` que la esperaba.',
        },
        {
          pieza: 'secuencia',
          texto: 'El otro `return` devuelve un número. Delante lleva un `NOP`, que no hace nada.',
        },
        {
          pieza: 'secuencia',
          texto:
            'Y al final, dos que no salen de ninguna línea. Devuelven `None` si la función se acaba sin haber llegado a un `return`.',
        },
      ],
    },
    {
      id: 'sin-el-ultimo-return',
      titulo: 'Sin el último `return`',
      pasos: [
        { pieza: 'texto', texto: 'Se ha borrado el `return 0`.' },
        {
          pieza: 'secuencia',
          texto: 'El salto lleva ahora a las dos instrucciones que pone el compilador al final.',
        },
        { pieza: 'bloque-muerto', texto: 'Como a ese bloque se llega, no se quita.' },
        {
          pieza: 'objeto',
          texto:
            '`None` no cabe en un byte y va a las constantes. No sale de ninguna línea, y se le apunta la del `if`.',
        },
      ],
    },
    {
      id: 'arreglar',
      titulo: 'De 17 a 12',
      pasos: [
        { pieza: 'grafo', texto: 'Las 17 de antes, en cuatro bloques de 8, 4, 3 y 2.' },
        {
          pieza: 'bloque-muerto',
          texto:
            'Al último no lleva ningún salto, y el de encima acaba en un `return`. Se aparta, y quedan 15.',
        },
        {
          pieza: 'cuenta-hecha',
          texto:
            'Un 2, un 3 y a multiplicar. La cuenta se hace ahora, el 6 se escribe en la tercera, y las otras dos pasan a ser un `NOP`.',
        },
        {
          pieza: 'bloque-condicion',
          texto:
            'Una comparación ya contesta sí o no, y sobra preguntar después si lo que ha salido es verdad. Las dos se juntan en una, y la que sobra es otro `NOP`.',
        },
        {
          pieza: 'grafo',
          texto: 'Se quitan los cuatro `NOP` y se pone una nueva detrás del salto. 15 menos 4 más 1 son 12.',
        },
      ],
    },
    {
      id: 'si-nunca',
      titulo: 'Con un `if 0`',
      pasos: [
        { pieza: 'texto', texto: 'Una condición que no se cumple nunca.' },
        {
          pieza: 'grafo',
          texto: 'La secuencia la trata como a cualquier otra. Pone el 0, pregunta y salta.',
        },
        {
          pieza: 'bloque-mitad',
          texto:
            'Al arreglar se ve que siempre se salta. Al `return x / 2` no llega nadie, y se quita entero.',
        },
        {
          pieza: 'objeto',
          texto: 'Quedan 4 instrucciones en 8 bytes. El `NOP` está para que la línea 2 tenga alguna.',
        },
      ],
    },
    {
      id: 'cien-por-tres',
      titulo: 'Con `100 * 3`',
      pasos: [
        { pieza: 'cuenta-escrita', texto: 'La misma cuenta, con un número más grande.' },
        { pieza: 'cuenta-hecha', texto: 'Se hace igual, y sale 300.' },
        {
          pieza: 'constantes',
          texto:
            'Un byte llega hasta 255. El 300 va a la tabla, y en la instrucción se pone su casilla, la 1.',
        },
      ],
    },
    {
      id: 'contar-el-salto',
      titulo: 'Contar las diez parejas',
      pasos: [
        { pieza: 'salto-contado', texto: '`64 0a`. El segundo byte, `0a`, es un 10.' },
        {
          pieza: 'salto-contado',
          texto: 'Se cuentan desde detrás del salto y de su hueco, y las parejas vacías también cuentan.',
        },
        {
          pieza: 'bytecode',
          texto:
            'Diez parejas son 20 bytes. De la posición 14 se llega a la 34, donde empieza el `return 0`.',
        },
      ],
    },
    {
      id: 'contar-la-pila',
      titulo: 'La pila de `mitad(7)`',
      pasos: [
        { pieza: 'tamano-de-pila', texto: '`LOAD_FAST_BORROW x` pone lo que vale `x`, que es 7.' },
        { pieza: 'tamano-de-pila', texto: 'Encima va el 6. Son dos, y nunca hay más.' },
        { pieza: 'tamano-de-pila', texto: 'La comparación se lleva los dos y deja su respuesta.' },
        {
          pieza: 'tamano-de-pila',
          texto: 'El salto se la lleva y la mira. Como es que sí, no salta. No queda nada.',
        },
        { pieza: 'tamano-de-pila', texto: 'Para dividir hacen falta otra vez dos, el 7 y el 2.' },
        { pieza: 'tamano-de-pila', texto: 'La división se lleva los dos y deja uno, 3.5.' },
        { pieza: 'tamano-de-pila', texto: 'Y `RETURN_VALUE` se lo da a quien ha llamado.' },
      ],
    },
    {
      id: 'un-texto',
      titulo: 'Llamarla con un texto',
      pasos: [
        {
          pieza: 'tamano-de-pila',
          texto: "`mitad('a')`. La comparación se encuentra un texto y un 6, y no sabe cuál es mayor.",
        },
        {
          pieza: 'lineas',
          texto: 'El intérprete sabe en qué byte iba. Con eso busca su apunte en la tabla, que es `84 79`.',
        },
        {
          pieza: 'texto',
          texto:
            "Dice línea 2, de la columna 7 a la 16, y es lo que se subraya en el mensaje: `TypeError: '>' not supported between instances of 'str' and 'int'`.",
        },
      ],
    },
    {
      id: 'leer-un-apunte',
      titulo: 'Leer un apunte a mano',
      pasos: [
        { pieza: 'lineas', texto: 'El del 6 son dos bytes, `88 35`.' },
        {
          pieza: 'lineas',
          texto:
            'El `88` dice que vale para una pareja y que hay que sumar 8. El `35`, que son 3 más y que mide 5. La línea es la del apunte de antes.',
        },
      ],
    },
    {
      id: 'dos-veces',
      titulo: 'Importarla dos veces',
      pasos: [
        {
          pieza: 'texto',
          texto: 'La primera vez se hace todo. El archivo se guardó a las 10:36:02 y tiene 66 bytes.',
        },
        {
          pieza: 'guardado',
          texto: 'El objeto de código se guarda en otro archivo, y delante se apuntan esa hora y ese tamaño.',
        },
        {
          pieza: 'guardado',
          texto:
            'Otro programa la importa. Antes de compilar se comparan la hora y el tamaño, y son los mismos.',
        },
        {
          pieza: 'objeto',
          texto: 'El objeto sale del archivo. Ni las piezas, ni el árbol, ni la secuencia han hecho falta.',
        },
      ],
    },
    {
      id: 'en-el-mismo-segundo',
      titulo: 'Cambiarla en el mismo segundo',
      pasos: [
        {
          pieza: 'texto',
          texto:
            'Se cambia el 3 por un 4 y se guarda enseguida. Sigue teniendo 66 bytes, y la hora se apunta en segundos.',
        },
        {
          pieza: 'seis',
          texto:
            'Al importarla todo coincide, y se da por bueno lo guardado. En el archivo pone `2 * 4`, y en los bytes hay un 6.',
        },
        {
          pieza: 'guardado',
          texto:
            'Se guarda otra vez, ahora a las 10:37:02. Aquí sigue apuntada la hora de antes, y ya no coinciden.',
        },
        { pieza: 'seis', texto: 'Entonces sí se compila, y hay un 8.' },
      ],
    },
  ],
};

export default lamina;
