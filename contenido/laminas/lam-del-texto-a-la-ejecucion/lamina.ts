import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lamina: Lamina = {
  id: 'lam-del-texto-a-la-ejecucion',
  titulo: 'Del texto del programa a su resultado',
  pregunta: '¿Qué hay entre el texto de un programa y lo que hace el procesador?',
  omite: [
    'Lo que hay que escribir de más en cada lenguaje. A `suma` le faltan los tipos para ser C, y `function` para ser JavaScript.',
    'Que se mezclan. HotSpot interpreta, compila funciones y además puede cargar código compilado antes.',
    'Los niveles. Una máquina con JIT suele llevar dos o tres compiladores, de uno rápido a uno que optimiza más.',
    'El tamaño de cada cosa. Lo que acompaña al programa puede ser mayor que todo lo demás junto.',
    'Cuánto se tarda en compilar algo. Aquí basta con llamar cinco veces a `suma`, para que quepan en el dibujo.',
  ],
  fuentes: [
    {
      recurso: '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
      lugar: '§2.1 a §2.3',
    },
    {
      recurso: '05-1984-deutsch-schiffman-efficient-smalltalk80',
      lugar: 'pp. 298 y 300',
    },
    {
      recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler',
      lugar: '§2 y §5',
    },
    {
      recurso: '05-2012-bolz-meta-tracing-jit-rpython-thesis',
      lugar: '§2.3, pp. 14 a 18',
    },
    {
      recurso: '05-1992-holzle-chambers-ungar-dynamic-deoptimization',
      lugar: '§2.2.3 y §3.2, pp. 2 a 5',
    },
    {
      recurso: '05-2003-aycock-brief-history-of-jit',
      lugar: 'p. 99',
    },
    {
      recurso: '08-guide-2026-python-datamodel',
      lugar: '§3.1',
    },
  ],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      categoria: 'norma',
      queEs: 'Un texto, y lo que su lenguaje dice que tiene que hacer.',
      porQue: 'Es lo único que comparten los cinco caminos.',
      sinElla: 'No habría nada que ejecutar.',
    },
    {
      id: 'arbol',
      padre: null,
      nombre: 'Recorrer el árbol',
      ingles: 'tree-walk interpreter',
      categoria: 'implementacion',
      termino: 'interprete',
      queEs: 'El camino más corto. Se lee el texto, se hace un árbol y se empieza.',
      porQue: 'Es el que menos cuesta escribir.',
      cita: {
        recurso: '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
        lugar: '§2.2.2',
      },
    },
    {
      id: 'arbol/nodos',
      padre: 'arbol',
      nombre: 'El árbol',
      categoria: 'implementacion',
      termino: 'arbol-de-sintaxis-abstracta',
      queEs: 'El programa, con lo que va dentro de cada cosa. Solo está en la memoria.',
      porQue: 'Se vuelve a hacer cada vez que se ejecuta el programa.',
      sinElla: 'El intérprete tendría que leer el texto otra vez en cada vuelta de un bucle.',
    },
    {
      id: 'arbol/interprete',
      padre: 'arbol',
      nombre: 'El que lo recorre',
      categoria: 'implementacion',
      queEs: 'Un programa que visita los nodos y va haciendo lo que dicen.',
      porQue: 'No escribe nada. Lo que ejecuta el procesador es él.',
      sinElla: 'El árbol sería un dibujo del programa.',
    },
    {
      id: 'maquina',
      padre: null,
      nombre: 'Una máquina virtual',
      ingles: 'virtual machine',
      categoria: 'implementacion',
      termino: 'maquina-virtual-de-proceso',
      queEs: 'Se traduce a instrucciones de un procesador inventado, y un programa hace de procesador.',
      porQue: 'Traducir tarda poco y lo traducido vale para cualquier ordenador.',
      cita: {
        recurso: '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
        lugar: '§2.1.7',
      },
    },
    {
      id: 'maquina/compilador',
      padre: 'maquina',
      nombre: 'El que traduce',
      categoria: 'implementacion',
      queEs: 'Pasa el texto a bytecode, y acaba antes de que empiece el programa.',
      porQue: 'Lo que se puede averiguar mirando el texto se averigua una vez.',
      sinElla: 'La máquina solo entiende bytecode.',
    },
    {
      id: 'maquina/bytecode',
      padre: 'maquina',
      nombre: 'El bytecode',
      categoria: 'implementacion',
      termino: 'bytecode',
      queEs: 'Una lista de instrucciones. Python la guarda en un `.pyc` y Java en un `.class`.',
      porQue: 'Es más corta que el código de un procesador de verdad, y no es de ninguno.',
      sinElla: 'La máquina no tendría nada que ejecutar.',
      detalle: [
        'Las tres instrucciones de la lámina son las que hace V8 con `suma`, cada una con su posición.',
      ],
    },
    {
      id: 'maquina/bucle',
      padre: 'maquina',
      nombre: 'La máquina',
      categoria: 'implementacion',
      queEs: 'Un bucle que toma una instrucción, la hace y pasa a la siguiente.',
      porQue: 'Se escribe una vez para cada ordenador, y con eso valen todos los programas.',
      sinElla: 'No hay ningún procesador que entienda el bytecode.',
    },
    {
      id: 'antes',
      padre: null,
      nombre: 'Compilar antes',
      ingles: 'ahead-of-time compilation',
      categoria: 'implementacion',
      termino: 'compilacion-aot',
      queEs: 'Se traduce entero a código máquina en el ordenador de quien hace el programa.',
      porQue: 'Quien lo ejecuta no necesita compilador ni espera a nadie.',
    },
    {
      id: 'antes/compilador',
      padre: 'antes',
      nombre: 'El compilador',
      categoria: 'implementacion',
      queEs: 'El de C o el de Rust. Puede tardar minutos.',
      porQue: 'Tiene tiempo para buscar mejores instrucciones. No sabe con qué datos se ejecutará.',
      sinElla: 'No habría ejecutable.',
    },
    {
      id: 'antes/ejecutable',
      padre: 'antes',
      nombre: 'El ejecutable',
      categoria: 'implementacion',
      queEs: 'Código máquina en un archivo, para un procesador y un sistema.',
      porQue: 'Se puede llevar a otro ordenador igual y borrar el compilador.',
      sinElla: 'Habría que compilar cada vez.',
      detalle: [
        'Estos cuatro bytes son los que deja Clang para `suma`. Los tres primeros suman y el último vuelve.',
      ],
    },
    {
      id: 'funciones',
      padre: null,
      nombre: 'Compilar funciones sobre la marcha',
      ingles: 'method JIT',
      categoria: 'implementacion',
      termino: 'compilacion-jit',
      queEs: 'Se empieza interpretando el bytecode, y las funciones que más se usan se compilan.',
      porQue: 'Es lo que hacen las máquinas de Java y de JavaScript.',
      cita: {
        recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler',
        lugar: '§2',
      },
    },
    {
      id: 'funciones/contador',
      padre: 'funciones',
      nombre: 'El contador',
      categoria: 'implementacion',
      queEs: 'Cuántas veces se ha llamado a cada función y cuántas vueltas ha dado cada bucle.',
      porQue: 'Compilar cuesta, y solo compensa donde se pasa muchas veces.',
      sinElla: 'Se compilaría todo, también lo que se usa una vez.',
    },
    {
      id: 'funciones/visto',
      padre: 'funciones',
      nombre: 'Lo visto',
      categoria: 'implementacion',
      queEs: 'De qué clase han sido los datos en cada operación.',
      porQue: 'Es lo que no puede saber quien compila antes.',
      sinElla: 'El compilador tendría que prever todos los casos.',
    },
    {
      id: 'funciones/codigo',
      padre: 'funciones',
      nombre: 'El código con guardas',
      categoria: 'implementacion',
      termino: 'optimizacion-especulativa',
      queEs:
        'Código máquina de una función, solo para los datos que se han visto. Está en la memoria y no va al disco.',
      porQue: 'Al suponer tanto, una suma vuelve a ser una instrucción.',
      sinElla: 'La función seguiría en el intérprete.',
    },
    {
      id: 'funciones/vuelta',
      padre: 'funciones',
      nombre: 'La vuelta',
      ingles: 'deoptimization',
      categoria: 'implementacion',
      termino: 'desoptimizacion',
      queEs: 'El camino de regreso al intérprete, con los datos en su sitio.',
      porQue: 'Gracias a ella el compilador puede suponer cosas que a lo mejor no se cumplen.',
      sinElla: 'Una suposición falsa daría un resultado falso.',
      cita: {
        recurso: '05-2001-paleczny-vick-click-hotspot-server-compiler',
        lugar: '§5',
      },
    },
    {
      id: 'trazas',
      padre: null,
      nombre: 'Compilar vueltas sobre la marcha',
      ingles: 'tracing JIT',
      categoria: 'implementacion',
      queEs: 'En vez de una función se compila lo que se ha hecho en una vuelta de un bucle.',
      porQue: 'Los programas pasan casi todo el tiempo en bucles, y las vueltas se parecen.',
      cita: {
        recurso: '05-2012-bolz-meta-tracing-jit-rpython-thesis',
        lugar: '§2.3, pp. 14 a 16',
      },
    },
    {
      id: 'trazas/traza',
      padre: 'trazas',
      nombre: 'La traza',
      ingles: 'trace',
      categoria: 'implementacion',
      queEs:
        'Las operaciones de una vuelta, en fila y sin ramas. Lo que hay dentro de las funciones llamadas también va.',
      porQue: 'Una fila así se optimiza con facilidad.',
      sinElla: 'No habría nada que compilar.',
      detalle: ['En el programa pone `suma(s, i)`, y aquí queda `s + i`.'],
    },
    {
      id: 'trazas/codigo',
      padre: 'trazas',
      nombre: 'El código de la vuelta',
      categoria: 'implementacion',
      queEs: 'La traza en código máquina, que al acabar empieza otra vez.',
      porQue: 'Solo sabe hacer la vuelta que se grabó.',
      sinElla: 'La siguiente vuelta se interpretaría como la primera.',
    },
    {
      id: 'trazas/guarda',
      padre: 'trazas',
      nombre: 'Las guardas',
      ingles: 'guard',
      categoria: 'implementacion',
      queEs: 'Una comprobación en cada sitio en el que se podía haber ido por otro lado.',
      porQue: 'Si falla, se sigue en el intérprete desde ahí.',
      sinElla: 'Todas las vueltas harían lo que hizo la primera.',
    },
    {
      id: 'runtime',
      padre: null,
      nombre: 'Lo que lo acompaña',
      ingles: 'runtime',
      categoria: 'implementacion',
      termino: 'runtime',
      queEs: 'Lo que tiene que estar en marcha mientras corre el programa, venga por el camino que venga.',
      porQue: 'El lenguaje promete cosas que no salen de ninguna línea del programa.',
      sinElla: 'El programa no podría pedir memoria, cargar otro módulo ni escribir nada.',
      cita: {
        recurso: '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
        lugar: '§2.1.8',
      },
    },
    {
      id: 'runtime/recolector',
      padre: 'runtime',
      nombre: 'El recolector',
      categoria: 'implementacion',
      queEs: 'Busca los objetos que ya no usa nadie y recupera su sitio.',
      porQue: 'Lo necesitan los lenguajes en los que no se libera a mano. C no lo lleva.',
      sinElla: 'El programa se quedaría sin memoria.',
    },
    {
      id: 'runtime/cargador',
      padre: 'runtime',
      nombre: 'El cargador',
      categoria: 'implementacion',
      queEs: 'Lee del disco las clases o los módulos cuando se usan por primera vez.',
      porQue: 'En Java y en Python el programa puede pedir código a mitad de camino.',
      sinElla: 'Habría que tenerlo todo junto antes de empezar.',
    },
    {
      id: 'runtime/excepciones',
      padre: 'runtime',
      nombre: 'Las excepciones',
      categoria: 'implementacion',
      queEs: 'Las tablas y las rutinas que buscan quién se ocupa de un error.',
      porQue: 'Hay que recorrer la pila hacia atrás, y cada camino la tiene de una forma.',
      sinElla: 'Un `throw` no sabría a dónde ir.',
    },
  ],
  relaciones: [
    {
      tipo: 'transforma',
      desde: 'programa',
      hacia: 'arbol/nodos',
      explicacion: 'Lo hace el analizador, cada vez que se arranca.',
    },
    {
      tipo: 'alimenta',
      desde: 'arbol/nodos',
      hacia: 'arbol/interprete',
      explicacion: 'Lo recorre desde la raíz.',
    },
    {
      tipo: 'traduce',
      desde: 'maquina/compilador',
      hacia: 'maquina/bucle',
      explicacion: 'Escribe en el único idioma que ella entiende.',
    },
    {
      tipo: 'transforma',
      desde: 'programa',
      hacia: 'maquina/bytecode',
      explicacion: 'La primera vez. Si está guardado, se usa el que hay.',
    },
    {
      tipo: 'alimenta',
      desde: 'maquina/bytecode',
      hacia: 'maquina/bucle',
      explicacion: 'De instrucción en instrucción.',
    },
    {
      tipo: 'transforma',
      desde: 'programa',
      hacia: 'antes/ejecutable',
      explicacion: 'Una vez, antes de repartirlo.',
    },
    {
      tipo: 'necesita',
      desde: 'antes/ejecutable',
      hacia: 'antes/compilador',
      explicacion: 'Para hacerlo. Para ejecutarlo ya no.',
    },
    {
      tipo: 'necesita',
      desde: 'funciones',
      hacia: 'maquina/bytecode',
      explicacion: 'Se empieza por el mismo bytecode, y se vuelve a él.',
    },
    {
      tipo: 'controla',
      desde: 'funciones/contador',
      hacia: 'funciones/codigo',
      explicacion: 'Cuando pasa de un número, se compila.',
    },
    {
      tipo: 'alimenta',
      desde: 'funciones/visto',
      hacia: 'funciones/codigo',
      explicacion: 'Dice qué se puede suponer.',
    },
    {
      tipo: 'necesita',
      desde: 'funciones/codigo',
      hacia: 'funciones/vuelta',
      explicacion: 'Lleva una por cada cosa que supone.',
    },
    {
      tipo: 'apunta',
      desde: 'funciones/vuelta',
      hacia: 'maquina/bucle',
      explicacion: 'Se sigue ahí, en la instrucción que tocaba.',
    },
    {
      tipo: 'transforma',
      desde: 'maquina/bytecode',
      hacia: 'trazas/traza',
      explicacion: 'Se graba lo que hace la máquina en una vuelta.',
    },
    {
      tipo: 'transforma',
      desde: 'trazas/traza',
      hacia: 'trazas/codigo',
      explicacion: 'Se optimiza y se compila.',
    },
    {
      tipo: 'protege',
      desde: 'trazas/guarda',
      hacia: 'trazas/codigo',
      explicacion: 'Lo para en cuanto la vuelta no es como la grabada.',
    },
    {
      tipo: 'apunta',
      desde: 'trazas/guarda',
      hacia: 'maquina/bucle',
      explicacion: 'El resto de la vuelta se interpreta.',
    },
    {
      tipo: 'necesita',
      desde: 'funciones',
      hacia: 'runtime',
      explicacion: 'El recolector tiene que entender los datos del intérprete y los del código compilado.',
    },
    {
      tipo: 'necesita',
      desde: 'antes/ejecutable',
      hacia: 'runtime',
      explicacion: 'En C son unas pocas rutinas. En Go va el recolector entero dentro del archivo.',
    },
    {
      tipo: 'alimenta',
      desde: 'runtime/cargador',
      hacia: 'maquina/bytecode',
      explicacion: 'Lo trae cuando hace falta.',
    },
    {
      tipo: 'protege',
      desde: 'runtime/recolector',
      hacia: 'programa',
      explicacion: 'Le devuelve la memoria que ha dejado de usar.',
    },
    {
      tipo: 'espera',
      desde: 'runtime/excepciones',
      hacia: 'programa',
      explicacion: 'Solo trabajan cuando algo falla.',
    },
  ],
  recorridos: [
    {
      id: 'los-cinco-dan-lo-mismo',
      titulo: 'Los cinco dan lo mismo',
      pasos: [
        { pieza: 'arbol/interprete', texto: 'El que recorre el árbol acaba con `s` en 56.' },
        {
          pieza: 'maquina/bucle',
          texto: 'La máquina virtual, también. Ha hecho diez veces las tres instrucciones.',
        },
        {
          pieza: 'antes/ejecutable',
          texto: 'El de C escribe 56 y ya no lleva el bucle. La cuenta la hizo el compilador.',
        },
        { pieza: 'funciones/codigo', texto: 'Compilando `suma` a mitad de camino sale 56.' },
        { pieza: 'trazas/codigo', texto: 'Y grabando una vuelta del bucle, 56.' },
      ],
    },
    {
      id: 'tres-mas-cuatro-en-el-arbol',
      titulo: '3 + 4, recorriendo el árbol',
      pasos: [
        {
          pieza: 'arbol/interprete',
          texto: 'Empieza por arriba. Es una suma, y necesita lo que haya en los dos lados.',
        },
        { pieza: 'arbol/interprete', texto: 'Baja a la `a`, que vale 3.' },
        { pieza: 'arbol/interprete', texto: 'Baja a la `b`, que vale 4.' },
        { pieza: 'arbol/interprete', texto: 'Con los dos ya puede sumar. Tres visitas para dar un 7.' },
      ],
    },
    {
      id: 'diez-llamadas-y-un-arbol',
      titulo: 'Diez llamadas y un árbol',
      pasos: [
        { pieza: 'arbol/nodos', texto: 'La primera llamada suma 0 y 1. Son tres visitas.' },
        {
          pieza: 'arbol/nodos',
          texto: 'La segunda suma 1 y 2. Los nodos son los mismos, y se visitan otra vez.',
        },
        { pieza: 'arbol/nodos', texto: 'Al acabar el bucle van treinta visitas para hacer diez sumas.' },
      ],
    },
    {
      id: 'cerrar-y-volver-a-abrir',
      titulo: 'Cerrar el programa y volver a abrirlo',
      pasos: [
        { pieza: 'arbol/nodos', texto: 'Al cerrarlo se pierde el árbol. En el disco no había nada de él.' },
        { pieza: 'arbol/nodos', texto: 'Al abrirlo se lee el texto otra vez y se hace entero.' },
      ],
    },
    {
      id: 'tres-mas-cuatro-en-la-maquina',
      titulo: '3 + 4, instrucción a instrucción',
      pasos: [
        {
          pieza: 'maquina/bucle',
          texto: 'Toma la que hay en la 0. `Ldar a1` carga el segundo número, el 4.',
        },
        { pieza: 'maquina/bucle', texto: 'Pasa a la 2. `Add a0` le suma el primero, y ya lleva 7.' },
        { pieza: 'maquina/bucle', texto: 'En la 5, `Return` entrega lo que lleva.' },
      ],
    },
    {
      id: 'arrancarlo-otra-vez',
      titulo: 'Arrancarlo por segunda vez',
      pasos: [
        { pieza: 'maquina/bytecode', texto: 'La primera vez no hay nada guardado.' },
        { pieza: 'maquina/compilador', texto: 'Se traduce el texto, y lo que sale se guarda en el disco.' },
        { pieza: 'maquina/bytecode', texto: 'La segunda no traduce nadie. Se trae lo guardado.' },
        { pieza: 'programa', texto: 'Alguien cambia el texto. Lo guardado es de antes y ya no vale.' },
        { pieza: 'maquina/compilador', texto: 'Se traduce de nuevo, y salen otras instrucciones.' },
      ],
    },
    {
      id: 'llevarlo-a-un-arm',
      titulo: 'Llevarlo a un ordenador con un ARM',
      pasos: [
        {
          pieza: 'antes/ejecutable',
          texto: 'Estos cuatro bytes son instrucciones de un x86. En un ARM no arranca.',
        },
        { pieza: 'antes/compilador', texto: 'Hay que volver al texto y compilarlo para el otro.' },
        { pieza: 'antes/ejecutable', texto: 'Para un ARM son ocho bytes, y no se parecen en nada.' },
        {
          pieza: 'maquina/bytecode',
          texto: 'El bytecode sirve igual. Lo que tiene que haber allí es una máquina que lo entienda.',
        },
      ],
    },
    {
      id: 'un-programa-en-c',
      titulo: 'Un programa en C',
      pasos: [
        { pieza: 'programa', texto: 'El texto, en el ordenador de quien lo escribe.' },
        { pieza: 'antes/compilador', texto: 'Se traduce entero, una vez.' },
        { pieza: 'antes/ejecutable', texto: 'Lo que se reparte es esto. El texto puede no salir de casa.' },
        { pieza: 'runtime', texto: 'Al arrancarlo hay poco más que él.' },
      ],
    },
    {
      id: 'una-funcion-que-se-usa-mucho',
      titulo: 'Una función que se usa mucho',
      pasos: [
        {
          pieza: 'maquina/bytecode',
          texto: 'Al principio solo hay bytecode, y a `suma` no la ha llamado nadie.',
        },
        { pieza: 'maquina/bucle', texto: 'La primera llamada la hace la máquina. 0 y 1 dan 1.' },
        {
          pieza: 'funciones/visto',
          texto: 'De paso apunta qué datos llegan. En dos llamadas, solo enteros.',
        },
        { pieza: 'funciones/contador', texto: 'Con la quinta llega a la marca, y `suma` se compila.' },
        { pieza: 'funciones/codigo', texto: 'La sexta ya va por aquí. 15 y 6 dan 21.' },
      ],
    },
    {
      id: 'se-usa-una-vez',
      titulo: 'Una función que se usa una vez',
      pasos: [
        { pieza: 'maquina/bucle', texto: 'La hace la máquina, y el programa acaba.' },
        {
          pieza: 'funciones/contador',
          texto: 'El contador se queda en 1. Compilarla habría costado mucho más que hacerla.',
        },
      ],
    },
    {
      id: 'llega-un-texto',
      titulo: 'Llega un texto',
      pasos: [
        {
          pieza: 'funciones/codigo',
          texto: 'Le dan dos textos. La primera pregunta dice que no son enteros.',
        },
        { pieza: 'funciones/vuelta', texto: 'No sigue por ahí. Deja apuntado que iba por la instrucción 2.' },
        { pieza: 'maquina/bucle', texto: 'La máquina hace la 2 con los textos. Su suma vale para todo.' },
        {
          pieza: 'funciones/visto',
          texto: 'Queda apuntado que ahí llegan otras cosas, y el código compilado se tira.',
        },
        {
          pieza: 'funciones/codigo',
          texto:
            'Si se sigue usando mucho, se compila otra vez. Ahora no supone nada y llama a una suma general.',
        },
      ],
    },
    {
      id: 'una-suma-que-no-cabe',
      titulo: 'Una suma que no cabe',
      pasos: [
        {
          pieza: 'funciones/codigo',
          texto: 'Son dos enteros, y el resultado no cabe en los 32 bits. Falla la segunda pregunta.',
        },
        {
          pieza: 'funciones/vuelta',
          texto: 'Se tira lo sumado y se vuelve a la instrucción 2, como si no se hubiera hecho.',
        },
        { pieza: 'maquina/bucle', texto: 'La máquina la hace con decimales, y sale 2147483648.' },
        {
          pieza: 'funciones/visto',
          texto: 'Lo apuntado pasa de enteros a números. La próxima vez se compilará para decimales.',
        },
      ],
    },
    {
      id: 'un-bucle-grabado',
      titulo: 'Una vuelta grabada',
      pasos: [
        {
          pieza: 'maquina/bucle',
          texto: 'Las tres primeras vueltas, las de la 0 a la 2, las da la máquina.',
        },
        { pieza: 'trazas/traza', texto: 'La cuarta también, y va apuntando lo que hace.' },
        { pieza: 'trazas/codigo', texto: 'Lo apuntado se compila, y la siguiente vuelta se da aquí.' },
        { pieza: 'trazas/codigo', texto: 'Las de la 4 a la 9 se parecen todas. Son seis seguidas.' },
      ],
    },
    {
      id: 'la-vuelta-del-diez',
      titulo: 'La vuelta del 10',
      pasos: [
        { pieza: 'trazas/guarda', texto: 'El resto de 10 entre 10 es 0. En la vuelta grabada no lo era.' },
        {
          pieza: 'maquina/bucle',
          texto: 'Lo que queda de vuelta lo hace la máquina, desde donde se ha dejado.',
        },
        { pieza: 'trazas/codigo', texto: 'La del 11 entra aquí otra vez.' },
      ],
    },
    {
      id: 'el-final-del-bucle',
      titulo: 'El final del bucle',
      pasos: [
        { pieza: 'trazas/guarda', texto: '`i` ha llegado a 12, y la última pregunta falla.' },
        {
          pieza: 'maquina/bucle',
          texto: 'Aquí se sale para no volver. Lo que haya detrás del bucle lo hace la máquina.',
        },
      ],
    },
    {
      id: 'una-guarda-que-falla-mucho',
      titulo: 'Una guarda que falla mucho',
      pasos: [
        { pieza: 'trazas/guarda', texto: 'Con `n` en mil, esta guarda falla en el 10, en el 20 y en el 30.' },
        {
          pieza: 'trazas/guarda',
          texto: 'A la tercera se graba lo que viene detrás, y queda enganchado aquí.',
        },
        {
          pieza: 'trazas/guarda',
          texto:
            'El 40 pasa de una a otra sin salir. En las mil vueltas se sale 4 veces, y sin la segunda serían 100.',
        },
      ],
    },
    {
      id: 'pasa-el-recolector',
      titulo: 'Pasa el recolector',
      pasos: [
        {
          pieza: 'runtime/recolector',
          texto: 'Hay cuatro objetos en la memoria. El programa ha creado los cuatro y ha soltado dos.',
        },
        {
          pieza: 'runtime/recolector',
          texto: 'Parte de lo que el programa tiene a mano y marca todo lo que alcanza.',
        },
        {
          pieza: 'runtime/recolector',
          texto: 'Los que se han quedado sin marcar no los puede usar nadie. Su sitio vuelve a estar libre.',
        },
      ],
    },
    {
      id: 'cargar-al-usar',
      titulo: 'Una clase que se carga al usarla',
      pasos: [
        {
          pieza: 'runtime/cargador',
          texto: 'El programa ya ha arrancado, y el bytecode de `suma` sigue en el disco, en `Suma.class`.',
        },
        { pieza: 'runtime/cargador', texto: 'La primera llamada lo hace traer.' },
        {
          pieza: 'maquina/bucle',
          texto: 'Ya se puede ejecutar. En la siguiente llamada no habrá que ir al disco.',
        },
      ],
    },
    {
      id: 'si-falta-el-archivo',
      titulo: 'El archivo de la clase se ha perdido',
      pasos: [
        {
          pieza: 'runtime/cargador',
          texto:
            'El programa arranca igual y escribe su primera línea. Nadie ha pedido todavía `Suma.class`.',
        },
        {
          pieza: 'maquina/bucle',
          texto: 'Al llegar a la llamada se pide, no está, y el programa se para con un error.',
        },
      ],
    },
    {
      id: 'un-error-que-sube',
      titulo: 'Un error que sube',
      pasos: [
        {
          pieza: 'runtime/excepciones',
          texto: '`suma` lanza un error porque el resultado no cabe. Están a medias las tres.',
        },
        {
          pieza: 'runtime/excepciones',
          texto: 'En `suma` no lo espera nadie. Se deja y se mira en quien la llamó, `bucle`.',
        },
        {
          pieza: 'runtime/excepciones',
          texto: '`bucle` tampoco. En `main` sí hay quien lo recoja, y el programa sigue ahí.',
        },
      ],
    },
  ],
};

export default lamina;
