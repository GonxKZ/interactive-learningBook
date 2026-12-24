/**
 * Plan del volumen 3: lenguajes. Historia no lineal, sintaxis, semántica, compiladores, enlazado y
 * herramientas.
 *
 * El volumen cuenta cómo nacieron los lenguajes sin dibujar una línea recta y distingue en cada uno
 * cuándo se inventó, cuándo tuvo su primera implementación, cuándo se normalizó y cuándo se hizo
 * popular. Después enseña a leer cualquier lenguaje y a seguir un programa hasta el binario. Hay dos
 * conductores. Uno es «L», un mini-lenguaje de expresiones y reglas para la simulación de partículas
 * que el lector construye entero: gramática, nombres, tipos, intérprete, máquina virtual y bajada a
 * LLVM. Su especificación completa está en el expediente `lenguaje-l`. El otro es un programa real
 * de C con dos unidades de traducción, que se sigue byte a byte del preprocesador al proceso cargado.
 *
 * Cambios respecto al esqueleto (27 capítulos, ahora 31; no se ha quitado nada):
 * - `criterios-de-diseno-de-lenguajes` (nuevo, tras `mapa-de-lenguajes`): Hoare, Wirth, Landin,
 *   Strachey, Kernighan, Gabriel y Steele, que el mapa no puede tratar sin pasar de 9000 palabras.
 * - `analisis-ascendente` (nuevo, se parte `analisis-sintactico`): LR, LALR, generadores y
 *   conflictos. `analisis-sintactico` conserva el descenso recursivo, LL, Pratt, PEG y la diferencia
 *   entre precedencia, asociatividad y orden de evaluación.
 * - `compilar-un-programa-en-c` (nuevo, tras `bajar-a-llvm`): el programa C conductor de principio a
 *   fin, con todas sus etapas, antes de que los capítulos siguientes entren en cada una.
 * - `analisis-de-flujo-de-datos` (nuevo, entre `representacion-intermedia` y `optimizacion`):
 *   retículos, puntos fijos, variables vivas y definiciones que alcanzan, que necesitan tanto la
 *   optimización como la asignación de registros.
 * El orden de los 27 capítulos del esqueleto se mantiene.
 */
