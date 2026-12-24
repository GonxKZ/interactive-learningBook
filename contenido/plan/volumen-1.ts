/**
 * Volumen 1 · Silicio.
 *
 * Quien abre este volumen no sabe nada todavía, así que cada término técnico se construye aquí antes
 * de usarse. Después de ver qué es calcular, el lector aprende a leer un programa en C, y desde ahí el
 * camino va del interruptor a la puerta, de la puerta a la suma y a la memoria, de ahí a
 * la máquina de programa almacenado y a los números que guarda. Después vienen el contrato de la ISA,
 * el núcleo que ejecuta fuera de orden, las cachés, la DRAM y el coste de mover datos. Termina en el
 * microcontrolador sin sistema operativo: su arranque, sus registros, sus interrupciones, su RTOS y sus
 * plazos.
 *
 * Cambios respecto al esqueleto (28 capítulos, ahora 33; no se ha quitado nada):
 * - `leer-un-programa` (nuevo, lo pide quien coordina, el segundo): el cálculo de las partículas que el
 *   lector hizo a lápiz, escrito en C, compilado y ejecutado. Enseña a leer, no a programar, y
 *   construye `compilador` (que deja `lo-indecidible`), `funcion`, `declaracion`, `expresion` y
 *   `sentencia`. Su disección, `dis-primer-programa`, va en `diseccionesDelVolumen1`.
 * - `enteros` pasa al quinto lugar, delante de `transistores-y-puertas`: bit, byte, binario, acarreo
 *   y desbordamiento tienen que existir antes de que un circuito sume.
 * - `sumar-con-puertas` (nuevo, se parte `transistores-y-puertas`): circuitos combinacionales,
 *   multiplexor, sumador, acarreo anticipado y ALU. Del transistor a la ALU en un solo capítulo, para
 *   alguien que no sabe qué es una tensión, pasaba de 9000 palabras.
 * - El escalado de Dennard sale de `transistores-y-puertas` y va a `segmentacion`, que es donde se
 *   explica por qué la frecuencia dejó de subir hacia 2004.
 * - `renombrado-de-registros` (nuevo, se parte `fuera-de-orden`): dependencias verdaderas y de nombre,
 *   registros arquitectónicos y físicos, tabla de renombrado y la máquina de Tomasulo.
 * - `sin-sistema-operativo` (nuevo, delante de `arranque-sin-sistema`): entorno anfitrión y autónomo,
 *   microcontrolador, mapa de memoria del Cortex-M4, flash y SRAM, bit-banding y MPU. Lo de flash,
 *   SRAM y MPU sale de `arranque-sin-sistema`, que se queda con la tabla de vectores y el enlazado.
 * - `rtos-por-dentro` (nuevo, entre `interrupciones` y `tiempo-real`): tareas, tic, cambio de tarea,
 *   servicios y memoria del núcleo de un RTOS. `tiempo-real` se queda con la teoría de planificación,
 *   el peor caso y la inversión de prioridades.
 *
 * Escenas de los laboratorios, por capítulo (los nombres son los de los encargos de lab01, lab02a y
 * lab02b; cada escena tiene un capítulo que la estrena, y otros pueden volver a ella):
 * - `enteros`: mesa `enteros` de lab01 (`uno-mas-que-el-maximo`, `menos-uno-frente-a-cero`,
 *   `restar-es-girar`, `al-ensanchar`, `multiplicar-sin-sitio`, `menos-el-minimo`, `libre`).
 * - `coma-flotante`: mesa `coma-flotante` (`un-decimo`, `el-hueco`, `cerca-del-cero`,
 *   `sin-resultado`, `todos-los-de-ocho-bits`, `libre`).
 * - `error-numerico`: mesa `coma-flotante` (`restar-casi-iguales`, `sumar-en-otro-orden`).
 * - `bytes-y-texto`: mesa `bytes` (`el-menos-importante-primero`, `el-paquete-que-llego-al-reves`,
 *   `leer-con-otros-ojos`, `libre`) y mesa `texto` (`una-enie`, `cuanto-mide-esto`,
 *   `dos-veces-la-misma-letra`, `bytes-que-no-son-texto`, `empezar-por-la-mitad`, `libre`).
 * - `leer-ensamblador`: la escena `libre` de la mesa `canal` de lab02, solo para ejecutar RISC-V
 *   instrucción a instrucción y mirar registros y memoria.
 * - `segmentacion`: mesa `canal` (`cinco-a-la-vez`, `el-dato-aun-no-esta`, `el-atajo`,
 *   `cargar-y-usar`, `el-salto-que-vacia-la-tuberia`, `libre`).
 * - `prediccion-de-saltos`: mesa `prediccion` (`el-array-ordenado`, `el-bucle-de-siempre`,
 *   `uno-depende-del-otro`, `engana-al-predictor`, `la-pila-de-retornos`, `libre`).
 * - `renombrado-de-registros`: mesa `fuera-de-orden` (`el-mismo-nombre-dos-veces`).
 * - `fuera-de-orden`: mesa `fuera-de-orden` (`la-que-se-adelanta`, `cadena-o-abanico`,
 *   `se-retira-en-orden`, `un-fallo-largo-en-medio`, `libre`).
 * - `especulacion-y-spectre`: mesa `fuera-de-orden` (`lo-que-se-tira`).
 * - `cache`: mesa `cache` (`partir-una-direccion`, `por-filas-o-por-columnas`,
 *   `ocho-que-se-estorban`, `el-salto-de-64`, `tres-motivos-para-fallar`, `escribir-sin-prisa`,
 *   `libre`).
 * - `jerarquia-de-caches`: mesa `cache` (`cuatro-recorridos`, `por-bloques`).
 * - `coherencia`: mesa `coherencia` (`dos-lectores`, `alguien-escribe`, `sin-avisar-a-nadie`,
 *   `dos-contadores-una-linea`, `dos-contadores-dos-lineas`, `el-que-tiene-el-dato`,
 *   `muchos-nucleos`, `libre`).
 * - `orden-de-la-memoria`: mesa `orden` (`los-dos-ven-cero`, `con-una-barrera`,
 *   `avisar-con-una-bandera`, `cuatro-que-no-se-ponen-de-acuerdo`, `coherente-y-aun-asi`, `libre`).
 * - `mover-datos`: vuelve a `escribir-sin-prisa` (mesa `cache`) y a `dos-contadores-una-linea` (mesa
 *   `coherencia`) para ver qué cuesta llevar una línea de un lugar a otro.
 *
 * Hitos de las carpetas 01, 02 y 14 que cuenta otro volumen, según el reparto de quien coordina:
 * `ms-2008-memory-models-jmm-cpp11-arm-lkmm` (volumen 6, `ocurre-antes`),
 * `ms-2008-williams-roofline-gotoblas` (volumen 6, `leyes-del-rendimiento`) y
 * `ms-2025-mit-stanford-cmu-parallel-systems-courses` (volumen 3, `rutas-y-especialidades`). Todos los
 * demás tienen aquí su capítulo.
 */
