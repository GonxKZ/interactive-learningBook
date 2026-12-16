/**
 * Plan del volumen 5: entornos. Estilos de programar, la JVM, la recolección de basura, CPython y Rust.
 *
 * Cada lenguaje se explica por el problema que quería resolver y por lo que paga a cambio, sin bandos.
 * Lo que se afirma del comportamiento real se comprueba con OpenJDK 21, CPython 3.14 y rustc 1.98, y el
 * expediente de cada capítulo dice con qué experimento.
 *
 * Respecto al esqueleto (25 capítulos) hay seis capítulos nuevos, para que ninguno pase de unas 9.000
 * palabras y para dar sitio a obras de la biblioteca que no cabían: los estilos que no dan órdenes
 * paso a paso (logica-flujos-y-actores, partido de paradigmas), la espera sin bloquear
 * (asincronia, partido de corutinas), los recolectores que mueven objetos (mover-lo-vivo, partido de
 * recolectar-basura), el modelo de nombres de Python (nombres-en-python, partido de pyobject), Send,
 * Sync y los cerrojos de Rust (hilos-en-rust, que reúne lo que estaba repartido entre rasgos-en-rust y
 * mutabilidad-interior) y la verificación formal de Rust (verificar-rust, partido de unsafe-rust). No se
 * ha quitado nada y el orden de los capítulos del esqueleto se conserva.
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
        'Sabrás clasificar un fragmento de código por seis preguntas (qué problema resuelve, qué se compone, dónde está el estado, quién decide el orden, qué comprueban los tipos y cómo se ejecuta) y predecir dónde aparecen asignaciones y memoria temporal en cada estilo.',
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
            'Las seis preguntas con las que este volumen compara estilos y lenguajes: problema que resolvía, unidad que se compone, estado, control, tipos y ejecución.',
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
            'El argumento de Backus en su conferencia del premio Turing de 1977: la asignación obliga a pensar palabra a palabra, con su producto escalar como ejemplo.',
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
            'El mismo cálculo sobre las partículas escrito en cinco estilos, ejecutado, con la memoria temporal y las asignaciones que hace cada versión.',
        },
        {
          id: 'mapa-del-volumen',
          compromiso:
            'Qué conceptos de estos estilos aparecen en Java, en CPython y en Rust, y qué cuesta cada uno al ejecutarse, como mapa del resto del volumen.',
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
        'Una función crea otra que usa una de sus variables y luego vuelve. Su marco de pila ya no existe. ¿Dónde está ahora esa variable?',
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
            'Qué es una clausura (código más las variables que usa de fuera) y por qué esas variables no pueden quedarse en la pila de la función que ya volvió.',
        },
        {
          id: 'c-sin-clausuras',
          compromiso:
            'Cómo se arregla C sin clausuras, con un puntero a función y un puntero de contexto, y quién tiene que acordarse de liberar ese contexto.',
        },
        {
          id: 'lambdas-de-java',
          compromiso:
            'Qué hace javac con una lambda (un método privado y una llamada invokedynamic), por qué solo captura variables que no cambian y cuándo crea un objeto en cada evaluación.',
        },
        {
          id: 'celdas-de-cpython',
          compromiso:
            'Cómo guarda CPython lo capturado en celdas (MAKE_CELL, LOAD_DEREF, COPY_FREE_VARS) y por qué dos clausuras pueden compartir la misma variable.',
        },
        {
          id: 'clausuras-de-rust',
          compromiso:
            'Por qué una clausura de Rust es un tipo anónimo cuyos campos son lo capturado, cómo se elige capturar por referencia o por movimiento, y qué dicen Fn, FnMut y FnOnce.',
        },
        {
          id: 'upvalues',
          compromiso:
            'Cómo implementa el mini-lenguaje sus clausuras con upvalues, la técnica de Lua: apuntan a la pila mientras la función vive y se copian fuera cuando vuelve.',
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
      dialogaCon: ['evaluacion-perezosa', 'limites-del-recolector', 'rasgos-en-rust', 'interprete'],
      seccionesOrigen: [37],
      instrumentos: ['ins-captura-de-entorno'],
      laminas: ['lam-clausura-en-cinco-lenguajes'],
      rayosx: ['rx-lambda-java-invokedynamic', 'rx-clausura-python', 'rx-clausura-rust'],
      terminos: ['funcion-de-orden-superior', 'clausura', 'variable-libre', 'currificacion'],
      fuentes: [
        '06-2021-nystrom-crafting-interpreters-25-closures',
        '09-2013-goetz-translation-of-lambda-expressions',
        '09-2026-python-executionmodel',
        '10-2026-the-rust-programming-language-print',
      ],
      hilos: ['mini-lenguaje'],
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
            'Por qué el análisis amortizado clásico deja de valer cuando se reutilizan versiones viejas, y cómo Okasaki lo recupera con evaluación perezosa.',
        },
        {
          id: 'copiar-al-escribir',
          compromiso:
            'Cómo se comparte un dato mientras nadie lo cambia y se copia en el momento de cambiarlo, con Rc de Rust y List.copyOf de Java.',
        },
        {
          id: 'inmutables-entre-hilos',
          compromiso:
            'Por qué un objeto inmutable se puede pasar a otro hilo sin cerrojos y qué garantiza Java sobre los campos final al terminar el constructor.',
        },
        {
          id: 'inmutabilidad-y-memoria',
          compromiso:
            'Cuándo una versión vieja deja de estar alcanzable y quién la libera, y cuánto trabajo da al recolector una estructura que comparte mucho.',
        },
      ],
      prerrequisitos: ['paradigmas', 'type-id-y-const'],
      dialogaCon: ['evaluacion-perezosa', 'cadenas-en-java', 'arboles-equilibrados', 'crdt'],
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
            'Qué es un thunk (una clausura que se calcula una vez y se sustituye por su resultado) y qué memoria retiene hasta entonces.',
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
            'Qué es un generador de Python (PEP 255): un marco que se suspende en cada yield y se reanuda en el siguiente next, visto con dis.',
        },
        {
          id: 'pereza-en-java',
          compromiso:
            'Cómo se comporta un pipeline de java.util.stream: no hace nada al construirse y findFirst para en cuanto encuentra un resultado, con la traza real.',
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
        'dos-streams',
        'corutinas',
        'patrones-funcionales',
        'iteradores-y-rangos',
        'inmutabilidad',
      ],
      hitos: ['ms-1987-peyton-jones-fp-implementation', 'ms-1992-wadler-monads-functional-patterns'],
      hiperaristas: ['he-design-patterns-across-every-domain'],
      instrumentos: ['ins-thunks-y-pereza'],
      laminas: ['lam-reduccion-de-grafos'],
      rayosx: ['rx-generador-python'],
      terminos: [
        'evaluacion-estricta',
        'evaluacion-perezosa',
        'thunk',
        'fuga-de-espacio',
        'generador',
        'monada',
      ],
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
            'En qué se diferencia una corutina de una función normal: a quién devuelve el control y qué sigue vivo cuando se para.',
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
            'La continuación interna de la JVM, que se para desde tres llamadas de profundidad y sobre la que están hechos los hilos virtuales, en un programa que se ejecuta.',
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
      terminos: ['continuacion', 'corutina', 'corutina-con-pila', 'corutina-sin-pila'],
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
  ],
};

export default volumen5;