import { planificar, type PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

const antesDeLosLenguajes = planificar({
  id: 'antes-de-los-lenguajes',
  titulo: 'Programar sin lenguaje',
  pregunta:
    'Si la máquina solo entiende números, ¿quién tuvo la idea de escribirle en otra cosa, y por qué hizo falta una década para que el resultado fuera tan rápido como lo escrito a mano?',
  promesa:
    'Sabrás explicar qué resolvió cada invento entre el código máquina y FORTRAN (nombres simbólicos, subrutinas, sistemas interpretativos, traductores algebraicos) y por qué a FORTRAN I se le exigió que sus programas fueran tan rápidos como los escritos a mano.',
  bloques: ['B'],
  temas: [
    {
      id: 'programar-en-numeros',
      compromiso:
        'Qué significaba programar una máquina de programa almacenado sin ningún lenguaje: escribir códigos de operación y direcciones absolutas, y por qué insertar una sola instrucción obligaba a renumerar todo lo que venía detrás.',
    },
    {
      id: 'direcciones-simbolicas',
      compromiso:
        'Qué hace un ensamblador (mnemónicos, direcciones simbólicas, tabla de símbolos, dos pasadas) y por qué no cambia el nivel de abstracción del programa: sigue siendo la máquina, con nombres.',
    },
    {
      id: 'programa-recolocable',
      compromiso:
        'Qué es un programa recolocable y cómo un cargador que suma una dirección base permitió combinar rutinas escritas por separado; es el antecedente directo del archivo objeto.',
    },
    {
      id: 'subrutina-cerrada',
      compromiso:
        'Qué distingue una subrutina cerrada de una copia en línea, cómo vuelve al punto de llamada y por qué Dijkstra la contó entre las mayores invenciones del software.',
    },
    {
      id: 'retorno-guardado-en-el-codigo',
      compromiso:
        'Cómo funcionaba el salto a subrutina atribuido a Wheeler y por qué guardar la dirección de retorno en el propio código impedía la recursión y la reentrada (Wirth, §3.5).',
    },
    {
      id: 'biblioteca-de-subrutinas',
      compromiso:
        'Por qué el EDSAC organizó su uso alrededor de una biblioteca de subrutinas y qué problema de reparto del trabajo entre programadores resolvía.',
    },
    {
      id: 'programacion-automatica',
      compromiso:
        'Qué se llamaba «programación automática» en 1954 (mnemónicos, o subrutinas de biblioteca con las direcciones de los operandos rellenadas), qué era el compilador A‑2 de Remington Rand, cuyo manual de 1953 se escribió bajo la dirección de Grace Hopper, y por qué la palabra «compilador» nació con el sentido de reunir rutinas de una biblioteca.',
    },
    {
      id: 'sistemas-interpretativos',
      compromiso:
        'Cómo funcionaban los sistemas interpretativos (Speedcoding para la IBM 701, el «Summer Session Computer» del MIT) que simulaban una máquina sintética con coma flotante, y de dónde salía su factor de 5 a 10 de lentitud.',
    },
    {
      id: 'primeros-traductores-algebraicos',
      compromiso:
        'Qué hicieron Laning y Zierler y el AUTOCODE de Glennie, y por qué decidir cuál fue «el primero» depende de qué se entienda por algebraico (Backus frente a Knuth y Pardo).',
    },
    {
      id: 'economia-de-la-programacion',
      compromiso:
        'Por qué el coste de preparar y depurar programas (dos tercios del coste de un problema y más del 90 % de su tiempo, según Backus) convirtió el traductor eficiente en una cuestión económica.',
    },
    {
      id: 'promesa-de-fortran',
      compromiso:
        'Qué prometía FORTRAN (programas tan buenos como los de un programador humano, sin sus errores) y por qué lo nuevo era esa exigencia, si la notación algebraica ya la tenían Laning y Zierler.',
    },
    {
      id: 'traductor-en-seis-secciones',
      compromiso:
        'Cómo estaba organizado el traductor de FORTRAN I en seis secciones, qué produce cada una (COMPAIL, COMPDO, tabla PRED) y por qué termina en un binario recolocable.',
    },
    {
      id: 'analisis-de-niveles',
      compromiso:
        'Cómo el análisis de niveles de FORTRAN I hacía explícita la precedencia insertando paréntesis en `A + B**C*(E+F)`, cómo de ahí salían los temporales y cómo se ahorraban cargas y almacenamientos.',
    },
    {
      id: 'bloque-basico-de-1957',
      compromiso:
        'Qué era un bloque básico según el artículo de 1957 y cómo la sección 4 estimaba la frecuencia de cada camino simulando la ejecución por Monte Carlo con las sentencias FREQUENCY.',
    },
    {
      id: 'tres-registros-de-indice',
      compromiso:
        'Cómo la sección 5 repartía los tres registros de índice de la IBM 704 entre un número ilimitado de registros simbólicos: el primer antecedente de la asignación de registros.',
    },
    {
      id: 'anecdota-no-es-medicion',
      compromiso:
        'Qué demuestra y qué no el caso de 47 sentencias convertidas en unas 1000 instrucciones en seis minutos, y por qué una anécdota elegida por los autores no es una medición.',
    },
    {
      id: 'fechas-de-fortran',
      compromiso:
        'Cómo distinguir el inicio (1954), los informes preliminares, la entrega (abril de 1957) y la publicación de FORTRAN: el primer ejemplo de las cuatro fechas que tiene todo lenguaje.',
    },
  ],
  prerrequisitos: ['programa-almacenado', 'isa-y-microarquitectura'],
  dialogaCon: ['leer-ensamblador', 'llamadas-y-pila', 'lenguaje-e-implementacion', 'archivos-objeto'],
  hitos: ['ms-1957-fortran-optimizing-compiler'],
  laminas: ['lam-traductor-fortran-1957'],
  instrumentos: [
    'ins-programa-en-numeros',
    'ins-ensamblador-de-dos-pasadas',
    'ins-analisis-de-niveles-fortran',
  ],
  rayosx: ['rx-copiar-o-llamar'],
  terminos: ['subrutina', 'lenguaje-de-alto-nivel'],
  fuentes: [
    '05-1957-backus-fortran-automatic-coding-system',
    '05-1978-backus-hopl1-history-of-fortran',
    '05-1972-dijkstra-ewd340-the-humble-programmer-transcription',
    '05-2005-wirth-good-ideas-through-the-looking-glass',
  ],
  lecturas: ['05-1972-dijkstra-ewd340-the-humble-programmer'],
});

const lisp = planificar({
  id: 'lisp',
  titulo: 'Funciones y símbolos',
  pregunta:
    '¿Se puede programar sin hablar de direcciones ni registros, solo con funciones y símbolos, y que eso se ejecute en una IBM 704?',
  promesa:
    'Sabrás explicar cómo Lisp convirtió los programas en datos, por qué su intérprete apareció casi por accidente, de dónde salió la recuperación automática de memoria y por qué su primer ámbito de nombres fue dinámico sin que nadie lo quisiera.',
  bloques: ['B', 'C'],
  temas: [
    {
      id: 'expresiones-simbolicas-para-el-advice-taker',
      compromiso:
        'Para qué se hizo Lisp (manipular frases formalizadas para el Advice Taker) y por qué eso exigía estructuras de longitud variable que los arrays de FORTRAN no daban.',
    },
    {
      id: 'expresion-condicional',
      compromiso:
        'Qué es una expresión condicional, por qué McCarthy la consideró nueva en 1960 y cómo permite definir funciones recursivas sin ninguna instrucción de salto.',
    },
    {
      id: 'notacion-s-y-notacion-m',
      compromiso:
        'Qué eran las expresiones M y las expresiones S, y por qué la notación de los datos terminó siendo la de los programas.',
    },
    {
      id: 'celda-cons-de-la-704',
      compromiso:
        'Cómo la palabra de 36 bits de la IBM 704, con sus campos de dirección y decremento de 15 bits, dio forma a la celda `cons` y a los nombres `car` y `cdr`.',
    },
    {
      id: 'estructura-compartida-y-borrado',
      compromiso:
        'Qué significa que dos listas compartan una subestructura y por qué eso impide borrar con seguridad sin saber quién más apunta a una celda.',
    },
    {
      id: 'eval-como-funcion-universal',
      compromiso:
        'Cómo `eval` y `apply` definen Lisp en el propio Lisp y por qué McCarthy comparó `apply` con la máquina universal de Turing.',
    },
    {
      id: 'interprete-accidental',
      compromiso:
        'Cómo S. R. Russell convirtió `eval` en el primer intérprete de Lisp programándolo a mano, y por qué eso congeló decisiones que se habían tomado a la ligera.',
    },
    {
      id: 'lista-libre-y-recuperacion',
      compromiso:
        'Cómo funcionaban la lista libre y el ciclo de recuperación de 1960 (marcar lo accesible desde los registros base y recuperar el resto) y por qué cada ciclo debe liberar miles de celdas.',
    },
    {
      id: 'contar-referencias-o-recorrer',
      compromiso:
        'Por qué McCarthy descartó el conteo de referencias en la 704 y qué coste tiene cada alternativa, como antesala del estudio completo de la recolección.',
    },
    {
      id: 'ambito-dinamico-por-accidente',
      compromiso:
        'Cómo buscar los nombres en una lista de asociación que crece al ejecutar produce ámbito dinámico, y por qué la misma función devuelve valores distintos según quién la llame.',
    },
    {
      id: 'funarg',
      compromiso:
        'Qué es una variable libre (la que una función usa sin declararla ni recibirla), qué es el problema FUNARG y cómo lo resolvió Russell llevando el entorno de la definición junto con la función, que es lo que hoy se llama clausura.',
    },
    {
      id: 'scheme-y-llamadas-de-cola',
      compromiso:
        'Qué fijó Scheme en 1975 (ámbito estático y llamadas de cola propias) y por qué una llamada de cola permite iterar en espacio constante.',
    },
    {
      id: 'macros-y-lenguaje-que-crece',
      compromiso:
        'Qué es una macro de Lisp (un programa que escribe programas), qué problema resuelve la higiene y qué quiere decir programar de abajo arriba haciendo crecer el lenguaje.',
    },
    {
      id: 'familia-que-se-ramifica',
      compromiso:
        'Cómo Lisp se dividió en MacLisp, Interlisp, los dialectos de las máquinas Lisp y Scheme, y por qué hizo falta reunificarlo en Common Lisp.',
    },
    {
      id: 'un-libro-como-norma',
      compromiso:
        'Cómo un libro (CLtL, 1984) funcionó como norma de hecho, por qué sus huecos llevaron al comité ANSI X3J13 y qué distingue un libro, una norma y una implementación.',
    },
  ],
  prerrequisitos: ['antes-de-los-lenguajes'],
  dialogaCon: ['clausuras', 'recolectar-basura', 'interprete', 'analisis-semantico'],
  hitos: ['ms-1960-mccarthy-lisp-gc', 'ms-1990-haskell-cltl2-functional-standards'],
  laminas: ['lam-celda-cons-en-la-ibm-704', 'lam-familia-lisp-con-cuatro-fechas'],
  instrumentos: ['ins-eval-de-1960', 'ins-llamada-de-cola-en-espacio-constante'],
  terminos: [
    'expresion-s',
    'ambito-dinamico',
    'ambito-lexico',
    'variable-libre',
    'clausura',
    'llamada-de-cola',
  ],
  fuentes: [
    '05-1960-mccarthy-recursive-functions-symbolic-expressions',
    '05-1979-mccarthy-hopl1-history-of-lisp',
    '05-1993-steele-gabriel-hopl2-evolution-of-lisp',
    '05-1990-steele-common-lisp-the-language-2ed-html',
    '05-2013-shinn-cowan-gleckler-r7rs-scheme-report',
  ],
  lecturas: [
    '05-1993-graham-on-lisp',
    '05-2009-dybvig-tspl4-intro',
    '05-2009-dybvig-tspl4-start',
    '05-2009-dybvig-tspl4-further',
    '05-2009-dybvig-tspl4-binding',
    '05-2009-dybvig-tspl4-control',
    '05-2009-dybvig-tspl4-objects',
    '05-2009-dybvig-tspl4-io',
    '05-2009-dybvig-tspl4-syntax',
    '05-2009-dybvig-tspl4-libraries',
    '05-2009-dybvig-tspl4-records',
    '05-2009-dybvig-tspl4-exceptions',
    '05-2009-dybvig-tspl4-examples',
  ],
});

const algolYBloques = planificar({
  id: 'algol-y-bloques',
  titulo: 'Bloques y gramáticas',
  pregunta:
    '¿Cómo se define un lenguaje para que dos máquinas distintas lo entiendan igual, sin decir cómo se implementa?',
  promesa:
    'Sabrás leer la definición de ALGOL 60 como la primera definición de un lenguaje independiente de la máquina, explicar bloques, ámbito léxico, recursión y los dos pasos de parámetros, y contar qué dijeron de verdad Dijkstra y Knuth sobre `go to`.',
  bloques: ['B', 'C'],
  temas: [
    {
      id: 'informe-independiente-de-la-maquina',
      compromiso:
        'Qué significa definir un lenguaje con un informe independiente de cualquier implementación y por qué Dijkstra lo consideró un paso decisivo de abstracción.',
    },
    {
      id: 'tres-representaciones-del-lenguaje',
      compromiso:
        'Qué distinguía el informe entre lenguaje de referencia, de publicación y representaciones de máquina, y por qué un lenguaje no es su juego de caracteres.',
    },
    {
      id: 'formulas-metalinguisticas',
      compromiso:
        'Cómo leer las fórmulas metalingüísticas del informe (variables entre corchetes angulares, `::=`, `|`, recursión) usando como ejemplo la definición de los números del §2.5.',
    },
    {
      id: 'condicional-sin-ambiguedad',
      compromiso:
        'Cómo la gramática del §4.5.1 impide poner un `if` justo detrás de `then` y evita así la ambigüedad del `else` colgante.',
    },
    {
      id: 'bloque-y-nomenclatura',
      compromiso:
        'Qué es un bloque, qué nombres son locales y cuáles no, y cómo el anidamiento del texto decide qué declaración ve cada uso.',
    },
    {
      id: 'recursion-y-activaciones',
      compromiso:
        'Por qué admitir procedimientos recursivos obliga a crear las variables locales en cada activación, y por qué resultó polémico con las llamadas que guardaban el retorno en un lugar fijo.',
    },
    {
      id: 'enlace-de-acceso-y-de-control',
      compromiso:
        'Cómo una activación encuentra las variables de los bloques que la envuelven en el texto con el enlace de acceso (el *access link* de Aho y otros, que muchos textos llaman enlace estático) y en qué se diferencia del enlace de control, que apunta a la activación de quien la llamó.',
    },
    {
      id: 'paso-por-valor-en-algol',
      compromiso:
        'Qué hacía la lista de valores de un procedimiento y por qué un parámetro por valor se comporta como una variable local inicializada con el argumento.',
    },
    {
      id: 'regla-de-sustitucion-por-nombre',
      compromiso:
        'Qué dice la regla de sustitución del §4.7.3.2, por qué el paso por nombre reevalúa el argumento en cada uso y cómo se implementa con funciones sin argumentos (thunks).',
    },
    {
      id: 'cuestiones-que-el-informe-dejo-abiertas',
      compromiso:
        'Qué cuestiones dejó abiertas el propio informe revisado (efectos laterales de funciones, paso por nombre, `own`, semántica del `for`) y por qué una semántica escrita en prosa las permite.',
    },
    {
      id: 'sintaxis-exacta-semantica-en-prosa',
      compromiso:
        'Por qué la asimetría entre una sintaxis formal y una semántica en lenguaje natural obligó a cada implementador a interpretar el informe.',
    },
    {
      id: 'indice-textual-de-dijkstra',
      compromiso:
        'Cuál es el argumento de EWD215: el progreso de un proceso se describe con índices textuales y contadores dinámicos, y un `go to` arbitrario rompe esa descripción.',
    },
    {
      id: 'respuesta-de-knuth',
      compromiso:
        'Qué respondió Knuth en 1974 (mejores salidas de bucle, indicadores de suceso, transformar programas legibles en eficientes) y qué dice de verdad la frase sobre la optimización prematura, entera.',
    },
    {
      id: 'que-es-programacion-estructurada',
      compromiso:
        'Qué es la programación estructurada (componer secuencia, selección e iteración, cada pieza con una entrada y una salida) y qué lugar le deja a `go to`.',
    },
    {
      id: 'herencia-de-algol',
      compromiso:
        'Qué heredaron de ALGOL 60 los lenguajes de bloques posteriores (bloques, ámbito léxico, recursión, definición con BNF) y qué no heredó casi nadie (el paso por nombre).',
    },
  ],
  prerrequisitos: ['antes-de-los-lenguajes', 'llamadas-y-pila'],
  dialogaCon: ['lisp', 'gramaticas', 'semantica-formal', 'ambito-y-vida'],
  hitos: ['ms-1960-algol60-bnf-blocks'],
  laminas: ['lam-bloques-anidados-y-pila-de-activaciones'],
  instrumentos: ['ins-paso-por-valor-y-por-nombre', 'ins-indice-textual-de-dijkstra'],
  rayosx: ['rx-paso-por-nombre-con-thunks'],
  terminos: [
    'bloque',
    'paso-por-valor',
    'paso-por-nombre',
    'thunk',
    'enlace-de-acceso',
    'programacion-estructurada',
  ],
  fuentes: [
    '05-1960-naur-backus-report-algol60',
    '05-1963-naur-backus-revised-report-algol60',
    '05-1968-dijkstra-ewd215-go-to-considered-harmful-transcription',
    '05-1974-knuth-structured-programming-with-goto',
    '05-1972-dijkstra-ewd340-the-humble-programmer-transcription',
  ],
  lecturas: [
    '05-1968-dijkstra-ewd215-go-to-considered-harmful',
    '05-1972-parnas-criteria-decomposing-systems-into-modules',
  ],
});

const deCplAC = planificar({
  id: 'de-cpl-a-c',
  titulo: 'De CPL a C',
  pregunta:
    '¿Por qué C tiene la forma que tiene, con arrays que se convierten en punteros, declaraciones que imitan el uso y un operador `++`?',
  promesa:
    'Sabrás contar cómo se pasó de CPL a BCPL, a B y a C, máquina a máquina, y reconocer en el C de hoy los rastros de cada paso.',
  bloques: ['B'],
  temas: [
    {
      id: 'cpl-y-su-recorte',
      compromiso:
        'Qué era CPL y qué le quitó Richards en 1967 para obtener BCPL (las reglas de tipos y modos y la variedad de definiciones), y por qué eso lo hacía más fácil de compilar.',
    },
    {
      id: 'todo-es-una-palabra',
      compromiso:
        'Cómo funciona un lenguaje en el que todo es una palabra y el operador decide si se trata de un entero, una dirección o un carácter, y qué errores no puede detectar nadie.',
    },
    {
      id: 'ocode-y-portabilidad-de-bcpl',
      compromiso:
        'Cómo OCODE, el ensamblador de una máquina de pila abstracta, permitía llevar el compilador de BCPL a otra máquina traduciendo solo el código intermedio.',
    },
    {
      id: 'b-en-la-pdp-7',
      compromiso:
        'Cómo hizo Thompson B a partir de BCPL en una PDP‑7 con 8K palabras de 18 bits, y por qué su compilador tuvo que trabajar en una sola pasada.',
    },
    {
      id: 'threaded-code-de-b',
      compromiso:
        'Qué era el *threaded code* que generaba el compilador de B en la PDP‑7 y en qué se diferencia de recorrer un árbol y de generar instrucciones de la máquina.',
    },
    {
      id: 'origen-de-mas-mas',
      compromiso:
        'De dónde vienen `++` y `--`, por qué no pueden venir del autoincremento de la PDP‑11 y si pudieron sugerirlos las celdas de autoincremento de la PDP‑7.',
    },
    {
      id: 'bytes-de-la-pdp-11',
      compromiso:
        'Por qué el direccionamiento por bytes de la PDP‑11 y la coma flotante que se esperaba obligaron a dar tipos a un lenguaje que no los tenía.',
    },
    {
      id: 'de-nb-a-c',
      compromiso:
        'Qué pasó entre 1971 y 1973 (un tipo carácter en B, NB, las estructuras, un intento fallido en 1972) hasta que el núcleo del sistema operativo UNIX se reescribió en C en verano de 1973.',
    },
    {
      id: 'arrays-que-se-vuelven-punteros',
      compromiso:
        'Por qué en C un array se convierte en un puntero a su primer elemento y cómo esa regla conserva el modelo de celdas de BCPL dentro de un lenguaje con tipos.',
    },
    {
      id: 'declaracion-que-imita-el-uso',
      compromiso:
        'Por qué `int *f()` y `int (*f)()` significan cosas distintas y de dónde viene la regla de que una declaración se escribe como la expresión que usa el nombre.',
    },
    {
      id: 'asignacion-compuesta-de-1975',
      compromiso:
        'Qué eran `=+` y `=-` en el C de 1975, por qué se cambiaron por `+=` y `-=` y qué hace hoy `x =+ 2` en un compilador moderno.',
    },
    {
      id: 'preprocesador-opcional',
      compromiso:
        'Cómo llegó el preprocesador en 1972–73, quién le añadió macros con argumentos y compilación condicional, y por qué durante años solo se ejecutaba si el archivo lo pedía.',
    },
    {
      id: 'compilador-portatil-de-johnson',
      compromiso:
        'Cómo estaba hecho el compilador portátil de Johnson (dos pasadas con un código intermedio, un 75 % independiente de la máquina) y qué partes no se dejaban separar de la máquina.',
    },
    {
      id: 'un-libro-y-un-comite',
      compromiso:
        'Por qué el libro de Kernighan y Ritchie de 1978 hizo de norma hasta que el comité ANSI X3J11 escribió una, y qué cambia cuando un lenguaje pasa de estar descrito en un libro a estar definido en una norma.',
    },
  ],
  prerrequisitos: ['antes-de-los-lenguajes', 'enteros'],
  dialogaCon: [
    'historia-de-c',
    'punteros-y-arrays',
    'declaradores',
    'compiladores-que-se-compilan',
    'maquina-virtual',
  ],
  hitos: [
    'ms-1967-bcpl-systems-portability',
    'ms-1972-ritchie-c-language',
    'ms-1978-johnson-pcc-portable-compiler',
  ],
  hiperaristas: ['he-c-and-cpp-evolution-1972-2026'],
  laminas: ['lam-genealogia-cpl-bcpl-b-c'],
  instrumentos: ['ins-celdas-frente-a-bytes', 'ins-threaded-code-de-b'],
  rayosx: ['rx-fosil-de-la-asignacion-compuesta'],
  terminos: ['lenguaje-sin-tipos', 'portabilidad'],
  fuentes: [
    '05-1993-ritchie-hopl2-development-of-c-language-pdf',
    '05-1967-richards-bcpl-reference-manual-mac-m-352',
    '05-1972-thompson-users-reference-to-b',
    '05-1975-ritchie-c-reference-manual',
    '05-2000-ritchie-very-early-c-compilers',
    '06-1978-johnson-tour-through-portable-c-compiler-pcc',
  ],
  lecturas: [
    '05-1993-ritchie-hopl2-development-of-c-language',
    '05-2023-richards-bcpl-cintsys-manual',
    'com-1988-kernighan-ritchie-c-2ed',
  ],
});

const objetosYAbstraccion = planificar({
  id: 'objetos-y-abstraccion',
  titulo: 'Objetos y abstracción',
  pregunta:
    'Cuando un programa crece, ¿cómo consigues que cambiar una decisión no te obligue a tocarlo entero?',
  promesa:
    'Sabrás explicar qué aportaron Simula, Smalltalk, Parnas y CLU, cada uno desde su problema, y distinguir clase, interfaz, método, tipo abstracto, herencia y subtipo con ejemplos que compilan.',
  bloques: ['B', 'C'],
  temas: [
    {
      id: 'procesos-de-simula-i',
      compromiso:
        'Cómo describía Simula I una simulación con procesos que se suspenden y continúan, y por qué eso exigía que las variables de un proceso sobrevivieran al bloque que lo creó.',
    },
    {
      id: 'clase-de-simula-67',
      compromiso:
        'Qué es una clase de Simula 67 (un bloque de ALGOL cuyas variables siguen vivas después de la llamada) y qué es un objeto como ejemplar de esa clase.',
    },
    {
      id: 'subclases-desde-hoare',
      compromiso:
        'Cómo la idea de subclases de registros de Hoare (1968) llevó a las subclases de Simula 67, y qué hereda exactamente una subclase.',
    },
    {
      id: 'atributos-virtuales',
      compromiso:
        'Qué es un atributo virtual (el procedimiento que se elige según el objeto, no según la declaración) y cómo entró en Simula 67 pocas semanas antes de presentarlo en Lysebu.',
    },
    {
      id: 'mensajes-de-smalltalk',
      compromiso:
        'Qué es un mensaje en Smalltalk (pide una operación sin decir cómo hacerla) y cómo se encuentra el método que lo atiende subiendo por la cadena de clases.',
    },
    {
      id: 'todo-es-un-objeto',
      compromiso:
        'Qué quiere decir en Smalltalk que todo sea un objeto, incluidas las clases y los números, y qué le exige eso a la implementación.',
    },
    {
      id: 'modulos-que-esconden-decisiones',
      compromiso:
        'Cuál es el criterio de Parnas para dividir un programa (cada módulo esconde una decisión de diseño) y cómo cambian las dos descomposiciones del índice KWIC cuando cambia el formato de entrada.',
    },
    {
      id: 'tipo-abstracto-en-clu',
      compromiso:
        'Qué es un tipo abstracto de datos en CLU (un *cluster* con una representación oculta y sus operaciones) y en qué se diferencia de una clase con herencia.',
    },
    {
      id: 'iteradores-y-excepciones-de-clu',
      compromiso:
        'Cómo funcionaban los iteradores y las excepciones de CLU y en qué construcciones de Python, C++ y Java se reconocen hoy.',
    },
    {
      id: 'tipos-parametrizados-de-clu',
      compromiso:
        'Cómo parametrizaba CLU sus tipos con cláusulas `where` que exigen operaciones al parámetro, mucho antes de los genéricos de Java.',
    },
    {
      id: 'interfaz-y-metodo',
      compromiso:
        'Qué es una interfaz (las operaciones que una abstracción deja ver) y qué es un método (el código que se ejecuta para un objeto concreto), con el mismo ejemplo en C, Java y Python.',
    },
    {
      id: 'heredar-y-ser-subtipo',
      compromiso:
        'Por qué heredar código y ser subtipo son relaciones distintas, y qué exige la regla de Liskov y Wing: que el subtipo cumpla todas las propiedades demostrables del tipo.',
    },
    {
      id: 'prototipos-de-self',
      compromiso:
        'Cómo prescindió Self de las clases usando prototipos y ranuras, y cómo copiar un objeto sustituye a instanciar una clase.',
    },
    {
      id: 'abstraccion-y-sus-fugas',
      compromiso:
        'Qué es una abstracción (una promesa sobre el comportamiento que permite olvidar la representación) y en qué casos la representación se nota igualmente: tamaño, tiempo y errores.',
    },
  ],
  prerrequisitos: ['algol-y-bloques'],
  dialogaCon: ['herencia-y-despacho', 'clases', 'dividir-un-sistema', 'lenguaje-e-implementacion', 'jvm'],
  hitos: ['ms-1972-simula-smalltalk-oop', 'ms-1977-clu-abstract-data-types'],
  laminas: ['lam-tres-cunas-de-la-abstraccion'],
  instrumentos: ['ins-mensaje-y-busqueda-de-metodo', 'ins-sustitucion-de-liskov'],
  rayosx: ['rx-envio-de-mensaje-en-la-jvm'],
  terminos: [
    'clase',
    'interfaz',
    'abstraccion',
    'metodo',
    'tipo-abstracto-de-datos',
    'herencia',
    'principio-de-sustitucion',
  ],
  fuentes: [
    '05-1978-nygaard-dahl-hopl1-development-of-simula',
    '05-2002-dahl-birth-of-object-orientation-simula',
    '05-1993-kay-hopl2-early-history-of-smalltalk',
    '05-1983-goldberg-robson-smalltalk80-blue-book',
    '05-1992-liskov-hopl2-history-of-clu',
    '05-1972-parnas-criteria-decomposing-systems-into-modules',
    '05-1994-liskov-wing-behavioral-notion-of-subtyping',
  ],
  lecturas: [
    '05-1987-ungar-smith-self-power-of-simplicity',
    '06-2021-nystrom-crafting-interpreters-12-classes',
    '06-2021-nystrom-crafting-interpreters-13-inheritance',
  ],
});

const inferenciaDeTipos = planificar({
  id: 'inferencia-de-tipos',
  titulo: 'Tipos que se deducen',
  pregunta:
    'Si el compilador ya sabe que `x + 1` exige un número, ¿por qué tengo que escribirle el tipo de `x`?',
  promesa:
    'Sabrás deducir a mano el tipo de una función como lo hace ML, explicar por qué a veces no se puede y situar en su orden real los genéricos de CLU, ML, Ada, C++ y Java.',
  bloques: ['B', 'C'],
  temas: [
    {
      id: 'declararlo-todo-o-nada',
      compromiso:
        'Por qué en los años sesenta había que escribir todos los tipos (ALGOL, Pascal) o renunciar a tenerlos (Lisp, BCPL), y qué costaba cada opción.',
    },
    {
      id: 'dos-polimorfismos-de-strachey',
      compromiso:
        'Qué separó Strachey en 1967 entre polimorfismo *ad hoc* y paramétrico, con el `+` de enteros y reales y con `Map`, que aplica una función a cada elemento de una lista, como ejemplos.',
    },
    {
      id: 'ml-dentro-de-lcf',
      compromiso:
        'Por qué ML nació como metalenguaje del demostrador de teoremas LCF y qué necesitaba Milner de sus tipos.',
    },
    {
      id: 'tipos-como-incognitas',
      compromiso:
        'Cómo un programa sin anotaciones genera ecuaciones entre tipos, con variables de tipo como incógnitas, nodo a nodo del árbol.',
    },
    {
      id: 'unificar-dos-tipos',
      compromiso:
        'Qué es unificar dos tipos, para qué sirve comprobar que una variable no aparece dentro de su propio tipo y qué error se obtiene cuando la unificación falla.',
    },
    {
      id: 'algoritmo-w-paso-a-paso',
      compromiso:
        'Cómo trabaja el algoritmo W de Milner sobre la composición `fn f => fn g => fn x => f (g x)` hasta dar su tipo más general.',
    },
    {
      id: 'let-polimorfico',
      compromiso:
        'Por qué `let id = fn x => x in (id 1, id true)` tiene tipo y `fn f => (f 1, f true)` no lo tiene: qué se generaliza en un `let` y qué no en un parámetro.',
    },
    {
      id: 'tipo-principal',
      compromiso:
        'Qué es el tipo principal de una expresión y qué significa que W encuentre siempre el más general cuando hay alguno.',
    },
    {
      id: 'bien-tipado-no-falla',
      compromiso:
        'Qué demostró Milner con «well-typed expressions cannot go wrong», qué errores quedan fuera y por qué eso no prueba que un programa haga lo que debe.',
    },
    {
      id: 'hindley-y-los-logicos',
      compromiso:
        'Qué habían estudiado antes Curry, Newman y Hindley, qué añadió Milner (el polimorfismo en el `let`) y por qué el sistema se llama Hindley–Milner.',
    },
    {
      id: 'tipos-como-argumentos-en-reynolds',
      compromiso:
        'Cómo llegó Reynolds en 1974 al polimorfismo paramétrico pasando los tipos como argumentos explícitos, y en qué se diferencia de que ML los deduzca.',
    },
    {
      id: 'lo-que-garantiza-la-parametricidad',
      compromiso:
        'Qué garantiza el polimorfismo paramétrico (Reynolds 1983; Harper, §16.3): una función polimórfica no puede mirar dentro de un valor de tipo desconocido, y por eso toda expresión de tipo `∀t. t → t` es la identidad.',
    },
    {
      id: 'taxonomia-de-cardelli-y-wegner',
      compromiso:
        'Cuáles son las cuatro clases de polimorfismo de Cardelli y Wegner (paramétrico, de inclusión, sobrecarga y coerción) y en cuál caen los genéricos de Ada, las plantillas de C++ y los genéricos de Java.',
    },
    {
      id: 'clases-de-tipos',
      compromiso:
        'Cómo las clases de tipos de Wadler y Blott (1989) resuelven la sobrecarga pasando diccionarios ocultos, y por qué Haskell las adoptó contra su propia regla de no incluir nada sin probar.',
    },
    {
      id: 'estado-mutable-y-restriccion-de-valores',
      compromiso:
        'Por qué una referencia mutable rompe el polimorfismo del `let` y cómo lo resolvió la revisión de Standard ML con la restricción de valores.',
    },
    {
      id: 'genericos-antes-de-java',
      compromiso:
        'En qué orden aparecieron los tipos parametrizados (CLU, ML, Ada, plantillas de C++, GJ y Java 5) y qué influencia reconocen sus autores entre unos y otros.',
    },
    {
      id: 'deduccion-local-de-l',
      compromiso:
        'Qué deduce L (solo el tipo de una variable a partir de su valor inicial) y en qué se parece y en qué no a `auto` en C++, `var` en Java y `let` en Rust.',
    },
  ],
  prerrequisitos: ['lisp'],
  dialogaCon: [
    'teoria-de-tipos',
    'deduccion-con-auto',
    'genericos-comparados',
    'genericos-en-java',
    'analisis-semantico',
  ],
  hiperaristas: ['he-type-systems-generics-and-polymorphism'],
  laminas: ['lam-unificacion-paso-a-paso'],
  instrumentos: ['ins-algoritmo-w', 'ins-polimorfismo-segun-strachey'],
  rayosx: ['rx-deduccion-local-en-rust'],
  terminos: [
    'inferencia-de-tipos',
    'variable-de-tipo',
    'unificacion',
    'polimorfismo-parametrico',
    'polimorfismo-ad-hoc',
    'clase-de-tipos',
  ],
  fuentes: [
    '05-1967-strachey-fundamental-concepts-in-programming-languages',
    '05-1978-milner-theory-of-type-polymorphism',
    '05-2020-macqueen-harper-reppy-hopl4-history-of-standard-ml',
    '05-1974-reynolds-towards-a-theory-of-type-structure',
    '05-1983-reynolds-types-abstraction-parametric-polymorphism',
    '05-2016-harper-practical-foundations-programming-languages-abridged',
    '05-1985-cardelli-wegner-on-understanding-types-polymorphism',
    '05-1989-wadler-blott-how-to-make-adhoc-polymorphism-less-adhoc',
    '05-2007-hudak-et-al-hopl3-history-of-haskell',
  ],
  lecturas: [
    '05-2010-marlow-haskell-2010-language-report',
    '05-2015-wadler-propositions-as-types',
    'com-2002-pierce-tapl',
  ],
  hilos: ['mini-lenguaje'],
});

const mapaDeLenguajes = planificar({
  id: 'mapa-de-lenguajes',
  titulo: 'El mapa entero',
  pregunta:
    'Si C++ viene de C y Java se parece a C++, ¿por qué no se puede dibujar la historia de los lenguajes como una línea?',
  promesa:
    'Sabrás situar C++, Java, Python, JavaScript, Go y Rust con sus cuatro fechas (invención, primera implementación, norma y adopción), cada una con su fuente, y separar las influencias documentadas de los parecidos de sintaxis.',
  bloques: ['B'],
  temas: [
    {
      id: 'cuatro-fechas',
      compromiso:
        'Qué son las cuatro fechas de un lenguaje (invención, primera implementación, norma y adopción) y por qué ordenar por cada una da una secuencia distinta.',
    },
    {
      id: 'influencias-documentadas',
      compromiso:
        'Cómo se distingue una influencia que reconocen los autores de un simple parecido de sintaxis, con la lista de influencias que publica la referencia de Rust.',
    },
    {
      id: 'cpp-entre-simula-y-c',
      compromiso:
        'Cómo nació C++ como «C with Classes» en 1979 para juntar la organización de Simula con la eficiencia de C, y qué pasó en 1985 y en 1998.',
    },
    {
      id: 'java-segun-su-libro-blanco',
      compromiso:
        'Qué prometía Java en el libro blanco de 1996 (*bytecodes* neutrales respecto a la arquitectura, intérprete, seguridad, hilos) y qué decidió no copiar de C++.',
    },
    {
      id: 'python-despues-de-abc',
      compromiso:
        'Cómo salió Python del proyecto ABC del CWI, cancelado por falta de éxito, y cuáles son sus fechas, de diciembre de 1989 a la 1.0.0 de enero de 1994.',
    },
    {
      id: 'javascript-en-diez-dias',
      compromiso:
        'Qué se hizo en los diez días de mayo de 1995, por qué el código del prototipo seguía siendo el grueso de JavaScript 1.1 en 1996 y cuándo llegó la primera edición de ECMA‑262.',
    },
    {
      id: 'go-y-el-coste-de-compilar',
      compromiso:
        'Por qué en Google se empezó Go a finales de 2007 (2000 bytes de cabeceras por cada byte de fuente C++, concurrencia) y qué tomó de CSP y de la sintaxis de Pascal.',
    },
    {
      id: 'rust-con-ideas-viejas',
      compromiso:
        'Cómo presentó Graydon Hoare Rust en julio de 2010, después de cuatro años y medio de trabajo en su tiempo libre, y qué idea toma de cada lenguaje según su propia referencia.',
    },
    {
      id: 'funcionales-en-el-mapa',
      compromiso:
        'Dónde quedan ML, Haskell, Scheme y Common Lisp, y qué ideas suyas (inferencia, clausuras, recolección, clases de tipos) aparecen después en lenguajes industriales.',
    },
    {
      id: 'plataforma-que-arrastra-al-lenguaje',
      compromiso:
        'Cómo una plataforma hizo popular a un lenguaje sin que el diseño decidiera nada: C con UNIX, JavaScript con Netscape y Java con su máquina virtual.',
    },
    {
      id: 'libro-implementacion-o-norma',
      compromiso:
        'Qué diferencia hay entre un lenguaje definido por una implementación de referencia (CPython), por un libro (K&R) o por una norma (ISO C++, ECMA‑262), con lo que cambia para quien escribe un compilador.',
    },
    {
      id: 'marcas-sin-fuente',
      compromiso:
        'Por qué en el mapa quedan marcas vacías (TypeScript, Kotlin, Swift, los orígenes de Java) y cómo se lee una cronología sin rellenar a ojo las fechas que faltan.',
    },
  ],
  prerrequisitos: ['de-cpl-a-c', 'objetos-y-abstraccion'],
  dialogaCon: [
    'historia-de-c',
    'historia-de-cpp',
    'jvm',
    'cpython-en-marcha',
    'propiedad-en-rust',
    'criterios-de-diseno-de-lenguajes',
  ],
  hitos: ['ms-2020-javascript-20-years-dynamic-web'],
  hiperaristas: ['he-causal-evolutionary-spine-1936-2026'],
  laminas: ['lam-mapa-no-lineal-de-lenguajes'],
  instrumentos: ['ins-cuatro-fechas-de-un-lenguaje'],
  terminos: ['normalizacion-de-un-lenguaje', 'implementacion-de-referencia'],
  fuentes: [
    '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991',
    '05-2007-stroustrup-hopl3-evolving-cpp-1991-2006',
    '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020',
    '05-1996-gosling-mcgilton-java-wp-01-introduction-to-java',
    '05-1996-gosling-mcgilton-java-wp-02-simple-familiar',
    '05-1996-gosling-mcgilton-java-wp-03-object-oriented',
    '05-2009-vanrossum-brief-timeline-of-python',
    '05-2009-vanrossum-personal-history-cwi',
    '05-2009-vanrossum-history-of-python-introduction',
    '05-2020-wirfsbrock-eich-hopl4-javascript-first-20-years',
    '05-2012-pike-go-at-google-language-design',
    '05-2010-hoare-project-servo-rust-intro-talk',
    '05-2015-rust-blog-announcing-rust-1-0',
    '05-2026-rust-reference-influences',
  ],
  lecturas: [
    '05-1996-gosling-mcgilton-java-wp-06-security-in-java',
    '05-1996-gosling-mcgilton-java-wp-07-multithreading',
    '05-1996-gosling-mcgilton-java-wp-09-java-base-system-libraries',
    '05-2020-rust-blog-five-years-of-rust',
    'com-1996-bergin-gibson-hopl2-book',
    'com-1994-stroustrup-design-and-evolution-cpp',
  ],
});

const criteriosDeDisenoDeLenguajes = planificar({
  id: 'criterios-de-diseno-de-lenguajes',
  titulo: 'Cómo se juzga un lenguaje',
  pregunta:
    '¿Por qué un lenguaje me resulta cómodo y otro me pone trampas, si los dos acaban en el mismo código máquina?',
  promesa:
    'Sabrás nombrar los criterios con los que Landin, Hoare, Kernighan, Gabriel, Steele y Wirth juzgaron lenguajes, ver dónde chocan y decir qué sacrificó cada decisión de diseño que encuentres.',
  bloques: ['B', 'C'],
  temas: [
    {
      id: 'setecientos-lenguajes-de-landin',
      compromiso:
        'Qué propuso Landin en 1966 frente a los 1700 lenguajes especiales de su época: una familia, ISWIM, con una parte común y distintas capas de notación.',
    },
    {
      id: 'regla-del-fuera-de-juego',
      compromiso:
        'Cómo funciona la regla del fuera de juego de Landin (la sangría delimita las frases) y cómo la aplica Python convirtiendo la sangría en fichas INDENT y DEDENT.',
    },
    {
      id: 'primera-y-segunda-clase',
      compromiso:
        'Qué quiere decir que un valor sea de primera clase según Strachey, por qué los procedimientos de ALGOL 60 eran de segunda y qué cambia cuando una función se puede guardar en una variable.',
    },
    {
      id: 'cinco-criterios-de-hoare',
      compromiso:
        'Cuáles son los cinco criterios de Hoare (sencillez, seguridad, traducción rápida, código eficiente y legibilidad) y un ejemplo de cada uno en C, Pascal o Java.',
    },
    {
      id: 'seguridad-en-produccion',
      compromiso:
        'Por qué Hoare pedía comprobar los índices también en producción (el chaleco salvavidas que se quita al salir al mar) y cuánto cuesta esa comprobación en un bucle real.',
    },
    {
      id: 'ortogonalidad-y-sus-excesos',
      compromiso:
        'Qué es la ortogonalidad de un diseño (que cualquier construcción se pueda combinar con cualquier otra) y por qué Hoare desconfiaba de ella con el ejemplo de los enteros complejos.',
    },
    {
      id: 'azucar-sintactico',
      compromiso:
        'Qué es el azúcar sintáctico, por qué Hoare atribuye la expresión a Landin y cómo se reconoce: una construcción que se puede reescribir con otras del mismo lenguaje, como `for` con `while`.',
    },
    {
      id: 'consolidar-no-inventar',
      compromiso:
        'Por qué Hoare aconseja al diseñador consolidar ideas probadas en lugar de inventar, y qué lenguajes del libro siguieron o rompieron ese consejo.',
    },
    {
      id: 'tamano-de-un-lenguaje',
      compromiso:
        'Qué criticaban Dijkstra de PL/I (el avión de 7000 botones) y Backus de los lenguajes que crecían «enormous, but not stronger», y cómo se mide el tamaño de un lenguaje con su especificación.',
    },
    {
      id: 'cuello-de-botella-de-backus',
      compromiso:
        'Por qué Backus llamó a la sentencia de asignación el cuello de botella de von Neumann de los lenguajes y qué estilo de programar por funciones propuso a cambio.',
    },
    {
      id: 'notacion-segun-iverson',
      compromiso:
        'Qué defendía Iverson al tratar un lenguaje de programación como herramienta de pensamiento, ejecutable y sin ambigüedad.',
    },
    {
      id: 'pascal-segun-kernighan',
      compromiso:
        'Qué le impidió a Kernighan reescribir *Software Tools* en Pascal: el tamaño de un array en su tipo, la falta de una vía para saltarse los tipos y la compilación por separado.',
    },
    {
      id: 'worse-is-better',
      compromiso:
        'Qué describe Gabriel con *worse is better* (implementación simple antes que interfaz simple) frente al estilo del MIT, con el problema del «PC loser-ing» de UNIX como ejemplo.',
    },
    {
      id: 'lenguaje-que-crece',
      compromiso:
        'Qué demostró Steele dando una charla con solo palabras de una sílaba, y por qué un lenguaje tiene que dejar que sus usuarios añadan palabras que parezcan propias.',
    },
    {
      id: 'igual-para-asignar',
      compromiso:
        'Por qué Wirth considera un error usar `=` para asignar, desde Fortran, y qué fallo produce en C `if (x = 0)`, con los avisos de clang y gcc.',
    },
    {
      id: 'pocos-mecanismos',
      compromiso:
        'Cómo Oberon («Make it as simple as possible») y Lua (tablas y metamecanismos) eligieron pocos mecanismos generales, y qué tuvieron que dejar fuera.',
    },
    {
      id: 'criterios-que-chocan',
      compromiso:
        'Cómo se escribe un juicio de diseño honrado: qué criterio gana, cuál pierde y para quién, sin confundir el éxito de un lenguaje con la calidad de su diseño.',
    },
  ],
  prerrequisitos: ['mapa-de-lenguajes'],
  dialogaCon: [
    'algol-y-bloques',
    'de-cpl-a-c',
    'gramaticas',
    'maquina-virtual',
    'leer-cualquier-linea',
    'defensas-de-memoria',
  ],
  hitos: [
    'ms-1973-hoare-hints-pl-design',
    'ms-2007-lua-oberon-minimalist-design',
    'ms-1966-landin-strachey-pl-concepts',
  ],
  laminas: ['lam-criterios-que-chocan'],
  instrumentos: ['ins-balanza-de-disenos'],
  terminos: ['ortogonalidad', 'azucar-sintactico', 'valor-de-primera-clase'],
  fuentes: [
    '05-1966-landin-next-700-programming-languages',
    '05-1967-strachey-fundamental-concepts-in-programming-languages',
    '05-1973-hoare-hints-on-programming-language-design',
    '05-1972-dijkstra-ewd340-the-humble-programmer-transcription',
    '05-1978-backus-liberated-from-von-neumann-style',
    '05-1981-kernighan-why-pascal-is-not-my-favorite-language',
    '05-1991-gabriel-worse-is-better',
    '05-1998-steele-growing-a-language',
    '05-2005-wirth-good-ideas-through-the-looking-glass',
    '05-2007-wirth-hopl3-modula2-and-oberon',
    '05-2007-ierusalimschy-et-al-hopl3-evolution-of-lua',
  ],
  lecturas: ['05-1980-iverson-notation-as-a-tool-of-thought'],
});

const compiladoresQueSeCompilan = planificar({
  id: 'compiladores-que-se-compilan',
  titulo: 'El huevo y la gallina',
  pregunta: 'El compilador de C está escrito en C. ¿Quién compiló el primero?',
  promesa:
    'Sabrás dibujar cómo arranca un compilador que se compila a sí mismo, compilar para otra máquina desde la tuya, explicar el ataque de Thompson y comprobar con tus manos si una construcción es reproducible.',
  bloques: ['B', 'T'],
  temas: [
    {
      id: 'diagramas-en-t',
      compromiso:
        'Cómo se dibuja un compilador como una T (lenguaje fuente, lenguaje destino y lenguaje en que está escrito) y cómo se encadenan las T para seguir un arranque.',
    },
    {
      id: 'ocode-y-portabilidad',
      compromiso:
        'Cómo llevaba BCPL su compilador a máquinas nuevas: una parte común que produce OCODE para una máquina abstracta y un generador de código que es lo único que se reescribe.',
    },
    {
      id: 'escalera-de-c',
      compromiso:
        'Cómo creció el compilador de C compilando cada versión con la anterior, desde B, y qué muestran las cintas `last1120c` y `prestruct-c`.',
    },
    {
      id: 'autoalojamiento',
      compromiso:
        'Qué gana un lenguaje cuando su compilador está escrito en él mismo (los autores lo usan a diario y lo prueban con su propio código) y qué dependencia crea.',
    },
    {
      id: 'tres-etapas-de-gcc',
      compromiso:
        'Por qué un compilador que se compila a sí mismo se construye varias veces y se comparan los resultados, y qué indica que dos etapas no salgan iguales.',
    },
    {
      id: 'otra-implementacion-para-arrancar',
      compromiso:
        'Cómo arrancan hoy Go (la 1.4 en C construye la 1.5), SBCL (con GNU clisp) y Guile (con un intérprete en C), según las recomendaciones de Bootstrappable Builds.',
    },
    {
      id: 'compilacion-cruzada',
      compromiso:
        'Qué es compilar para una máquina distinta de la que ejecuta el compilador, qué es el triple de destino y por qué un solo clang puede generar código para x86-64, AArch64 y RISC-V.',
    },
    {
      id: 'programa-que-se-reproduce',
      compromiso:
        'Cómo funciona un programa que imprime su propio código, la primera etapa de Thompson, con uno de C de 146 bytes que el lector puede comprobar con `cmp`.',
    },
    {
      id: 'compilador-que-recuerda',
      compromiso:
        'Cómo un compilador aprende qué significa `\\v` y lo sigue sabiendo aunque se borre del código fuente, porque el conocimiento ya vive en el binario.',
    },
    {
      id: 'caballo-de-troya-de-thompson',
      compromiso:
        'Cómo el compilador de Thompson mete una puerta trasera en `login` y en sí mismo sin dejar rastro en el código fuente, y qué quiere decir su moraleja sobre confiar en el código ajeno.',
    },
    {
      id: 'doble-compilacion-diversa',
      compromiso:
        'Cómo detecta Wheeler un compilador manipulado compilándolo por dos caminos distintos, qué supone sobre el compilador de confianza y qué defecto real de tcc encontró así.',
    },
    {
      id: 'construccion-reproducible',
      compromiso:
        'Qué es una construcción reproducible, por qué `__DATE__` la rompe y cómo `SOURCE_DATE_EPOCH` hace que gcc y clang den el mismo objeto dos veces.',
    },
    {
      id: 'binarios-de-arranque',
      compromiso:
        'De dónde salen los binarios con los que una distribución construye su primer compilador y qué piden las buenas prácticas: saber su origen y poder reproducirlos.',
    },
    {
      id: 'interprete-que-se-traduce',
      compromiso:
        'Cómo PyPy aplica la misma idea a un intérprete: un intérprete de Python escrito en RPython que una cadena de traducción convierte en un ejecutable.',
    },
  ],
  prerrequisitos: ['de-cpl-a-c'],
  dialogaCon: [
    'lenguaje-e-implementacion',
    'compilar-un-programa-en-c',
    'generar-codigo',
    'pruebas-que-buscan',
  ],
  hitos: ['ms-1984-thompson-trusting-trust'],
  laminas: ['lam-diagramas-en-t'],
  instrumentos: ['ins-compilador-que-aprende'],
  rayosx: ['rx-programa-que-se-reproduce', 'rx-un-compilador-tres-maquinas'],
  terminos: [
    'arranque-de-un-compilador',
    'autoalojamiento',
    'compilacion-cruzada',
    'construccion-reproducible',
  ],
  fuentes: [
    '05-1984-thompson-reflections-on-trusting-trust',
    '05-2009-wheeler-diverse-double-compiling',
    '05-2026-bootstrappable-builds-best-practices',
    '05-2023-richards-bcpl-cintsys-manual',
    '05-2000-ritchie-very-early-c-compilers',
    '06-2026-clang-driver-design-internals',
  ],
  lecturas: [
    '06-2005-wirth-compiler-construction-part1',
    '06-2005-wirth-compiler-construction-part2',
    '05-2026-pypy-architecture-overview',
  ],
});

const lenguajeEImplementacion = planificar({
  id: 'lenguaje-e-implementacion',
  titulo: 'Un lenguaje no es su implementación',
  pregunta:
    'Si Python es interpretado y Java compilado, ¿por qué Java tiene un intérprete y Python también compila?',
  promesa:
    'Sabrás separar lo que define un lenguaje de cómo lo ejecuta cada implementación, reconocer intérpretes, máquinas virtuales, compilación anticipada y JIT, y leer en una traza real cómo un JIT especula y vuelve atrás.',
  bloques: ['B', 'L'],
  temas: [
    {
      id: 'definicion-frente-a-implementacion',
      compromiso:
        'Qué define un lenguaje (su especificación, una implementación de referencia o ambas) y por qué «interpretado» y «compilado» son propiedades de una implementación.',
    },
    {
      id: 'maquina-abstracta-de-c',
      compromiso:
        'Cómo define la norma de C el significado de un programa con una máquina abstracta en la que la optimización no existe, y qué le basta con respetar a una implementación real.',
    },
    {
      id: 'comportamiento-observable',
      compromiso:
        'Qué cuenta como comportamiento observable en C (accesos `volatile`, lo escrito en archivos y la entrada y salida interactiva) y por qué todo lo demás se puede reordenar o eliminar.',
    },
    {
      id: 'compilar-e-interpretar',
      compromiso:
        'Qué hace un compilador (traducir sin ejecutar) y qué hace un intérprete (ejecutar), con el esquema de fases de Crafting Interpreters y ejemplos de cada uno.',
    },
    {
      id: 'bytecode-y-maquina-virtual',
      compromiso:
        'Qué es el *bytecode*, por qué Java lo presentó en 1996 como formato neutral respecto a la arquitectura y qué gana una implementación al interponer una máquina virtual.',
    },
    {
      id: 'compilacion-anticipada',
      compromiso:
        'Qué es la compilación anticipada (AOT), qué queda en el disco después de compilar y qué información no tiene el compilador en ese momento.',
    },
    {
      id: 'compilar-mientras-se-ejecuta',
      compromiso:
        'Qué es un JIT según Aycock (cualquier traducción hecha después de empezar la ejecución) y por qué él sitúa la primera mención publicada en el LISP de McCarthy de 1960.',
    },
    {
      id: 'traduccion-dinamica-de-smalltalk',
      compromiso:
        'Cómo traducían Deutsch y Schiffman el *bytecode* de Smalltalk-80 a código nativo al vuelo en 1984, guardando el código traducido como una caché.',
    },
    {
      id: 'cache-en-linea',
      compromiso:
        'Cómo funciona una caché en línea (recordar en cada envío el método de la última vez y comprobar solo la clase del receptor) y qué significa que acertase alrededor del 95 % de las veces.',
    },
    {
      id: 'self-y-los-prototipos-rapidos',
      compromiso:
        'Qué problema planteó Self, un lenguaje sin clases y con todo hecho de mensajes, a sus implementadores y qué técnicas de compilación salieron de resolverlo.',
    },
    {
      id: 'desoptimizar-para-depurar',
      compromiso:
        'Qué es la desoptimización (reconstruir el estado sin optimizar de una activación) y por qué Hölzle, Chambers y Ungar la inventaron para depurar código optimizado.',
    },
    {
      id: 'especular-y-volver-atras',
      compromiso:
        'Cómo compila HotSpot suponiendo el caso habitual y qué ocurre cuando la suposición falla: la *uncommon trap* devuelve la ejecución al intérprete y el método se recompila.',
    },
    {
      id: 'medir-el-jit',
      compromiso:
        'Cómo se mide lo que aporta un JIT ejecutando el mismo programa con y sin él (`node --jitless`, `java -Xint`) y por qué la diferencia depende del tamaño del trabajo.',
    },
    {
      id: 'leer-una-desoptimizacion',
      compromiso:
        'Cómo se lee la traza de V8 en la que una suma que siempre recibió enteros se desoptimiza con el motivo «not a Smi» al recibir una cadena.',
    },
    {
      id: 'jit-por-trazas-y-metatrazas',
      compromiso:
        'Qué diferencia hay entre compilar métodos y compilar trazas de bucles, y cómo el *meta-tracing* de PyPy obtiene un JIT a partir de un intérprete escrito en RPython.',
    },
    {
      id: 'runtime',
      compromiso:
        'Qué es el runtime de una implementación (recolector, cargador, excepciones, hilos, biblioteca básica) y por qué una misma lengua puede tener runtimes muy distintos.',
    },
    {
      id: 'tres-implementaciones-de-l',
      compromiso:
        'Qué tres implementaciones tiene L (intérprete de árbol, máquina virtual y bajada a LLVM) y qué deben tener en común para ser el mismo lenguaje.',
    },
  ],
  prerrequisitos: ['mapa-de-lenguajes'],
  dialogaCon: [
    'compilacion-jit',
    'cpython-en-marcha',
    'jvm',
    'interprete',
    'maquina-virtual',
    'objetos-y-abstraccion',
  ],
  hitos: ['ms-1987-ungar-self-prototypes-jit'],
  laminas: ['lam-del-texto-a-la-ejecucion'],
  instrumentos: ['ins-especular-y-volver'],
  rayosx: ['rx-un-bucle-que-nadie-nota', 'rx-tres-sumas-de-java'],
  terminos: [
    'interprete',
    'bytecode',
    'compilacion-aot',
    'compilacion-jit',
    'optimizacion-especulativa',
    'desoptimizacion',
    'cache-en-linea',
    'runtime',
    'maquina-abstracta',
    'comportamiento-observable',
  ],
  fuentes: [
    '06-2021-nystrom-crafting-interpreters-02-map-of-the-territory',
    '04-especificacion-2024-wg14-c23-n3220',
    '05-2003-aycock-brief-history-of-jit',
    '05-1984-deutsch-schiffman-efficient-smalltalk80',
    '05-1987-ungar-smith-self-power-of-simplicity',
    '05-1992-holzle-chambers-ungar-dynamic-deoptimization',
    '05-2001-paleczny-vick-click-hotspot-server-compiler',
    '05-1996-gosling-mcgilton-java-wp-04-architecture-neutral-portable-robust',
    '05-1996-gosling-mcgilton-java-wp-08-performance-comparisons',
    '05-2012-bolz-meta-tracing-jit-rpython-thesis',
    '05-1960-mccarthy-recursive-functions-symbolic-expressions',
    '09-2026-jvms27',
    '08-guide-2026-python-datamodel',
    '05-2026-pypy-architecture-overview',
    '06-2020-cornell-cs6120-lesson-11-dynamic-compilers-jit',
  ],
  lecturas: [
    '06-2021-nystrom-crafting-interpreters-01-introduction',
    '05-1996-gosling-mcgilton-java-wp-05-interpreted-dynamic',
  ],
  hilos: ['mini-lenguaje'],
});

const gramaticas = planificar({
  id: 'gramaticas',
  titulo: 'Leer cualquier gramática',
  pregunta:
    '¿Cómo sabe el compilador dónde acaba una palabra y empieza la siguiente, y cómo leo yo la gramática de un lenguaje que no conozco?',
  promesa:
    'Sabrás describir las fichas de un lenguaje con expresiones regulares, convertirlas en autómatas, leer la gramática de C, Java, Python o Rust en su propia notación y escribir el léxico y la gramática de L.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'de-caracteres-a-fichas',
      compromiso:
        'Qué es una ficha (*token*), qué datos lleva (clase, texto, posición) y qué hace el analizador léxico con espacios y comentarios.',
    },
    {
      id: 'expresiones-regulares',
      compromiso:
        'Qué es una expresión regular en sentido teórico (concatenación, alternativa y repetición) y cómo describe identificadores, enteros y reales.',
    },
    {
      id: 'automatas-finitos',
      compromiso:
        'Qué es un autómata finito, en qué se diferencian el determinista y el no determinista y por qué reconocen exactamente lo mismo.',
    },
    {
      id: 'construccion-de-thompson',
      compromiso:
        'Cómo convierte la construcción de Thompson una expresión regular en un autómata no determinista y cómo lo simulaba en 1968 llevando la lista de todos los estados posibles a la vez.',
    },
    {
      id: 'subconjuntos-y-minimizacion',
      compromiso:
        'Cómo la construcción de subconjuntos da un autómata determinista y cómo se minimiza, contando los estados en cada paso con un ejemplo de L.',
    },
    {
      id: 'retroceso-exponencial',
      compromiso:
        'Por qué los motores con retroceso, como el `re` de Python, tardan un tiempo exponencial con `(a+)+b` y uno basado en autómatas no, con medidas reales.',
    },
    {
      id: 'coincidencia-mas-larga',
      compromiso:
        'Cómo se deciden los empates entre fichas (gana la más larga y, a igual longitud, la primera regla) y por qué `a+++b` es válido en C y `a+++++b` no.',
    },
    {
      id: 'palabras-reservadas-y-blandas',
      compromiso:
        'Qué diferencia hay entre una palabra reservada y una palabra blanda, con `match` en Python y `y` y `o` en L, que son operadores solo en posición infija.',
    },
    {
      id: 'gramaticas-libres-de-contexto',
      compromiso:
        'Qué es una gramática libre de contexto (terminales, no terminales, producciones y símbolo inicial) y qué es una derivación.',
    },
    {
      id: 'arbol-de-derivacion',
      compromiso:
        'Cómo se dibuja el árbol de derivación de una frase y por qué no guarda el orden en que se aplicaron las producciones.',
    },
    {
      id: 'ambiguedad',
      compromiso:
        'Qué es una gramática ambigua, con los dos árboles de `10 - 2 * 5`, y por qué decidir si una gramática cualquiera es ambigua es indecidible.',
    },
    {
      id: 'quitar-la-ambiguedad',
      compromiso:
        'Cómo se escribe una gramática sin ambigüedad con niveles de precedencia y operadores no asociativos, y cómo lo hace la gramática de L.',
    },
    {
      id: 'jerarquia-de-chomsky',
      compromiso:
        'Qué ordena la jerarquía de Chomsky y por qué los paréntesis equilibrados necesitan una gramática libre de contexto y no basta un autómata finito.',
    },
    {
      id: 'bnf-y-sus-variantes',
      compromiso:
        'Cómo pasó la notación de BNF, la del informe de ALGOL 60, a las mil variantes que motivaron la norma ISO 14977 y cómo se lee el EBNF de esa norma.',
    },
    {
      id: 'leer-una-especificacion',
      compromiso:
        'Cómo se consulta la gramática de un lenguaje sin memorizarla: la gramática léxica y la sintáctica de la JLS, el PEG de Python y la notación de la referencia de Rust.',
    },
    {
      id: 'lo-que-la-gramatica-no-dice',
      compromiso:
        'Qué parte de un lenguaje queda fuera de su gramática libre de contexto (tipos, ámbitos, el `typedef` de C) y quién la comprueba.',
    },
    {
      id: 'lexico-de-l',
      compromiso:
        'Cómo es el léxico de L: normalización NFC, identificadores con tildes, enteros con separadores, reales, textos con escapes, comentarios con `#` y sus errores léxicos.',
    },
    {
      id: 'gramatica-de-l',
      compromiso:
        'Cómo es la gramática de L en EBNF y por qué en la condición de un `si` una estructura literal tiene que ir entre paréntesis, igual que en Rust.',
    },
  ],
  prerrequisitos: ['algol-y-bloques', 'lenguaje-e-implementacion'],
  dialogaCon: [
    'lo-indecidible',
    'bytes-y-texto',
    'simbolos-y-contexto',
    'analisis-sintactico',
    'algoritmos-de-cadenas',
  ],
  hitos: ['ms-1968-thompson-regex-nfa'],
  laminas: ['lam-del-texto-a-las-fichas'],
  instrumentos: ['ins-lexer-de-l', 'ins-thompson-nfa-dfa', 'ins-dos-arboles-para-una-frase'],
  rayosx: ['rx-maximo-bocado-en-c'],
  terminos: [
    'token',
    'analizador-lexico',
    'expresion-regular',
    'automata-finito',
    'gramatica',
    'bnf',
    'ambiguedad',
    'palabra-reservada',
  ],
  fuentes: [
    '05-1968-thompson-regular-expression-search-algorithm',
    '06-1996-iso-14977-ebnf-final-draft',
    '06-2014-cmu-15411-pfenning-07-lexical-analysis',
    '06-2014-cmu-15411-pfenning-08-context-free-grammars',
    '06-2012-stanford-cs143-04-lexical-analysis',
    '06-2012-stanford-cs143-08-formal-grammars',
    '06-2023-jls-se21-chapter-2-grammars',
    '06-2026-python-full-grammar-specification',
    '06-2026-rust-reference-grammar-notation',
    '06-2021-nystrom-crafting-interpreters-04-scanning',
    '06-2026-llvm-kaleidoscope-01-lexer',
  ],
  lecturas: [
    '06-2021-nystrom-crafting-interpreters-16-scanning-on-demand',
    '06-1990-grune-jacobs-parsing-techniques-1ed',
    '06-2010-mogensen-basics-of-compiler-design',
    '06-1990-holub-compiler-design-in-c',
  ],
  hilos: ['mini-lenguaje'],
});