import { planificar, type PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { IdCapitulo, IdDiseccion } from '#dominio/compartido/identificadores.ts';

const queEsCalcular = planificar({
  id: 'que-es-calcular',
  titulo: 'Qué es calcular',
  pregunta:
    '¿Cómo sé que mi programa hace lo que tiene que hacer y que no se queda dando vueltas para siempre?',
  promesa:
    'Sabrás escribir qué debe hacer un cálculo antes de programarlo, describirlo como una máquina de estados y demostrar con un invariante y una cantidad que decrece que un bucle da el resultado correcto y termina.',
  bloques: ['A'],
  temas: [
    {
      id: 'problema-y-especificacion',
      compromiso:
        'Qué es un problema de cálculo: qué entradas se admiten y qué salida cuenta como correcta para cada una (precondición y postcondición), con el contador de un aparcamiento que se equivoca cuando entra y sale un coche a la vez porque nadie escribió qué debía pasar en ese caso.',
    },
    {
      id: 'que-es-un-algoritmo',
      compromiso:
        'Qué le hace falta a una receta para ser un algoritmo (pasos finitos, mecánicos y sin ambigüedad) y las tres preguntas que se le hacen a cualquiera: si es correcto, cuánto tarda y si se puede hacer mejor, con el algoritmo de Euclides como primer caso.',
    },
    {
      id: 'estado',
      compromiso:
        'Qué es el estado de un cálculo, lo mínimo que hay que recordar del pasado para decidir lo que viene, y por qué Turing razonó que quien calcula a mano solo puede estar en un número finito de estados.',
    },
    {
      id: 'maquina-de-estados',
      compromiso:
        'Cómo se describe un sistema como máquina de estados (estados, estado inicial, transiciones con guarda y acción) y cómo se pasa la misma máquina de diagrama a tabla, que es la forma que tendrá en C con un `switch` en el capítulo siguiente.',
    },
    {
      id: 'moore-y-mealy',
      compromiso:
        'En qué se diferencian las máquinas de Moore y de Mealy, según la salida dependa solo del estado o también de la entrada, y cuándo conviene cada una.',
    },
    {
      id: 'maquina-extendida',
      compromiso:
        'Qué gana una máquina de estados extendida con variables, como el contador del aparcamiento, y por qué sus estados reales se multiplican aunque el diagrama siga siendo pequeño.',
    },
    {
      id: 'invariante',
      compromiso:
        'Qué es un invariante y cómo se comprueba en tres pasos (vale al empezar, cada vuelta lo conserva y al salir implica el resultado), aplicado al bucle de Euclides.',
    },
    {
      id: 'correccion-parcial-y-total',
      compromiso:
        'Qué diferencia hay entre corrección parcial (si termina, el resultado es bueno) y corrección total, que exige demostrar también que termina.',
    },
    {
      id: 'terminacion',
      compromiso:
        'Cómo se demuestra que un bucle termina con una cantidad entera que baja en cada vuelta y no puede bajar para siempre, y qué significa no encontrar ninguna.',
    },
    {
      id: 'recursion',
      compromiso:
        'Cómo se escribe el mismo cálculo como una función que se llama a sí misma, qué distingue un proceso recursivo de uno iterativo y por qué la inducción es la forma de probar que una función recursiva es correcta.',
    },
    {
      id: 'funcion-frente-a-asignacion',
      compromiso:
        'Por qué un procedimiento que nunca cambia el valor de sus variables calcula una función matemática, que se puede razonar sustituyendo igual por igual, por qué dar un valor nuevo a una variable rompe esa forma de razonar, como explican Abelson y Sussman, y por qué Hoare veía en ello, en 1969, lo más característico de programar un ordenador.',
    },
    {
      id: 'particulas-en-papel',
      compromiso:
        'Cómo se escribe en papel la primera versión de la simulación de partículas «P»: el estado (posiciones y velocidades enteras en una caja de una dimensión), el paso como función de estado a estado y los invariantes que debe conservar, como que ninguna partícula salga de la caja.',
    },
  ],
  prerrequisitos: [],
  dialogaCon: ['circuitos-con-memoria', 'patrones-empotrados', 'semantica-formal'],
  laminas: ['lam-tres-caras-de-euclides', 'lam-contador-del-aparcamiento'],
  instrumentos: ['ins-invariante-en-marcha', 'ins-particulas-en-papel'],
  terminos: [
    'estado',
    'invariante',
    'algoritmo',
    'especificacion',
    'maquina-de-estados',
    'correccion-parcial',
    'terminacion',
    'recursion',
  ],
  fuentes: [
    'lee-seshia-2025-embedded-systems-2ed',
    'dpv-2006-ch00',
    'cornell-cs2112-2021-loop-invariants',
    'turing-1936-computable-numbers',
    'valvano-2014-ebook-c10-fsm',
    '06-1969-hoare-axiomatic-basis-computer-programming',
    '06-1996-abelson-sussman-sicp-2ed',
    'dpv-2006-ch01',
    '06-1967-floyd-assigning-meanings-to-programs',
    'shaffer-2013-dsa-cpp-3ed',
    '04-especificacion-2024-wg14-c23-n3220',
  ],
  lecturas: [],
  hilos: ['particulas'],
});

const leerUnPrograma = planificar({
  id: 'leer-un-programa',
  titulo: 'Leer un programa en C',
  pregunta:
    '¿Qué quiere decir cada símbolo de un programa en C, y cómo compruebo que la máquina hace con él lo mismo que hice yo a lápiz?',
  promesa:
    'Sabrás leer un programa corto en C símbolo a símbolo: qué declara cada línea, qué calcula cada expresión, qué imprime cada formato de `printf`, por dónde va la ejecución en cada momento y qué te dice el compilador cuando algo está mal. Y sabrás qué capítulo cuenta a fondo cada construcción.',
  bloques: ['A'],
  temas: [
    {
      id: 'del-papel-a-la-maquina',
      compromiso:
        'Por qué el cálculo de las partículas que hiciste a lápiz hay que escribirlo de otra manera para que lo haga una máquina, que no adivina nada, y cómo se compara después la salida del programa con tu hoja, fila a fila, hasta la huella `3bd5f` del estado final.',
    },
    {
      id: 'fuente-compilar-ejecutar',
      compromiso:
        'Qué es un archivo fuente, qué hace el compilador al convertirlo en un ejecutable y qué pasa al ejecutarlo, con la orden `gcc -std=c23 -Wall -Wextra -O0 particulas.c -o particulas` leída palabra a palabra, y por qué el ejecutable funciona aunque borres el archivo fuente.',
    },
    {
      id: 'main-y-codigo-de-salida',
      compromiso:
        'Por qué la ejecución empieza siempre en `main`, qué número devuelve `main` con `return` y cómo lo recibe la terminal: el contador del aparcamiento acaba con `return coches;` y `echo $?` escribe 2. Si `main` llega a su llave final sin `return`, la norma C23 dice que devuelve 0. Y cómo recibe `main` lo que escribes detrás del nombre del programa: `argv[1]` es el primer texto y `atoi` lo convierte en número.',
    },
    {
      id: 'include-y-define',
      compromiso:
        'Qué hacen las líneas que empiezan por `#`, que el preprocesador trata antes que el compilador: `#include <stdio.h>` pega en ese punto las declaraciones de la biblioteca estándar y `#define ANCHO 10` cambia cada `ANCHO` por `10`. Quién ha escrito `printf` (en el anfitrión, la biblioteca de C de GNU, glibc 2.43) y qué responde GCC 15 si falta el `#include`: se niega a compilar.',
    },
    {
      id: 'formatos-de-printf',
      compromiso:
        'Cómo se lee el formato de `printf`: `%d` y `%u` para enteros con signo y sin signo, `%x` para escribirlos en hexadecimal, `%c` para un carácter, `%s` para un texto, `%f` para un `double` (seis decimales si no se pide otro número), `%p` para una dirección y `\\n` para saltar de línea. Y por qué `printf` se fía del formato: con `%d` y un `double`, el mismo ejecutable imprimió tres números distintos en tres ejecuciones.',
    },
    {
      id: 'sentencias-y-bloques',
      compromiso:
        'Qué es una sentencia y por qué casi todas acaban en punto y coma, qué es un bloque entre llaves, cómo se escriben los comentarios con `//` y con `/* */`, y por qué la sangría ayuda a quien lee pero al compilador le da igual.',
    },
    {
      id: 'declarar-y-dar-valor',
      compromiso:
        'Qué hace una declaración como `int suma = 0;`: pone un nombre, dice el tipo, aparta sitio y da el primer valor. Por qué `=` da valor y no afirma una igualdad, de modo que `x = x + 1` tiene sentido, y por qué `==` sí pregunta: `if (x = 0)` compila, GCC avisa con `-Wparentheses` y el programa nunca entra en el `if`.',
    },
    {
      id: 'expresiones-y-operadores',
      compromiso:
        'Qué es una expresión y en qué orden se calcula: `+`, `-` y `*`, la división entera `/`, que tira los decimales (17 entre 4 da 4), el resto `%` (sobra 1), la precedencia que hace multiplicar antes de sumar en `huella * 31u + x`, los paréntesis cuando hay duda y las abreviaturas `i++` y `suma += caja[i].x`.',
    },
    {
      id: 'comparar-y-combinar',
      compromiso:
        "Por qué una comparación como `nueva < 0` vale 1 si es cierta y 0 si es falsa, por qué un `if` toma por cierto cualquier valor distinto de cero, cómo `||` y `&&` dejan de calcular en cuanto saben la respuesta (en `buscar`, `i < n && caja[i].x != x` no llega a leer `caja[4]`, que no existe) y cómo se lee `p->v > 0 ? '>' : '<'`.",
    },
    {
      id: 'conversiones-y-sufijos',
      compromiso:
        'Qué hace una conversión explícita: `(double)suma / n` divide con decimales y da 4,25, y `(int)media` corta hacia el cero y da 4. Qué significa la `u` de `0u` y de `31u`, y por qué mezclar `int` y `unsigned` en una misma comparación da sorpresas, que se cuentan en el capítulo de enteros.',
    },
    {
      id: 'if-while-y-for',
      compromiso:
        'Cómo se leen `if` y `else`, `while` y `for`, y cómo se desenrolla un bucle a mano en una tabla con una fila por vuelta: el `for` de `main` da diez vueltas, una por fila de tu hoja, y dentro de cada una otro `for` mueve las cuatro partículas.',
    },
    {
      id: 'switch-y-enum',
      compromiso:
        'Cómo pasa a C el contador del aparcamiento del primer capítulo: un `enum` pone nombre a los sucesos, un `switch` elige el caso y cada caso acaba en `break`. Si falta uno, la ejecución sigue en el caso de abajo, GCC avisa con `-Wimplicit-fallthrough` y el contador no pasa de cero.',
    },
    {
      id: 'funciones',
      compromiso:
        'Qué es una función (nombre, parámetros con su tipo, cuerpo y `return`) y qué quiere decir `void`. Por qué cada argumento llega copiado, de modo que `paso` puede mover una partícula de `main` solo porque recibe su dirección, y qué pasa con la ejecución cuando una función llama a otra y cuando la otra termina.',
    },
    {
      id: 'declarar-antes-de-usar',
      compromiso:
        'Por qué el compilador tiene que conocer una función antes de verla usada, qué es una declaración sin cuerpo como `int paso(struct particula *p);`, por qué eso mismo es lo que trae `<stdio.h>` para `printf` y qué añade `extern` delante: que la definición está en otro archivo.',
    },
    {
      id: 'arrays',
      compromiso:
        'Qué es un array: varios valores del mismo tipo seguidos en memoria y numerados desde 0, así que `caja[3]` es el cuarto. Qué mide `sizeof`, que según la norma da bytes, cómo se cuentan los elementos con `sizeof caja / sizeof caja[0]` y por qué C no comprueba que un índice caiga dentro y a veces ni avisa, como advierte Beej.',
    },
    {
      id: 'textos-que-acaban-en-cero',
      compromiso:
        'Cómo guarda C un texto: un array de `char` que acaba en un byte a cero. Por qué `fila` tiene once casillas para diez letras, qué cuenta `strlen` y qué hace `%s` si falta el cero (sigue leyendo bytes hasta dar con uno). La historia entera está en el capítulo de bytes y texto.',
    },
    {
      id: 'struct-punto-y-flecha',
      compromiso:
        'Qué es un `struct`, varios valores con nombre dentro de un mismo objeto, como `x` y `v` en cada partícula. Cómo se lee `caja[i].x`, por qué con un puntero se escribe `p->v`, que quiere decir `(*p).v`, y qué hace `typedef` cuando un programa le pone otro nombre a un tipo.',
    },
    {
      id: 'direccion-y-asterisco',
      compromiso:
        'Qué es la dirección de un objeto y qué da `&caja[0].x`. Por qué `*` tiene dos papeles: en `int *px` declara un puntero y en `*px = 0` escribe en lo apuntado. Cómo se imprime una dirección con `%p`, que cambia de una ejecución a otra, y qué es `nullptr`, el puntero que no apunta a ningún objeto.',
    },
    {
      id: 'const-static-y-volatile',
      compromiso:
        'Qué añaden a una declaración tres palabras que salen en muchos experimentos. `const` promete que nadie cambiará ese valor a través de ese nombre. `static` hace que una variable dure todo el programa o que una función solo se vea en su archivo. `volatile` pide al compilador que haga todas las lecturas y escrituras de esa variable, sin quitar ni juntar ninguna, y para qué se inventó se cuenta en el capítulo de registros del hardware.',
    },
    {
      id: 'leer-un-diagnostico',
      compromiso:
        'Cómo se lee un mensaje del compilador: archivo, línea y columna, si es un error o un aviso, la línea señalada con su marca y la opción que lo activa entre corchetes. Por qué GCC señala la falta de un punto y coma al principio de la línea siguiente y Clang al final de la misma, y por qué un error no deja ejecutable y un aviso sí.',
    },
    {
      id: 'opciones-de-compilacion',
      compromiso:
        'Qué significan `-std=c23`, `-Wall`, `-Wextra`, `-O0` y `-O2`, las opciones con que se compilan los programas de los capítulos siguientes, por qué la meta es compilar sin un solo aviso y qué cambia `-O2`: con GCC 15.2, la función `paso` baja de 35 instrucciones a 16 y deja de usar la pila, y el programa imprime lo mismo.',
    },
    {
      id: 'de-donde-sale-cada-nombre',
      compromiso:
        'Cómo saber de dónde viene cada nombre: del lenguaje (`int`, `for`, `return`), de la biblioteca estándar (`printf`, `strlen`, `memcpy`, `assert`, los tipos `size_t` y `uint64_t`, y `malloc` y `free` para pedir y liberar memoria), de POSIX (`clock_gettime`, `pthread_create`), del compilador (`__attribute__`, `__asm__`, los `__builtin_…`) o del procesador (`_mm_clflush`). Los que empiezan por dos guiones bajos los pone el compilador.',
    },
    {
      id: 'seguir-la-ejecucion',
      compromiso:
        'Cómo se sigue la ejecución línea a línea: qué sentencia toca, qué variables acaban de cambiar y qué función está en marcha, hasta comprobar que las diez filas que imprime el programa son las de tu hoja y que la huella final, `3bd5f`, es la que calcula el instrumento.',
    },
    {
      id: 'tabla-de-construcciones',
      compromiso:
        'La tabla con cada construcción del capítulo y el capítulo que la desmonta de verdad: los enteros y `unsigned` en el capítulo de enteros, el `double` en el de coma flotante, los textos en el de bytes y texto, los bucles y el `switch` en el de ensamblador, las funciones en el de llamadas y pila, `volatile` en el de registros del hardware, y las variables, los punteros, los arrays y los `struct` en el volumen 2.',
    },
  ],
  prerrequisitos: ['que-es-calcular'],
  dialogaCon: [
    'leer-ensamblador',
    'llamadas-y-pila',
    'objetos-y-valores',
    'punteros-y-arrays',
    'structs-por-dentro',
    'unidades-de-traduccion',
    'comportamiento-indefinido',
    'funciones',
  ],
  laminas: ['lam-del-texto-al-programa', 'lam-mapa-de-construcciones'],
  instrumentos: ['ins-programa-junto-al-papel'],
  terminos: [
    'codigo-fuente',
    'compilador',
    'ejecutable',
    'codigo-de-salida',
    'biblioteca-estandar',
    'especificador-de-formato',
    'sentencia',
    'declaracion',
    'expresion',
    'operador',
    'literal',
    'conversion-explicita',
    'bucle',
    'enumeracion',
    'funcion',
    'parametro',
    'argumento',
    'array',
    'struct',
    'diagnostico',
    'nivel-de-optimizacion',
  ],
  fuentes: [
    '04-libro-2026-beej-c',
    '04-libro-2024-modern-c',
    '04-especificacion-2024-wg14-c23-n3220',
    '06-2026-gcc-using-gnu-compiler-collection',
  ],
  lecturas: [
    '07-book-1991-the-c-book',
    '07-course-2014-mit-6s096-lec01',
    '04-ref-1988-kernighan-ritchie-c-2e',
  ],
  hilos: ['particulas'],
});

const loIndecidible = planificar({
  id: 'lo-indecidible',
  titulo: 'Lo que ninguna máquina puede decidir',
  pregunta: '¿Puede un compilador avisarme siempre que use una variable sin valor, y solo entonces?',
  promesa:
    'Sabrás explicar qué es una máquina de Turing, por qué ningún programa puede decidir si otro termina y por qué, según el teorema de Rice, cualquier analizador que siempre acaba tiene que avisar de más o callar de más.',
  bloques: ['A'],
  temas: [
    {
      id: 'entscheidungsproblem',
      compromiso:
        'Qué preguntaba Hilbert con el Entscheidungsproblem (si existe un procedimiento mecánico que decida cualquier enunciado) y por qué, para responder que no, había que definir antes qué es «mecánico».',
    },
    {
      id: 'maquina-de-turing',
      compromiso:
        'Cómo es una máquina de Turing (cinta, cabeza, estados y tabla), de dónde la sacó Turing (una persona que calcula con papel y memoria limitada) y cómo funciona su primer ejemplo, que escribe 0 1 0 1 sin parar.',
    },
    {
      id: 'maquina-universal',
      compromiso:
        'Por qué una tabla puede ser el dato de otra máquina y qué hace la máquina universal, un programa que lee y ejecuta programas, de donde salen el programa almacenado y los compiladores.',
    },
    {
      id: 'tesis-de-church-turing',
      compromiso:
        'Qué dice la tesis de Church y Turing, por qué el cálculo λ y las máquinas de Turing llegan al mismo límite y por qué la tesis es una afirmación sobre qué significa calcular y no un teorema.',
    },
    {
      id: 'argumento-diagonal',
      compromiso:
        'Cómo se demuestra que el problema de la parada no tiene solución: si existiera un decisor, se podría escribir un programa que le pregunta por sí mismo y hace lo contrario de lo que responde.',
    },
    {
      id: 'reducciones',
      compromiso:
        'Cómo se demuestra que otro problema es indecidible convirtiendo el de la parada en él, con una reducción hecha paso a paso.',
    },
    {
      id: 'decidible-y-semidecidible',
      compromiso:
        'Qué separa lo decidible de lo semidecidible, donde se puede confirmar el sí pero no siempre el no, y de lo que ni siquiera se puede reconocer.',
    },
    {
      id: 'teorema-de-rice',
      compromiso:
        'Qué dice el teorema de Rice (toda propiedad no trivial de lo que hace un programa es indecidible) y por qué no afecta a las propiedades del texto, como si una función contiene un `goto`.',
    },
    {
      id: 'compilador-y-analizador',
      compromiso:
        'Qué es un compilador y qué es un analizador estático: programas que leen otros programas sin ejecutarlos y que, por eso mismo, chocan con el teorema de Rice.',
    },
    {
      id: 'aproximar-por-exceso-o-por-defecto',
      compromiso:
        'Por qué un analizador que siempre termina tiene que elegir entre avisar de más (falsos positivos, sin dejar pasar ningún fallo de la clase que busca) o callar de más (falsos negativos), con el aviso de Clang 21 `-Wconditional-uninitialized` y el silencio de GCC 15.2 en los dos programas del arranque.',
    },
    {
      id: 'quien-elige-que',
      compromiso:
        'Qué eligen en la práctica los comprobadores de tipos, los avisos del compilador, los analizadores estáticos y los sanitizadores, que en vez de razonar sobre el programa lo ejecutan y miran lo que pasa.',
    },
    {
      id: 'reglas-que-siempre-acaban',
      compromiso:
        'Qué decisión toma el lector para el mini-lenguaje «L» que controlará las partículas: admitir bucles sin cota y renunciar a garantizar que cada regla acaba, o limitar los bucles y perder expresividad.',
    },
  ],
  prerrequisitos: ['que-es-calcular', 'leer-un-programa'],
  dialogaCon: ['programa-almacenado', 'optimizacion', 'pruebas-que-buscan'],
  hitos: ['ms-1936-turing-computability'],
  hiperaristas: ['he-causal-evolutionary-spine-1936-2026'],
  laminas: ['lam-maquina-de-turing', 'lam-mapa-de-lo-decidible'],
  instrumentos: [
    'ins-maquina-de-turing',
    'ins-diagonal-contra-un-decisor',
    'ins-analizador-por-exceso-o-por-defecto',
  ],
  terminos: [
    'maquina-de-turing',
    'maquina-universal',
    'tesis-de-church-turing',
    'problema-de-la-parada',
    'decidible',
    'reduccion',
    'teorema-de-rice',
    'analisis-estatico',
    'falso-positivo',
    'falso-negativo',
  ],
  fuentes: [
    'turing-1936-computable-numbers',
    'erickson-2018-turing-machines',
    'erickson-2018-undecidable',
    '06-1969-hoare-axiomatic-basis-computer-programming',
    '06-2026-gcc-using-gnu-compiler-collection',
    '09-2026-jls27',
    '04-paper-2015-stepanov-msan-2015',
    '04-especificacion-2024-wg14-c23-n3220',
  ],
  lecturas: ['ref-rice-1953-recursively-enumerable', 'ref-sipser-2012-theory-computation'],
  hilos: ['mini-lenguaje'],
});

const costeYComplejidad = planificar({
  id: 'coste-y-complejidad',
  titulo: 'Cuánto cuesta calcular',
  pregunta: 'Mi programa es correcto y termina: ¿por qué con una entrada grande no acaba nunca?',
  promesa:
    'Sabrás contar los pasos de un algoritmo según el tamaño de la entrada, comparar órdenes de crecimiento con O, Ω y Θ, decir qué máquina imaginaria hay detrás de cada cuenta y reconocer cuándo ese modelo no ve lo que de verdad cuesta en tu ordenador.',
  bloques: ['A'],
  temas: [
    {
      id: 'fibonacci-que-no-acaba',
      compromiso:
        'Por qué la definición de Fibonacci programada tal cual es correcta y termina y aun así no acabaría con n = 200: la cuenta de Dasgupta, Papadimitriou y Vazirani, que da al menos 2¹³⁸ pasos.',
    },
    {
      id: 'contar-pasos',
      compromiso:
        'Por qué se cuentan operaciones en función del tamaño de la entrada y no segundos, y qué se gana y qué se pierde al hacerlo.',
    },
    {
      id: 'potencias-y-logaritmos',
      compromiso:
        'Lo mínimo de potencias de dos y logaritmos para el resto del libro: duplicar, partir por la mitad, cuántas veces cabe una cosa en otra y log₂ n como número de mitades.',
    },
    {
      id: 'ordenes-de-magnitud',
      compromiso:
        'Qué tamaños y tiempos maneja un ordenador real (nanosegundos, millones y miles de millones de operaciones por segundo) para saber a ojo qué es rápido y qué no.',
    },
    {
      id: 'ordenes-de-crecimiento',
      compromiso:
        'Cómo crecen n, n log n, n² y 2ⁿ, con tablas de tiempos calculadas, y por qué ninguna mejora del hardware rescata un algoritmo exponencial.',
    },
    {
      id: 'o-omega-y-theta',
      compromiso:
        'Qué significan O, Ω y Θ con su definición exacta, qué esconde la constante y por qué O es una cota gruesa por arriba.',
    },
    {
      id: 'peor-medio-y-mejor-caso',
      compromiso:
        'De qué entrada se habla al decir peor caso, caso medio o mejor caso, con la búsqueda lineal como ejemplo, y por qué el caso medio exige suponer cómo se reparten las entradas.',
    },
    {
      id: 'modelo-ram',
      compromiso:
        'Qué máquina imaginaria hay detrás de cada cuenta: el modelo RAM, con celdas de memoria sin límite y cada instrucción a coste uno.',
    },
    {
      id: 'palabra-ram',
      compromiso:
        'Por qué importa cuántas cifras binarias caben en una celda (el modelo de palabra-RAM) y por qué sumar o multiplicar números de miles de cifras no cuesta un paso.',
    },
    {
      id: 'cuando-el-modelo-miente',
      compromiso:
        'Por qué sumar los mismos números en orden o barajados cuesta las mismas operaciones y tarda distinto: el modelo RAM no ve la memoria.',
    },
    {
      id: 'modelo-de-memoria-externa',
      compromiso:
        'Cómo cuenta el modelo de memoria externa (con N, M y B) bloques movidos en vez de operaciones, y por qué recorrer N datos cuesta N/B.',
    },
    {
      id: 'p-y-np',
      compromiso:
        'Qué son P y NP a partir de problemas de búsqueda, en los que comprobar una solución es rápido y encontrarla quizá no, qué es un problema NP-completo y qué sigue sin saberse.',
    },
    {
      id: 'lo-que-no-dice-la-complejidad',
      compromiso:
        'Qué se queda fuera de la complejidad asintótica (las constantes, las entradas pequeñas y la memoria) y por qué el resto del volumen mide lo que cuesta de verdad un paso.',
    },
  ],
  prerrequisitos: ['que-es-calcular', 'leer-un-programa'],
  dialogaCon: ['jerarquia-de-caches', 'datos-y-cache', 'programacion-dinamica'],
  hiperaristas: ['he-dsa-and-cache-conscious-layouts'],
  laminas: ['lam-tres-modelos-de-coste', 'lam-curvas-de-crecimiento'],
  instrumentos: ['ins-contador-de-pasos', 'ins-memoria-externa'],
  terminos: [
    'potencia-de-dos',
    'logaritmo',
    'orden-de-crecimiento',
    'notacion-asintotica',
    'caso-peor',
    'caso-medio',
    'modelo-de-coste',
    'palabra-ram',
    'modelo-de-memoria-externa',
    'clase-p',
    'clase-np',
  ],
  fuentes: [
    'dpv-2006-ch00',
    'dpv-2006-ch01',
    'dpv-2006-ch02',
    'dpv-2006-ch08',
    'erickson-algorithms-2019',
    'shaffer-2013-dsa-cpp-3ed',
    'slotin-2022-alg-08_external_memory_model',
    'mit-6851-lec7',
  ],
});

const enteros = planificar({
  id: 'enteros',
  titulo: 'Cómo se guarda un entero',
  pregunta:
    '¿Por qué `x + 1 > x` puede ser falso en la máquina y aun así el compilador da por hecho que siempre es verdadero?',
  promesa:
    'Sabrás leer y escribir números en binario y en hexadecimal, explicar cómo guarda una máquina los enteros con y sin signo, cuándo se desbordan y qué promete C, y qué no promete, cuando eso ocurre.',
  bloques: ['A'],
  temas: [
    {
      id: 'notacion-posicional',
      compromiso:
        'Cómo funciona la notación posicional en base diez y en base dos, donde cada cifra pesa una potencia de la base, y cómo pasar un número de una base a otra.',
    },
    {
      id: 'bit',
      compromiso:
        'Qué es un bit, de dónde sale la palabra (Shannon la atribuye en 1948 a John Tukey) y por qué n bits distinguen 2ⁿ casos.',
    },
    {
      id: 'hexadecimal',
      compromiso:
        'Por qué los programadores escriben en hexadecimal (cuatro bits por cifra) y cómo se pasa a mano de binario a hexadecimal y al revés.',
    },
    {
      id: 'byte-y-palabra',
      compromiso:
        'Qué es un byte, por qué hoy tiene ocho bits (C exige al menos ocho en `CHAR_BIT`) y qué es una palabra, el tamaño con el que una máquina trabaja de una vez.',
    },
    {
      id: 'sin-signo-y-modulo',
      compromiso:
        'Por qué sumar enteros sin signo de n bits es sumar módulo 2ⁿ, como un cuentakilómetros que vuelve a cero.',
    },
    {
      id: 'lo-que-no-cabe',
      compromiso:
        'Las tres maneras de tratar un resultado que no cabe que ya enumeraba Hoare en 1969 (dar error, quedarse en el tope o seguir con aritmética modular) y cuál eligió el hardware.',
    },
    {
      id: 'complemento-a-dos',
      compromiso:
        'Cómo se escriben los negativos en signo y magnitud, en complemento a uno y en complemento a dos, y por qué ganó el complemento a dos: el mismo circuito suma con y sin signo. C23 ya solo admite este.',
    },
    {
      id: 'restar-sumando',
      compromiso:
        'Cómo se resta invirtiendo los bits y sumando uno, que es exactamente lo que hará el sumador de puertas lógicas.',
    },
    {
      id: 'acarreo-y-desbordamiento',
      compromiso:
        'Cuándo hay acarreo (la suma sin signo no cabe) y cuándo hay desbordamiento (la suma con signo no cabe), y por qué el procesador los avisa con dos bits distintos.',
    },
    {
      id: 'extension-de-signo',
      compromiso:
        'Cómo se pasa un entero de 8 a 32 bits sin cambiar su valor, con extensión de signo o de ceros según tenga signo o no.',
    },
    {
      id: 'desplazamientos',
      compromiso:
        'Qué hacen los desplazamientos lógico y aritmético, por qué desplazar k posiciones multiplica por 2ᵏ y por qué `x >> 1` no es `x / 2` cuando x es negativo, visto en el ensamblador de tres ISA.',
    },
    {
      id: 'operadores-de-bits',
      compromiso:
        'Qué hacen `&`, `|`, `^` y `~` bit a bit, cómo se lee, se enciende, se apaga o se cambia un bit con una máscara (`x & (1u << k)`, `x |= 1u << k`, `x &= ~(1u << k)`, `x ^= 1u << k`), y por qué ese `&` de dos operandos no tiene nada que ver con `&&` ni con el `&` que da la dirección de un objeto.',
    },
    {
      id: 'dividir-enteros',
      compromiso:
        'Cómo dividen las máquinas enteros (truncando hacia cero, con el signo del resto) y qué pasa con el único cociente que no cabe, `INT_MIN / -1`: x86 lanza una excepción del procesador y en RISC-V el resultado es el propio dividendo.',
    },
    {
      id: 'tipos-enteros-de-c',
      compromiso:
        'Por qué los tipos enteros de C no tienen un tamaño universal (la norma solo fija mínimos, y en x86-64 conviven LP64 e ILP32) y para qué existen `int8_t` a `int64_t`.',
    },
    {
      id: 'mezclar-con-y-sin-signo',
      compromiso:
        'Por qué `-1 < 0u` es falso en C y qué conversiones hace el lenguaje al mezclar enteros con y sin signo.',
    },
    {
      id: 'desbordar-con-signo-en-c',
      compromiso:
        'Por qué desbordar un entero con signo en C es comportamiento indefinido y cómo eso permite a GCC 15.2, incluso con `-O0`, y a Clang 21 cuando optimiza convertir `x + 1 > x` en «devuelve 1», mientras que con `-fwrapv` la misma línea devuelve 0 para `INT_MAX`.',
    },
    {
      id: 'escribir-el-minimo',
      compromiso: 'Por qué `limits.h` define `INT_MIN` como `-2147483647-1` y no como `-2147483648`.',
    },
    {
      id: 'enteros-bit-a-bit',
      compromiso:
        'Cómo se cambia un entero bit a bit en el laboratorio de representación y se ve en el momento cuándo un mismo patrón de bits significa un número u otro, con signo o sin él, y cuándo se desborda.',
    },
  ],
  prerrequisitos: ['coste-y-complejidad'],
  dialogaCon: ['sumar-con-puertas', 'coma-flotante', 'comportamiento-indefinido'],
  hitos: ['ms-1948-shannon-information-theory'],
  laboratorios: ['lab01'],
  laminas: ['lam-rueda-del-complemento-a-dos'],
  instrumentos: ['ins-cambio-de-base'],
  rayosx: ['rx-dividir-entre-dos'],
  terminos: [
    'bit',
    'byte',
    'palabra',
    'sistema-binario',
    'hexadecimal',
    'entero-sin-signo',
    'complemento-a-dos',
    'acarreo',
    'desbordamiento-aritmetico',
    'extension-de-signo',
    'desplazamiento-de-bits',
    'mascara-de-bits',
  ],
  fuentes: [
    'cmu-15213-2015-02-bits-ints',
    'dive-into-systems-2020-c4-signed',
    'csapp3e-2014-waside-tmin',
    'shannon-1948-mathematical-theory-communication',
    '06-1969-hoare-axiomatic-basis-computer-programming',
    '04-especificacion-2024-wg14-c23-n3220',
    'system-v-2025-amd64-psabi',
    'riscv-2026-isa-spec',
    'intel-2025-sdm-vol2a',
    '06-2013-wang-et-al-optimization-safe-systems-stack',
    '05-1975-ritchie-c-reference-manual',
    '05-1993-ritchie-hopl2-development-of-c-language-pdf',
    'intel-2026-sdm-vol1',
    '09-2026-python-library-stdtypes',
    'von-neumann-1945-edvac',
    'arm-2010-cortex-m4-dgug',
    '06-2026-gcc-using-gnu-compiler-collection',
    'arm-2026-aapcs64',
    '04-guia_curso-2010-regehr-ub',
    '04-guia_curso-2011-lattner-ub',
    '07-spec-2023-wg21-cpp23-n4950',
    '09-2026-jls27',
    '10-2026-the-rust-reference-print',
  ],
  lecturas: ['jorgensen-2020-x86-64-assembly-ubuntu', 'carter-2019-pc-assembly-language'],
});

const transistoresYPuertas = planificar({
  id: 'transistores-y-puertas',
  titulo: 'Del interruptor a la puerta',
  pregunta: '¿Qué hay dentro del chip que hace que un 0 y un 1 sean algo físico y no una idea?',
  promesa:
    'Sabrás explicar cómo un interruptor controlado por tensión se convierte en una puerta lógica, por qué con una sola clase de puerta se puede construir cualquier función de bits y por qué cada cambio de un 0 a un 1 cuesta tiempo y energía.',
  bloques: ['A'],
  temas: [
    {
      id: 'lo-minimo-de-electricidad',
      compromiso:
        'Lo mínimo de electricidad que se usa después: tensión, corriente, circuito abierto y cerrado, y un condensador que se carga y se descarga.',
    },
    {
      id: 'reles-y-shannon',
      compromiso:
        'Cómo un relé, un interruptor que acciona otro, permitió a Shannon en 1938 tratar los circuitos de las centralitas como lógica de proposiciones: serie y paralelo como operaciones, con su convención de llamar 0 al contacto cerrado.',
    },
    {
      id: 'algebra-de-boole',
      compromiso:
        'Qué son Y, O y NO, qué dicen las leyes de De Morgan y por qué una tabla de verdad describe por completo una función de pocas entradas.',
    },
    {
      id: 'dos-niveles',
      compromiso:
        'Por qué los circuitos digitales usan dos niveles de tensión y no diez: los márgenes de ruido y la zona prohibida, con las cifras de un microcontrolador TM4C123 a 3,3 V, y cómo cada puerta deja otra vez la señal en un nivel limpio.',
    },
    {
      id: 'el-bit-en-el-cable',
      compromiso:
        'Cómo un nivel alto o bajo de tensión es un bit y por qué, como escribió Shannon en 1948, cualquier dispositivo con dos estados estables puede guardar uno.',
    },
    {
      id: 'transistor-como-interruptor',
      compromiso:
        'Cómo un transistor MOS conduce o deja de conducir según la tensión en su puerta, y cuándo lo hacen el nMOS y el pMOS.',
    },
    {
      id: 'inversor-cmos',
      compromiso:
        'Cómo es el inversor CMOS, con un pMOS arriba y un nMOS abajo, y por qué en reposo no hay camino de la alimentación a tierra.',
    },
    {
      id: 'nand-y-nor',
      compromiso:
        'Cómo se construyen las puertas NAND y NOR con cuatro transistores CMOS, por qué los pMOS van arriba y los nMOS abajo, qué se estropea si se cambian de sitio y por qué una Y cuesta dos transistores más que una NAND.',
    },
    {
      id: 'universalidad',
      compromiso:
        'Por qué con puertas NAND se puede hacer NO, Y, O y cualquier tabla de verdad (como suma de productos), y por qué un XOR necesita exactamente cuatro NAND de dos entradas, comprobado probando todas las combinaciones.',
    },
    {
      id: 'retardo-de-una-puerta',
      compromiso:
        'Por qué cambiar de nivel lleva tiempo: cada puerta tiene que cargar la capacidad de las puertas que la siguen.',
    },
    {
      id: 'energia-de-conmutar',
      compromiso:
        'Por qué cada carga y descarga gasta energía, que acaba convertida en calor, por qué un circuito CMOS casi solo gasta al conmutar (más una fuga) y qué relación tiene eso con la frecuencia del reloj.',
    },
    {
      id: 'ley-de-moore',
      compromiso:
        'Qué observó Moore sobre cuántos transistores caben en un chip, con sus palabras tal como las cita Intel, cada cuánto se duplicaron de verdad según la tabla del propio manual y cuántos tienen los chips de los últimos años.',
    },
  ],
  prerrequisitos: ['enteros'],
  dialogaCon: ['circuitos-con-memoria', 'segmentacion'],
  hitos: ['ms-1938-shannon-boolean-circuits'],
  laminas: ['lam-inversor-cmos', 'lam-rele-de-shannon'],
  instrumentos: ['ins-mesa-de-puertas', 'ins-niveles-logicos'],
  terminos: [
    'transistor',
    'cmos',
    'puerta-logica',
    'algebra-de-boole',
    'tabla-de-verdad',
    'margen-de-ruido',
    'ley-de-moore',
  ],
  fuentes: [
    'shannon-1938-relay-switching',
    'csapp3e-2014-waside-boolean',
    'valvano-2014-ebook-c04-digital-logic',
    'dive-into-systems-2020-c5-gates',
    'shannon-1948-mathematical-theory-communication',
    'intel-2026-sdm-vol1',
    '02-bakhvalov-2024-perf-book-2ed',
    '17-2025-eijkhout-intro-hpc-vol1',
    '17-2025-nvidia-rtx-blackwell-whitepaper',
  ],
});

const sumarConPuertas = planificar({
  id: 'sumar-con-puertas',
  titulo: 'De la puerta a la suma',
  pregunta:
    '¿Cómo suma un procesador dos números de 64 bits y cuánto tiene que esperar a que el resultado esté listo?',
  promesa:
    'Sabrás construir con puertas un sumador, un restador, un multiplexor y una ALU, y explicar por qué el acarreo que recorre todas las cifras marca cuánto tarda una suma y cómo se acorta esa espera.',
  bloques: ['A'],
  temas: [
    {
      id: 'circuito-combinacional',
      compromiso:
        'Qué es un circuito combinacional, cuya salida depende solo de las entradas de ahora, y cómo cualquier tabla de verdad se convierte en puertas y se simplifica.',
    },
    {
      id: 'decodificador',
      compromiso:
        'Cómo un decodificador convierte n entradas en la elección de una salida entre 2ⁿ, que es como se elegirá una fila de memoria.',
    },
    {
      id: 'multiplexor',
      compromiso:
        'Cómo un multiplexor deja pasar una de varias entradas según una señal de selección: el «si» del hardware, que calcula los dos caminos y se queda con uno.',
    },
    {
      id: 'sumador-de-shannon',
      compromiso:
        'Cómo diseñó Shannon en 1938 un sumador en base dos hecho de relés y por qué defendía la base dos: el circuito sale mucho más sencillo.',
    },
    {
      id: 'suma-de-una-cifra',
      compromiso:
        'Cómo la suma binaria de una cifra se escribe como una tabla de verdad con tres entradas (a, b y el acarreo que llega) y dos salidas.',
    },
    {
      id: 'sumador-completo',
      compromiso:
        'Cómo se construyen el semisumador y el sumador completo (la suma es un XOR y el acarreo es la mayoría) y por qué bastan nueve NAND por bit compartiendo puertas.',
    },
    {
      id: 'sumador-en-cascada',
      compromiso:
        'Cómo se encadenan ocho sumadores completos para sumar bytes, con el acarreo de entrada a 0 y el de salida convertido en una bandera.',
    },
    {
      id: 'camino-critico-de-la-suma',
      compromiso:
        'Qué es el retardo de propagación y por qué el peor caso de un sumador en cascada es el acarreo que recorre todas las cifras, como en 0111…1 + 1, con un tiempo que crece con el número de bits.',
    },
    {
      id: 'restar-con-el-sumador',
      compromiso:
        'Cómo resta el mismo sumador invirtiendo b con puertas XOR y metiendo un 1 como acarreo de entrada, y por qué el desbordamiento con signo es el XOR de los dos últimos acarreos, comprobado en las 65 536 parejas de ocho bits.',
    },
    {
      id: 'anticipar-el-acarreo',
      compromiso:
        'Cómo se anticipa el acarreo con las señales de generar y propagar para no esperar cifra a cifra, y qué se paga a cambio en número de puertas.',
    },
    {
      id: 'comparador-y-desplazador',
      compromiso:
        'Cómo se hacen un comparador de igualdad con XOR y NOR y un desplazador de barril con capas de multiplexores.',
    },
    {
      id: 'alu',
      compromiso:
        'Cómo es una ALU: varias unidades calculan a la vez, un multiplexor gobernado por el código de operación elige el resultado y salen señales de cero y de acarreo, las primeras banderas.',
    },
  ],
  prerrequisitos: ['transistores-y-puertas', 'enteros'],
  dialogaCon: ['leer-ensamblador', 'segmentacion'],
  laminas: ['lam-alu-de-cuatro-bits', 'lam-multiplexor-y-decodificador'],
  instrumentos: ['ins-carrera-del-acarreo', 'ins-tabla-a-circuito'],
  terminos: [
    'circuito-combinacional',
    'decodificador',
    'multiplexor',
    'sumador',
    'camino-critico',
    'alu',
    'bandera',
  ],
  fuentes: [
    'shannon-1938-relay-switching',
    'valvano-2014-ebook-c04-digital-logic',
    'dive-into-systems-2020-c5-cpu',
    'dpv-2006-ch01',
    'intel-2026-sdm-vol1',
    'agner-fog-2026-microarchitecture',
    'arm-2010-cortex-m4-dgug',
  ],
  lecturas: ['cmu-15213-2015-02-bits-ints', 'ref-nisan-schocken-2021-nand2tetris'],
});

const circuitosConMemoria = planificar({
  id: 'circuitos-con-memoria',
  titulo: 'Circuitos que recuerdan',
  pregunta:
    'Si una puerta olvida en cuanto cambian sus entradas, ¿dónde guarda el procesador lo que acaba de calcular?',
  promesa:
    'Sabrás explicar cómo se guarda un bit con puertas realimentadas, qué hace el reloj, por qué el camino más lento fija la frecuencia y cómo están hechos un registro, una máquina de estados en hardware y una celda de SRAM.',
  bloques: ['A'],
  temas: [
    {
      id: 'realimentacion',
      compromiso:
        'Por qué dos inversores conectados en anillo tienen dos estados estables y se quedan en el que estén, y cómo la realimentación convierte un circuito combinacional en uno secuencial, cuya salida depende también de lo que guarda.',
    },
    {
      id: 'biestable-sr',
      compromiso:
        'Cómo funciona el biestable SR hecho con dos NAND (poner a 1, poner a 0 y mantener), cuál es la combinación prohibida y por qué el resultado es impredecible si se sueltan las dos entradas a la vez.',
    },
    {
      id: 'latch-d',
      compromiso:
        'Qué hace un latch D: mientras la señal de permiso está activa, la salida copia la entrada, y al quitarla se queda con el último valor.',
    },
    {
      id: 'reloj',
      compromiso:
        'Qué es el reloj de un circuito (un oscilador de cristal cuyo ritmo multiplica un PLL) y cómo se relacionan frecuencia y periodo, de los nanosegundos a los gigahercios.',
    },
    {
      id: 'biestable-por-flanco',
      compromiso:
        'Cómo un biestable activado por flanco guarda el dato en el instante del flanco de subida e ignora la entrada el resto del ciclo, como los ocho que lleva un 74HC374.',
    },
    {
      id: 'registro-y-acumulador',
      compromiso:
        'Qué es un registro (varios biestables con el mismo reloj que guardan una palabra) y cómo un acumulador hecho con una ALU, un registro y un reloj suma una lista de números.',
    },
    {
      id: 'ciclo-y-camino-critico',
      compromiso:
        'Por qué entre dos flancos la señal tiene que atravesar toda la lógica combinacional y llegar antes del siguiente, y por qué el camino más lento fija el periodo mínimo del reloj.',
    },
    {
      id: 'medir-un-ciclo',
      compromiso:
        'Cómo se mide un ciclo de reloj desde un programa con una cadena de sumas dependientes, que en el anfitrión tarda unos 0,25 ns por suma, o sea, unos 4 GHz.',
    },
    {
      id: 'maquina-de-estados-en-hardware',
      compromiso:
        'Cómo se construye una máquina de estados con un registro de estado, la lógica del estado siguiente y la de salida, con el contador del aparcamiento hecho de biestables, en versión Moore y Mealy.',
    },
    {
      id: 'banco-de-registros',
      compromiso:
        'Cómo es un banco de registros: un decodificador elige cuál se escribe y dos multiplexores leen dos a la vez.',
    },
    {
      id: 'celda-sram',
      compromiso:
        'Cómo es la celda SRAM de seis transistores (dos inversores cruzados y dos transistores de acceso, con su línea de palabra y sus líneas de bit) y cómo se lee y se escribe.',
    },
    {
      id: 'volatil-y-no-volatil',
      compromiso:
        'Por qué la SRAM pierde el dato al quitarle la alimentación pero no necesita refresco, y en qué se distinguen la ROM y la flash, que lo conservan.',
    },
  ],
  prerrequisitos: ['sumar-con-puertas'],
  dialogaCon: ['que-es-calcular', 'dram'],
  laminas: [
    'lam-biestable-sr-con-nand',
    'lam-celda-sram-de-seis-transistores',
    'lam-maquina-de-estados-en-hardware',
  ],
  instrumentos: ['ins-biestable-paso-a-paso', 'ins-reloj-y-camino-critico'],
  terminos: [
    'realimentacion',
    'latch',
    'biestable',
    'reloj',
    'registro',
    'ciclo-de-reloj',
    'circuito-secuencial',
    'banco-de-registros',
    'celda-sram',
  ],
  fuentes: [
    'von-neumann-1945-edvac',
    'valvano-2014-ebook-c04-digital-logic',
    'valvano-2014-ebook-c10-fsm',
    'dive-into-systems-2020-c5-cpu',
    'patterson-ditzel-1980-case-for-risc',
    'agner-fog-2025-instruction-tables',
    'riscv-2026-isa-spec',
    'drepper-2007-memory',
    'shannon-1948-mathematical-theory-communication',
    'lee-seshia-2025-embedded-systems-2ed',
  ],
});

const programaAlmacenado = planificar({
  id: 'programa-almacenado',
  titulo: 'La máquina que guarda sus propias instrucciones',
  pregunta:
    '¿Por qué el programa y los datos están en la misma memoria, y qué hace el procesador con cada número que lee de ella?',
  promesa:
    'Sabrás explicar la idea del programa almacenado, qué son una dirección y una instrucción, cómo ejecuta una CPU mínima el ciclo de buscar, decodificar y ejecutar, y qué es el cuello de botella entre procesador y memoria del que hablaba Backus.',
  bloques: ['A'],
  temas: [
    {
      id: 'programar-era-cablear',
      compromiso:
        'Cómo se le daban las órdenes a una máquina de calcular en 1945, en tarjetas, en cinta o cableadas en paneles, y qué propuso von Neumann en el «First Draft» que firmó el 30 de junio de aquel año.',
    },
    {
      id: 'memoria-y-direccion',
      compromiso:
        'Qué es la memoria de una máquina, una fila de celdas numeradas de tamaño fijo, y la diferencia entre la dirección de una celda y lo que contiene.',
    },
    {
      id: 'un-solo-organo',
      compromiso:
        'Por qué von Neumann propuso una sola memoria para instrucciones y datos, tratada «as one organ», y qué significa que para la máquina no haya diferencia entre un programa y sus datos.',
    },
    {
      id: 'instruccion-como-numero',
      compromiso:
        'Cómo una instrucción es un número formado por un código de operación y una dirección, y por qué el mismo número puede leerse como dato o como orden.',
    },
    {
      id: 'organos-del-procesador',
      compromiso:
        'De qué está hecho un procesador (registros, ALU y unidad de control), qué es el camino de datos por el que pasan los valores entre ellos y para qué sirven el contador de programa y el registro de instrucción.',
    },
    {
      id: 'buscar-decodificar-ejecutar',
      compromiso:
        'Cómo funciona el ciclo de buscar, decodificar y ejecutar en una CPU mínima, ciclo de reloj a ciclo de reloj.',
    },
    {
      id: 'saltos',
      compromiso:
        'Cómo un salto cambia el contador de programa, cómo un salto condicional consulta la bandera de cero y cómo con esas dos piezas se escribe un bucle.',
    },
    {
      id: 'un-programa-completo',
      compromiso:
        'Cómo se escribe, se carga y se ejecuta paso a paso en la CPU mínima un programa que suma una lista de números.',
    },
    {
      id: 'codigo-que-se-modifica',
      compromiso:
        'Por qué con un programa almacenado una instrucción puede reescribir otra, cómo se usaba eso para recorrer una lista antes de que existieran los registros índice, cómo lo impide hoy el sistema operativo por defecto y cómo se le pide que lo permita, comprobado en el anfitrión.',
    },
    {
      id: 'cuello-de-botella',
      compromiso:
        'Qué llamó Backus en 1978 el cuello de botella de von Neumann, un tubo que pasa una palabra cada vez entre procesador y memoria, y por qué esa idea reaparece en todo el volumen.',
    },
    {
      id: 'harvard',
      compromiso:
        'Qué cambia en una arquitectura Harvard, con memorias separadas para código y datos, y por qué la usan muchos microcontroladores.',
    },
    {
      id: 'entrada-y-salida',
      compromiso:
        'Cómo preveía el informe de 1945 la entrada y la salida con sus órganos I y O, y qué tiene que ver con cómo se conectan hoy los periféricos.',
    },
  ],
  prerrequisitos: ['circuitos-con-memoria'],
  dialogaCon: ['lo-indecidible', 'cache', 'sin-sistema-operativo'],
  hitos: ['ms-1945-von-neumann-edvac'],
  hiperaristas: ['he-causal-evolutionary-spine-1936-2026'],
  laminas: ['lam-cpu-minima', 'lam-organos-del-edvac'],
  instrumentos: ['ins-cpu-minima', 'ins-cuello-de-botella'],
  terminos: [
    'programa-almacenado',
    'memoria',
    'direccion',
    'instruccion',
    'codigo-de-operacion',
    'contador-de-programa',
    'ciclo-de-instruccion',
    'camino-de-datos',
    'salto',
    'arquitectura-harvard',
  ],
  fuentes: [
    'von-neumann-1945-edvac',
    'bartlett-2004-programming-ground-up',
    '05-1978-backus-liberated-from-von-neumann-style',
    'dive-into-systems-2020-c5-cpu',
    '05-2005-wirth-good-ideas-through-the-looking-glass',
    'lee-seshia-2025-embedded-systems-2ed',
    'arm-2010-cortex-m4-dgug',
    'amd-2023-sog-zen4-57647',
    'intel-2025-sdm-vol2a',
    'intel-2026-sdm-vol3a',
    '03-especificacion-2025-man-man2_mprotect',
    '05-2003-aycock-brief-history-of-jit',
    'turing-1936-computable-numbers',
    '04-especificacion-2024-wg14-c23-n3220',
  ],
  lecturas: ['cmu-15213-2015-05-machine-basics', 'carter-2019-pc-assembly-language'],
});

const comaFlotante = planificar({
  id: 'coma-flotante',
  titulo: 'Números con coma',
  pregunta: '¿Por qué 0,1 + 0,2 no da 0,3 en casi ningún lenguaje?',
  promesa:
    'Sabrás leer un número de coma flotante bit a bit, explicar por qué 0,1 no existe en binario, cómo redondea cada operación y qué son el cero negativo, los infinitos, los NaN y los subnormales, y cuánto cuestan estos últimos.',
  bloques: ['A'],
  temas: [
    {
      id: 'no-bastan-los-enteros',
      compromiso:
        'Por qué no bastan los enteros para medidas y fracciones, y qué magnitudes hay que cubrir, de 10⁻³⁰⁰ a 10³⁰⁰.',
    },
    {
      id: 'coma-fija',
      compromiso:
        'Qué es la coma fija, un entero con una escala acordada, y por qué su rango y su precisión no cambian con el valor.',
    },
    {
      id: 'notacion-cientifica-en-base-dos',
      compromiso:
        'Cómo se escribe un número con signo, significando y exponente en base dos, y cómo lo explica Sanglard: una ventana entre dos potencias de dos y una posición dentro de ella.',
    },
    {
      id: 'formatos-de-ieee-754',
      compromiso:
        'Cómo son los formatos binary32 y binary64 de IEEE 754 (1 + 8 + 23 y 1 + 11 + 52 bits, con 24 y 53 bits de precisión), qué es el sesgo del exponente y qué es el bit oculto.',
    },
    {
      id: 'cuantos-flotantes-hay',
      compromiso:
        'Por qué en cada ventana entre dos potencias de dos caben los mismos valores (2²³ en binary32) y la distancia entre ellos se duplica de una ventana a la siguiente.',
    },
    {
      id: 'cero-coma-uno-no-existe',
      compromiso:
        'Por qué 0,1 no tiene representación exacta en binario, qué valor se guarda en su lugar (0,10000000000000000555… en un double) y por qué 0,1 + 0,2 da 0,30000000000000004.',
    },
    {
      id: 'redondeo',
      compromiso:
        'Cómo se redondea al más cercano con empate a par, cuáles son los otros tres modos, qué es una ulp y por qué cada operación básica se equivoca como mucho en media ulp.',
    },
    {
      id: 'ceros-e-infinitos',
      compromiso:
        'Por qué hay un cero positivo y otro negativo, qué pasa cuando un resultado se desborda y por qué 1/−0 da −∞.',
    },
    {
      id: 'nan',
      compromiso:
        'Qué operaciones dan NaN (las siete inválidas que enumera Kahan), cómo se propaga por los cálculos y por qué `x != x` sirve para detectarlo.',
    },
    {
      id: 'subnormales',
      compromiso:
        'Qué hueco queda alrededor del cero, cómo lo rellenan los subnormales con un desbordamiento gradual y por qué el menor double positivo, unos 4,94·10⁻³²⁴, es un único bit a 1.',
    },
    {
      id: 'lo-que-cuestan-los-subnormales',
      compromiso:
        'Cuánto cuesta operar con subnormales en Zen 4 (unos ciclos más por operación, según Agner Fog y medido en el anfitrión) y qué hacen los modos FTZ y DAZ, que los convierten en cero.',
    },
    {
      id: 'ordenar-flotantes-como-enteros',
      compromiso:
        'Por qué los flotantes positivos quedan en el mismo orden que sus bits leídos como enteros, como señala Kahan, y para qué se aprovecha eso.',
    },
    {
      id: 'enteros-dentro-de-un-double',
      compromiso:
        'Qué enteros caben exactamente en un double (todos hasta 2⁵³) y qué pasa al convertir uno mayor.',
    },
    {
      id: 'flotantes-bit-a-bit',
      compromiso:
        'Cómo se cambia en el laboratorio de representación cada campo de un flotante (signo, exponente y significando) para ver aparecer subnormales, infinitos y NaN, y el error de 0,1 + 0,2 bit a bit.',
    },
  ],
  prerrequisitos: ['enteros'],
  dialogaCon: ['error-numerico', 'viaje-de-una-suma'],
  laboratorios: ['lab01'],
  laminas: ['lam-anatomia-de-un-double', 'lam-recta-de-los-flotantes'],
  instrumentos: ['ins-formato-a-medida'],
  terminos: [
    'coma-fija',
    'coma-flotante',
    'significando',
    'exponente-sesgado',
    'redondeo',
    'ulp',
    'subnormal',
    'nan',
  ],
  fuentes: [
    'goldberg-1991-floating-point',
    'kahan-1997-ieee754-status',
    'sanglard-2017-floating-point-visual',
    'agner-fog-2026-microarchitecture',
    'cmu-15213-2015-04-float',
  ],
  lecturas: ['dive-into-systems-2020-c4-floating-point', 'ref-ieee-754-2019'],
});

const errorNumerico = planificar({
  id: 'error-numerico',
  titulo: 'Cuando sumar está mal',
  pregunta:
    '¿Por qué la misma suma da otro resultado si cambio las opciones del compilador o la paso a la GPU?',
  promesa:
    'Sabrás estimar cuánto se equivoca un cálculo en coma flotante, reconocer la cancelación y los algoritmos inestables, sumar sin perder precisión, saber qué hacen la FMA y `-ffast-math` y decidir cuándo dos resultados distintos son igual de buenos.',
  bloques: ['A'],
  temas: [
    {
      id: 'medir-el-error',
      compromiso: 'Cómo se mide un error (absoluto, relativo y en ulps) y qué es el épsilon de máquina.',
    },
    {
      id: 'errores-que-se-acumulan',
      compromiso:
        'Por qué cada operación redondea una vez y cómo crece el error al encadenar operaciones, con diez millones de sumas de 0,1 en `float` que dan 1 087 937 en lugar de un millón.',
    },
    {
      id: 'cota-de-una-suma',
      compromiso:
        'Cómo se acota el error de una suma de n términos antes de hacerla: el factor (1 + δ) de cada redondeo, el paso de muchos factores a γ_n = nu / (1 − nu), la cota γ_n · Σ|x|, comprobada a mano con tres cifras decimales, y cuándo deja de servir.',
    },
    {
      id: 'la-suma-no-es-asociativa',
      compromiso:
        'Por qué (x + y) + z y x + (y + z) pueden dar resultados distintos en coma flotante, con tres `float` que suman 1,5 o 1,5000001 según el orden y la misma suma hecha en otro orden en el laboratorio de representación.',
    },
    {
      id: 'cancelacion-catastrofica',
      compromiso:
        'Qué es la cancelación catastrófica (al restar dos números casi iguales que ya traían error, solo queda el error), con el b² − 4ac de Goldberg, que se equivoca en 70 o en 700 ulps según cuál se tome, y en qué se diferencia de la cancelación benigna.',
    },
    {
      id: 'reescribir-para-no-cancelar',
      compromiso:
        'Cómo se reescribe una fórmula para no cancelar, con la versión alternativa de la ecuación de segundo grado y la fórmula del área de un triángulo de Kahan que recoge Goldberg.',
    },
    {
      id: 'condicionamiento-y-estabilidad',
      compromiso:
        'Qué diferencia hay entre un problema mal condicionado, que amplifica cualquier error de los datos, y un algoritmo inestable, que añade el suyo propio.',
    },
    {
      id: 'sumar-bien',
      compromiso:
        'Cómo se suma mejor por parejas y con la suma compensada de Kahan, qué cota de error garantiza para esta el teorema 8 de Goldberg y con qué listas falla.',
    },
    {
      id: 'fma',
      compromiso:
        'Qué hace una FMA, que calcula x·y + z con un solo redondeo, por qué es más exacta y por qué cambia los resultados respecto a redondear dos veces.',
    },
    {
      id: 'el-compilador-y-la-coma-flotante',
      compromiso:
        'Qué hace el compilador con la coma flotante cuando reasocia, cuando vectoriza con varios acumuladores o cuando se le pasa `-ffast-math`, que con GCC 15.2 deshace la suma de Kahan en el anfitrión.',
    },
    {
      id: 'reproducibilidad',
      compromiso:
        'Por qué el mismo programa da bits distintos según el orden de las sumas, el número de hilos, el uso de FMA, la precisión extendida del x87 o la biblioteca que calcula los senos, y qué cambia en una GPU de NVIDIA, donde cada instrucción lleva su modo de redondeo y no hay banderas de excepción de IEEE 754.',
    },
    {
      id: 'formatos-pequenos',
      compromiso:
        'Cómo son binary16, bfloat16 (8 bits de exponente y 7 de mantisa) y los FP8 E4M3 y E5M2, por qué se usan para entrenar redes neuronales y qué precio tienen, con el escalado por bloques de DeepSeek-V3.',
    },
    {
      id: 'medir-algo-mas-que-velocidad',
      compromiso:
        'Por qué Kahan criticaba en 1997 las pruebas que solo miden velocidad, «because speed is so much easier to measure than other qualities», y qué más hay que medir al comparar resultados numéricos.',
    },
    {
      id: 'particulas-que-no-coinciden',
      compromiso:
        'Por qué las partículas «P» calculadas en CPU y en GPU no darán los mismos bits y qué debe significar «equivalente» al compararlas: tolerancia en ulps, suma en orden fijo o suma compensada.',
    },
  ],
  prerrequisitos: ['coma-flotante'],
  dialogaCon: ['particulas-en-cpu', 'particulas-en-gpu', 'viaje-de-una-suma'],
  hitos: ['ms-1991-goldberg-floating-point'],
  hiperaristas: ['he-gpu-cuda-simt-and-ai-kernels'],
  laboratorios: ['lab01'],
  laminas: ['lam-suma-de-kahan', 'lam-un-redondeo-o-dos'],
  instrumentos: ['ins-cancelacion', 'ins-precision-reducida', 'ins-orden-de-suma'],
  terminos: [
    'error-relativo',
    'epsilon-de-maquina',
    'cota-de-error',
    'cancelacion-catastrofica',
    'condicionamiento',
    'estabilidad-numerica',
    'suma-compensada',
    'fma',
    'reproducibilidad-numerica',
    'bfloat16',
  ],
  fuentes: [
    'goldberg-1991-floating-point',
    'kahan-1997-ieee754-status',
    '17-2026-nvidia-floating-point-13-5',
    '17-2020-nvidia-ampere-a100-whitepaper',
    '17-2024-deepseek-v3-fp8-ptx-codesign',
  ],
  lecturas: ['sanglard-2017-floating-point-visual'],
  hilos: ['particulas'],
});

const bytesYTexto = planificar({
  id: 'bytes-y-texto',
  titulo: 'El orden de los bytes y el texto',
  pregunta:
    '¿Por qué un fichero escrito en una máquina se lee mal en otra, y por qué «café» acaba saliendo como «cafÃ©»?',
  promesa:
    'Sabrás explicar en qué orden se guardan los bytes de un número y cuándo importa, por qué los datos quieren estar alineados y cómo se guarda texto en UTF-8 byte a byte, con sus trampas de longitud y de normalización.',
  bloques: ['A'],
  temas: [
    {
      id: 'memoria-de-bytes',
      compromiso:
        'Por qué la memoria se ve como una fila de bytes numerados, qué es un byte según C23 y por qué `CHAR_BIT` vale 8 en casi todas partes.',
    },
    {
      id: 'orden-de-los-bytes',
      compromiso:
        'En qué orden se guardan los bytes de un valor que ocupa varios (little-endian y big-endian), qué hacen x86-64, RISC-V y el Cortex-M4, y qué es el orden de red.',
    },
    {
      id: 'guerras-santas',
      compromiso:
        'De dónde salen los nombres: Danny Cohen y su «On Holy Wars and a Plea for Peace» del 1 de abril de 1980, que los tomó de la guerra entre Lilliput y Blefuscu en los viajes de Gulliver.',
    },
    {
      id: 'cuando-importa-el-orden',
      compromiso:
        'Cuándo importa el orden de los bytes (al escribir ficheros, al mandar paquetes, al reinterpretar bytes) y cuándo no, para qué sirven `htonl` y compañía y cómo se lee un entero byte a byte sin depender de la máquina.',
    },
    {
      id: 'representacion-de-valor',
      compromiso:
        'Qué diferencia hay entre los bits que forman el valor de un objeto y los bytes que ocupa en memoria.',
    },
    {
      id: 'alineacion',
      compromiso:
        'Por qué un `int64_t` quiere empezar en una dirección múltiplo de 8, qué hace x86 con un acceso desalineado (lo permite, más lento si cruza una frontera), qué puede hacer RISC-V (atraparlo o ir muy despacio) y qué huecos deja eso dentro de una `struct`.',
    },
    {
      id: 'ascii-y-paginas-de-codigos',
      compromiso:
        'Cómo se convirtió el texto en números con ASCII de 7 bits y qué lío trajeron las páginas de códigos de 8 bits.',
    },
    {
      id: 'unicode',
      compromiso: 'Qué es Unicode y qué es un punto de código, de U+0000 a U+10FFFF.',
    },
    {
      id: 'utf-8-byte-a-byte',
      compromiso:
        'Cómo guarda UTF-8 cada punto de código en 1 a 4 bytes, por qué el primer byte dice cuántos vienen y los de continuación empiezan por `10`, y por qué un byte ASCII nunca aparece dentro de un carácter de varios bytes.',
    },
    {
      id: 'utf-8-en-un-mantel',
      compromiso:
        'Cómo nació UTF-8, que según Rob Pike se diseñó «in front of my eyes, on a placemat in a New Jersey diner» una noche de septiembre de 1992 con Ken Thompson escribiendo, y por qué Pike lo contó en 2003 para desmentir que lo hubiera diseñado IBM.',
    },
    {
      id: 'secuencias-invalidas',
      compromiso:
        'Qué son las secuencias UTF-8 inválidas, como la forma demasiado larga `c0 ae`, y qué problemas trae aceptarlas.',
    },
    {
      id: 'longitud-y-normalizacion',
      compromiso:
        'Por qué la longitud de una cadena en bytes, en puntos de código y en lo que ve el lector no coinciden (`strlen("😀")` vale 4) y por qué la «é» precompuesta (`c3 a9`) y la «e» con acento combinante (`65 cc 81`) son distintas para `memcmp` hasta que se normalizan.',
    },
    {
      id: 'utf-16-y-bom',
      compromiso:
        'Cómo funciona UTF-16 con sus pares sustitutos y para qué está la marca de orden de bytes U+FEFF.',
    },
    {
      id: 'cafe-roto',
      compromiso:
        'Por qué «café» se convierte en «cafÃ©» cuando un texto en UTF-8 se lee como Latin-1 y se vuelve a guardar en UTF-8, siguiendo los bytes uno a uno.',
    },
    {
      id: 'bytes-en-el-laboratorio',
      compromiso:
        'Cómo se ve en el laboratorio de representación el mismo valor guardado en little-endian y en big-endian, y un texto en UTF-8 byte a byte en memoria.',
    },
  ],
  prerrequisitos: ['enteros', 'programa-almacenado'],
  dialogaCon: ['structs-por-dentro', 'serializacion', 'mover-datos'],
  hitos: ['ms-1980-cohen-endianness', 'ms-1993-utf8-encoding'],
  laboratorios: ['lab01'],
  laminas: ['lam-fila-de-bytes', 'lam-utf-8-byte-a-byte'],
  instrumentos: ['ins-visor-de-bytes'],
  terminos: [
    'endianness',
    'orden-de-red',
    'alineacion',
    'representacion-de-valor',
    'ascii',
    'unicode',
    'punto-de-codigo',
    'utf-8',
    'normalizacion-unicode',
  ],
  fuentes: [
    'cohen-1980-ien137-holy-wars',
    'dive-into-systems-2020-c4-byte-order',
    'cmu-15213-2015-02-bits-ints',
    '04-especificacion-2024-wg14-c23-n3220',
    'intel-2026-sdm-vol1',
    'riscv-2026-isa-spec',
    'arm-2010-cortex-m4-dgug',
    'system-v-2025-amd64-psabi',
    'pike-thompson-1993-utf8-plan9',
    'pike-2003-utf8-history',
    'yergeau-2003-rfc3629-utf8',
    'carter-2019-pc-assembly-language',
    '05-1975-ritchie-c-reference-manual',
    'slotin-2022-alg-07_alignment',
    '09-2026-jls27',
    '09-2017-jep-254-compact-strings',
    '16_esp_2026_protobuf_binary_wire_encoding',
    '06-2026-gcc-using-gnu-compiler-collection',
  ],
});

const isaYMicroarquitectura = planificar({
  id: 'isa-y-microarquitectura',
  titulo: 'El contrato entre software y hardware',
  pregunta:
    '¿Qué entiende de verdad el procesador cuando ejecuta mi programa, y por qué un binario de x86 no arranca en un Arm?',
  promesa:
    'Sabrás distinguir la ISA de la microarquitectura, leer cómo se codifica una instrucción en x86-64, AArch64 y RISC-V, y explicar qué son las microoperaciones y el microcódigo y por qué la ISA no basta para que dos programas se entiendan.',
  bloques: ['F'],
  temas: [
    {
      id: 'que-promete-una-isa',
      compromiso:
        'Qué promete una ISA (instrucciones, registros visibles, modos de direccionamiento, tipos de datos, memoria y excepciones del procesador) y qué no promete: cuántos ciclos tarda cada cosa.',
    },
    {
      id: 'microarquitectura',
      compromiso:
        'Qué es la microarquitectura (cachés, unidades de cálculo, frecuencia) y por qué la misma ISA admite implementaciones tan distintas como dos generaciones de x86.',
    },
    {
      id: 'codigo-maquina-y-ensamblador',
      compromiso:
        'Qué diferencia hay entre el código máquina, los bytes que ejecuta el procesador, y el ensamblador, su escritura en texto, y qué hacen el ensamblador y el desensamblador al traducir de uno a otro.',
    },
    {
      id: 'codificacion-de-x86-64',
      compromiso:
        'Cómo se codifica una instrucción x86-64 de longitud variable (prefijos, código de operación de 1 a 3 bytes, ModR/M, SIB, desplazamiento e inmediato) con su tope de 15 bytes, y qué cuesta decodificarla.',
    },
    {
      id: 'codificacion-fija',
      compromiso:
        'Cómo codifican AArch64 (siempre 4 bytes) y RISC-V (4 bytes, o 2 con la extensión comprimida), y por qué RISC-V deja los campos de sus formatos R, I, S y U siempre en el mismo lugar.',
    },
    {
      id: 'una-funcion-tres-isa',
      compromiso:
        'Cómo queda la misma función de C compilada para x86-64, AArch64 y RISC-V, byte a byte, y cuánto miden las instrucciones de un programa real: las 251 204 de bash 5.3.9 van de 1 a 12 bytes y la longitud más común es 3.',
    },
    {
      id: 'registros-de-cada-isa',
      compromiso:
        'Cuántos registros de propósito general tiene cada ISA (16 en x86-64, 31 en AArch64 y 32 en RISC-V, con x0 siempre a cero) y qué cambia entre tener registro de banderas y comparar y saltar en una sola instrucción.',
    },
    {
      id: 'risc-frente-a-cisc',
      compromiso:
        'Qué discutían Patterson y Ditzel en 1980 (memorias de control que pasaron de 256 palabras en el PDP-11/40 a 5120 en el VAX-11/780, errores de microcódigo y años de diseño) y qué queda hoy de aquella discusión.',
    },
    {
      id: 'microoperaciones',
      compromiso:
        'Por qué un x86 de hoy traduce cada instrucción a una o dos operaciones internas (las «macro ops» de AMD), deja las complejas a una rutina de microcódigo y guarda las ya traducidas en la caché de microoperaciones de Zen 4.',
    },
    {
      id: 'fusion',
      compromiso:
        'Qué es la fusión de una comparación con el salto condicional que la sigue en una sola operación interna, y qué se ahorra.',
    },
    {
      id: 'microcodigo-que-se-actualiza',
      compromiso:
        'Cómo se actualiza el microcódigo, desde los disquetes del IBM 370 hasta la revisión que carga hoy el sistema al arrancar y que se lee en `/proc/cpuinfo`.',
    },
    {
      id: 'extensiones',
      compromiso:
        'Cómo crece una ISA con extensiones (SSE, AVX y AVX-512 en x86, extensiones con nombre en RISC-V) y cómo pregunta un programa qué tiene la máquina en la que corre.',
    },
    {
      id: 'isa-y-abi',
      compromiso:
        'Por qué la ISA no basta para que dos programas compilados por separado se entiendan y hace falta también una ABI.',
    },
  ],
  prerrequisitos: ['programa-almacenado'],
  dialogaCon: ['abi-y-ffi', 'generar-codigo', 'fuera-de-orden'],
  hitos: ['ms-1980-patterson-risc', 'ms-2026-modern-isa-abi-specs'],
  hiperaristas: ['he-compilation-lowering-linking-and-abi'],
  laminas: ['lam-anatomia-de-una-instruccion', 'lam-isa-frente-a-microarquitectura'],
  instrumentos: ['ins-decodificador'],
  rayosx: ['rx-misma-funcion-tres-isa'],
  terminos: [
    'isa',
    'microarquitectura',
    'codigo-maquina',
    'ensamblador',
    'desensamblador',
    'microoperacion',
    'microcodigo',
    'risc',
    'cisc',
  ],
  fuentes: [
    'cmu-15213-2015-05-machine-basics',
    'patterson-ditzel-1980-case-for-risc',
    'intel-2025-sdm-vol2a',
    'intel-2026-sdm-vol1',
    'arm-2026-aapcs64',
    'riscv-2026-isa-spec',
    'amd-2023-sog-zen4-57647',
    'agner-fog-2026-microarchitecture',
  ],
  lecturas: [
    'dive-into-systems-2020-c7-x86-64-basics',
    'jorgensen-2020-x86-64-assembly-ubuntu',
    'riscv-2022-elf-psabi',
    'ref-patterson-hennessy-2020-cod-riscv',
    'ref-amdahl-blaauw-brooks-1964-s360',
  ],
});

const leerEnsamblador = planificar({
  id: 'leer-ensamblador',
  titulo: 'Leer ensamblador',
  pregunta: '¿Cómo leo lo que ha hecho el compilador con mi función?',
  promesa:
    'Sabrás leer la salida de un compilador en x86-64, AArch64 y RISC-V: operandos, modos de direccionamiento, banderas, saltos, bucles y estructuras, y reconocer qué parte del código fuente ha producido cada trozo.',
  bloques: ['F'],
  temas: [
    {
      id: 'primer-programa',
      compromiso:
        'Cómo es el primer programa de Bartlett (`_start`, una llamada al sistema para salir y un estado que se lee con `echo $?`) y cómo se ensambla, se enlaza y se ejecuta hasta ver el 42.',
    },
    {
      id: 'forma-de-una-linea',
      compromiso:
        'Cómo se lee una línea de ensamblador (etiqueta, mnemónico, operandos y comentario), qué son directivas como `.text` y `.globl` y por qué las sintaxis AT&T e Intel ponen los operandos en orden contrario.',
    },
    {
      id: 'operandos',
      compromiso:
        'Qué clases de operando hay (inmediato, registro y memoria), qué indican los sufijos `b`, `w`, `l` y `q` y por qué el mismo registro tiene varios nombres según la anchura (`%al`, `%eax`, `%rax`; `w0` y `x0`).',
    },
    {
      id: 'modos-de-direccionamiento',
      compromiso:
        'Cómo calcula una dirección cada ISA: `D(Rb,Ri,S)` en x86-64, base más desplazamiento con pre y postincremento en AArch64 y solo base más desplazamiento en RISC-V.',
    },
    {
      id: 'lea',
      compromiso:
        'Qué hace `lea`, que calcula una dirección sin leer la memoria, y por qué los compiladores lo usan para hacer cuentas.',
    },
    {
      id: 'banderas-de-x86',
      compromiso:
        'Cómo ponen las banderas CF, ZF, SF y OF las instrucciones aritméticas de x86-64, qué hacen `cmp` y `test`, que solo las ponen, y cómo las lee `setX`.',
    },
    {
      id: 'banderas-de-arm-y-risc-v',
      compromiso:
        'Por qué AArch64 solo pone sus banderas NZCV cuando se le pide (`subs`, `cmp`) y por qué RISC-V no tiene banderas y compara y salta en una sola instrucción (`blt`, `bne`).',
    },
    {
      id: 'if-y-else',
      compromiso:
        'Cómo se traduce un `if` con `else` a comparaciones y saltos condicionales, y cómo se reconoce al leerlo.',
    },
    {
      id: 'salto-o-movimiento-condicional',
      compromiso:
        'Cuándo elige el compilador un movimiento condicional (`cmov`, `csel`) en lugar de un salto, con la función `max` compilada para las tres ISA, que en RISC-V con la extensión Zbb se queda en una sola instrucción.',
    },
    {
      id: 'bucles',
      compromiso:
        'Qué forma toman `while`, `do-while` y `for` en ensamblador, con la comprobación al final y el salto hacia atrás, y cómo se sigue un bucle de RISC-V vuelta a vuelta en el laboratorio de microarquitectura mirando solo los registros y la memoria (la cadena de etapas que se dibuja encima llega en el capítulo de segmentación).',
    },
    {
      id: 'switch',
      compromiso:
        'Cómo se compila un `switch` con una tabla de saltos y cómo se reconoce esa tabla en el desensamblado.',
    },
    {
      id: 'arrays-y-structs',
      compromiso:
        'Cómo se accede a un array con el índice multiplicado por el tamaño del elemento y a los campos de una `struct` con desplazamientos fijos.',
    },
    {
      id: 'sin-optimizar-y-optimizado',
      compromiso:
        'Por qué el código compilado con `-O0` lleva cada variable a la pila (15 instrucciones para `max`) y con `-O2` parece otro programa (4 instrucciones).',
    },
    {
      id: 'herramientas',
      compromiso:
        'Cómo se mira lo que genera el compilador con `objdump -d`, `gcc -S` y Compiler Explorer, y qué son las pseudoinstrucciones de RISC-V como `li`, `mv` y `ret`.',
    },
  ],
  prerrequisitos: ['isa-y-microarquitectura'],
  dialogaCon: ['prediccion-de-saltos', 'generar-codigo', 'lo-que-hace-el-compilador'],
  hitos: ['ms-2004-bartlett-csapp-systems-pedagogy'],
  laboratorios: ['lab02'],
  laminas: ['lam-banderas-y-saltos'],
  instrumentos: ['ins-paso-a-paso'],
  rayosx: ['rx-mayor-sin-saltos', 'rx-bucle-for'],
  terminos: [
    'operando',
    'modo-de-direccionamiento',
    'salto-condicional',
    'movimiento-condicional',
    'tabla-de-saltos',
    'pseudoinstruccion',
  ],
  fuentes: [
    'bartlett-2004-programming-ground-up',
    'cmu-15213-2015-06-machine-control',
    'cmu-15213-2015-08-machine-data',
    'dive-into-systems-2020-c7-x86-64-basics',
    'dive-into-systems-2020-c9-arm64-basics',
    'riscv-2025-asm-manual',
    'berkeley-2026-cs61c-riscv-card',
  ],
  lecturas: [
    'carter-2019-pc-assembly-language',
    'jorgensen-2020-x86-64-assembly-ubuntu',
    'ref-yurichev-re4b',
    'ref-csapp-2015-book',
  ],
});

const llamadasYPila = planificar({
  id: 'llamadas-y-pila',
  titulo: 'Llamar y volver',
  pregunta:
    '¿Qué pasa en la memoria cuando una función llama a otra, y por qué un simple `gets` puede entregar el ordenador entero?',
  promesa:
    'Sabrás dibujar la pila durante una llamada, explicar qué exige cada convención de llamada (argumentos, resultado, registros que se conservan, alineación) en x86-64, AArch64 y RISC-V, y por qué desbordar un búfer en la pila permite tomar el control de un programa.',
  bloques: ['F'],
  temas: [
    {
      id: 'a-donde-volver',
      compromiso:
        'Qué es una subrutina y qué problema hay que resolver para llamarla desde varios sitios: saber a dónde volver.',
    },
    {
      id: 'direccion-de-vuelta',
      compromiso:
        'Dónde queda la dirección de vuelta en cada ISA: en x86-64 `call` la apila y `ret` la saca, mientras AArch64 y RISC-V la dejan en un registro (`x30`, `ra`) que solo se guarda en memoria si hace falta.',
    },
    {
      id: 'la-pila',
      compromiso:
        'Qué es la pila, una zona de memoria que crece hacia direcciones bajas, qué es el puntero de pila y cómo se apila y se desapila.',
    },
    {
      id: 'marco-de-llamada',
      compromiso:
        'Qué guarda el marco de una llamada (dirección de vuelta, registros guardados, variables locales y argumentos que no caben en registros), para qué sirve el puntero de marco y por qué se suele omitir.',
    },
    {
      id: 'recursion-en-la-pila',
      compromiso:
        'Cómo se ve la recursión en la pila, un marco de llamada cada vez, y qué pasa al agotar los 8 MiB que da Linux: en el anfitrión, una función con marcos de llamada de 96 bytes muere con SIGSEGV pasadas las 80 000 llamadas, cerca de las 87 000 que salen de la cuenta.',
    },
    {
      id: 'convencion-de-llamada',
      compromiso:
        'Qué es una convención de llamada, el acuerdo para que dos funciones compiladas por separado se entiendan, y en qué registros van los argumentos y el resultado en cada ABI (de `%rdi` a `%r9`, de `x0` a `x7`, de `a0` a `a7`).',
    },
    {
      id: 'septimo-argumento',
      compromiso:
        'Qué pasa con el séptimo argumento, que en x86-64 va a la pila y en AArch64 y RISC-V todavía cabe en un registro, visto en el ensamblador de las tres.',
    },
    {
      id: 'registros-preservados',
      compromiso:
        'Qué registros tiene que conservar la función llamada y cuáles puede machacar en cada ABI (en System V, `%rbx`, `%rbp` y de `%r12` a `%r15`), y por qué ese reparto ahorra trabajo.',
    },
    {
      id: 'pila-alineada',
      compromiso:
        'Por qué las tres ABI exigen la pila alineada a 16 bytes en el punto de llamada y qué se rompe si no lo está.',
    },
    {
      id: 'zona-roja',
      compromiso:
        'Qué es la zona roja de System V, 128 bytes bajo `%rsp` que una función hoja puede usar sin mover el puntero de pila, y por qué el código del núcleo del sistema operativo no puede contar con ella.',
    },
    {
      id: 'argumentos-variables',
      compromiso:
        'Cómo se llama a una función con número variable de argumentos, como `printf`, en System V, donde `%al` dice cuántos registros vectoriales se usan.',
    },
    {
      id: 'llamada-final',
      compromiso:
        'Por qué el compilador cambia un `call` seguido de `ret` por un simple salto cuando la llamada es lo último que hace una función.',
    },
    {
      id: 'gusano-de-1988',
      compromiso:
        'Cómo un desbordamiento de búfer en la pila con `gets()` permite reescribir la dirección de vuelta, y cómo el gusano de Morris lo aprovechó en 1988 para entrar en unos 6000 ordenadores en horas, el 10 % de Internet según las transparencias de CMU.',
    },
    {
      id: 'defensas-de-la-pila',
      compromiso:
        'Qué hacen el canario de `-fstack-protector` (el programa muere con «stack smashing detected» en vez de saltar a donde quiere el atacante), la pila no ejecutable y la aleatorización de direcciones.',
    },
    {
      id: 'tres-abi-comparadas',
      compromiso:
        'Cómo se comparan System V AMD64, AAPCS64 y la psABI de RISC-V en una misma llamada, pieza a pieza.',
    },
  ],
  prerrequisitos: ['leer-ensamblador'],
  dialogaCon: ['abi-y-ffi', 'defensas-de-memoria', 'del-archivo-al-proceso'],
  hiperaristas: ['he-compilation-lowering-linking-and-abi'],
  laminas: ['lam-pila-en-una-llamada'],
  instrumentos: ['ins-pila-paso-a-paso'],
  rayosx: ['rx-llamada-tres-abi'],
  terminos: [
    'pila',
    'puntero-de-pila',
    'marco-de-llamada',
    'direccion-de-vuelta',
    'convencion-de-llamada',
    'registro-preservado',
    'zona-roja-de-la-pila',
  ],
  fuentes: [
    'system-v-2025-amd64-psabi',
    'arm-2026-aapcs64',
    'riscv-2022-elf-psabi',
    'cmu-15213-2015-07-machine-procedures',
    'cmu-15213-2015-09-machine-advanced',
    'dive-into-systems-2020-c7-x86-64-functions',
    'dive-into-systems-2020-c9-arm64-functions',
  ],
  lecturas: ['arm-2026-aaelf64', 'arm-2026-sysvabi64'],
});

const segmentacion = planificar({
  id: 'segmentacion',
  titulo: 'La cadena de montaje',
  pregunta: '¿Por qué las mismas multiplicaciones tardan tres veces menos cuando no dependen unas de otras?',
  promesa:
    'Sabrás explicar cómo la segmentación del cauce, una cadena de etapas, termina una instrucción por ciclo, qué la detiene (riesgos de datos, de control y de estructura), qué son latencia y caudal, CPI e IPC, y por qué hacia 2004 subir los GHz dejó de ser la salida.',
  bloques: ['F'],
  temas: [
    {
      id: 'trocear-una-instruccion',
      compromiso:
        'Por qué partir la ejecución en etapas permite terminar una instrucción por ciclo aunque cada una tarde lo mismo, con la analogía de la lavandería y el punto en el que deja de valer.',
    },
    {
      id: 'cinco-etapas',
      compromiso:
        'Cuáles son las cinco etapas clásicas (buscar, decodificar, ejecutar, memoria y escribir) y para qué están los registros entre etapas.',
    },
    {
      id: 'latencia-y-caudal',
      compromiso:
        'Qué diferencia hay entre latencia, lo que tarda una operación, y caudal, cuántas terminan por ciclo, medidas en el anfitrión: una multiplicación entera tarda unos tres ciclos y aun así sale una por ciclo si no dependen entre sí.',
    },
    {
      id: 'la-etapa-mas-lenta',
      compromiso:
        'Por qué el periodo del reloj lo marca la etapa más lenta, como el camino crítico de un circuito, y qué se gana y qué se paga al añadir etapas.',
    },
    {
      id: 'cpi-e-ipc',
      compromiso:
        'Qué son CPI e IPC y por qué el tiempo de un programa es instrucciones por CPI por periodo, que es la razón de que los GHz no basten para comparar dos procesadores.',
    },
    {
      id: 'riesgo-de-datos',
      compromiso:
        'Qué es un riesgo de datos: una instrucción necesita un resultado que la anterior todavía no ha escrito.',
    },
    {
      id: 'adelantamiento-y-burbujas',
      compromiso:
        'Cómo el adelantamiento lleva un resultado por un atajo hasta la etapa que lo espera, y cuándo no basta y hay que meter una burbuja, como justo después de una carga.',
    },
    {
      id: 'riesgo-de-control',
      compromiso:
        'Qué es un riesgo de control (después de un salto no se sabe qué buscar) y las seis salidas que enumera Mutlu: esperar, adivinar, usar un hueco de retardo, intercalar hilos, quitar el salto o seguir por los dos caminos, con el hueco de retardo visto en código MIPS.',
    },
    {
      id: 'riesgo-estructural',
      compromiso:
        'Qué es un riesgo estructural, cuando dos instrucciones quieren la misma unidad en el mismo ciclo.',
    },
    {
      id: 'unidades-segmentadas',
      compromiso:
        'Cómo una unidad segmentada, como el multiplicador del anfitrión, acepta una operación nueva cada ciclo aunque cada una tarde tres en salir.',
    },
    {
      id: 'energia-y-frecuencia',
      compromiso:
        'Por qué subir la frecuencia obliga a subir la tensión y la potencia crece muy deprisa, qué prometía el escalado de Dennard hasta que dejó de cumplirse y por qué el consumo, el calor que hay que sacar del chip y el final de ese escalado frenaron la frecuencia, como resume Bakhvalov.',
    },
    {
      id: 'el-muro-de-2004',
      compromiso:
        'Qué pasó hacia 2004, cuando la frecuencia se estancó cerca de 4 GHz y el paralelismo entre instrucciones dio lo que podía dar, con la noticia del New York Times sobre los procesadores que Intel canceló, y por qué los fabricantes pasaron a poner varios núcleos de procesador en un chip.',
    },
    {
      id: 'lo-que-vino-despues',
      compromiso:
        'Qué caminos quedaban después del muro: lanzar varias instrucciones por ciclo, ejecutarlas fuera de orden y repartir el trabajo entre varios hilos de forma explícita.',
    },
    {
      id: 'cadena-en-el-laboratorio',
      compromiso:
        'Cómo se ejecuta una traza de instrucciones paso a paso en el laboratorio de microarquitectura para ver aparecer los riesgos, las burbujas y los adelantamientos.',
    },
  ],
  prerrequisitos: ['programa-almacenado', 'isa-y-microarquitectura'],
  dialogaCon: ['transistores-y-puertas', 'leyes-del-rendimiento', 'fuera-de-orden'],
  hiperaristas: ['he-performance-microarch-simd-and-roofline'],
  laboratorios: ['lab02'],
  laminas: ['lam-cadena-de-cinco-etapas'],
  instrumentos: ['ins-diagrama-de-ciclos', 'ins-frecuencia-y-potencia'],
  terminos: [
    'segmentacion-de-instrucciones',
    'etapa-de-segmentacion',
    'latencia',
    'caudal',
    'riesgo-de-datos',
    'riesgo-de-control',
    'adelantamiento',
    'burbuja',
    'cpi',
    'ipc',
    'escalado-de-dennard',
    'nucleo-de-procesador',
  ],
  fuentes: [
    '17-2023-cmu-15418-lec01-whyparallelism',
    '02-bakhvalov-2024-perf-book-2ed',
    'dive-into-systems-2020-c5-pipelining',
    'mutlu-eth-2021-lec15b-ooo',
    'mutlu-eth-2022-lec18-branch-prediction',
    'cmu-15213-2015-10-optimization',
    'travisdowns-2019-speed-limits',
    'valvano-2014-ebook-c10-fsm',
    'mit-6172-2018-lec01',
    'mit-6172-2018-lec10',
    '17-2025-eijkhout-intro-hpc-vol1',
    'agner-fog-2025-instruction-tables',
    'agner-fog-2026-microarchitecture',
    'amd-2023-sog-zen4-57647',
    'riscv-2026-isa-spec',
  ],
  lecturas: [
    'ref-hennessy-patterson-2017-caqa-6ed',
    'ref-hennessy-patterson-2019-golden-age',
    'ref-patterson-hennessy-2020-cod-riscv',
    'ref-amdahl-1967-validity-single-processor',
  ],
});

const prediccionDeSaltos = planificar({
  id: 'prediccion-de-saltos',
  titulo: 'Adivinar el camino',
  pregunta:
    '¿Por qué filtrar un array desordenado tarda más de cuatro veces más que filtrar los mismos datos ordenados?',
  promesa:
    'Sabrás explicar por qué el procesador adivina cada salto, cómo lo hacen los predictores de uno y dos bits, los de historia global, TAGE y los perceptrones, qué guardan el BTB y la pila de direcciones de vuelta y cuánto cuesta un fallo.',
  bloques: ['F'],
  temas: [
    {
      id: 'ordenado-o-desordenado',
      compromiso:
        'Por qué copiar los números grandes de un array cuesta unos 13 ciclos por número si están desordenados y menos de 3 si están ordenados en el anfitrión, y por qué en la suma, que es como se suele contar, la diferencia desaparece cuando el compilador quita el salto (entre dos y tres ciclos en los dos casos).',
    },
    {
      id: 'por-que-adivinar',
      compromiso:
        'Por qué el procesador tiene que adivinar los saltos, ya que busca instrucciones varios ciclos antes de saber si el salto se toma, y la cuenta de Dan Luu: con un 20 % de saltos y 20 ciclos por fallo, el tiempo se multiplica casi por cinco.',
    },
    {
      id: 'direccion-y-destino',
      compromiso: 'Qué se predice de un salto: si se toma o no y a qué dirección va.',
    },
    {
      id: 'prediccion-estatica',
      compromiso:
        'Cómo funcionan las predicciones estáticas (siempre tomado, o tomado hacia atrás y no tomado hacia delante) y cómo comprobó Matt Godbolt si los Intel recientes todavía las usan.',
    },
    {
      id: 'uno-y-dos-bits',
      compromiso:
        'Por qué un bit por salto falla dos veces en cada bucle y cómo un contador saturado de dos bits lo evita gracias a su histéresis.',
    },
    {
      id: 'historia-global',
      compromiso:
        'Cómo los predictores de dos niveles usan el resultado de los últimos saltos como contexto y cómo gshare mezcla esa historia con la dirección del salto mediante un XOR, y por qué una tira corta de datos al azar se la aprenden de memoria.',
    },
    {
      id: 'predictores-hibridos',
      compromiso: 'Por qué se combinan varios predictores y cómo se decide cuál manda en cada salto.',
    },
    {
      id: 'tage',
      compromiso:
        'Cómo funciona TAGE (Seznec y Michaud, 2006): varias tablas con etiquetas e historias de longitudes en progresión geométrica, de las que manda la que coincide con la historia más larga.',
    },
    {
      id: 'perceptrones',
      compromiso:
        'Qué son los predictores de perceptrones que Agner Fog describe en los Zen 1 a 4 y qué aprenden.',
    },
    {
      id: 'btb',
      compromiso:
        'Qué es el buffer de destinos de salto (BTB), una caché de direcciones de salto, cuánto mide en Zen 4 y por qué la guía de AMD y Agner Fog no dan la misma cifra.',
    },
    {
      id: 'pila-de-direcciones-de-vuelta',
      compromiso:
        'Cómo se predice un `ret` con una pila propia de direcciones de vuelta, de 32 entradas por hilo en Zen 4.',
    },
    {
      id: 'saltos-indirectos',
      compromiso:
        'Por qué cuesta más predecir los saltos indirectos (un `switch` con tabla, una llamada virtual, un puntero a función) y cómo el sitio en el que quedan las funciones puede hacer que un ciclo de cuatro no se aprenda.',
    },
    {
      id: 'coste-de-un-fallo',
      compromiso:
        'Cuánto cuesta un fallo de predicción, que obliga a vaciar la cadena, y cómo se estima solo con tiempos y sin contadores del procesador: entre 17 y 21 ciclos por fallo en el anfitrión, contando lo que el salto espera a su dato.',
    },
    {
      id: 'que-hacer-en-el-codigo',
      compromiso:
        'Qué puede hacer quien programa (datos predecibles, movimientos condicionales, quitar saltos con aritmética) y cuándo no merece la pena.',
    },
    {
      id: 'predictores-en-el-laboratorio',
      compromiso:
        'Cómo se pone a prueba un predictor con una traza de saltos en el laboratorio de microarquitectura y se comparan sus fallos con los de otro.',
    },
  ],
  prerrequisitos: ['segmentacion'],
  dialogaCon: ['leer-ensamblador', 'especulacion-y-spectre'],
  hitos: ['ms-2006-tage-branch-prediction'],
  hiperaristas: ['he-performance-microarch-simd-and-roofline'],
  laboratorios: ['lab02'],
  laminas: ['lam-predictor-de-saltos'],
  instrumentos: ['ins-predictores-en-carrera'],
  rayosx: ['rx-salto-o-cmov'],
  terminos: [
    'prediccion-de-saltos',
    'contador-saturado',
    'historia-de-saltos',
    'btb',
    'pila-de-direcciones-de-vuelta',
    'fallo-de-prediccion',
  ],
  fuentes: [
    'danluu-2017-branch-prediction',
    'seznec-michaud-2006-tage',
    'agner-fog-2026-microarchitecture',
    'amd-2023-sog-zen4-57647',
    'godbolt-2016-bpu-part1',
    'godbolt-2016-bpu-part2',
    'godbolt-2016-bpu-part3',
    'mutlu-eth-2022-lec18-branch-prediction',
    'cmu-15213-2015-06-machine-control',
  ],
  lecturas: ['ref-smith-1981-branch-prediction'],
});

const renombradoDeRegistros = planificar({
  id: 'renombrado-de-registros',
  titulo: 'Muchos registros con el mismo nombre',
  pregunta:
    'Si x86-64 solo tiene 16 registros, ¿cómo puede el procesador tener cientos de instrucciones a medio hacer?',
  promesa:
    'Sabrás distinguir las dependencias que obligan a esperar de las que solo comparten un nombre, explicar cómo una tabla de renombrado las separa sobre cientos de registros físicos y cómo lo hacía la máquina de Tomasulo en 1967.',
  bloques: ['F'],
  temas: [
    {
      id: 'dos-bucles-un-registro',
      compromiso:
        'Por qué dos bucles con la misma multiplicación y el mismo registro de destino tardan 0,76 y 0,25 ns por multiplicación en el anfitrión, según cada vuelta use o no el resultado de la anterior.',
    },
    {
      id: 'dependencia-verdadera',
      compromiso:
        'Qué es una dependencia verdadera (leer después de escribir): la instrucción necesita un dato que otra todavía está calculando.',
    },
    {
      id: 'dependencias-de-nombre',
      compromiso:
        "Qué son la antidependencia (escribir después de leer) y la dependencia de salida (escribir después de escribir), que solo comparten el nombre del registro, y por qué Mutlu dice que existen «due to lack of register ID's (i.e. names) in the ISA».",
    },
    {
      id: 'arquitectonicos-y-fisicos',
      compromiso:
        'Qué diferencia hay entre los registros que nombra la ISA (16 enteros en x86-64) y los registros físicos que tiene el núcleo (224 enteros en Zen 4).',
    },
    {
      id: 'tabla-de-renombrado',
      compromiso:
        'Cómo funciona el renombrado: una tabla dice qué registro físico guarda ahora el valor de cada nombre, y cada instrucción que escribe recibe uno nuevo de una lista de libres.',
    },
    {
      id: 'lo-que-no-se-puede-quitar',
      compromiso:
        'Por qué el renombrado deshace las dependencias de nombre pero no las verdaderas, que es justo lo que separa los dos bucles del principio.',
    },
    {
      id: 'model-91',
      compromiso:
        'Qué problema tenía en 1967 la unidad de coma flotante del IBM System/360 Model 91, con solo cuatro registros de coma flotante, y cómo lo resolvió Robert Tomasulo con estaciones de reserva, un bus común de datos y etiquetas.',
    },
    {
      id: 'esperar-escuchando-el-bus',
      compromiso:
        'Cómo espera una instrucción en su estación de reserva hasta ver pasar por el bus común, con la etiqueta que busca, los operandos que le faltan, y por qué eso ya es ejecutar en el orden de los datos y no en el del programa.',
    },
    {
      id: 'lo-que-le-faltaba-a-tomasulo',
      compromiso:
        'Qué le faltaba a la máquina de 1967: si una instrucción fallaba, no había forma de dejar el estado como si las anteriores hubieran terminado y las siguientes no hubieran empezado.',
    },
    {
      id: 'poner-a-cero-sin-esperar',
      compromiso:
        'Por qué `xor eax, eax` no espera al valor anterior de `eax` aunque lo lea, y por qué AMD dice que en Zen 4 pone a cero el registro y las banderas en una operación de 0 ciclos.',
    },
    {
      id: 'banderas-renombradas',
      compromiso:
        'Por qué las banderas también se renombran, con un banco de registros físicos propio en Zen 4.',
    },
    {
      id: 'liberar-un-registro-fisico',
      compromiso:
        'Cuándo puede volver a la lista de libres un registro físico y qué pasa cuando se acaban: el núcleo deja de aceptar instrucciones nuevas hasta que se libere alguno.',
    },
    {
      id: 'renombrado-en-el-laboratorio',
      compromiso:
        'Cómo se ve en el laboratorio de microarquitectura la tabla de renombrado cambiando instrucción a instrucción cuando dos escrituras usan el mismo nombre.',
    },
  ],
  prerrequisitos: ['segmentacion'],
  dialogaCon: ['fuera-de-orden', 'generar-codigo'],
  hitos: ['ms-1967-tomasulo-ooo'],
  laboratorios: ['lab02'],
  laminas: ['lam-tabla-de-renombrado', 'lam-maquina-de-tomasulo'],
  instrumentos: ['ins-renombrador'],
  terminos: [
    'dependencia-verdadera',
    'antidependencia',
    'dependencia-de-salida',
    'registro-arquitectonico',
    'registro-fisico',
    'renombrado-de-registros',
    'estacion-de-reserva',
  ],
  fuentes: [
    'tomasulo-1967-multiple-arithmetic-units',
    'mutlu-eth-2021-lec15b-ooo',
    'amd-2023-sog-zen4-57647',
    'agner-fog-2026-microarchitecture',
  ],
  lecturas: ['ref-hennessy-patterson-2017-caqa-6ed'],
});

const fueraDeOrden = planificar({
  id: 'fuera-de-orden',
  titulo: 'Ejecutar fuera de orden',
  pregunta: '¿Cuántas instrucciones ejecuta a la vez un núcleo moderno, y qué le impide ejecutar más?',
  promesa:
    'Sabrás describir pieza a pieza un núcleo superescalar fuera de orden como Zen 4, leer una tabla de latencias y puertos, explicar por qué retira en orden lo que ejecutó en desorden y reconocer qué limita en tu código el número de instrucciones por ciclo.',
  bloques: ['F'],
  temas: [
    {
      id: 'ocho-sumas',
      compromiso:
        'Por qué ocho sumas por vuelta de bucle salen a una por ciclo si forman una sola cadena, a dos por ciclo con dos cadenas y a unas 3,5 con cuatro en el anfitrión, y por qué con ocho cadenas ya no mejora.',
    },
    {
      id: 'superescalar',
      compromiso:
        'Qué es un núcleo superescalar, que busca, decodifica y lanza varias instrucciones por ciclo, con las cifras de Zen 4: cuatro instrucciones decodificadas, hasta seis operaciones despachadas y ocho retiradas por ciclo.',
    },
    {
      id: 'ventana-de-instrucciones',
      compromiso:
        'Qué es la ventana de instrucciones, los cientos de instrucciones que el núcleo tiene a la vista por delante de la que se está retirando (320 en el búfer de reordenación de Zen 4).',
    },
    {
      id: 'planificadores-y-puertos',
      compromiso:
        'Cómo espera cada operación en una cola hasta tener sus operandos y una unidad libre, y qué unidades hay detrás de los puertos de Zen 4: cuatro ALU, una de saltos, tres de cálculo de direcciones y seis tubos de coma flotante y vectores.',
    },
    {
      id: 'leer-una-tabla-de-latencias',
      compromiso:
        'Cómo se leen la latencia, el caudal y los puertos de cada instrucción en las tablas de Agner Fog, y por qué siempre hay que decir de qué procesador son.',
    },
    {
      id: 'orden-de-los-datos',
      compromiso:
        'Cómo ejecuta el núcleo cada instrucción en cuanto tiene sus datos, gracias al renombrado del capítulo anterior, y no en el orden en que aparece en el programa.',
    },
    {
      id: 'bufer-de-reordenacion',
      compromiso:
        'Cómo el búfer de reordenación deja que las instrucciones terminen en cualquier orden pero las retira en el orden del programa, que es el único que ve el resto del mundo.',
    },
    {
      id: 'excepciones-precisas',
      compromiso:
        'Qué quiere decir que las excepciones del procesador sean precisas (si una instrucción falla, todas las anteriores han terminado y ninguna posterior ha dejado rastro visible) y cómo lo consigue el retiro en orden.',
    },
    {
      id: 'cargas-y-almacenamientos',
      compromiso:
        'Por qué es difícil adelantar una carga a un almacenamiento anterior cuya dirección todavía no se conoce, qué hace el núcleo cuando apuesta a que no coinciden y cómo pasa el dato de un almacenamiento pendiente a una carga posterior de la misma dirección.',
    },
    {
      id: 'ejecutar-lo-predicho',
      compromiso:
        'Cómo el núcleo ejecuta las instrucciones que siguen a un salto predicho antes de saber si la predicción es buena, y cómo las tira sin dejar rastro en los registros si no lo era.',
    },
    {
      id: 'limites-del-ilp',
      compromiso:
        'Qué limita el paralelismo entre instrucciones (cadenas de dependencias, tamaño de la ventana, saltos mal predichos, fallos de caché y número de puertos) con los límites de velocidad que recopila Travis Downs.',
    },
    {
      id: 'un-fallo-largo-en-medio',
      compromiso:
        'Qué pasa cuando una carga tarda cientos de ciclos en llegar de memoria: la ventana se llena detrás de ella y el núcleo se queda parado aunque tenga trabajo independiente más adelante.',
    },
    {
      id: 'contar-instrucciones-por-ciclo',
      compromiso:
        'Cómo se calculan las instrucciones por ciclo con el tiempo medido y la frecuencia, y qué propone el método top-down de Yasin para saber en qué parte del núcleo se pierde el tiempo.',
    },
    {
      id: 'ayudar-al-nucleo',
      compromiso:
        'Qué puede hacer quien programa para dar trabajo independiente al núcleo (varios acumuladores, romper cadenas largas) y cuándo ya lo hace el compilador, con los ejemplos de optimización de CS:APP.',
    },
    {
      id: 'zen-4-y-zen-5',
      compromiso:
        'Qué cambió de Zen 4 a Zen 5 según las guías de AMD (de 6 a 8 operaciones despachadas por ciclo, de 320 a 448 en vuelo, de cuatro a seis ALU y de tres a cuatro unidades de direcciones) y por qué una cadena de sumas dependientes va igual de lenta en los dos.',
    },
  ],
  prerrequisitos: ['renombrado-de-registros', 'prediccion-de-saltos'],
  dialogaCon: ['segmentacion', 'perfilar', 'medir'],
  hitos: ['ms-2025-agner-amd-intel-microarch-guides'],
  hiperaristas: ['he-performance-microarch-simd-and-roofline'],
  laboratorios: ['lab02'],
  laminas: ['lam-nucleo-superescalar-zen-4'],
  instrumentos: ['ins-nucleo-de-juguete'],
  terminos: [
    'superescalar',
    'ejecucion-fuera-de-orden',
    'bufer-de-reordenacion',
    'retiro',
    'puerto-de-ejecucion',
    'excepcion-precisa',
    'desambiguacion-de-memoria',
    'ilp',
  ],
  fuentes: [
    'amd-2023-sog-zen4-57647',
    'agner-fog-2026-microarchitecture',
    'agner-fog-2025-instruction-tables',
    'mutlu-eth-2021-lec15b-ooo',
    'mutlu-eth-2022-lec16b-ooo-ldst',
    'travisdowns-2019-speed-limits',
    'cmu-15213-2015-10-optimization',
    'intel-2026-optimization-manual-vol1',
    'amd-2024-sog-zen5-58455',
  ],
  lecturas: [
    '02-bakhvalov-2024-perf-book-2ed',
    'ref-yasin-2014-top-down',
    'ref-hennessy-patterson-2017-caqa-6ed',
  ],
});

const especulacionYSpectre = planificar({
  id: 'especulacion-y-spectre',
  titulo: 'La huella de lo que nunca ocurrió',
  pregunta:
    '¿Cómo puede un programa leer memoria que no es suya a través de instrucciones que el procesador nunca llegó a terminar?',
  promesa:
    'Sabrás explicar qué deshace el procesador cuando especula mal y qué no, cómo se mide un acierto de caché con un reloj para sacar un secreto, cómo funcionan Spectre y Meltdown y qué cuestan sus defensas.',
  bloques: ['F'],
  temas: [
    {
      id: 'enero-de-2018',
      compromiso:
        'Qué se publicó en enero de 2018 y por qué sorprendió: dos ataques que no aprovechaban ningún error del programa atacado, solo el funcionamiento normal del procesador.',
    },
    {
      id: 'lo-que-se-deshace',
      compromiso:
        'Qué estado deshace el procesador cuando especula mal (registros y memoria visible) y cuál no (cachés, predictores y TLB), visto en el laboratorio de microarquitectura.',
    },
    {
      id: 'canal-lateral',
      compromiso:
        'Qué es un canal lateral, información que sale por el tiempo, el consumo o el ruido y no por los datos que el programa entrega.',
    },
    {
      id: 'flush-y-reload',
      compromiso:
        'Cómo se mide si una línea está en caché con `clflush` y `rdtscp`: en el anfitrión, a 1,4 GHz, unos 280 ciclos del contador de tiempo si está y algo más de mil si no está.',
    },
    {
      id: 'spectre-variante-1',
      compromiso:
        'Cómo funciona paso a paso la variante 1 de Spectre con el ejemplo de Kocher: una comprobación de límites correcta que el procesador se salta al especular, y una lectura de `array2` que deja el byte secreto marcado en la caché.',
    },
    {
      id: 'spectre-variante-2',
      compromiso:
        'Qué hace la variante 2 de Spectre: entrenar el predictor de saltos indirectos para que la víctima ejecute, al especular, un trozo de código elegido por el atacante.',
    },
    {
      id: 'desde-el-navegador',
      compromiso:
        'Cómo el artículo de Spectre leyó desde un programa de JavaScript datos del propio proceso del navegador que lo ejecutaba.',
    },
    {
      id: 'meltdown',
      compromiso:
        'Cómo leía Meltdown memoria del núcleo del sistema operativo desde un programa normal, en lo que sus autores llaman una carrera entre la lectura de una dirección y la comprobación de sus permisos, y por qué funcionaba en unos procesadores (Intel Core y Xeon) y no en otros (el Cortex-A53).',
    },
    {
      id: 'mitigaciones',
      compromiso:
        'Qué hacen las defensas (tablas de páginas separadas para el núcleo del sistema operativo, barreras de especulación, IBRS, IBPB y STIBP, y sanear los índices) y por qué cada una cuesta tiempo.',
    },
    {
      id: 'lo-que-dice-el-anfitrion',
      compromiso:
        'Cómo se consulta en `/sys/devices/system/cpu/vulnerabilities/` qué ataques afectan a la máquina y qué defensa tiene activada.',
    },
    {
      id: 'divulgacion-coordinada',
      compromiso:
        'Cómo se coordinó la publicación de los ataques entre investigadores y fabricantes, y por qué se hace así.',
    },
    {
      id: 'el-tiempo-filtra',
      compromiso:
        'Qué lección queda para el resto del libro: el contrato de la ISA no dice nada del tiempo que tarda cada cosa, y el tiempo deja escapar información.',
    },
  ],
  prerrequisitos: ['fuera-de-orden'],
  dialogaCon: ['cache', 'nucleo-y-privilegios', 'llamadas-al-sistema'],
  hitos: ['ms-2018-meltdown-spectre'],
  hiperaristas: ['he-os-virtual-memory-and-isolation'],
  laboratorios: ['lab02'],
  laminas: ['lam-ataque-spectre-v1'],
  instrumentos: ['ins-flush-and-reload'],
  rayosx: ['rx-barrera-de-especulacion'],
  terminos: ['ejecucion-especulativa', 'canal-lateral', 'spectre', 'meltdown'],
  fuentes: [
    'kocher-2019-spectre',
    'lipp-2018-meltdown',
    'intel-2026-sdm-vol3a',
    'agner-fog-2026-microarchitecture',
    'amd-2023-sog-zen4-57647',
  ],
});

const cache = planificar({
  id: 'cache',
  titulo: 'El muro de memoria',
  pregunta:
    '¿Por qué el mismo bucle tarda cinco veces más cuando los datos que toca están separados justo 4096 bytes?',
  promesa:
    'Sabrás partir una dirección en etiqueta, índice y desplazamiento, explicar por qué una caché trae líneas enteras, por qué falla y cómo se clasifican sus fallos, qué gana con más vías y qué hace con las escrituras.',
  bloques: ['F'],
  temas: [
    {
      id: 'el-muro',
      compromiso:
        'Qué es el muro de memoria: el procesador pide datos más deprisa de lo que la memoria principal puede darlos, el cuello de botella de von Neumann medido en nanosegundos.',
    },
    {
      id: 'localidad',
      compromiso:
        'Qué son la localidad temporal y la espacial y por qué casi todos los programas las tienen.',
    },
    {
      id: 'una-memoria-pequena-delante',
      compromiso:
        'Por qué poner una memoria pequeña y rápida, hecha con las celdas SRAM del capítulo de circuitos con memoria, delante de una grande y lenta funciona casi siempre.',
    },
    {
      id: 'linea-de-cache',
      compromiso:
        'Por qué la caché trae los datos de 64 en 64 bytes y por qué, como mostró Ostrovsky, tocar uno de cada 16 enteros tarda casi lo mismo que tocar uno de cada 4.',
    },
    {
      id: 'filas-o-columnas',
      compromiso:
        'Por qué recorrer una matriz de C por filas aprovecha cada línea y recorrerla por columnas tira casi toda, visto en el laboratorio de microarquitectura con la memoria encendiéndose línea a línea.',
    },
    {
      id: 'partir-una-direccion',
      compromiso:
        'Cómo decide la caché dónde guardar un dato partiendo la dirección en etiqueta, índice de conjunto y desplazamiento.',
    },
    {
      id: 'correspondencia-directa',
      compromiso:
        'Cómo funciona una caché de correspondencia directa, con un único lugar posible para cada línea, y qué son los conflictos.',
    },
    {
      id: 'asociativa-por-conjuntos',
      compromiso:
        'Cómo funciona una caché asociativa por conjuntos, y la L1 de datos del anfitrión como ejemplo: 32 KiB, 8 vías, 64 conjuntos, 6 bits de desplazamiento y 6 de índice.',
    },
    {
      id: 'acierto-y-fallo',
      compromiso:
        'Qué pasa en un acierto y en un fallo, y cuánto tarda un acierto en la L1 de Zen 4 (4 o 5 ciclos).',
    },
    {
      id: 'tres-clases-de-fallo',
      compromiso:
        'Cuáles son las tres clases de fallo (forzosos, de capacidad y de conflicto) y cómo se separan simulando a la vez cachés alternativas, como propusieron Hill y Smith.',
    },
    {
      id: 'cuanto-ayudan-las-vias',
      compromiso:
        'Cuánto ayuda la asociatividad según Hill y Smith (1989): pasar de 8 a 4 vías, de 4 a 2 y de 2 a correspondencia directa sube los fallos cerca de un 5, un 10 y un 30 por ciento.',
    },
    {
      id: 'reemplazo',
      compromiso:
        'A quién se echa cuando el conjunto está lleno: el menos usado recientemente, sus aproximaciones baratas o uno al azar.',
    },
    {
      id: 'escrituras',
      compromiso:
        'Qué hace una caché con las escrituras: escritura directa o diferida con bit de sucio (la L1 de Zen 4 es de escritura diferida), y si se trae o no la línea a la caché cuando se escribe en una que no está.',
    },
    {
      id: 'cache-de-victimas',
      compromiso:
        'Qué propuso Jouppi en 1990 con la caché de víctimas, una caché pequeña para lo que acaban de echar.',
    },
    {
      id: 'nueve-que-se-estorban',
      compromiso:
        'Por qué en el anfitrión ocho direcciones separadas 4096 bytes se leen en cuatro ciclos y nueve cuestan más de cuatro veces eso, mientras que con 4160 bytes de separación siempre se leen en cuatro ciclos, explicado con índices y vías.',
    },
  ],
  prerrequisitos: ['programa-almacenado', 'enteros'],
  dialogaCon: ['especulacion-y-spectre', 'datos-y-cache', 'arboles-para-la-cache'],
  hitos: ['ms-1989-hill-smith-cache-associativity'],
  laboratorios: ['lab02'],
  laminas: ['lam-cache-asociativa-por-conjuntos'],
  instrumentos: ['ins-simulador-de-cache'],
  terminos: [
    'muro-de-memoria',
    'localidad',
    'cache',
    'linea-de-cache',
    'asociatividad-de-cache',
    'fallo-de-cache',
    'fallo-obligatorio',
    'fallo-de-capacidad',
    'fallo-de-conflicto',
    'politica-de-reemplazo',
    'escritura-directa',
    'escritura-diferida',
    'cache-de-victimas',
  ],
  fuentes: [
    'hill-smith-1989-cache-associativity',
    'cmu-15213-2015-11-memory-hierarchy',
    'cmu-15213-2015-12-cache-memories',
    'drepper-2007-memory',
    'amd-2023-sog-zen4-57647',
    'mutlu-eth-2022-lec23-caches',
  ],
  lecturas: [
    'ostrovsky-2010-gallery-cache-effects',
    'ref-jouppi-1990-victim-cache',
    'ref-wulf-mckee-1995-memory-wall',
    'ref-hennessy-patterson-2017-caqa-6ed',
  ],
});

const jerarquiaDeCaches = planificar({
  id: 'jerarquia-de-caches',
  titulo: 'Cachés de verdad',
  pregunta:
    '¿Por qué recorrer una lista enlazada puede ser cien veces más lento que recorrer los mismos datos guardados en orden?',
  promesa:
    'Sabrás dibujar las cachés de una máquina real a partir de una curva de tiempos, explicar qué hacen la prebúsqueda y los fallos en paralelo, por qué perseguir punteros es lo peor que se le puede pedir a la memoria y cómo se ordenan los datos y los bucles para aprovechar cada nivel.',
  bloques: ['F'],
  temas: [
    {
      id: 'una-lista-desordenada',
      compromiso:
        'Por qué en el anfitrión cada salto de una lista con los nodos desordenados cuesta 4 ciclos si la lista ocupa 16 KiB y noventa veces más si ocupa 256 MiB, mientras que con los nodos en orden cuesta entre 4 y 6 ciclos sea cual sea el tamaño.',
    },
    {
      id: 'por-que-varios-niveles',
      compromiso:
        'Por qué una sola caché no puede ser a la vez grande y rápida, y por qué eso lleva a poner varios niveles.',
    },
    {
      id: 'las-caches-del-anfitrion',
      compromiso:
        'Cómo son las cachés del anfitrión: L1 de instrucciones y de datos de 32 KiB y L2 de 1 MiB en cada núcleo, L3 de 16 MiB compartida, con las latencias que da AMD para Zen 4 (4 o 5 ciclos, no menos de 14 y unos 50 de media).',
    },
    {
      id: 'inclusiva-y-de-victimas',
      compromiso:
        'Qué significa que la L2 de Zen 4 incluya todo lo que hay en la L1 y que la L3 sea de víctimas, llenada con lo que expulsa la L2, y qué cambia entre una caché privada y una compartida.',
    },
    {
      id: 'medir-persiguiendo-punteros',
      compromiso:
        'Cómo se miden las latencias de cada nivel persiguiendo punteros en orden aleatorio, como en el programa de Drepper, y por qué cada lectura tiene que depender de la anterior para que la medida no engañe.',
    },
    {
      id: 'prebusqueda',
      compromiso:
        'Cómo adivina el hardware el siguiente acceso cuando los accesos siguen un patrón regular y trae la línea antes de que se pida, por qué eso solo funciona si el acceso es predecible y por qué la columna secuencial de la medida casi no cambia.',
    },
    {
      id: 'fallos-en-paralelo',
      compromiso:
        'Por qué el núcleo puede esperar varias líneas a la vez cuando los accesos no dependen unos de otros, que es lo que separa recorrer un array de recorrer una lista aunque los dos fallen en caché.',
    },
    {
      id: 'alcance-del-tlb',
      compromiso:
        'Qué otras cachés hay que no guardan datos (la de microoperaciones, el BTB y la TLB) y por qué la TLB de datos de Zen 4, con 72 entradas en el primer nivel y 3072 en el segundo, solo cubre 288 KiB y 12 MiB con páginas de 4 KiB: otro escalón en la curva, que el volumen 2 explica.',
    },
    {
      id: 'latencia-y-ancho-de-banda-por-nivel',
      compromiso:
        'Por qué cada nivel tiene su latencia y su ancho de banda, y por qué mejorar uno no mejora el otro.',
    },
    {
      id: 'montana-de-memoria',
      compromiso:
        'Cómo se lee la montaña de memoria de CS:APP, que mide a la vez el efecto del tamaño de los datos y del paso entre accesos.',
    },
    {
      id: 'cuatro-recorridos',
      compromiso:
        'Qué pasa en la caché con cuatro formas de recorrer los mismos datos (por filas, por columnas, saltando de k en k y persiguiendo punteros), comparadas lado a lado en el laboratorio de microarquitectura.',
    },
    {
      id: 'por-bloques',
      compromiso:
        "Cómo se multiplica una matriz por bloques para que cada trozo se reutilice mientras está en caché, con la explicación de Bryant y O'Hallaron y la escena del laboratorio.",
    },
    {
      id: 'contar-bloques',
      compromiso:
        'Cómo el modelo de memoria externa del capítulo de coste y complejidad, que cuenta bloques transferidos y no operaciones, sirve para predecir lo que cuesta cada nivel de la jerarquía.',
    },
    {
      id: 'datos-para-la-cache',
      compromiso:
        'Por qué cambia el tiempo según se guarden las partículas «P» como array de estructuras o como estructura de arrays, y qué propone el diseño orientado a datos de los motores de juego.',
    },
  ],
  prerrequisitos: ['cache'],
  dialogaCon: ['coste-y-complejidad', 'traducir-direcciones', 'medir-la-memoria', 'bloques-y-teselas'],
  hitos: ['ms-2007-drepper-memory'],
  hiperaristas: [
    'he-full-stack-memory-and-ownership',
    'he-dsa-and-cache-conscious-layouts',
    'he-game-engines-graphics-and-dod-ecs',
  ],
  laboratorios: ['lab02'],
  laminas: ['lam-jerarquia-del-anfitrion'],
  instrumentos: ['ins-curva-de-latencias'],
  rayosx: ['rx-matriz-por-bloques'],
  terminos: [
    'jerarquia-de-memoria',
    'cache-inclusiva',
    'prebusqueda',
    'persecucion-de-punteros',
    'paralelismo-de-memoria',
  ],
  fuentes: [
    'amd-2023-sog-zen4-57647',
    'drepper-2007-memory',
    'cmu-15213-2015-12-cache-memories',
    'csapp3e-2015-waside-cache-blocking',
    'ostrovsky-2010-gallery-cache-effects',
    'mutlu-eth-2022-lec24a-multicore-caches',
    'slotin-2022-alg-08_external_memory_model',
  ],
  lecturas: ['travisdowns-2020-concurrency-costs', 'intel-2026-optimization-manual-vol1'],
  hilos: ['particulas'],
});

const coherencia = planificar({
  id: 'coherencia',
  titulo: 'Varios núcleos, una memoria',
  pregunta: '¿Por qué dos hilos que tocan variables distintas se estorban como si compartieran una?',
  promesa:
    'Sabrás explicar qué promete la coherencia de caché, seguir línea a línea los protocolos MSI, MESI y MOESI, decir cuándo hace falta un directorio y reconocer y quitar la compartición falsa en tu código.',
  bloques: ['F'],
  temas: [
    {
      id: 'dos-contadores',
      compromiso:
        'Por qué dos hilos que incrementan cada uno su propio contador tardan unos 1,6 nanosegundos por suma si los contadores están en la misma línea de 64 bytes y unos 0,5 si están en líneas distintas, en el anfitrión, y cómo se lee ese programa: `pthread_create` pone una función a correr en otro hilo y `pthread_join` espera a que termine.',
    },
    {
      id: 'copias-que-envejecen',
      compromiso:
        'Qué problema aparece con dos cachés privadas que guardan copias de la misma línea: si una escribe, la copia de la otra se queda vieja.',
    },
    {
      id: 'que-promete-la-coherencia',
      compromiso:
        'Qué promete la coherencia según Nagarajan, Sorin, Hill y Wood: un solo escritor o varios lectores en cada momento, y que cada lectura vea el valor de la última escritura.',
    },
    {
      id: 'por-lineas',
      compromiso:
        'Por qué la coherencia se lleva línea a línea y no variable a variable, que es de donde sale la compartición falsa.',
    },
    {
      id: 'espionaje',
      compromiso:
        'Cómo funciona un protocolo de espionaje sobre un bus, en el que cada caché escucha lo que piden las demás.',
    },
    {
      id: 'msi',
      compromiso:
        'Cómo cambia una línea entre los estados modificado, compartido e inválido del protocolo MSI con cada lectura, cada escritura y cada petición de otro núcleo, seguido en el laboratorio de microarquitectura.',
    },
    {
      id: 'mesi',
      compromiso:
        'Qué ahorra el estado exclusivo del protocolo MESI (el de Illinois, de Papamarcos y Patel en 1984): escribir sin avisar a nadie cuando nadie más tiene la línea.',
    },
    {
      id: 'moesi',
      compromiso:
        'Qué añade el estado propietario de MOESI: compartir una línea modificada sin escribirla antes en memoria.',
    },
    {
      id: 'directorios',
      compromiso:
        'Por qué con muchos núcleos no basta con que todos escuchen todo y cómo un directorio apunta qué cachés tienen cada línea para avisar solo a esas.',
    },
    {
      id: 'software-o-hardware',
      compromiso:
        'Qué compararon Adve, Adve, Hill y Vernon en 1991 entre mantener la coherencia por software o por hardware, y por qué concluyeron que el software podía acercarse al hardware en muchos programas.',
    },
    {
      id: 'comparticion-verdadera-y-falsa',
      compromiso:
        'Cómo se distinguen la compartición verdadera, cuando dos hilos usan el mismo dato, y la falsa, cuando solo comparten la línea, y cómo se quita esta (separar los datos a 64 bytes, contadores por hilo).',
    },
    {
      id: 'coste-de-un-atomico',
      compromiso:
        'Qué es una operación atómica como `atomic_fetch_add`, que lee, suma y escribe sin que otro núcleo pueda meterse en medio, y cuánto cuesta con y sin competencia entre núcleos, según la escalera de costes de Travis Downs, que va del nivel 0 («Vanilla») al 5 («Catastrophe»).',
    },
    {
      id: 'lo-que-no-promete',
      compromiso:
        'Qué no promete la coherencia: nada dice del orden en que un núcleo ve las escrituras de otro en direcciones distintas, que es el tema del capítulo siguiente.',
    },
  ],
  prerrequisitos: ['cache'],
  dialogaCon: ['exclusion-mutua', 'patologias-concurrentes', 'orden-de-la-memoria'],
  hitos: ['ms-1991-adve-hw-sw-coherence'],
  hiperaristas: ['he-concurrency-and-memory-models'],
  laboratorios: ['lab02'],
  laminas: ['lam-protocolo-mesi'],
  instrumentos: ['ins-protocolo-de-coherencia'],
  terminos: [
    'coherencia-de-cache',
    'protocolo-de-espionaje',
    'protocolo-mesi',
    'directorio-de-coherencia',
    'comparticion-verdadera',
    'comparticion-falsa',
  ],
  fuentes: [
    'nagarajan-sorin-hill-wood-2020-primer-2ed',
    'adve-hill-vernon-1991-hw-sw-coherence',
    'mutlu-eth-2022-lec24a-multicore-caches',
    'ostrovsky-2010-gallery-cache-effects',
    'travisdowns-2020-concurrency-costs',
  ],
  lecturas: ['ref-papamarcos-patel-1984-illinois-mesi'],
});

const ordenDeLaMemoria = planificar({
  id: 'orden-de-la-memoria',
  titulo: 'El orden que nadie prometió',
  pregunta:
    '¿Cómo pueden dos hilos leer los dos un 0 si cada uno escribió un 1 antes de mirar lo que había escrito el otro?',
  promesa:
    'Sabrás explicar qué es un modelo de consistencia, por qué el búfer de almacenamiento de cada núcleo permite que los dos hilos lean 0 aunque las cachés sean coherentes, qué ordena cada barrera en x86, Arm y RISC-V y por qué un programa sin carreras de datos no tiene que preocuparse de nada de esto.',
  bloques: ['F'],
  temas: [
    {
      id: 'los-dos-leen-cero',
      compromiso:
        'Por qué en el anfitrión los dos hilos leyeron 0 en decenas de miles de los dos millones de rondas de la prueba SB, y por qué con una barrera entre la escritura y la lectura no pasó ninguna vez. El programa usa variables `atomic_int` con `memory_order_relaxed`: cada acceso es atómico y no se pide ningún orden entre ellos.',
    },
    {
      id: 'modelo-de-consistencia',
      compromiso:
        'Qué es un modelo de consistencia: la lista de valores que puede dar cada lectura en un programa con varios hilos.',
    },
    {
      id: 'consistencia-secuencial',
      compromiso:
        'Qué es la consistencia secuencial que formalizó Lamport (un único orden de todas las operaciones que respeta el orden de cada programa) y por qué prohíbe que los dos hilos de la prueba SB lean 0.',
    },
    {
      id: 'bufer-de-almacenamiento',
      compromiso:
        'Por qué cada núcleo deja sus escrituras en un búfer de almacenamiento en lugar de esperar a que lleguen a la caché, y cómo eso permite que una lectura posterior se adelante.',
    },
    {
      id: 'reenvio',
      compromiso:
        'Por qué un núcleo puede leer su propia escritura del búfer antes de que la vean los demás, lo que Intel llama reenvío dentro del procesador.',
    },
    {
      id: 'tso',
      compromiso:
        'Qué permite el modelo TSO de x86: según Intel, solo que una carga se adelante a un almacenamiento anterior a otra dirección, nunca a uno a la misma dirección.',
    },
    {
      id: 'modelos-mas-debiles',
      compromiso:
        'Qué más permiten Arm y RISC-V, que también pueden reordenar almacenamientos entre sí y cargas entre sí, y qué pruebas de tornasol dan resultados distintos en x86 y en Arm.',
    },
    {
      id: 'barreras',
      compromiso:
        'Qué ordena cada barrera de memoria: `mfence` y las instrucciones con `lock` en x86, `dmb` en Arm y `fence` en RISC-V, y cuál hace falta para que la prueba SB no dé dos ceros.',
    },
    {
      id: 'la-barrera-que-elige-el-compilador',
      compromiso:
        'Por qué GCC 15 compila `atomic_thread_fence(memory_order_seq_cst)` como `lock orq $0x0,(%rsp)` y no como `mfence`, visto en el desensamblado.',
    },
    {
      id: 'coherencia-no-es-consistencia',
      compromiso:
        'Por qué la coherencia de caché no garantiza la consistencia secuencial: la primera habla de una dirección y la segunda de todas a la vez, con la prueba SB como contraejemplo, que en el laboratorio sale con las cachés perfectamente coherentes.',
    },
    {
      id: 'programas-sin-carreras',
      compromiso:
        'Qué garantiza el modelo DRF0 de Adve y Hill (1990): un programa sin carreras de datos se comporta como si la memoria fuera secuencialmente consistente, aunque el hardware no lo sea.',
    },
    {
      id: 'pruebas-de-tornasol',
      compromiso:
        'Cómo se describe un modelo de memoria con pruebas de tornasol (SB, MP y LB), qué pregunta cada una y cómo se buscan en el laboratorio los finales que parecían imposibles.',
    },
    {
      id: 'un-modelo-para-varias-arquitecturas',
      compromiso:
        'Cómo el documento de barreras del núcleo de Linux escribe un único modelo para muchas arquitecturas, como adelanto de los modelos de memoria de los lenguajes del volumen 6.',
    },
  ],
  prerrequisitos: ['coherencia'],
  dialogaCon: ['ocurre-antes', 'acquire-y-release', 'modelos-de-memoria-reales'],
  hiperaristas: ['he-concurrency-and-memory-models'],
  mitos: [18],
  laboratorios: ['lab02'],
  laminas: ['lam-bufer-de-almacenamiento'],
  instrumentos: ['ins-pruebas-de-tornasol'],
  rayosx: ['rx-barrera-seq-cst'],
  terminos: [
    'consistencia-de-memoria',
    'consistencia-secuencial',
    'bufer-de-almacenamiento',
    'tso',
    'barrera-de-memoria',
    'prueba-de-tornasol',
  ],
  fuentes: [
    'nagarajan-sorin-hill-wood-2020-primer-2ed',
    'intel-2026-sdm-vol3a',
    'adve-hill-1990-weak-ordering-drf0',
    'riscv-2026-isa-spec',
  ],
  lecturas: [
    'arm-2026-atomicsabi64',
    '12-linux-2026-memory-barriers',
    'ref-adve-gharachorloo-1996-consistency-tutorial',
  ],
});

const dram = planificar({
  id: 'dram',
  titulo: 'DRAM por dentro',
  pregunta:
    '¿Por qué la memoria principal tarda cien veces más que la caché, y cómo puede una lectura cambiar un bit que nadie ha tocado?',
  promesa:
    'Sabrás explicar cómo guarda un bit una celda de DRAM y por qué hay que refrescarla, cómo se organiza la memoria en canales, bancos, filas y columnas, por qué acertar en la fila abierta es más rápido y cómo RowHammer convierte lecturas en escrituras.',
  bloques: ['F'],
  temas: [
    {
      id: 'leer-que-escribe',
      compromiso:
        'Qué publicaron Kim, Mutlu y su equipo en 2014: leer muchas veces la misma dirección de memoria cambia bits de otras direcciones, con solo 139 000 lecturas y en 110 de 129 módulos.',
    },
    {
      id: 'celda-dram',
      compromiso:
        'Cómo guarda un bit la celda de DRAM, un transistor y un condensador, frente a los seis transistores de la celda SRAM, y por qué eso la hace mucho más densa y barata.',
    },
    {
      id: 'leer-descarga',
      compromiso:
        'Por qué leer una celda de DRAM la descarga, y cómo el amplificador de lectura detecta el bit y lo vuelve a escribir.',
    },
    {
      id: 'refresco',
      compromiso:
        'Por qué el condensador pierde la carga y hay que refrescar cada celda, cada 64 ms en la mayoría de los chips según Drepper, y por qué mientras se refresca no se puede leer.',
    },
    {
      id: 'filas-y-columnas',
      compromiso:
        'Cómo se organiza un chip de DRAM en una matriz de filas y columnas, y por qué al activar una fila entera esta pasa al búfer de fila.',
    },
    {
      id: 'fila-abierta',
      compromiso:
        'Por qué leer de la fila que ya está abierta es mucho más rápido que abrir otra, y qué es un conflicto de banco cuando dos programas piden filas distintas del mismo banco.',
    },
    {
      id: 'bancos-rangos-y-canales',
      compromiso:
        'Cómo trabajan a la vez varias matrices en bancos, rangos y canales, y cómo el controlador reparte los bits de la dirección física entre ellos.',
    },
    {
      id: 'temporizacion',
      compromiso:
        'Qué significan los números de un módulo de memoria (tRCD, CL, tRP y tRAS, en la notación «2-3-2-8-T1» que explica Drepper) y por qué una DRAM rápida sigue tardando decenas de nanosegundos.',
    },
    {
      id: 'latencia-frente-a-ancho-de-banda',
      compromiso:
        'Por qué la memoria del anfitrión tarda más de 100 ns en un acceso aleatorio (unos 185 con páginas de 4 KiB, porque entonces cuenta también traducir la dirección) y aun así entrega decenas de gigabytes por segundo leyendo de seguido, y qué parte de esa diferencia es paralelismo.',
    },
    {
      id: 'subarrays',
      compromiso:
        'Qué propone el paralelismo entre subarrays (SALP, 2012) para que dos peticiones al mismo banco no se estorben tanto.',
    },
    {
      id: 'celdas-cada-vez-mas-pequenas',
      compromiso:
        'Por qué cada vez cuesta más hacer más pequeñas las celdas de DRAM según Mutlu (2013): fabricar es más complejo, las celdas son menos fiables y pierden más carga, y un hipotético chip de 64 Gb pasaría el 46 % de su tiempo refrescando filas.',
    },
    {
      id: 'rowhammer',
      compromiso:
        'Por qué activar una fila muchas veces perturba las filas vecinas, cómo se convirtió eso en un ataque y qué defensas se han probado, según la retrospectiva de Mutlu y Kim de 2020.',
    },
    {
      id: 'ecc',
      compromiso:
        'Cómo corrige ECC un bit y detecta dos en cada palabra de 64 bits con 8 bits de código, y por qué no basta contra RowHammer cuando una misma palabra pierde dos o más bits.',
    },
  ],
  prerrequisitos: ['circuitos-con-memoria', 'jerarquia-de-caches'],
  dialogaCon: ['mover-datos', 'medir-la-memoria', 'defensas-de-memoria'],
  hitos: ['ms-2012-salp-dram-memory-scaling', 'ms-2014-rowhammer-dram'],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
  laminas: ['lam-celda-dram', 'lam-organizacion-de-la-dram'],
  instrumentos: ['ins-banco-de-dram'],
  terminos: [
    'dram',
    'celda-dram',
    'refresco',
    'banco-de-memoria',
    'bufer-de-fila',
    'canal-de-memoria',
    'ancho-de-banda',
    'rowhammer',
    'ecc',
  ],
  fuentes: [
    'drepper-2007-memory',
    'kim-mutlu-2014-rowhammer',
    'kim-mutlu-2012-salp-dram',
    'mutlu-2013-memory-scaling',
    'mutlu-eth-2022-lec22-dram',
    'cmu-15213-2015-11-memory-hierarchy',
  ],
  lecturas: ['mutlu-kim-2020-rowhammer-retrospective', 'chang-mutlu-2016-dram-latency'],
});

const moverDatos = planificar({
  id: 'mover-datos',
  titulo: 'Mover datos',
  pregunta:
    '¿Qué cuesta llevar datos de un lugar a otro: de un núcleo a otro, de la memoria a un dispositivo o de la CPU a la GPU?',
  promesa:
    'Sabrás distinguir transferir, copiar, mover y migrar, estimar cuánto tarda cada camino, explicar qué es NUMA, cómo escribe un dispositivo en memoria sin el procesador con DMA, qué traduce un IOMMU y qué da de sí una conexión PCIe.',
  bloques: ['F'],
  temas: [
    {
      id: 'cuatro-verbos',
      compromiso:
        'Qué distingue transferir (llevar bytes por un canal), copiar (que haya dos), mover (que el original deje de valer) y migrar (que cambie dónde viven los datos), con el sentido que tendrán en el resto del libro.',
    },
    {
      id: 'copiar-cuesta-mas-que-leer',
      compromiso:
        'Por qué en el anfitrión copiar 1 GiB con `memcpy` va a unos 18,5 GB/s cuando leerlo va a unos 33,7: hay que leer el origen y escribir el destino, una escritura normal trae antes la línea a la caché y las escrituras no temporales se lo ahorran, según Drepper; la glibc 2.43 del anfitrión las usa por encima de 12 MiB.',
    },
    {
      id: 'escrituras-no-temporales',
      compromiso:
        'Qué son las escrituras no temporales, que según Drepper «do not read a cache line and then modify it», y cuándo compensa usarlas al copiar datos que no se van a volver a leer pronto.',
    },
    {
      id: 'numa',
      compromiso:
        'Qué es NUMA en una máquina con varios zócalos: memoria local y remota con distintos tiempos de acceso y el «factor NUMA» que explica Drepper, frente al anfitrión, que tiene un solo nodo.',
    },
    {
      id: 'interconexiones',
      compromiso:
        'Cómo se conectan entre sí los núcleos y los chips (anillos, mallas y conexiones punto a punto) y qué viaja por esos caminos.',
    },
    {
      id: 'dma',
      compromiso:
        'Qué es el DMA, que deja a un dispositivo leer y escribir la memoria sin que el procesador copie cada byte, y por qué entonces el procesador tiene que saber cuándo ha terminado.',
    },
    {
      id: 'direcciones-de-bus-e-iommu',
      compromiso:
        'Por qué un dispositivo no ve las mismas direcciones que el procesador (la documentación de Linux las llama direcciones de bus) y cómo un IOMMU traduce y protege esas direcciones.',
    },
    {
      id: 'dma-y-caches',
      compromiso:
        'Qué diferencia hay en Linux entre una correspondencia DMA coherente, que se prepara al arrancar el controlador, y una de flujo, que se prepara para cada transferencia y que la documentación pide imaginar como algo «outside the coherency domain», y quién vacía qué caché y cuándo.',
    },
    {
      id: 'pcie',
      compromiso:
        'Cómo está hecho un enlace PCIe con sus carriles y generaciones, y cuánto da por sentido: 31,5 GB/s en un PCIe 4.0 de 16 carriles según la ficha de la A100 de NVIDIA.',
    },
    {
      id: 'hacia-la-gpu',
      compromiso:
        'Qué hay que hacer para que una GPU trabaje con datos de la CPU (copiar a la memoria del dispositivo, solapar la copia con el cálculo) y por qué la memoria unificada es en realidad una migración de páginas, como se verá en el volumen 8.',
    },
    {
      id: 'mover-o-calcular',
      compromiso:
        'Por qué a menudo cuesta más mover un dato que calcular con él, contando operaciones por byte transferido, como adelanto del modelo de la línea de techo del volumen 6.',
    },
  ],
  prerrequisitos: ['dram'],
  dialogaCon: ['cruzar-el-bus', 'memoria-unificada', 'memoria-virtual', 'registros-del-hardware'],
  hiperaristas: ['he-os-virtual-memory-and-isolation', 'he-gpu-cuda-simt-and-ai-kernels'],
  laboratorios: ['lab02'],
  laminas: ['lam-caminos-de-un-byte'],
  instrumentos: ['ins-calculadora-de-transferencias'],
  terminos: ['numa', 'dma', 'direccion-de-bus', 'iommu', 'pcie'],
  fuentes: ['linux-2026-dma-api-howto', '17-2020-nvidia-ampere-a100-whitepaper', 'drepper-2007-memory'],
  lecturas: [
    'linux-2026-dma-api-reference',
    'corbet-rubini-kroah-hartman-2005-ldd3',
    '02-bakhvalov-2024-perf-book-2ed',
    'williams-waterman-patterson-2008-roofline',
  ],
});

const sinSistemaOperativo = planificar({
  id: 'sin-sistema-operativo',
  titulo: 'Un ordenador sin sistema operativo',
  pregunta:
    '¿Qué le queda a un programa cuando no hay sistema operativo que lo cargue, le dé memoria y le preste `memcpy`?',
  promesa:
    'Sabrás explicar qué es un microcontrolador, qué garantiza C a un programa autónomo y qué da por hecho el compilador aunque no haya biblioteca, y leer el mapa de memoria de un Cortex-M4: dónde está la flash, dónde la SRAM, dónde los periféricos y qué protege la MPU.',
  bloques: ['R'],
  temas: [
    {
      id: 'el-memcpy-que-nadie-pidio',
      compromiso:
        'Por qué una función que solo copia una estructura de 256 bytes, compilada con Clang 21 para Cortex-M4 sin biblioteca estándar, no enlaza («undefined symbol: __aeabi_memcpy4») aunque el programa nunca llame a `memcpy`.',
    },
    {
      id: 'lo-que-hace-un-sistema-operativo',
      compromiso:
        'Qué hace un sistema operativo por un programa (cargarlo, darle memoria, ficheros, hilos y protección) y qué tiene que resolver el programa por su cuenta cuando no lo hay.',
    },
    {
      id: 'microcontrolador',
      compromiso:
        'Qué es un microcontrolador (núcleo, flash, SRAM y periféricos en un solo chip, sin MMU), en qué se diferencia de un procesador de aplicaciones y por qué hay uno en una lavadora, en un ratón o en la centralita de un coche.',
    },
    {
      id: 'anfitrion-y-autonomo',
      compromiso:
        'Qué distingue en C23 un entorno anfitrión de uno autónomo y qué cabeceras de la biblioteca tiene que dar cada uno, según la norma.',
    },
    {
      id: 'lo-que-el-compilador-da-por-hecho',
      compromiso:
        'Qué funciones da por hechas el compilador aunque no haya biblioteca (`memcpy`, `memset` y las funciones de ayuda de la ABI de Arm, como `__aeabi_memcpy4`) y quién tiene que escribirlas.',
    },
    {
      id: 'autonomo-en-cpp-y-en-rust',
      compromiso:
        'Qué decía en 2006 el informe técnico de C++ sobre rendimiento (TR 18015) acerca de los sistemas empotrados, cómo han ido ampliando la biblioteca autónoma de C++ las propuestas P0829, P1642, P2338, P2407 y P2976, y qué significa `#![no_std]` en Rust.',
    },
    {
      id: 'mapa-de-memoria',
      compromiso:
        'Cómo reparte el Cortex-M4 sus 4 GB de direcciones fijas: código desde 0x00000000, SRAM desde 0x20000000, periféricos desde 0x40000000, RAM y dispositivos externos, y el bus privado del procesador desde 0xE0000000.',
    },
    {
      id: 'flash-y-sram',
      compromiso:
        'Dónde vive el código (flash), dónde las variables (SRAM) y qué sobrevive a un corte de corriente, enlazando con las memorias volátiles y no volátiles del capítulo de circuitos con memoria.',
    },
    {
      id: 'bit-banding',
      compromiso:
        'Qué es el bit-banding del Cortex-M4, que da a cada bit de ciertas zonas una palabra propia, y por qué escribir en ella cambia el bit sin dejar sitio a una interrupción aunque el hardware siga leyendo y escribiendo la palabra entera.',
    },
    {
      id: 'mpu',
      compromiso:
        'Qué hace la MPU, con ocho regiones (de la 0 a la 7) con permisos y atributos más un mapa de fondo, y por qué protege la memoria sin traducir direcciones como haría una MMU.',
    },
    {
      id: 'donde-se-prueba',
      compromiso:
        'Qué se puede probar en el ordenador de escritorio (compilar, enlazar y leer el binario), qué en un emulador y qué solo en la placa, y por qué no se puede fiar todo a lo primero.',
    },
  ],
  prerrequisitos: ['programa-almacenado'],
  dialogaCon: ['nucleo-y-privilegios', 'circuitos-con-memoria', 'arranque-sin-sistema'],
  hitos: ['ms-2006-cpp-tr18015-freestanding-volatile'],
  hiperaristas: [
    'he-c-and-cpp-evolution-1972-2026',
    'he-os-virtual-memory-and-isolation',
    'he-embedded-freestanding-and-real-time',
  ],
  laminas: ['lam-mapa-de-memoria-cortex-m4', 'lam-con-y-sin-sistema'],
  instrumentos: ['ins-mapa-de-memoria', 'ins-regiones-de-la-mpu'],
  terminos: [
    'entorno-anfitrion',
    'entorno-autonomo',
    'microcontrolador',
    'mapa-de-direcciones-fisicas',
    'memoria-flash',
    'bit-banding',
    'mpu',
  ],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '07-spec-2018-wg14-c17-n2310',
    '07-spec-2020-wg21-cpp20-n4861',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-spec-2026-wg21-cpp26-n5050',
    '07-spec-2006-iso-tr18015',
    'wg21-2019-p0829r4-freestanding',
    'wg21-2022-p1642r11-freestanding-easy',
    'wg21-2023-p2338r4-freestanding-char-clib',
    'wg21-2023-p2407r5-freestanding-partial-classes',
    'wg21-2024-p2976r1-freestanding-algorithms',
    'arm-2010-cortex-m4-dgug',
    'arm-2026-aapcs32',
    'system-v-2025-amd64-psabi',
    'st-2020-pm0214-stm32-cortex-m4',
    'rust-2026-embedonomicon',
    'cpq-2026-bare-metal-guide',
    'brown-2016-discovering-stm32',
    'valvano-2014-ebook-c02-fundamental-concepts',
    'lee-seshia-2025-embedded-systems-2ed',
  ],
  lecturas: ['rust-2026-embedded-book'],
});

