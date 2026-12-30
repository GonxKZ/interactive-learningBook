/**
 * Plan del volumen 5: entornos. Estilos de programar, la JVM, la recolección de basura, CPython y Rust.
 *
 * Cada lenguaje se explica por el problema que quería resolver y por lo que paga a cambio, sin bandos.
 * Lo que se afirma del comportamiento real se comprueba con OpenJDK 21, CPython 3.14 y rustc 1.98, y el
 * expediente de cada capítulo dice con qué experimento.
 *
 * Respecto al esqueleto (25 capítulos) hay seis capítulos nuevos, para que ninguno pase de unas 9000
 * palabras y para dar sitio a obras de la biblioteca que no cabían: los estilos que no dan órdenes
 * paso a paso (logica-flujos-y-actores, partido de paradigmas), la espera sin bloquear
 * (asincronia, partido de corutinas), los recolectores que mueven objetos (mover-lo-vivo, partido de
 * recolectar-basura), el modelo de nombres de Python (nombres-en-python, partido de pyobject), Send,
 * Sync y los cerrojos de Rust (hilos-en-rust, que reúne lo que estaba repartido entre rasgos-en-rust y
 * mutabilidad-interior) y la verificación formal de Rust (verificar-rust, partido de unsafe-rust). No se
 * ha quitado nada; evaluacion-perezosa pasa delante de inmutabilidad para construir la pereza antes de
 * aplicarla a las estructuras persistentes de Okasaki.
 */