const analisisSintactico = planificar({
  id: 'analisis-sintactico',
  titulo: 'Del texto al árbol',
  pregunta: '¿Por qué `a - b - c` es `(a - b) - c` y no `a - (b - c)`, y quién lo decide?',
  promesa:
    'Sabrás escribir a mano un analizador de descenso recursivo y uno de Pratt, comprobar si una gramática es LL(1), entender qué cambia con una PEG y construir el analizador completo de L con recuperación de errores.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'que-hace-un-analizador',
      compromiso:
        'Qué recibe y qué entrega un analizador sintáctico: fichas a la entrada, un árbol o una lista de errores a la salida.',
    },
    {
      id: 'arbol-concreto-y-abstracto',
      compromiso:
        'Qué diferencia hay entre el árbol de derivación y el árbol de sintaxis abstracta, y qué se pierde por el camino (paréntesis, puntos y comas, posiciones que hay que guardar aparte).',
    },
    {
      id: 'descenso-recursivo',
      compromiso:
        'Cómo se escribe un analizador de descenso recursivo, una función por regla, y cómo decide cada función con la ficha siguiente.',
    },
    {
      id: 'first-y-follow',
      compromiso:
        'Cómo se calculan los conjuntos FIRST y FOLLOW y cómo se usan para comprobar si una gramática es LL(1).',
    },
    {
      id: 'recursion-por-la-izquierda',
      compromiso:
        'Por qué la recursión por la izquierda cuelga un descenso recursivo, cómo se elimina y cómo un bucle conserva la asociatividad por la izquierda.',
    },
    {
      id: 'un-nivel-por-precedencia',
      compromiso:
        'Cómo se escriben las expresiones con una función por nivel de precedencia, como en Crafting Interpreters, y cuánto código cuesta con diez niveles.',
    },
    {
      id: 'analizador-de-pratt',
      compromiso:
        'Cómo funciona el analizador de Pratt: un número por operador que dice con cuánta fuerza atrae a sus operandos (*binding power*, heredado de las precedencias de Floyd), una función para la ficha al principio (*nud*) y otra en medio (*led*), y un único bucle para todos los niveles.',
    },
    {
      id: 'precedencia-y-asociatividad',
      compromiso:
        'Qué deciden la precedencia y la asociatividad sobre la forma del árbol, con los casos de C, Python (`-2 ** 2`, `2 ** 3 ** 2`) y L (`no a == b`).',
    },
    {
      id: 'operadores-no-asociativos',
      compromiso:
        'Por qué L rechaza `a < b < c` y `a == b == c`, qué hacen en su lugar C y Python, y cómo se detecta en un analizador de Pratt.',
    },
    {
      id: 'precedencia-no-es-orden',
      compromiso:
        'Por qué la precedencia no dice en qué orden se calculan los operandos: en `f() + g() * h()` L fija izquierda a derecha y C lo deja sin especificar.',
    },
    {
      id: 'gramaticas-de-expresiones-de-analisis',
      compromiso:
        'Qué es una PEG: elección ordenada, predicados y por qué `A ← a / a b` nunca reconoce `ab`.',
    },
    {
      id: 'memoizacion-y-tiempo-lineal',
      compromiso:
        'Cómo la memoización (*packrat*) hace que una PEG se analice en tiempo lineal y cuánta memoria cuesta.',
    },
    {
      id: 'python-y-su-peg',
      compromiso:
        'Cómo está escrita la gramática PEG oficial de Python, qué marcan sus comillas simples y dobles y para qué sirven sus reglas `invalid_`.',
    },
    {
      id: 'recuperarse-de-un-error',
      compromiso:
        'Cómo un analizador en modo pánico salta fichas hasta un punto seguro para seguir y dar más de un error en la misma pasada.',
    },
    {
      id: 'buenos-mensajes-de-error',
      compromiso:
        'Qué hace útil un mensaje de error de sintaxis, con el ejemplo de L que pide paréntesis cuando una estructura aparece en la condición de un `si`.',
    },
    {
      id: 'analizador-de-l',
      compromiso:
        'Cómo se construye el analizador completo de L: descenso recursivo para declaraciones y sentencias, Pratt para expresiones, palabras blandas `y` y `o`, y posiciones en cada nodo.',
    },
  ],
  prerrequisitos: ['gramaticas'],
  dialogaCon: ['orden-de-evaluacion', 'leer-cualquier-linea', 'analisis-ascendente', 'interprete'],
  hitos: ['ms-1975-pratt-yacc-parsing'],
  laminas: ['lam-un-arbol-tres-metodos'],
  instrumentos: ['ins-descenso-recursivo-de-l', 'ins-pratt-de-l', 'ins-peg-y-memoizacion'],
  rayosx: ['rx-arbol-de-clang-para-una-resta'],
  terminos: [
    'analizador-sintactico',
    'arbol-de-sintaxis-abstracta',
    'descenso-recursivo',
    'precedencia',
    'asociatividad',
  ],
  fuentes: [
    '06-1973-pratt-top-down-operator-precedence',
    '06-2007-crockford-top-down-operator-precedence',
    '06-2012-stanford-cs143-09-top-down-parsing',
    '06-2014-cmu-15411-pfenning-09-predictive-parsing',
    '06-2004-ford-parsing-expression-grammars',
    '06-2021-nystrom-crafting-interpreters-05-representing-code',
    '06-2021-nystrom-crafting-interpreters-06-parsing-expressions',
    '06-2021-nystrom-crafting-interpreters-17-compiling-expressions',
    '06-2026-llvm-kaleidoscope-02-parser-ast',
  ],
  lecturas: ['06-2026-llvm-kaleidoscope-06-user-operators', '06-1990-grune-jacobs-parsing-techniques-1ed'],
  hilos: ['mini-lenguaje'],
});