const arranqueSinSistema = planificar({
  id: 'arranque-sin-sistema',
  titulo: 'Del botón de encendido a main',
  pregunta:
    '¿Qué hace un microcontrolador desde que le llega corriente hasta que ejecuta la primera línea de main?',
  promesa:
    'Sabrás leer la tabla de vectores de un binario para Cortex-M4, escribir un manejador de reinicio que prepare `.data` y `.bss`, explicar la diferencia entre la dirección donde se carga una sección y la dirección donde vive, y leer y escribir un guion de enlazado.',
  bloques: ['R'],
  temas: [
    {
      id: 'ocho-bytes',
      compromiso:
        'Qué dicen los ocho primeros bytes de un programa para Cortex-M4 (`00 20 00 20 8d 00 00 08`): leídos como dos palabras little-endian, dónde empieza la pila y dónde está la primera instrucción, con un 1 final que no es un error.',
    },
    {
      id: 'salir-del-reinicio',
      compromiso:
        'En qué estado sale el procesador del reinicio y qué es lo único que sabe hacer en ese momento: leer dos palabras de la dirección 0.',
    },
    {
      id: 'tabla-de-vectores',
      compromiso:
        'Qué contiene la tabla de vectores, que según Arm guarda el valor inicial del puntero de pila y la dirección de cada manejador de excepciones del procesador, y por qué el bit más bajo de cada dirección marca código Thumb.',
    },
    {
      id: 'mover-la-tabla',
      compromiso:
        'Por qué la tabla está en la dirección 0 al reiniciar y cómo el registro VTOR permite moverla después a otra dirección.',
    },
    {
      id: 'manejador-de-reinicio',
      compromiso:
        'Qué hace el manejador de reinicio, lo primero que se ejecuta, por qué puede escribirse en C y qué encuentra `main` si solo la llama.',
    },
    {
      id: 'secciones',
      compromiso:
        'Qué va en cada sección de un programa: `.text` el código, `.rodata` las constantes, `.data` las variables con valor inicial y `.bss` las que empiezan a cero.',
    },
    {
      id: 'vma-y-lma',
      compromiso:
        'Por qué `.data` tiene dos direcciones, la de carga en flash (LMA) y la de ejecución en SRAM (VMA), como explica el manual de GNU ld, y por qué el manejador de reinicio tiene que copiar una en otra.',
    },
    {
      id: 'bss-a-cero',
      compromiso:
        'Por qué `.bss` no ocupa sitio en la flash y quién la pone a cero antes de que `main` lea una variable global.',
    },
    {
      id: 'constructores-antes-de-main',
      compromiso:
        'Qué son `.init_array` y los constructores que C++ y `[[gnu::constructor]]` necesitan ejecutar antes de `main`, y cómo los ordena el enlazador por prioridad.',
    },
    {
      id: 'guion-de-enlazado',
      compromiso:
        'Cómo se escribe un guion de enlazado con `MEMORY` y `SECTIONS`, qué significa `> SRAM AT > FLASH`, cómo da nombre a las direcciones que usa el manejador de reinicio y por qué suponer que `.data` va detrás de `.text` falla el día que alguien añade una tabla con `const`.',
    },
    {
      id: 'leer-el-binario',
      compromiso:
        'Cómo se comprueba el resultado con `readelf -S -l`, el mapa del enlazador y los bytes de la tabla: en el experimento, la tabla en 0x08000000 y `.data` con VMA 0x20000000 y LMA 0x080000e4.',
    },
    {
      id: 'antes-de-main',
      compromiso:
        'Qué más pasa antes de `main` en los ejemplos de los fabricantes (relojes, arreglos de errores del chip en una función `SystemInit`) y por qué conviene saber qué hacen.',
    },
    {
      id: 'si-main-vuelve',
      compromiso:
        'Qué pasa si `main` termina en un sistema sin nadie a quien volver, y por qué el manejador de reinicio de Memfault la sigue de un bucle infinito.',
    },
    {
      id: 'arranque-en-rust',
      compromiso: 'Cómo se escribe el mismo arranque en Rust con `#![no_std]`, siguiendo el Embedonomicon.',
    },
  ],
  prerrequisitos: ['sin-sistema-operativo', 'llamadas-y-pila'],
  dialogaCon: ['del-archivo-al-proceso', 'enlazador', 'archivos-objeto'],
  hitos: ['ms-2024-bare-metal-cortexm-dma-embedded-rust'],
  hiperaristas: ['he-compilation-lowering-linking-and-abi', 'he-embedded-freestanding-and-real-time'],
  laminas: ['lam-del-encendido-a-main'],
  instrumentos: ['ins-guion-de-enlazado'],
  rayosx: ['rx-tabla-de-vectores'],
  terminos: ['tabla-de-vectores', 'manejador-de-reinicio', 'seccion', 'vma', 'lma', 'guion-de-enlazado'],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    'arm-2010-cortex-m4-dgug',
    'memfault-2019-zero-to-main-1',
    'memfault-2019-linker-scripts',
    '06-2026-gnu-ld-linker-manual',
    'brown-2016-discovering-stm32',
    'cpq-2026-bare-metal-guide',
    'rust-2026-embedonomicon',
    'samek-2009-uml-statecharts-cpp-2ed',
  ],
  lecturas: ['rust-2026-embedded-book', 'arm-2026-aapcs32', 'memfault-2019-cortex-m-hardfault'],
});