import { planificar, type PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';

export const volumen5: PlanDeVolumen = {
  numero: 5,
  nombre: 'Entornos',
  titulo: 'Entornos: estilos de programar, Java, recolección de basura, Python y Rust',
  resumen:
    'Los estilos de programar y lo que cada uno pide al lenguaje. Cómo ejecuta Java un programa, qué ocupa un objeto y cómo encuentra un recolector la memoria que ya nadie usa. Cómo funciona CPython por dentro. Cómo libera Rust la memoria sin recolector y qué deja en manos de quien programa. Al final, el mismo programa con cuatro formas de liberar memoria, medido con las herramientas de cada lenguaje.',
  carpetas: ['09_paradigmas_java_gc_y_python', '10_rust_ownership_y_seguridad_de_memoria'],
  capitulos: [
    planificar({
      id: 'paradigmas',
      titulo: 'Lo que cambia de un estilo de programar a otro',
      pregunta:
        'Si un bucle en C, un método en Java y un map en Python acaban en instrucciones parecidas, ¿qué cambia de verdad al escribir el mismo cálculo de una forma o de otra?',
      promesa:
        'Sabrás clasificar un fragmento de código por seis preguntas (qué problema resuelve, qué se compone, dónde está el estado, quién decide el orden, qué comprueban los tipos y cómo se ejecuta) y predecir dónde aparecen asignaciones de memoria y memoria temporal en cada estilo.',
      bloques: ['K'],
      temas: [
        {
          id: 'paradigma-como-conjunto-de-conceptos',
          compromiso:
            'Qué es un paradigma según Van Roy: un conjunto de conceptos (registros, procedimientos, clausuras, estado con nombre, hilos) que tiene un lenguaje, y por qué casi todos los lenguajes reales mezclan varios.',
        },
        {
          id: 'seis-preguntas',
          compromiso:
            'Las seis preguntas con las que se comparan estilos y lenguajes: problema que resolvía, unidad que se compone, estado, control, tipos y ejecución.',
        },
        {
          id: 'procedural',
          compromiso:
            'Cómo se programa con procedimientos que leen y cambian datos compartidos, qué problema de repetición resolvió y qué cuesta razonar sobre quién toca cada dato.',
        },
        {
          id: 'estructurado',
          compromiso:
            'Por qué limitar el control a secuencia, selección e iteración hizo posible razonar sobre un programa por trozos.',
        },
        {
          id: 'objetos',
          compromiso:
            'Qué aporta un objeto (estado encapsulado y despacho dinámico) y por qué objeto, clase y herencia son tres ideas que pueden ir por separado.',
        },
        {
          id: 'funcional',
          compromiso:
            'Cómo se compone un programa solo con funciones y valores, y qué pasa con la memoria cuando nada se reutiliza en su sitio.',
        },
        {
          id: 'declarativo',
          compromiso:
            'Qué significa pedir un resultado sin decir cómo obtenerlo (SQL, expresiones regulares) y dónde reaparece el cómo: en el plan de ejecución que elige otro.',
        },
        {
          id: 'cuello-de-botella-de-backus',
          compromiso:
            'El argumento de Backus en su conferencia del premio Turing de 1977: asignar valores con una sentencia obliga a pensar palabra a palabra, con su producto escalar como ejemplo.',
        },
        {
          id: 'pegamento-de-hughes',
          compromiso:
            'La respuesta de Hughes en 1989: lo útil de la programación funcional son las formas nuevas de pegar módulos (orden superior y pereza), con su ejemplo de productor y consumidor.',
        },
        {
          id: 'estado-con-nombre-y-no-determinismo',
          compromiso:
            'Por qué Van Roy coloca en el centro de su mapa dos conceptos: el estado con nombre y el no determinismo que el programa puede observar.',
        },
        {
          id: 'transparencia-referencial',
          compromiso:
            'Cuándo una expresión puede sustituirse por su valor sin cambiar el programa, qué es una función pura y qué líneas de código real lo rompen.',
        },
        {
          id: 'un-calculo-cinco-estilos',
          compromiso:
            'El mismo cálculo sobre las partículas escrito en cinco estilos, ejecutado, con la memoria temporal y las asignaciones de memoria que hace cada versión.',
        },
        {
          id: 'mapa-del-volumen',
          compromiso:
            'Qué conceptos de estos estilos aparecen en Java, en CPython y en Rust, y qué cuesta cada uno al ejecutarse.',
        },
      ],
      prerrequisitos: ['mapa-de-lenguajes'],
      dialogaCon: ['logica-flujos-y-actores', 'clausuras', 'patrones-funcionales', 'lisp'],
      hitos: ['ms-1978-actors-logic-fp-paradigms'],
      hiperaristas: ['he-causal-evolutionary-spine-1936-2026'],
      instrumentos: ['ins-un-calculo-cinco-estilos'],
      laminas: ['lam-mapa-de-conceptos-de-van-roy'],
      rayosx: ['rx-bucle-frente-a-stream'],
      terminos: ['paradigma', 'transparencia-referencial', 'funcion-pura', 'estado-con-nombre'],
      fuentes: [
        '09-2009-van-roy-programming-paradigms-for-dummies',
        '05-1978-backus-liberated-from-von-neumann-style',
        '09-1989-hughes-why-functional-programming-matters',
      ],
      hilos: ['particulas'],
    }),
    planificar({
      id: 'logica-flujos-y-actores',
      titulo: 'Programas que no dan órdenes paso a paso',
      pregunta:
        'En Prolog, en una hoja de cálculo o en Erlang nadie escribe en qué orden se hacen las cosas. Entonces, ¿quién lo decide, y qué memoria se gasta mientras tanto?',
      promesa:
        'Sabrás leer y seguir a mano programas lógicos, de flujo de datos, reactivos y de actores, y decir qué cuesta cada modelo en búsqueda, colas, copias de mensajes y valores que se quedan retenidos.',
      bloques: ['K'],
      temas: [
        {
          id: 'clausulas-como-procedimientos',
          compromiso:
            'La lectura de Kowalski de 1974: una cláusula «B si A1 y … y An» se lee a la vez como afirmación lógica y como procedimiento con llamadas.',
        },
        {
          id: 'unificacion',
          compromiso: 'Cómo se unifican dos términos con variables y qué sustitución resulta, hecho a mano.',
        },
        {
          id: 'busqueda-y-retroceso',
          compromiso:
            'Cómo busca un motor lógico en profundidad, qué es un punto de elección y qué memoria retiene cada uno hasta que la búsqueda acaba.',
        },
        {
          id: 'variables-de-flujo-de-datos',
          compromiso:
            'Qué es una variable que solo se asigna una vez y bloquea a quien la lee antes de tiempo, y por qué con ellas no hay carreras de datos.',
        },
        {
          id: 'orden-por-dependencias',
          compromiso:
            'Cómo un grafo de flujo de datos ejecuta cada operación cuando llegan sus entradas, sin importar el orden en que está escrito el programa.',
        },
        {
          id: 'comportamientos-y-eventos',
          compromiso:
            'Los comportamientos (valores que cambian con el tiempo) y los eventos de Elliott y Hudak, y por qué separan describir una animación de dibujarla.',
        },
        {
          id: 'propagacion-y-estados-intermedios',
          compromiso:
            'Cómo se propaga un cambio por un grafo de dependencias, qué estados incoherentes pueden verse a mitad y cómo los evita recalcular en orden topológico.',
        },
        {
          id: 'actores-y-buzones',
          compromiso:
            'Qué hace un actor: tiene su estado, recibe mensajes en un buzón, los atiende de uno en uno, envía otros y puede crear actores nuevos.',
        },
        {
          id: 'aislamiento-en-erlang',
          compromiso:
            'Qué significa en Erlang que los procesos no comparten nada: cada uno tiene su memoria, los mensajes se copian y cada proceso se recolecta por separado.',
        },
        {
          id: 'dejar-que-falle',
          compromiso:
            'La regla «let it crash» de Armstrong: el proceso que encuentra un error muere y otro lo reinicia, y qué estado se pierde al hacerlo.',
        },
        {
          id: 'arboles-de-supervision',
          compromiso: 'Cómo se diseña un árbol de supervisión y qué parte del sistema reinicia cada fallo.',
        },
        {
          id: 'memoria-de-cada-modelo',
          compromiso:
            'Dónde retiene memoria cada modelo: puntos de elección, valores viejos del grafo reactivo, mensajes en buzones y montones de cada proceso.',
        },
      ],
      prerrequisitos: ['paradigmas'],
      dialogaCon: ['asincronia', 'hilos', 'patrones-de-concurrencia', 'limites-de-lo-distribuido'],
      hitos: ['ms-2003-armstrong-erlang-fault-tolerance'],
      instrumentos: ['ins-unificacion-y-retroceso', 'ins-buzon-de-actor', 'ins-propagacion-reactiva'],
      laminas: ['lam-variable-de-flujo-de-datos'],
      terminos: ['variable-de-flujo-de-datos', 'programacion-reactiva', 'actor', 'arbol-de-supervision'],
      fuentes: [
        '09-1974-kowalski-predicate-logic-as-programming-language',
        '09-1973-hewitt-bishop-steiger-actor-formalism',
        '09-1997-elliott-hudak-functional-reactive-animation',
        '09-2003-armstrong-making-reliable-distributed-systems-erlang-thesis',
        '09-2009-van-roy-programming-paradigms-for-dummies',
      ],
    }),
    planificar({
      id: 'clausuras',
      titulo: 'Funciones que recuerdan',
      pregunta:
        'Una función crea otra que usa una de sus variables y luego vuelve. Su marco de llamada ya no existe. ¿Dónde está ahora esa variable?',
      promesa:
        'Sabrás dónde guardan C, C++, Java, CPython y Rust lo que captura una función, cuándo eso cuesta una asignación de memoria y cómo evitar el error de capturar la variable de un bucle.',
      bloques: ['K'],
      temas: [
        {
          id: 'orden-superior',
          compromiso:
            'Qué es una función de orden superior (map, filter, fold, composición) y cuánta repetición quita en un programa real.',
        },
        {
          id: 'variables-libres',
          compromiso:
            'Cómo decide Python si un nombre es local, libre o global, y qué hacen nonlocal y global.',
        },
        {
          id: 'clausura-codigo-mas-entorno',
          compromiso:
            'A partir de la clausura y la variable libre ya construidas en Lisp, por qué las variables capturadas no pueden quedarse en el marco de pila de la función que ya volvió y qué exige eso en memoria.',
        },
        {
          id: 'c-sin-clausuras',
          compromiso:
            'Cómo se arregla C sin clausuras, con un puntero a función y un puntero de contexto, y quién tiene que acordarse de liberar ese contexto.',
        },
        {
          id: 'lambdas-de-java',
          compromiso:
            'Qué hace javac con una lambda (un método privado y una llamada invokedynamic, presentada aquí en lo imprescindible y desarrollada en la JVM), por qué solo captura variables que no cambian y cuándo crea un objeto en cada evaluación.',
        },
        {
          id: 'celdas-de-cpython',
          compromiso:
            'Cómo guarda CPython lo capturado en celdas (MAKE_CELL, LOAD_DEREF y COPY_FREE_VARS, explicadas aquí lo justo y vistas por dentro en CPython en marcha) y por qué dos clausuras pueden compartir la misma variable.',
        },
        {
          id: 'clausuras-de-rust',
          compromiso:
            'Por qué una clausura de Rust es un tipo anónimo cuyos campos son lo capturado, cómo se elige capturar por referencia o por movimiento y qué distinguen Fn, FnMut y FnOnce (adelantados aquí y desarrollados en rasgos-en-rust).',
        },
        {
          id: 'upvalues',
          compromiso:
            'Contraste en memoria entre los upvalues abiertos y cerrados ya construidos en la máquina virtual del mini-lenguaje y las celdas de CPython, las lambdas de Java y los tipos anónimos de Rust.',
        },
        {
          id: 'captura-tardia',
          compromiso:
            'Por qué en Python tres lambdas creadas en un bucle devuelven las tres el último valor, y tres maneras de arreglarlo.',
        },
        {
          id: 'currificacion',
          compromiso:
            'Qué son la currificación y la aplicación parcial, y qué objetos crea cada aplicación parcial en Python y en Java.',
        },
        {
          id: 'coste-de-una-clausura',
          compromiso:
            'Cuánto ocupa una clausura en Java, CPython y Rust medido en la máquina, y cuándo ese coste desaparece del todo.',
        },
        {
          id: 'clausuras-que-retienen-memoria',
          compromiso:
            'Cómo una clausura mantiene viva toda la memoria que captura, aunque solo use una parte, y cómo se nota en un programa que nunca suelta nada.',
        },
      ],
      prerrequisitos: ['paradigmas', 'paquetes-y-lambdas', 'ambito-y-vida'],
      dialogaCon: [
        'lisp',
        'interprete',
        'maquina-virtual',
        'evaluacion-perezosa',
        'jvm',
        'limites-del-recolector',
        'cpython-en-marcha',
        'propiedad-en-rust',
        'rasgos-en-rust',
      ],
      seccionesOrigen: [37],
      instrumentos: ['ins-captura-de-entorno'],
      laminas: ['lam-clausura-en-cinco-lenguajes'],
      rayosx: ['rx-lambda-java-invokedynamic', 'rx-clausura-python', 'rx-clausura-rust'],
      terminos: ['funcion-de-orden-superior', 'currificacion'],
      fuentes: [
        '06-2021-nystrom-crafting-interpreters-25-closures',
        '09-2013-goetz-translation-of-lambda-expressions',
        '09-2026-python-executionmodel',
        '10-2026-the-rust-programming-language-print',
      ],
      hilos: ['mini-lenguaje'],
    }),
    planificar({
      id: 'evaluacion-perezosa',
      titulo: 'Calcular solo cuando hace falta',
      pregunta:
        'Si un argumento no se calcula hasta que alguien lo usa, ¿cuánto trabajo se ahorra, cuánta memoria se queda esperando y en qué orden ocurren entonces las lecturas y escrituras?',
      promesa:
        'Sabrás qué evalúa cada estrategia en una expresión concreta, encontrar fugas de espacio causadas por cálculos pendientes y usar generadores, iteradores y streams para tener pereza controlada en Python y en Java.',
      bloques: ['K'],
      temas: [
        {
          id: 'estrategias-de-evaluacion',
          compromiso:
            'Qué evalúa la misma expresión por valor, por nombre y por necesidad, hecho a mano paso a paso.',
        },
        {
          id: 'thunks',
          compromiso:
            'Cómo pasa el thunk del paso por nombre de ALGOL 60 (reevaluado cada vez) al thunk memoizado de la evaluación por necesidad (se calcula una vez y se sustituye por su resultado) y qué memoria retiene hasta entonces.',
        },
        {
          id: 'pereza-y-modularidad',
          compromiso:
            'El ejemplo de Hughes: un productor de una secuencia sin fin y un consumidor que decide cuánto tomar, escritos por separado.',
        },
        {
          id: 'reduccion-de-grafos',
          compromiso:
            'Cómo se evalúa por necesidad reescribiendo un grafo y actualizando cada nodo con su valor para no calcularlo dos veces.',
        },
        {
          id: 'maquina-stg',
          compromiso:
            'Cómo ejecuta la máquina STG de Peyton Jones código perezoso en un procesador corriente: clausuras, actualizaciones y llamadas.',
        },
        {
          id: 'fugas-de-espacio',
          compromiso:
            'Cómo una suma perezosa acumula millones de cálculos pendientes en memoria y cómo se arregla forzando cada paso.',
        },
        {
          id: 'iteradores-como-pereza',
          compromiso:
            'Por qué un iterador es una secuencia perezosa en un lenguaje estricto y cuántos objetos crea al recorrerlo.',
        },
        {
          id: 'generadores',
          compromiso:
            'Qué es un generador de Python (PEP 255): un marco que se suspende en cada yield y se reanuda en el siguiente next, visto en su bytecode (desarrollado a fondo en CPython en marcha).',
        },
        {
          id: 'pereza-en-java',
          compromiso:
            'Cómo se comporta un pipeline de java.util.stream (desarrollado en dos-streams): no hace nada al construirse y findFirst para en cuanto encuentra un resultado, con la traza real.',
        },
        {
          id: 'pereza-y-efectos',
          compromiso:
            'Por qué la pereza se lleva mal con leer y escribir, si no se sabe cuándo se va a ejecutar cada cosa.',
        },
        {
          id: 'monadas',
          compromiso:
            'Qué es una mónada (unit, bind y sus tres leyes, según Wadler 1995) y qué le debe a la pereza: la salida que se muestra a medida que se calcula y el estado que viaja hacia atrás de Wadler 1992. El intérprete de Wadler se desarrolla en patrones-funcionales.',
        },
        {
          id: 'aplicativos-e-iteradores',
          compromiso:
            'Qué es un funtor aplicativo, por qué McBride y Paterson lo presentan como más débil y más frecuente que la mónada, y cómo leen Gibbons y Oliveira el patrón iterador con él.',
        },
      ],
      prerrequisitos: ['clausuras'],
      dialogaCon: [
        'algol-y-bloques',
        'inmutabilidad',
        'dos-streams',
        'corutinas',
        'cpython-en-marcha',
        'patrones-funcionales',
        'iteradores-y-rangos',
      ],
      hitos: ['ms-1987-peyton-jones-fp-implementation', 'ms-1992-wadler-monads-functional-patterns'],
      hiperaristas: ['he-design-patterns-across-every-domain'],
      instrumentos: ['ins-thunks-y-pereza'],
      laminas: ['lam-reduccion-de-grafos'],
      rayosx: ['rx-generador-python'],
      terminos: ['evaluacion-estricta', 'evaluacion-perezosa', 'fuga-de-espacio', 'generador', 'monada'],
      fuentes: [
        '09-1989-hughes-why-functional-programming-matters',
        '09-1987-peyton-jones-implementation-of-functional-programming-languages',
        '09-1992-peyton-jones-spineless-tagless-g-machine',
        '09-1992-wadler-essence-of-functional-programming',
        '09-1995-wadler-monads-for-functional-programming',
        '09-2001-pep-0255-simple-generators',
      ],
      lecturas: [
        '09-1992-peyton-jones-lester-implementing-functional-languages-book',
        '09-1992-peyton-jones-lester-implementing-functional-languages-tutors-gui',
        '09-2008-mcbride-paterson-applicative-programming-with-effects',
        '09-2009-gibbons-oliveira-essence-of-the-iterator-pattern',
        '09-2026-cpython-generators',
      ],
    }),
    planificar({
      id: 'inmutabilidad',
      titulo: 'Datos que no cambian nunca',
      pregunta:
        'Si un dato no puede cambiar, ¿cómo se le añade un elemento, y hay que copiarlo entero cada vez?',
      promesa:
        'Sabrás distinguir un nombre que no se reasigna, un objeto que no se modifica y una estructura que guarda sus versiones, y calcular cuánta memoria nueva cuesta cada versión de una estructura persistente.',
      bloques: ['K'],
      temas: [
        {
          id: 'tres-inmutabilidades',
          compromiso:
            'Las tres cosas que se llaman inmutable (el nombre, el objeto y la estructura con versiones), con un ejemplo de cada una en Java, Python y Rust.',
        },
        {
          id: 'final-y-const',
          compromiso:
            'Por qué final y const protegen el nombre y dejan cambiar el objeto, y cómo una vista no modificable de Java cambia cuando cambia la lista de debajo.',
        },
        {
          id: 'inmutabilidad-superficial',
          compromiso:
            'Por qué una tupla de Python con una lista dentro puede cambiar, y qué tiene que ver con poder usarla como clave de un diccionario.',
        },
        {
          id: 'persistente-frente-a-efimera',
          compromiso:
            'Qué llama Okasaki estructura persistente y estructura efímera, con una lista de ejemplo.',
        },
        {
          id: 'comparticion-estructural',
          compromiso:
            'Cómo dos versiones de una lista enlazada comparten la cola, y por qué añadir al final obliga a copiarla.',
        },
        {
          id: 'copia-del-camino',
          compromiso:
            'Cómo se inserta en un árbol persistente copiando solo el camino desde la raíz, y cuántos nodos nuevos sale cada inserción.',
        },
        {
          id: 'hamt',
          compromiso:
            'Cómo funciona un trie de hash con mapas de bits (HAMT) y cómo comprobar que CPython usa uno para contextvars.',
        },
        {
          id: 'pereza-y-amortizacion',
          compromiso:
            'Por qué el análisis amortizado clásico deja de valer cuando se reutilizan versiones viejas, y cómo Okasaki lo recupera con la evaluación perezosa.',
        },
        {
          id: 'copiar-al-escribir',
          compromiso:
            'Cómo se comparte un dato mientras nadie lo cambia y se copia en el momento de cambiarlo, con List.copyOf de Java y un adelanto de Rc en Rust (desarrollado en mutabilidad-interior).',
        },
        {
          id: 'inmutables-entre-hilos',
          compromiso:
            'Por qué un objeto inmutable se puede pasar a otro hilo sin cerrojos y qué garantiza Java sobre los campos final al terminar el constructor.',
        },
        {
          id: 'inmutabilidad-y-memoria',
          compromiso:
            'Cuándo una versión vieja deja de estar alcanzable y quién la libera, y cuánto trabajo da al recolector de basura (desarrollado en recolectar-basura) una estructura que comparte mucho.',
        },
      ],
      prerrequisitos: ['paradigmas', 'type-id-y-const', 'evaluacion-perezosa'],
      dialogaCon: [
        'objetos-en-java',
        'cadenas-en-java',
        'recolectar-basura',
        'mutabilidad-interior',
        'arboles-equilibrados',
        'crdt',
      ],
      hitos: ['ms-1996-okasaki-persistent-structures'],
      seccionesOrigen: [9],
      instrumentos: ['ins-arbol-persistente'],
      laminas: ['lam-hamt', 'lam-tres-inmutabilidades'],
      terminos: ['inmutabilidad', 'estructura-persistente', 'comparticion-estructural'],
      fuentes: [
        '09-1996-okasaki-purely-functional-data-structures-thesis',
        '09-2026-cpython-objects-object',
        '09-2026-jls27',
      ],
      lecturas: ['09-ref-2018-effective-java-3rd-edition'],
    }),
    planificar({
      id: 'corutinas',
      titulo: 'Funciones que se detienen y siguen después',
      pregunta:
        'Un generador de Python se para en un yield y sigue donde estaba cuando le piden otro valor. ¿Dónde se guarda lo que estaba haciendo, y por qué no puede pararse desde dentro de otra función?',
      promesa:
        'Sabrás clasificar cualquier mecanismo de corutinas, decir qué estado guarda en cada parada y elegir entre corutinas con pila y sin pila por lo que cuesta cada una.',
      bloques: ['K'],
      temas: [
        {
          id: 'subrutina-frente-a-corutina',
          compromiso:
            'A partir de las corutinas ya vistas en C++, qué distingue en general a una corutina de una subrutina: a quién cede el control y qué estado sigue vivo cuando se detiene.',
        },
        {
          id: 'continuaciones',
          compromiso:
            'Qué es una continuación (lo que queda por calcular, convertido en un valor que se puede guardar) y la diferencia entre continuaciones completas, parciales y de un solo uso.',
        },
        {
          id: 'clasificacion-de-moura',
          compromiso:
            'Las preguntas de Moura e Ierusalimschy para clasificar corutinas: simétricas o asimétricas, de primera clase o no, y si pueden pararse desde una llamada anidada.',
        },
        {
          id: 'equivalencia-con-continuaciones',
          compromiso:
            'Por qué una corutina asimétrica completa puede hacer lo mismo que una continuación de un solo uso, según la demostración de Moura e Ierusalimschy.',
        },
        {
          id: 'corutinas-sin-pila',
          compromiso:
            'Cómo una corutina sin pila guarda solo las variables vivas en un marco o una máquina de estados, y por qué solo puede pararse en su propio cuerpo.',
        },
        {
          id: 'corutinas-con-pila',
          compromiso:
            'Cómo una corutina con pila guarda una pila entera, cómo se cambia de una pila a otra y cuánta memoria cuesta.',
        },
        {
          id: 'generadores-como-corutinas',
          compromiso:
            'Cómo PEP 342 convirtió los generadores de Python en corutinas con send, throw y close.',
        },
        {
          id: 'delegar-con-yield-from',
          compromiso:
            'Por qué Python necesitó yield from (PEP 380) para delegar en otro generador, precisamente porque sus corutinas no tienen pila.',
        },
        {
          id: 'continuaciones-en-la-jvm',
          compromiso:
            'La continuación interna de la JVM, que se para desde tres llamadas de profundidad y sirve de base para los hilos virtuales (desarrollados en asincronia), en un programa que se ejecuta.',
        },
        {
          id: 'fibras-frente-a-corutinas',
          compromiso:
            'La discusión de C++ entre fibras y corutinas sin pila (N4024, N4134, P1364): qué ganaba y qué pagaba cada propuesta, y por qué Java eligió lo contrario.',
        },
        {
          id: 'marco-de-la-corutina',
          compromiso:
            'Dónde vive el estado de una corutina parada en C++20, Python, Rust y la JVM, y cuándo cuesta una asignación de memoria.',
        },
      ],
      prerrequisitos: ['evaluacion-perezosa', 'corutinas-en-cpp', 'llamadas-y-pila'],
      dialogaCon: ['asincronia', 'futuros-y-pin', 'hilos'],
      hitos: ['ms-2014-coroutines-fibers-loom-cpp20'],
      instrumentos: ['ins-corutina-con-y-sin-pila'],
      laminas: ['lam-que-guarda-cada-corutina'],
      rayosx: ['rx-continuacion-jvm'],
      terminos: ['continuacion', 'corutina-con-pila', 'corutina-sin-pila'],
      fuentes: [
        '09-2004-moura-ierusalimschy-revisiting-coroutines-mcc15-04',
        '09-2014-wg21-n4024-kowalke-goodspeed-distinguishing-coroutines-and-fiber',
        '09-2014-wg21-n4134-nishanov-resumable-functions-v2',
        '09-2018-wg21-p1364r0-nishanov-fibers-under-magnifying-glass',
        '09-2005-pep-0342-coroutines-via-generators',
        '09-2009-pep-0380-yield-from',
      ],
      lecturas: [
        '09-2018-wg21-p0973r0-romer-dennett-coroutines-ts-use-cases',
        '09-ref-1963-design-of-a-separable-transition-diagram-compiler-cacm-6-7-3',
      ],
    }),
    planificar({
      id: 'asincronia',
      titulo: 'Esperar sin bloquear un hilo',
      pregunta:
        'Mi servidor atiende cien mil conexiones que casi siempre están esperando a la red. ¿Necesito cien mil hilos del sistema, y si no, qué pago a cambio?',
      promesa:
        'Sabrás comparar el estilo asíncrono con bucle de eventos y el de hilos virtuales, predecir en qué orden se ejecutan las tareas y encontrar la línea que bloquea el bucle o ancla un hilo virtual.',
      bloques: ['K'],
      temas: [
        {
          id: 'coste-de-un-hilo-por-peticion',
          compromiso:
            'Cuánto cuesta un hilo del sistema por petición en memoria de pila y en cambios de contexto, y a partir de cuántas conexiones en espera deja de servir.',
        },
        {
          id: 'bucle-de-eventos',
          compromiso:
            'Cómo funciona un bucle de eventos con su cola de tareas y su cola de microtareas, y en qué orden imprime un programa de Node con promesas y temporizadores.',
        },
        {
          id: 'futuros-y-promesas',
          compromiso:
            'Qué es un futuro (un valor que todavía no ha llegado), qué estados tiene y cómo se le encadena lo que hay que hacer después.',
        },
        {
          id: 'async-await',
          compromiso:
            'Qué hace async/await por dentro: corutinas sin pila que se paran en cada await, con las corutinas de Python de PEP 492 como ejemplo.',
        },
        {
          id: 'funciones-coloreadas',
          compromiso:
            'Por qué una función asíncrona solo puede llamarse desde otra asíncrona o desde el bucle, y qué obliga eso a cambiar en un programa que ya existía.',
        },
        {
          id: 'no-bloquear-el-bucle',
          compromiso:
            'Qué les pasa a todas las tareas cuando una hace una llamada que bloquea, y cómo se manda ese trabajo a otro hilo.',
        },
        {
          id: 'hilos-virtuales',
          compromiso:
            'Cómo están hechos los hilos virtuales de Java: corutinas con pila que un planificador monta sobre unos pocos hilos del sistema y desmonta al bloquear.',
        },
        {
          id: 'anclaje-de-hilos-virtuales',
          compromiso:
            'Cuándo un hilo virtual queda anclado a su hilo del sistema (dentro de synchronized o de código nativo), cómo se detecta y qué cambió en JDK 24.',
        },
        {
          id: 'memoria-de-una-espera',
          compromiso:
            'Cuánta memoria cuesta cada espera con asyncio y con hilos virtuales, medido en esta máquina con cien mil tareas.',
        },
        {
          id: 'concurrencia-estructurada',
          compromiso:
            'Qué es la concurrencia estructurada: ninguna tarea hija sobrevive al bloque que la lanzó, y eso acota también cuánto dura su memoria.',
        },
        {
          id: 'cancelacion',
          compromiso:
            'Cómo se cancela una tarea con asyncio y con hilos virtuales, y qué recursos pueden quedarse abiertos si se hace mal.',
        },
      ],
      prerrequisitos: ['corutinas', 'hilos'],
      dialogaCon: [
        'futuros-y-pin',
        'logica-flujos-y-actores',
        'colas-y-contrapresion',
        'concurrencia-y-paralelismo',
      ],
      instrumentos: ['ins-bucle-de-eventos'],
      laminas: ['lam-hilos-virtuales', 'lam-funciones-coloreadas'],
      terminos: ['asincronia', 'bucle-de-eventos', 'futuro', 'hilo-virtual', 'concurrencia-estructurada'],
      fuentes: [
        '09-2015-pep-0492-coroutines-async-await',
        '09-2022-jep-425-virtual-threads-preview',
        '09-2023-jep-444-virtual-threads',
        '09-2020-pressler-state-of-loom-part1',
        '09-2020-pressler-state-of-loom-part2',
      ],
      lecturas: ['10-2026-rust-async-book-print'],
    }),
    planificar({
      id: 'jvm',
      titulo: 'La máquina virtual de Java',
      pregunta:
        'Me pasan un .class compilado por otra persona. ¿Cómo puede la JVM ejecutarlo en mi máquina sin fiarse del compilador que lo generó?',
      promesa:
        'Sabrás leer un archivo class con javap, seguir una clase desde que se carga hasta que se ejecuta, ejecutar bytecode a mano y separar lo que promete la especificación de lo que hace HotSpot en tu máquina.',
      bloques: ['K'],
      temas: [
        {
          id: 'contrato-y-representacion',
          compromiso:
            'Qué promete la especificación de la JVM y qué decide cada implementación, con ejemplos de los dos lados: el formato de una clase frente al tamaño de un objeto.',
        },
        {
          id: 'archivo-class',
          compromiso:
            'Cómo está hecho un archivo class (tabla de constantes, campos, métodos y atributos), leído con javap -v sobre un ejemplo real.',
        },
        {
          id: 'bytecode-de-pila',
          compromiso:
            'Cómo se ejecuta el bytecode de una máquina de pila, siguiendo a mano un método de cinco instrucciones con su pila de operandos y sus variables locales.',
        },
        {
          id: 'marcos-de-la-jvm',
          compromiso:
            'Qué guarda cada marco de la JVM (variables locales, pila de operandos, referencia a la tabla de constantes) y qué pasa al volver de forma normal o con una excepción.',
        },
        {
          id: 'cargadores-de-clases',
          compromiso:
            'Cómo se carga una clase: el cargador de arranque, el de la plataforma y el de la aplicación, la delegación entre ellos y las restricciones de carga.',
        },
        {
          id: 'enlace-e-inicializacion',
          compromiso:
            'Qué ocurre al preparar, resolver e inicializar una clase, y en qué momento exacto se ejecuta su bloque static.',
        },
        {
          id: 'verificacion',
          compromiso:
            'Cómo comprueba el verificador los tipos con la tabla StackMapTable, y qué error da la JVM al cargar un archivo class modificado a mano.',
        },
        {
          id: 'invocaciones',
          compromiso:
            'Para qué sirve cada instrucción de llamada (invokestatic, invokevirtual, invokeinterface, invokespecial, invokedynamic) y qué resuelve cada una.',
        },
        {
          id: 'datos-de-clase-en-hotspot',
          compromiso:
            'Dónde guarda HotSpot los datos de cada clase desde que retiró la generación permanente, y qué es el archivo compartido de clases.',
        },
        {
          id: 'arranque-de-la-jvm',
          compromiso:
            'Cuántas clases carga un programa que solo imprime una línea, de dónde salen y qué hace la JVM antes de llegar a main.',
        },
      ],
      prerrequisitos: ['maquina-virtual', 'paradigmas'],
      dialogaCon: ['compilacion-jit', 'objetos-en-java', 'interprete', 'cpython-en-marcha'],
      hitos: ['ms-1996-java-jvm-hotspot-jit'],
      instrumentos: ['ins-interprete-jvm'],
      laminas: ['lam-archivo-class', 'lam-carga-de-una-clase'],
      rayosx: ['rx-javap-metodo'],
      terminos: ['archivo-class', 'cargador-de-clases', 'verificador-de-bytecode'],
      fuentes: ['09-2026-jvms27', '09-2026-jls27', '09-2014-jep-122-remove-permgen'],
      lecturas: [
        '09-2022-eck-introduction-to-programming-using-java-9th-edition',
        '09-2020-downey-mayfield-think-java-2nd-edition',
      ],
    }),
    planificar({
      id: 'objetos-en-java',
      titulo: 'Qué hay dentro de un objeto de Java',
      pregunta:
        'Paso un objeto a un método, el método lo cambia y yo veo el cambio. ¿Eso es pasar por referencia? ¿Y cuántos bytes ocupa de verdad ese objeto en mi JVM?',
      promesa:
        'Sabrás demostrar con un programa que Java pasa siempre por valor, predecir cómo coloca HotSpot los campos de un objeto según sus opciones y medir lo que cuesta guardar números en cajas.',
      bloques: ['K'],
      temas: [
        {
          id: 'paso-por-valor-de-referencias',
          compromiso:
            'Por qué Java pasa siempre por valor, y qué se copia cuando el argumento es un objeto: un programa con intercambia, mueve y reasigna lo deja claro.',
        },
        {
          id: 'referencias-y-punteros',
          compromiso:
            'Qué es una referencia de Java en HotSpot (un puntero, casi siempre comprimido a 32 bits) y qué deja sin decir la especificación.',
        },
        {
          id: 'cabecera-de-objeto',
          compromiso:
            'Qué hay en la cabecera de un objeto (la palabra de marca y el puntero a su clase) leída en la máquina con un JOL casero hecho con Unsafe.',
        },
        {
          id: 'disposicion-de-campos',
          compromiso:
            'En qué orden coloca HotSpot los campos y cómo rellena los huecos, con los desplazamientos reales de una clase Particula.',
        },
        {
          id: 'punteros-comprimidos',
          compromiso:
            'Cómo caben referencias de 64 bits en 32, en qué modos, y por qué con -Xmx33g dejan de usarse salvo que se cambie la alineación.',
        },
        {
          id: 'alineacion-de-objetos',
          compromiso:
            'Por qué los objetos empiezan en múltiplos de 8 bytes, cuánto relleno cuesta y cómo mueve ese número el límite de los punteros comprimidos.',
        },
        {
          id: 'identidad-y-hash',
          compromiso:
            'Qué es la identidad de un objeto, dónde guarda HotSpot su hash de identidad y por qué ese hash no es su dirección.',
        },
        {
          id: 'arrays-en-java',
          compromiso:
            'Cómo es un array por dentro (un objeto con longitud), cómo se llaman sus clases y por qué guardar un Integer en un String[] visto como Object[] lanza ArrayStoreException.',
        },
        {
          id: 'boxing',
          compromiso:
            'Qué hace Java al meter un int en un Integer, por qué 127 == 127 es verdad y 128 == 128 no, y cuánta memoria gasta una lista de un millón de cajas.',
        },
        {
          id: 'cabeceras-compactas',
          compromiso:
            'Qué cambian las cabeceras de 64 bits de JEP 450 y 519 en la disposición de un objeto, medido con JDK 25.',
        },
        {
          id: 'objetos-de-valor',
          compromiso:
            'Qué proponen los objetos de valor sin identidad de JEP 401 y qué cambiarían en memoria, con la advertencia de que ninguna JVM de la máquina permite probarlos.',
        },
        {
          id: 'particulas-como-objetos',
          compromiso:
            'Cuánta memoria ocupan cien mil partículas como array de objetos y como un array de primitivos por campo, medido.',
        },
      ],
      prerrequisitos: ['jvm', 'referencias', 'structs-por-dentro'],
      dialogaCon: ['cadenas-en-java', 'genericos-en-java', 'nombres-en-python', 'datos-y-cache'],
      mitos: [10],
      instrumentos: ['ins-paso-por-valor-java'],
      laminas: ['lam-objeto-hotspot'],
      rayosx: ['rx-cabecera-jol-casero'],
      terminos: ['cabecera-de-objeto', 'puntero-comprimido', 'identidad-de-objeto', 'boxing'],
      fuentes: [
        '09-2026-jls27',
        '09-2026-jvms27',
        '09-2019-shipilev-quark-23-compressed-references',
        '09-2019-shipilev-quark-24-object-alignment',
        '09-2021-shipilev-quark-26-identity-hash-code',
        '09-2025-jep-450-compact-object-headers-exp',
        '09-2025-jep-519-compact-object-headers',
        '09-2026-jep-401-value-objects-preview',
      ],
      lecturas: ['09-ref-2018-effective-java-3rd-edition'],
      hilos: ['particulas'],
    }),
    planificar({
      id: 'cadenas-en-java',
      titulo: 'Las cadenas de Java',
      pregunta:
        '¿Por qué una cadena de Java con la clave de sol (U+1D11E) devuelve 2 en length(), cuántos bytes ocupa de verdad una String y por qué a veces dos cadenas iguales no son ==?',
      promesa:
        'Sabrás predecir cuántos bytes ocupa una cadena en Java, en CPython y en Rust, cuándo dos cadenas iguales son el mismo objeto y qué genera javac al concatenar.',
      bloques: ['K'],
      temas: [
        {
          id: 'unidades-utf-16',
          compromiso:
            'Qué cuenta length() (unidades de código UTF-16), qué es un par subrogado y cómo se recorre una cadena por puntos de código.',
        },
        {
          id: 'cadenas-compactas',
          compromiso:
            'Cómo guarda HotSpot una String desde JDK 9 (un byte[] y un campo coder) y por qué la ñ cabe en un byte y el euro no.',
        },
        {
          id: 'por-que-jep-254',
          compromiso:
            'El dato que justificó JEP 254: casi todas las cadenas solo tienen caracteres Latin-1, así que media memoria de cada String iba vacía.',
        },
        {
          id: 'internado',
          compromiso:
            'Qué cadenas comparten instancia según la JLS (literales y constantes), cuáles no (las calculadas al ejecutar) y qué hace intern().',
        },
        {
          id: 'precio-de-intern',
          compromiso:
            'Por qué Shipilev desaconseja intern() para ahorrar memoria: la tabla nativa de la JVM y sus problemas de rendimiento, memoria y pausas, frente a un deduplicador hecho en Java.',
        },
        {
          id: 'concatenar-con-invokedynamic',
          compromiso:
            'Qué genera javac al concatenar desde JEP 280 (una llamada invokedynamic a makeConcatWithConstants) y qué ganó con ello la JVM.',
        },
        {
          id: 'concatenar-en-un-bucle',
          compromiso:
            'Por qué concatenar con += dentro de un bucle crea una cadena nueva en cada vuelta, y cuánto se nota frente a StringBuilder, medido.',
        },
        {
          id: 'hash-de-una-cadena',
          compromiso:
            'Cómo calcula y guarda String su hash, para qué sirve el campo hashIsZero y por qué el hash de una cadena es el mismo en todas las ejecuciones.',
        },
        {
          id: 'cadenas-en-cpython',
          compromiso:
            'Cómo guarda CPython una cadena con 1, 2 o 4 bytes por carácter según el mayor (PEP 393), con los tamaños medidos con getsizeof.',
        },
        {
          id: 'cadenas-en-rust',
          compromiso:
            'Por qué Rust guarda String en UTF-8 y no deja escribir s[3], y qué da a cambio (bytes, chars, rangos que caen en límites de carácter).',
        },
      ],
      prerrequisitos: ['objetos-en-java', 'bytes-y-texto'],
      dialogaCon: ['inmutabilidad', 'pyobject', 'algoritmos-de-cadenas'],
      instrumentos: ['ins-unidades-de-codigo'],
      laminas: ['lam-string-compacta'],
      rayosx: ['rx-concatenacion-indy'],
      terminos: ['cadena-compacta', 'internado-de-cadenas', 'par-subrogado'],
      fuentes: [
        '09-2017-jep-254-compact-strings',
        '09-2017-jep-280-indify-string-concat',
        '09-2019-shipilev-quark-10-string-intern',
        '09-2026-jls27',
      ],
      lecturas: ['09-2010-pep-0393-flexible-string-repr'],
    }),
    planificar({
      id: 'genericos-en-java',
      titulo: 'Genéricos que se borran al compilar',
      pregunta:
        'Si ArrayList<String> y ArrayList<Integer> son la misma clase cuando el programa se ejecuta, ¿qué comprueba Java, cuándo, y qué se escapa?',
      promesa:
        'Sabrás escribir lo que javac genera de verdad a partir de una clase genérica, con sus conversiones y sus métodos puente, y explicar por qué Java no deja crear arrays de T ni preguntar si algo es una List<String>.',
      bloques: ['K'],
      temas: [
        {
          id: 'por-que-borrar',
          compromiso:
            'Por qué GJ en 1998 eligió borrar los tipos: añadir genéricos sin cambiar la JVM ni romper las bibliotecas que ya existían.',
        },
        {
          id: 'traduccion-de-gj',
          compromiso:
            'Qué hace la traducción: cambia cada variable de tipo por su cota, mete conversiones donde hacen falta y añade métodos puente, aplicado a mano a una clase Caja<T>.',
        },
        {
          id: 'conversiones-insertadas',
          compromiso:
            'Dónde pone javac los checkcast que el programador no escribió, vistos con javap en el sitio de cada llamada.',
        },
        {
          id: 'metodos-puente',
          compromiso:
            'Por qué hace falta un método puente para que la sobrescritura funcione después del borrado, con el compareTo(Object) que aparece en javap.',
        },
        {
          id: 'tipos-crudos-y-contaminacion',
          compromiso:
            'Cómo un tipo crudo deja entrar un Integer en una lista de cadenas y por qué la ClassCastException salta lejos de donde se coló, lo que la JLS llama contaminación del heap.',
        },
        {
          id: 'lo-que-no-se-puede-hacer',
          compromiso:
            'Qué prohíbe el borrado y por qué: preguntar instanceof List<String>, crear new T[], sobrecargar por el tipo de los argumentos genéricos.',
        },
        {
          id: 'genericos-y-cajas',
          compromiso:
            'Por qué una List<Integer> guarda cajas y no números, y cuánta memoria y cuántas indirecciones cuesta frente a un int[].',
        },
        {
          id: 'comodines-y-varianza',
          compromiso:
            'Cómo dan los comodines ? extends y ? super la varianza que las clases genéricas no tienen, y cuándo usar cada uno.',
        },
        {
          id: 'arrays-frente-a-genericos',
          compromiso:
            'Por qué los arrays de Java son covariantes y se comprueban al ejecutar mientras los genéricos son invariantes y se comprueban al compilar.',
        },
        {
          id: 'atributo-signature',
          compromiso:
            'Qué información genérica sobrevive en el archivo class (el atributo Signature) y quién la usa: el compilador al compilar contra la clase y la reflexión.',
        },
        {
          id: 'java-en-el-comparador',
          compromiso:
            'La escena de Java del laboratorio 6: la misma Caja<T> en el fuente, borrada y en bytecode, comparada con una plantilla de C++ y un genérico de Rust.',
        },
      ],
      prerrequisitos: ['objetos-en-java', 'genericos-comparados'],
      dialogaCon: ['rasgos-en-rust', 'teoria-de-tipos', 'plantillas-de-clase', 'dos-streams'],
      hitos: ['ms-1998-gj-java-generics-erasure'],
      hiperaristas: ['he-type-systems-generics-and-polymorphism'],
      seccionesOrigen: [41],
      laboratorios: ['lab06'],
      laminas: ['lam-borrado'],
      rayosx: ['rx-metodo-puente'],
      terminos: ['borrado-de-genericos', 'metodo-puente', 'tipo-crudo', 'comodin', 'contaminacion-del-heap'],
      fuentes: ['08-paper-1998-bracha-odersky-wadler-gj', '09-2026-jls27', '09-2026-jvms27'],
      lecturas: ['09-ref-2018-effective-java-3rd-edition'],
    }),
    planificar({
      id: 'dos-streams',
      titulo: 'Dos cosas que Java llama stream',
      pregunta:
        '¿Qué tienen que ver un InputStream que lee un archivo y un list.stream().filter(...)? ¿Y por qué mi forEach paralelo pierde elementos?',
      promesa:
        'Sabrás distinguir los flujos de entrada y salida de las tuberías de java.util.stream, predecir el orden en que una tubería procesa los elementos y escribir operaciones paralelas que den siempre el mismo resultado.',
      bloques: ['K'],
      temas: [
        {
          id: 'flujos-de-bytes-y-caracteres',
          compromiso:
            'Qué son InputStream, OutputStream, Reader y Writer, y en qué capa se convierten los bytes en caracteres con una codificación.',
        },
        {
          id: 'decoradores-de-e-s',
          compromiso:
            'Cómo se componen los flujos de E/S envolviendo uno en otro (búfer, decodificación, datos), y qué objeto tiene el descriptor del sistema que alguien debe cerrar.',
        },
        {
          id: 'tuberia-sin-almacen',
          compromiso:
            'Por qué un stream de java.util.stream no guarda elementos: lleva los de una fuente a través de operaciones, y solo se puede recorrer una vez.',
        },
        {
          id: 'intermedias-y-terminales',
          compromiso:
            'Qué operaciones son intermedias y perezosas, cuáles son terminales y ponen la tubería en marcha, y la traza real de un filter, map y findFirst.',
        },
        {
          id: 'cortocircuito',
          compromiso:
            'Cuándo una tubería deja de leer la fuente (findFirst, anyMatch, limit) y qué pasa con fuentes infinitas.',
        },
        {
          id: 'spliterator',
          compromiso:
            'Cómo recorre y divide la fuente un Spliterator, y qué características (tamaño conocido, orden) usa la biblioteca para decidir.',
        },
        {
          id: 'streams-paralelos',
          compromiso:
            'Cómo reparte una tubería paralela el trabajo entre hilos del ForkJoinPool común y qué condiciones pone el Javadoc: no interferir, no guardar estado, no depender de efectos.',
        },
        {
          id: 'efectos-en-paralelo',
          compromiso:
            'Por qué un forEach paralelo que añade a una ArrayList pierde elementos de forma distinta en cada ejecución, y cómo lo arregla collect.',
        },
        {
          id: 'reduccion-y-asociatividad',
          compromiso:
            'Por qué reduce necesita una operación asociativa y por qué sumar double en paralelo da otro resultado que en secuencia, con las cifras medidas.',
        },
        {
          id: 'energia-de-las-particulas',
          compromiso:
            'La energía total de las partículas calculada con un stream secuencial y uno paralelo, con lo que cuesta cada uno medido.',
        },
      ],
      prerrequisitos: ['evaluacion-perezosa', 'genericos-en-java'],
      dialogaCon: [
        'error-numerico',
        'concurrencia-y-paralelismo',
        'limites-del-recolector',
        'robo-de-trabajo',
      ],
      instrumentos: ['ins-tuberia-perezosa'],
      laminas: ['lam-decoradores-de-e-s', 'lam-tuberia-de-stream'],
      terminos: ['flujo-de-entrada-salida', 'tuberia-de-stream', 'operacion-terminal'],
      fuentes: [
        '09-2026-java-util-stream-package-javadoc',
        '09-2022-eck-introduction-to-programming-using-java-9th-edition',
      ],
      lecturas: ['09-2020-downey-mayfield-think-java-2nd-edition'],
      hilos: ['particulas'],
    }),
    planificar({
      id: 'compilacion-jit',
      titulo: 'Compilar mientras el programa se ejecuta',
      pregunta:
        '¿Por qué mi programa Java va más rápido al cabo de unos segundos, y qué pasa con el código ya compilado cuando aparece una clase que el compilador no había visto?',
      promesa:
        'Sabrás leer la salida de PrintCompilation y TraceDeoptimization, explicar por qué HotSpot apuesta con lo que ha visto y cómo se echa atrás, y comprobar si un objeto temporal llega a crearse de verdad.',
      bloques: ['K'],
      temas: [
        {
          id: 'interpretar-y-contar',
          compromiso:
            'Qué cuenta el intérprete de HotSpot mientras ejecuta (llamadas, vueltas de bucle, tipos vistos en cada llamada) y para qué lo usa después el compilador.',
        },
        {
          id: 'niveles-de-compilacion',
          compromiso:
            'Los niveles de HotSpot (intérprete, C1 con y sin contadores, C2) y cuándo pasa un método de uno a otro, leídos en la salida real de PrintCompilation.',
        },
        {
          id: 'insercion-en-linea',
          compromiso:
            'Por qué insertar en línea es la optimización de la que dependen casi todas las demás, y qué decide C2 según PrintInlining.',
        },
        {
          id: 'llamadas-monomorficas',
          compromiso:
            'Cómo convierte HotSpot una llamada virtual que siempre ve la misma clase en código directo con una comprobación, y qué pasa con dos clases o con muchas.',
        },
        {
          id: 'trampas-y-desoptimizacion',
          compromiso:
            'Qué ocurre cuando falla una apuesta: trampa poco común, código «not entrant» y vuelta al intérprete con el marco reconstruido, con la traza de TraceDeoptimization.',
        },
        {
          id: 'reemplazo-en-pila',
          compromiso:
            'Cómo cambia HotSpot a código compilado en medio de un bucle que no termina (OSR), marcado con % en PrintCompilation.',
        },
        {
          id: 'analisis-de-escape',
          compromiso:
            'Qué es el análisis de escape y cómo el reemplazo escalar desarma un objeto en variables, con los bytes asignados medidos con y sin él.',
        },
        {
          id: 'grafo-de-nodos-de-c2',
          compromiso:
            'Qué forma tiene un método dentro de C2: un grafo SSA donde control, datos y memoria son aristas, según Click y Paleczny.',
        },
        {
          id: 'c1-por-dentro',
          compromiso:
            'Cómo compila C1 en dos representaciones (HIR y LIR) para compilar rápido, según Kotzmann y otros.',
        },
        {
          id: 'trazas-de-pypy',
          compromiso:
            'Cómo lleva PyPy la compilación por metatrazas presentada en lenguaje-e-implementacion a bucles reales (guardas, salidas de traza y comparación con un JIT por métodos como C2), con las cifras reales de su tabla de 2009.',
        },
        {
          id: 'calentamiento',
          compromiso:
            'Por qué medir un programa con JIT exige calentarlo antes, y cómo se reconoce en una medición que no se calentó.',
        },
        {
          id: 'particulas-calientes',
          compromiso:
            'El bucle de actualización de las partículas compilado por C2, con el objeto Vec2 temporal que desaparece o no según el análisis de escape.',
        },
      ],
      prerrequisitos: ['jvm', 'lenguaje-e-implementacion', 'optimizacion'],
      dialogaCon: ['cpython-en-marcha', 'clausuras', 'herencia-y-despacho', 'lo-que-hace-el-compilador'],
      hitos: ['ms-2001-hotspot-c2-server-compiler', 'ms-2009-pypy-metatracing-jit'],
      instrumentos: ['ins-escalones-de-compilacion'],
      laminas: ['lam-grafo-de-nodos-c2'],
      rayosx: ['rx-inlining-c2'],
      terminos: [
        'compilacion-escalonada',
        'reemplazo-en-pila',
        'analisis-de-escape',
        'reemplazo-escalar',
        'jit-de-trazas',
      ],
      fuentes: [
        '05-2001-paleczny-vick-click-hotspot-server-compiler',
        '09-2008-kotzmann-et-al-hotspot-client-compiler-taco08',
        '09-2009-bolz-et-al-tracing-meta-level-pypy-jit',
        '09-2019-shipilev-quark-18-scalar-replacement',
      ],
      lecturas: ['09-2021-pep-0659-specializing-adaptive-interpreter'],
      hilos: ['particulas'],
    }),
    planificar({
      id: 'recolectar-basura',
      titulo: 'Saber qué memoria sigue viva',
      pregunta:
        'Si en mi programa nadie llama a free, ¿cómo sabe el recolector qué memoria puede reutilizar sin romper nada?',
      promesa:
        'Sabrás seguir a mano un conteo de referencias y un marcado con tres colores sobre el mismo grafo, decir qué deja cada uno sin liberar y por qué todo recolector real mezcla los dos.',
      bloques: ['K'],
      temas: [
        {
          id: 'lisp-1960',
          compromiso:
            'Cómo recuperaba memoria el Lisp de McCarthy en 1960: lista libre, registros base, marcado cambiando el signo y un ciclo de recuperación que tardaba varios segundos.',
        },
        {
          id: 'raices',
          compromiso:
            'Qué son las raíces (variables locales, registros, globales, referencias desde código nativo) y cuáles tiene la JVM y cuáles el intérprete del mini-lenguaje.',
        },
        {
          id: 'alcanzable-frente-a-vivo',
          compromiso:
            'Por qué el recolector considera vivo todo lo alcanzable desde las raíces aunque el programa no lo vaya a usar más, y qué memoria se queda por eso.',
        },
        {
          id: 'mutador-y-recolector',
          compromiso:
            'Qué llaman mutador los artículos de recolección (el programa, que cambia punteros) y qué tiene que saber el recolector de cada cambio.',
        },
        {
          id: 'conteo-de-referencias',
          compromiso:
            'Cómo libera memoria el conteo de referencias en cuanto un contador llega a cero, cuánto cuesta cada escritura de puntero (Ungar midió un 15 % de CPU en Smalltalk) y por qué los ciclos nunca llegan a cero.',
        },
        {
          id: 'conteo-diferido',
          compromiso:
            'Cómo el conteo diferido deja de contar las referencias desde la pila para abaratar las escrituras, y qué tiene que hacer después para no liberar nada vivo.',
        },
        {
          id: 'marcado-y-barrido',
          compromiso:
            'Cómo marca un recolector de trazado todo lo alcanzable y luego barre lo demás, paso a paso sobre un grafo pequeño.',
        },
        {
          id: 'tres-colores',
          compromiso:
            'El marcado con tres colores de Dijkstra: blanco sin visitar, gris pendiente y negro terminado, y la lista de grises como trabajo pendiente.',
        },
        {
          id: 'parar-el-mundo',
          compromiso:
            'Por qué el recolector más sencillo detiene todos los hilos del programa mientras marca, y cómo se ve esa pausa en el registro de la JVM.',
        },
        {
          id: 'dualidad-de-bacon',
          compromiso:
            'La teoría de Bacon, Cheng y Rajan: trazar recorre la materia viva y contar la muerta, y cada recolector real es una mezcla de los dos.',
        },
        {
          id: 'ciclos-en-la-practica',
          compromiso:
            'Qué pasa con un ciclo en CPython, en Rust con Rc y en C++ con shared_ptr, medido con gc.collect, valgrind y LeakSanitizer.',
        },
        {
          id: 'cuando-recolectar',
          compromiso:
            'Cuándo decide un recolector ponerse a trabajar (al agotarse la memoria, por umbral, por crecimiento) con el montón autoajustable del capítulo 26 de Nystrom como ejemplo.',
        },
        {
          id: 'escenas-del-laboratorio-7',
          compromiso:
            'Las tres primeras escenas del laboratorio 7: raíces y alcanzables, conteo frente a ciclo y marcado tricolor sobre el mismo grafo de objetos.',
        },
      ],
      prerrequisitos: ['pedir-y-devolver-memoria', 'objetos-y-valores', 'jvm'],
      dialogaCon: [
        'lisp',
        'punteros-inteligentes',
        'limites-del-recolector',
        'pyobject',
        'errores-de-memoria',
      ],
      hitos: ['ms-2004-bacon-unified-theory-gc'],
      hiperaristas: ['he-full-stack-memory-and-ownership'],
      laboratorios: ['lab07'],
      laminas: ['lam-raices-de-la-jvm', 'lam-conteo-y-trazado'],
      terminos: [
        'recoleccion-de-basura',
        'conjunto-raiz',
        'alcanzabilidad',
        'mutador',
        'conteo-de-referencias',
        'marcado-y-barrido',
        'marcado-tricolor',
        'parar-el-mundo',
        'ciclo-de-referencias',
      ],
      fuentes: [
        '05-1960-mccarthy-recursive-functions-symbolic-expressions',
        '09-1992-wilson-uniprocessor-garbage-collection-techniques',
        '09-2004-bacon-cheng-rajan-unified-theory-of-gc',
        '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc',
        '06-2021-nystrom-crafting-interpreters-26-garbage-collection',
        '09-1984-ungar-generation-scavenging',
      ],
      lecturas: [
        '09-ref-2023-the-garbage-collection-handbook-the-art-of-automatic-memory-',
        '09-ref-2001-concurrent-cycle-collection-in-reference-counted-systems-eco',
      ],
      hilos: ['mini-lenguaje'],
    }),
    planificar({
      id: 'mover-lo-vivo',
      titulo: 'Recolectores que mueven los objetos',
      pregunta:
        'Si el recolector mueve mis objetos de sitio, ¿cómo se entera el resto del programa de su nueva dirección, y por qué recorrer el mismo array puede ir diez veces más rápido después de una recolección?',
      promesa:
        'Sabrás ejecutar a mano una copia de Cheney, decir cuándo conviene barrer y cuándo copiar o compactar, y explicar por qué un recolector conservador no puede mover nada.',
      bloques: ['K'],
      temas: [
        {
          id: 'barrer-y-dejar-huecos',
          compromiso:
            'Qué hace un recolector que no mueve: barre lo muerto a listas libres por tamaños, y la fragmentación que eso deja, como la de malloc.',
        },
        {
          id: 'reserva-por-incremento',
          compromiso:
            'Por qué pedir memoria en un trozo libre contiguo es sumar a un puntero, casi como en la pila, y cómo lo reparten los TLAB de HotSpot entre hilos.',
        },
        {
          id: 'compactacion',
          compromiso:
            'Cómo una compactación desliza los objetos vivos hacia un extremo conservando su orden, en tres pasadas: calcular destinos, corregir punteros y mover.',
        },
        {
          id: 'semiespacios',
          compromiso:
            'Cómo copia un recolector de semiespacios todo lo vivo de un espacio al otro, y por qué necesita el doble de memoria.',
        },
        {
          id: 'algoritmo-de-cheney',
          compromiso:
            'El algoritmo de Cheney de 1970: el espacio de destino hace de cola de un recorrido en anchura, sin pila ni recursión, ejecutado a mano.',
        },
        {
          id: 'punteros-de-reenvio',
          compromiso:
            'Para qué deja un recolector que copia un puntero de reenvío en cada objeto que ya ha movido, y qué pasaría sin él con un objeto alcanzable por dos caminos.',
        },
        {
          id: 'coste-proporcional-a-lo-vivo',
          compromiso:
            'Por qué el trabajo de una copia depende de lo vivo y no de lo muerto, y qué significa eso para un programa que crea mucha basura de vida corta.',
        },
        {
          id: 'orden-tras-mover',
          compromiso:
            'Cómo la copia cambia el orden de los objetos al del recorrido y la compactación lo conserva, con el array barajado de Shipilev medido en esta máquina.',
        },
        {
          id: 'localidad-frente-a-espacio',
          compromiso:
            'Qué midieron Blackburn, Cheng y McKinley en 2004: con poco montón gana el marcado y barrido, con mucho gana copiar por los fallos de caché que se ahorra.',
        },
        {
          id: 'saber-que-es-un-puntero',
          compromiso:
            'Por qué un recolector que mueve necesita saber con exactitud qué palabras son punteros, y de dónde lo saca la JVM (mapas de punteros de cada marco y cada clase).',
        },
        {
          id: 'recolector-conservador',
          compromiso:
            'Cómo recolecta Boehm en C tratando como puntero toda palabra que lo parezca, por qué entonces no puede mover nada, y el entero que mantiene vivo un bloque en esta máquina.',
        },
        {
          id: 'cinta-de-baker',
          compromiso:
            'La cinta de Baker de 1992: un recolector incremental que no copia, pensado para cuando hay punteros que no se pueden trazar.',
        },
        {
          id: 'mover-y-direcciones',
          compromiso:
            'Qué ve un programa Java de un objeto que se mueve (nada: la dirección cambia y el hash de identidad no) y por qué el código nativo tiene que fijar los objetos antes de tocarlos.',
        },
      ],
      prerrequisitos: ['recolectar-basura', 'asignador-por-dentro'],
      dialogaCon: [
        'objetos-en-java',
        'datos-y-cache',
        'recoleccion-generacional',
        'cuatro-regimenes-de-memoria',
      ],
      hitos: ['ms-1988-boehm-conservative-gc'],
      laboratorios: ['lab07'],
      instrumentos: ['ins-localidad-tras-copiar'],
      laminas: ['lam-semiespacios'],
      terminos: [
        'compactacion',
        'recoleccion-por-copia',
        'reserva-por-incremento',
        'puntero-de-reenvio',
        'recolector-conservador',
        'recolector-exacto',
      ],
      fuentes: [
        '09-1992-wilson-uniprocessor-garbage-collection-techniques',
        '09-1988-boehm-weiser-gc-uncooperative-environment',
        '09-2004-blackburn-cheng-mckinley-myths-and-realities-gc-performance',
        '09-2019-shipilev-quark-11-moving-gc-locality',
        '09-2019-shipilev-quark-04-tlab-allocation',
        '09-1992-baker-the-treadmill-real-time-gc',
        '09-1995-wilson-et-al-dynamic-storage-allocation-survey',
      ],
      lecturas: ['09-ref-1970-a-nonrecursive-list-compacting-algorithm-cacm-13-11-677-678'],
    }),
    planificar({
      id: 'recoleccion-generacional',
      titulo: 'Casi todos los objetos mueren jóvenes',
      pregunta:
        'Mi programa crea millones de objetos por segundo y el recolector apenas se nota. ¿Cómo lo consigue, y qué paga en cada escritura de puntero a cambio?',
      promesa:
        'Sabrás leer el registro de una recolección joven y su tabla de edades, explicar para qué sirven la barrera de escritura y la tabla de tarjetas, y encontrar el bucle que retrasa un punto seguro.',
      bloques: ['K'],
      temas: [
        {
          id: 'hipotesis-generacional',
          compromiso:
            'Qué dice la hipótesis generacional débil, con qué datos se apoya (Ungar, la guía de HotSpot) y en qué programas deja de cumplirse.',
        },
        {
          id: 'generation-scavenging',
          compromiso:
            'El recolector de Ungar de 1984 para Smalltalk: copiar a menudo solo los objetos nuevos y promocionar los que sobreviven, con menos del 2 % de CPU.',
        },
        {
          id: 'eden-y-supervivientes',
          compromiso:
            'Cómo se organiza la generación joven de HotSpot (eden y dos espacios supervivientes) y qué pasa en una recolección menor, leída en el registro real.',
        },
        {
          id: 'edad-y-promocion',
          compromiso:
            'Cómo cuenta HotSpot la edad de cada objeto, cuándo lo promociona a la generación vieja y por qué el umbral cambia, con la tabla de edades medida.',
        },
        {
          id: 'punteros-entre-generaciones',
          compromiso:
            'Por qué recolectar solo la generación joven exige conocer todos los punteros de la vieja a la joven, y qué se perdería sin ellos.',
        },
        {
          id: 'conjunto-recordado',
          compromiso:
            'Qué guarda un conjunto recordado (en Ungar, objetos viejos que apuntan a nuevos; en G1, zonas que apuntan a la región que se va a recoger).',
        },
        {
          id: 'barrera-de-escritura',
          compromiso:
            'Qué es una barrera de escritura (código que se ejecuta en cada escritura de puntero) y por qué no hace falta en las variables locales.',
        },
        {
          id: 'tabla-de-tarjetas',
          compromiso:
            'Cómo dejó Hölzle la barrera en dos instrucciones marcando tarjetas de 2^k palabras, y qué tiene que recorrer después el recolector.',
        },
        {
          id: 'coste-de-las-barreras',
          compromiso:
            'Cuánto cuesta escribir una referencia con Epsilon, Serial, Parallel, G1, ZGC y Shenandoah, medido en esta máquina, y por qué G1 paga más.',
        },
        {
          id: 'puntos-seguros',
          compromiso:
            'Qué es un punto seguro: un lugar del código donde el hilo puede pararse y la JVM sabe dónde está cada puntero, y cómo se sondea con una página protegida.',
        },
        {
          id: 'bucles-sin-sondeo',
          compromiso:
            'Por qué un bucle contado sin sondeos retrasa a todos los hilos que esperan una recolección, con los 140 ms frente a 0,1 ms medidos con y sin sondeos.',
        },
        {
          id: 'g1-por-regiones',
          compromiso:
            'Cómo organiza G1 el montón en regiones del mismo tamaño con generaciones lógicas, elige qué regiones recoger según un objetivo de pausa y por qué pasó a ser el recolector por defecto (JEP 248).',
        },
      ],
      prerrequisitos: ['mover-lo-vivo'],
      dialogaCon: ['compilacion-jit', 'recoleccion-concurrente', 'objetos-en-java'],
      hitos: ['ms-1984-dijkstra-baker-ungar-gc-evolution'],
      laboratorios: ['lab07'],
      instrumentos: ['ins-tabla-de-edades'],
      laminas: ['lam-monton-generacional'],
      rayosx: ['rx-barrera-de-escritura'],
      terminos: [
        'hipotesis-generacional',
        'promocion',
        'conjunto-recordado',
        'barrera-de-escritura',
        'tabla-de-tarjetas',
        'punto-seguro',
      ],
      fuentes: [
        '09-1984-ungar-generation-scavenging',
        '09-1993-holzle-fast-write-barrier-generational-gc',
        '09-2026-hotspot-gc-tuning-guide-se25',
        '09-2016-oracle-obe-java-gc-basics',
        '09-2019-shipilev-quark-13-intergenerational-barriers',
        '09-2019-shipilev-quark-22-safepoint-polls',
        '09-2017-jep-248-g1-default-gc',
      ],
      lecturas: ['09-ref-2004-garbage-first-garbage-collection-ismm-2004'],
    }),
    planificar({
      id: 'recoleccion-concurrente',
      titulo: 'Recolectar sin parar el programa',
      pregunta:
        'Si el recolector trabaja mientras mi programa sigue cambiando punteros, ¿cómo evita liberar un objeto que acabo de guardar en un sitio que ya había revisado?',
      promesa:
        'Sabrás construir a mano la carrera que pierde un objeto vivo durante un marcado concurrente, explicar cómo la impide cada barrera y leer las pausas de G1, ZGC y Shenandoah en el registro de la JVM.',
      bloques: ['K'],
      temas: [
        {
          id: 'pausas-y-tamano-del-monton',
          compromiso:
            'Por qué una pausa que para el programa crece con lo vivo y con el montón, y qué objetivos de pausa se ponen G1, ZGC y Shenandoah.',
        },
        {
          id: 'incremental-concurrente-paralelo',
          compromiso:
            'Qué significan incremental (a ratos), concurrente (a la vez que el programa) y paralelo (con varios hilos del recolector), con un recolector real de cada tipo.',
        },
        {
          id: 'el-objeto-perdido',
          compromiso:
            'La carrera que pierde un objeto vivo cuando se marca a la vez que el programa: un negro que pasa a apuntar a un blanco y el camino gris que desaparece.',
        },
        {
          id: 'invariante-de-dijkstra',
          compromiso:
            'El invariante de Dijkstra y Lamport de 1975 (ninguna arista de negro a blanco) y la regla de sombrear el destino al crear una arista, con la historia de las trampas en que cayeron.',
        },
        {
          id: 'actualizacion-incremental',
          compromiso:
            'Cómo funciona una barrera de actualización incremental, que vigila el puntero nuevo, y qué tiene que repasar el recolector al final.',
        },
        {
          id: 'instantanea-al-inicio',
          compromiso:
            'Cómo funciona la instantánea al inicio, que guarda el puntero viejo antes de pisarlo, por qué conserva basura nacida durante el marcado y quién la usa (G1, Shenandoah).',
        },
        {
          id: 'barrera-de-lectura-de-baker',
          compromiso:
            'La barrera de lectura de Baker de 1978: el programa nunca ve un puntero al espacio de origen porque cada lectura lo copia o lo corrige antes.',
        },
        {
          id: 'pauseless-y-c4',
          compromiso:
            'Cómo llevaron Click, Tene y Wolf la barrera de lectura a una instrucción de procesador en 2005, y cómo C4 la llevó a x86 con generaciones en 2011.',
        },
        {
          id: 'punteros-coloreados',
          compromiso:
            'Qué guarda ZGC en los bits de una referencia y cómo cambian de una recolección a otra, leídos en crudo con Unsafe en esta máquina.',
        },
        {
          id: 'barreras-de-carga',
          compromiso:
            'Qué comprueba una barrera de carga de ZGC al leer una referencia del montón y qué hace cuando el color no es el esperado.',
        },
        {
          id: 'reubicacion-concurrente',
          compromiso:
            'Cómo mueven ZGC y Shenandoah objetos mientras el programa los usa, y por qué hace falta una tabla de reenvío fuera del objeto o un puntero dentro.',
        },
        {
          id: 'leer-el-registro',
          compromiso:
            'Qué dice cada línea del registro de G1, ZGC y Shenandoah, cuáles son pausas y cuáles no, y en qué se nota que el recolector no ha llegado a tiempo.',
        },
        {
          id: 'generaciones-en-zgc',
          compromiso:
            'Por qué ZGC añadió generaciones en JDK 21 (JEP 439), pasó a usarlas por defecto (JEP 474) y quitó el modo sin generaciones (JEP 490), y qué hace Shenandoah (JEP 404).',
        },
        {
          id: 'lo-que-cuesta-la-baja-latencia',
          compromiso:
            'Qué se paga por pausas de microsegundos: barreras en cada acceso, CPU de los hilos del recolector y más memoria, con las cifras de JEP 333 y las medidas aquí.',
        },
      ],
      prerrequisitos: ['recoleccion-generacional', 'hilos'],
      dialogaCon: [
        'ocurre-antes',
        'sin-cerrojos',
        'reciclar-memoria-compartida',
        'cuatro-regimenes-de-memoria',
      ],
      hitos: ['ms-2005-click-tene-pauseless-c4-gc', 'ms-2023-zgc-valhalla-modern-jvm'],
      laboratorios: ['lab07'],
      laminas: ['lam-invariante-tricolor'],
      rayosx: [],
      terminos: [
        'recoleccion-concurrente',
        'barrera-de-lectura',
        'actualizacion-incremental',
        'instantanea-al-inicio',
        'puntero-coloreado',
      ],
      fuentes: [
        '09-1975-dijkstra-et-al-ewd520-on-the-fly-gc',
        '09-1978-baker-list-processing-in-real-time',
        '09-2005-click-tene-wolf-the-pauseless-gc-algorithm',
        '09-2011-tene-iyengar-wolf-c4-continuously-concurrent-compacting-collecto',
        '09-2018-jep-333-zgc-experimental',
        '09-2023-jep-439-generational-zgc',
        '09-2025-jep-450-compact-object-headers-exp',
        '09-2026-hotspot-gc-tuning-guide-se25',
        '09-2019-jep-189-shenandoah-experimental',
        '09-1992-wilson-uniprocessor-garbage-collection-techniques',
        '09-2024-jep-474-zgc-generational-default',
        '09-2025-jep-490-zgc-remove-nongenerational',
        '09-2025-jep-404-generational-shenandoah',
      ],
      lecturas: [
        '09-2020-jep-377-zgc-production',
        '09-2020-jep-379-shenandoah-production',
        '09-2024-yang-temperature-aware-gc-thesis-with-zgc',
        '09-ref-2016-shenandoah-an-open-source-concurrent-compacting-garbage-coll',
        '09-ref-2022-deep-dive-into-zgc-a-modern-garbage-collector-in-openjdk-acm',
      ],
    }),
    planificar({
      id: 'limites-del-recolector',
      titulo: 'Lo que el recolector no hace',
      pregunta:
        'Tengo recolector de basura y aun así mi programa se queda sin memoria o sin descriptores de archivo. ¿Qué está pasando?',
      promesa:
        'Sabrás encontrar fugas lógicas, decir cuándo cierra el recolector un recurso (casi nunca a tiempo), elegir entre referencias blandas, débiles y fantasma, y escribir un recolector de marcado y barrido para el mini-lenguaje.',
      bloques: ['K'],
      temas: [
        {
          id: 'alcanzable-pero-inutil',
          compromiso:
            'Qué es una fuga lógica: memoria alcanzable que el programa ya no va a usar, con la caché que nunca suelta y el OutOfMemoryError medido.',
        },
        {
          id: 'recursos-que-no-son-memoria',
          compromiso:
            'Por qué el recolector no sirve para cerrar archivos, sockets o cerrojos: se activa por falta de memoria y no por falta de descriptores, con el programa que falla en la apertura 253.',
        },
        {
          id: 'conteo-y-recursos',
          compromiso:
            'Por qué el mismo programa no falla en CPython (el conteo cierra cada archivo al soltarlo) y qué avisa -X dev con ResourceWarning.',
        },
        {
          id: 'cerrar-con-bloques',
          compromiso:
            'Cómo dan vida delimitada a un recurso try-with-resources, with y RAII, y por qué el Arena de JEP 454 lo aplica a la memoria fuera del montón.',
        },
        {
          id: 'finalizacion',
          compromiso:
            'Qué es un finalizador, cuándo se ejecuta, cómo puede resucitar su objeto y por qué Java lo declaró obsoleto en JEP 421.',
        },
        {
          id: 'cleaner',
          compromiso:
            'Qué cambia Cleaner respecto a finalize (registro explícito, sin acceso al objeto) y qué sigue sin garantizar.',
        },
        {
          id: 'destructores-frente-a-finalizadores',
          compromiso:
            'La comparación de Boehm de 2003: un destructor de C++ se ejecuta en un punto concreto del programa y un finalizador cuando quiere el recolector, en otro hilo.',
        },
        {
          id: 'fuerza-de-las-referencias',
          compromiso:
            'Qué es alcanzable fuerte, blando, débil y fantasma según java.lang.ref, y qué hace el recolector con cada referencia.',
        },
        {
          id: 'caches-con-referencias-debiles',
          compromiso:
            'Cuándo sirve un WeakHashMap o un WeakValueDictionary, y por qué un valor que apunta a su clave impide soltar la entrada, medido.',
        },
        {
          id: 'alcanzabilidad-hasta-el-ultimo-uso',
          compromiso:
            'Por qué en Java una variable local deja de mantener vivo su objeto tras su último uso y no al final del bloque, según el quark 8 de Shipilev.',
        },
        {
          id: 'finalizar-ciclos-en-python',
          compromiso:
            'Cómo finaliza CPython objetos que forman ciclos desde PEP 442 y qué papel tiene el recolector de ciclos (desarrollado en pyobject).',
        },
        {
          id: 'mini-recolector',
          compromiso:
            'Un recolector de marcado y barrido para el mini-lenguaje: raíces, lista de grises, barrido y tabla débil de cadenas internadas, siguiendo a Nystrom.',
        },
        {
          id: 'probar-un-recolector',
          compromiso:
            'Cómo se buscan los errores de un recolector: recolectar en cada asignación de memoria para que un puntero olvidado falle enseguida, como en el modo de estrés de Nystrom.',
        },
      ],
      prerrequisitos: ['recolectar-basura', 'raii'],
      dialogaCon: ['punteros-inteligentes', 'pyobject', 'clausuras', 'interprete'],
      mitos: [9],
      laboratorios: ['lab07'],
      instrumentos: ['ins-mini-recolector'],
      laminas: ['lam-fuerza-de-las-referencias'],
      terminos: [
        'fuga-logica',
        'finalizador',
        'resurreccion-de-objeto',
        'referencia-debil',
        'referencia-blanda',
        'referencia-fantasma',
      ],
      fuentes: [
        '09-2026-java-lang-ref-package-javadoc',
        '09-2022-jep-421-deprecate-finalization',
        '09-2003-boehm-destructors-finalizers-and-synchronization-slides',
        '09-2020-shipilev-quark-08-local-var-reachability',
        '09-2024-jep-454-foreign-function-memory-api',
        '06-2021-nystrom-crafting-interpreters-26-garbage-collection',
        '08-guide-2026-python-datamodel',
        '09-2013-pep-0442-safe-object-finalization',
        '09-2026-python-library-weakref',
        '09-2026-hotspot-gc-tuning-guide-se25',
        '09-2026-jls27',
        '03-libro-2010-tlpi-04',
      ],
      hilos: ['mini-lenguaje'],
    }),
    planificar({
      id: 'nombres-en-python',
      titulo: 'En Python las variables son nombres',
      pregunta:
        'Hago b = a, cambio b y también cambia a. Pero si hago lo mismo con un número, no. ¿Qué es entonces una variable en Python?',
      promesa:
        'Sabrás dibujar los nombres y objetos de cualquier fragmento de Python, predecir cuándo un cambio se ve desde otro nombre y separar lo que promete el lenguaje de lo que hace CPython.',
      bloques: ['K'],
      temas: [
        {
          id: 'nombres-que-se-ligan',
          compromiso:
            'Qué hace asignar un valor en Python (ligar un nombre a un objeto) y qué otras construcciones ligan nombres: parámetros, def, class, for, import, with.',
        },
        {
          id: 'identidad-tipo-valor',
          compromiso:
            'Las tres cosas que tiene todo objeto según la referencia de Python (identidad, tipo y valor), y qué comparan is e ==.',
        },
        {
          id: 'mutables-e-inmutables',
          compromiso:
            'Qué objetos pueden cambiar y cuáles no, y por qué x += 1 con un entero liga el nombre a otro objeto mientras que con una lista cambia la misma.',
        },
        {
          id: 'alias',
          compromiso:
            'Qué es un alias (dos nombres para el mismo objeto), cómo se detecta con is e id, y cuándo es lo que se quería.',
        },
        {
          id: 'llamar-a-una-funcion',
          compromiso:
            'Qué pasa con los argumentos al llamar: cada parámetro es un nombre nuevo ligado al mismo objeto, así que la función puede cambiar el objeto pero no el nombre de quien llama.',
        },
        {
          id: 'argumentos-por-defecto',
          compromiso:
            'Por qué un argumento por defecto mutable se comparte entre llamadas: se evalúa una vez, al ejecutar el def.',
        },
        {
          id: 'contenedores-y-referencias',
          compromiso:
            'Qué guarda de verdad una lista, una tupla o un diccionario (referencias), y por qué [[]] * 3 da tres veces la misma lista.',
        },
        {
          id: 'copias',
          compromiso:
            'La diferencia entre copiar el contenedor y copiar también lo de dentro (copy y deepcopy), y cuándo hace falta cada una.',
        },
        {
          id: 'hashable',
          compromiso:
            'Qué exige Python a una clave de diccionario (un hash que no cambia y que encaje con ==) y por qué una tupla con una lista dentro no vale.',
        },
        {
          id: 'protocolo-de-iteracion',
          compromiso:
            'Cómo funciona un for por dentro (iter, next y StopIteration) y por qué un iterador solo se puede recorrer una vez.',
        },
        {
          id: 'lenguaje-frente-a-cpython',
          compromiso:
            'Qué es del lenguaje y qué de CPython: que id sea una dirección, que los enteros pequeños se compartan y que la memoria se libere al momento.',
        },
        {
          id: 'variables-en-c-java-y-python',
          compromiso:
            'El mismo operador = en C (copiar bytes), en Java (copiar un valor o una referencia) y en Python (ligar un nombre), con un dibujo de cada uno.',
        },
      ],
      prerrequisitos: ['objetos-y-valores', 'objetos-en-java'],
      dialogaCon: ['pyobject', 'inmutabilidad', 'clausuras', 'referencias'],
      seccionesOrigen: [41],
      instrumentos: ['ins-nombres-y-objetos'],
      laminas: ['lam-tres-modelos-de-variable'],
      rayosx: ['rx-ligadura-con-dis'],
      terminos: ['ligadura-de-nombre', 'objeto-hashable', 'protocolo-de-iteracion'],
      fuentes: [
        '09-2026-python-executionmodel',
        '08-guide-2026-python-datamodel',
        '09-2026-python-glossary',
        '09-2026-python-library-stdtypes',
        '09-2015-downey-think-python-2nd-edition',
      ],
      lecturas: ['09-ref-2022-fluent-python-2nd-edition'],
    }),
    planificar({
      id: 'pyobject',
      titulo: 'En CPython todo es un PyObject',
      pregunta:
        '¿Cuánto ocupa de verdad un entero en Python, qué pasa en memoria cuando escribo x = y, y quién libera un objeto que ya no uso?',
      promesa:
        'Sabrás leer la cabecera de un objeto de CPython con ctypes, seguir su contador de referencias, aplicar a mano el algoritmo que encuentra ciclos y explicar por qué hay objetos inmortales.',
      bloques: ['K'],
      temas: [
        {
          id: 'cabecera-comun',
          compromiso:
            'Qué tienen en común todos los objetos de CPython, la estructura PyObject (ob_refcnt y ob_type, 16 bytes), y cómo se leen en la máquina con ctypes a partir de id.',
        },
        {
          id: 'tipos-como-objetos',
          compromiso:
            'Por qué el tipo de un objeto es otro objeto (un PyTypeObject con punteros a las funciones de cada operación) y cómo decide qué hace len o + con él.',
        },
        {
          id: 'tamanos-reales',
          compromiso:
            'Cuánto ocupan un entero, un float, una cadena, una tupla, una lista y un diccionario según getsizeof, y qué cuenta y qué no cuenta esa cifra.',
        },
        {
          id: 'contar-referencias',
          compromiso:
            'Cuándo sube y baja ob_refcnt (asignar, pasar, guardar en un contenedor, salir de una función) y qué hace CPython cuando llega a cero.',
        },
        {
          id: 'referencias-propias-y-prestadas',
          compromiso:
            'Qué distingue la C API entre una referencia propia y una prestada, y el error que se comete al olvidar un Py_INCREF o un Py_DECREF.',
        },
        {
          id: 'objetos-inmortales',
          compromiso:
            'Por qué contar referencias escribe en objetos que no cambian (PEP 683) y cómo los hace inmortales CPython con un contador fijo de 3 << 30.',
        },
        {
          id: 'enteros-y-cadenas-compartidos',
          compromiso:
            'Qué objetos comparte CPython de antemano (enteros pequeños, cadenas de un carácter, cadenas internadas) y por qué is da True con ellos por casualidad.',
        },
        {
          id: 'quien-entra-en-el-recolector',
          compromiso:
            'Qué objetos sigue el recolector de ciclos (los contenedores con tp_traverse) y cuáles no, comprobado con gc.is_tracked.',
        },
        {
          id: 'cabecera-del-recolector',
          compromiso:
            'Dónde guarda CPython los datos del recolector: una PyGC_Head de dos punteros colocada delante del objeto.',
        },
        {
          id: 'encontrar-ciclos',
          compromiso:
            'El algoritmo de CPython para encontrar ciclos: copiar cada contador, restarle las referencias internas y separar lo que queda a cero, aplicado a mano.',
        },
        {
          id: 'cuando-recolecta-cpython',
          compromiso:
            'Cuándo se pone en marcha el recolector de ciclos (umbrales de gc) y qué se observa en 3.14 con gc.callbacks.',
        },
        {
          id: 'pymalloc',
          compromiso:
            'Cómo asigna memoria CPython para los objetos de hasta 512 bytes con pymalloc, en arenas de 1 MiB, y por qué la memoria no siempre vuelve al sistema al liberar.',
        },
        {
          id: 'cabecera-sin-gil',
          compromiso:
            'Cómo cambia la cabecera en la compilación sin GIL (hilo dueño, contador local y compartido) y qué es el conteo sesgado de referencias.',
        },
        {
          id: 'recuperacion-por-estado-quiescente',
          compromiso:
            'Por qué la versión sin GIL no puede liberar al momento memoria que otro hilo podría estar leyendo, y cómo espera con QSBR a que todos los hilos pasen por un estado de reposo. Las técnicas generales (épocas, RCU, punteros de peligro) son de reciclar-memoria-compartida.',
        },
      ],
      prerrequisitos: ['nombres-en-python', 'recolectar-basura'],
      dialogaCon: [
        'punteros-inteligentes',
        'cpython-en-marcha',
        'limites-del-recolector',
        'reciclar-memoria-compartida',
      ],
      hitos: ['ms-2023-cpython-refcount-qsbr-nogil'],
      instrumentos: ['ins-conteo-y-ciclos'],
      laminas: ['lam-cabecera-pyobject'],
      rayosx: ['rx-contar-una-referencia'],
      terminos: ['objeto-inmortal', 'recolector-de-ciclos', 'conteo-sesgado'],
      fuentes: [
        '09-2026-cpython-include-object',
        '09-2026-cpython-include-refcount',
        '09-2022-pep-0683-immortal-objects',
        '09-2026-cpython-garbage-collector',
        '09-2026-python-library-gc',
        '09-2026-python-capi-memory',
        '09-2026-python-capi-refcounting',
        '09-2010-pep-0393-flexible-string-repr',
        '09-2026-cpython-string-interning',
        '09-2026-cpython-objects-object',
      ],
      lecturas: [
        '09-2026-python-capi-gcsupport',
        '09-2026-python-capi-structures',
        '09-2026-cpython-python-gc',
        '09-2013-pep-0442-safe-object-finalization',
        '09-2026-cpython-qsbr',
      ],
    }),
    planificar({
      id: 'cpython-en-marcha',
      titulo: 'Cómo ejecuta CPython tu programa',
      pregunta:
        '¿Qué hace CPython con mi archivo .py antes de ejecutarlo, por qué el mismo bucle va más rápido después de unas vueltas, y por qué cuatro hilos no suman más que uno?',
      promesa:
        'Sabrás leer el bytecode de una función con dis, ver cómo se especializa mientras se ejecuta, explicar dónde viven los marcos y qué hace el GIL, y qué cambia en la versión sin GIL.',
      bloques: ['K'],
      temas: [
        {
          id: 'de-texto-a-bytecode',
          compromiso:
            'Las etapas del compilador de CPython (árbol sintáctico, secuencia de instrucciones, grafo de control y bytecode) con lo que produce cada una para una función pequeña.',
        },
        {
          id: 'objetos-de-codigo',
          compromiso:
            'Qué guarda un objeto de código (bytecode, constantes, nombres, variables locales y libres) y por qué su bytecode ya no es un bytes que no cambia.',
        },
        {
          id: 'bucle-del-interprete',
          compromiso:
            'Cómo ejecuta el intérprete una instrucción tras otra con una pila de evaluación, siguiendo a mano una función de cinco instrucciones.',
        },
        {
          id: 'especializacion-adaptativa',
          compromiso:
            'Cómo se especializa una instrucción según los tipos que ve (PEP 659), con BINARY_OP pasando a BINARY_OP_ADD_INT y luego a BINARY_OP_ADD_FLOAT en esta máquina.',
        },
        {
          id: 'caches-en-linea',
          compromiso:
            'Dónde guarda CPython lo que aprende de cada instrucción: entradas de caché dentro del propio array de bytecode.',
        },
        {
          id: 'marcos-de-cpython',
          compromiso:
            'Dónde viven los marcos de CPython (seguidos en una pila por hilo, fuera de la pila de C) y por qué los de generadores van dentro de su objeto.',
        },
        {
          id: 'referencias-etiquetadas',
          compromiso:
            'Qué es un _PyStackRef: un valor etiquetado de la pila de evaluación que puede ser prestado o un entero pequeño sin asignación de memoria en el montón, y qué hace LOAD_FAST_BORROW.',
        },
        {
          id: 'el-gil',
          compromiso:
            'Qué protege el GIL y qué no: el mismo cálculo tarda lo mismo con uno que con cuatro hilos, y aun así un saldo comprobado y restado en dos pasos se queda negativo.',
        },
        {
          id: 'hilos-para-esperar',
          compromiso:
            'Por qué los hilos de Python sí sirven para esperar a la red o al disco: el GIL se suelta al bloquear.',
        },
        {
          id: 'python-sin-gil',
          compromiso:
            'Qué cambia en la compilación sin GIL de PEP 703 (cabecera, conteo sesgado, mimalloc, cerrojos por objeto) y lo que cuesta en un hilo según la documentación.',
        },
        {
          id: 'fases-de-pep-779',
          compromiso:
            'En qué fase está la versión sin GIL según PEP 779 y qué condiciones se pusieron para que deje de ser experimental.',
        },
        {
          id: 'jit-de-cpython',
          compromiso:
            'Qué es el JIT experimental de CPython 3.14, cómo se activa con PYTHON_JIT y por qué hay que medirlo antes de esperar nada.',
        },
        {
          id: 'cpython-frente-a-la-jvm',
          compromiso:
            'La misma idea de especializar con lo observado en CPython (sin generar código máquina) y en HotSpot (generándolo), y lo que gana y paga cada una.',
        },
      ],
      prerrequisitos: ['pyobject', 'interprete', 'compilacion-jit'],
      dialogaCon: ['jvm', 'corutinas', 'hilos-en-rust', 'maquina-virtual'],
      hitos: ['ms-2026-python-314-capi-internals-transparency'],
      instrumentos: ['ins-bytecode-que-se-especializa'],
      laminas: ['lam-de-texto-a-bytecode', 'lam-marcos-en-la-pila-por-hilo'],
      rayosx: ['rx-mitad-en-bytecode'],
      terminos: ['objeto-de-codigo', 'especializacion-adaptativa', 'gil'],
      fuentes: [
        '09-2026-cpython-compiler',
        '09-2026-cpython-code-objects',
        '09-2026-cpython-interpreter',
        '09-2026-cpython-frames',
        '09-2026-cpython-stackrefs',
        '09-2021-pep-0659-specializing-adaptive-interpreter',
        '09-2023-pep-0703-making-gil-optional',
        '09-2025-pep-0779-free-threaded-supported',
        '09-2026-python-howto-free-threading',
        'python-2026-import-3-14-4',
      ],
      lecturas: [
        '09-2026-cpython-qsbr',
        '09-2026-cpython-generators',
        '09-2009-bolz-et-al-tracing-meta-level-pypy-jit',
      ],
    }),
    planificar({
      id: 'propiedad-en-rust',
      titulo: 'En Rust cada valor tiene un dueño',
      pregunta:
        'Rust no tiene recolector y yo no escribo free. Entonces, ¿quién libera la memoria de mi programa, y en qué momento exacto?',
      promesa:
        'Sabrás decir en cada línea de un programa Rust quién es dueño de cada valor y cuándo se destruye, explicar qué cambia respecto a mover en C++ y por qué no ejecutar un destructor es seguro en Rust.',
      bloques: ['K'],
      temas: [
        {
          id: 'tres-reglas',
          compromiso:
            'Las tres reglas de la propiedad (un dueño por valor, solo uno a la vez, se destruye al salir de ámbito) aplicadas a un String y a un Vec.',
        },
        {
          id: 'de-wadler-a-cyclone',
          compromiso:
            'De dónde viene la idea: los tipos lineales de Wadler en 1990, las variables de un solo uso de Baker en 1995 y las regiones de Cyclone en 2002.',
        },
        {
          id: 'lineal-frente-a-afin',
          compromiso:
            'Por qué Rust usa tipos afines (como mucho un uso) y no lineales (exactamente uno), y qué permite y qué deja sin garantizar esa elección.',
        },
        {
          id: 'movimiento-destructivo',
          compromiso:
            'Qué hace let b = a con un valor que no es Copy: copia sus bytes, inutiliza a y no destruye nada, con el error E0382 al usar a.',
        },
        {
          id: 'mover-en-cpp-y-en-rust',
          compromiso:
            'La diferencia con std::move de C++, donde el objeto movido sigue vivo y su destructor se ejecuta: dos destructores frente a un drop, medido.',
        },
        {
          id: 'copy-y-clone',
          compromiso:
            'Qué tipos se copian solos (Copy), cuáles hay que clonar a mano (Clone) y por qué un tipo no puede ser Copy y tener Drop a la vez.',
        },
        {
          id: 'orden-de-destruccion',
          compromiso:
            'En qué orden destruye Rust las variables de un bloque y los campos de un struct, comprobado imprimiendo desde Drop.',
        },
        {
          id: 'banderas-de-drop',
          compromiso:
            'Cómo sabe el compilador si destruir un valor que se movió solo en una rama: una bandera booleana que se ve en el MIR.',
        },
        {
          id: 'box-y-memoria-dinamica',
          compromiso:
            'Qué es Box<T> (un dueño de memoria dinámica que ocupa un puntero) y por qué Option<Box<T>> ocupa lo mismo.',
        },
        {
          id: 'propiedad-al-llamar',
          compromiso:
            'Qué pasa con la propiedad al pasar un valor a una función y al devolverlo, y por qué eso lleva a querer prestar.',
        },
        {
          id: 'olvidar-es-seguro',
          compromiso:
            'Por qué mem::forget y Box::leak son seguros desde RFC 1066, la historia de thread::scoped que lo provocó y la fuga que mide valgrind.',
        },
        {
          id: 'propiedad-y-raii',
          compromiso:
            'Qué comparte la propiedad de Rust con RAII de C++ (destruir al salir de ámbito) y qué añade (no poder usar lo movido, comprobado al compilar).',
        },
      ],
      prerrequisitos: ['raii', 'mover', 'recolectar-basura'],
      dialogaCon: ['teoria-de-tipos', 'prestamos', 'cuatro-regimenes-de-memoria', 'punteros-inteligentes'],
      hitos: ['ms-2002-linear-affine-types-cyclone'],
      hiperaristas: ['he-full-stack-memory-and-ownership'],
      instrumentos: ['ins-dueno-y-movimientos'],
      laminas: ['lam-mover-en-cpp-y-en-rust'],
      rayosx: ['rx-banderas-de-drop'],
      terminos: ['propietario', 'movimiento-destructivo', 'bandera-de-drop'],
      fuentes: [
        '10-2026-the-rust-programming-language-print',
        '10-1990-wadler-linear-types-can-change-the-world',
        '10-1995-baker-use-once-variables-and-linear-objects',
        '10-2002-grossman-et-al-region-based-memory-management-in-cyclone',
        '10-2026-rustonomicon-print',
        '10-2026-rust-std-mem-forget',
        '10-2015-rfc-1066-safe-mem-forget',
        '10-2026-rust-std-drop',
      ],
      lecturas: [
        '10-2026-rust-std-boxed',
        '10-2026-rust-by-example-print',
        '10-ref-1998-ownership-types-for-flexible-alias-protection-oopsla-1998',
        '10-ref-2014-the-rust-language-acm-sigada-hilt-14-pp',
        '10-ref-2021-programming-rust-fast-safe-systems-development-2nd-edition',
      ],
    }),
    planificar({
      id: 'prestamos',
      titulo: 'Prestar un valor sin entregarlo',
      pregunta:
        '¿Por qué Rust no me deja hacer push en un vector mientras tengo una referencia a uno de sus elementos, si en C++ compila sin quejarse?',
      promesa:
        'Sabrás leer los errores del comprobador de préstamos, decir dónde empieza y dónde acaba cada préstamo, y explicar qué cambiaron NLL, los préstamos en dos fases y Polonius.',
      bloques: ['K'],
      temas: [
        {
          id: 'prestar-en-vez-de-mover',
          compromiso: 'Por qué existen las referencias & y &mut: usar un valor sin quitárselo a su dueño.',
        },
        {
          id: 'reglas-de-los-prestamos',
          compromiso:
            'Las dos reglas: varios préstamos compartidos o uno mutable, y ninguna referencia que viva más que su valor, con el error que da romper cada una.',
        },
        {
          id: 'aliasing-xor-mutabilidad',
          compromiso:
            'Qué problemas quita la primera regla: iteradores invalidados, referencias a un buffer que se ha movido y carreras de datos, con el ejemplo de C++ que compila y falla.',
        },
        {
          id: 'referencias-colgantes',
          compromiso:
            'Cómo impide la segunda regla devolver una referencia a una variable local (E0597, E0106).',
        },
        {
          id: 'leer-errores-del-comprobador',
          compromiso:
            'Cómo leer un mensaje de error de préstamos: dónde se crea el préstamo, dónde se usa y dónde choca, con E0502, E0499 y E0505.',
        },
        {
          id: 'prestamos-sobre-el-mir',
          compromiso:
            'Por qué el comprobador trabaja sobre el MIR y no sobre el código fuente, y qué comprueba según la guía de rustc.',
        },
        {
          id: 'tiempos-de-vida-no-lexicos',
          compromiso:
            'Qué cambió RFC 2094 en 2018: un préstamo dura hasta su último uso en el grafo de control y no hasta el final del bloque.',
        },
        {
          id: 'prestamos-en-dos-fases',
          compromiso:
            'Por qué compila vec.push(vec.len()): el préstamo mutable se reserva primero y se activa después (RFC 2025), y por qué no vale con una referencia explícita.',
        },
        {
          id: 'lo-que-nll-rechaza',
          compromiso:
            'El caso que NLL rechaza aunque es correcto (devolver una referencia desde una rama, el «problem case #3») y cómo se rodea en Rust estable.',
        },
        {
          id: 'polonius',
          compromiso:
            'La formulación de Matsakis de 2018, donde una región es un conjunto de préstamos, y Polonius aceptando en esta máquina el caso que NLL rechaza.',
        },
        {
          id: 'prestamos-y-rendimiento',
          compromiso:
            'Por qué las reglas de préstamo dejan al compilador suponer que dos &mut no se solapan, y qué optimizaciones permite eso.',
        },
        {
          id: 'escenas-de-prestamos',
          compromiso:
            'Las tres escenas del laboratorio 7 sobre préstamos: el préstamo colgante, aliasing o mutación y el préstamo que acaba en su último uso.',
        },
      ],
      prerrequisitos: ['propiedad-en-rust', 'referencias'],
      dialogaCon: ['errores-de-memoria', 'lifetimes', 'mutabilidad-interior', 'tipo-efectivo-y-aliasing'],
      hitos: ['ms-2015-rust-ownership-borrow-checker'],
      seccionesOrigen: [10],
      laboratorios: ['lab07'],
      instrumentos: ['ins-vida-de-un-prestamo'],
      laminas: ['lam-reglas-de-los-prestamos'],
      terminos: [
        'prestamo',
        'comprobador-de-prestamos',
        'aliasing-xor-mutabilidad',
        'tiempo-de-vida-no-lexico',
        'prestamo-en-dos-fases',
        'mir',
      ],
      fuentes: [
        '10-2026-the-rust-programming-language-print',
        '10-2017-rfc-2094-nll',
        '10-2017-rfc-2025-nested-method-calls',
        '10-2018-matsakis-alias-based-formulation-borrow-checker',
        '10-2026-polonius-book-print',
        '10-2026-rustc-dev-guide-print',
      ],
      lecturas: ['10-ref-2022-rust-for-rustaceans-idiomatic-programming-for-experienced-de'],
    }),
    planificar({
      id: 'lifetimes',
      titulo: 'Cuánto dura un préstamo',
      pregunta:
        "¿Qué significa de verdad el 'a de una firma de Rust, por qué casi nunca hay que escribirlo y por qué cuando lo escribo el error a veces empeora?",
      promesa:
        'Sabrás leer cualquier firma con tiempos de vida, aplicar a mano las reglas de elisión, decir qué relación entre regiones exige un programa y por qué un tipo es covariante o invariante.',
      bloques: ['K'],
      temas: [
        {
          id: 'que-es-un-tiempo-de-vida',
          compromiso:
            'Qué es un tiempo de vida: el nombre de una parte del programa durante la que una referencia debe ser válida, que no cambia cuándo se libera nada.',
        },
        {
          id: 'tiempos-de-vida-en-firmas',
          compromiso:
            'Para qué hacen falta en las firmas: decir de qué argumento sale la referencia que se devuelve, con el E0106 de una función que recibe dos &str.',
        },
        {
          id: 'reglas-de-elision',
          compromiso:
            'Las reglas de elisión de RFC 141 y por qué evitan escribir tiempos de vida en la mayoría de las firmas (un 87 % según su repaso de la biblioteca estándar).',
        },
        {
          id: 'static',
          compromiso:
            "Qué significan &'static y T: 'static, y por qué un String propio cumple T: 'static aunque se destruya enseguida.",
        },
        {
          id: 'relaciones-entre-regiones',
          compromiso:
            "Cómo se leen 'a: 'b y T: 'a, y qué relaciones tiene que deducir el compilador en una función con dos referencias.",
        },
        {
          id: 'subtipado-y-varianza',
          compromiso:
            "Por qué &'static str sirve donde se pide &'a str, qué es covariante, contravariante e invariante, y por qué &mut T es invariante en T.",
        },
        {
          id: 'phantom-data',
          compromiso:
            'Para qué sirve PhantomData: declarar la varianza y la propiedad de un tipo que solo guarda un puntero crudo al dato (presentado aquí en lo imprescindible y desarrollado en unsafe-rust, RFC 738).',
        },
        {
          id: 'represtamos',
          compromiso:
            'Qué es un represtamo implícito (&mut *r) y por qué se puede pasar la misma &mut a dos llamadas pero no moverla y seguir usándola.',
        },
        {
          id: 'limites-de-orden-superior',
          compromiso: "Qué es un límite for<'a> y por qué aparece con las clausuras que reciben referencias.",
        },
        {
          id: 'comprobacion-de-drop',
          compromiso:
            'Por qué un destructor genérico puede leer datos ya destruidos, cómo lo impide la comprobación de drop (RFC 769 y 1238) y la historia del atributo «largo y feo».',
        },
        {
          id: 'regiones-del-ml-kit',
          compromiso:
            'Las regiones de Tofte y Talpin en el ML Kit (una pila de regiones que el compilador asigna y libera enteras) comparadas con los tiempos de vida, que no deciden dónde se guarda nada.',
        },
      ],
      prerrequisitos: ['prestamos', 'teoria-de-tipos'],
      dialogaCon: ['ambito-y-vida', 'rasgos-en-rust', 'unsafe-rust', 'arenas-pools-y-slabs'],
      instrumentos: ['ins-regiones-de-vida'],
      laminas: ['lam-varianza', 'lam-pila-de-regiones'],
      terminos: [
        'tiempo-de-vida',
        'elision-de-tiempos-de-vida',
        'represtamo',
        'comprobacion-de-drop',
        'limite-de-orden-superior',
      ],
      fuentes: [
        '10-2014-rfc-0141-lifetime-elision',
        '10-2014-rfc-0738-variance',
        '10-2013-rfc-0769-sound-generic-drop',
        '10-2015-rfc-1238-nonparametric-dropck',
        '10-2026-rustonomicon-print',
        '10-2026-the-rust-reference-print',
        '10-2025-tofte-birkedal-elsman-hallenberg-programming-with-regions-mlkit',
      ],
      lecturas: ['10-ref-1997-region-based-memory-management-information-and-computation-1'],
    }),
    planificar({
      id: 'rasgos-en-rust',
      titulo: 'Rasgos y genéricos en Rust',
      pregunta:
        'Si escribo una función genérica en Rust, ¿el compilador genera una copia para cada tipo como en C++, o pasa por una tabla como en Java? ¿Y puedo elegir?',
      promesa:
        'Sabrás decidir entre genéricos y objetos rasgo midiendo lo que cuesta cada uno, leer las reglas de coherencia y compatibilidad con dyn, propagar errores con Result y ?, y usar el sistema de tipos para que un protocolo mal usado no compile.',
      bloques: ['K'],
      temas: [
        {
          id: 'rasgos',
          compromiso:
            'Qué es un rasgo (un conjunto de métodos y tipos asociados que un tipo implementa) y en qué se parece y se diferencia de una interfaz de Java o un concepto de C++.',
        },
        {
          id: 'genericos-con-limites',
          compromiso:
            'Cómo se escribe una función genérica con límites de rasgo (T: Forma, where) y qué comprueba el compilador antes de generar código.',
        },
        {
          id: 'una-copia-por-tipo',
          compromiso:
            'Cómo genera rustc una copia de cada función genérica por tipo, vista con nm en esta máquina, y lo que cuesta en tamaño de binario y tiempo de compilación.',
        },
        {
          id: 'objetos-rasgo',
          compromiso:
            'Qué es un &dyn Rasgo: un puntero al dato y otro a una tabla de funciones, 16 bytes, y qué cuesta llamar a través de él.',
        },
        {
          id: 'compatibilidad-con-dyn',
          compromiso:
            'Qué rasgos pueden usarse como objeto según la Reference y por qué uno con métodos genéricos o que devuelven Self no puede (E0038).',
        },
        {
          id: 'regla-del-huerfano',
          compromiso:
            'Por qué no se puede implementar un rasgo ajeno para un tipo ajeno (E0117) y qué evita: dos bibliotecas con implementaciones que chocan. Cómo se sortea envolviendo el tipo ajeno en una estructura propia de un solo campo, que ocupa lo mismo; el patrón del tipo nuevo completo es de idiomas-de-cpp-y-rust.',
        },
        {
          id: 'tipos-asociados',
          compromiso:
            'Para qué sirven los tipos asociados (Iterator::Item) frente a un parámetro de tipo, y qué añaden los tipos asociados genéricos de RFC 1598.',
        },
        {
          id: 'genericos-sobre-constantes',
          compromiso:
            'Qué permiten los genéricos sobre constantes de RFC 2000: código que vale para arrays de cualquier tamaño sin perder el tamaño en el tipo.',
        },
        {
          id: 'estado-de-tipo',
          compromiso:
            'Cómo se guarda el estado de un protocolo en el tipo (Archivo<Cerrado>, Archivo<Abierto>) para que llamar en mal momento no compile, y por qué eso exige controlar los alias del objeto: Aldrich lo hacía en 2009 con permisos y Rust lo hace con métodos que consumen self. El idioma con tipos de tamaño cero es de idiomas-de-cpp-y-rust.',
        },
        {
          id: 'tipos-avanzados-y-personas',
          compromiso:
            'Qué encontraron Coblenz y otros en 2020 al estudiar si la propiedad y el estado de tipo se pueden usar en la práctica.',
        },
        {
          id: 'rasgos-de-la-biblioteca-estandar',
          compromiso:
            'Qué rasgos de la biblioteca estándar implementa casi cualquier tipo (Debug, PartialEq y Eq, PartialOrd y Ord, Hash, Default, From) y cuáles genera #[derive] campo a campo, junto a lo que hace lo mismo en C++ (constructor de copia, operator==, una especialización de std::hash), según el Item 10 de Effective Rust y las C++ Annotations de Brokken.',
        },
        {
          id: 'errores-con-result',
          compromiso:
            'Cómo devuelve un error una función de Rust con Result<T, E> y qué rasgos intervienen: el operador ? convierte el error con From (sin esa implementación rustc da E0277), Box<dyn Error> guarda un error de cualquier tipo como objeto rasgo de 16 bytes y el rasgo Error exige Debug y Display. La comparación con las excepciones y con std::expected es de patrones-funcionales.',
        },
        {
          id: 'optimizacion-de-nicho',
          compromiso:
            'Por qué Option<&T> y Option<Box<T>> ocupan lo mismo que el puntero: Rust usa el valor imposible (nulo) para el None.',
        },
        {
          id: 'rust-en-el-comparador',
          compromiso:
            'La escena de Rust del laboratorio 6: la misma función genérica monomorfizada y con dyn, comparada con el borrado de Java y las plantillas de C++.',
        },
        {
          id: 'edicion-2024',
          compromiso:
            'Qué es una edición de Rust, cómo se elige en Cargo.toml y qué cambios trae la edición 2024 en tiempos de vida, genéricos y atributos inseguros.',
        },
      ],
      prerrequisitos: ['propiedad-en-rust', 'genericos-comparados', 'genericos-en-java'],
      dialogaCon: [
        'conceptos',
        'herencia-y-despacho',
        'borrado-de-tipos',
        'idiomas-de-cpp-y-rust',
        'patrones-funcionales',
      ],
      hitos: [
        'ms-2009-aldrich-typestate-ownership-usability',
        'ms-2025-rust-edition-2024-std-primitives',
        'ms-2026-rust-design-patterns-and-cpp-idioms',
      ],
      hiperaristas: ['he-type-systems-generics-and-polymorphism', 'he-design-patterns-across-every-domain'],
      seccionesOrigen: [41],
      laboratorios: ['lab06'],
      instrumentos: ['ins-estado-de-tipo'],
      laminas: ['lam-puntero-ancho'],
      rayosx: ['rx-monomorfizacion'],
      terminos: [
        'rasgo',
        'objeto-rasgo',
        'puntero-ancho',
        'coherencia-de-rasgos',
        'tipo-asociado',
        'estado-de-tipo',
        'optimizacion-de-nicho',
      ],
      fuentes: [
        '10-2026-the-rust-reference-print',
        '10-2016-rfc-1598-generic-associated-types',
        '10-2017-rfc-2000-const-generics',
        '10-2009-aldrich-et-al-typestate-oriented-programming-oopsla09',
        '10-2020-coblenz-aldrich-myers-sunshine-ownership-and-typestate-obsidian',
        '10-2024-drysdale-effective-rust-print',
        '10-2026-rust-design-patterns-print',
        '10-2026-rust-edition-guide-print',
        '07-book-2026-brokken-cpp-annotations',
      ],
      lecturas: [
        '10-2026-nethercote-rust-performance-book-print',
        '10-ref-1986-typestate-a-programming-language-concept-for-enhancing-softw',
      ],
    }),
    planificar({
      id: 'mutabilidad-interior',
      titulo: 'Cambiar algo a través de una referencia compartida',
      pregunta:
        'Necesito un grafo cuyos nodos se apunten entre sí y puedan cambiar. Si Rust solo deja un &mut a la vez, ¿cómo se hace sin unsafe, y qué cuesta?',
      promesa:
        'Sabrás elegir entre Cell, RefCell, Rc, Weak y sus versiones para hilos, decir qué comprueba cada uno y cuándo, y encontrar y romper un ciclo de Rc que pierde memoria.',
      bloques: ['K'],
      temas: [
        {
          id: 'cuando-la-regla-no-basta',
          compromiso:
            'Qué programas no caben en la regla de varios lectores o un escritor: grafos con punteros cruzados, cachés que se rellenan al leer, contadores compartidos.',
        },
        {
          id: 'cell',
          compromiso:
            'Cómo deja Cell cambiar un valor a través de & sin peligro: copia dentro y fuera y nunca presta el interior.',
        },
        {
          id: 'refcell',
          compromiso:
            'Cómo lleva RefCell la cuenta de préstamos en ejecución, qué devuelve try_borrow_mut y el pánico «RefCell already borrowed» al romper la regla.',
        },
        {
          id: 'unsafecell',
          compromiso:
            'Por qué todas las celdas se apoyan en UnsafeCell: sin él, cambiar datos detrás de un &T es comportamiento indefinido porque el compilador da por hecho que no cambian.',
        },
        {
          id: 'rc-compartir-sin-hilos',
          compromiso:
            'Qué es Rc<T>: varios dueños de un mismo valor con un contador no atómico, y por qué Rc<RefCell<T>> es la combinación habitual.',
        },
        {
          id: 'ciclos-de-rc',
          compromiso:
            'Por qué un ciclo de Rc no se libera nunca, con la fuga que mide valgrind, y por qué el libro oficial de Rust dice que evitar fugas no es una garantía del lenguaje.',
        },
        {
          id: 'weak',
          compromiso:
            'Cómo rompe Weak un ciclo: no mantiene vivo el valor, upgrade devuelve None cuando ya se destruyó y el bloque de memoria vive mientras quede algún Weak.',
        },
        {
          id: 'listas-enlazadas',
          compromiso:
            'Lo que enseña «Too Many Linked Lists»: una pila persistente con Rc, una cola doble con Rc<RefCell> y por qué la buena acaba en unsafe.',
        },
        {
          id: 'versiones-para-hilos',
          compromiso:
            'Qué cambian Arc, Mutex, RwLock, OnceLock y los atómicos respecto a Rc, RefCell y Cell, y por qué Arc cuesta una instrucción lock por clonación.',
        },
        {
          id: 'ghostcell',
          compromiso:
            'La idea de GhostCell (2021): separar el permiso para cambiar de los datos, para tener estructuras con punteros cruzados sin comprobaciones en ejecución.',
        },
        {
          id: 'escena-del-ciclo',
          compromiso:
            'La escena del laboratorio 7 sobre Rc: el ciclo que pierde memoria, el mismo grafo con Weak, y el ciclo equivalente con shared_ptr de C++.',
        },
      ],
      prerrequisitos: ['prestamos', 'punteros-inteligentes'],
      dialogaCon: ['recolectar-basura', 'pyobject', 'hilos-en-rust', 'unsafe-rust'],
      laboratorios: ['lab07'],
      instrumentos: ['ins-contadores-de-rc'],
      laminas: ['lam-familia-de-celdas'],
      terminos: ['mutabilidad-interior'],
      fuentes: [
        '10-2026-rust-std-cell',
        '10-2026-rust-std-unsafecell',
        '10-2026-rust-std-rc',
        '10-2026-the-rust-programming-language-print',
        '10-2026-too-many-linked-lists-print',
      ],
      lecturas: ['10-2021-yanovski-dang-jung-dreyer-ghostcell-icfp21'],
    }),
    planificar({
      id: 'hilos-en-rust',
      titulo: 'Compartir datos entre hilos en Rust',
      pregunta:
        'El mismo contador compartido entre cuatro hilos pierde sumas en Java, es comportamiento indefinido en C++ y en Rust ni siquiera compila. ¿Qué sabe Rust que los otros no comprueban?',
      promesa:
        'Sabrás decir si un tipo es Send o Sync y por qué, elegir entre Arc, Mutex, RwLock, atómicos y hilos con ámbito, y explicar qué trata cada lenguaje como carrera de datos y qué consecuencias tiene.',
      bloques: ['K'],
      temas: [
        {
          id: 'una-carrera-en-tres-lenguajes',
          compromiso:
            'El mismo contador compartido en Java (sumas perdidas medidas), C++ (comportamiento indefinido que detecta ThreadSanitizer) y Rust (error de compilación).',
        },
        {
          id: 'modelo-de-memoria-de-java',
          compromiso:
            'Qué garantiza el modelo de memoria de Java de 2005: consistencia secuencial sin carreras y, con carreras, nada de valores sacados de la nada, para no romper la seguridad del lenguaje.',
        },
        {
          id: 'send',
          compromiso:
            'Qué significa que un tipo sea Send (se puede mover a otro hilo), por qué Rc no lo es y el error E0277 al intentarlo.',
        },
        {
          id: 'sync',
          compromiso:
            'Qué significa que un tipo sea Sync (se puede compartir &T entre hilos) y la regla de RFC 458: &T es Send si y solo si T es Sync.',
        },
        {
          id: 'rasgos-automaticos',
          compromiso:
            'Por qué Send y Sync se implementan solos según los campos de un tipo, y qué promete quien los implementa a mano con unsafe impl.',
        },
        {
          id: 'capturar-en-un-hilo',
          compromiso:
            "Por qué thread::spawn exige move y 'static (E0373), y cómo thread::scope deja prestar variables locales porque los hilos acaban antes del ámbito.",
        },
        {
          id: 'arc',
          compromiso:
            'Qué cambia Arc respecto a Rc (contador atómico, lock inc en cada clonación medido) y por qué compartir la propiedad no basta para cambiar los datos.',
        },
        {
          id: 'mutex-y-rwlock',
          compromiso:
            'Cómo protege Mutex sus datos (solo se llega a ellos a través del guardián) y cuándo conviene RwLock.',
        },
        {
          id: 'envenenamiento',
          compromiso:
            'Qué es un cerrojo envenenado: un hilo entró en pánico con él cogido, lock devuelve un error y los datos pueden estar a medias.',
        },
        {
          id: 'construir-un-canal-y-un-arc',
          compromiso:
            'Un canal de un solo mensaje y un Arc construidos siguiendo los capítulos 5 y 6 de Bos, con los unsafe impl de Send y Sync que piden; el cerrojo giratorio y el futex se construyen en el volumen 6.',
        },
        {
          id: 'particulas-en-paralelo',
          compromiso:
            'Las partículas actualizadas por varios hilos con thread::scope y chunks_mut, sin Arc ni Mutex, con el tiempo medido frente a un solo hilo.',
        },
        {
          id: 'lo-que-rust-no-impide',
          compromiso:
            'Lo que sigue pudiendo pasar en Rust seguro: interbloqueos, carreras lógicas entre operaciones correctas por separado y fugas.',
        },
        {
          id: 'escena-de-hilos',
          compromiso:
            'La escena del laboratorio 9 en la que dos hilos suman a la vez: los finales que salen al cruzarlos a mano y por qué C++ no da ningún valor a la que tiene carrera.',
        },
      ],
      prerrequisitos: ['mutabilidad-interior', 'hilos'],
      dialogaCon: [
        'concurrencia-y-paralelismo',
        'exclusion-mutua',
        'ocurre-antes',
        'acquire-y-release',
        'modelos-de-memoria-reales',
        'cpython-en-marcha',
        'patrones-de-concurrencia',
      ],
      hiperaristas: ['he-concurrency-and-memory-models'],
      laboratorios: ['lab09'],
      instrumentos: ['ins-una-carrera-en-tres-lenguajes'],
      laminas: ['lam-send-y-sync'],
      rayosx: ['rx-clonar-arc'],
      terminos: ['send', 'sync', 'rasgo-automatico', 'hilo-con-ambito', 'envenenamiento-de-cerrojo'],
      fuentes: [
        '09-2005-manson-pugh-adve-the-java-memory-model',
        '10-2014-rfc-0458-send-improvements',
        '10-2026-rust-std-send',
        '10-2026-rust-std-sync',
        '10-2026-rust-std-arc',
        '10-2023-bos-basics',
        '10-2023-bos-building-channels',
        '10-2023-bos-building-arc',
      ],
      lecturas: [
        '10-2023-bos-foreword',
        '10-2023-bos-preface',
        '10-2023-bos-atomics',
        '10-2023-bos-memory-ordering',
        '10-2023-bos-hardware',
        '10-2023-bos-os-primitives',
        '10-2023-bos-building-spinlock',
        '10-2023-bos-building-locks',
        '10-2023-bos-inspiration',
        '10-2023-bos-index',
        '10-2026-google-comprehensive-rust-print',
      ],
      hilos: ['particulas'],
    }),
    planificar({
      id: 'futuros-y-pin',
      titulo: 'Futuros y Pin en Rust',
      pregunta:
        'Llamo a una función async de Rust y no pasa nada hasta que alguien hace await. ¿Qué devuelve entonces, dónde guarda sus variables y por qué de repente hace falta Pin?',
      promesa:
        'Sabrás dibujar la máquina de estados de una función async con lo que guarda cada estado, explicar cómo la hace avanzar un ejecutor y por qué un valor que se apunta a sí mismo no se puede mover.',
      bloques: ['K'],
      temas: [
        {
          id: 'futuro-como-maquina-de-estados',
          compromiso:
            'Qué genera el compilador con una función async: un tipo con un estado por cada await y las variables que sobreviven a cada espera, con los 120 bytes medidos.',
        },
        {
          id: 'poll-y-pending',
          compromiso:
            'Cómo avanza un futuro: alguien llama a poll, el futuro devuelve Ready o Pending, y nadie lo ejecuta si nadie lo sondea.',
        },
        {
          id: 'despertadores',
          compromiso:
            'Para qué sirve el Waker que llega en el Context: avisar al ejecutor de que vale la pena volver a sondear, para que no tenga que preguntar en bucle.',
        },
        {
          id: 'ejecutores',
          compromiso:
            'Qué hace un ejecutor (guardar tareas, sondearlas cuando las despiertan) con uno de juguete construido paso a paso, y por qué Rust no trae uno en la biblioteca estándar.',
        },
        {
          id: 'futuros-sin-reserva',
          compromiso:
            'Por qué un futuro de Rust puede vivir en la pila sin pedir memoria en el montón, al contrario que una corutina de C++20 o de Python, y cuándo hace falta Box::pin.',
        },
        {
          id: 'valores-que-se-apuntan',
          compromiso:
            'Por qué un futuro puede guardar una referencia a su propio búfer y qué pasa si se mueve: el puntero sigue en la dirección vieja, medido en esta máquina.',
        },
        {
          id: 'pin',
          compromiso:
            'Qué es Pin: un envoltorio que impide obtener &mut T, y por tanto mover T, cuando T no es Unpin (RFC 2349).',
        },
        {
          id: 'unpin',
          compromiso:
            'Qué tipos son Unpin (casi todos), por qué PhantomPinned quita esa marca y el E0277 que aparece al usarlo donde se pide Unpin.',
        },
        {
          id: 'proyeccion-y-drop',
          compromiso:
            'Qué es proyectar un Pin a un campo, cuándo es seguro y qué garantía de drop exige Pin para listas intrusivas.',
        },
        {
          id: 'historia-de-pin',
          compromiso:
            'Por qué Rust eligió Pin en 2018 y descartó los tipos que no se mueven nunca, contado por boats en 2024, y lo que eso costó en dificultad.',
        },
        {
          id: 'cancelar-un-futuro',
          compromiso:
            'Qué pasa al soltar un futuro a medias: se ejecutan los drop de lo que guardaba y el resto nunca ocurre, y por qué eso obliga a pensar en estados intermedios.',
        },
        {
          id: 'pinned-de-cuda',
          compromiso:
            'El falso amigo: la memoria fijada de CUDA es memoria del sistema bloqueada en RAM para que la GPU copie sin búfer intermedio (NVIDIA publicó en 2012 más del doble de velocidad, aunque en hardware actual depende del tamaño del bloque, medido en cruzar-el-bus), y no tiene nada que ver con Pin.',
        },
      ],
      prerrequisitos: ['asincronia', 'lifetimes', 'corutinas'],
      dialogaCon: ['corutinas-en-cpp', 'hilos-en-rust', 'unsafe-rust', 'cruzar-el-bus', 'memoria-unificada'],
      hitos: ['ms-2018-rust-pin-async-vs-cuda-pinned'],
      hiperaristas: ['he-full-stack-memory-and-ownership'],
      instrumentos: ['ins-poll-y-despertar'],
      laminas: ['lam-maquina-de-estados-de-un-futuro', 'lam-dos-pinned'],
      rayosx: ['rx-tamano-de-un-futuro'],
      terminos: ['anclaje', 'estructura-autorreferencial', 'ejecutor-asincrono', 'despertador'],
      fuentes: [
        '10-2018-rfc-2349-pin',
        '10-2018-rfc-2394-async-await',
        '10-2026-rust-std-pin',
        '10-2024-without-boats-pin',
        '10-2026-rust-async-book-print',
        '10-2012-nvidia-how-to-optimize-data-transfers-cuda-pinned-memory',
      ],
    }),
    planificar({
      id: 'unsafe-rust',
      titulo: 'Lo que permite unsafe y lo que exige a cambio',
      pregunta:
        'Si escribo unsafe en Rust, ¿estoy volviendo a escribir C? ¿Qué me deja hacer de más, qué tengo que garantizar yo y cómo sé si lo he hecho bien?',
      promesa:
        'Sabrás qué cinco cosas añade unsafe, escribir y revisar una función insegura detrás de una interfaz segura, distinguir los invariantes de validez y de seguridad, y explicar por qué un puntero es más que una dirección.',
      bloques: ['K'],
      temas: [
        {
          id: 'las-cinco-operaciones',
          compromiso:
            'Las cinco cosas que unsafe permite (punteros crudos, funciones y rasgos unsafe, estáticos mutables, uniones) y por qué el comprobador de préstamos sigue activo dentro.',
        },
        {
          id: 'comportamiento-indefinido-en-rust',
          compromiso:
            'Qué cuenta como comportamiento indefinido en Rust según la Reference, y por qué un uso tras liberar puede imprimir un número y acabar bien, medido con y sin AddressSanitizer.',
        },
        {
          id: 'validez-y-seguridad',
          compromiso:
            'Los dos invariantes de Jung: el de validez, que un valor cumple siempre (un bool vale 0 o 1), y el de seguridad, que las funciones seguras pueden suponer.',
        },
        {
          id: 'memoria-sin-inicializar',
          compromiso:
            'Por qué leer memoria sin inicializar es indefinido aunque el hardware devuelva algún byte, y cómo se trabaja con MaybeUninit.',
        },
        {
          id: 'abstraccion-segura',
          compromiso:
            'Cómo se encierra unsafe detrás de una interfaz segura, con split_at_mut escrito a mano y la lista de condiciones que sostiene.',
        },
        {
          id: 'procedencia',
          compromiso:
            'Qué es la procedencia de un puntero según RFC 3559 y la serie «Pointers Are Complicated», y qué cambian la procedencia estricta y la expuesta de std::ptr.',
        },
        {
          id: 'modelos-de-aliasing',
          compromiso:
            'Qué definen Stacked Borrows y Tree Borrows: cuándo un puntero crudo puede seguir usándose después de crear un &mut, y la optimización que lo exige (escribe_dos devuelve una constante en Rust y vuelve a leer en C).',
        },
        {
          id: 'unsafe-en-la-practica',
          compromiso:
            'Cuánto unsafe hay en los paquetes reales (el 76,4 % sin nada, según Astrauskas) y qué errores encontraron Qin y otros en 850 usos y 170 fallos.',
        },
        {
          id: 'rustbelt',
          compromiso:
            'Qué demostró RustBelt en 2018: una biblioteca con unsafe que cumple sus condiciones no rompe la seguridad del programa que la usa.',
        },
        {
          id: 'atributos-unsafe',
          compromiso:
            'Por qué la edición 2024 exige #[unsafe(no_mangle)] (RFC 3325): un atributo podía provocar comportamiento indefinido sin ningún bloque unsafe.',
        },
        {
          id: 'sin-biblioteca-estandar',
          compromiso:
            'Qué cambia en un programa #![no_std]: solo core y alloc, un panic_handler propio y nada de println!, compilado en esta máquina.',
        },
        {
          id: 'herramientas-para-unsafe',
          compromiso:
            'Qué encuentra cada herramienta en código unsafe (AddressSanitizer, Miri, valgrind) y qué no puede encontrar ninguna.',
        },
      ],
      prerrequisitos: ['mutabilidad-interior', 'procedencia-de-punteros', 'comportamiento-indefinido'],
      dialogaCon: ['errores-de-memoria', 'detectores-de-memoria', 'arranque-sin-sistema', 'futuros-y-pin'],
      hitos: ['ms-2018-rustbelt-stacked-tree-borrows'],
      hiperaristas: ['he-provenance-aliasing-and-memory-safety', 'he-embedded-freestanding-and-real-time'],
      instrumentos: ['ins-frontera-segura'],
      laminas: ['lam-dos-invariantes', 'lam-puntero-con-procedencia'],
      rayosx: ['rx-dos-mut-que-no-se-solapan'],
      terminos: [
        'codigo-inseguro',
        'puntero-crudo',
        'invariante-de-validez',
        'invariante-de-seguridad',
        'abstraccion-segura',
        'modelo-de-aliasing',
        'sin-biblioteca-estandar',
      ],
      fuentes: [
        '10-2026-rustonomicon-print',
        '10-2018-jung-two-kinds-of-invariants',
        '10-2019-jung-what-the-hardware-does-is-not-what-your-program-does',
        '04-guia_curso-2018-ralfj-ptr1',
        '04-guia_curso-2020-ralfj-ptr2',
        '04-guia_curso-2022-ralfj-ptr3',
        '10-2023-rfc-3559-rust-has-provenance',
        '10-2026-rust-std-ptr-provenance',
        '04-paper-2020-jung-stacked-borrows-2020',
        '10-2023-villani-tree-borrows-internship-report',
        '10-2020-astrauskas-et-al-how-do-programmers-use-unsafe-rust-oopsla20',
        '10-2020-qin-et-al-understanding-memory-thread-safety-rust-pldi20',
        '10-2026-unsafe-code-guidelines-print',
        '10-2022-rfc-3325-unsafe-attributes',
        '10-2018-jung-et-al-rustbelt-popl18',
      ],
      lecturas: [
        '10-ref-2025-tree-borrows-pldi-2025-pacmpl-9-article-188-distinguished-pa',
        '10-2020-jung-phd-thesis-understanding-evolving-rust',
        '10-2026-google-comprehensive-rust-print',
      ],
    }),
    planificar({
      id: 'verificar-rust',
      titulo: 'Demostrar que un programa en Rust es correcto',
      pregunta:
        'Mi función pasa un millón de pruebas y aun así falla con un valor concreto. ¿Se puede demostrar que un programa en Rust hace lo que debe, y en qué le ayuda el sistema de tipos a quien lo demuestra?',
      promesa:
        'Sabrás qué diferencia hay entre probar y demostrar, leer una regla de lógica de separación, y decir qué demuestran RustBelt, Prusti, Aeneas y RefinedRust y qué dejan fuera.',
      bloques: ['K'],
      temas: [
        {
          id: 'probar-no-es-demostrar',
          compromiso:
            'Por qué un millón de pruebas al azar no encontraron el fallo de valor_absoluto con i32::MIN, medido en esta máquina, y qué cubre una demostración que no cubren las pruebas.',
        },
        {
          id: 'logica-de-separacion',
          compromiso:
            'Qué es la lógica de separación: afirmaciones sobre trozos de memoria que no se solapan, el operador que los junta y la regla del marco.',
        },
        {
          id: 'iris',
          compromiso:
            'Qué añade Iris a la lógica de separación (concurrencia, recursos fantasma) y por qué está implementada dentro de Coq.',
        },
        {
          id: 'tipado-semantico',
          compromiso:
            'La idea de RustBelt: dar a cada tipo un significado en lógica de separación y demostrar que una biblioteca con unsafe lo respeta.',
        },
        {
          id: 'rustbelt-y-memoria-relajada',
          compromiso:
            'Cómo al extender RustBelt a la memoria relajada apareció una carrera de datos real en Arc que se arregló en Rust en 2018.',
        },
        {
          id: 'variables-de-profecia',
          compromiso:
            'Qué es una variable de profecía (razonar ahora con un valor que el programa decidirá después) y para qué la necesitan las demostraciones de estructuras concurrentes.',
        },
        {
          id: 'prusti',
          compromiso:
            'Cómo demuestra Prusti que no hay pánicos ni desbordamientos, y qué trabajo le ahorra que en Rust seguro la memoria sea compartida o mutable, nunca las dos cosas.',
        },
        {
          id: 'oxide',
          compromiso:
            'Qué formaliza Oxide del comprobador de préstamos y por qué hacía falta una semántica escrita para hablar con precisión de Rust.',
        },
        {
          id: 'aeneas',
          compromiso:
            'Cómo Aeneas traduce Rust seguro a funciones puras sin direcciones ni memoria, y por qué no admite mutabilidad interior ni unsafe.',
        },
        {
          id: 'refinedc-y-refinedrust',
          compromiso:
            'Qué son los tipos refinados de RefinedC y cómo RefinedRust los lleva al código unsafe, con la verificación de una variante de Vec.',
        },
        {
          id: 'verificar-entre-lenguajes',
          compromiso:
            'El problema que ataca DimSum: demostrar programas que mezclan un lenguaje de alto nivel con ensamblador.',
        },
        {
          id: 'que-queda-sin-demostrar',
          compromiso:
            'Lo que estas herramientas no cubren hoy: el compilador, la biblioteca estándar entera y las especificaciones mal escritas.',
        },
      ],
      prerrequisitos: ['unsafe-rust', 'lifetimes'],
      dialogaCon: ['hilos-en-rust', 'teoria-de-tipos', 'cuatro-regimenes-de-memoria'],
      hitos: ['ms-2021-rust-polonius-tree-borrows-evolution'],
      instrumentos: ['ins-regla-del-marco'],
      laminas: ['lam-familia-de-verificadores'],
      terminos: [
        'logica-de-separacion',
        'regla-del-marco',
        'tipado-semantico',
        'variable-de-profecia',
        'tipo-refinado',
        'verificacion-deductiva',
      ],
      fuentes: [
        '10-2018-jung-et-al-rustbelt-popl18',
        '10-2018-jung-et-al-iris-from-the-ground-up-jfp18',
        '10-2021-jung-jourdan-krebbers-dreyer-safe-systems-programming-in-rust-ca',
        '10-2020-dang-jourdan-kaiser-dreyer-rustbelt-meets-relaxed-memory-popl20',
        '10-2020-jung-et-al-future-is-ours-prophecy-variables-popl20',
        '10-2019-astrauskas-et-al-prusti-modular-verification-rust-oopsla19',
        '10-2022-astrauskas-et-al-prusti-project-formal-verification-rust',
        '10-2021-weiss-et-al-oxide-essence-of-rust-v4',
        '10-2022-ho-protzenko-aeneas-rust-verification-icfp22',
        '10-2021-sammler-et-al-refinedc-pldi21',
        '10-2024-gaher-et-al-refinedrust-pldi24',
        '10-2023-sammler-et-al-dimsum-popl23',
      ],
      lecturas: ['10-2020-jung-phd-thesis-understanding-evolving-rust'],
    }),
    planificar({
      id: 'cuatro-regimenes-de-memoria',
      titulo: 'El mismo programa con cuatro formas de liberar memoria',
      pregunta:
        'Si escribo el mismo programa liberando a mano, con dueños, contando referencias y con un recolector, ¿cuál va más rápido, cuál gasta menos memoria y qué me cuesta cada uno?',
      promesa:
        'Sabrás medir con honradez un mismo programa en C, Rust, Java y Python, leer qué paga cada forma de liberar memoria (tiempo, espacio, pausas, trabajo de quien programa) y no sacar de una sola medida más de lo que dice.',
      bloques: ['K'],
      temas: [
        {
          id: 'el-programa-de-prueba',
          compromiso:
            'El programa comparado: un árbol longevo y millones de árboles que viven poco, escrito igual en C, Rust, Java y Python y con el mismo resultado, y qué tipo de programa favorece.',
        },
        {
          id: 'como-medir-sin-enganarse',
          compromiso:
            'Cómo se midió: varias ejecuciones y tiempo de procesador en vez de reloj de pared, memoria residente máxima, y lo que la memoria de la JVM incluye aunque no sea del programa.',
        },
        {
          id: 'liberar-a-mano',
          compromiso:
            'Lo que cuesta malloc y free en este programa, incluidas las 10 787 llamadas a brk de glibc al liberar memoria y el cambio con un umbral de recorte alto.',
        },
        {
          id: 'arenas-y-regiones',
          compromiso:
            'Por qué la arena en C es la más rápida de todas las variantes: pedir memoria avanzando un puntero y liberar el árbol entero de una vez, y por qué Berger concluyó que solo las regiones ganan a un buen asignador general.',
        },
        {
          id: 'duenos-que-liberan',
          compromiso:
            'Lo que paga Rust con Box: el mismo trabajo de malloc y free que C, puesto por el compilador, y lo que no deja escribir (la arena con referencias sin índices).',
        },
        {
          id: 'contar-referencias-medido',
          compromiso:
            'Lo que añaden los contadores de Rc (algo más de tiempo de procesador y 16 MiB en este programa) y lo que cuestan en CPython, separando el precio del intérprete del de liberar.',
        },
        {
          id: 'recorrer-lo-vivo-medido',
          compromiso:
            'El recolector de Java con distintos tamaños de montón: rápido con holgura, hundido con poca, y la comparación con lo que midieron Hertz y Berger en 2005.',
        },
        {
          id: 'no-recolectar',
          compromiso:
            'Por qué Epsilon, que no recolecta, tarda más que Serial: estrenar memoria cuesta fallos de página, y para qué sirve un recolector que no hace nada.',
        },
        {
          id: 'pausas-y-latencia',
          compromiso:
            'Lo que la tabla de tiempos totales no enseña: las pausas de cada recolector y cuándo importa más una pausa corta que el tiempo total.',
        },
        {
          id: 'asignar-y-recuperar-por-separado',
          compromiso:
            'La idea que une a Wilson y Berger: cómo se asigna memoria y cómo se recupera son decisiones separables, con ejemplos medidos (arena, generación joven, contadores).',
        },
        {
          id: 'lo-que-no-resuelve-ninguno',
          compromiso:
            'Los ciclos con contadores (2064 bytes perdidos por dos shared_ptr), los recursos que no son memoria y el trabajo de quien programa, que no sale en ninguna medida.',
        },
        {
          id: 'escenas-de-cuatro-regimenes',
          compromiso:
            'Las escenas del laboratorio 7 sobre el ciclo de shared_ptr y sobre los cuatro regímenes con el mismo programa pequeño.',
        },
        {
          id: 'particulas-en-cuatro-regimenes',
          compromiso:
            'El simulador de partículas con las partículas creadas y destruidas en cada paso, medido con arena, Box, Rc y en Java, para comprobar si la tabla del árbol se repite.',
        },
      ],
      prerrequisitos: ['recoleccion-concurrente', 'mutabilidad-interior', 'pyobject'],
      dialogaCon: [
        'asignador-por-dentro',
        'raii',
        'punteros-inteligentes',
        'recolectar-basura',
        'verificar-rust',
      ],
      hitos: [
        'ms-2005-hertz-berger-gc-vs-explicit',
        'ms-2006-wilson-okasaki-boehm-memory-reclamation-bridge',
      ],
      hiperaristas: ['he-causal-evolutionary-spine-1936-2026', 'he-full-stack-memory-and-ownership'],
      laboratorios: ['lab07'],
      instrumentos: ['ins-trabajo-de-cada-regimen'],
      laminas: ['lam-cuatro-regimenes-medidos'],
      rayosx: [],
      terminos: [
        'regimen-de-memoria',
        'politica-de-recuperacion',
        'holgura-del-monton',
        'oraculo-de-liberacion',
      ],
      fuentes: [
        '04-paper-2005-hertz-gcvsmalloc-2005',
        '09-2004-blackburn-cheng-mckinley-myths-and-realities-gc-performance',
        '04-paper-2002-berger-phd-2002',
        '04-paper-1995-wilson-alloc-1995',
        '09-1992-wilson-uniprocessor-garbage-collection-techniques',
        '09-2018-jep-318-epsilon-noop-gc',
        '09-2019-shipilev-quark-03-gc-design-and-pauses',
        '09-2019-shipilev-quark-11-moving-gc-locality',
        '09-2004-bacon-cheng-rajan-unified-theory-of-gc',
      ],
      lecturas: [
        '09-ref-2023-the-garbage-collection-handbook-the-art-of-automatic-memory-',
        '10-2026-nethercote-rust-performance-book-print',
      ],
      hilos: ['particulas'],
    }),
  ],
};

export default volumen5;