const analisisAscendente = planificar({
  id: 'analisis-ascendente',
  titulo: 'De abajo arriba',
  pregunta:
    'Si escribo la gramática, ¿puede una herramienta escribirme el analizador, y qué quiere decir cuando protesta por un conflicto?',
  promesa:
    'Sabrás seguir a mano un analizador que desplaza y reduce, construir sus autómatas LR(0), SLR(1), LR(1) y LALR(1), leer un conflicto y decidir cómo resolverlo con las reglas de Yacc.',
  bloques: ['C'],
  temas: [
    {
      id: 'desplazar-y-reducir',
      compromiso:
        'Cómo trabaja un analizador ascendente con una pila: desplaza fichas hasta que la cima coincide con el lado derecho de una producción y entonces reduce.',
    },
    {
      id: 'mango',
      compromiso:
        'Qué es el mango (*handle*) de una forma sentencial y por qué reconocerlo es todo el problema del análisis ascendente.',
    },
    {
      id: 'elementos-lr0',
      compromiso:
        'Qué es un elemento LR(0) (una producción con un punto) y cómo se calculan el cierre y la transición para construir el autómata.',
    },
    {
      id: 'tabla-de-acciones',
      compromiso:
        'Cómo se pasa del autómata a la tabla de acciones e ir-a y cómo la usa el analizador con `id + id * id`, paso a paso.',
    },
    {
      id: 'slr-y-follow',
      compromiso:
        'Por qué LR(0) casi nunca basta y cómo SLR(1) usa los conjuntos FOLLOW para decidir cuándo reducir.',
    },
    {
      id: 'lr1-canonico',
      compromiso:
        'Qué añade LR(1) canónico (la ficha de anticipación en cada elemento) y cuánto crece el número de estados: de 12 a 22 en la gramática de expresiones.',
    },
    {
      id: 'lalr-junta-estados',
      compromiso:
        'Cómo LALR(1) junta los estados de LR(1) que solo se distinguen por los símbolos de anticipación (los que tienen el mismo *core*), por qué conserva casi toda la potencia y qué conflictos nuevos puede crear al juntarlos.',
    },
    {
      id: 'conflictos',
      compromiso:
        'Qué son los conflictos de desplazar y reducir y de reducir y reducir, cómo se leen en un informe y por qué la gramática de las sentencias de asignación tiene uno en SLR(1) y ninguno en LALR(1).',
    },
    {
      id: 'si-sino-colgante',
      compromiso:
        'Por qué el `else` opcional da un conflicto en cualquier método LR y cómo la regla de desplazar por defecto lo asocia al `if` más cercano.',
    },
    {
      id: 'yacc-y-sus-reglas',
      compromiso:
        'Cómo se escribe una especificación de Yacc (reglas, acciones y declaraciones), qué reglas aplica Yacc por defecto ante un conflicto y para qué sirven `%left`, `%right` y `%nonassoc`.',
    },
    {
      id: 'acciones-y-atributos',
      compromiso:
        'Cómo la traducción dirigida por la sintaxis construye el árbol o calcula valores con acciones que se ejecutan al reducir.',
    },
    {
      id: 'recuperacion-con-error',
      compromiso:
        'Cómo se recupera un analizador de Yacc tras un fallo con la ficha especial `error` y qué fichas descarta.',
    },
    {
      id: 'limites-de-lr',
      compromiso:
        'Qué gramáticas no acepta ningún LR(k) y qué hacen los métodos generales, como Earley o GLR, que aceptan cualquier gramática libre de contexto a cambio de más tiempo.',
    },
    {
      id: 'generar-o-escribir',
      compromiso:
        'Cuándo conviene un generador y cuándo un analizador escrito a mano, con mensajes de error, recuperación y mantenimiento como criterios.',
    },
  ],
  prerrequisitos: ['analisis-sintactico'],
  dialogaCon: ['gramaticas', 'de-cpl-a-c', 'leer-cualquier-linea'],
  laminas: ['lam-pila-de-un-analizador-lr'],
  instrumentos: ['ins-automata-lr'],
  terminos: ['analisis-ascendente', 'generador-de-analizadores', 'conflicto-desplazar-reducir'],
  fuentes: [
    '06-1975-johnson-yacc-yet-another-compiler-compiler',
    '06-2012-stanford-cs143-10-bottom-up-parsing',
    '06-2012-stanford-cs143-11-lr-and-slr-parsing',
    '06-2012-stanford-cs143-14-lalr-parsing',
    '06-2012-stanford-cs143-16-syntax-directed-translation',
  ],
  lecturas: ['06-1990-holub-compiler-design-in-c', 'com-2006-aho-lam-sethi-ullman-dragon-book'],
});

const analisisSemantico = planificar({
  id: 'analisis-semantico',
  titulo: 'Del árbol al significado',
  pregunta:
    'El programa ya tiene forma de árbol, pero ¿a qué declaración se refiere cada nombre, y quién me avisa de que estoy sumando un texto a un número?',
  promesa:
    'Sabrás resolver los nombres de un programa con una pila de ámbitos, escribir y leer reglas de tipos como juicios, construir el comprobador de tipos de L y ver en el árbol de Clang a qué declaración apunta cada uso.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'lo-que-la-gramatica-no-dice',
      compromiso:
        'Qué reglas de un lenguaje dependen del contexto y no caben en la gramática: declarar antes de usar, no repetir un nombre en un bloque, `break` solo dentro de un bucle, tipos que encajan.',
    },
    {
      id: 'ambito-lexico',
      compromiso:
        'La regla del ámbito léxico (un uso se refiere a la declaración anterior más interna con el mismo nombre) y cómo se aplica con una pila de ámbitos al recorrer el árbol.',
    },
    {
      id: 'tabla-de-simbolos',
      compromiso:
        'Qué guarda una tabla de símbolos (nombre, tipo, ámbito, ranura), cómo se organiza por bloques y en qué se diferencia de la tabla de símbolos de un archivo objeto.',
    },
    {
      id: 'resolver-antes-de-ejecutar',
      compromiso:
        'Por qué los nombres se resuelven antes de ejecutar: el programa de la clausura que ve dos `a` distintas, el fallo que produce un entorno dinámico y cómo lo corrige un resolutor.',
    },
    {
      id: 'ranuras-y-capturas',
      compromiso:
        'Cómo el resolutor de L da a cada variable una ranura y marca las que captura una clausura, lo que después usan el intérprete, la máquina virtual y la bajada a LLVM.',
    },
    {
      id: 'reglas-de-tipos-como-juicios',
      compromiso:
        'Cómo se escribe una regla de tipos con premisas, línea y conclusión, y cómo se leen de abajo arriba para obtener una función recursiva que comprueba tipos.',
    },
    {
      id: 'comprobador-de-tipos-de-l',
      compromiso:
        'Las reglas de tipos de L una a una (aritmética sin conversiones implícitas, comparaciones, estructuras, funciones, `var` solo con datos) y su comprobador, que anota el tipo de cada nodo.',
    },
    {
      id: 'todos-los-caminos-devuelven',
      compromiso:
        'Cómo se comprueba que todos los caminos de una función devuelven un valor y por qué esa regla exige razonar sobre el control y no solo sobre los tipos.',
    },
    {
      id: 'sobrecarga-resuelta-al-compilar',
      compromiso:
        'Cómo L resuelve en tiempo de compilación qué versión de `abs`, `min` o `texto` se llama según los tipos de los argumentos.',
    },
    {
      id: 'mensajes-de-error-utiles',
      compromiso:
        'Qué hace que un error semántico se entienda: posición, nombre del tipo esperado y encontrado, y la premisa concreta que falla.',
    },
    {
      id: 'arbol-decorado-de-clang',
      compromiso:
        'Cómo leer `-ast-dump` de Clang para ver el tipo de cada expresión, las conversiones implícitas que C añade y a qué `VarDecl` apunta cada `DeclRefExpr`.',
    },
    {
      id: 'estatico-y-dinamico',
      compromiso:
        'Qué comprueba el compilador y qué queda para la ejecución, y por qué un desbordamiento de enteros en L solo se detecta al ejecutar.',
    },
  ],
  prerrequisitos: ['analisis-sintactico'],
  dialogaCon: [
    'inferencia-de-tipos',
    'simbolos-y-contexto',
    'ambito-y-vida',
    'teoria-de-tipos',
    'archivos-objeto',
    'clausuras',
  ],
  laminas: ['lam-ambitos-y-ranuras'],
  instrumentos: ['ins-resolutor-de-nombres-de-l', 'ins-comprobador-de-tipos-de-l'],
  rayosx: ['rx-a-que-x-se-refiere'],
  terminos: ['resolucion-de-nombres', 'tabla-de-simbolos', 'semantica-estatica', 'comprobacion-de-tipos'],
  fuentes: [
    '06-2021-nystrom-crafting-interpreters-11-resolving-and-binding',
    '06-2012-stanford-cs143-18-semantic-analysis',
    '06-2014-cmu-15411-pfenning-12-static-semantics',
    '06-2026-clang-introduction-to-ast',
    '06-2023-krishnamurthi-plai-3ed-v3-2-5',
  ],
  lecturas: ['06-2010-mogensen-basics-of-compiler-design', 'com-2002-pierce-tapl'],
  hilos: ['mini-lenguaje'],
});

const semanticaFormal = planificar({
  id: 'semantica-formal',
  titulo: 'Decir exactamente qué hace un programa',
  pregunta:
    'Si dos compiladores dan resultados distintos para el mismo programa, ¿quién tiene razón, y cómo se escribe lo que un programa significa sin que admita dos lecturas?',
  promesa:
    'Sabrás describir el significado de un programa de tres maneras (operacional, denotacional y axiomática), escribir las reglas de paso grande y paso pequeño de L, demostrar con un invariante que un bucle hace lo que dice y explicar qué garantiza un compilador verificado como CompCert.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'por-que-hace-falta',
      compromiso:
        'Por qué la prosa de una norma no basta para decidir qué hace un programa, con casos en que dos implementaciones razonables discrepan, y qué se gana al escribir la semántica con reglas.',
    },
    {
      id: 'tres-maneras',
      compromiso:
        'Qué dice cada una de las tres maneras de dar significado (el cómputo que induce una construcción, el objeto matemático que denota, las propiedades que cumple su efecto) y qué pregunta contesta mejor cada una.',
    },
    {
      id: 'floyd-y-los-diagramas',
      compromiso:
        'Cómo Floyd en 1967 asocia una proposición a cada flecha de un diagrama de flujo y prueba la terminación con una cantidad que decrece y no puede decrecer para siempre.',
    },
    {
      id: 'triple-de-hoare-y-asignacion',
      compromiso:
        'Qué afirma un triple de Hoare, por qué el axioma de la asignación sustituye en la postcondición y cómo se combinan las reglas de la secuencia, la condición y el bucle.',
    },
    {
      id: 'invariantes-de-bucle',
      compromiso:
        'Cómo se encuentra y se usa un invariante, con la división entera de Hoare (x = r + y × q) escrita en L, y por qué la cota del bucle de L sustituye a la cantidad que decrece con la que Floyd probaba que un bucle termina.',
    },
    {
      id: 'correccion-parcial-y-total',
      compromiso:
        'Qué diferencia hay entre corrección parcial y total, por qué Hoare avisa de que su notación solo habla de programas que terminan y qué cambia en L, donde todo programa termina.',
    },
    {
      id: 'desbordamiento-segun-hoare',
      compromiso:
        'Los tres tratamientos del desbordamiento que Hoare enumera en 1969 (estricto, con tope, modular), qué axiomas cumple cada uno y por qué L elige el estricto.',
    },
    {
      id: 'semantica-denotacional',
      compromiso:
        'Qué significa dar a cada programa un objeto matemático independiente de cualquier implementación, la distinción de Scott y Strachey entre numerales y números, y por qué los bucles obligan a usar puntos fijos.',
    },
    {
      id: 'paso-grande-y-paso-pequeno',
      compromiso:
        'Cómo se escriben las reglas de evaluación de paso grande (la semántica natural) y de paso pequeño (la estructural de Plotkin) para las expresiones y sentencias de L, y qué puede expresar cada una.',
    },
    {
      id: 'progreso-y-preservacion',
      compromiso:
        'Qué dicen los teoremas de progreso y preservación, por qué juntos garantizan que un programa de L bien tipado nunca se atasca y por qué eso no impide un error definido como el desbordamiento.',
    },
    {
      id: 'maquina-abstracta-con-almacen',
      compromiso:
        'Cómo cambia la semántica dinámica al añadir un almacén mutable y entornos, y por qué la máquina abstracta de L con celdas es la base del intérprete del capítulo siguiente.',
    },
    {
      id: 'compiladores-verificados',
      compromiso:
        'Qué demuestra CompCert (que el código generado se comporta como prescribe la semántica del programa fuente), con qué herramienta, qué queda fuera de la demostración y qué encontró Csmith en él.',
    },
    {
      id: 'validar-traducciones',
      compromiso:
        'Qué es la validación de traducciones y por qué un validador verificado junto a un compilador sin verificar da garantías tan fuertes como un compilador verificado.',
    },
  ],
  prerrequisitos: ['analisis-semantico'],
  dialogaCon: [
    'lo-indecidible',
    'interprete',
    'comportamiento-indefinido',
    'teoria-de-tipos',
    'pruebas-que-buscan',
  ],
  hitos: ['ms-1969-floyd-hoare-semantics', 'ms-2009-compcert-verified-compiler'],
  laminas: ['lam-tres-maneras-de-dar-significado'],
  instrumentos: ['ins-reduccion-de-l', 'ins-invariante-a-prueba'],
  terminos: [
    'semantica-operacional',
    'semantica-denotacional',
    'semantica-axiomatica',
    'triple-de-hoare',
    'invariante-de-bucle',
    'compilador-verificado',
  ],
  fuentes: [
    '06-1967-floyd-assigning-meanings-to-programs',
    '06-1969-hoare-axiomatic-basis-computer-programming',
    '06-1971-scott-strachey-toward-mathematical-semantics',
    '06-1981-plotkin-structural-operational-semantics',
    '06-1992-nielson-nielson-semantics-with-applications',
    '06-2009-leroy-formal-verification-compcert',
    '06-2026-pierce-software-foundations-vol2-smallstep',
    '06-2026-pierce-software-foundations-vol2-hoare',
    '06-2026-pierce-software-foundations-vol2-types',
    '06-2014-cmu-15411-pfenning-13-dynamic-semantics',
    '06-2014-cmu-15411-pfenning-14-mutable-store',
  ],
  lecturas: [
    '06-2026-pierce-software-foundations-vol1-preface',
    '06-2026-pierce-software-foundations-vol1-lf',
    '06-2026-pierce-software-foundations-vol1-imp',
    '06-2026-pierce-software-foundations-vol2-plf',
    '06-2026-pierce-software-foundations-vol2-equiv',
    '06-2026-pierce-software-foundations-vol2-stlc',
    '05-2016-harper-practical-foundations-programming-languages-abridged',
  ],
  hilos: ['mini-lenguaje'],
});