const registrosDelHardware = planificar({
  id: 'registros-del-hardware',
  titulo: 'Hablar con el hardware',
  pregunta:
    '¿Por qué mi bucle que espera a un periférico se queda colgado en cuanto compilo con optimizaciones?',
  promesa:
    'Sabrás leer y escribir los registros de un periférico desde C, encender un LED sin manual de bolsillo, explicar qué garantiza `volatile` y qué no, cuándo hace falta una barrera DMB, DSB o ISB y qué cambia si el periférico escribe en memoria por su cuenta.',
  bloques: ['R'],
  temas: [
    {
      id: 'una-palabra-de-diferencia',
      compromiso:
        'Por qué de dos funciones que esperan a que un periférico ponga a 1 un bit, compiladas con Clang 21 para Cortex-M4 con `-O2`, la que no dice `volatile` lee el registro una sola vez y se queda saltando a sí misma para siempre.',
    },
    {
      id: 'periferico-por-dentro',
      compromiso:
        'Cómo ve el procesador un periférico: unos pocos registros de estado, de control y de datos en direcciones fijas del mapa de memoria.',
    },
    {
      id: 'un-puntero-a-una-direccion-fija',
      compromiso:
        'Cómo se lee y se escribe un registro desde C con un puntero a una dirección fija, como el `#define PA5` de Valvano, y con estructuras de registros como el `GPIO_TypeDef` de ST.',
    },
    {
      id: 'encender-un-led',
      compromiso:
        'Qué pasos hacen falta para encender un LED en una placa STM32 (dar reloj al periférico, poner el pin como salida y escribir el dato), siguiendo el libro de Brown sobre una placa de unos 10 dólares.',
    },
    {
      id: 'leer-modificar-escribir',
      compromiso:
        'Por qué cambiar un bit leyendo, modificando y escribiendo el registro entero puede perder el cambio de otro, y cómo lo evitan los registros que ponen o borran bits sueltos (el BSRR de ST) y el bit-banding.',
    },
    {
      id: 'registros-con-efectos',
      compromiso:
        'Por qué algunos registros no se comportan como memoria: los que se borran al leerlos, los que se borran escribiendo un 1 y los bits reservados.',
    },
    {
      id: 'lo-que-garantiza-volatile',
      compromiso:
        'Qué garantiza `volatile` (que cada lectura y cada escritura se hacen) y qué no garantiza (el orden respecto a los accesos normales, la atomicidad ni que otro hilo vea el cambio), con los errores frecuentes que recoge Regehr.',
    },
    {
      id: 'compiladores-que-se-equivocan',
      compromiso:
        'Qué encontraron Eide y Regehr en 2008 al probar trece compiladores de C de uso profesional: todos generaban mal algún acceso `volatile`.',
    },
    {
      id: 'volatile-en-cpp',
      compromiso:
        'Qué usos de `volatile` declaró obsoletos C++20 con la propuesta P1152 de JF Bastien, por qué, y cuál de ellos rehabilitó C++23.',
    },
    {
      id: 'tipos-de-memoria-y-barreras',
      compromiso:
        'Qué distingue en Arm la memoria normal de la de dispositivo y la fuertemente ordenada, y qué hace cada barrera: DMB ordena los accesos a memoria, DSB espera a que terminen antes de seguir e ISB hace que las instrucciones siguientes vean su efecto, que es lo que pide Arm después de cambiar la MPU.',
    },
    {
      id: 'sondeo',
      compromiso:
        'Qué es esperar a un periférico por sondeo, preguntándole una y otra vez, y cuánto procesador se gasta en ello.',
    },
    {
      id: 'dma-y-cache-en-un-microcontrolador',
      compromiso:
        'Qué cambia cuando un periférico escribe él solo en memoria con DMA en un microcontrolador, y qué hay que hacer con la caché, si la hay, para que el procesador no lea datos viejos.',
    },
    {
      id: 'registros-en-linux',
      compromiso:
        'Por qué un controlador de Linux no usa como puntero la dirección que le da `ioremap` y lee y escribe los registros con funciones como `ioread32` e `iowrite32`, según el libro de Corbet, Rubini y Kroah-Hartman (2005).',
    },
    {
      id: 'registros-con-tipos',
      compromiso:
        'Cómo los paquetes de Rust generados con `svd2rust` describen cada registro con tipos que el compilador comprueba.',
    },
  ],
  prerrequisitos: ['sin-sistema-operativo'],
  dialogaCon: ['orden-de-la-memoria', 'mover-datos', 'comportamiento-indefinido'],
  hitos: ['ms-2005-ldd3-kernel-drivers-mmio-dma'],
  hiperaristas: ['he-c-and-cpp-evolution-1972-2026', 'he-embedded-freestanding-and-real-time'],
  laminas: ['lam-un-periferico-por-dentro'],
  instrumentos: ['ins-registro-de-perifericos'],
  rayosx: ['rx-volatile-en-un-bucle'],
  terminos: ['periferico', 'registro-de-periferico', 'mmio', 'sondeo', 'leer-modificar-escribir', 'volatile'],
  fuentes: [
    'valvano-2014-ebook-c06-ports-mmio',
    'brown-2016-discovering-stm32',
    'eide-regehr-2008-volatiles-miscompiled',
    'regehr-2010-nine-ways-volatile',
    'wg21-2019-p1152r4-deprecating-volatile',
    'arm-2010-cortex-m4-dgug',
    'corbet-rubini-kroah-hartman-2005-ldd3',
  ],
  lecturas: [
    'st-2020-pm0214-stm32-cortex-m4',
    'valvano-2021-ebook-c11-serial-uart',
    'rust-2026-embedded-book',
    'ref-yiu-2013-definitive-guide-cortex-m3-m4',
  ],
});

const interrupciones = planificar({
  id: 'interrupciones',
  titulo: 'Que el hardware te avise',
  pregunta:
    '¿Cómo atiende un microcontrolador a un botón, a un temporizador y a un puerto serie a la vez sin preguntar a cada uno todo el rato?',
  promesa:
    'Sabrás seguir una interrupción desde la bandera del periférico hasta el manejador y de vuelta, configurar prioridades en el NVIC, proteger los datos que comparten el programa y sus manejadores, leer un HardFault y explicar el controlador PLIC de RISC-V.',
  bloques: ['R'],
  temas: [
    {
      id: 'sumas-que-desaparecen',
      compromiso:
        'Por qué en el anfitrión, con una señal de Linux haciendo de interrupción, desaparecen más de nueve de cada diez sumas que hace el manejador sobre una variable compartida, y por qué basta con que el aviso llegue entre la lectura y la escritura del programa principal.',
    },
    {
      id: 'sondeo-o-aviso',
      compromiso:
        'Qué diferencia hay entre preguntar al periférico (sondeo) y que el periférico avise (interrupción), con la definición de Valvano.',
    },
    {
      id: 'ciclo-de-una-interrupcion',
      compromiso:
        'Qué pasa paso a paso: el periférico activa su bandera, el controlador la eleva, el procesador termina la instrucción en curso, guarda su estado y salta al manejador que indica la tabla de vectores.',
    },
    {
      id: 'apilado-automatico',
      compromiso:
        'Qué ocho palabras apila el Cortex-M4 al entrar en una excepción del procesador, qué es el valor `EXC_RETURN` y por qué gracias a eso un manejador puede ser una función normal de C.',
    },
    {
      id: 'tres-permisos',
      compromiso:
        'Por qué una interrupción necesita tres permisos para llegar: el del periférico (armarla), el del NVIC y el bit I de PRIMASK, y qué hacen `EnableInterrupts` y `DisableInterrupts`.',
    },
    {
      id: 'prioridades-y-anidamiento',
      compromiso:
        'Cómo funcionan las prioridades del NVIC, que admite hasta 256 niveles, y cómo una interrupción más urgente se adelanta a otra que se está atendiendo.',
    },
    {
      id: 'encadenar-y-llegar-tarde',
      compromiso:
        'Qué ahorran el encadenamiento de manejadores («tail-chaining») y la llegada tardía («late-arriving»), que evitan desapilar y volver a apilar.',
    },
    {
      id: 'latencia-de-interrupcion',
      compromiso:
        'Qué compone la latencia de una interrupción y qué la alarga: secciones con interrupciones desactivadas y manejadores más prioritarios.',
    },
    {
      id: 'seccion-critica',
      compromiso:
        'Qué es una sección crítica y por qué se desactivan las interrupciones el menor tiempo posible, con el mismo experimento del principio: con la señal bloqueada durante la suma no se pierde ninguna en dos millones de vueltas.',
    },
    {
      id: 'compartir-datos-con-un-manejador',
      compromiso:
        'Cómo se comparten datos con un manejador sin perder ninguno: `volatile` para que se lean de verdad, variables con un solo escritor y colas circulares entre el manejador y el programa principal.',
    },
    {
      id: 'reentrada',
      compromiso:
        'Qué es una función reentrante, que puede volver a empezar antes de terminar sin estropearse, y por qué las que guardan estado estático, como `strtok`, no se llaman desde un manejador.',
    },
    {
      id: 'excepciones-y-hardfault',
      compromiso:
        'Qué son los fallos de bus, de memoria y el HardFault de Cortex-M, y cómo se lee lo que dejó apilado el procesador para encontrar la instrucción culpable, con la guía de Memfault.',
    },
    {
      id: 'plic-de-risc-v',
      compromiso:
        'Cómo funciona el controlador PLIC de RISC-V, para hasta 1023 interrupciones (la 0 está reservada) y 15 872 contextos, con sus pasarelas, prioridades y el ciclo de reclamar y completar.',
    },
    {
      id: 'superbucle',
      compromiso:
        'Cómo es un superbucle, el programa empotrado más sencillo (un bucle infinito que atiende lo que las interrupciones dejan anotado), y dónde deja de dar abasto.',
    },
    {
      id: 'interrupciones-con-sistema-operativo',
      compromiso:
        'Qué cambia cuando hay un sistema operativo de por medio: el núcleo del sistema operativo atiende las interrupciones y los programas solo reciben avisos como las señales de Unix, que es lo que imitaba el experimento.',
    },
  ],
  prerrequisitos: ['registros-del-hardware', 'llamadas-y-pila'],
  dialogaCon: ['llamadas-al-sistema', 'rtos-por-dentro', 'exclusion-mutua'],
  hitos: ['ms-2014-valvano-stm32-embedded-pedagogy'],
  hiperaristas: ['he-embedded-freestanding-and-real-time'],
  laminas: ['lam-camino-de-una-interrupcion', 'lam-carrera-con-un-manejador'],
  instrumentos: ['ins-cronograma-de-interrupciones'],
  terminos: [
    'interrupcion',
    'manejador-de-interrupcion',
    'controlador-de-interrupciones',
    'prioridad-de-interrupcion',
    'latencia-de-interrupcion',
    'seccion-critica',
    'reentrada',
    'superbucle',
  ],
  fuentes: [
    'valvano-2014-ebook-c12-interrupts',
    'arm-2010-cortex-m4-dgug',
    'riscv-2023-plic-spec',
    'memfault-2019-cortex-m-hardfault',
  ],
  lecturas: [
    'lee-seshia-2025-embedded-systems-2ed',
    'st-2020-pm0214-stm32-cortex-m4',
    'corbet-rubini-kroah-hartman-2005-ldd3',
  ],
});