const interprete = planificar({
  id: 'interprete',
  titulo: 'Un intérprete que recorre el árbol',
  pregunta:
    '¿Cuánto código hace falta para que un programa de L haga algo de verdad, y qué decide el intérprete que no decidía la gramática?',
  promesa:
    'Sabrás escribir el intérprete de árbol de L con entornos, celdas, clausuras, presupuesto y errores con posición, usarlo como definición de referencia del lenguaje y conectarlo al anfitrión que aplica reglas a las partículas.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'el-evaluador-es-un-programa',
      compromiso:
        'Por qué Abelson y Sussman llaman al evaluador la idea más importante de la programación, qué es un evaluador metacircular y cómo `eval` y `apply` de McCarthy se reparten el trabajo.',
    },
    {
      id: 'un-caso-por-nodo',
      compromiso:
        'Cómo se escribe un intérprete de árbol como una función recursiva con un caso por clase de nodo, y la elección entre el patrón Visitor y una función con `switch` sobre el tipo de nodo.',
    },
    {
      id: 'entornos-y-celdas',
      compromiso:
        'Qué es un entorno, qué es el almacén de celdas al que apunta, por qué las variables de L viven en celdas y cómo las ranuras que asignó el resolutor sustituyen la búsqueda por nombre.',
    },
    {
      id: 'clausuras-que-comparten',
      compromiso:
        'Cómo se crea una clausura en L (código más las celdas visibles al crearla), por qué dos contadores creados por la misma función no se pisan y qué fallaría si se copiaran los valores.',
    },
    {
      id: 'control-y-devolver',
      compromiso:
        'Cómo interpreta L `si`, `para` y `devuelve`, y por qué devolver desde dentro de un bucle obliga a deshacer varios niveles de la recursión del intérprete.',
    },
    {
      id: 'aritmetica-exacta-de-l',
      compromiso:
        'Cómo implementa el intérprete la aritmética de `Ent` con comprobación de desbordamiento y la división truncada, y la de `Num` con IEEE 754 sin contracciones, para que el resultado sea idéntico en cualquier máquina.',
    },
    {
      id: 'presupuesto-de-pasos',
      compromiso:
        'Cómo cuenta el intérprete el presupuesto (una unidad por iteración y por llamada), por qué el límite de un millón de unidades da al anfitrión una garantía y cómo se calcula lo que gasta un programa.',
    },
    {
      id: 'errores-con-posicion',
      compromiso:
        'Qué errores de ejecución tiene L (desbordamiento, división por cero, conversión imposible, presupuesto agotado), por qué cada uno lleva línea y columna y por qué no se borra lo ya escrito.',
    },
    {
      id: 'anfitrion-de-particulas',
      compromiso:
        'Cómo el anfitrión aplica las reglas de L a cada partícula en cada paso, qué conversiones hace entre `float` y `Num`, y qué ocurre si una regla falla o cambia el `id`.',
    },
    {
      id: 'definicion-de-referencia',
      compromiso:
        'Por qué el intérprete de árbol es la definición de referencia de L y cómo se usa para comprobar la máquina virtual y la bajada a LLVM en cada programa del libro.',
    },
    {
      id: 'el-modelo-estandar',
      compromiso:
        'Qué entiende Krishnamurthi por el modelo estándar de lenguajes, qué parte de ese modelo tiene L y qué se pierde al quitar la recursión y los bucles sin cota.',
    },
    {
      id: 'por-que-es-lento',
      compromiso:
        'De dónde sale el coste de un intérprete de árbol (punteros a nodos, llamadas recursivas, entornos en el montón) y por qué ese coste lleva al capítulo de la máquina virtual.',
    },
  ],
  prerrequisitos: ['semantica-formal'],
  dialogaCon: ['lisp', 'clausuras', 'que-es-calcular', 'error-numerico', 'maquina-virtual'],
  hitos: ['ms-1996-sicp-plai-crafting-interpreters'],
  laminas: ['lam-entornos-y-celdas'],
  instrumentos: ['ins-interprete-de-l'],
  terminos: ['entorno', 'almacen', 'evaluador-metacircular'],
  fuentes: [
    '06-1996-abelson-sussman-sicp-2ed',
    '06-2023-krishnamurthi-plai-3ed-v3-2-5',
    '06-2021-nystrom-crafting-interpreters-07-evaluating-expressions',
    '06-2021-nystrom-crafting-interpreters-08-statements-and-state',
    '06-2021-nystrom-crafting-interpreters-09-control-flow',
    '06-2021-nystrom-crafting-interpreters-10-functions',
  ],
  lecturas: [
    '06-2021-nystrom-crafting-interpreters-00-contents',
    '06-2021-nystrom-crafting-interpreters-03-the-lox-language',
    '06-2021-nystrom-crafting-interpreters-license',
  ],
  hilos: ['mini-lenguaje', 'particulas'],
});

const maquinaVirtual = planificar({
  id: 'maquina-virtual',
  titulo: 'Una máquina virtual',
  pregunta:
    'Si el intérprete de árbol ya funciona, ¿por qué casi todos los lenguajes de guion compilan antes a otra cosa, y dónde se va el tiempo cuando se ejecuta ese código?',
  promesa:
    'Sabrás compilar L a un bytecode de pila con instrucciones tipadas, ejecutarlo en una máquina virtual con marcos de llamada, upvalues y presupuesto, comparar el despacho con switch y con goto calculado midiéndolos, y leer un bucle traducido a WebAssembly.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'de-arbol-a-secuencia',
      compromiso:
        'Por qué una secuencia plana de instrucciones es más rápida de ejecutar que un árbol: localidad, menos punteros y un bucle de despacho en lugar de llamadas recursivas.',
    },
    {
      id: 'pila-o-registros',
      compromiso:
        'Cómo se diferencian las máquinas de pila (JVM, CPython, clox) y las de registros (Lua 5.0), qué cuesta cada una en tamaño de código y decodificación, y por qué L usa una de pila.',
    },
    {
      id: 'compilar-l-a-bytecode',
      compromiso:
        'Cómo el compilador de L recorre el árbol anotado y emite instrucciones: expresiones en orden postfijo, variables locales en ranuras, constantes en una tabla.',
    },
    {
      id: 'instrucciones-tipadas',
      compromiso:
        'Por qué L tiene `SUMA_E` y `SUMA_N` en lugar de una sola suma, qué ahorra saber los tipos al compilar y por qué hacen falta `MAYOR` y `MAYOR_IG` cuando hay NaN.',
    },
    {
      id: 'saltos-y-bucles',
      compromiso:
        'Cómo se traducen `si` y `para` a saltos condicionales, cómo se rellenan los destinos que aún no se conocen y dónde coloca la instrucción `GASTA` el cobro del presupuesto.',
    },
    {
      id: 'marcos-y-llamadas',
      compromiso:
        'Qué guarda un marco de llamada (función, contador de programa de vuelta, base de las ranuras) y cómo se pasan los argumentos y el resultado por la pila de operandos.',
    },
    {
      id: 'upvalues-abiertos-y-cerrados',
      compromiso:
        'Cómo implementa la máquina las clausuras de L con los upvalues de Lua: apuntan a la pila mientras la función externa vive y se cierran copiando el valor cuando vuelve.',
    },
    {
      id: 'estructuras-en-el-monton',
      compromiso:
        'Cómo representa la máquina las estructuras de L (`NUEVO`, `CAMPO`, `COPIA` y `FIJA` para `con`) y por qué que sean inmutables simplifica compartirlas.',
    },
    {
      id: 'el-bucle-de-despacho',
      compromiso:
        'Qué hace el bucle de despacho en cada instrucción, por qué es un salto indirecto y qué midieron Ertl y Gregg sobre el peso de esos saltos en los intérpretes eficientes.',
    },
    {
      id: 'switch-o-goto-calculado',
      compromiso:
        'Cómo se escribe el despacho con `switch` y con goto calculado, cuántos saltos indirectos deja cada uno en el binario y qué dice la medida en esta máquina con clang y con gcc.',
    },
    {
      id: 'representar-valores',
      compromiso:
        'Qué opciones hay para representar los valores en una máquina dinámica (uniones con etiqueta, NaN boxing) y por qué L, con tipos estáticos, no necesita ninguna.',
    },
    {
      id: 'misma-salida-que-el-arbol',
      compromiso:
        'Cómo se comprueba que la máquina virtual y el intérprete de árbol hacen lo mismo: la misma salida, el mismo error en la misma línea y el mismo gasto de presupuesto en cada programa.',
    },
    {
      id: 'webassembly',
      compromiso:
        'Qué es WebAssembly, por qué lo diseñaron juntos los navegadores, qué ganan con el control estructurado y la validación en una sola pasada, y cómo se lee un bucle traducido por clang.',
    },
  ],
  prerrequisitos: ['interprete'],
  dialogaCon: [
    'prediccion-de-saltos',
    'jvm',
    'cpython-en-marcha',
    'limites-del-recolector',
    'clausuras',
    'generar-codigo',
  ],
  hitos: ['ms-2017-webassembly-portable-isa'],
  laminas: ['lam-de-arbol-a-bytecode'],
  instrumentos: ['ins-maquina-virtual-de-l'],
  rayosx: ['rx-un-salto-o-muchos', 'rx-webassembly-de-un-bucle'],
  terminos: [
    'maquina-virtual-de-proceso',
    'pila-de-operandos',
    'despacho-de-bytecode',
    'codigo-enhebrado',
    'upvalue',
  ],
  fuentes: [
    '06-2021-nystrom-crafting-interpreters-14-chunks-of-bytecode',
    '06-2021-nystrom-crafting-interpreters-15-a-virtual-machine',
    '06-2021-nystrom-crafting-interpreters-22-local-variables',
    '06-2021-nystrom-crafting-interpreters-23-jumping-back-and-forth',
    '06-2021-nystrom-crafting-interpreters-24-calls-and-functions',
    '06-2021-nystrom-crafting-interpreters-25-closures',
    '06-2021-nystrom-crafting-interpreters-30-optimization',
    '06-2003-ertl-gregg-structure-performance-interpreters',
    '06-2005-ierusalimschy-implementation-of-lua-5-0',
    '05-2017-haas-rossberg-et-al-bringing-web-up-to-speed-webassembly',
  ],
  lecturas: [
    '06-2021-nystrom-crafting-interpreters-18-types-of-values',
    '06-2021-nystrom-crafting-interpreters-19-strings',
    '06-2021-nystrom-crafting-interpreters-20-hash-tables',
    '06-2021-nystrom-crafting-interpreters-21-global-variables',
    '06-2021-nystrom-crafting-interpreters-26-garbage-collection',
    '06-2021-nystrom-crafting-interpreters-27-classes-and-instances',
    '06-2021-nystrom-crafting-interpreters-28-methods-and-initializers',
    '06-2021-nystrom-crafting-interpreters-29-superclasses',
    '06-2020-cornell-cs6120-lesson-10-memory-alias-analysis',
  ],
  hilos: ['mini-lenguaje'],
});

const bajarALlvm = planificar({
  id: 'bajar-a-llvm',
  titulo: 'Bajar hasta LLVM',
  pregunta: '¿Cómo se pasa de L a código máquina de verdad sin escribir un compilador para cada procesador?',
  promesa:
    'Sabrás traducir L a la representación intermedia de LLVM con registros virtuales, alloca e intrínsecas con desbordamiento, ejecutarla en caliente con lli y seguirla por mem2reg, -O2 y llc hasta las instrucciones de x86-64.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'que-es-llvm',
      compromiso:
        'Qué es LLVM según Lattner y Adve (un marco para analizar y transformar programas durante toda su vida, con una representación SSA y tipos sencillos) y por qué no es una máquina virtual como la JVM.',
    },
    {
      id: 'leer-un-modulo-de-llvm',
      compromiso:
        'Cómo se lee un módulo de IR de LLVM: globales, declaraciones, funciones, bloques con etiqueta, instrucciones con tipo y el terminador de cada bloque.',
    },
    {
      id: 'registros-virtuales',
      compromiso:
        'Qué es un registro virtual, por qué en el IR hay tantos como haga falta, por qué cada uno se asigna una sola vez y quién decide después cuáles caben en los registros del procesador.',
    },
    {
      id: 'tipos-de-l-en-llvm',
      compromiso:
        'Cómo se representan en LLVM los tipos de L: `i64`, `double` e `i1`, estructuras de L como `struct` de LLVM por puntero y funciones como un par de código y entorno.',
    },
    {
      id: 'variables-con-alloca',
      compromiso:
        'Por qué el emisor de L guarda cada variable en un `alloca` del bloque de entrada en lugar de construir la forma SSA él mismo, como enseña el capítulo 7 de Kaleidoscope.',
    },
    {
      id: 'mem2reg-y-phi',
      compromiso:
        'Qué hace el pase mem2reg (promover a registros los `alloca` del bloque de entrada) y cómo aparecen los nodos `phi` que recuerdan de qué bloque viene el control.',
    },
    {
      id: 'desbordamiento-sin-veneno',
      compromiso:
        'Por qué la aritmética de `Ent` usa `llvm.sadd.with.overflow` y no `add nsw`, qué es el valor veneno que produce `nsw` al desbordar y qué relación tiene con los enteros de C.',
    },
    {
      id: 'errores-y-presupuesto-en-ir',
      compromiso:
        'Cómo se bajan los errores de L (una llamada `noreturn` a `l_error` seguida de `unreachable`) y el presupuesto (una global que se decrementa y se comprueba), y qué hace el runtime de C con `longjmp`.',
    },
    {
      id: 'direcciones-con-getelementptr',
      compromiso:
        'Cómo se calculan con `getelementptr` las direcciones de los campos de una estructura de L, y por qué esa instrucción no lee la memoria.',
    },
    {
      id: 'compilar-en-caliente-con-lli',
      compromiso:
        'Cómo ejecuta `lli` un módulo compilándolo en memoria, en qué se parece al JIT del capítulo 4 de Kaleidoscope y por qué sirve para probar el emisor sin enlazar nada.',
    },
    {
      id: 'lo-que-hace-o2',
      compromiso:
        'Qué cambia `opt -O2` en el IR de una función de L (el contador del presupuesto pasa a un registro dentro del bucle, las comprobaciones de desbordamiento se quedan) y por qué no puede quitar más.',
    },
    {
      id: 'de-ir-a-ensamblador',
      compromiso:
        'Cómo se lee la salida de `llc` para x86-64: la multiplicación seguida de `jo` al bloque de error, el bucle con su comparación y la global leída a través de la GOT.',
    },
    {
      id: 'un-programa-por-todas-las-etapas',
      compromiso:
        'Cómo se sigue un programa de L escrito por ti por todas las etapas a la vez (fichas, árbol, nombres y tipos, intérprete, bytecode y su ejecución, IR) y qué cambia en cada una al tocar una sola línea.',
    },
    {
      id: 'tres-implementaciones-iguales',
      compromiso:
        'Cómo se comprueba que el intérprete, la máquina virtual y el código de LLVM dan la misma salida y el mismo error en cada programa de L, y qué diferencias toleraría una norma y L no tolera.',
    },
  ],
  prerrequisitos: ['maquina-virtual'],
  dialogaCon: [
    'leer-ensamblador',
    'representacion-intermedia',
    'comportamiento-indefinido',
    'enlazador',
    'enteros',
  ],
  hitos: ['ms-2004-llvm-framework'],
  laminas: ['lam-de-l-a-x86'],
  instrumentos: ['ins-emisor-llvm-de-l', 'ins-taller-de-l'],
  rayosx: ['rx-mem2reg-crea-phi', 'rx-l-bajado-a-x86'],
  terminos: ['registro-virtual', 'funcion-intrinseca'],
  fuentes: [
    '06-2004-lattner-adve-llvm-cgo',
    '06-2026-llvm-kaleidoscope-03-codegen-ir',
    '06-2026-llvm-kaleidoscope-04-jit-optimizer',
    '06-2026-llvm-kaleidoscope-05-control-flow',
    '06-2026-llvm-kaleidoscope-07-mutable-variables',
    '06-2026-llvm-language-reference-manual',
    '06-2026-llvm-getelementptr-guide',
  ],
  lecturas: [
    '06-2026-llvm-kaleidoscope-00-index',
    '06-2026-llvm-programmers-manual',
    '06-2020-cornell-cs6120-lesson-06-ssa-static-single-assignment',
  ],
  hilos: ['mini-lenguaje'],
});

const compilarUnProgramaEnC = planificar({
  id: 'compilar-un-programa-en-c',
  titulo: 'Qué pasa al escribir cc',
  pregunta:
    '¿Qué ocurre de verdad entre escribir `clang principal.c fisica.c -lm` y ver el programa en marcha, y qué programas trabajan en ese tiempo?',
  promesa:
    'Sabrás seguir un programa de C de tres archivos por el preprocesador, el compilador, el ensamblador, el enlazador y el cargador, leer lo que hace el controlador con `-###` y explicar byte a byte cómo cambian tres llamadas al enlazar.',
  bloques: ['C', 'T'],
  temas: [
    {
      id: 'el-programa-conductor',
      compromiso:
        'Qué hay en los tres archivos del programa conductor (la cabecera con la macro, la estructura y los prototipos, la física con `hypotf` y una global, y `main` con `printf`) y por qué cada pieza está ahí.',
    },
    {
      id: 'el-controlador',
      compromiso:
        'Por qué `clang` y `gcc` son controladores que lanzan otros programas, cómo se leen `-ccc-print-phases` y `-###`, y qué opciones pasan a `cc1` y al enlazador.',
    },
    {
      id: 'cuatro-etapas',
      compromiso:
        'Las cuatro etapas que describe el manual de GCC (preprocesar, compilar, ensamblar y enlazar), qué archivo produce cada una con `-E`, `-S`, `-c` y `-save-temps`, y cuánto ocupa cada uno.',
    },
    {
      id: 'el-texto-que-ve-el-compilador',
      compromiso:
        'Cómo pasa `fisica.c` de 22 a 1294 líneas tras el preprocesador, de dónde salen las cabeceras del sistema y en qué se convierte `GRAVEDAD * dt`.',
    },
    {
      id: 'tres-representaciones',
      compromiso:
        'Cómo se ve la misma función en el árbol de Clang, en el IR de LLVM, en el GIMPLE de GCC y en ensamblador, y qué decide cada etapa (por ejemplo, el valor exacto de `9.8f`).',
    },
    {
      id: 'el-objeto-no-es-el-programa',
      compromiso:
        'Qué contiene un archivo objeto recién compilado: código con huecos, símbolos definidos y sin definir, y la lista de relocalizaciones que dice cómo rellenar cada hueco.',
    },
    {
      id: 'lo-que-anade-el-enlazador',
      compromiso:
        'Qué archivos añade el controlador al enlazar sin que nadie los pida (`Scrt1.o`, `crti.o`, `crtbeginS.o`, `crtendS.o`, `crtn.o`), qué es `_start` y cómo llega el control a `main`.',
    },
    {
      id: 'tres-llamadas-byte-a-byte',
      compromiso:
        'Cómo cambian al enlazar los bytes de `call avanza`, `call printf` y la lectura de `pasos_dados`: el desplazamiento calculado, el salto a la PLT y el `mov` a través de la GOT convertido en `lea`.',
    },
    {
      id: 'bibliotecas-y-cargador',
      compromiso:
        'Por qué falta `hypotf` si no se pasa `-lm`, qué guarda el ejecutable para que el cargador encuentre libm y libc, y cómo `LD_DEBUG` enseña cada símbolo resuelto con su versión.',
    },
    {
      id: 'una-estructura-con-hueco',
      compromiso:
        'Cómo ocupa la memoria `struct particula` (28 bytes con un hueco de 3 tras `viva`) y cómo se ve con `pahole` y la información de depuración.',
    },
    {
      id: 'lo-que-cambia-con-la-optimizacion',
      compromiso:
        'Qué cambia con `-O2` en cada etapa: el bucle de tres vueltas desenrollado, la constante `rebote` que desaparece como símbolo y las funciones que se insertan en línea.',
    },
    {
      id: 'dos-compiladores-un-resultado',
      compromiso:
        'Qué significa que gcc y clang den la misma salida con binarios distintos, y qué parte de la compilación fija la norma de C, cuál la ABI y cuál cada herramienta.',
    },
    {
      id: 'ver-la-salida-del-compilador',
      compromiso:
        'Cómo se usa Compiler Explorer y sus equivalentes locales (`-S`, `objdump -d -r`, `readelf`) para mirar lo que produce el compilador sin perderse en el ruido.',
    },
  ],
  prerrequisitos: ['bajar-a-llvm'],
  dialogaCon: [
    'del-archivo-al-proceso',
    'leer-ensamblador',
    'structs-por-dentro',
    'unidades-de-traduccion',
    'enlazador',
  ],
  hiperaristas: ['he-compilation-lowering-linking-and-abi'],
  laminas: ['lam-un-programa-de-tres-archivos'],
  instrumentos: ['ins-etapas-del-programa-conductor'],
  rayosx: ['rx-tres-llamadas-byte-a-byte'],
  terminos: ['controlador-del-compilador', 'cadena-de-herramientas'],
  fuentes: [
    '06-2026-gcc-using-gnu-compiler-collection',
    '06-2026-clang-driver-design-internals',
    '06-2026-clang-users-manual',
    '06-2026-gcc-internals-manual-gccint',
    '06-2014-cmu-15411-pfenning-01-overview',
    '06-2020-cornell-cs6120-lesson-01-welcome-overview',
    '06-2026-compiler-explorer-readme',
  ],
  lecturas: [
    '06-2023-siek-essentials-of-compilation',
    '06-2024-cmu-15411-compiler-design-schedule',
    'com-2022-cooper-torczon-engineering-a-compiler-3ed',
    'com-2002-appel-modern-compiler-implementation',
  ],
  hilos: ['particulas'],
});

const representacionIntermedia = planificar({
  id: 'representacion-intermedia',
  titulo: 'La representación intermedia',
  pregunta:
    '¿En qué forma tiene que estar un programa para que un compilador pueda razonar sobre él y cambiarlo sin romperlo?',
  promesa:
    'Sabrás partir un programa en bloques básicos, dibujar su grafo de control, calcular dominadores y fronteras de dominancia, construir la forma SSA con sus funciones φ por los métodos de Cytron y de Braun, y reconocer otras formas de IR como los árboles, el grafo de HotSpot y MLIR.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'por-que-una-ir',
      compromiso:
        'Por qué los compiladores no transforman el texto ni el árbol de sintaxis, y qué gana una IR con instrucciones regulares de tres direcciones.',
    },
    {
      id: 'bloques-basicos',
      compromiso:
        'Qué es un bloque básico, cómo se encuentran sus límites (destinos de salto y terminadores) y cómo se parte la IR de L en bloques.',
    },
    {
      id: 'grafo-de-flujo',
      compromiso:
        'Cómo se forma el grafo de flujo de control con sucesores y predecesores, qué son la entrada, las salidas y las aristas críticas, y cómo se ve el de `suma_cuadrados`.',
    },
    {
      id: 'dominancia',
      compromiso:
        'Qué significa que un bloque domine a otro, qué son el dominador inmediato y el árbol de dominadores, y cómo los calcula el algoritmo iterativo de Cooper, Harvey y Kennedy.',
    },
    {
      id: 'frontera-de-dominancia',
      compromiso:
        'Qué es la frontera de dominancia de un bloque, por qué ahí se juntan valores distintos de una variable y cómo se calcula recorriendo los predecesores de cada unión.',
    },
    {
      id: 'forma-ssa',
      compromiso:
        'Qué es la forma SSA (cada variable se asigna una vez), qué ventaja da tener una sola definición por nombre y qué representa una función φ en la entrada de un bloque.',
    },
    {
      id: 'construccion-de-cytron',
      compromiso:
        'Cómo coloca Cytron las φ con la frontera de dominancia iterada y cómo renombra las variables recorriendo el árbol de dominadores.',
    },
    {
      id: 'minima-y-podada',
      compromiso:
        'Qué diferencia hay entre la SSA mínima y la podada, por qué la mínima pone φ que nadie lee (las de las variables que se vuelven a calcular en cada vuelta) y cómo la vivacidad las quita, como hace mem2reg.',
    },
    {
      id: 'construccion-de-braun',
      compromiso:
        'Cómo construyen Braun y otros la SSA directamente desde el árbol o el bytecode, sin calcular antes la dominancia, y por qué conviene a un compilador de una sola pasada.',
    },
    {
      id: 'salir-de-ssa',
      compromiso:
        'Cómo se eliminan las φ antes de generar código (copias en los predecesores) y por qué las aristas críticas obligan a partirlas.',
    },
    {
      id: 'parametros-de-bloque',
      compromiso:
        'Cómo se expresa la misma idea con bloques que reciben parámetros, como en las notas de Pfenning y en MLIR, y qué tiene de cómodo frente a las φ.',
    },
    {
      id: 'otras-formas-de-ir',
      compromiso:
        'Qué otras IR existen y para qué: árboles de IR, el bytecode de Java como IR de alto nivel, el grafo SSA de Click y Paleczny que usa HotSpot, GENERIC, GIMPLE y RTL en GCC, y los dialectos de MLIR.',
    },
    {
      id: 'la-ir-propia-de-l',
      compromiso:
        'Cómo es la IR propia de L (tres direcciones, registros virtuales con tipo, un terminador por bloque) y por qué los instrumentos del volumen trabajan sobre ella y no sobre LLVM.',
    },
  ],
  prerrequisitos: ['bajar-a-llvm'],
  dialogaCon: ['compilar-un-programa-en-c', 'analisis-de-flujo-de-datos', 'optimizacion', 'compilacion-jit'],
  hitos: ['ms-1991-cytron-ssa-form'],
  laminas: ['lam-dominancia-y-phi'],
  instrumentos: ['ins-construir-ssa-de-l'],
  terminos: [
    'representacion-intermedia',
    'bloque-basico',
    'grafo-de-flujo-de-control',
    'dominancia',
    'frontera-de-dominancia',
    'forma-ssa',
    'funcion-phi',
  ],
  fuentes: [
    '06-1991-cytron-et-al-efficiently-computing-ssa',
    '06-2001-cooper-harvey-kennedy-simple-fast-dominance',
    '06-2013-braun-et-al-simple-efficient-ssa-construction',
    '06-2015-rastello-et-al-static-single-assignment-book',
    '06-2014-cmu-15411-pfenning-06-static-single-assignment',
    '06-1995-click-paleczny-simple-graph-based-ir',
    '06-2020-lattner-et-al-mlir-compiler-infrastructure',
    '06-2020-cornell-cs6120-lesson-02-representing-programs-bril',
  ],
  lecturas: [
    '06-2014-cmu-15411-pfenning-10-ir-trees',
    '06-2012-stanford-cs143-23-intermediate-representation',
    '06-2020-cornell-cs6120-lesson-05-global-analysis-dominance',
  ],
  hilos: ['mini-lenguaje'],
});

const analisisDeFlujoDeDatos = planificar({
  id: 'analisis-de-flujo-de-datos',
  titulo: 'Saber sin ejecutar',
  pregunta:
    '¿Cómo sabe el compilador que una variable ya no se va a usar, o que en un punto siempre vale 3, sin ejecutar el programa, y por qué esa respuesta es siempre aproximada?',
  promesa:
    'Sabrás plantear un análisis de flujo de datos como un sistema de ecuaciones sobre un retículo, resolverlo con una lista de trabajo hasta el menor punto fijo, y aplicar a la IR de L la vivacidad, las definiciones que alcanzan, las expresiones disponibles y la propagación de constantes.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'aproximar-es-obligatorio',
      compromiso:
        'Por qué todo análisis estático aproxima (el teorema de Rice), qué significa que una aproximación sea segura para un uso concreto y por qué la vivacidad es exacta en un programa sin saltos.',
    },
    {
      id: 'todos-los-caminos',
      compromiso:
        'Por qué el análisis da por posibles todos los caminos del grafo de control, incluso los que no se recorren nunca, y por qué en L, donde todo programa termina, sigue siendo aproximado.',
    },
    {
      id: 'vivacidad',
      compromiso:
        'Qué es una variable viva en un punto, cómo se calcula hacia atrás con las ecuaciones de uso y definición de cada bloque y para qué la necesitan la asignación de registros y la eliminación de código.',
    },
    {
      id: 'definiciones-que-alcanzan',
      compromiso:
        'Qué definiciones de una variable pueden llegar a un punto, cómo se calculan hacia delante con lo que genera y lo que mata cada bloque y qué relación tienen con las φ de la forma SSA.',
    },
    {
      id: 'expresiones-disponibles',
      compromiso:
        'Cómo se sabe que una expresión ya se calculó por todos los caminos y no ha cambiado, por qué ese análisis junta con intersección y no con unión, y qué optimización permite.',
    },
    {
      id: 'reticulos',
      compromiso:
        'Qué es un retículo, qué representan su orden, su elemento mínimo y su operación de unión en un análisis, y qué significa que tenga altura finita.',
    },
    {
      id: 'funciones-monotonas',
      compromiso:
        'Qué es una función de transferencia monótona, por qué más información a la entrada nunca debe dar menos a la salida y qué pasa si una función no lo es.',
    },
    {
      id: 'menor-punto-fijo',
      compromiso:
        'Qué dice el teorema de punto fijo de Kleene sobre un retículo de altura finita, por qué la solución que se busca es la menor y por qué iterar desde el mínimo siempre termina.',
    },
    {
      id: 'lista-de-trabajo',
      compromiso:
        'Cómo funciona el algoritmo de lista de trabajo, por qué evalúa menos bloques que las vueltas completas y cómo influye el orden inicial (postorden inverso hacia delante, postorden hacia atrás).',
    },
    {
      id: 'propagacion-de-constantes-como-analisis',
      compromiso:
        'Cómo es el retículo de la propagación de constantes (sin información, una constante, varias) y cómo se combinan los valores que llegan por dos caminos.',
    },
    {
      id: 'memoria-en-el-analisis',
      compromiso:
        'Qué cambia cuando las instrucciones leen y escriben memoria: por qué un `store` a través de un puntero puede matar cualquier hecho y cómo eso lleva al análisis de alias.',
    },
    {
      id: 'mas-alla-de-una-funcion',
      compromiso:
        'Qué añade el análisis entre procedimientos (resúmenes de cada función y el grafo de llamadas) y por qué es tan caro que casi todos los compiladores lo limitan.',
    },
  ],
  prerrequisitos: ['representacion-intermedia'],
  dialogaCon: ['lo-indecidible', 'optimizacion', 'generar-codigo', 'semantica-formal'],
  laminas: ['lam-ecuaciones-de-flujo'],
  instrumentos: ['ins-marco-de-flujo-de-l'],
  terminos: [
    'analisis-de-flujo-de-datos',
    'reticulo',
    'menor-punto-fijo',
    'variable-viva',
    'definicion-que-alcanza',
  ],
  fuentes: [
    '06-2026-moller-schwartzbach-static-program-analysis',
    '06-2014-cmu-15411-pfenning-04-liveness-analysis',
    '06-2014-cmu-15411-pfenning-05-dataflow-analysis',
    '06-2020-cornell-cs6120-lesson-04-data-flow-analysis',
  ],
  lecturas: ['06-2020-cornell-cs6120-lesson-08-global-optimization-loops'],
  hilos: ['mini-lenguaje'],
});

const optimizacion = planificar({
  id: 'optimizacion',
  titulo: 'Optimizar sin cambiar el significado',
  pregunta:
    'Si el compilador cambia mi programa, ¿qué le impide cambiar lo que hace, y hasta dónde puede llegar?',
  promesa:
    'Sabrás explicar la regla «como si» con el texto de la norma de C, aplicar a la IR de L la propagación de constantes, la eliminación de código muerto, la numeración de valores, el movimiento de código y la expansión en línea, y ver con salidas reales de clang y gcc cuándo el análisis de alias permite o impide una optimización.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'regla-como-si',
      compromiso:
        'Qué dice la norma de C sobre la máquina abstracta y la implementación real, cuáles son los requisitos mínimos que hay que respetar (`volatile`, archivos, dispositivos) y por qué todo lo demás se puede cambiar.',
    },
    {
      id: 'un-bucle-que-desaparece',
      compromiso:
        'Cómo clang sustituye un bucle de suma por una fórmula cerrada, por qué gcc no lo hace y cómo se comprueba que los dos dan lo mismo, incluso cuando la suma da la vuelta.',
    },
    {
      id: 'propagacion-de-constantes',
      compromiso:
        'Cómo funciona la propagación de constantes, qué añade la versión condicional de Wegman y Zadeck al ignorar las ramas que nunca se toman y por qué es conservadora.',
    },
    {
      id: 'codigo-muerto',
      compromiso:
        'Qué código se puede quitar (resultados que nadie usa, bloques inalcanzables, almacenamientos que se sobrescriben) y por qué la versión agresiva supone muerto todo lo que no se demuestre vivo.',
    },
    {
      id: 'numeracion-de-valores',
      compromiso:
        'Cómo la numeración de valores, local y global, reconoce que dos instrucciones calculan lo mismo y las sustituye por una, y por qué la forma SSA la hace sencilla.',
    },
    {
      id: 'mover-codigo',
      compromiso:
        'Cómo saca el compilador del bucle lo que no cambia en cada vuelta, cómo el movimiento global de código de Click elige el bloque más tardío en el bucle menos profundo y qué riesgo tiene subir una división.',
    },
    {
      id: 'variables-de-induccion',
      compromiso:
        'Qué son las variables de inducción y cómo se sustituye una multiplicación por índice en cada vuelta por un puntero que avanza.',
    },
    {
      id: 'expansion-en-linea',
      compromiso:
        'Qué ganancia directa e indirecta tiene copiar el cuerpo de una función en el lugar de la llamada, qué cuesta en tamaño y por qué no se puede hacer entre unidades de traducción sin LTO.',
    },
    {
      id: 'analisis-de-alias',
      compromiso:
        'Qué preguntas responde el análisis de alias (NoAlias, MayAlias, PartialAlias, MustAlias) y por qué de la respuesta depende reutilizar un valor leído o sacar una lectura de un bucle.',
    },
    {
      id: 'restrict-y-tipos',
      compromiso:
        'Cómo `restrict` y las reglas de tipo efectivo cambian el código que genera clang en tres funciones casi iguales, y qué hace `-fno-strict-aliasing`.',
    },
    {
      id: 'niveles-y-pases',
      compromiso:
        'Qué hay detrás de `-O0`, `-O1`, `-O2`, `-O3` y `-Os`, cómo se lista la cadena de pases de LLVM y por qué el orden de los pases cambia el resultado.',
    },
    {
      id: 'optimizar-l',
      compromiso:
        'Qué se puede optimizar en L, donde no hay punteros, las estructuras son inmutables y el desbordamiento está definido, y por qué toda optimización tiene que conservar el error y su línea.',
    },
  ],
  prerrequisitos: ['analisis-de-flujo-de-datos'],
  dialogaCon: [
    'tipo-efectivo-y-aliasing',
    'comportamiento-indefinido',
    'enlazador',
    'lo-que-hace-el-compilador',
    'lenguaje-e-implementacion',
  ],
  laminas: ['lam-una-funcion-pase-a-pase'],
  instrumentos: ['ins-optimizador-de-l'],
  rayosx: ['rx-bucle-convertido-en-formula', 'rx-tres-funciones-y-el-alias'],
  terminos: [
    'regla-como-si',
    'propagacion-de-constantes',
    'eliminacion-de-codigo-muerto',
    'numeracion-de-valores',
    'invariante-de-bucle-movido',
    'expansion-en-linea',
    'analisis-de-alias',
  ],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '06-1991-wegman-zadeck-constant-propagation-conditional-branches-sccp',
    '06-1995-click-global-code-motion-global-value-numbering',
    '06-2026-llvm-alias-analysis-infrastructure',
    '06-2026-llvm-analysis-and-transform-passes',
    '04-especificacion-2025-gcc-optimize-strict-aliasing',
    '06-2020-cornell-cs6120-lesson-03-local-analysis-optimization',
  ],
  lecturas: [
    '06-2020-cornell-cs6120-lesson-07-llvm-hands-on',
    '06-2020-cornell-cs6120-lesson-09-interprocedural-analysis',
    '06-2021-lopes-lee-regehr-et-al-alive2-translation-validation-llvm',
  ],
  hilos: ['mini-lenguaje'],
});

const comportamientoIndefinido = planificar({
  id: 'comportamiento-indefinido',
  titulo: 'Comportamiento indefinido',
  pregunta:
    'Si C es un ensamblador portable, ¿por qué el mismo programa da resultados distintos con `-O0` y con `-O2`?',
  promesa:
    'Sabrás distinguir con el texto de C23 lo indefinido, lo no especificado y lo definido por la implementación, predecir qué hace un compilador con un programa que sale del contrato, reconocer los casos reales que lo muestran y explicar cómo LLVM representa ese contrato con poison y freeze.',
  bloques: ['C', 'T'],
  temas: [
    {
      id: 'el-mito-del-ensamblador-portable',
      compromiso:
        'De dónde viene la idea de C como «high-level assembler» según la justificación de C99, qué quería decir allí y por qué no significa que cada línea se traduzca a unas instrucciones fijas.',
    },
    {
      id: 'tres-categorias',
      compromiso:
        'Qué distingue en C23 el comportamiento definido por la implementación, el no especificado y el indefinido, con un ejemplo de cada uno y el anexo J donde se enumeran.',
    },
    {
      id: 'por-que-existe',
      compromiso:
        'Por qué la norma deja cosas sin definir según la justificación de C99: no obligar a detectar errores difíciles de diagnosticar, dejar sitio a extensiones y generar código rápido en máquinas muy distintas.',
    },
    {
      id: 'todo-el-programa-sin-significado',
      compromiso:
        'Por qué en C una operación indefinida deja sin significado todo el programa y no solo esa operación, y qué son las funciones de tipo 1, 2 y 3 de Regehr.',
    },
    {
      id: 'desbordamiento-con-signo',
      compromiso:
        'Cómo el desbordamiento con signo permite convertir `x + 1 > x` en verdadero y `x * 2 / 2` en `x`, por qué gcc lo hace incluso con `-O0` y qué cambia `-fwrapv`.',
    },
    {
      id: 'bucles-que-se-suponen-finitos',
      compromiso:
        'Cómo un bucle `i <= n` no termina con `-O0` y devuelve un número con `-O2`, y por qué con `-fwrapv` clang devuelve 1 apoyándose en la regla de C23 que deja suponer que un bucle termina.',
    },
    {
      id: 'comprobaciones-que-desaparecen',
      compromiso:
        'Cómo desaparecen una comprobación de puntero nulo después de una lectura y una comprobación de desbordamiento de puntero, qué compiladores lo hacen hoy y qué es el código inestable de Wang y otros.',
    },
    {
      id: 'optimizaciones-que-se-suman',
      compromiso:
        'Por qué ninguna optimización por separado parece peligrosa y la suma de dos sí, con el ejemplo de Lattner de eliminar código muerto y comprobaciones de nulo redundantes.',
    },
    {
      id: 'el-tiempo-y-lo-observable',
      compromiso:
        'Qué pasa con lo que ocurre antes del error: la división adelantada a una escritura `volatile` de Regehr, las dos opciones que planteó Leroy y la nota de C23 que obliga a respetar lo observable anterior.',
    },
    {
      id: 'poison-y-undef',
      compromiso:
        'Por qué LLVM retrasa el error con valores poison y undef para poder especular, qué problemas daba tener los dos y qué propone `freeze`.',
    },
    {
      id: 'l-sin-nada-indefinido',
      compromiso:
        'Qué pasaría si la bajada de L usara `add nsw` (LLVM borra su comprobación de desbordamiento) y por qué L usa las funciones intrínsecas, con lo que cuesta eso.',
    },
    {
      id: 'dialectos-de-c',
      compromiso:
        'Qué hacen `-fwrapv`, `-fno-strict-overflow`, `-fno-strict-aliasing` y `-fno-delete-null-pointer-checks`, y por qué un programa que depende de ellos ya no es C portable.',
    },
    {
      id: 'detectar-lo-indefinido',
      compromiso:
        'Qué encuentran UBSan y los avisos del compilador y qué se les escapa, con el caso en que gcc pliega una comparación antes de instrumentarla y UBSan no avisa.',
    },
    {
      id: 'punteros-con-historia',
      compromiso:
        'Por qué dos punteros con los mismos bytes pueden no ser intercambiables, con el ejemplo de Memarian y Sewell reproducido con gcc 15, como puente hacia la procedencia de punteros.',
    },
  ],
  prerrequisitos: ['optimizacion'],
  dialogaCon: [
    'procedencia-de-punteros',
    'detectores-de-memoria',
    'tipo-efectivo-y-aliasing',
    'semantica-formal',
    'lenguaje-e-implementacion',
    'enteros',
  ],
  hiperaristas: ['he-provenance-aliasing-and-memory-safety'],
  mitos: [1],
  laminas: ['lam-el-contrato-de-c'],
  instrumentos: ['ins-predice-que-hace-el-compilador'],
  rayosx: ['rx-una-comprobacion-que-desaparece', 'rx-l-con-nsw'],
  terminos: [
    'comportamiento-indefinido',
    'comportamiento-no-especificado',
    'comportamiento-definido-por-la-implementacion',
    'valor-veneno',
    'codigo-inestable',
  ],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '04-especificacion-2003-wg14-c99-rationale',
    '04-guia_curso-2010-regehr-ub',
    '06-2010-regehr-guide-to-undefined-behavior-part2',
    '06-2010-regehr-guide-to-undefined-behavior-part3',
    '04-guia_curso-2011-lattner-ub',
    '06-2011-lattner-what-every-c-programmer-should-know-ub-2',
    '06-2011-lattner-what-every-c-programmer-should-know-ub-3',
    '06-2013-wang-et-al-optimization-safe-systems-stack',
    '06-2017-lee-regehr-lopes-taming-ub-in-llvm',
  ],
  lecturas: [
    '06-2021-lopes-lee-regehr-et-al-alive2-translation-validation-llvm',
    '04-especificacion-2025-clang-ubsan',
    '07-paper-2019-memarian-sewell-provenance',
  ],
  hilos: ['mini-lenguaje'],
});