const rtosPorDentro = planificar({
  id: 'rtos-por-dentro',
  titulo: 'Un sistema operativo de bolsillo',
  pregunta:
    '¿Qué hace un sistema operativo de tiempo real para repartir un solo procesador entre varias tareas?',
  promesa:
    'Sabrás explicar qué es una tarea de un RTOS y en qué estados puede estar, cómo decide el planificador quién corre en cada tic, qué pasa registro a registro en un cambio de tarea en Cortex-M, cómo se comunican las tareas y las interrupciones y por qué un RTOS prefiere la memoria estática.',
  bloques: ['R'],
  temas: [
    {
      id: 'diez-millones-de-cambios',
      compromiso:
        'Por qué dos funciones que se ceden el procesador diez millones de veces tardan algo más de 500 ns por cambio con `swapcontext` de glibc y entre 8 y 10 ns con un cambio escrito a mano, y qué llamada al sistema explica la diferencia.',
    },
    {
      id: 'cuando-el-superbucle-no-basta',
      compromiso:
        'Por qué el superbucle del capítulo de interrupciones deja de dar abasto cuando hay varias actividades con urgencias distintas, y qué trae a cambio un RTOS.',
    },
    {
      id: 'tarea-de-un-rtos',
      compromiso:
        'Qué es una tarea en un RTOS: una función que nunca termina, con su propia pila y su prioridad, que es la versión más sencilla de lo que los volúmenes 2 y 6 llamarán hilo y tarea.',
    },
    {
      id: 'estados-de-una-tarea',
      compromiso:
        'En qué estados puede estar una tarea de FreeRTOS (en ejecución, lista, bloqueada y suspendida) y qué la hace pasar de uno a otro.',
    },
    {
      id: 'tic-del-sistema',
      compromiso:
        'Qué es el tic del sistema, una interrupción periódica del temporizador SysTick que despierta al planificador para que decida quién sigue.',
    },
    {
      id: 'quien-corre',
      compromiso:
        'Cómo elige FreeRTOS quién corre: la tarea lista de más prioridad expulsa a las demás, las de igual prioridad se turnan en cada tic si se activa el reparto por turnos y, si no hay nada que hacer, corre la tarea inactiva.',
    },
    {
      id: 'cambio-de-tarea-en-cortex-m',
      compromiso:
        'Qué pasa en un cambio de tarea en Cortex-M: las excepciones del procesador SVCall, PendSV y SysTick, las ocho palabras que el procesador apila solo, los registros R4 a R11 que el RTOS guarda a mano y las dos pilas, MSP y PSP.',
    },
    {
      id: 'que-hay-que-guardar',
      compromiso:
        'Por qué basta con guardar los registros que la convención de llamada obliga a conservar y el puntero de pila para cambiar de tarea, que es lo que hace el cambio escrito a mano del experimento.',
    },
    {
      id: 'colas-semaforos-y-mutex',
      compromiso:
        'Para qué sirven las colas de mensajes, los semáforos y los mutex que da el núcleo de un RTOS, como primer contacto con lo que el volumen 6 estudia a fondo.',
    },
    {
      id: 'desde-una-interrupcion',
      compromiso:
        'Por qué un manejador de interrupción no puede bloquearse y por eso FreeRTOS le da funciones propias terminadas en «FromISR», como `xQueueSendToBackFromISR`.',
    },
    {
      id: 'memoria-de-un-rtos',
      compromiso:
        'Por qué un RTOS prefiere apartar sitio para sus objetos en memoria estática, qué dan los esquemas de memoria dinámica de FreeRTOS (de heap_1, «always deterministic», a heap_5) y qué es la fragmentación.',
    },
    {
      id: 'pila-desbordada',
      compromiso:
        'Cómo se detecta que una tarea ha desbordado su pila, con las comprobaciones que FreeRTOS activa con `configCHECK_FOR_STACK_OVERFLOW`, y por qué alargan cada cambio de tarea.',
    },
    {
      id: 'lo-mismo-con-mas-piezas',
      compromiso:
        'Qué añade un sistema operativo de propósito general a todo esto (procesos aislados, memoria virtual, un planificador que no promete plazos), como puente al volumen 2.',
    },
  ],
  prerrequisitos: ['interrupciones'],
  dialogaCon: ['hilos', 'planificacion', 'tiempo-real'],
  hiperaristas: ['he-embedded-freestanding-and-real-time'],
  laminas: ['lam-cambio-de-tarea-cortex-m', 'lam-estados-de-una-tarea'],
  instrumentos: ['ins-planificador-de-juguete'],
  terminos: ['rtos', 'tic-del-sistema'],
  fuentes: [
    'barry-2024-mastering-freertos',
    'memfault-2020-cortex-m-rtos-context-switch',
    'arm-2010-cortex-m4-dgug',
    'system-v-2025-amd64-psabi',
  ],
  lecturas: ['lee-seshia-2025-embedded-systems-2ed'],
});