const generarCodigo = planificar({
  id: 'generar-codigo',
  titulo: 'Elegir instrucciones y registros',
  pregunta:
    'La IR tiene infinitos registros y operaciones sencillas, y el procesador tiene 16 registros e instrucciones raras. ¿Cómo se pasa de una cosa a la otra?',
  promesa:
    'Sabrás cubrir un árbol de IR con instrucciones de x86-64, explicar por qué la mejor cobertura depende del procesador, asignar registros coloreando un grafo de interferencia o con un barrido lineal, decidir qué se derrama a la pila y bajar la IR de L a un subconjunto de x86-64.',
  bloques: ['C', 'L'],
  temas: [
    {
      id: 'tres-trabajos',
      compromiso:
        'Qué hacen las fases del generador de código de LLVM (selección, planificación, asignación de registros, prólogo y epílogo, emisión) y en qué orden.',
    },
    {
      id: 'cubrir-un-arbol',
      compromiso:
        'Cómo se ve la selección de instrucciones como cubrir un árbol con baldosas que tienen coste, y cómo `v[i + 2]` acaba en una sola instrucción con un modo de direccionamiento completo.',
    },
    {
      id: 'maximal-munch',
      compromiso:
        'Cómo funciona la selección voraz que elige en cada raíz el patrón más profundo, por qué es sencilla de escribir y dónde da peor código que la óptima.',
    },
    {
      id: 'programacion-dinamica-e-iburg',
      compromiso:
        'Cómo encuentra iburg la cobertura de coste mínimo con programación dinámica sobre el árbol y por qué genera emparejadores tan pequeños.',
    },
    {
      id: 'el-coste-depende-del-procesador',
      compromiso:
        'Por qué la misma suma `a * 8 + b + 16` acaba en una instrucción para `znver4` y en dos para `skylake`, y qué es el modelo de costes de un destino.',
    },
    {
      id: 'planificar-instrucciones',
      compromiso:
        'Por qué el orden de las instrucciones importa aunque el procesador las reordene, qué son las dependencias y las latencias, y cómo choca planificar con ahorrar registros.',
    },
    {
      id: 'grafo-de-interferencia',
      compromiso:
        'Qué significa que dos valores interfieran, cómo se construye el grafo a partir de la vivacidad y por qué asignar k registros es colorear con k colores.',
    },
    {
      id: 'simplificar-y-seleccionar',
      compromiso:
        'Cómo funciona el coloreado de Chaitin y Briggs (quitar nodos con menos de k vecinos, apilarlos y colorear al sacarlos) y qué hace cuando no queda ningún nodo fácil.',
    },
    {
      id: 'fusionar-copias',
      compromiso:
        'Por qué conviene fusionar el origen y el destino de una copia, cuándo eso hace el grafo imposible de colorear y cómo lo resuelven Briggs y la fusión iterada de George y Appel.',
    },
    {
      id: 'derrames',
      compromiso:
        'Qué es derramar un valor a la pila, qué cargas y almacenamientos añade, cómo se elige qué derramar y cómo contar los derrames en el ensamblador de `llc`.',
    },
    {
      id: 'barrido-lineal',
      compromiso:
        'Cómo asigna registros el barrido lineal de Poletto y Sarkar en una sola pasada por los intervalos, qué intervalo derrama y por qué sus autores lo proponen para compiladores en caliente.',
    },
    {
      id: 'huecos-y-ssa',
      compromiso:
        'Qué son los huecos de un intervalo, por qué el barrido lineal sin huecos derrama de más y qué ganan Wimmer y Franz al asignar sobre SSA, donde el grafo es cordal.',
    },
    {
      id: 'registros-y-llamadas',
      compromiso:
        'Cómo afectan las llamadas a la asignación de registros: registros que salva quien llama y quien es llamado, valores vivos a través de una llamada y cuántos registros de x86-64 sobreviven a ella.',
    },
    {
      id: 'asignadores-de-llvm',
      compromiso:
        'Qué diferencia hay entre los asignadores de registros fast, basic, greedy y pbqp de LLVM y cuántos derrames produce cada uno en el mismo programa.',
    },
    {
      id: 'l-hasta-x86',
      compromiso:
        'Cómo se baja la IR de L a un subconjunto de x86-64 con selección voraz y barrido lineal, y cómo se compara el resultado con el de `llc` para el mismo programa.',
    },
  ],
  prerrequisitos: ['analisis-de-flujo-de-datos'],
  dialogaCon: [
    'leer-ensamblador',
    'llamadas-y-pila',
    'isa-y-microarquitectura',
    'bajar-a-llvm',
    'compilacion-jit',
  ],
  hitos: ['ms-1996-register-allocation-irc'],
  laminas: ['lam-baldosas-sobre-un-arbol'],
  instrumentos: ['ins-asignador-de-registros', 'ins-generador-x86-de-l'],
  rayosx: ['rx-una-instruccion-para-tres-nodos', 'rx-derrames-segun-el-asignador'],
  terminos: [
    'seleccion-de-instrucciones',
    'planificacion-de-instrucciones',
    'asignacion-de-registros',
    'grafo-de-interferencia',
    'derrame',
    'barrido-lineal',
  ],
  fuentes: [
    '06-2026-llvm-target-independent-code-generator',
    '06-1992-fraser-hanson-proebsting-iburg-code-generator',
    '06-1996-george-appel-iterated-register-coalescing',
    '06-1999-poletto-sarkar-linear-scan-register-allocation',
    '06-2010-wimmer-franz-linear-scan-register-allocation-ssa',
    '06-2014-cmu-15411-pfenning-02-instruction-selection',
    '06-2014-cmu-15411-pfenning-03-register-allocation',
    'agner-fog-2025-instruction-tables',
    'intel-2026-optimization-manual-vol1',
  ],
  lecturas: [
    '06-2014-cmu-15411-pfenning-11-calling-conventions',
    '06-2012-stanford-cs143-22-runtime-environments',
  ],
  hilos: ['mini-lenguaje'],
});

const unidadesDeTraduccion = planificar({
  id: 'unidades-de-traduccion',
  titulo: 'Unidades de traducción',
  pregunta:
    'Si un programa de C está repartido en muchos archivos, ¿qué ve el compilador cada vez que lo llaman?',
  promesa:
    'Sabrás decir qué es una unidad de traducción según la norma, seguir sus ocho fases, prever lo que hace el preprocesador con macros y cabeceras, explicar por qué siguen haciendo falta las guardas en C23, compilar un módulo de C++20 y montar una construcción que solo recompila lo necesario.',
  bloques: ['C', 'T'],
  temas: [
    {
      id: 'que-ve-el-compilador',
      compromiso:
        'Qué es una unidad de traducción según §5.1.1.1 de C23, por qué el compilador solo ve una cada vez y cómo se comunican las unidades a través de nombres con enlace externo.',
    },
    {
      id: 'ocho-fases',
      compromiso:
        'Qué ocurre en cada una de las ocho fases de traducción de C, desde los caracteres del archivo hasta el enlazado, y en cuál se quitan los comentarios o se unen las líneas partidas con barra invertida.',
    },
    {
      id: 'el-preprocesador-es-texto',
      compromiso:
        'Por qué el preprocesador trabaja con fichas y texto sin saber nada de tipos, y qué hacen `#include`, `#define`, `#if` y `#embed`.',
    },
    {
      id: 'macros-y-sus-trampas',
      compromiso:
        'Por qué `CUADRADO(1 + 2)` da 5 con una macro sin paréntesis, qué pasa con argumentos que tienen efectos y cuándo conviene una función `static inline`.',
    },
    {
      id: 'cabeceras',
      compromiso:
        'Qué debe ir en una cabecera (declaraciones, tipos, macros) y qué no (definiciones de objetos), y por qué incluir la propia cabecera en el `.c` hace que el compilador compruebe que coinciden.',
    },
    {
      id: 'guardas-de-inclusion',
      compromiso:
        'Cómo funcionan las guardas y `#pragma once`, por qué C23 acepta repetir una `struct` idéntica y C17 no, y por qué las guardas siguen haciendo falta.',
    },
    {
      id: 'cuanto-texto-entra',
      compromiso:
        'Cuántas líneas y cabeceras entran en una unidad pequeña después de preprocesar, cómo verlo con `-E` y `-H`, y qué coste tiene repetirlo en cada unidad.',
    },
    {
      id: 'modulos-de-cpp',
      compromiso:
        'Qué cambian los módulos de C++20: unidades de interfaz y de implementación, `export`, el fragmento global del módulo y por qué lo no exportado no se ve desde fuera.',
    },
    {
      id: 'interfaz-construida',
      compromiso:
        'Qué es la interfaz construida (BMI) de un módulo, por qué hay que compilarla antes que quien la importa y qué diferencia hay entre compilar en una fase y en dos.',
    },
    {
      id: 'unidades-de-cabecera',
      compromiso:
        'Qué son las unidades de cabecera de C++20 y en qué se parecen y se diferencian de las cabeceras precompiladas.',
    },
    {
      id: 'dependencias',
      compromiso:
        'Cómo escribe el compilador las dependencias de cada objeto con `-MMD -MP` y cómo las usa `make` para recompilar solo lo que cambió.',
    },
    {
      id: 'sistemas-de-construccion',
      compromiso:
        'Qué hacen `make`, Ninja, CMake y Meson, qué es un grafo de construcción y por qué los módulos obligan a descubrir dependencias antes de compilar.',
    },
  ],
  prerrequisitos: ['compilar-un-programa-en-c'],
  dialogaCon: ['ambito-y-vida', 'archivos-objeto', 'enlazador', 'historia-de-cpp'],
  laminas: ['lam-una-unidad-de-traduccion'],
  instrumentos: ['ins-preprocesador-paso-a-paso', 'ins-grafo-de-construccion'],
  rayosx: ['rx-una-cabecera-dos-veces'],
  terminos: [
    'unidad-de-traduccion',
    'preprocesador',
    'macro',
    'cabecera',
    'guarda-de-inclusion',
    'modulo',
    'sistema-de-construccion',
  ],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '06-2026-clang-standard-cpp-modules',
    '06-2026-gcc-using-gnu-compiler-collection',
    '06-2026-clang-users-manual',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-guide-2026-isocpp-core-guidelines',
    '05-1993-ritchie-hopl2-development-of-c-language-pdf',
    '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020',
    '16_lib_2013_posa_ninja',
  ],
  lecturas: ['07-spec-2018-wg14-c17-n2310'],
  hilos: ['particulas'],
});