const tiempoReal = planificar({
  id: 'tiempo-real',
  titulo: 'Llegar a tiempo',
  pregunta:
    '¿Cómo se sabe que una tarea llegará siempre a tiempo, y por qué la Mars Pathfinder se reiniciaba sola en Marte?',
  promesa:
    'Sabrás comprobar si un conjunto de tareas periódicas cumple sus plazos con prioridades fijas o con EDF, explicar por qué el peor caso es tan difícil de medir, reconocer una inversión de prioridades y elegir entre herencia, techo de prioridad y memoria acotada para que no te pase lo que a la Pathfinder.',
  bloques: ['R'],
  temas: [
    {
      id: 'pathfinder',
      compromiso:
        'Qué le pasó a la Mars Pathfinder en julio de 1997: aterrizó sin problemas y a los pocos días su ordenador empezó a reiniciarse solo, y cada vez se quedaba sin hacer lo que faltaba de ese día.',
    },
    {
      id: 'que-es-tiempo-real',
      compromiso:
        'Qué es un sistema de tiempo real, en el que un resultado que llega tarde es un resultado equivocado, y qué distingue el tiempo real estricto, el firme y el blando.',
    },
    {
      id: 'tareas-periodicas',
      compromiso:
        'Cómo se describe una tarea periódica con su tiempo de cómputo C, su periodo T y su plazo D, y qué es la utilización del procesador, la suma de los C/T.',
    },
    {
      id: 'prioridad-por-frecuencia',
      compromiso:
        'Cómo se asignan las prioridades fijas por frecuencia (RM): cuanto más corto es el periodo, más prioridad.',
    },
    {
      id: 'cota-de-liu-y-layland',
      compromiso:
        'Qué dice la cota de Liu y Layland (1973), m(2^(1/m) − 1), que se acerca al 70 % cuando hay muchas tareas, y por qué es suficiente pero no necesaria: hay conjuntos que la superan y aun así cumplen.',
    },
    {
      id: 'tiempo-de-respuesta',
      compromiso:
        'Cómo se calcula el tiempo de respuesta en el peor caso de una tarea con prioridades fijas, que según Lee y Seshia se da cuando todas arrancan a la vez, y por qué esa cuenta dice exactamente si llega a su plazo.',
    },
    {
      id: 'edf',
      compromiso:
        'Cómo funciona la planificación por plazo más cercano primero (EDF), que según Liu y Layland aprovecha hasta el 100 % de un procesador, con dos tareas que usan el 97 % y que RM no consigue planificar.',
    },
    {
      id: 'rm-o-edf',
      compromiso:
        'Por qué en la práctica se usan casi siempre prioridades fijas, y qué ideas sobre RM y EDF (cómo se comportan con sobrecarga y cuánto cuesta implementarlos) discute Buttazzo en «Rate Monotonic vs. EDF: Judgment Day» (2005).',
    },
    {
      id: 'wcet',
      compromiso:
        'Qué es el tiempo de ejecución en el peor caso (WCET), por qué medir no basta para conocerlo y por qué las cachés, la segmentación del cauce y la predicción de saltos lo complican, según el repaso de Wilhelm y otros (2008).',
    },
    {
      id: 'inversion-de-prioridades',
      compromiso:
        'Qué es la inversión de prioridades, paso a paso con el caso de la Pathfinder: una tarea de baja prioridad con un mutex, una de alta que lo espera y unas de media que no dejan correr a la baja, hasta que la tarea que vigila el bus da el ciclo por perdido y reinicia el ordenador.',
    },
    {
      id: 'herencia-y-techo',
      compromiso:
        'Cómo funcionan la herencia de prioridades y el techo de prioridad, los dos protocolos de Sha, Rajkumar y Lehoczky (1990), por qué en FreeRTOS los mutex heredan y los semáforos binarios no, y por qué Barry avisa de que la herencia no «fix» la inversión.',
    },
    {
      id: 'como-se-arreglo',
      compromiso:
        'Cómo se arregló la Pathfinder activando la herencia de prioridades en un mutex con un cambio enviado desde la Tierra, y por qué Jones y Reeves no cuentan igual cómo se envió.',
    },
    {
      id: 'asignacion-acotada',
      compromiso:
        'Qué es la asignación de memoria acotada (memoria estática o bloques de tamaño fijo) y por qué en tiempo real hay que saber cuánto puede tardar, como máximo, pedir memoria.',
    },
    {
      id: 'linux-no-acota',
      compromiso:
        'Por qué un sistema operativo de propósito general no acota sus retrasos: en el anfitrión, un programa que pide despertar cada milisegundo llega con 82 µs de retraso en la mediana y con 6,9 ms en el peor de 10 000 intentos.',
    },
  ],
  prerrequisitos: ['rtos-por-dentro'],
  dialogaCon: ['planificacion', 'fuera-de-orden', 'esperar-y-avisar'],
  hitos: ['ms-1973-liu-layland-real-time', 'ms-1997-mars-pathfinder-priority-inversion'],
  hiperaristas: ['he-embedded-freestanding-and-real-time'],
  laminas: ['lam-inversion-de-prioridades', 'lam-rm-frente-a-edf'],
  instrumentos: ['ins-planificabilidad'],
  terminos: [
    'tiempo-real',
    'plazo',
    'tarea-periodica',
    'utilizacion-del-procesador',
    'prioridad-por-frecuencia',
    'plazo-mas-cercano-primero',
    'analisis-de-tiempo-de-respuesta',
    'wcet',
    'inversion-de-prioridades',
    'herencia-de-prioridades',
    'asignacion-acotada',
  ],
  fuentes: [
    'liu-layland-1973-hard-real-time',
    'jones-1997-mars-pathfinder',
    'reeves-1997-mars-pathfinder-jpl',
    'wilhelm-2008-wcet-survey',
    'barry-2024-mastering-freertos',
  ],
  lecturas: [
    'ref-sha-rajkumar-lehoczky-1990-pip',
    'ref-buttazzo-2005-rm-vs-edf',
    'lee-seshia-2025-embedded-systems-2ed',
  ],
});

const patronesEmpotrados = planificar({
  id: 'patrones-empotrados',
  titulo: 'Programas empotrados que no se enredan',
  pregunta:
    '¿Cómo se organiza el programa de un aparato para que añadir un modo nuevo no obligue a tocarlo todo?',
  promesa:
    'Sabrás escribir el comportamiento de un aparato como máquina de estados, plana o jerárquica, organizarlo en objetos activos que solo se hablan con eventos, decidir qué vigila el perro guardián y saber qué son las reglas MISRA C y qué no se puede saber de ellas sin pagar.',
  bloques: ['R'],
  temas: [
    {
      id: 'un-semaforo-con-averia',
      compromiso:
        'Por qué un semáforo con modo de avería necesita siete transiciones escritas como máquina plana y cinco como máquina jerárquica, aunque las dos den la misma salida para los mismos eventos.',
    },
    {
      id: 'maquina-de-estados-como-programa',
      compromiso:
        'Cómo se programa con la máquina de estados del primer capítulo: estado, evento, transición y acción, y por qué así cada decisión queda en un solo lugar.',
    },
    {
      id: 'tabla-de-estados',
      compromiso:
        'Cómo se escribe un semáforo como tabla de estructuras indexada por el estado, al modo de Valvano, y cómo cambia entre las versiones de Moore y de Mealy.',
    },
    {
      id: 'cuando-la-tabla-crece',
      compromiso:
        'Por qué la tabla se llena de filas repetidas en cuanto varios estados comparten comportamiento, como la avería que puede llegar desde cualquier luz.',
    },
    {
      id: 'maquina-jerarquica',
      compromiso:
        'Cómo funciona una máquina de estados jerárquica: superestados que contienen estados, un evento que un estado no trata sube al de arriba, y acciones de entrada y de salida.',
    },
    {
      id: 'ejecutar-hasta-completar',
      compromiso:
        'Qué significa ejecutar hasta completar, que cada evento se procesa entero antes de empezar el siguiente, y por qué eso evita muchas carreras sin usar cerrojos.',
    },
    {
      id: 'principio-de-hollywood',
      compromiso:
        "Qué es la programación dirigida por eventos y el «principio de Hollywood» que cita Samek («Don't call us, we'll call you»): el marco de trabajo llama al programa y no al revés.",
    },
    {
      id: 'objetos-activos',
      compromiso:
        'Qué es un objeto activo según Samek: una máquina de estados con su propia cola de eventos y su propio hilo de ejecución, que solo se comunica con los demás enviando eventos.',
    },
    {
      id: 'particulas-con-objetos-activos',
      compromiso:
        'Cómo se reparten las partículas «P» empotradas en tres objetos activos (el sensor, el integrador y las comunicaciones) y qué eventos se mandan entre ellos.',
    },
    {
      id: 'eventos-desde-interrupciones',
      compromiso:
        'Por qué un manejador de interrupción solo debe publicar un evento y dejar el trabajo largo para fuera, enlazando con los capítulos de interrupciones y de RTOS.',
    },
    {
      id: 'tiempo-como-evento',
      compromiso:
        'Cómo se convierten los temporizadores en eventos, y cómo un evento de tiempo de un solo disparo hace de perro guardián que hay que ir recargando («tickled», en palabras de Samek).',
    },
    {
      id: 'perro-guardian',
      compromiso:
        'Qué es el perro guardián del hardware, un contador que reinicia el chip si nadie lo recarga a tiempo, qué debe vigilar, qué enseñó la Pathfinder y qué pasa cuando el compilador estropea la recarga, como en el ejemplo con `volatile` de Eide y Regehr.',
    },
    {
      id: 'misra-c',
      compromiso:
        'Qué son las reglas MISRA C, nacidas en la industria del motor, qué se puede saber de ellas por fuentes abiertas (Samek declara su código «98 percent compliant» con las de 1998) y qué no, porque el texto de las reglas es de pago.',
    },
    {
      id: 'probar-sin-placa',
      compromiso:
        'Cómo se prueban las máquinas de estados en el ordenador de escritorio, mandándoles secuencias de eventos y comparando las salidas.',
    },
    {
      id: 'parientes-de-otros-ambitos',
      compromiso:
        'Qué parentesco tienen estas ideas con los patrones de los videojuegos y de la concurrencia que se ven en el volumen 7.',
    },
  ],
  prerrequisitos: ['interrupciones', 'que-es-calcular'],
  dialogaCon: ['patrones-de-juegos', 'patrones-de-concurrencia', 'tiempo-real'],
  hitos: ['ms-2009-samek-embedded-statecharts'],
  hiperaristas: ['he-design-patterns-across-every-domain', 'he-embedded-freestanding-and-real-time'],
  laminas: ['lam-maquina-jerarquica', 'lam-objetos-activos'],
  instrumentos: ['ins-maquina-de-estados-jerarquica'],
  terminos: [
    'maquina-de-estados-jerarquica',
    'ejecucion-hasta-completar',
    'objeto-activo',
    'perro-guardian',
    'misra-c',
  ],
  fuentes: [
    'samek-2009-uml-statecharts-cpp-2ed',
    'valvano-2014-ebook-c10-fsm',
    'eide-regehr-2008-volatiles-miscompiled',
    'jones-1997-mars-pathfinder',
  ],
  lecturas: ['lee-seshia-2025-embedded-systems-2ed', 'regehr-2010-nine-ways-volatile'],
  hilos: ['particulas'],
});

export const volumen1: PlanDeVolumen = {
  numero: 1,
  nombre: 'Silicio',
  titulo: 'Silicio: del interruptor al microcontrolador',
  resumen:
    'Cómo se convierte un interruptor en una máquina que calcula: qué es calcular y qué no se puede calcular, cómo se guardan los números y el texto, cómo ejecuta un núcleo moderno varias instrucciones a la vez y adivinando, por qué la memoria es lenta y cómo la esconden las cachés, y cómo se programa un microcontrolador sin sistema operativo, con sus interrupciones, sus tareas y sus plazos.',
  carpetas: [
    '01_fundamentos_calculo_y_maquina',
    '02_cpu_caches_y_transferencia',
    '14_sistemas_embebidos_y_bare_metal',
  ],
  capitulos: [
    queEsCalcular,
    leerUnPrograma,
    loIndecidible,
    costeYComplejidad,
    enteros,
    transistoresYPuertas,
    sumarConPuertas,
    circuitosConMemoria,
    programaAlmacenado,
    comaFlotante,
    errorNumerico,
    bytesYTexto,
    isaYMicroarquitectura,
    leerEnsamblador,
    llamadasYPila,
    segmentacion,
    prediccionDeSaltos,
    renombradoDeRegistros,
    fueraDeOrden,
    especulacionYSpectre,
    cache,
    jerarquiaDeCaches,
    coherencia,
    ordenDeLaMemoria,
    dram,
    moverDatos,
    sinSistemaOperativo,
    arranqueSinSistema,
    registrosDelHardware,
    interrupciones,
    rtosPorDentro,
    tiempoReal,
    patronesEmpotrados,
  ],
};

/** Disecciones del volumen: el contrato del capítulo no tiene campo para ellas. */
export const diseccionesDelVolumen1: Readonly<Partial<Record<IdCapitulo, readonly IdDiseccion[]>>> = {
  'leer-un-programa': ['dis-primer-programa'],
};

export default volumen1;