const archivosObjeto = planificar({
  id: 'archivos-objeto',
  titulo: 'Archivos objeto',
  pregunta: '¿Qué hay exactamente en un `.o`, y por qué no se puede ejecutar?',
  promesa:
    'Sabrás leer con `readelf`, `nm` y `objdump` las secciones, los símbolos y las relocalizaciones de un objeto ELF, calcular a mano dónde y qué escribirá el enlazador, descifrar un nombre decorado de C++, reconocer una violación de la regla de una definición y encontrar en DWARF la descripción de una `struct`.',
  bloques: ['C', 'T'],
  temas: [
    {
      id: 'un-programa-a-medias',
      compromiso:
        'Qué contiene un objeto (código, datos, nombres definidos, nombres usados y apuntes para el enlazador) y qué le falta para ejecutarse: direcciones finales y punto de entrada.',
    },
    {
      id: 'cabecera-elf',
      compromiso:
        'Qué dice la cabecera ELF (clase, orden de bytes, tipo `REL`, `EXEC` o `DYN`, máquina) y por qué la especificación general deja lo propio de cada procesador a un suplemento.',
    },
    {
      id: 'secciones',
      compromiso:
        'Para qué sirve cada sección de `fisica.o` (`.text`, `.rodata`, `.data`, `.bss`, `.rela.text`, `.symtab`, `.strtab`, `.eh_frame`, `.note.GNU-stack`) y por qué `.bss` no ocupa sitio en el archivo.',
    },
    {
      id: 'tabla-de-simbolos-elf',
      compromiso:
        'Qué guarda cada entrada de la tabla de símbolos de ELF (nombre, valor, tamaño, tipo, ligadura, visibilidad, sección), cómo se lee con `nm` y `readelf -s` y en qué se diferencia de la tabla de símbolos del análisis semántico.',
    },
    {
      id: 'definidos-e-indefinidos',
      compromiso:
        'Cómo se distinguen en un objeto los símbolos que define, los que usa sin definir y los locales, y qué pasa con una función `static` o una que el compilador ha expandido en línea.',
    },
    {
      id: 'relocalizaciones',
      compromiso:
        'Qué es una entrada `Elf64_Rela` (desplazamiento, símbolo, tipo y sumando) y cómo se calcula con la psABI de x86-64 el valor que escribe el enlazador en `R_X86_64_PC32` y `R_X86_64_PLT32`.',
    },
    {
      id: 'una-relocalizacion-a-mano',
      compromiso:
        'Cómo se comprueba a mano que `e8 00 00 00 00` con su relocalización se convierte en `e8 2c 01 00 00` en el ejecutable del programa conductor.',
    },
    {
      id: 'decoracion-de-nombres',
      compromiso:
        'Por qué C++ necesita decorar los nombres, cómo se lee un nombre de la ABI de Itanium (`_ZN6fisica6avanzaER9Particulaf`) y qué hace `extern "C"`.',
    },
    {
      id: 'plantillas-y-comdat',
      compromiso:
        'Por qué una plantilla instanciada en varias unidades acaba como símbolo débil en un grupo COMDAT y cómo el enlazador conserva una sola copia.',
    },
    {
      id: 'regla-de-una-definicion',
      compromiso:
        'Qué exige la regla de una definición, por qué su violación suele pasar sin aviso, cómo cambia el resultado con el orden de enlazado y el nivel de optimización, y cuándo la detecta gcc con LTO.',
    },
    {
      id: 'informacion-de-depuracion',
      compromiso:
        'Qué guarda DWARF (tipos, desplazamientos de campos, variables, tabla de líneas), cuánto ocupa y por qué no cambia el código máquina en el ejemplo del capítulo.',
    },
    {
      id: 'herramientas-de-binutils',
      compromiso:
        'Qué responde cada herramienta (`readelf`, `objdump`, `nm`, `c++filt`, `objcopy`, `llvm-dwarfdump`) y por qué conviene `LC_ALL=C` al compararlas con la documentación.',
    },
  ],
  prerrequisitos: ['unidades-de-traduccion'],
  dialogaCon: [
    'del-archivo-al-proceso',
    'structs-por-dentro',
    'enlazador',
    'investigar-una-duda',
    'compilar-un-programa-en-c',
  ],
  laminas: ['lam-dentro-de-un-objeto'],
  instrumentos: ['ins-calcula-una-relocalizacion'],
  rayosx: ['rx-un-nombre-de-cpp-decorado', 'rx-dos-structs-con-el-mismo-nombre'],
  terminos: [
    'archivo-objeto',
    'simbolo',
    'relocalizacion',
    'decoracion-de-nombres',
    'regla-de-una-definicion',
    'informacion-de-depuracion',
  ],
  fuentes: [
    '06-1998-elf64-object-file-format-v1-5',
    'system-v-2025-amd64-psabi',
    '06-2026-itanium-cxx-abi',
    '06-2017-dwarf-debugging-information-format-v5',
    '06-2026-gnu-binutils-manual',
    '03-especificacion-2025-man-man5_elf',
    '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991',
    '06-2007-taylor-linkers-complete-20-parts',
    '06-2026-gcc-using-gnu-compiler-collection',
    '06-2026-gnu-ld-linker-manual',
    '07-guide-2026-isocpp-core-guidelines',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: [
    '06-2026-llvm-kaleidoscope-08-object-code',
    '06-2026-llvm-kaleidoscope-09-debug-info',
    'com-1999-levine-linkers-and-loaders',
  ],
  hilos: ['particulas'],
});

const enlazador = planificar({
  id: 'enlazador',
  titulo: 'Enlazar',
  pregunta:
    'Tengo dos objetos que se necesitan el uno al otro y una biblioteca que está en otro archivo. ¿Quién decide a dónde salta cada `call`, y cuándo lo decide?',
  promesa:
    'Sabrás explicar cómo un enlazador resuelve símbolos y aplica relocalizaciones, por qué el orden de las bibliotecas importa en GNU ld y no en lld ni mold, qué hacen los símbolos débiles, cómo funcionan la GOT y la PLT con y sin carga perezosa, qué cuesta el código independiente de la posición y qué gana la optimización en el enlazado.',
  bloques: ['C', 'T'],
  temas: [
    {
      id: 'que-hace-un-enlazador',
      compromiso:
        'Qué hace un enlazador según Taylor (convertir objetos en ejecutables y bibliotecas compartidas) y en qué dos pasos: resolver símbolos y colocar, asignar direcciones y relocalizar.',
    },
    {
      id: 'resolver-simbolos',
      compromiso:
        'Cómo empareja el enlazador cada nombre usado con una definición, qué pasa con dos definiciones fuertes y qué es un símbolo sin definir al final.',
    },
    {
      id: 'bibliotecas-estaticas',
      compromiso:
        'Qué es un archivo `.a`, por qué el enlazador solo saca de él los miembros que necesita y por qué GNU ld lo busca una sola vez en su posición mientras lld y mold no dependen del orden.',
    },
    {
      id: 'simbolos-debiles',
      compromiso:
        'Qué son las definiciones débiles y las referencias débiles, cómo cede una definición débil ante una fuerte y por qué una referencia débil sin definición vale cero.',
    },
    {
      id: 'colocar-y-relocalizar',
      compromiso:
        'Cómo junta el enlazador las secciones de entrada en las de salida, asigna direcciones y rellena cada hueco con la fórmula de su relocalización.',
    },
    {
      id: 'codigo-independiente-de-la-posicion',
      compromiso:
        'Por qué una biblioteca compartida necesita código que funcione en cualquier dirección, qué es un ejecutable PIE y cómo cambia el acceso a una variable global con `-fno-pic`, `-fpie` y `-fpic`.',
    },
    {
      id: 'la-got',
      compromiso:
        'Qué guarda la tabla global de desplazamientos, por qué una variable visible se lee a través de ella aunque esté en la misma unidad y cómo la visibilidad oculta elimina ese rodeo.',
    },
    {
      id: 'la-plt',
      compromiso:
        'Cómo llega una llamada a una función de otra biblioteca a través de la PLT, qué hace cada entrada y qué es la cabecera común que llama al enlazador dinámico.',
    },
    {
      id: 'perezoso-o-inmediato',
      compromiso:
        'Qué diferencia hay entre resolver en la primera llamada y resolver al arrancar (`BIND_NOW`), cómo verlo con gdb en la GOT de `hypotf` y por qué Ubuntu enlaza de forma inmediata por omisión.',
    },
    {
      id: 'interposicion',
      compromiso:
        'Qué es sustituir un símbolo de una biblioteca por otro del mismo nombre (interposición, `LD_PRELOAD`), por qué obliga a pasar por la GOT y cómo lo evitan la visibilidad y `-Bsymbolic`.',
    },
    {
      id: 'versiones-de-simbolos',
      compromiso:
        'Qué significa `hypotf@GLIBC_2.35`, para qué versiona glibc sus símbolos y qué pasa al ejecutar un programa en un sistema con una glibc más antigua.',
    },
    {
      id: 'coste-del-enlazado-dinamico',
      compromiso:
        'Por qué las relocalizaciones son lo más caro del trabajo del enlazador dinámico según Drepper y qué se puede hacer para reducirlas.',
    },
    {
      id: 'optimizacion-en-el-enlazado',
      compromiso:
        'Qué cambia con `-flto` (el enlazador recibe IR en lugar de código máquina y puede expandir en línea entre unidades) y cómo `avanza` y `rapidez` desaparecen del ejecutable.',
    },
    {
      id: 'cuatro-enlazadores',
      compromiso:
        'Qué distingue a GNU ld, gold, lld y mold, por qué todos persiguen la velocidad y cómo elegir uno con `-fuse-ld`.',
    },
  ],
  prerrequisitos: ['archivos-objeto'],
  dialogaCon: [
    'del-archivo-al-proceso',
    'abi-y-ffi',
    'optimizacion',
    'unidades-de-traduccion',
    'defensas-de-memoria',
  ],
  hitos: ['ms-2007-taylor-linkers-abi-itanium'],
  hiperaristas: ['he-compilation-lowering-linking-and-abi'],
  laminas: ['lam-got-y-plt'],
  instrumentos: ['ins-resolver-simbolos'],
  rayosx: ['rx-la-got-antes-y-despues'],
  terminos: [
    'enlazador',
    'resolucion-de-simbolos',
    'biblioteca-estatica',
    'simbolo-debil',
    'enlazado-dinamico',
    'codigo-independiente-de-la-posicion',
    'got',
    'plt',
    'enlazado-perezoso',
    'optimizacion-en-el-enlazado',
  ],
  fuentes: [
    '06-2007-taylor-linkers-complete-20-parts',
    '06-2026-gnu-ld-linker-manual',
    '03-especificacion-2011-drepper-dsohowto',
    '06-2021-maskray-all-about-got',
    '06-2021-maskray-all-about-plt',
    '06-2021-maskray-copy-relocations-canonical-plt',
    '06-2021-maskray-symbol-processing',
    'system-v-2025-amd64-psabi',
    '06-2026-gcc-using-gnu-compiler-collection',
    '06-2026-gnu-binutils-manual',
  ],
  lecturas: [
    '06-2020-maskray-all-about-symbol-versioning',
    '06-2026-ueyama-mold-linker-readme',
    'llvm-2026-lto',
    'com-1999-levine-linkers-and-loaders',
  ],
  hilos: ['particulas'],
});

const abiYFfi = planificar({
  id: 'abi-y-ffi',
  titulo: 'API, ABI y hablar entre lenguajes',
  pregunta:
    'Si cambio una biblioteca sin tocar ni una línea de quien la usa, ¿por qué deja de funcionar un programa que ni siquiera he recompilado?',
  promesa:
    'Sabrás distinguir API y ABI, decir qué cambios rompen la ABI aunque el código fuente siga igual, reconocer las piezas de la ABI de Itanium para C++ y llamar a una biblioteca de C desde Python, Rust y Java sabiendo qué comprueba cada lenguaje y qué deja en tus manos.',
  bloques: ['C', 'T'],
  temas: [
    {
      id: 'api-y-abi',
      compromiso:
        'Qué es una API (contrato en el código fuente) y qué es una ABI (contrato en el binario), y por qué un cambio puede respetar la primera y romper la segunda.',
    },
    {
      id: 'una-abi-rota',
      compromiso:
        'Cómo un campo nuevo al principio de una `struct` hace que un programa sin recompilar calcule 1,80 m en lugar de 19,60 m sin que el cargador avise.',
    },
    {
      id: 'que-forma-la-abi',
      compromiso:
        'Qué piezas forman la ABI de una plataforma: tamaños y alineaciones, disposición de las `struct`, convención de llamada, decoración de nombres, formato de las excepciones y versiones de símbolos.',
    },
    {
      id: 'la-abi-de-itanium',
      compromiso:
        'Qué fija la ABI de Itanium para C++ (disposición de objetos, tablas virtuales, decoración, excepciones), quién la escribió y por qué una especificación pensada para Itanium se usa como genérica encima de la ABI de C de cada plataforma.',
    },
    {
      id: 'excepciones-en-dos-fases',
      compromiso:
        'Cómo se propaga una excepción de C++ según la ABI de Itanium: la fase de búsqueda con la rutina de personalidad y la fase de limpieza que deshace los marcos de llamada.',
    },
    {
      id: 'mantener-una-abi-estable',
      compromiso:
        'Qué se puede cambiar en una biblioteca sin romper su ABI, qué no, y cómo ayudan el nombre interno (`soname`), las versiones de símbolos y los tipos opacos.',
    },
    {
      id: 'c-como-puerta-comun',
      compromiso:
        'Por qué casi todos los lenguajes hablan entre sí a través de la ABI de C y qué se pierde por el camino (excepciones, genéricos, propiedad de la memoria).',
    },
    {
      id: 'ffi-desde-python',
      compromiso:
        'Cómo se llama a una función de C desde Python con `ctypes`, qué hay que declarar a mano y qué pasa si los campos o el tipo de retorno están mal declarados.',
    },
    {
      id: 'ffi-desde-rust',
      compromiso:
        'Cómo se declaran funciones externas en Rust, por qué hacen falta `unsafe` y `#[repr(C)]`, y qué tamaño tiene una `struct` con y sin esa marca.',
    },
    {
      id: 'ffi-desde-java',
      compromiso:
        'Cómo llama Java a una biblioteca nativa con la API de funciones y memoria externas (vista previa en Java 21, definitiva en Java 22), qué es un `StructLayout` y por qué la JVM avisa de los métodos restringidos.',
    },
    {
      id: 'quien-es-dueno-de-la-memoria',
      compromiso:
        'Quién pide y quién libera la memoria que cruza la frontera entre lenguajes, y por qué un recolector de basura y `free` no pueden compartir objetos sin reglas.',
    },
  ],
  prerrequisitos: ['enlazador'],
  dialogaCon: [
    'llamadas-y-pila',
    'structs-por-dentro',
    'archivos-objeto',
    'clases',
    'propiedad-en-rust',
    'jvm',
  ],
  hiperaristas: ['he-compilation-lowering-linking-and-abi'],
  laminas: ['lam-api-frente-a-abi'],
  instrumentos: ['ins-misma-struct-cuatro-lenguajes'],
  rayosx: ['rx-una-abi-rota', 'rx-ctypes-sin-tipo-de-retorno'],
  terminos: ['api', 'abi', 'ffi'],
  fuentes: [
    '06-2026-itanium-cxx-abi',
    '06-2026-itanium-cxx-abi-exception-handling',
    'system-v-2025-amd64-psabi',
    '03-especificacion-2011-drepper-dsohowto',
    '09-2024-jep-454-foreign-function-memory-api',
    '10-2026-rustonomicon-print',
    '03-especificacion-2025-man-man2_clone',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: ['06-2014-cmu-15411-pfenning-11-calling-conventions'],
  hilos: ['particulas'],
});

const investigarUnaDuda = planificar({
  id: 'investigar-una-duda',
  titulo: 'Investigar una duda',
  pregunta:
    'Tengo una duda sobre lo que hace mi programa. ¿Cómo la convierto en una respuesta que pueda defender?',
  promesa:
    'Sabrás formular una duda como una pregunta comprobable, decidir qué fuente manda (la norma, la ABI o la implementación), elegir la herramienta que responde a cada pregunta (`readelf`, `nm`, `objdump`, `pahole`, el árbol de Clang, gdb, LLDB, los sanitizadores) y reducir un caso hasta que no sobre nada.',
  bloques: ['T'],
  temas: [
    {
      id: 'una-pregunta-comprobable',
      compromiso:
        'Cómo se pasa de «esto va raro» a una pregunta con una respuesta comprobable y una predicción escrita antes de mirar.',
    },
    {
      id: 'que-fuente-manda',
      compromiso:
        'Cómo se decide si la respuesta está en la norma, en la ABI de la plataforma o en la implementación concreta, y qué vale cada una como prueba.',
    },
    {
      id: 'buscar-en-la-norma',
      compromiso:
        'Cómo se encuentra en el borrador de C23 la regla que gobierna un caso (índice, definiciones, anexo J) y cómo se lee un párrafo normativo frente a una nota o un ejemplo.',
    },
    {
      id: 'el-arbol-de-clang-como-testigo',
      compromiso:
        'Cómo se usa `-ast-dump` para ver las conversiones implícitas que el código no muestra, con la promoción de `uint8_t` a `int` como ejemplo.',
    },
    {
      id: 'mirar-el-binario',
      compromiso:
        'Qué pregunta responde cada herramienta de binutils y de LLVM (`readelf`, `objdump`, `nm`, `llvm-dwarfdump`) y cómo se combinan para seguir un nombre desde el fuente hasta el ejecutable.',
    },
    {
      id: 'pahole-y-la-disposicion',
      compromiso:
        'Cómo enseña `pahole` los huecos y el relleno de una `struct` a partir de DWARF, y por qué `-Wpadded` avisa con gcc siempre y con clang solo cuando el programa necesita saber cómo está hecha la `struct`.',
    },
    {
      id: 'depuradores',
      compromiso:
        'Qué hacen gdb y LLDB (arrancar, parar, examinar, cambiar), cómo se traduce una orden de uno a otro y qué cambia al depurar código optimizado.',
    },
    {
      id: 'puntos-de-observacion',
      compromiso:
        'Cómo un punto de observación sobre una dirección encuentra la línea que cambia un valor, por qué usa registros de depuración del procesador y qué diferencia hay entre `watch` y `watch -l`.',
    },
    {
      id: 'sanitizadores-como-instrumento',
      compromiso:
        'Qué tipo de duda responde cada sanitizador (direcciones, memoria sin iniciar, carreras, comportamiento indefinido), cuánto ralentiza y por qué su silencio no demuestra nada.',
    },
    {
      id: 'reducir-un-caso',
      compromiso:
        'Por qué un caso mínimo es la mejor forma de entender y de contar un fallo, cómo funciona ddmin y por qué reducir programas pide más que quitar líneas, como muestra C-Reduce.',
    },
    {
      id: 'lo-que-no-se-puede-concluir',
      compromiso:
        'Qué no demuestra una ejecución, una salida de un compilador o un aviso que no salta, y cómo se escribe una conclusión que dice exactamente lo que se comprobó.',
    },
  ],
  prerrequisitos: ['enlazador'],
  dialogaCon: [
    'detectores-de-memoria',
    'medir',
    'comportamiento-indefinido',
    'analisis-semantico',
    'structs-por-dentro',
  ],
  laminas: ['lam-de-la-duda-a-la-respuesta'],
  instrumentos: ['ins-reductor-de-casos'],
  rayosx: ['rx-promocion-en-el-arbol'],
  terminos: ['caso-minimo', 'reduccion-de-casos', 'punto-de-observacion', 'depurador'],
  fuentes: [
    '06-2026-gdb-debugging-with-gdb',
    '06-2026-lldb-tutorial',
    '06-2026-pahole-man-page',
    '06-2012-regehr-et-al-test-case-reduction-c-compiler-bugs-creduce',
    '06-2026-gcc-instrumentation-options',
    '04-especificacion-2024-wg14-c23-n3220',
    'system-v-2025-amd64-psabi',
    'intel-2026-sdm-vol3a',
    '06-2026-clang-thread-sanitizer',
    '04-especificacion-2025-clang-asan',
    '04-especificacion-2025-clang-msan',
    '04-especificacion-2025-clang-ubsan',
    '06-2026-clang-introduction-to-ast',
    '06-2026-gnu-binutils-manual',
  ],
  lecturas: [],
  hilos: ['particulas', 'mini-lenguaje'],
});

const pruebasQueBuscan = planificar({
  id: 'pruebas-que-buscan',
  titulo: 'Pruebas que encuentran lo que no imaginas',
  pregunta:
    'Si escribo yo las pruebas, solo pruebo los casos en los que he pensado. ¿Cómo encuentro los demás?',
  promesa:
    'Sabrás escribir propiedades con un oráculo y encoger los fallos, medir con mutantes si tus pruebas sirven, montar un objetivo de fuzzing guiado por cobertura, comparar implementaciones sin caer en el comportamiento indefinido y saber qué añaden la ejecución simbólica y la comprobación de modelos, todo aplicado a L.',
  bloques: ['T', 'L'],
  temas: [
    {
      id: 'de-casos-a-reglas',
      compromiso:
        'Por qué los casos escritos a mano solo cubren lo que ya imaginabas y qué cambia al escribir reglas que una máquina comprueba con miles de entradas.',
    },
    {
      id: 'propiedades',
      compromiso:
        'Qué es una propiedad en el sentido de QuickCheck, cómo se escribe una para las cuentas enteras de L, escritas en C y comparadas con un modelo de la especificación, y qué es un oráculo.',
    },
    {
      id: 'generadores-con-bordes',
      compromiso:
        'Cómo se generan entradas que encuentran fallos (valores de borde como 0, ±1, el mayor y el menor entero, y números de todos los tamaños) y por qué el azar uniforme casi nunca llega a ellos.',
    },
    {
      id: 'encoger',
      compromiso:
        'Cómo se encoge un caso que falla hasta el más pequeño que sigue fallando y por qué el encogido tiene que ir siempre a casos estrictamente menores para terminar.',
    },
    {
      id: 'mutantes',
      compromiso:
        'Qué es la prueba de mutación, cómo se generan mutantes de las cuentas enteras de L y qué dice la proporción de mutantes muertos sobre unas pruebas.',
    },
    {
      id: 'mutantes-equivalentes',
      compromiso:
        'Por qué cambiar `a + b` por `b + a` sobrevive a cualquier prueba, por qué `a + (-b)` es equivalente a `a - b` en el intérprete de L y no en C, cómo se reconoce un mutante equivalente y por qué impide llegar siempre al 100 %.',
    },
    {
      id: 'fuzzing-guiado-por-cobertura',
      compromiso:
        'Cómo funciona un fuzzer guiado por cobertura como libFuzzer o AFL++, por qué encuentra en miles de intentos una condición de cuatro bytes que al azar costaría del orden de 2³² y qué añaden los sanitizadores.',
    },
    {
      id: 'un-objetivo-de-fuzzing',
      compromiso:
        'Cómo se escribe `LLVMFuzzerTestOneInput`, qué es el corpus, qué guarda el fuzzer cuando encuentra un fallo y cómo se reproduce.',
    },
    {
      id: 'prueba-diferencial',
      compromiso:
        'Cómo se comparan dos implementaciones que deberían coincidir, cómo encontró Csmith más de 325 errores en compiladores de C y por qué tuvo que evitar el comportamiento indefinido.',
    },
    {
      id: 'tres-implementaciones-como-oraculo',
      compromiso:
        'Cómo se usan el intérprete, la máquina virtual y la bajada a LLVM de L para probarse entre sí: misma salida, mismo error y misma línea para cada programa generado.',
    },
    {
      id: 'ejecucion-simbolica',
      compromiso:
        'Qué hace la ejecución simbólica (seguir caminos con valores simbólicos y preguntar a un resolutor qué entrada lleva a cada uno) y qué límite le ponen los bucles.',
    },
    {
      id: 'comprobacion-de-modelos',
      compromiso:
        'Qué es comprobar un modelo explorando todos sus estados hasta un tamaño, qué tiene en común con la validación acotada de Alive2 y por qué «acotada» importa.',
    },
    {
      id: 'que-tecnica-para-que-duda',
      compromiso:
        'Cuándo conviene cada técnica según lo que haya disponible (una especificación, otra implementación, un formato de entrada o solo el código) y cómo se combinan con la reducción de casos.',
    },
  ],
  prerrequisitos: ['investigar-una-duda'],
  dialogaCon: [
    'comportamiento-indefinido',
    'semantica-formal',
    'interprete',
    'maquina-virtual',
    'bajar-a-llvm',
    'detectores-de-memoria',
  ],
  hitos: ['ms-2000-quickcheck-property-fuzzing'],
  laminas: ['lam-cinco-maneras-de-buscar'],
  instrumentos: ['ins-propiedades-de-l', 'ins-mutantes-de-l'],
  rayosx: ['rx-un-fallo-encogido'],
  terminos: [
    'prueba-basada-en-propiedades',
    'oraculo-de-prueba',
    'prueba-de-mutacion',
    'fuzzing',
    'prueba-diferencial',
    'ejecucion-simbolica',
    'comprobacion-de-modelos',
  ],
  fuentes: [
    '06-2000-claessen-hughes-quickcheck',
    '06-2026-llvm-libfuzzer-documentation',
    '06-2026-aflplusplus-fuzzing-in-depth',
    '06-2011-yang-regehr-finding-bugs-c-compilers-csmith',
    '06-2021-lopes-lee-regehr-et-al-alive2-translation-validation-llvm',
    '06-2011-lattner-what-every-c-programmer-should-know-ub-3',
    '04-especificacion-2024-wg14-c23-n3220',
    'intel-2025-sdm-vol2a',
    'lee-seshia-2025-embedded-systems-2ed',
    'mckenney-2026-perfbook',
  ],
  lecturas: ['06-2012-regehr-et-al-test-case-reduction-c-compiler-bugs-creduce'],
  hilos: ['mini-lenguaje'],
});

const rutasYEspecialidades = planificar({
  id: 'rutas-y-especialidades',
  titulo: 'Hacia dónde seguir',
  pregunta:
    'Con lo que ya sé de lenguajes y compiladores, ¿en qué trabaja la gente que se dedica a esto, qué leo después y en qué orden?',
  promesa:
    'Sabrás situar once especialidades que salen de este volumen, con sus capítulos de base, sus obras y un primer proyecto con L, calcular la ruta de lectura hasta cualquier capítulo del libro y leer un curso abierto sabiendo dónde cae cada clase.',
  bloques: ['T'],
  temas: [
    {
      id: 'especialidades-que-salen-de-aqui',
      compromiso:
        'Qué once especialidades salen de este volumen y en qué se distinguen por el trabajo de cada día: qué se escribe, qué se mide y qué falla en cada una.',
    },
    {
      id: 'disenar-lenguajes',
      compromiso:
        'Qué hace quien diseña un lenguaje o escribe su analizador, qué capítulos le sirven de base (gramáticas, análisis sintáctico y semántico, criterios de diseño) y qué obras siguen, como el libro de Harper o el de Pierce sobre tipos.',
    },
    {
      id: 'optimizadores',
      compromiso:
        'Qué hace quien trabaja en el optimizador de un compilador, por qué su base son la representación intermedia, el análisis de flujo de datos y la regla «como si», y qué siguen el libro de SSA de Rastello y otros y la asignatura CS 6120.',
    },
    {
      id: 'generadores-de-codigo',
      compromiso:
        'Qué hace quien escribe la parte final de un compilador para un procesador, por qué necesita la selección de instrucciones, la asignación de registros y la convención de llamada, y cómo sigue con la documentación de LLVM y el curso 15-411.',
    },
    {
      id: 'maquinas-virtuales-y-compilacion-en-caliente',
      compromiso:
        'Qué hace quien trabaja en una máquina virtual o un compilador en caliente, qué capítulos de este volumen y del quinto (JVM, compilación en caliente, recolección) forman su base y qué proyecto con L lo empieza.',
    },
    {
      id: 'cadenas-de-herramientas',
      compromiso:
        'Qué hace quien mantiene enlazadores, sistemas de construcción y depuradores, por qué su base son las unidades de traducción, los archivos objeto, el enlazador y la ABI, y qué siguen las notas de Taylor, MaskRay y el libro de Levine.',
    },
    {
      id: 'semantica-y-verificacion',
      compromiso:
        'Qué hace quien define la semántica de un lenguaje o verifica un compilador, qué ofrecen Software Foundations, CompCert y Alive2 y por qué la base es la semántica formal y las pruebas que buscan.',
    },
    {
      id: 'analisis-estatico',
      compromiso:
        'Qué hace quien escribe analizadores estáticos, por qué parte del análisis de flujo de datos y de lo indecidible, y qué sigue el libro de Møller y Schwartzbach.',
    },
    {
      id: 'pruebas-y-seguridad',
      compromiso:
        'Qué hace quien busca fallos y vulnerabilidades en compiladores y bibliotecas con fuzzing, sanitizadores y pruebas diferenciales, y qué capítulos de este volumen y del segundo le sirven de base.',
    },
    {
      id: 'sintesis-de-programas',
      compromiso:
        'Qué es la síntesis de programas según la lección 12 de CS 6120 (buscar en un espacio de programas uno que cumpla la especificación, a menudo con un resolutor), y qué pasa al sintetizar una expresión de L con dos ejemplos, y cuando se añade cada vez uno en el que ha fallado.',
    },
    {
      id: 'compiladores-y-concurrencia',
      compromiso:
        'Por qué una optimización correcta con un hilo puede romper un programa con varios, según la lección 13 de CS 6120 y el artículo de Boehm, y qué capítulos sobre el orden de la memoria siguen ese camino.',
    },
    {
      id: 'compiladores-para-otro-hardware',
      compromiso:
        'Qué cambia al compilar para GPU y aceleradores, qué propone MLIR con sus dialectos y qué capítulos del volumen 8 (del `.cu` al SASS, otros caminos) siguen desde aquí.',
    },
    {
      id: 'cursos-de-compiladores',
      compromiso:
        'En qué orden enseñan compiladores el curso 15-411 de CMU (selección de instrucciones el primer día, gramáticas tres semanas después), CS 6120 de Cornell («(Not parsing.)») y el libro de Siek (un compilador completo por capítulo), y qué dice eso del orden de este volumen.',
    },
    {
      id: 'cursos-abiertos-de-sistemas',
      compromiso:
        'Qué son los cursos abiertos de sistemas que recoge el hito de 2025 (CMU 15-213 y 15-418, MIT 6.1810 y 6.5840, Stanford CS149), dónde cae en el libro cada clase que guarda la biblioteca y por qué hay que contrastarlas con el hardware de hoy.',
    },
    {
      id: 'rutas-por-el-libro',
      compromiso:
        'Cómo se calcula con los prerrequisitos del plan la ruta hasta un capítulo, qué capítulos de este volumen no pide ningún otro y cuáles piden otros volúmenes.',
    },
    {
      id: 'seguir-con-l',
      compromiso:
        'Qué ampliaciones de L llevan a cada especialidad (listas y bucles sin cota, un recolector, módulos, genéricos, otro procesador de destino) y qué capítulo del libro apoya cada una.',
    },
  ],
  prerrequisitos: [],
  dialogaCon: [
    'generar-codigo',
    'pruebas-que-buscan',
    'semantica-formal',
    'compilacion-jit',
    'orden-de-la-memoria',
    'de-cuda-a-sass',
    'viaje-de-una-suma',
  ],
  hitos: ['ms-2025-mit-stanford-cmu-parallel-systems-courses'],
  laminas: ['lam-mapa-de-especialidades'],
  instrumentos: ['ins-ruta-hasta-un-capitulo', 'ins-sintetizar-una-expresion-de-l'],
  terminos: ['sintesis-de-programas'],
  fuentes: [
    '03-guia_curso-2024-mit-61810-l-pgfaults',
    '04-especificacion-2024-wg14-c23-n3220',
    '05-1973-hoare-hints-on-programming-language-design',
    '05-2003-aycock-brief-history-of-jit',
    '05-2016-harper-practical-foundations-programming-languages-abridged',
    '06-2007-taylor-linkers-complete-20-parts',
    '06-2009-leroy-formal-verification-compcert',
    '06-2011-yang-regehr-finding-bugs-c-compilers-csmith',
    '06-2014-cmu-15411-pfenning-01-overview',
    '06-2015-rastello-et-al-static-single-assignment-book',
    '06-2020-cornell-cs6120-lesson-01-welcome-overview',
    '06-2020-cornell-cs6120-lesson-11-dynamic-compilers-jit',
    '06-2020-cornell-cs6120-lesson-12-garbage-collection',
    '06-2020-cornell-cs6120-lesson-13-synthesis-and-concurrency',
    '06-2020-lattner-et-al-mlir-compiler-infrastructure',
    '06-2021-lopes-lee-regehr-et-al-alive2-translation-validation-llvm',
    '06-2021-maskray-symbol-processing',
    '06-2023-siek-essentials-of-compilation',
    '06-2024-cmu-15411-compiler-design-schedule',
    '06-2026-aflplusplus-fuzzing-in-depth',
    '06-2026-llvm-libfuzzer-documentation',
    '06-2026-llvm-target-independent-code-generator',
    '06-2026-moller-schwartzbach-static-program-analysis',
    '06-2026-pierce-software-foundations-vol1-preface',
    '06-2026-ueyama-mold-linker-readme',
    '16_gui_2026_mit_65840_raft_lecture_notes',
    '17-2023-cmu-15418-lec07-perf1',
    '17-2025-stanford-cs149-cache-coherence',
    'cmu-15213-2015-09-machine-advanced',
    'com-1999-levine-linkers-and-loaders',
    'com-2002-pierce-tapl',
  ],
  lecturas: ['com-2022-cooper-torczon-engineering-a-compiler-3ed'],
  hilos: ['mini-lenguaje'],
});

export const volumen3: PlanDeVolumen = {
  numero: 3,
  nombre: 'Lenguajes',
  titulo: 'Lenguajes: historia, sintaxis, semántica, compiladores y enlazado',
  resumen:
    'Cómo nacieron los lenguajes, sin línea recta, y cómo sus abstracciones bajan de verdad hasta la máquina: leer cualquier gramática y cualquier semántica, construir un lenguaje entero con intérprete, máquina virtual y bajada a LLVM, y seguir un programa en C byte a byte desde el preprocesador hasta el proceso cargado.',
  carpetas: ['05_historia_y_evolucion_de_lenguajes', '06_sintaxis_semantica_y_compiladores'],
  capitulos: [
    antesDeLosLenguajes,
    lisp,
    algolYBloques,
    deCplAC,
    objetosYAbstraccion,
    inferenciaDeTipos,
    mapaDeLenguajes,
    criteriosDeDisenoDeLenguajes,
    compiladoresQueSeCompilan,
    lenguajeEImplementacion,
    gramaticas,
    analisisSintactico,
    analisisAscendente,
    analisisSemantico,
    semanticaFormal,
    interprete,
    maquinaVirtual,
    bajarALlvm,
    compilarUnProgramaEnC,
    representacionIntermedia,
    analisisDeFlujoDeDatos,
    optimizacion,
    comportamientoIndefinido,
    generarCodigo,
    unidadesDeTraduccion,
    archivosObjeto,
    enlazador,
    abiYFfi,
    investigarUnaDuda,
    pruebasQueBuscan,
    rutasYEspecialidades,
  ],
};

export default volumen3;
