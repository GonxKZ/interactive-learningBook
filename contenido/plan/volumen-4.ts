/**
 * Plan del volumen 4: C y C++.
 *
 * Es el volumen central del libro. Cuenta cómo se normalizan C y C++, cómo se lee cualquier
 * declaración o expresión, el modelo de objetos y de recursos de C++, las categorías de valor, la
 * teoría de tipos que hay detrás de los genéricos, las plantillas y los conceptos, y lo que trae
 * C++26 medido en GCC 15.2 y Clang 21. Desarrolla las 49 secciones de la conversación de origen.
 *
 * Cambios respecto al esqueleto (41 capítulos, ahora 50). No se ha quitado nada:
 * - Capítulos nuevos para cubrir huecos: `conversiones` y `operadores`.
 * - Capítulos partidos para que ninguno pase de unas 9000 palabras: `c-frente-a-cpp` sale de
 *   `historia-de-cpp` y se lleva el mito 2; `herencia-multiple-y-rtti` sale de
 *   `herencia-y-despacho`; `subsuncion-de-restricciones` sale de `conceptos`;
 *   `contenedores-iteradores-y-algoritmos` sale de `iteradores-y-rangos`; `borrado-de-tipos` sale
 *   de `genericos-o-virtuales` y se lleva el término; `contratos` sale de `errores-y-excepciones` y
 *   de `cpp26`; `reflexion` sale de `cpp26`.
 * - Reordenados: `operadores`, `categorias-de-valor` y `mover` van antes que
 *   `punteros-inteligentes`, porque unique_ptr no se explica sin el movimiento.
 * - `constructor` y `destructor` se construyen en `clases`, que es donde nacen las invariantes.
 *
 * Las disecciones (`dis-*`) no tienen campo en el plan de capítulo; van en `diseccionesDelVolumen4`.
 */
import { planificar, type PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import type { IdDiseccion } from '#dominio/compartido/identificadores.ts';

const historiaDeC = planificar({
  id: 'historia-de-c',
  titulo: 'Quién decide qué es C',
  pregunta:
    'Si compilas el mismo archivo con -std=c17 y con -std=c23 y cambia lo que acepta el compilador, ¿quién ha decidido ese cambio y dónde está escrito?',
  promesa:
    'Sabrás situar cualquier rasgo de C en su edición, de K&R a C23 y C2y, decir en qué documento se comprueba y si tu compilador ya lo implementa, y encontrar un párrafo concreto en la norma.',
  bloques: ['G', 'C'],
  temas: [
    {
      id: 'de-kr-a-c89',
      compromiso:
        'Qué fijó la primera norma de C (ANSI 1989, ISO 1990) respecto al C de K&R de 1978: prototipos tomados de C++, void, const y volatile, y una biblioteca estándar, y por qué hizo falta un comité.',
    },
    {
      id: 'c95-y-c99',
      compromiso:
        'Qué añadieron la enmienda de 1995 y C99 (inline, long long, _Bool con la cabecera <stdbool.h>, restrict, arrays de longitud variable, inicializadores designados, literales compuestos, comentarios con //, enteros de anchura exacta) y qué retiró C99: el int implícito y la declaración implícita de funciones.',
    },
    {
      id: 'c11-y-c17',
      compromiso:
        'Qué trajo C11 (hilos, atómicos y modelo de memoria, _Generic, _Static_assert, alineación, estructuras anónimas, retirada de gets, anexo K opcional) y por qué C17 solo corrige defectos.',
    },
    {
      id: 'c23',
      compromiso:
        'C23 (ISO/IEC 9899:2024) rasgo a rasgo según su anexo M: nullptr, constexpr para objetos, typeof, auto, bool y true como palabras clave, atributos, #embed, _BitInt, enum con tipo subyacente, separadores de dígitos, literales binarios, f() igual a f(void), unreachable, memset_explicit, <stdbit.h> y <stdckdint.h>.',
    },
    {
      id: 'c2y',
      compromiso:
        'Lo que lleva el borrador de C2y (N3998): _Countof, declaraciones en la cabecera de if y switch, bucles con nombre, rangos en case, el prefijo 0o, __COUNTER__, y qué de todo ello compilan hoy GCC 15.2 y Clang 21.',
    },
    {
      id: 'especificaciones-tecnicas',
      compromiso:
        'Qué es una especificación técnica de ISO y en qué se diferencia de la norma, con dos casos: la TS 6010 sobre procedencia de punteros y la TS 25755 sobre defer, que ninguno de los dos compiladores acepta todavía.',
    },
    {
      id: 'cuatro-estatutos',
      compromiso:
        'Cómo se distinguen y se citan cuatro cosas que se confunden al hablar de C: la norma publicada, el borrador de trabajo, la propuesta y lo que hace un compilador concreto.',
    },
    {
      id: 'leer-la-norma-de-c',
      compromiso:
        'Cómo está organizada la norma de C (entorno en la cláusula 5, lenguaje en la 6, biblioteca en la 7), qué diferencia una restricción de una regla semántica, qué partes no son normativas y cómo se localiza un párrafo por su número.',
    },
    {
      id: 'como-trabaja-wg14',
      compromiso:
        'Cómo trabaja WG14: documentos numerados N, reuniones, votaciones de los organismos nacionales y calendario de una edición, leído en su propia página de estado de proyectos.',
    },
    {
      id: 'comprobar-en-compiladores',
      compromiso:
        'Cómo se comprueba qué edición implementa un compilador: -std=c23 y -std=c2y, el valor de __STDC_VERSION__ (202311L en los dos para C23; 202500L en GCC 15.2 y 202400L en Clang 21 para C2y) y las tablas de estado de cada proyecto.',
    },
    {
      id: 'alojada-y-autonoma',
      compromiso:
        'La diferencia entre implementación alojada y autónoma (hosted y freestanding): qué parte de la biblioteca exige la norma a cada una y por qué importa cuando no hay sistema operativo debajo.',
    },
    {
      id: 'tres-clases-de-comportamiento',
      compromiso:
        'Cómo usa la norma de C las etiquetas de comportamiento definido por la implementación, no especificado e indefinido, y para qué sirve el anexo J que las enumera.',
    },
    {
      id: 'retirar-un-rasgo',
      compromiso:
        'Cómo declara obsolescente una edición un rasgo y cómo lo retira (gets, las definiciones de función al estilo K&R, los enteros en complemento a uno), y qué cuesta romper código antiguo.',
    },
  ],
  prerrequisitos: ['de-cpl-a-c', 'comportamiento-indefinido'],
  dialogaCon: [
    'procedencia-de-punteros',
    'tipo-efectivo-y-aliasing',
    'c-frente-a-cpp',
    'arranque-sin-sistema',
  ],
  hitos: ['ms-2024-c99-c11-c23-evolution'],
  hiperaristas: ['he-c-and-cpp-evolution-1972-2026', 'he-causal-evolutionary-spine-1936-2026'],
  laminas: ['lam-linea-de-las-normas-de-c'],
  instrumentos: ['ins-estado-de-c-en-compiladores'],
  rayosx: ['rx-embed-a-bytes'],
  terminos: [
    'norma-publicada',
    'borrador-de-trabajo',
    'especificacion-tecnica',
    'implementacion-conforme',
    'implementacion-autonoma',
    'comite-wg14',
  ],
  fuentes: [
    '04-especificacion-2024-wg14-c23-n3220',
    '07-spec-2026-wg14-c2y-n3998',
    '07-spec-2026-wg14-projects',
    '04-especificacion-2024-wg14-ts6010-n3231',
    '04-especificacion-2026-wg14-defer-n3928',
    '07-spec-2026-gcc-c-status',
    '07-spec-2026-clang-c-status',
    '05-1993-ritchie-hopl2-development-of-c-language-pdf',
    '04-especificacion-2003-wg14-c99-rationale',
  ],
  lecturas: [
    '07-ref-1988-kr-c-programming-language',
    '07-spec-2007-wg14-c99-n1256',
    '04-especificacion-2011-wg14-c11-n1570',
    '07-spec-2018-wg14-c17-n2310',
    '07-ref-2024-seacord-effective-c2',
    '04-libro-2024-modern-c',
    '07-book-2026-beej-c',
    '07-paper-2019-memarian-sewell-provenance',
    '07-course-2014-mit-6s096-lec01',
  ],
});

const historiaDeCpp = planificar({
  id: 'historia-de-cpp',
  titulo: 'De C con clases a C++26',
  pregunta:
    'Lees en un blog que algo «ya está en C++26» y en otro que «se votó en la última reunión». ¿Qué diferencia hay, quién lo decide y cómo lo compruebas?',
  promesa:
    'Sabrás contar la evolución de C++ desde 1979 hasta la apertura de C++29 como una serie de problemas y respuestas, explicar cómo trabaja WG21 y citar cualquier rasgo con su documento y su estado real.',
  bloques: ['I', 'J'],
  temas: [
    {
      id: 'c-con-clases',
      compromiso:
        'Por qué Stroustrup empezó C con clases en 1979 (quería la organización de Simula con la velocidad de BCPL), qué añadió en sus primeras versiones y por qué lo implementó como un traductor a C, primero Cpre y después Cfront.',
    },
    {
      id: 'de-cfront-al-arm',
      compromiso:
        'Qué añadió el paso de C con clases a C++ en 1985 (funciones virtuales, sobrecarga de funciones y operadores, referencias y const) y qué llegó hasta el manual anotado de 1990: punteros a miembro, protected, herencia múltiple en la versión 2.0 de 1989, y las plantillas y las excepciones que el manual ya define.',
    },
    {
      id: 'cpp98-y-cpp03',
      compromiso:
        'C++98 como primera norma ISO, la entrada a última hora de la STL de Stepanov, y C++03 como corrección técnica.',
    },
    {
      id: 'tr1-y-cpp11',
      compromiso:
        'Por qué C++11 tardó tanto (los conceptos se retiraron en 2009) y qué cambió de raíz: movimiento, lambdas, auto, constexpr, plantillas variádicas, el modelo de memoria y los hilos.',
    },
    {
      id: 'cpp14-y-cpp17',
      compromiso:
        'C++14 como pulido y C++17 contado por los problemas que resolvía: elisión garantizada, deducción de argumentos de plantillas de clase, if constexpr, variant y optional, ligaduras estructuradas y orden de evaluación.',
    },
    {
      id: 'el-tren-de-tres-anos',
      compromiso:
        'El calendario fijo de una edición cada tres años: C++20 (conceptos, rangos, corutinas, módulos), C++23 publicado como ISO/IEC 14882:2024 y C++26, cuyo borrador para la votación internacional es N5050.',
    },
    {
      id: 'cpp29',
      compromiso:
        'La apertura de C++29 con N5054 y lo que cuentan los informes de los editores N5051 y N5055, y por qué el borrador vivo de eel.is no es la norma.',
    },
    {
      id: 'como-trabaja-wg21',
      compromiso:
        'Cómo trabaja WG21: grupos de estudio, los grupos de evolución (EWG, LEWG) y de redacción (CWG, LWG), el plenario, los documentos N y P con sus revisiones R, y los comentarios de los organismos nacionales.',
    },
    {
      id: 'vida-de-una-propuesta',
      compromiso:
        'La vida de una propuesta seguida en un caso real, P0847 (deducing this): sus revisiones de R0 a R7, la redacción final, la votación, la publicación en C++23 y su llegada a GCC y Clang.',
    },
    {
      id: 'cero-sobrecoste',
      compromiso:
        'El principio de cero sobrecoste en las dos frases de Stroustrup (lo que no usas no lo pagas, y lo que usas no podrías escribirlo mejor a mano) y casos medidos donde se cumple y donde no.',
    },
    {
      id: 'ensenar-cpp',
      compromiso:
        'Cómo ha cambiado la manera de aprender C++: de enseñarlo como C ampliado a enseñarlo como lenguaje propio (Stroustrup, 1999), los libros gratuitos de Eckel y de Brokken y los cursos abiertos del MIT y de Stanford.',
    },
    {
      id: 'estado-real-por-compilador',
      compromiso:
        'Cómo se averigua qué implementa cada compilador: las macros de prueba de rasgos (__cpp_pack_indexing y compañía), las tablas de estado de GCC y Clang, y por qué __cplusplus vale 202400L con -std=c++26 en GCC 15.2 y en Clang 21.',
    },
    {
      id: 'compatibilidad-entre-ediciones',
      compromiso:
        'Qué rompe una edición nueva y dónde lo dice la norma (el anexo C), y cómo se depreca y se retira un rasgo, con auto_ptr, las especificaciones dinámicas de excepciones y register como ejemplos.',
    },
  ],
  prerrequisitos: ['historia-de-c', 'objetos-y-abstraccion'],
  dialogaCon: ['mapa-de-lenguajes', 'de-cpp20-a-cpp23', 'cpp26'],
  hitos: [
    'ms-1982-stroustrup-c-with-classes-cpp',
    'ms-2003-eckel-thinking-in-cpp-open-pedagogy',
    'ms-2017-cpp17-elision-ctad-sumtypes',
    'ms-2026-cpp29-opening-and-living-specs',
  ],
  hiperaristas: ['he-c-and-cpp-evolution-1972-2026'],
  laminas: ['lam-linea-de-las-normas-de-cpp', 'lam-como-trabaja-wg21'],
  instrumentos: ['ins-macros-de-rasgos'],
  terminos: ['comite-wg21', 'documento-p', 'cero-sobrecoste', 'macro-de-prueba-de-rasgo'],
  fuentes: [
    '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991',
    '05-2007-stroustrup-hopl3-evolving-cpp-1991-2006',
    '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020',
    '07-paper-1982-stroustrup-classes-for-c',
    '07-spec-2026-wg21-n5051-editors-report',
    '07-spec-2026-wg21-cpp29-n5054',
    '07-spec-2026-wg21-n5055-editors-report',
    '07-spec-2026-wg21-papers-index',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: [
    '07-paper-1999-stroustrup-learning-standard-cpp',
    '07-book-2000-eckel-thinking-in-cpp-vol1',
    '07-spec-2005-wg21-cpp03-n1905',
    '07-spec-2012-wg21-cpp11-n3337',
    '07-spec-2014-wg21-cpp14-n4296',
    '07-spec-2017-wg21-cpp17-n4659',
    '07-ref-2013-stroustrup-tcpl4',
    '07-guide-2026-stroustrup-faq',
  ],
});

const cFrenteACpp = planificar({
  id: 'c-frente-a-cpp',
  titulo: 'C++ no contiene a C',
  pregunta:
    'Copias a un archivo .cpp una función de C que compilaba sin avisos y el compilador se niega en la línea del malloc. ¿Qué ha cambiado si el código es el mismo?',
  promesa:
    'Sabrás enseñar con programas compilados las diferencias reales entre C y C++, explicar por qué el mito de la inclusión es falso desde 1985 y escribir cabeceras que se compilen igual en los dos lenguajes.',
  bloques: ['G', 'C'],
  temas: [
    {
      id: 'mito-de-la-inclusion',
      compromiso:
        'Ejemplos mínimos que compilan en C y no en C++, y otros que compilan en los dos con resultados distintos, para refutar que C++ contenga a todo C (mito 2).',
    },
    {
      id: 'void-puntero',
      compromiso:
        'Por qué C convierte void* en cualquier puntero sin molde y C++ lo prohíbe, y qué dice eso de cómo trata cada lenguaje los tipos.',
    },
    {
      id: 'literales-de-caracter',
      compromiso:
        'El tipo de un literal de carácter es int en C y char en C++, y sizeof lo demuestra en una línea.',
    },
    {
      id: 'const-y-enlace',
      compromiso:
        'Una variable const en el ámbito de archivo tiene enlace externo en C e interno en C++, y C++ la acepta como expresión constante donde C (antes del constexpr de C23) no.',
    },
    {
      id: 'etiquetas-y-nombres',
      compromiso:
        'Las etiquetas de struct, union y enum viven en un espacio de nombres aparte en C y son nombres de tipo en C++, y de ahí sale la costumbre typedef struct.',
    },
    {
      id: 'funciones-sin-prototipo',
      compromiso:
        'f() significa una función sin parámetros en C++ y, en C hasta C23, una función sin prototipo que acepta cualquier cosa, junto con las definiciones K&R y la declaración implícita.',
    },
    {
      id: 'arrays-variables-y-designadores',
      compromiso:
        'Arrays de longitud variable (opcionales en C desde C11, ausentes en C++), inicializadores designados (en C desde C99, en C++20 solo en orden) y literales compuestos.',
    },
    {
      id: 'solo-en-c',
      compromiso:
        'Lo que solo existe en C (restrict, _Generic, tipos complejos, miembros de array flexibles) y lo que GCC y Clang ofrecen de ello en C++ como extensión.',
    },
    {
      id: 'cabeceras-compartidas',
      compromiso:
        'Cómo se escribe una cabecera que sirve a los dos lenguajes: `extern "C"`, qué hace con los nombres decorados y qué subconjunto común compilan ambos.',
    },
    {
      id: 'auto-en-c23-y-cpp',
      compromiso:
        'Rasgos que C23 tomó de C++ con diferencias: nullptr, constexpr, auto, typeof frente a decltype, atributos y bool como palabra clave, comparados línea a línea.',
    },
    {
      id: 'rivalidad-entre-hermanos',
      compromiso:
        'Lo que propuso Stroustrup en 2002 para reconciliar C y C++ y lo que hicieron después los dos comités, cada uno por su lado.',
    },
    {
      id: 'enumeraciones-en-los-dos',
      compromiso:
        'En C las constantes de una enumeración son int y se convierten sin avisar. En C++ la enumeración es un tipo propio, y C23 añade el tipo subyacente fijo.',
    },
  ],
  prerrequisitos: ['historia-de-cpp'],
  dialogaCon: ['unidades-de-traduccion', 'archivos-objeto', 'abi-y-ffi', 'punteros-y-arrays'],
  mitos: [2],
  laminas: ['lam-c-y-cpp-se-solapan'],
  instrumentos: ['ins-compilar-como-c-y-como-cpp'],
  rayosx: ['rx-extern-c-sin-decorar'],
  terminos: ['enlace-de-lenguaje'],
  fuentes: [
    '07-paper-2002-stroustrup-sibling-rivalry',
    '04-especificacion-2024-wg14-c23-n3220',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: [
    '07-guide-2026-stroustrup-faq',
    '07-course-2014-mit-6s096-lec02',
    '07-course-2014-mit-6s096-lec04',
  ],
});

const queEsUnTipo = planificar({
  id: 'que-es-un-tipo',
  titulo: 'Qué es un tipo',
  pregunta:
    'El compilador dice que tu programa está «bien tipado» y aun así falla en ejecución. ¿Qué había comprobado entonces, y qué no?',
  promesa:
    'Sabrás definir un tipo por sus valores, sus operaciones y su representación, separar cuatro distinciones que suelen mezclarse (estático o dinámico, escrito o inferido, conversiones, seguridad de memoria) y sustituir «fuerte» y «débil» por preguntas que tienen respuesta.',
  bloques: ['J'],
  temas: [
    {
      id: 'valores-operaciones-representacion',
      compromiso:
        'Un tipo como conjunto de valores, operaciones permitidas y representación en bytes, medido en int, double y bool en x86-64 con sizeof y con los bytes de la memoria.',
    },
    {
      id: 'clasificacion-de-cpp',
      compromiso:
        'La clasificación de tipos de C++ según [basic.types]: fundamentales y compuestos, de objeto y de función, completos e incompletos, triviales y de disposición estándar, escalares y agregados.',
    },
    {
      id: 'tipado-estatico',
      compromiso:
        'Qué significa que el tipo de cada expresión se conozca al compilar y qué hace el compilador con ese dato: elegir la instrucción de suma, reservar sitio y rechazar lo que no encaja.',
    },
    {
      id: 'auto-fija-el-tipo',
      compromiso:
        'Por qué auto x = 1; deja a x con tipo int para siempre, y qué error da el compilador si después se le intenta asignar una cadena (el detalle llega con la deducción).',
    },
    {
      id: 'estatico-y-dinamico',
      compromiso:
        'Dónde viven los tipos en cada caso (en el texto del programa o pegados a los valores en ejecución) y qué errores detecta cada sistema y en qué momento.',
    },
    {
      id: 'escrito-e-inferido',
      compromiso:
        'La diferencia entre escribir un tipo e inferirlo, la inferencia local de C++ frente a la global de ML, y por qué ninguna de las dos tiene que ver con el tipado dinámico.',
    },
    {
      id: 'conversiones-como-eje',
      compromiso:
        'Las conversiones implícitas como un eje independiente de los anteriores: C++ es estático y convierte mucho sin avisar, Python es dinámico y convierte poco.',
    },
    {
      id: 'tipos-y-memoria',
      compromiso:
        'Por qué un programa de C++ que el compilador acepta puede leer memoria ya liberada: la comprobación de tipos y la seguridad de memoria responden a preguntas distintas.',
    },
    {
      id: 'fuerte-y-debil',
      compromiso:
        'Por qué «fuertemente tipado» no tiene una definición aceptada y qué preguntas concretas sustituyen a la etiqueta (¿se comprueba al compilar?, ¿hay conversiones implícitas?, ¿puede un error de tipo corromper la memoria?).',
    },
    {
      id: 'bien-tipado-y-correcto',
      compromiso:
        'Qué propiedades de un programa puede expresar un tipo y cuáles quedan fuera, con una función que compila y devuelve un resultado equivocado.',
    },
    {
      id: 'nominal-y-estructural',
      compromiso:
        'Por qué dos struct con los mismos campos son tipos distintos en C++ (equivalencia nominal) y el mismo tipo en TypeScript (equivalencia estructural).',
    },
    {
      id: 'tipos-incompletos',
      compromiso:
        'Qué se puede hacer con un tipo declarado y no definido (punteros, referencias, declarar funciones) y qué no (crear objetos, sizeof, acceder a miembros).',
    },
    {
      id: 'definicion-de-cardelli',
      compromiso:
        'Las definiciones de Cardelli (1996): lenguajes con y sin tipos, errores atrapados y no atrapados, comprobación estática y dinámica, y dónde cae C++ en ese esquema.',
    },
    {
      id: 'mismos-bits-otro-tipo',
      compromiso:
        'Los mismos 32 bits leídos como float y como entero con std::bit_cast: 1.0f es 0x3f800000, y el tipo es lo único que decide cuál de los dos números son.',
    },
  ],
  prerrequisitos: ['objetos-y-valores', 'analisis-semantico'],
  dialogaCon: ['teoria-de-tipos', 'inferencia-de-tipos', 'enteros', 'coma-flotante'],
  hiperaristas: ['he-type-systems-generics-and-polymorphism'],
  seccionesOrigen: [1, 2, 3],
  laminas: ['lam-tipo-como-contrato'],
  instrumentos: ['ins-mismos-bits-otro-tipo'],
  rayosx: ['rx-suma-segun-el-tipo'],
  terminos: [
    'tipo-completo',
    'tipado-estatico',
    'tipado-dinamico',
    'tipo-fundamental',
    'tipo-compuesto',
    'tipo-incompleto',
    'equivalencia-nominal',
    'equivalencia-estructural',
  ],
  fuentes: [
    '07-spec-2026-eel-basic-types',
    '08-paper-1996-cardelli-type-systems',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: ['07-guide-2026-stroustrup-glossary', '08-course-2026-stanford-cs106l-02'],
});

const tiposConSignificado = planificar({
  id: 'tipos-con-significado',
  titulo: 'Tipos que significan algo',
  pregunta:
    'Pasas el identificador de un usuario donde la función esperaba el de un proyecto. Los dos son int y el programa compila. ¿Cómo consigues que el compilador lo impida?',
  promesa:
    'Sabrás crear tipos de dominio que el compilador distingue (envoltorios, unidades, enumeraciones con ámbito, estados que no se pueden construir) y comprobar en el ensamblador que no cuestan nada en ejecución.',
  bloques: ['J'],
  temas: [
    {
      id: 'alias-crean-nombres',
      compromiso:
        'typedef y using crean nombres para un tipo que ya existe: dos alias de int se mezclan sin que el compilador pueda avisar.',
    },
    {
      id: 'envoltorio-fuerte',
      compromiso:
        'El envoltorio struct IdUsuario { int valor; } con constructor explicit: un tipo nuevo que el compilador separa de IdProyecto y que genera el mismo código que un int.',
    },
    {
      id: 'operaciones-con-sentido',
      compromiso:
        'Cómo se decide qué operaciones tiene un tipo de dominio (sumar dos distancias sí, sumar dos identificadores no) y cómo se expresa definiendo unos operadores y borrando otros.',
    },
    {
      id: 'unidades-de-medida',
      compromiso:
        'Unidades en el tipo con std::chrono::duration: la proporción forma parte del tipo y solo se convierte sola cuando no se pierde precisión. El Mars Climate Orbiter se perdió en 1999 por un error de unidades que nadie detectó, y Stroustrup cuenta que eso le llevó a interesarse por los sistemas de unidades.',
    },
    {
      id: 'enumeraciones-con-ambito',
      compromiso:
        'enum class frente a enum: ámbito propio, tipo subyacente elegido, ninguna conversión implícita a int, y cuándo conviene cada una.',
    },
    {
      id: 'estados-imposibles',
      compromiso:
        'Cómo se sustituye una estructura con banderas y campos que solo valen en ciertos casos por un tipo por estado, para que los estados imposibles no se puedan escribir.',
    },
    {
      id: 'construccion-validada',
      compromiso:
        'Constructores que validan y funciones fábrica: un Porcentaje que solo existe si está entre 0 y 100, y qué hacer cuando el valor no es válido.',
    },
    {
      id: 'firmas-que-explican',
      compromiso:
        'Lo que gana una firma como mover(Distancia, Duracion) frente a mover(double, double): documenta, impide confundir el orden de los argumentos y permite sobrecargar.',
    },
    {
      id: 'coste-cero-medido',
      compromiso:
        'El mismo código máquina para int y para struct { int } con -O2, y el caso en que la igualdad se rompe: una struct con destructor no trivial ya no viaja en un registro según la ABI de x86-64.',
    },
    {
      id: 'optional-como-ausencia',
      compromiso:
        'std::optional para decir «puede no haber valor» en lugar de valores centinela como -1 o nullptr, con su tamaño medido.',
    },
    {
      id: 'cuando-no-compensa',
      compromiso:
        'Cuándo no compensa: demasiados tipos, conversiones escritas a mano por todas partes y fricción con bibliotecas que esperan int o double.',
    },
  ],
  prerrequisitos: ['que-es-un-tipo'],
  dialogaCon: ['conversiones', 'plantillas-de-clase', 'teoria-de-tipos', 'rasgos-en-rust'],
  seccionesOrigen: [4],
  laminas: ['lam-envoltorio-fuerte'],
  instrumentos: ['ins-unidades-chrono'],
  rayosx: ['rx-envoltorio-sin-coste'],
  terminos: ['tipo-fuerte', 'alias-de-tipo', 'enumeracion-con-ambito', 'tipo-subyacente'],
  fuentes: [
    '07-spec-2023-wg21-cpp23-n4950',
    '07-guide-2026-isocpp-core-guidelines',
    '07-book-2016-wikibooks-more-cpp-idioms',
  ],
  lecturas: ['08-course-2026-stanford-cs106l-15'],
  hilos: ['particulas'],
});

const simbolosYContexto = planificar({
  id: 'simbolos-y-contexto',
  titulo: 'El contexto manda',
  pregunta:
    'En `T * x;` no sabes si se declara un puntero o se multiplican dos variables hasta saber qué es `T`. ¿Cómo lo decide el compilador, y cómo lo decides tú con los demás símbolos?',
  promesa:
    'Sabrás decir qué significa cada uno de `*`, `&`, `&&`, `<>`, `[]`, `()`, `{}`, `::`, `->` y `...` según dónde aparezca, por qué la búsqueda de nombres forma parte de la lectura en C++ y cómo consultar la gramática de la norma cuando dudes.',
  bloques: ['C'],
  temas: [
    {
      id: 'mismo-texto-dos-arboles',
      compromiso:
        'T * x; da dos árboles distintos según T sea un tipo o una variable, y por eso la gramática de C++ no se puede analizar sin saber qué nombra cada identificador.',
    },
    {
      id: 'busqueda-decide-la-lectura',
      compromiso:
        'Cómo consulta el compilador las declaraciones anteriores para decidir el árbol de cada línea, y por qué dentro de una plantilla a veces no puede (y hay que ayudarle).',
    },
    {
      id: 'asterisco',
      compromiso:
        'El asterisco como declarador de puntero, indirección, multiplicación, operador sobrecargado y parte de *this, con un ejemplo mínimo y un contraejemplo de cada uso.',
    },
    {
      id: 'ampersand',
      compromiso:
        '& y && como referencia, dirección, y lógico y a nivel de bits, calificador de referencia de una función miembro, referencia de reenvío y captura por referencia.',
    },
    {
      id: 'angulos',
      compromiso:
        '< y > como comparación, desplazamiento y lista de argumentos de plantilla, el >> que C++03 leía como desplazamiento en vector<vector<int>>, y template como palabra que deshace la duda.',
    },
    {
      id: 'corchetes',
      compromiso:
        '[] como declarador de array, subíndice (con varios índices desde C++23), introductor de lambda, atributo [[...]], ligadura estructurada y new[] y delete[].',
    },
    {
      id: 'parentesis',
      compromiso:
        '() como llamada, agrupación, declarador de función, molde de estilo C, inicialización directa, la diferencia entre decltype(x) y decltype((x)), y lista de parámetros de requires.',
    },
    {
      id: 'llaves',
      compromiso:
        '{} como bloque, inicialización de lista, cuerpo de clase, de función, de lambda y de espacio de nombres, y lista de requisitos de una expresión requires.',
    },
    {
      id: 'dos-puntos',
      compromiso:
        ':: para calificar y para nombrar el espacio global, y : para herencia, listas de inicialización, campos de bits, etiquetas, el for de rango y el operador ?:.',
    },
    {
      id: 'flecha',
      compromiso:
        '-> como acceso a miembro por puntero, operador sobrecargable que se encadena, tipo de retorno final, guía de deducción y restricción de tipo en un requisito compuesto.',
    },
    {
      id: 'puntos-suspensivos',
      compromiso:
        '... en funciones variádicas de C, en catch(...), en paquetes de plantilla, en expansiones y plegados, y desde C++26 en la indexación de paquetes.',
    },
    {
      id: 'espacios-de-nombres',
      compromiso:
        'Qué resuelven los espacios de nombres, cómo funciona la búsqueda calificada, en qué se diferencian la declaración using y la directiva using, los espacios anónimos e inline, y por qué no se escribe using namespace std en una cabecera.',
    },
    {
      id: 'consultar-la-gramatica',
      compromiso:
        'Cómo se usa el resumen de la gramática (anexo A de N4950) para resolver una duda de lectura sin aprenderse la gramática entera.',
    },
    {
      id: 'ficha-del-atlas',
      compromiso:
        'La ficha de cada construcción del atlas: significado, cómo se lee en voz alta, ejemplo mínimo, contraejemplo, efecto y edición del lenguaje en que apareció.',
    },
  ],
  prerrequisitos: ['gramaticas', 'analisis-semantico'],
  dialogaCon: ['analisis-sintactico', 'declaradores', 'nombres-dependientes', 'leer-cualquier-linea'],
  seccionesOrigen: [5],
  laboratorios: ['lab05'],
  laminas: ['lam-atlas-de-simbolos'],
  instrumentos: ['ins-buscador-del-atlas'],
  rayosx: ['rx-asterisco-segun-busqueda'],
  terminos: ['espacio-de-nombres', 'nombre-calificado', 'declaracion-using', 'directiva-using'],
  fuentes: ['07-spec-2023-wg21-cpp23-n4950', '06-2026-clang-introduction-to-ast', '07-spec-2026-eel-expr'],
});

const declaradores = planificar({
  id: 'declaradores',
  titulo: 'Base más declarador',
  pregunta:
    '¿Por qué `int* a, b;` declara un puntero y un `int`, y cómo se lee sin equivocarse una línea como `void (*signal(int, void (*)(int)))(int);`?',
  promesa:
    'Sabrás partir cualquier declaración de C o C++ en especificadores y declaradores, leerla y escribirla con la gramática recursiva en los dos sentidos (de código a español y de español a código) y enseñar con contraejemplos dónde fallan la regla de la espiral y la de derecha a izquierda.',
  bloques: ['C', 'G'],
  temas: [
    {
      id: 'especificadores-y-declarador',
      compromiso:
        'Toda declaración es una secuencia de especificadores (tipo base y calificadores) seguida de declaradores separados por comas, y por eso el asterisco de int* a, b; solo afecta a a.',
    },
    {
      id: 'la-declaracion-imita-al-uso',
      compromiso:
        'El principio de Ritchie de que la declaración imita al uso: en int *p, a[3], f(); las expresiones *p, a[i] y f() tienen tipo int.',
    },
    {
      id: 'gramatica-recursiva',
      compromiso:
        'La gramática del declarador en la norma (ptr-operator, noptr-declarator, sufijos de array y de función, paréntesis) y cómo se dibuja el árbol de una declaración con ella.',
    },
    {
      id: 'sufijos-antes-que-prefijos',
      compromiso:
        'Los sufijos [] y () se aplican antes que el prefijo *, así que int* a[3] es un array de tres punteros e int (*p)[3] un puntero a un array de tres int.',
    },
    {
      id: 'metodo-de-lectura',
      compromiso:
        'El método completo: empezar por el nombre, leer todos los sufijos, luego los prefijos, salir del paréntesis y repetir hasta llegar al tipo base, aplicado a diez declaraciones de dificultad creciente.',
    },
    {
      id: 'punteros-a-funcion',
      compromiso:
        'Punteros a función y funciones que devuelven punteros a función, con int const* (*crear(int))(double) y la declaración de signal desmontadas pieza a pieza.',
    },
    {
      id: 'arrays-de-arrays',
      compromiso:
        'Arrays de arrays como int m[2][3], por qué m se convierte en int (*)[3] y no en int**, y cómo se declara un parámetro que los recibe.',
    },
    {
      id: 'donde-fallan-los-atajos',
      compromiso:
        'Contraejemplos comprobados con el compilador: la regla de la espiral lee mal int* a[2][3], y leer de derecha a izquierda solo funciona en declaraciones sin paréntesis ni sufijos.',
    },
    {
      id: 'escribir-declaraciones',
      compromiso:
        'El camino inverso: pasar de una descripción en español («puntero a función que recibe un double y devuelve un puntero a int constante») a la declaración exacta.',
    },
    {
      id: 'alias-para-leer',
      compromiso:
        'Alias como using Callback = void(*)(int) y tipos de retorno finales para que las declaraciones largas se puedan leer, y cuándo ocultan más de lo que aclaran.',
    },
    {
      id: 'lo-que-anade-cpp',
      compromiso:
        'Lo que C++ añade al declarador de C (referencias, punteros a miembro, paquetes y retornos finales) y el lugar de cada uno en la gramática.',
    },
    {
      id: 'declaraciones-o-expresiones',
      compromiso:
        'Líneas que pueden leerse como declaración o como expresión, y la regla de la norma que las resuelve a favor de la declaración (antesala del análisis más irritante).',
    },
  ],
  prerrequisitos: ['simbolos-y-contexto', 'punteros-y-arrays'],
  dialogaCon: ['type-id-y-const', 'funciones', 'de-cpl-a-c', 'leer-cualquier-linea'],
  seccionesOrigen: [6, 7],
  laboratorios: ['lab05'],
  laminas: ['lam-arbol-del-declarador'],
  instrumentos: ['ins-espiral-contra-gramatica'],
  rayosx: ['rx-declarador-en-el-ast'],
  terminos: ['declarador', 'especificador-de-declaracion'],
  fuentes: [
    '07-spec-2026-eel-dcl-meaning',
    '07-spec-2023-wg21-cpp23-n4950',
    '04-especificacion-2024-wg14-c23-n3220',
    '05-1993-ritchie-hopl2-development-of-c-language-pdf',
  ],
  lecturas: ['07-book-1991-the-c-book', '07-course-2011-mit-6096-lec05'],
});

const typeIdYConst = planificar({
  id: 'type-id-y-const',
  titulo: 'Tipos sin nombre y const por capas',
  pregunta:
    'En `int const* const* p` hay dos `const`. ¿Qué impide cada uno, qué sigue pudiendo cambiar, y por qué un dato `const` puede cambiar delante de tus ojos?',
  promesa:
    'Sabrás escribir y leer tipos sin nombre (en moldes, sizeof y argumentos de plantilla), poner cada calificador en su capa, decir qué garantizan const, mutable y volatile y qué no, y explicar por qué un alias de puntero no se comporta como el texto que sustituye.',
  bloques: ['C', 'I'],
  temas: [
    {
      id: 'type-id',
      compromiso:
        'El type-id como declaración a la que se le ha quitado el nombre, y los sitios donde aparece: moldes, sizeof, alignof, argumentos de plantilla, using y new.',
    },
    {
      id: 'declarador-abstracto',
      compromiso:
        'Cómo se leen int (*)(double), int (&)[3] e int* [3] encontrando el hueco donde iría el nombre y aplicando el método de los declaradores.',
    },
    {
      id: 'cada-capa-su-const',
      compromiso:
        'La tabla completa de int*, int const*, int* const e int const* const: qué asignaciones y modificaciones permite cada una, comprobadas con el compilador.',
    },
    {
      id: 'const-a-la-derecha',
      compromiso:
        'const int e int const son el mismo tipo, y escribir el const a la derecha de lo que califica hace que la lectura de derecha a izquierda funcione en esta parte.',
    },
    {
      id: 'conversion-de-calificacion',
      compromiso:
        'Qué conversiones de calificación son seguras (de int* a int const*) y por qué int** no se convierte en int const**: el programa de cinco líneas que modificaría un objeto const si se permitiera.',
    },
    {
      id: 'const-por-este-camino',
      compromiso:
        'const promete que el objeto no se modificará por ese camino: con un int const* y un int* al mismo int, la lectura por el primero puede cambiar cuando se escribe por el segundo.',
    },
    {
      id: 'objetos-const',
      compromiso:
        'Modificar un objeto definido como const es comportamiento indefinido, y const_cast solo permite escribir cuando el objeto original no era const.',
    },
    {
      id: 'const-superficial',
      compromiso:
        'En una clase con un miembro int*, una función const no puede cambiar el puntero pero sí el int apuntado, y cómo se consigue que la constancia llegue al dato.',
    },
    {
      id: 'funciones-miembro-const',
      compromiso:
        'Una función miembro const recibe this como puntero a const, se puede sobrecargar por const y se lee así: int Vista::get() const.',
    },
    {
      id: 'mutable',
      compromiso:
        'mutable para lo que no forma parte del valor que ve quien usa el objeto (cachés, contadores, un mutex), y el problema que aparece cuando dos hilos llaman a la función const.',
    },
    {
      id: 'alias-y-texto',
      compromiso:
        'Con using Puntero = int*;, const Puntero p es int* const y no int const*, porque un alias nombra un tipo y la macro equivalente sí daría el otro resultado.',
    },
    {
      id: 'volatile',
      compromiso:
        'Lo que obliga volatile (que cada lectura y escritura del objeto ocurra en el orden del programa), para qué sirve (registros de dispositivos, setjmp, manejadores de señales) y por qué no ordena nada entre hilos.',
    },
    {
      id: 'const-en-c-y-cpp',
      compromiso:
        'Diferencias de const entre C y C++, y por qué hacía falta constexpr para decir «calculado al compilar».',
    },
  ],
  prerrequisitos: ['declaradores'],
  dialogaCon: ['referencias', 'evaluar-al-compilar', 'registros-del-hardware', 'exclusion-mutua'],
  seccionesOrigen: [8, 9],
  laboratorios: ['lab05'],
  laminas: ['lam-capas-de-const'],
  instrumentos: ['ins-tabla-de-calificacion'],
  rayosx: ['rx-volatile-no-se-elimina'],
  terminos: [
    'type-id',
    'declarador-abstracto',
    'calificador-cv',
    'conversion-de-calificacion',
    'funcion-miembro-const',
    'miembro-mutable',
  ],
  fuentes: ['07-spec-2026-eel-dcl-ptr', '07-spec-2026-eel-dcl-typedef', '07-spec-2023-wg21-cpp23-n4950'],
});

const referencias = planificar({
  id: 'referencias',
  titulo: 'Referencias',
  pregunta:
    'Si una referencia «es otro nombre» del objeto, ¿cómo es posible que se quede colgando, y por qué la estructura que la contiene ocupa ocho bytes más?',
  promesa:
    'Sabrás decir qué es una referencia según la norma, separar ligar de asignar, saber cuándo ocupa memoria, cuándo prolonga la vida de un temporal y cuándo cuelga, y por qué referencia, puntero, dirección e identificador son cuatro cosas distintas.',
  bloques: ['I', 'C'],
  temas: [
    {
      id: 'que-dice-la-norma',
      compromiso:
        'La norma no considera objeto a una referencia: designa un objeto o una función que ya existe, y por eso no hay referencias a referencias, ni arrays de referencias, ni punteros a referencias.',
    },
    {
      id: 'ligar-y-asignar',
      compromiso:
        'Inicializar una referencia la liga para siempre, y después `r = x;` escribe en el objeto referido, comprobado imprimiendo las direcciones.',
    },
    {
      id: 'cuatro-cosas-distintas',
      compromiso:
        'Referencia, puntero, dirección e identificador definidos uno a uno, con lo que se puede hacer con cada cual y lo que no (mito 4).',
    },
    {
      id: 'cuando-ocupa-memoria',
      compromiso:
        'La norma no dice si una referencia ocupa almacenamiento: como miembro ocupa lo que un puntero (lo muestra sizeof de la struct) y una referencia local suele desaparecer al compilar.',
    },
    {
      id: 'mismo-codigo-que-un-puntero',
      compromiso:
        'Una función que recibe int& y otra que recibe int* generan el mismo código en x86-64, y lo que las distingue (nulo, reenlace, aritmética) solo existe en el sistema de tipos.',
    },
    {
      id: 'temporales-y-const',
      compromiso:
        'Una referencia a const se puede ligar a un temporal y alarga su vida hasta la de la referencia, con las excepciones que la norma enumera (miembros inicializados en un constructor, valores devueltos).',
    },
    {
      id: 'referencias-colgantes',
      compromiso:
        'Tres maneras de dejar una referencia colgando (devolver una a una variable local, ligarla a un temporal que muere, guardarla a un elemento de un vector que se realoja) y qué avisos dan GCC 15.2 y Clang 21.',
    },
    {
      id: 'paso-de-parametros',
      compromiso:
        'Paso por valor, por referencia y por referencia a const: qué se copia, qué se puede modificar y una regla práctica según el tamaño y el uso del argumento.',
    },
    {
      id: 'referencias-a-arrays-y-funciones',
      compromiso:
        'Referencias a arrays como int (&)[3], que conservan el tamaño que un puntero pierde, y referencias a funciones.',
    },
    {
      id: 'miembros-referencia',
      compromiso:
        'Una clase con un miembro referencia no tiene asignación por defecto y queda atada al objeto que recibió al construirse.',
    },
    {
      id: 'no-hay-referencia-nula',
      compromiso:
        'Para obtener una referencia nula hay que desreferenciar un puntero nulo, y eso ya es comportamiento indefinido antes de que exista la referencia.',
    },
    {
      id: 'reference-wrapper',
      compromiso:
        'std::reference_wrapper y std::ref para guardar en contenedores algo que se comporta como una referencia y se puede reasignar.',
    },
  ],
  prerrequisitos: ['type-id-y-const', 'objetos-y-valores'],
  dialogaCon: ['categorias-de-valor', 'reenvio-perfecto', 'prestamos', 'objetos-en-java'],
  seccionesOrigen: [10],
  mitos: [4],
  laboratorios: ['lab05'],
  laminas: ['lam-referencia-y-puntero'],
  instrumentos: ['ins-vida-del-temporal'],
  rayosx: ['rx-referencia-como-puntero'],
  terminos: ['referencia', 'referencia-colgante', 'objeto-temporal', 'prolongacion-de-vida'],
  fuentes: ['07-spec-2026-eel-dcl-ref', '07-spec-2023-wg21-cpp23-n4950'],
  lecturas: ['07-course-2026-stanford-cs106l-03'],
});

const funciones = planificar({
  id: 'funciones',
  titulo: 'Una función de arriba abajo',
  pregunta:
    'En `[[nodiscard]] inline auto sumar(int a, int b) noexcept -> int`, ¿qué hace cada palabra y cuáles cambian el tipo de la función?',
  promesa:
    'Sabrás desmontar cualquier declaración de función moderna (atributos, especificadores, parámetros, calificadores, noexcept, retorno final, = default y = delete), decir qué partes forman su tipo y declarar y usar punteros a función miembro.',
  bloques: ['C', 'I'],
  temas: [
    {
      id: 'piezas-en-orden',
      compromiso:
        'Las piezas de una declaración de función en el orden en que aparecen (atributos, especificadores, retorno o auto, nombre, parámetros, calificadores, noexcept, retorno final, requires y cuerpo) y qué hace cada una.',
    },
    {
      id: 'tipo-de-una-funcion',
      compromiso:
        'Qué forma parte del tipo de una función (retorno, parámetros ya ajustados, calificadores cv y de referencia, noexcept desde C++17) y qué queda fuera (nombres de parámetros, atributos, inline, static), comprobado con std::is_same.',
    },
    {
      id: 'ajuste-de-parametros',
      compromiso:
        'Los ajustes de parámetros: un parámetro declarado como array es un puntero, uno declarado como función es un puntero a función, y el const de primer nivel no cuenta para el tipo.',
    },
    {
      id: 'retorno-final',
      compromiso:
        'El tipo de retorno final (auto f() -> int): cuándo es obligatorio (cuando el tipo depende de los parámetros) y cuándo solo se usa porque se lee mejor.',
    },
    {
      id: 'static-extern-thread-local',
      compromiso:
        'static, extern y thread_local aplicados a funciones y variables en el ámbito de archivo, de bloque y de clase, con el enlace y la duración que produce cada combinación.',
    },
    {
      id: 'inline-y-la-odr',
      compromiso:
        'inline permite que la misma definición aparezca en varias unidades de traducción sin violar la regla de una definición. La decisión de expandir la llamada la toma el optimizador por su cuenta. Variables inline de C++17.',
    },
    {
      id: 'atributos',
      compromiso:
        'Los atributos estándar ([[nodiscard]], [[maybe_unused]], [[deprecated]], [[noreturn]], [[fallthrough]], [[likely]], [[no_unique_address]], [[assume]]) y lo que hacen GCC y Clang con un atributo que no conocen.',
    },
    {
      id: 'noexcept-en-el-tipo',
      compromiso:
        'noexcept como parte del tipo desde C++17: qué promete, que incumplirlo llama a std::terminate, y el operador noexcept(expr) para preguntar al compilador.',
    },
    {
      id: 'calificadores-de-referencia',
      compromiso:
        'Los calificadores & y && de una función miembro (nombre() & frente a nombre() &&) y un caso real: devolver una copia cuando el objeto es temporal y una referencia cuando no.',
    },
    {
      id: 'punteros-a-funcion-miembro',
      compromiso:
        'int (Motor::*metodo)(double) const & noexcept desmontado, cómo se llama con .* y ->*, y por qué ocupa 16 bytes en la ABI de Itanium (puntero o índice más ajuste de this).',
    },
    {
      id: 'default-y-delete',
      compromiso:
        '= default y = delete para pedir o prohibir funciones, también fuera de los miembros especiales, y el motivo que C++26 permite añadir a = delete (ya aceptado por GCC 15.2 y Clang 21).',
    },
    {
      id: 'argumentos-por-defecto',
      compromiso:
        'Argumentos por defecto: se evalúan en cada llamada, no forman parte del tipo y pueden hacer ambiguas dos sobrecargas.',
    },
    {
      id: 'sobrecarga-en-breve',
      compromiso:
        'Qué es sobrecargar una función (mismo nombre, distintos parámetros) y qué decide el compilador al llamarla, como adelanto del capítulo dedicado a la resolución de sobrecarga.',
    },
    {
      id: 'reparto-de-palabras',
      compromiso:
        'Dónde se explica cada una de las palabras del §12 que no se agotan aquí: const y sus parientes, virtual con override y final, explicit, friend, mutable y volatile.',
    },
  ],
  prerrequisitos: ['declaradores', 'type-id-y-const', 'llamadas-y-pila'],
  dialogaCon: [
    'evaluar-al-compilar',
    'especializar-y-sobrecargar',
    'unidades-de-traduccion',
    'errores-y-excepciones',
  ],
  seccionesOrigen: [11, 12],
  laboratorios: ['lab05'],
  laminas: ['lam-anatomia-de-una-funcion'],
  instrumentos: ['ins-que-es-parte-del-tipo'],
  rayosx: ['rx-puntero-a-miembro-dos-palabras'],
  terminos: [
    'tipo-de-funcion',
    'atributo',
    'especificacion-noexcept',
    'puntero-a-miembro',
    'funcion-inline',
    'retorno-final',
  ],
  fuentes: [
    '07-spec-2026-eel-dcl-fct',
    '07-spec-2026-eel-dcl-spec',
    '07-spec-2026-eel-dcl-inline',
    '07-spec-2026-eel-except-spec',
    '07-spec-2023-wg21-cpp23-n4950',
    '06-2026-itanium-cxx-abi',
  ],
});

const evaluarAlCompilar = planificar({
  id: 'evaluar-al-compilar',
  titulo: 'Calcular al compilar',
  pregunta:
    'Escribes constexpr delante de una función y el ensamblador ya no tiene ni la función ni la llamada, solo el número. ¿Cuándo pasa eso, cuándo no, y qué tienen que ver const, consteval y constinit?',
  promesa:
    'Sabrás qué garantiza cada una de las cuatro palabras, escribir funciones que se evalúan al compilar o al ejecutar según el contexto, comprobar en el ensamblador que el cálculo desapareció y evitar el fiasco del orden de inicialización estática.',
  bloques: ['J', 'I'],
  temas: [
    {
      id: 'cuatro-preguntas',
      compromiso:
        'const, constexpr, consteval y constinit responden a cuatro preguntas distintas (¿se puede modificar?, ¿se puede evaluar al compilar?, ¿se debe?, ¿se inicializa sin ejecutar código?), con un programa que compila con cada una y falla con las otras.',
    },
    {
      id: 'expresion-constante',
      compromiso:
        'Qué es una expresión constante según la norma y qué la impide: comportamiento indefinido, llamadas a funciones que no son constexpr, lecturas de objetos que no son constantes.',
    },
    {
      id: 'funciones-constexpr',
      compromiso:
        'Una función constexpr puede ejecutarse al compilar o en ejecución, y lo permitido en su cuerpo creció de una sola sentencia return en C++11 a casi todo en C++23.',
    },
    {
      id: 'consteval',
      compromiso:
        'Las funciones inmediatas (consteval, P1073): toda llamada debe dar una constante. Sirven para validar cadenas de formato al compilar y son la base de la reflexión.',
    },
    {
      id: 'constinit',
      compromiso:
        'constinit (P1143) exige inicialización sin código en ejecución sin hacer const la variable, y evita el fiasco del orden de inicialización estática entre unidades de traducción.',
    },
    {
      id: 'if-consteval',
      compromiso:
        'if consteval (P1938) y std::is_constant_evaluated para elegir otro algoritmo cuando se evalúa al compilar, y por qué if constexpr (std::is_constant_evaluated()) siempre es verdadero.',
    },
    {
      id: 'memoria-al-compilar',
      compromiso:
        'new y delete dentro de una evaluación constante (P0784, C++20), std::vector y std::string constexpr, y la regla de que la memoria pedida no puede sobrevivir a la evaluación.',
    },
    {
      id: 'tipos-literales',
      compromiso:
        'Qué tipos se pueden usar en evaluación constante (tipos literales, clases con constructores constexpr) y cómo C++20 admitió destructores constexpr.',
    },
    {
      id: 'interprete-en-el-compilador',
      compromiso:
        'El evaluador de constantes es un intérprete dentro del compilador que detecta comportamiento indefinido, con los mensajes reales de GCC 15.2 y Clang 21 y sus límites de pasos y de profundidad.',
    },
    {
      id: 'clases-como-argumentos',
      compromiso:
        'Clases como argumentos de plantilla que no son tipos (P0732) gracias a la evaluación constante, y qué exige un tipo estructural.',
    },
    {
      id: 'constexpr-en-cpp26',
      compromiso:
        'C++26 en evaluación constante: placement new (P2747) y la conversión desde void* (P2738) ya funcionan en GCC 15.2 y Clang 21, y las excepciones durante la evaluación (P3068) todavía no.',
    },
    {
      id: 'verlo-en-el-ensamblador',
      compromiso:
        'La misma función llamada con argumentos constantes queda reducida a una constante en el ensamblador, y la diferencia entre que la optimice el compilador y que la exija la norma.',
    },
    {
      id: 'lo-que-cuesta',
      compromiso:
        'Lo que se paga por calcular al compilar: tiempo de compilación, límites de profundidad y errores más difíciles de depurar, con medidas.',
    },
    {
      id: 'static-assert',
      compromiso:
        'static_assert como prueba que se ejecuta al compilar, y los mensajes construidos por el usuario de C++26 (P2741), que ya aceptan GCC 15.2 y Clang 21.',
    },
  ],
  prerrequisitos: ['funciones', 'type-id-y-const'],
  dialogaCon: ['optimizacion', 'reflexion', 'plantillas-de-clase', 'traits-y-sfinae'],
  hitos: ['ms-2021-if-consteval-class-nttp-p2841'],
  laminas: ['lam-cuatro-palabras-de-constancia'],
  instrumentos: ['ins-que-se-evalua-cuando'],
  rayosx: ['rx-constexpr-desaparece'],
  terminos: [
    'expresion-constante',
    'evaluacion-constante',
    'funcion-constexpr',
    'funcion-inmediata',
    'inicializacion-constante',
    'tipo-literal',
  ],
  fuentes: [
    '08-spec-2026-eel-dcl-constexpr',
    '08-paper-2010-dos-reis-stroustrup-constexpr',
    '08-paper-2018-smith-p1073r3-consteval',
    '08-paper-2019-fiselier-p1143r2-constinit',
    '08-paper-2021-revzin-p1938r3-if-consteval',
    '07-paper-2019-dimov-p0784r7-constexpr-new',
    '08-spec-2026-eel-stmt-if',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-spec-2026-wg21-cpp26-n5050',
  ],
  lecturas: ['08-paper-1999-veldhuizen-partial-evaluation'],
});

const inicializacion = planificar({
  id: 'inicializacion',
  titulo: 'Declarar, inicializar, asignar, llamar',
  pregunta:
    'Escribes Objeto x(); y el compilador se queja más abajo de que x no tiene miembros. Y vector<int> a(3, 7) tiene tres elementos mientras que vector<int> b{3, 7} tiene dos. ¿Qué está pasando?',
  promesa:
    'Sabrás distinguir declarar, definir, inicializar y asignar, reconocer qué clase de inicialización produce cada sintaxis y qué hace, evitar el análisis más irritante, elegir entre paréntesis y llaves y explicar el estrechamiento.',
  bloques: ['C', 'I'],
  temas: [
    {
      id: 'cuatro-verbos',
      compromiso:
        'Declarar introduce un nombre, definir crea la entidad, inicializar le da su primer valor y asignar reemplaza el valor de algo que ya existe. El signo = aparece en dos de ellos con significados distintos.',
    },
    {
      id: 'mapa-de-la-inicializacion',
      compromiso:
        'El mapa completo: inicialización por defecto, por valor, a cero, directa, por copia, de lista (directa y por copia), de agregados y de referencias, con la sintaxis que produce cada una.',
    },
    {
      id: 'por-defecto',
      compromiso:
        'Un int local sin inicializador tiene hasta C++23 un valor indeterminado, y leerlo es comportamiento indefinido. Desde C++26 tiene un valor erróneo y leerlo es comportamiento erróneo, salvo que la variable lleve [[indeterminate]]. Uno estático vale cero y una clase llama a su constructor por defecto.',
    },
    {
      id: 'directa-y-por-copia',
      compromiso:
        'T x(a) frente a T x = a: qué constructores y conversiones considera cada una y por qué explicit solo afecta a la segunda.',
    },
    {
      id: 'analisis-mas-irritante',
      compromiso:
        '`Objeto x();` y `Objeto y(Otro());` son declaraciones de función: por qué la norma lo resuelve así, qué avisos dan GCC 15.2 y Clang 21 y cómo lo evitan las llaves.',
    },
    {
      id: 'inicializacion-de-lista',
      compromiso:
        'La inicialización con llaves, la prioridad de std::initializer_list al elegir constructor y por qué vector<int>(3, 7) da {7, 7, 7} y vector<int>{3, 7} da {3, 7}.',
    },
    {
      id: 'estrechamiento',
      compromiso:
        'Las conversiones de estrechamiento: cuáles son, por qué las llaves las rechazan y los paréntesis no, y la excepción de las constantes cuyo valor cabe.',
    },
    {
      id: 'agregados',
      compromiso:
        'Qué es un agregado en C++20, los inicializadores designados (en orden, a diferencia de C) y la inicialización de agregados con paréntesis de C++20.',
    },
    {
      id: 'llamar-es-inicializar',
      compromiso:
        'Pasar un argumento y devolver un resultado son inicializaciones por copia, y eso explica a la vez el efecto de explicit, la creación de temporales y la elisión de copias.',
    },
    {
      id: 'asignacion',
      compromiso:
        'La asignación como operación sobre un objeto vivo: operator=, qué devuelve, la asignación compuesta y el orden de evaluación de sus operandos desde C++17.',
    },
    {
      id: 'miembros',
      compromiso:
        'Inicializadores por defecto de los miembros, listas de inicialización de los constructores y el orden real, que es el de declaración y no el de la lista.',
    },
    {
      id: 'estatica-y-dinamica',
      compromiso:
        'Inicialización estática (a cero y constante) frente a dinámica de las variables globales, y por qué el orden entre unidades de traducción no está definido.',
    },
    {
      id: 'que-forma-usar',
      compromiso:
        'Qué forma usar por defecto, con argumentos: las llaves evitan el estrechamiento y el análisis irritante, pero cambian de significado cuando el tipo tiene un constructor con initializer_list.',
    },
  ],
  prerrequisitos: ['funciones', 'evaluar-al-compilar', 'ambito-y-vida'],
  dialogaCon: ['conversiones', 'clases', 'deduccion-con-auto', 'mover'],
  seccionesOrigen: [13],
  laminas: ['lam-familias-de-inicializacion'],
  instrumentos: ['ins-que-inicializacion-es'],
  rayosx: ['rx-inicializacion-a-cero-en-bss'],
  terminos: [
    'definicion',
    'inicializacion',
    'asignacion',
    'inicializacion-por-defecto',
    'inicializacion-por-valor',
    'inicializacion-de-lista',
    'analisis-mas-irritante',
    'estrechamiento',
    'agregado',
  ],
  fuentes: [
    '07-spec-2026-eel-dcl-init-list',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-course-2026-stanford-cs106l-03',
  ],
  lecturas: ['07-ref-2014-meyers-effective-modern-cpp'],
});

const ordenDeEvaluacion = planificar({
  id: 'orden-de-evaluacion',
  titulo: 'Precedencia no es orden',
  pregunta:
    'En `a() + b() * c()` la multiplicación se agrupa primero, pero ¿a qué función se llama primero? ¿Y por qué `i = i++ + 1` fue comportamiento indefinido durante décadas?',
  promesa:
    'Sabrás separar la agrupación (precedencia y asociatividad) del orden de evaluación, aplicar las reglas de secuenciación de C++17, reconocer expresiones con comportamiento indefinido por efectos sin orden y leer `*p++`, `a << b << c` y `f(g(), h())` sin dudar.',
  bloques: ['C'],
  temas: [
    {
      id: 'arbol-y-orden',
      compromiso:
        'La precedencia y la asociatividad deciden la forma del árbol y nada más: en a() + b() * c() el compilador puede llamar primero a c, y se ve en la salida del programa.',
    },
    {
      id: 'tabla-de-precedencia',
      compromiso:
        'La tabla de precedencia de C++ sale de la gramática (la norma no tiene tabla), con sus trampas de siempre: x & 1 == 0, a << 1 + b y el operador ?: dentro de expresiones más largas.',
    },
    {
      id: 'valor-y-efecto',
      compromiso:
        'Una expresión calcula un valor y puede tener efectos secundarios (escribir en memoria, llamar a una función con efectos), y la secuenciación habla de los dos.',
    },
    {
      id: 'secuenciado-antes',
      compromiso:
        'La relación «secuenciado antes» y sus tres casos: secuenciado, sin secuenciar e indeterminadamente secuenciado, con un ejemplo de cada uno.',
    },
    {
      id: 'efectos-sin-orden',
      compromiso:
        'Dos efectos sin orden sobre el mismo objeto, o un efecto y una lectura, son comportamiento indefinido: i = i++ + 1 en C++11 frente a C++17, e i++ + i++ en cualquier edición.',
    },
    {
      id: 'reglas-de-cpp17',
      compromiso:
        'Las reglas que añadió P0145 en C++17 (E1 << E2, E1[E2], E1.f(E2) y las asignaciones de derecha a izquierda) y por qué los argumentos de una función siguen sin orden fijo.',
    },
    {
      id: 'operadores-que-ordenan',
      compromiso:
        '&&, ||, ?: y la coma sí fijan el orden. Antes de C++17 las versiones sobrecargadas de &&, || y la coma lo perdían; desde C++17 lo conservan, pero && y || sobrecargados siguen evaluando siempre los dos operandos.',
    },
    {
      id: 'p-mas-mas',
      compromiso: '*p++, *++p, ++*p y (*p)++ desmontados con su árbol, el valor que dan y lo que modifican.',
    },
    {
      id: 'flujos',
      compromiso:
        'std::cout << a << b es una cadena de llamadas a operator<<, y qué orden de evaluación garantiza desde C++17 que antes no garantizaba.',
    },
    {
      id: 'argumentos-de-funcion',
      compromiso:
        'En f(g(), h()) cada argumento se evalúa entero antes de empezar otro, pero el orden entre ellos no está fijado: GCC 15.2 y Clang 21 lo eligen distinto en x86-64, y se ve en la salida.',
    },
    {
      id: 'como-si',
      compromiso:
        'La regla «como si» permite al compilador reordenar todo lo que no cambie el comportamiento observable, y la secuenciación es la que define qué es observable dentro de un hilo.',
    },
    {
      id: 'un-hilo-y-varios',
      compromiso:
        'La secuenciación ordena las operaciones de un mismo hilo. Entre hilos hace falta el modelo de memoria, que se cuenta en el volumen de rendimiento.',
    },
  ],
  prerrequisitos: ['analisis-sintactico', 'comportamiento-indefinido'],
  dialogaCon: ['ocurre-antes', 'optimizacion', 'operadores'],
  seccionesOrigen: [14],
  laminas: ['lam-arbol-frente-a-orden'],
  instrumentos: ['ins-ordenes-posibles'],
  rayosx: ['rx-argumentos-en-otro-orden'],
  terminos: ['secuenciado-antes', 'efecto-secundario', 'calculo-de-valor', 'evaluacion-sin-secuenciar'],
  fuentes: [
    '07-paper-2016-sutter-p0145r3-eval-order',
    '07-spec-2026-eel-expr',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
});

const conversiones = planificar({
  id: 'conversiones',
  titulo: 'Conversiones y moldes',
  pregunta:
    '¿Por qué -1 < 0u da false, y en qué se diferencian static_cast, const_cast, reinterpret_cast, dynamic_cast y un molde (T)x de los de C?',
  promesa:
    'Sabrás enumerar las conversiones estándar y el orden en que se encadenan, aplicar las promociones y las conversiones aritméticas habituales, diseñar conversiones propias con explicit y elegir el molde con nombre que corresponde a cada caso.',
  bloques: ['C', 'J'],
  temas: [
    {
      id: 'donde-hay-conversiones',
      compromiso:
        'Dónde ocurren conversiones implícitas (al inicializar, al pasar argumentos, al operar, al devolver, en las condiciones) y la secuencia de conversión estándar en sus tres pasos.',
    },
    {
      id: 'conversiones-de-categoria',
      compromiso:
        'Las conversiones que preceden a todas las demás: de lvalue a rvalue, de array a puntero y de función a puntero, y la materialización de temporales.',
    },
    {
      id: 'promociones',
      compromiso:
        'Promociones enteras y de coma flotante: por qué char + char tiene tipo int, qué pasa con bool y con los enum, y con los tipos más pequeños que int.',
    },
    {
      id: 'conversiones-aritmeticas-habituales',
      compromiso:
        'Las conversiones aritméticas habituales cuando se mezclan tipos con y sin signo: -1 < 0u es falso. GCC 15.2 lo avisa con -Wsign-compare aunque los operandos sean constantes, Clang 21 solo cuando el operando con signo es una variable, y desde C++20 los enteros con signo son de complemento a dos.',
    },
    {
      id: 'conversiones-que-pierden',
      compromiso:
        'De double a int, de int a char y de long a float: cuáles están definidas, cuáles dependen de la implementación y cuáles son comportamiento indefinido (un double fuera de rango convertido a int).',
    },
    {
      id: 'conversiones-de-punteros',
      compromiso:
        'Conversiones de punteros: el puntero nulo, a void*, de derivada a base, a bool, y de puntero a función noexcept a puntero a función normal.',
    },
    {
      id: 'conversiones-de-usuario',
      compromiso:
        'Conversiones definidas por el usuario mediante constructores de conversión y funciones de conversión, y la regla de que una secuencia solo puede contener una.',
    },
    {
      id: 'explicit',
      compromiso:
        'explicit en constructores y funciones de conversión, explicit(bool) de C++20, y la conversión contextual a bool que sí deja pasar un explicit operator bool.',
    },
    {
      id: 'static-cast',
      compromiso:
        'static_cast para las conversiones que el compilador sabe hacer o deshacer, también hacia abajo en una jerarquía, donde no comprueba nada en ejecución.',
    },
    {
      id: 'const-cast-y-reinterpret-cast',
      compromiso:
        'const_cast, que solo cambia calificadores, y reinterpret_cast, que trata los bits de un puntero o de un entero como si fueran de otro tipo, con lo poco que garantiza cada uno.',
    },
    {
      id: 'bit-cast',
      compromiso:
        'std::bit_cast (P0476, C++20) como manera definida de reinterpretar la representación de un objeto, y por qué el acceso a la representación de objetos por bytes siguió en discusión (P1839).',
    },
    {
      id: 'molde-de-c',
      compromiso:
        'Lo que hace (T)x en C++: prueba const_cast, static_cast y reinterpret_cast, y combinaciones, hasta que uno funciona, y por qué eso oculta errores.',
    },
    {
      id: 'dynamic-cast-en-breve',
      compromiso:
        'dynamic_cast como único molde que se comprueba en ejecución, con su mecanismo aplazado al capítulo de RTTI.',
    },
    {
      id: 'conversiones-y-sobrecarga',
      compromiso:
        'Cómo se relacionan las conversiones con el estrechamiento de las llaves y con la clasificación de secuencias que usa la resolución de sobrecarga.',
    },
  ],
  prerrequisitos: ['orden-de-evaluacion', 'inicializacion', 'enteros', 'coma-flotante'],
  dialogaCon: [
    'tipo-efectivo-y-aliasing',
    'especializar-y-sobrecargar',
    'herencia-multiple-y-rtti',
    'tipos-con-significado',
  ],
  laminas: ['lam-secuencia-de-conversion'],
  instrumentos: ['ins-conversiones-aritmeticas'],
  rayosx: ['rx-signo-y-comparacion'],
  terminos: [
    'conversion-implicita',
    'secuencia-de-conversion',
    'promocion-entera',
    'conversiones-aritmeticas-habituales',
    'conversion-definida-por-el-usuario',
    'constructor-de-conversion',
    'conversion-contextual-a-bool',
    'molde-con-nombre',
  ],
  fuentes: [
    '07-spec-2026-eel-conv',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-paper-2018-bastien-p0476r2-bit-cast',
    '07-paper-2025-p1839r7-object-representations',
  ],
});

const clases = planificar({
  id: 'clases',
  titulo: 'Una clase y su invariante',
  pregunta:
    'Si al final una clase son bytes y llamadas a funciones, ¿qué gana tu programa al juntar los datos y las funciones que los tocan, y cuánto le cuesta en memoria y en instrucciones?',
  promesa:
    'Sabrás diseñar una clase alrededor de su invariante, decidir qué es público y qué privado, hacer que los objetos nazcan válidos, explicar qué es this y cómo se ve una llamada a función miembro en el ensamblador, y usar clases sin memoria dinámica.',
  bloques: ['I'],
  temas: [
    {
      id: 'invariante-de-clase',
      compromiso:
        'La invariante como razón de ser de una clase: lo que debe cumplir todo objeto entre dos llamadas, con una Fraccion de denominador distinto de cero como ejemplo.',
    },
    {
      id: 'struct-y-class',
      compromiso:
        'struct y class solo se diferencian en el acceso por defecto, y la costumbre de usar struct para datos sin invariante.',
    },
    {
      id: 'encapsulacion',
      compromiso:
        'public, private y protected se comprueban al compilar y no protegen nada en ejecución: limitan quién puede escribir código capaz de romper la invariante.',
    },
    {
      id: 'constructores',
      compromiso:
        'Los constructores establecen la invariante: por defecto, con parámetros, delegados, con lista de inicialización de miembros, y el orden en que se inicializan los miembros.',
    },
    {
      id: 'destructores',
      compromiso:
        'El destructor es la última función que se ejecuta sobre un objeto: cuándo se llama según la duración de almacenamiento y en qué orden se destruyen los miembros.',
    },
    {
      id: 'this',
      compromiso:
        'this como parámetro oculto: un puntero al objeto, su tipo dentro de una función const, y el registro rdi que lo lleva en la convención de llamada de x86-64.',
    },
    {
      id: 'funcion-miembro-por-dentro',
      compromiso:
        'Una función miembro compilada es una función corriente con nombre decorado y this como primer argumento, comparada con la función equivalente escrita en C.',
    },
    {
      id: 'miembros-estaticos',
      compromiso:
        'Los miembros estáticos pertenecen a la clase y no a cada objeto: dónde viven en memoria y por qué una función estática no tiene this.',
    },
    {
      id: 'composicion',
      compromiso:
        'Composición: objetos dentro de objetos, el orden en que se construyen y destruyen los subobjetos, y por qué componer suele dar menos problemas que heredar.',
    },
    {
      id: 'disposicion-en-memoria',
      compromiso:
        'Cómo se colocan los miembros de una clase (en orden de declaración, con relleno), por qué una clase vacía ocupa 1 byte y qué cambia [[no_unique_address]].',
    },
    {
      id: 'sin-memoria-dinamica',
      compromiso:
        'Una clase no obliga a usar new: objetos automáticos, estáticos y miembros de otros objetos, con su dirección y su almacenamiento observados.',
    },
    {
      id: 'amigas',
      compromiso: 'friend para dar acceso a funciones o clases concretas sin abrir la clase a todo el mundo.',
    },
    {
      id: 'tipos-anidados',
      compromiso:
        'Tipos y alias declarados dentro de una clase (value_type, iterator) y cómo los usa el código genérico.',
    },
    {
      id: 'identidad-y-valor',
      compromiso:
        'Objeto, identidad, valor y representación en una clase: dos objetos con el mismo valor son objetos distintos, y se comprueba comparando sus direcciones y sus valores.',
    },
  ],
  prerrequisitos: ['objetos-y-abstraccion', 'funciones', 'inicializacion', 'structs-por-dentro'],
  dialogaCon: ['datos-y-operaciones', 'construir-y-destruir', 'semantica-de-valor', 'que-es-calcular'],
  laminas: ['lam-clase-por-dentro'],
  instrumentos: ['ins-disposicion-de-una-clase'],
  rayosx: ['rx-this-en-rdi'],
  terminos: [
    'invariante-de-clase',
    'constructor',
    'destructor',
    'encapsulacion',
    'control-de-acceso',
    'puntero-this',
    'miembro-estatico',
    'composicion',
    'funcion-amiga',
  ],
  fuentes: [
    '07-spec-2023-wg21-cpp23-n4950',
    '07-book-2000-eckel-thinking-in-cpp-vol1',
    '07-guide-2026-isocpp-core-guidelines',
  ],
  lecturas: [
    '07-paper-1991-stroustrup-what-is-oop',
    '07-course-2011-mit-6096-lec06',
    '07-course-2026-stanford-cs106l-07',
  ],
  hilos: ['particulas'],
});

const construirYDestruir = planificar({
  id: 'construir-y-destruir',
  titulo: 'Construir y destruir',
  pregunta:
    '¿Qué pasa, paso a paso, entre que escribes new Particula(1, 2) y que el objeto existe, y en qué se diferencia de malloc(sizeof(Particula))?',
  promesa:
    'Sabrás separar las cuatro fases de la vida de un objeto dinámico (pedir memoria, construir, destruir, liberar), hacer cada una por separado, decir cuándo empieza y acaba la vida de un objeto y qué objetos nacen sin que nadie los construya.',
  bloques: ['I', 'G'],
  temas: [
    {
      id: 'cuatro-fases',
      compromiso:
        'Reservar almacenamiento, construir el objeto, destruirlo y liberar el almacenamiento son cuatro operaciones, y new y delete las agrupan de dos en dos (mito 5).',
    },
    {
      id: 'expresion-new',
      compromiso:
        'Lo que hace una expresión new: llama a una función de asignación de memoria, construye en el almacenamiento obtenido y, si el constructor lanza, lo libera antes de propagar la excepción.',
    },
    {
      id: 'operator-new',
      compromiso:
        'Las funciones operator new y operator delete: globales, de clase, con alineación (C++17) y sin excepciones (nothrow), y cómo se reemplazan para contar las peticiones de memoria.',
    },
    {
      id: 'new-y-malloc',
      compromiso:
        'new frente a malloc: tipo del resultado, construcción, fallo con excepción o con puntero nulo, y por qué liberar con free lo pedido con new es comportamiento indefinido.',
    },
    {
      id: 'arrays-dinamicos',
      compromiso:
        'new[] y delete[]: la cabecera que guarda el número de elementos cuando el tipo tiene destructor, medida en memoria según la ABI de Itanium.',
    },
    {
      id: 'placement-new',
      compromiso:
        'placement new construye en un almacenamiento que ya tienes (contenedores, pools) y obliga a llamar al destructor a mano.',
    },
    {
      id: 'construct-at',
      compromiso:
        'std::construct_at, std::destroy_at y los algoritmos uninitialized_* como versión de biblioteca de lo anterior, que además funciona en evaluación constante.',
    },
    {
      id: 'vida-de-un-objeto',
      compromiso:
        'Cuándo empieza y acaba la vida de un objeto según [basic.life], y qué se puede hacer con un puntero a su almacenamiento antes y después.',
    },
    {
      id: 'reutilizar-almacenamiento',
      compromiso:
        'Construir un objeto nuevo donde había otro: cuándo sirve el puntero antiguo para el objeto nuevo y para qué existe std::launder (P0137).',
    },
    {
      id: 'vida-implicita',
      compromiso:
        'Los objetos de vida implícita (P0593, C++20): qué tipos los admiten, qué operaciones los crean (malloc, memcpy, arrays de bytes) y qué código de C, formalmente indefinido en C++, dejó de serlo.',
    },
    {
      id: 'start-lifetime-as',
      compromiso:
        'std::start_lifetime_as (P2590, C++23) para objetos que llegan como bytes, y que ni GCC 15.2 ni Clang 21 con libstdc++ 15 lo ofrecen todavía.',
    },
    {
      id: 'uniones',
      compromiso:
        'El miembro activo de una union, cómo se cambia destruyendo y construyendo a mano, y qué automatiza std::variant.',
    },
    {
      id: 'orden-y-fallos',
      compromiso:
        'El orden de construcción y destrucción de bases, miembros, objetos estáticos y temporales, y qué se destruye cuando un constructor lanza a medias.',
    },
    {
      id: 'destructores-noexcept',
      compromiso:
        'Por qué los destructores son noexcept por defecto desde C++11 y qué ocurre si uno lanza mientras se desenrolla la pila por otra excepción.',
    },
  ],
  prerrequisitos: ['clases', 'pedir-y-devolver-memoria', 'ambito-y-vida'],
  dialogaCon: ['asignador-por-dentro', 'arenas-pools-y-slabs', 'tipo-efectivo-y-aliasing', 'raii'],
  mitos: [5],
  laminas: ['lam-vida-de-un-objeto'],
  instrumentos: ['ins-cuatro-fases'],
  rayosx: ['rx-cabecera-de-new-array'],
  terminos: [
    'expresion-new',
    'funcion-de-asignacion-de-memoria',
    'new-de-colocacion',
    'objeto-de-vida-implicita',
    'miembro-activo',
    'reutilizacion-de-almacenamiento',
  ],
  fuentes: [
    '07-paper-2020-smith-p0593r6-implicit-object-creation',
    '07-paper-2016-smith-p0137r1-launder',
    '07-paper-2022-koppe-p2590r2-start-lifetime',
    '07-spec-2023-wg21-cpp23-n4950',
    '06-2026-itanium-cxx-abi',
  ],
  lecturas: ['07-course-2011-mit-6096-lec08'],
  hilos: ['particulas'],
});

const raii = planificar({
  id: 'raii',
  titulo: 'Liberar al salir del ámbito',
  pregunta:
    'Tu función abre un archivo, toma un cerrojo y pide memoria, y tiene cinco return y una excepción posible. ¿Cómo te aseguras de liberarlo todo sin escribir la limpieza en cada salida?',
  promesa:
    'Sabrás atar la vida de cualquier recurso a la de un objeto, escribir clases RAII correctas para recursos que no son memoria, razonar con las garantías ante excepciones (básica, fuerte y sin fallo) y usar guardas de ámbito.',
  bloques: ['I'],
  temas: [
    {
      id: 'que-es-un-recurso',
      compromiso:
        'Un recurso es algo que se adquiere y hay que liberar (memoria, descriptores de archivo, cerrojos, conexiones, transacciones, contextos de GPU), y la memoria es solo uno de ellos.',
    },
    {
      id: 'la-idea',
      compromiso:
        'El constructor adquiere, el destructor libera, y el lenguaje garantiza que el destructor se ejecuta al salir del ámbito por cualquier camino, también por una excepción.',
    },
    {
      id: 'limpieza-en-c',
      compromiso:
        'La misma función en C con goto de limpieza y códigos de error, comparada con la versión RAII, contando los caminos de salida de cada una.',
    },
    {
      id: 'desenrollado-de-pila',
      compromiso:
        'Qué hace el desenrollado de la pila cuando se lanza una excepción: destruye en orden inverso los objetos automáticos ya construidos de cada marco que abandona.',
    },
    {
      id: 'clase-para-un-descriptor',
      compromiso:
        'Una clase RAII para un descriptor de archivo POSIX: el constructor abre o lanza, el destructor cierra, y la copia se prohíbe o se define a propósito.',
    },
    {
      id: 'cerrojos',
      compromiso:
        'std::lock_guard, std::unique_lock y std::scoped_lock como RAII de cerrojos, y el error de crear el guardián sin nombre, que se destruye en la misma línea.',
    },
    {
      id: 'garantias-ante-excepciones',
      compromiso:
        'Las garantías de Abrahams (2000): básica (invariantes intactas y sin fugas), fuerte (todo o nada) y sin fallo, con una función de ejemplo para cada una.',
    },
    {
      id: 'copiar-e-intercambiar',
      compromiso:
        'Copiar e intercambiar para dar la garantía fuerte en una asignación, y lo que cuesta la copia extra.',
    },
    {
      id: 'guardas-de-ambito',
      compromiso:
        'ScopeGuard (Alexandrescu y Marginean, 2000), las guardas scope_exit, scope_fail y scope_success de P0052, y el defer de la especificación técnica de C.',
    },
    {
      id: 'liberar-que-falla',
      compromiso:
        'Por qué un destructor no debe lanzar y qué hacer cuando liberar puede fallar, como un close que no consigue vaciar los datos al disco.',
    },
    {
      id: 'raii-y-propiedad',
      compromiso:
        'RAII decide quién libera un recurso, pero no impide que otro siga con un puntero o una referencia a él después de liberarlo.',
    },
    {
      id: 'otros-lenguajes',
      compromiso:
        'RAII frente a try-with-resources de Java, with de Python, defer de Go y Drop de Rust: cuándo se libera cada recurso y qué lo garantiza.',
    },
    {
      id: 'modelo-de-recursos',
      compromiso:
        'El modelo de recursos de Stroustrup (2015): propietarios, punteros que no poseen y reglas que una herramienta puede comprobar.',
    },
  ],
  prerrequisitos: ['construir-y-destruir', 'pedir-y-devolver-memoria'],
  dialogaCon: [
    'errores-y-excepciones',
    'cuatro-regimenes-de-memoria',
    'propiedad-en-rust',
    'limites-del-recolector',
  ],
  hiperaristas: ['he-full-stack-memory-and-ownership'],
  laminas: ['lam-desenrollado-de-pila'],
  instrumentos: ['ins-caminos-de-salida'],
  rayosx: ['rx-destructor-en-cada-salida'],
  terminos: [
    'raii',
    'recurso',
    'desenrollado-de-pila',
    'garantia-basica',
    'garantia-fuerte',
    'garantia-sin-fallo',
    'guarda-de-ambito',
  ],
  fuentes: [
    '07-paper-2000-abrahams-exception-safety',
    '07-paper-2001-stroustrup-exception-safety',
    '07-paper-2000-alexandrescu-marginean-scopeguard',
    '07-paper-2019-sommerlad-p0052r10-scope-guard',
    '07-paper-2015-stroustrup-resource-model',
    '04-especificacion-2026-wg14-defer-n3928',
  ],
  lecturas: ['07-paper-2012-stroustrup-foundations-esop'],
  hilos: ['particulas'],
});

const semanticaDeValor = planificar({
  id: 'semantica-de-valor',
  titulo: 'Copiar un objeto',
  pregunta:
    'Copias un objeto que guarda un puntero, destruyes las dos copias y el programa aborta con «double free». ¿Qué tendría que haber hecho la copia, y quién debía escribirla?',
  promesa:
    'Sabrás distinguir la copia superficial de la profunda, diseñar tipos que se comportan como int, aplicar las reglas del cero, del tres y del cinco sabiendo qué declara el compilador por su cuenta, y evitar el recorte.',
  bloques: ['I'],
  temas: [
    {
      id: 'valor-y-referencia',
      compromiso:
        'En C++ una variable de clase contiene el objeto. En Java o en Python el nombre señala a un objeto que está en otra parte, y la asignación copia el objeto o copia la flecha según el caso.',
    },
    {
      id: 'copia-superficial',
      compromiso:
        'Una clase con un puntero propietario copiada con el constructor que genera el compilador, y el «double free» real que produce al destruir las dos copias.',
    },
    {
      id: 'copia-profunda',
      compromiso:
        'Qué hay que copiar para que dos objetos sean independientes, y qué hacer con recursos que no se pueden duplicar, como un socket.',
    },
    {
      id: 'miembros-especiales',
      compromiso:
        'Los seis miembros especiales (constructor por defecto, destructor, constructor y asignación de copia, constructor y asignación de movimiento) y cuándo los declara y los define el compilador.',
    },
    {
      id: 'tabla-de-hinnant',
      compromiso:
        'La tabla de qué implica declarar cada uno: un destructor declarado suprime el movimiento implícito y un movimiento declarado borra la copia, comprobado con rasgos de tipo.',
    },
    {
      id: 'regla-del-cero',
      compromiso:
        'La regla del cero: si cada miembro gestiona su propio recurso, la clase no necesita escribir ninguno de los seis.',
    },
    {
      id: 'reglas-del-tres-y-del-cinco',
      compromiso:
        'Las reglas del tres y del cinco: si escribes el destructor, la copia o el movimiento, casi seguro necesitas los demás, y por qué.',
    },
    {
      id: 'recorte',
      compromiso:
        'Copiar un objeto derivado en uno de la clase base pierde la parte derivada y el comportamiento de sus funciones virtuales, y cómo se evita.',
    },
    {
      id: 'tipos-regulares',
      compromiso:
        'Los tipos regulares de Stepanov (copia, asignación, igualdad y orden coherentes entre sí) y por qué los algoritmos genéricos dan por hecho que los argumentos lo son.',
    },
    {
      id: 'copia-e-igualdad',
      compromiso: 'Después de b = a debe cumplirse b == a, y qué tipos lo incumplen, como double con un NaN.',
    },
    {
      id: 'cadenas-cortas',
      compromiso:
        'std::string como tipo valor: en libstdc++ ocupa 32 bytes y guarda hasta 15 caracteres sin memoria dinámica, medido contando las llamadas a operator new.',
    },
    {
      id: 'copiar-al-escribir',
      compromiso:
        'Copiar al escribir: por qué C++11 lo prohibió de hecho para std::string y dónde sigue teniendo sentido.',
    },
    {
      id: 'copiar-polimorficos',
      compromiso:
        'Cómo se copia un objeto del que solo se conoce la base: el patrón clone y std::polymorphic de C++26.',
    },
  ],
  prerrequisitos: ['raii', 'clases'],
  dialogaCon: ['mover', 'objetos-en-java', 'pyobject', 'borrado-de-tipos'],
  laminas: ['lam-copia-superficial-y-profunda'],
  instrumentos: ['ins-miembros-especiales-implicitos'],
  rayosx: ['rx-cadena-corta-sin-pedir-memoria'],
  terminos: [
    'semantica-de-valor',
    'copia-superficial',
    'copia-profunda',
    'miembro-especial',
    'regla-del-cero',
    'regla-del-cinco',
    'recorte',
    'tipo-regular',
  ],
  fuentes: [
    '08-book-2009-stepanov-elements-of-programming',
    '08-book-2018-stepanov-notes-on-programming',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-guide-2026-isocpp-core-guidelines',
  ],
  lecturas: ['07-course-2026-stanford-cs106l-12'],
  hilos: ['particulas'],
});

const operadores = planificar({
  id: 'operadores',
  titulo: 'Operadores para tus tipos',
  pregunta:
    'std::cout << x imprime, a == b compara dos objetos tuyos y p->f() puede pasar por varios operator-> antes de llegar a la función. ¿Quién decidió qué hace cada operador con tus tipos?',
  promesa:
    'Sabrás qué operadores se pueden sobrecargar y cuáles no, elegir entre función miembro, función libre o amigo oculto, escribir comparaciones con operator<=> y = default, y reconocer las sobrecargas que rompen lo que el lector espera.',
  bloques: ['I', 'C'],
  temas: [
    {
      id: 'un-operador-es-una-funcion',
      compromiso:
        'a + b con operandos de clase se convierte en operator+(a, b) o en a.operator+(b), y el compilador busca las dos formas.',
    },
    {
      id: 'que-se-puede-sobrecargar',
      compromiso:
        'Qué operadores admiten sobrecarga y cuáles no (::, ., .*, ?:, sizeof), y lo que una sobrecarga no puede cambiar: precedencia, número de operandos y asociatividad.',
    },
    {
      id: 'miembro-o-libre',
      compromiso:
        'Función miembro o función libre: solo la libre convierte también el operando izquierdo, y por eso operator<< para flujos se escribe fuera de la clase.',
    },
    {
      id: 'amigos-ocultos',
      compromiso:
        'Operadores definidos como friend dentro de la clase, que solo encuentra la búsqueda dependiente de argumentos, y cómo acortan los mensajes de error.',
    },
    {
      id: 'aritmeticos-y-compuestos',
      compromiso:
        'Cómo se escriben + a partir de +=, cuándo se devuelve por valor y cuándo por referencia, y las convenciones de la biblioteca estándar.',
    },
    {
      id: 'incremento',
      compromiso:
        '`++` y `--` en sus formas prefija y sufija: el parámetro `int` que solo sirve para distinguirlas y la copia que devuelve la sufija.',
    },
    {
      id: 'comparaciones-de-cpp20',
      compromiso:
        'operator<=> y operator== en C++20: comparaciones generadas con = default, las categorías strong_ordering, weak_ordering y partial_ordering, y los candidatos reescritos que hacen que a < b use <=>.',
    },
    {
      id: 'llamada-y-subindice',
      compromiso:
        'operator() para objetos función, operator[] con varios índices (C++23) y operator() estático (C++23).',
    },
    {
      id: 'flecha-y-asterisco',
      compromiso:
        'operator-> y operator* en tipos que se comportan como punteros, y cómo -> se aplica una y otra vez hasta llegar a un puntero de verdad.',
    },
    {
      id: 'asignaciones',
      compromiso:
        'Las asignaciones de copia y de movimiento tienen reglas propias: solo pueden ser miembros y por convención devuelven *this por referencia.',
    },
    {
      id: 'sobrecargas-que-sorprenden',
      compromiso:
        'Sobrecargar && o || pierde el cortocircuito, sobrecargar la coma confunde, y sobrecargar & unario obligó a crear std::addressof.',
    },
    {
      id: 'literales-de-usuario',
      compromiso:
        'Literales definidos por el usuario (`operator""_km`) y los de la biblioteca (`s`, `ms`, `sv`).',
    },
    {
      id: 'funciones-de-conversion',
      compromiso:
        'operator bool y operator T como operadores de conversión, y lo que cambia al marcarlos explicit.',
    },
  ],
  prerrequisitos: ['semantica-de-valor', 'conversiones'],
  dialogaCon: ['nombres-dependientes', 'especializar-y-sobrecargar', 'tipos-con-significado'],
  laminas: ['lam-de-operador-a-llamada'],
  instrumentos: ['ins-candidatos-reescritos'],
  rayosx: ['rx-comparacion-por-defecto'],
  terminos: [
    'sobrecarga-de-operadores',
    'amigo-oculto',
    'comparacion-por-defecto',
    'categoria-de-orden',
    'objeto-funcion',
    'literal-de-usuario',
  ],
  fuentes: [
    '07-book-2026-brokken-cpp-annotations',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-book-2000-eckel-thinking-in-cpp-vol1',
  ],
});

const categoriasDeValor = planificar({
  id: 'categorias-de-valor',
  titulo: 'Categorías de valor',
  pregunta:
    'Declaras int&& r = 42; y luego f(r) llama a la versión de f que recibe int&. ¿Cómo puede ser r un lvalue si su tipo es una referencia a rvalue?',
  promesa:
    'Sabrás clasificar cualquier expresión de C++ como lvalue, xvalue o prvalue, separar tipo y categoría como dos propiedades distintas, explicar la materialización de temporales y predecir qué referencia se liga a qué y qué sobrecarga se elige.',
  bloques: ['I', 'C'],
  temas: [
    {
      id: 'tipo-y-categoria',
      compromiso:
        'Toda expresión tiene un tipo y una categoría de valor: el tipo dice qué valores puede tener, y la categoría dice si designa un objeto con identidad y si se puede mover de él.',
    },
    {
      id: 'de-donde-viene-lvalue',
      compromiso:
        'De CPL y C, donde lvalue era lo que podía ir a la izquierda de una asignación, a C++11, donde esa definición ya no describe nada (un objeto const es lvalue y no se puede asignar).',
    },
    {
      id: 'tres-categorias',
      compromiso:
        'La taxonomía de C++11 con la definición exacta de [basic.lval]: lvalue, xvalue y prvalue como categorías básicas, glvalue y rvalue como agrupaciones.',
    },
    {
      id: 'clasificar-expresiones',
      compromiso:
        'Cómo se clasifica cada tipo de expresión: un nombre de variable es lvalue aunque su tipo sea T&&, un literal es prvalue salvo las cadenas, una llamada depende de lo que devuelve, std::move(x) es xvalue.',
    },
    {
      id: 'materializacion',
      compromiso:
        'Un prvalue no es un objeto hasta que hace falta uno, y en ese momento la conversión de prvalue a xvalue de C++17 crea el temporal.',
    },
    {
      id: 'que-se-liga-a-que',
      compromiso:
        'La tabla completa de ligaduras: T& acepta lvalues no const, T const& acepta cualquier cosa, T&& acepta rvalues, comprobada con el compilador.',
    },
    {
      id: 'categoria-y-sobrecarga',
      compromiso:
        'Cómo decide la categoría entre f(T&) y f(T&&), y entre funciones miembro con calificadores & y &&.',
    },
    {
      id: 'decltype-delata-la-categoria',
      compromiso:
        'decltype((e)) da T& para un lvalue, T&& para un xvalue y T para un prvalue, y con static_assert se convierte en un instrumento para comprobar cualquier clasificación.',
    },
    {
      id: 'un-nombre-es-lvalue',
      compromiso:
        'Dentro de una función, un parámetro T&& con nombre es un lvalue, y hace falta std::move o std::forward para volver a tratarlo como rvalue.',
    },
    {
      id: 'movimiento-implicito',
      compromiso:
        'Qué variables se mueven solas al devolverlas (C++11, ampliado en C++20 y simplificado por P2266 en C++23), con un ejemplo que compila con -std=c++23 y no con -std=c++20.',
    },
    {
      id: 'categoria-de-cada-operador',
      compromiso:
        'La categoría del resultado de cada operador: ++i es lvalue e i++ prvalue, *p y a[i] son lvalues, y ?: depende de sus dos ramas.',
    },
    {
      id: 'lvalues-en-c',
      compromiso: 'Lo que C llama lvalue (sin xvalues ni referencias) y qué cambió al pasar a C++.',
    },
  ],
  prerrequisitos: ['referencias', 'conversiones'],
  dialogaCon: ['mover', 'reenvio-perfecto', 'deduccion-con-auto', 'analisis-semantico'],
  seccionesOrigen: [16],
  laboratorios: ['lab05'],
  laminas: ['lam-taxonomia-de-categorias'],
  instrumentos: ['ins-tabla-de-ligaduras'],
  rayosx: ['rx-materializacion-del-temporal'],
  terminos: [
    'categoria-de-valor',
    'lvalue',
    'prvalue',
    'xvalue',
    'glvalue',
    'rvalue',
    'materializacion-de-temporales',
  ],
  fuentes: [
    '07-spec-2026-eel-basic-lval',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-paper-2022-odwyer-p2266r3-simpler-implicit-move',
  ],
});

const mover = planificar({
  id: 'mover',
  titulo: 'Mover un objeto',
  pregunta:
    'Devuelves un vector de un millón de elementos y no se copia ninguno. Llamas a std::move sobre un objeto const y se copia entero. ¿Qué está decidiendo el compilador?',
  promesa:
    'Sabrás escribir constructores y asignaciones de movimiento correctos y noexcept, explicar que std::move es un molde, razonar sobre qué queda en un objeto movido según su contrato, y distinguir la elisión garantizada, la optimización del valor devuelto con nombre y el movimiento implícito.',
  bloques: ['I'],
  temas: [
    {
      id: 'copias-que-sobran',
      compromiso:
        'Las copias de objetos que van a destruirse justo después (devolver un vector, meter un temporal en un contenedor) y los remedios anteriores a C++11, swap y auto_ptr, con sus defectos.',
    },
    {
      id: 'referencias-a-rvalue',
      compromiso:
        'La referencia a rvalue propuesta en N1377 (2002) y adoptada en C++11: un tipo de referencia que solo se liga a objetos que nadie más va a usar.',
    },
    {
      id: 'constructor-de-movimiento',
      compromiso:
        'El constructor y la asignación de movimiento de un vector escrito a mano: se quedan con el puntero del origen y lo dejan en un estado válido.',
    },
    {
      id: 'std-move-es-un-molde',
      compromiso:
        'std::move es un static_cast a T&&: no mueve ningún byte, solo hace que la sobrecarga de movimiento pueda elegirse (mito 12, primera parte).',
    },
    {
      id: 'mover-algo-const',
      compromiso:
        'std::move sobre un objeto const produce un const T&&, que no encaja con el constructor de movimiento, así que se elige la copia sin ningún aviso.',
    },
    {
      id: 'parametro-con-nombre',
      compromiso:
        'Un parámetro declarado T&& es un lvalue dentro de la función (mito 12, segunda parte), y por eso hay que volver a escribir std::move para pasarlo.',
    },
    {
      id: 'objeto-movido',
      compromiso:
        'Lo que queda en un objeto movido: «válido pero sin especificar» para la biblioteca estándar, y qué contrato debe documentar un tipo propio (vacío, reutilizable, solo destructible).',
    },
    {
      id: 'noexcept-y-vector',
      compromiso:
        'std::vector solo mueve sus elementos al crecer si el constructor de movimiento es noexcept (move_if_noexcept), y la diferencia de tiempo medida con y sin noexcept.',
    },
    {
      id: 'elision-garantizada',
      compromiso:
        'La elisión garantizada de C++17 (P0135): devolver o inicializar con un prvalue no crea temporales y ni siquiera exige un constructor de copia o de movimiento accesible.',
    },
    {
      id: 'nrvo',
      compromiso:
        'La optimización del valor devuelto con nombre: permitida y no obligatoria, cuándo no puede aplicarse (dos variables distintas en dos return) y cómo se detecta contando constructores.',
    },
    {
      id: 'mover-al-devolver',
      compromiso:
        'El movimiento implícito al devolver variables locales y parámetros, y lo que simplificó P2266 en C++23.',
    },
    {
      id: 'solo-movibles',
      compromiso:
        'Tipos que se mueven y no se copian (unique_ptr, thread, fstream) y qué dicen sobre el recurso que guardan.',
    },
    {
      id: 'mover-en-rust',
      compromiso:
        'Mover en C++ frente a mover en Rust: en C++ el origen sigue vivo y su destructor se ejecuta, y en Rust el compilador impide volver a usarlo.',
    },
  ],
  prerrequisitos: ['categorias-de-valor', 'semantica-de-valor'],
  dialogaCon: ['propiedad-en-rust', 'arrays-vectores-y-listas', 'punteros-inteligentes', 'reenvio-perfecto'],
  hitos: ['ms-2002-move-semantics-rvalue-refs'],
  mitos: [12],
  laminas: ['lam-mover-un-vector'],
  instrumentos: ['ins-contador-de-copias-y-movimientos'],
  rayosx: ['rx-mover-son-tres-punteros', 'rx-elision-sin-temporal'],
  terminos: [
    'referencia-a-rvalue',
    'semantica-de-movimiento',
    'constructor-de-movimiento',
    'objeto-movido',
    'elision-de-copia',
    'optimizacion-del-valor-devuelto',
    'tipo-solo-movible',
  ],
  fuentes: [
    '07-paper-2002-hinnant-n1377-move-semantics',
    '07-paper-2006-n2027-rvalue-references',
    '07-paper-2016-smith-p0135r1-copy-elision',
    '07-paper-2022-odwyer-p2266r3-simpler-implicit-move',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: ['07-ref-2020-josuttis-cpp-move-semantics', '07-course-2026-stanford-cs106l-13'],
});

const punterosInteligentes = planificar({
  id: 'punteros-inteligentes',
  titulo: 'Punteros inteligentes',
  pregunta:
    'Una función recibe un `Particula*` y no sabes si debe liberarlo, si lo liberará otro o si el objeto ya no existe. ¿Cómo se escribe eso en el tipo, y cuánto cuesta en bytes y en instrucciones?',
  promesa:
    'Sabrás elegir entre unique_ptr, shared_ptr, weak_ptr y vistas que no poseen, explicar el bloque de control y lo que cuesta, romper ciclos de referencias y aplicar las reglas de propiedad de las Core Guidelines.',
  bloques: ['I'],
  temas: [
    {
      id: 'propiedad-en-el-tipo',
      compromiso:
        'Un puntero crudo no dice quién debe liberar el objeto. Un unique_ptr lo dice en el tipo, y el compilador impide copiarlo.',
    },
    {
      id: 'unique-ptr',
      compromiso:
        'unique_ptr: propiedad exclusiva y solo movible. Con el eliminador por defecto ocupa lo mismo que un puntero, y su código se compara instrucción a instrucción con new y delete escritos a mano con la misma seguridad ante excepciones.',
    },
    {
      id: 'eliminadores',
      compromiso:
        'Eliminadores propios (fclose, funciones de liberación de una biblioteca de C), cuánto añaden al tamaño y cómo lo evita la optimización de base vacía.',
    },
    {
      id: 'make-unique-y-make-shared',
      compromiso:
        'Para qué existen make_unique y make_shared (seguridad ante excepciones antes de C++17, una sola petición de memoria en el caso de make_shared) y cuándo no conviene usarlos.',
    },
    {
      id: 'shared-ptr',
      compromiso:
        'shared_ptr: propiedad compartida con un contador. Ocupa dos punteros, uno al objeto y otro al bloque de control.',
    },
    {
      id: 'bloque-de-control',
      compromiso:
        'El bloque de control en libstdc++: contador de propietarios, contador de observadores, eliminador y asignador de memoria, con su disposición medida con make_shared y sin él.',
    },
    {
      id: 'contador-atomico',
      compromiso:
        'Cada copia de un shared_ptr hace un incremento atómico: el coste medido, y por qué pasarlo por valor a todas las funciones sale caro.',
    },
    {
      id: 'weak-ptr',
      compromiso:
        'weak_ptr observa sin poseer: lock() devuelve un shared_ptr o nada, y el bloque de control sobrevive al objeto mientras quede algún observador.',
    },
    {
      id: 'ciclos',
      compromiso:
        'Dos objetos que se apuntan con shared_ptr no se liberan nunca. Con un weak_ptr en un sentido el ciclo se rompe, y un recolector de basura los habría recogido sin ayuda.',
    },
    {
      id: 'shared-from-this',
      compromiso:
        'enable_shared_from_this para obtener un shared_ptr a uno mismo, y el constructor de aliasing que comparte el bloque de control apuntando a otro objeto.',
    },
    {
      id: 'vistas-que-no-poseen',
      compromiso:
        'Lo que mira sin poseer: punteros crudos, referencias, std::string_view y std::span, y cómo quedan colgando cuando muere el dueño.',
    },
    {
      id: 'reglas-de-propiedad',
      compromiso:
        'Las reglas de gestión de recursos de las Core Guidelines (sección R), owner<T> y not_null de la biblioteca de apoyo, y los perfiles propuestos para comprobarlas.',
    },
    {
      id: 'cpp-del-siglo-21',
      compromiso:
        'Lo que propone Stroustrup en 2025 para un C++ sin fugas ni punteros colgantes, y qué parte se puede comprobar hoy con herramientas.',
    },
    {
      id: 'auto-ptr',
      compromiso:
        'auto_ptr (C++98) movía al copiar, por eso no se podía guardar en los contenedores estándar, y C++17 lo retiró.',
    },
  ],
  prerrequisitos: ['mover', 'raii'],
  dialogaCon: [
    'mutabilidad-interior',
    'recolectar-basura',
    'reciclar-memoria-compartida',
    'defensas-de-memoria',
  ],
  hitos: ['ms-2025-cpp-core-guidelines-modern-safety'],
  laminas: ['lam-bloque-de-control'],
  instrumentos: ['ins-contadores-de-shared-ptr'],
  rayosx: ['rx-unique-ptr-frente-a-delete'],
  terminos: [
    'puntero-inteligente',
    'propiedad-exclusiva',
    'propiedad-compartida',
    'bloque-de-control',
    'puntero-debil',
    'eliminador',
    'vista-sin-propiedad',
  ],
  fuentes: [
    '07-paper-2003-dimov-n1450-shared-weak-ptr',
    '07-paper-2005-hinnant-n1856-move-library',
    '07-guide-2026-isocpp-core-guidelines',
    '07-paper-2025-stroustrup-21st-century',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  hilos: ['particulas'],
});

const herenciaYDespacho = planificar({
  id: 'herencia-y-despacho',
  titulo: 'Herencia y funciones virtuales',
  pregunta:
    'Escribes animal.hablar() y en ejecución habla un perro. ¿Dónde está guardada esa decisión, cuánto cuesta tomarla y por qué la norma ni siquiera menciona la vtable?',
  promesa:
    'Sabrás diseñar jerarquías con funciones virtuales, override y final, distinguir despacho estático y dinámico, describir vptr y vtable como decisión de la ABI de Itanium y compararlos con la tabla de punteros a función que se escribe a mano en C.',
  bloques: ['I', 'G'],
  temas: [
    {
      id: 'subobjeto-base',
      compromiso:
        'Heredar mete un subobjeto de la base dentro del derivado: su posición en memoria, la conversión de puntero a derivado en puntero a base y el acceso público, protegido y privado.',
    },
    {
      id: 'ocultacion-de-nombres',
      compromiso:
        'Un nombre declarado en la derivada oculta todos los de la base que se llaman igual, aunque tengan otros parámetros, y using los recupera.',
    },
    {
      id: 'estatico-y-dinamico',
      compromiso:
        'Despacho estático (decide el compilador por el tipo declarado) y dinámico (decide el programa por el tipo del objeto en ejecución), con el mismo programa en las dos versiones.',
    },
    {
      id: 'funciones-virtuales',
      compromiso:
        'Lo que dice [class.virtual]: qué es sobrescribir, cuándo coinciden dos firmas, los tipos de retorno covariantes, y que la norma no impone ninguna implementación.',
    },
    {
      id: 'override-y-final',
      compromiso:
        'Los errores de firma que detecta override, y final como prohibición de sobrescribir que además ayuda al compilador a quitar la indirección.',
    },
    {
      id: 'clases-abstractas',
      compromiso:
        'Funciones virtuales puras, clases abstractas como interfaces, y por qué una función pura puede tener definición.',
    },
    {
      id: 'destructor-virtual',
      compromiso:
        'Borrar un objeto derivado a través de un puntero a la base sin destructor virtual es comportamiento indefinido, y en la práctica se salta el destructor de la derivada.',
    },
    {
      id: 'vptr-y-vtable',
      compromiso:
        'vptr y vtable en la ABI de Itanium: el puntero oculto al principio del objeto y la tabla con desplazamiento, puntero a type_info y punteros a funciones, vistos con -fdump-lang-class.',
    },
    {
      id: 'llamada-virtual',
      compromiso:
        'Una llamada virtual en x86-64: cargar el vptr, cargar la entrada de la tabla y llamar de forma indirecta, y lo que cuesta frente a una llamada directa, medido.',
    },
    {
      id: 'virtuales-en-el-constructor',
      compromiso:
        'Una función virtual llamada desde un constructor ejecuta la versión de la clase que se está construyendo, porque el vptr cambia a medida que avanza la construcción.',
    },
    {
      id: 'despacho-en-c',
      compromiso:
        'El mismo despacho escrito en C con una struct y una tabla de punteros a función, comparado byte a byte con la versión de C++ (escena del laboratorio 6).',
    },
    {
      id: 'sobrecargar-y-sobrescribir',
      compromiso:
        'Sobrecargar (mismo ámbito, se decide al compilar) y sobrescribir (en la jerarquía, se decide al ejecutar) con un ejemplo donde se mezclan los dos.',
    },
    {
      id: 'sustitucion-de-liskov',
      compromiso:
        'El principio de sustitución de Liskov y Wing (1994) como contrato de la herencia, y por qué un Cuadrado que hereda de Rectangulo lo incumple.',
    },
    {
      id: 'desvirtualizacion',
      compromiso:
        'Cuándo convierte el compilador una llamada virtual en directa (final, tipo conocido, análisis del programa entero con LTO), comprobado en el ensamblador.',
    },
  ],
  prerrequisitos: ['clases', 'datos-y-operaciones', 'punteros-inteligentes'],
  dialogaCon: [
    'herencia-multiple-y-rtti',
    'abi-y-ffi',
    'genericos-o-virtuales',
    'patrones-clasicos-de-comportamiento',
  ],
  laboratorios: ['lab06'],
  laminas: ['lam-objeto-con-vptr'],
  instrumentos: ['ins-coste-de-la-llamada-virtual'],
  rayosx: ['rx-llamada-virtual'],
  terminos: [
    'clase-base',
    'clase-derivada',
    'funcion-virtual',
    'sobrescritura',
    'despacho-dinamico',
    'despacho-estatico',
    'clase-abstracta',
    'vtable',
    'vptr',
    'desvirtualizacion',
  ],
  fuentes: [
    '07-spec-2026-eel-class-virtual',
    '06-2026-itanium-cxx-abi',
    '07-paper-2005-stroustrup-machine-model',
    '05-1994-liskov-wing-behavioral-notion-of-subtyping',
  ],
  lecturas: ['07-course-2011-mit-6096-lec07', '07-course-2014-mit-6s096-lec05'],
  hilos: ['mini-lenguaje'],
});

const herenciaMultipleYRtti = planificar({
  id: 'herencia-multiple-y-rtti',
  titulo: 'Herencia múltiple y tipos en ejecución',
  pregunta:
    'Conviertes un puntero a un objeto en un puntero a su segunda base y la dirección cambia. ¿Por qué, y cómo sabe dynamic_cast en ejecución si una conversión es válida?',
  promesa:
    'Sabrás dibujar en memoria objetos con herencia múltiple y virtual, explicar el ajuste de this y los thunks, describir type_info y el trabajo que hace dynamic_cast, y medir lo que cuesta cada mecanismo.',
  bloques: ['I'],
  temas: [
    {
      id: 'dos-bases',
      compromiso:
        'Un objeto con dos bases contiene dos subobjetos. Convertir a la segunda base suma un desplazamiento, y por eso static_cast acierta y reinterpret_cast no.',
    },
    {
      id: 'ajuste-de-this',
      compromiso:
        'Al llamar a una función virtual a través de la segunda base hay que corregir this, y la ABI de Itanium lo hace con un thunk que se ve en el ensamblador.',
    },
    {
      id: 'vtables-secundarias',
      compromiso:
        'La vtable primaria y las secundarias de una clase, el desplazamiento hasta el principio del objeto y el grupo de vtables que emite el compilador.',
    },
    {
      id: 'diamante',
      compromiso: 'El diamante sin herencia virtual: dos copias de la base común y nombres ambiguos.',
    },
    {
      id: 'herencia-virtual',
      compromiso:
        'Con herencia virtual hay una sola base compartida, su posición se guarda como desplazamiento en la vtable y la construye la clase más derivada.',
    },
    {
      id: 'vtt',
      compromiso:
        'La VTT y las vtables de construcción: para qué las necesita la ABI mientras se construye una jerarquía con bases virtuales.',
    },
    {
      id: 'typeid-y-type-info',
      compromiso:
        'typeid y std::type_info: qué guarda, el nombre decorado que devuelve name() en GCC y Clang, y cuándo se genera.',
    },
    {
      id: 'dynamic-cast',
      compromiso:
        'dynamic_cast hacia abajo y entre ramas: qué comprueba, cómo lo resuelve __dynamic_cast en la ABI de Itanium recorriendo la jerarquía, y por qué puede tardar.',
    },
    {
      id: 'dynamic-cast-con-primos',
      compromiso:
        'La propuesta de Gibbs y Stroustrup (2006) para un dynamic_cast de tiempo constante con números primos, y por qué las implementaciones no la adoptaron.',
    },
    {
      id: 'coste-de-cada-mecanismo',
      compromiso:
        'El coste de una llamada con ajuste, de dynamic_cast y de typeid según el informe técnico TR 18015 y medido en esta máquina.',
    },
    {
      id: 'sin-rtti',
      compromiso:
        'Compilar con -fno-rtti: qué deja de funcionar, por qué se hace en sistemas empotrados y videojuegos, y cómo se sustituye.',
    },
    {
      id: 'alternativas',
      compromiso:
        'Alternativas a la herencia múltiple: composición, interfaces sin datos, mixins con plantillas y variant con visit.',
    },
  ],
  prerrequisitos: ['herencia-y-despacho', 'conversiones'],
  dialogaCon: ['abi-y-ffi', 'archivos-objeto', 'objetos-en-java', 'rasgos-en-rust'],
  laboratorios: ['lab06'],
  laminas: ['lam-diamante-en-memoria'],
  instrumentos: ['ins-desplazamientos-de-subobjetos'],
  rayosx: ['rx-thunk-de-ajuste'],
  terminos: [
    'herencia-multiple',
    'herencia-virtual',
    'ajuste-de-this',
    'thunk-de-ajuste',
    'rtti',
    'type-info',
  ],
  fuentes: [
    '06-2026-itanium-cxx-abi',
    '07-paper-2006-gibbs-stroustrup-dynamic-cast',
    '07-spec-2006-iso-tr18015',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: ['07-ref-1996-lippman-inside-cpp-object-model'],
});

const deduccionConAuto = planificar({
  id: 'deduccion-con-auto',
  titulo: 'Lo que deducen auto y decltype',
  pregunta:
    'Con `int datos[3]`, `auto a = datos;` da un `int*` y `auto& b = datos;` da un `int(&)[3]`. ¿Qué reglas sigue `auto`, y por qué `decltype(x)` y `decltype((x))` no dan lo mismo?',
  promesa:
    'Sabrás predecir el tipo que deducen auto, auto&, auto&&, decltype, decltype(auto) y las ligaduras estructuradas, refutar que auto vuelva dinámico el tipado y comprobar cada deducción con static_assert.',
  bloques: ['J'],
  temas: [
    {
      id: 'auto-como-plantilla',
      compromiso:
        'auto deduce con las reglas de la deducción de argumentos de plantilla: auto x = e; equivale a llamar a template<class T> void f(T) con e.',
    },
    {
      id: 'auto-por-valor',
      compromiso:
        'auto por valor quita referencias y const de primer nivel y convierte arrays y funciones en punteros: con int datos[3], auto a = datos; da int*.',
    },
    {
      id: 'auto-con-referencias',
      compromiso:
        'auto&, const auto& y auto&&: qué se liga a qué en cada caso, y por qué auto&& es una referencia de reenvío.',
    },
    {
      id: 'auto-con-llaves',
      compromiso:
        'auto a = {1, 2} es std::initializer_list<int>, auto b{1} es int desde N3922 y auto c{1, 2} no compila.',
    },
    {
      id: 'auto-fija-una-vez',
      compromiso:
        'auto fija el tipo una sola vez al compilar (mito 11, primera parte), con el error exacto que da asignar después un valor de otro tipo.',
    },
    {
      id: 'cuatro-palabras-otra-vez',
      compromiso:
        'const, constexpr, consteval y constinit no son sinónimos (mito 11, segunda parte): un programa con las cuatro en el que cambiar una por otra rompe la compilación o el comportamiento.',
    },
    {
      id: 'decltype-de-un-nombre',
      compromiso:
        'decltype aplicado a un nombre sin paréntesis da el tipo con que se declaró, también para miembros: decltype(punto.x).',
    },
    {
      id: 'decltype-de-una-expresion',
      compromiso:
        'decltype aplicado a una expresión da T& si es lvalue, T&& si es xvalue y T si es prvalue. Por eso decltype((numero)) es int&, y decltype((punto.x)) es int const& si punto es const.',
    },
    {
      id: 'decltype-auto',
      compromiso:
        'decltype(auto) conserva el tipo y la categoría exactos de lo que se devuelve, y return (x); con decltype(auto) devuelve una referencia a una variable local.',
    },
    {
      id: 'deducir-el-retorno',
      compromiso:
        'La deducción del tipo de retorno (N3638, C++14): auto f(), varios return que deben coincidir, recursión, y cuándo es mejor escribir el tipo.',
    },
    {
      id: 'ligaduras-estructuradas',
      compromiso:
        'auto [a, b] = par; crea un objeto oculto y dos nombres que designan partes de él, con arrays, tuplas y struct, y lo que muestra el árbol de Clang.',
    },
    {
      id: 'auto-en-parametros',
      compromiso:
        'auto en un parámetro de función (C++20) o de lambda (C++14) declara una plantilla, y cada llamada con otro tipo genera otra función.',
    },
    {
      id: 'comprobar-deducciones',
      compromiso:
        'static_assert(std::is_same_v<decltype(x), T>) para comprobar cada deducción, y el truco de declarar una plantilla sin definirla para que el compilador escriba el tipo en el error.',
    },
    {
      id: 'auto-en-c23',
      compromiso:
        'El auto de C23, que deduce el tipo de una sola variable a partir de su inicializador, comparado con el de C++.',
    },
  ],
  prerrequisitos: ['categorias-de-valor', 'evaluar-al-compilar', 'inicializacion'],
  dialogaCon: ['deduccion-de-plantillas', 'inferencia-de-tipos', 'reenvio-perfecto'],
  hitos: ['ms-2007-decltype-auto-deduction-cpp11-14'],
  seccionesOrigen: [15, 17, 18],
  mitos: [11],
  laboratorios: ['lab05'],
  laminas: ['lam-auto-frente-a-decltype'],
  instrumentos: ['ins-tabla-de-deduccion'],
  rayosx: ['rx-ligadura-estructurada-oculta'],
  terminos: [
    'especificador-auto',
    'especificador-decltype',
    'decltype-auto',
    'ligadura-estructurada',
    'deduccion-del-tipo-de-retorno',
  ],
  fuentes: [
    '08-spec-2026-eel-dcl-spec-auto',
    '08-spec-2026-eel-dcl-type-decltype',
    '08-paper-2006-n1984-auto',
    '08-paper-2007-n2343-decltype',
    '08-paper-2013-merrill-n3638-return-deduction',
    '08-paper-2014-dennett-n3922-auto-braced-init',
  ],
  lecturas: ['07-ref-2014-meyers-effective-modern-cpp'],
});

const teoriaDeTipos = planificar({
  id: 'teoria-de-tipos',
  titulo: 'Lo que dice la teoría de tipos',
  pregunta:
    'Una función genérica que recibe un valor de cualquier tipo, sin poder mirar dentro de él, y devuelve otro del mismo tipo solo puede devolver el que recibió, si termina sin fallar. Y un vector<Perro> no sirve donde se pide un vector<Animal>. ¿De dónde salen estas reglas y qué garantiza de verdad un sistema de tipos?',
  promesa:
    'Sabrás clasificar cualquier forma de polimorfismo con la taxonomía de Cardelli y Wegner, explicar qué afirma un teorema de solidez y bajo qué supuestos, razonar sobre varianza, contar valores de tipos producto y suma, y comparar sin exagerar C++ con los tipos lineales, afines y dependientes.',
  bloques: ['J'],
  temas: [
    {
      id: 'taxonomia-de-cardelli-y-wegner',
      compromiso:
        'La taxonomía de Cardelli y Wegner (1985): polimorfismo universal (paramétrico y de inclusión) y ad hoc (sobrecarga y coerción), con un ejemplo en C++ de cada rama.',
    },
    {
      id: 'parametrico-segun-reynolds-y-milner',
      compromiso:
        'El polimorfismo paramétrico de Reynolds (1974) y Milner (1978): una función de tipo ∀T. T → T que no sabe nada de T solo puede devolver su argumento.',
    },
    {
      id: 'teoremas-gratis',
      compromiso:
        'Teoremas gratis (Wadler, 1989): lo que la firma de una función paramétrica demuestra sobre su comportamiento, y por qué una plantilla de C++ no lo garantiza (especialización, if constexpr).',
    },
    {
      id: 'clases-de-tipos',
      compromiso:
        'Las clases de tipos de Wadler y Blott (1989) como polimorfismo ad hoc con reglas, y su parentesco con los rasgos de Rust y los conceptos de C++.',
    },
    {
      id: 'existenciales',
      compromiso:
        'Los tipos existenciales de Mitchell y Plotkin (1988): un tipo abstracto oculta su representación, y esa es la teoría que hay debajo del borrado de tipos.',
    },
    {
      id: 'solidez',
      compromiso:
        'Qué afirma un teorema de solidez: el lema de Milner («los programas bien tipados no pueden ir mal») y la formulación de Wright y Felleisen (1994) en progreso y preservación.',
    },
    {
      id: 'cpp-y-la-solidez',
      compromiso:
        'Por qué C++ no es sólido en ese sentido (moldes, uniones, comportamiento indefinido) y qué consecuencias prácticas tiene para quien programa.',
    },
    {
      id: 'subtipado',
      compromiso:
        'Subtipado como sustituibilidad, la diferencia entre subtipado nominal y estructural, y el subtipado de comportamiento de Liskov y Wing (1994).',
    },
    {
      id: 'varianza',
      compromiso:
        'Covarianza, contravarianza e invarianza: por qué vector<Perro> no es un vector<Animal>, el ArrayStoreException de los arrays covariantes de Java y la varianza de los tipos función.',
    },
    {
      id: 'productos-y-sumas',
      compromiso:
        'Tipos producto (struct, tuple, pair) y suma (variant, optional, expected): cuántos valores tiene cada uno y cómo se usan para que solo existan estados válidos.',
    },
    {
      id: 'curry-howard',
      compromiso:
        'La correspondencia de Curry y Howard (formulada por Howard en 1969 y publicada en 1980): proposiciones como tipos y programas como demostraciones.',
    },
    {
      id: 'lineales-y-afines',
      compromiso:
        'Tipos lineales y afines desde la lógica lineal de Girard (1987): usar un valor exactamente una vez o como mucho una vez, su parecido con unique_ptr y con Rust, y lo que C++ no comprueba.',
    },
    {
      id: 'dependientes',
      compromiso:
        'Tipos que dependen de valores (Martin-Löf), la programación certificada de Chlipala, y la pequeña parte de esto que imitan las plantillas con parámetros que no son tipos.',
    },
    {
      id: 'efectos',
      compromiso: 'Los sistemas de efectos, y noexcept como la única anotación de efecto que tiene C++.',
    },
    {
      id: 'libros-de-teoria',
      compromiso:
        'Qué ofrece cada libro de teoría de la biblioteca (Pierce, Harper, Krishnamurthi, Girard, Milewski) y por qué capítulo empezarlo viniendo de C++.',
    },
  ],
  prerrequisitos: ['que-es-un-tipo', 'inferencia-de-tipos', 'herencia-y-despacho'],
  dialogaCon: ['semantica-formal', 'genericos-comparados', 'prestamos', 'conceptos'],
  hitos: [
    'ms-1974-reynolds-milner-parametric-polymorphism',
    'ms-1980-curry-howard-dependent-types',
    'ms-1985-cardelli-wegner-polymorphism-taxonomy',
    'ms-1989-wadler-blott-type-classes',
    'ms-2016-harper-pierce-formal-pl-foundations',
    'ms-2019-chlipala-cpdt-dependent-types-practice',
  ],
  hiperaristas: ['he-type-systems-generics-and-polymorphism'],
  laminas: ['lam-arbol-del-polimorfismo'],
  instrumentos: ['ins-contar-valores-de-un-tipo'],
  terminos: [
    'polimorfismo',
    'polimorfismo-de-inclusion',
    'coercion',
    'parametricidad',
    'solidez',
    'subtipado',
    'varianza',
    'tipo-producto',
    'tipo-suma',
    'tipo-existencial',
    'tipo-lineal',
    'tipo-afin',
    'tipo-dependiente',
    'correspondencia-de-curry-howard',
  ],
  fuentes: [
    '05-1985-cardelli-wegner-on-understanding-types-polymorphism',
    '08-paper-1996-cardelli-type-systems',
    '05-1974-reynolds-towards-a-theory-of-type-structure',
    '05-1983-reynolds-types-abstraction-parametric-polymorphism',
    '05-1978-milner-theory-of-type-polymorphism',
    '08-paper-1989-wadler-theorems-for-free',
    '05-1989-wadler-blott-how-to-make-adhoc-polymorphism-less-adhoc',
    '08-paper-1988-mitchell-plotkin-existential-types',
    '05-1994-liskov-wing-behavioral-notion-of-subtyping',
    '08-paper-1980-howard-formulae-as-types',
    '05-2015-wadler-propositions-as-types',
    '08-paper-1987-girard-linear-logic',
  ],
  lecturas: [
    '08-paper-1980-martin-lof-dependent-types',
    '08-book-1989-girard-proofs-and-types',
    '08-ref-1994-wright-felleisen-type-soundness',
    '08-ref-2002-pierce-tapl',
    '05-2016-harper-practical-foundations-programming-languages-abridged',
    '06-2023-krishnamurthi-plai-3ed-v3-2-5',
    '08-book-2019-chlipala-cpdt',
    '08-book-2019-milewski-ctfp',
  ],
});

const parametrizar = planificar({
  id: 'parametrizar',
  titulo: 'Parametrizar lo que estaba fijo',
  pregunta:
    'qsort de C ordena cualquier cosa, pero si le pasas la función de comparación equivocada nadie te avisa. ¿Cómo se escribe una sola vez una función para cualquier tipo sin perder esa comprobación?',
  promesa:
    'Sabrás escribir y leer plantillas de función, separar sus parámetros de plantilla de sus parámetros de función, explicar qué relaciones entre tipos conserva una firma genérica y `void*` no, y contar de dónde venían los genéricos (CLU, ML, Ada) cuando llegaron a C++.',
  bloques: ['J'],
  temas: [
    {
      id: 'tres-salidas-antiguas',
      compromiso:
        'El problema de escribir maximo para int, double y string, y las tres salidas que había antes de las plantillas: copiar el código, usar macros o pasar void*.',
    },
    {
      id: 'void-pierde-el-tipo',
      compromiso:
        'qsort con void*: una sola implementación que pierde el tipo, obliga a hacer moldes y no detecta errores, comparada con std::sort.',
    },
    {
      id: 'macros',
      compromiso:
        'Las macros como genéricos de texto: evalúan dos veces sus argumentos, no tienen tipo ni ámbito, y sus errores aparecen lejos de donde se escribieron.',
    },
    {
      id: 'plantilla-de-funcion',
      compromiso:
        'template<class T> T maximo(T a, T b) leída pieza a pieza, y qué es una plantilla de función: un patrón para fabricar funciones.',
    },
    {
      id: 'dos-listas-de-parametros',
      compromiso:
        'Los parámetros de plantilla se fijan al compilar y los de función al ejecutar. En maximo<double>(1, 2.5) el argumento de plantilla se escribe a mano.',
    },
    {
      id: 'class-y-typename',
      compromiso:
        'class T y typename T significan lo mismo en la lista de parámetros, y T puede ser int aunque la palabra sea class.',
    },
    {
      id: 'mismo-t-dos-veces',
      compromiso:
        'Usar T en dos parámetros exige que los dos argumentos tengan el mismo tipo: maximo(1, 2.5) no compila, y eso protege de mezclar tipos sin querer.',
    },
    {
      id: 'conservar-relaciones',
      compromiso:
        'Una firma genérica conserva relaciones entre tipos (lo que entra como T sale como T), cosa que void* no puede expresar. La firma, en cambio, no demuestra que se devuelva el mismo objeto.',
    },
    {
      id: 'requisitos-implicitos',
      compromiso:
        'maximo exige que T tenga < y se pueda copiar aunque la firma no lo diga, y el error aparece dentro de la plantilla al usarla con un tipo que no cumple.',
    },
    {
      id: 'genericos-antes-de-cpp',
      compromiso:
        'Los genéricos de CLU (1977) y de Ada, el polimorfismo de ML (Milner, 1978) y la propuesta de Stroustrup de 1988, que compara el camino de Smalltalk (tipado dinámico y herencia) con el de CLU (tipos como argumentos) y elige un tercero.',
    },
    {
      id: 'sin-uso-no-hay-codigo',
      compromiso:
        'Una plantilla no genera código hasta que se usa, así que un error en una plantilla que nadie usa puede pasar sin aviso.',
    },
    {
      id: 'programacion-generica',
      compromiso:
        'La programación genérica de Musser y Stepanov (1988): definir algoritmos sobre los requisitos que necesitan, sin atarlos a un tipo concreto.',
    },
  ],
  prerrequisitos: ['teoria-de-tipos', 'funciones'],
  dialogaCon: ['inferencia-de-tipos', 'objetos-y-abstraccion', 'genericos-en-java'],
  hitos: ['ms-1988-cpp-templates-stl'],
  seccionesOrigen: [19, 20, 21],
  laminas: ['lam-tres-salidas-antes-de-las-plantillas'],
  instrumentos: ['ins-qsort-frente-a-sort'],
  rayosx: ['rx-maximo-por-tipo'],
  terminos: [
    'generico',
    'plantilla',
    'plantilla-de-funcion',
    'parametro-de-plantilla',
    'argumento-de-plantilla',
    'programacion-generica',
  ],
  fuentes: [
    '08-paper-1988-stroustrup-parameterized-types',
    '08-paper-1988-musser-stepanov-generic-programming',
    '08-paper-1989-wadler-theorems-for-free',
    '08-spec-2026-eel-temp-param',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: [
    '08-ref-1977-liskov-abstraction-clu',
    '05-1992-liskov-hopl2-history-of-clu',
    '08-course-2011-mit-6096-lec09',
    '08-course-2026-stanford-cs106l-09',
  ],
});

const plantillasDeClase = planificar({
  id: 'plantillas-de-clase',
  titulo: 'Familias de tipos',
  pregunta:
    'std::vector no es un tipo y std::vector<int> sí. ¿Qué es entonces std::vector, y por qué Constante<3> y Constante<3u> son tipos distintos?',
  promesa:
    'Sabrás escribir plantillas de clase, de alias y de variable, usar parámetros que no son tipos (también auto y clases) y parámetros que son plantillas, y construir tipos producto y suma (optional, variant, expected) sabiendo cómo quedan en memoria.',
  bloques: ['J'],
  temas: [
    {
      id: 'familia-de-tipos',
      compromiso:
        'Una plantilla de clase produce un tipo distinto por cada lista de argumentos, sin relación de herencia entre ellos: vector<int> y vector<long> no se pueden asignar el uno al otro.',
    },
    {
      id: 'miembros',
      compromiso:
        'Miembros de una plantilla de clase: las funciones miembro solo se generan si se usan, cada instancia tiene sus propios miembros estáticos, y cómo se definen fuera de la clase.',
    },
    {
      id: 'tipos-anidados',
      compromiso:
        'Cómo se leen tipos compuestos de plantillas como vector<optional<int>> o map<string, vector<int>>, de dentro afuera.',
    },
    {
      id: 'plantillas-de-alias',
      compromiso:
        'Plantillas de alias como template<class T> using Vec = vector<T, MiAsignador<T>>, y por qué no se pueden especializar.',
    },
    {
      id: 'plantillas-de-variable',
      compromiso:
        'Plantillas de variable como template<class T> constexpr T pi = T(3.14159265358979L), y los rasgos _v de la biblioteca hechos así.',
    },
    {
      id: 'parametros-que-no-son-tipos',
      compromiso:
        'Parámetros que son valores (enteros, punteros, referencias, enumeraciones) y template<auto N>, con el que Constante<3> y Constante<3u> son dos tipos porque 3 y 3u tienen tipos distintos.',
    },
    {
      id: 'clases-como-parametros',
      compromiso:
        'Clases como parámetros de plantilla (P0732, C++20): qué es un tipo estructural y cómo se pasa una cadena literal como argumento de plantilla envolviéndola en una clase.',
    },
    {
      id: 'plantilla-de-plantilla',
      compromiso:
        'Parámetros que son plantillas (template<template<class> class C>) para dejar elegir el contenedor, y su incomodidad con los argumentos por defecto.',
    },
    {
      id: 'productos',
      compromiso:
        'struct, pair y tuple como tipos producto, y su disposición en memoria (tuple en libstdc++ guarda los elementos en orden inverso).',
    },
    {
      id: 'optional',
      compromiso:
        'std::optional<T> es un T más un indicador: su tamaño medido para varios T, y optional<T&> de C++26, que libstdc++ 15 aún no acepta.',
    },
    {
      id: 'variant',
      compromiso:
        'std::variant (P0088) como unión con discriminante: visit, el estado valueless_by_exception y cuánto ocupa.',
    },
    {
      id: 'expected',
      compromiso:
        'std::expected<T, E> (C++23) como suma de un valor y un error, con and_then y transform, como anticipo del capítulo sobre errores.',
    },
    {
      id: 'argumentos-por-defecto',
      compromiso:
        'Argumentos de plantilla por defecto, como el asignador de memoria de vector, y cómo aparecen escritos enteros en los mensajes de error.',
    },
  ],
  prerrequisitos: ['parametrizar', 'teoria-de-tipos'],
  dialogaCon: ['tipos-con-significado', 'errores-y-excepciones', 'evaluar-al-compilar', 'rasgos-en-rust'],
  seccionesOrigen: [22, 23],
  laminas: ['lam-variant-en-memoria'],
  instrumentos: ['ins-tamanos-de-sumas-y-productos'],
  rayosx: ['rx-visit-como-tabla'],
  terminos: [
    'plantilla-de-clase',
    'plantilla-de-alias',
    'plantilla-de-variable',
    'parametro-que-no-es-tipo',
    'parametro-plantilla-de-plantilla',
    'tipo-estructural',
    'union-discriminada',
  ],
  fuentes: [
    '08-spec-2026-eel-temp-param',
    '08-paper-2016-naumann-p0088r3-variant',
    '08-paper-2018-sutter-p0732r2-class-nttp',
    '08-spec-2026-eel-variant',
    '08-paper-2022-botet-p0323r12-std-expected',
  ],
  lecturas: ['08-course-2026-stanford-cs106l-08'],
  hilos: ['mini-lenguaje', 'particulas'],
});

const instanciacion = planificar({
  id: 'instanciacion',
  titulo: 'Qué ocurre al usar una plantilla',
  pregunta:
    'Llamas a maximo(1, 2) en diez archivos distintos. ¿Cuántas copias de maximo<int> acaban en el ejecutable, y por qué el error de una plantilla aparece donde la usas y no donde la escribiste?',
  promesa:
    'Sabrás explicar la instanciación implícita y explícita, la búsqueda en dos fases, la monomorfización y lo que cuesta en tiempo de compilación y en tamaño, cómo permite la ODR instancias repetidas en varias unidades de traducción, y medirlo con herramientas reales.',
  bloques: ['J'],
  temas: [
    {
      id: 'instanciar',
      compromiso:
        'Instanciar es que el compilador genere una definición concreta a partir de la plantilla. Ocurre al compilar y no ejecuta nada.',
    },
    {
      id: 'punto-de-instanciacion',
      compromiso:
        'Cuándo y dónde se genera cada función (instanciación implícita y punto de instanciación), y qué partes de una plantilla de clase se generan (solo las que se usan).',
    },
    {
      id: 'dos-fases',
      compromiso:
        'La búsqueda en dos fases: lo que no depende de T se comprueba al leer la plantilla, lo que depende de T al instanciarla, con un error de cada fase.',
    },
    {
      id: 'monomorfizacion',
      compromiso:
        'Monomorfización: una copia del código por cada combinación distinta de argumentos (no por cada llamada), contada con nm en el archivo objeto.',
    },
    {
      id: 'odr-y-plantillas',
      compromiso:
        'La misma instancia aparece en varias unidades de traducción como símbolo débil en una sección COMDAT, y el enlazador se queda con una sola.',
    },
    {
      id: 'instanciacion-explicita',
      compromiso:
        'template class X<int>; y extern template para generar una instancia una sola vez y no repetir el trabajo en cada unidad de traducción.',
    },
    {
      id: 'tamano-del-codigo',
      compromiso:
        'El crecimiento del ejecutable por las instancias, medido con size, y las técnicas para reducirlo (una base no genérica, borrar el tipo por dentro).',
    },
    {
      id: 'tiempo-de-compilacion',
      compromiso:
        'El tiempo de compilación de las plantillas medido con -ftime-report (GCC) y -ftime-trace (Clang), y por qué las cabeceras lo multiplican.',
    },
    {
      id: 'pila-de-instanciacion',
      compromiso:
        'Por qué los errores salen al instanciar (hasta conocer T no se sabe si falta un operador) y cómo se lee la pila de instanciación que imprime el compilador.',
    },
    {
      id: 'plantillas-y-modulos',
      compromiso:
        'Qué cambia cuando una plantilla se exporta desde un módulo de C++20 en lugar de incluirse desde una cabecera.',
    },
    {
      id: 'una-sola-copia-en-java',
      compromiso:
        'Java genera un solo código para todos los argumentos y comprueba la plantilla al definirla, como contraste que se desarrolla en el laboratorio 6 y en la comparativa.',
    },
    {
      id: 'nombres-de-instancias',
      compromiso:
        'Cómo se leen los nombres decorados de las instancias, como _Z6maximoIiET_S0_S0_, a mano y con c++filt.',
    },
  ],
  prerrequisitos: ['plantillas-de-clase', 'archivos-objeto', 'unidades-de-traduccion'],
  dialogaCon: ['enlazador', 'genericos-en-java', 'rasgos-en-rust', 'genericos-comparados'],
  hiperaristas: ['he-compilation-lowering-linking-and-abi'],
  seccionesOrigen: [24],
  laboratorios: ['lab06'],
  laminas: ['lam-de-plantilla-a-instancias'],
  instrumentos: ['ins-contador-de-instancias'],
  rayosx: ['rx-instancias-en-el-objeto'],
  terminos: [
    'instanciacion',
    'punto-de-instanciacion',
    'busqueda-en-dos-fases',
    'monomorfizacion',
    'instanciacion-explicita',
    'pila-de-instanciacion',
  ],
  fuentes: [
    '08-spec-2026-eel-temp-inst',
    '08-spec-2026-eel-temp-res',
    '06-2026-itanium-cxx-abi',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: ['08-ref-2017-vandevoorde-cpp-templates2'],
});

const deduccionDePlantillas = planificar({
  id: 'deduccion-de-plantillas',
  titulo: 'Cómo se deduce T',
  pregunta:
    'Llamas a una plantilla sin decir qué es T y el compilador lo adivina, salvo cuando no puede. ¿Qué hace exactamente, y cómo sabe que std::vector v{1, 2, 3} es un vector de int?',
  promesa:
    'Sabrás hacer a mano la deducción de argumentos de plantilla como encaje entre el tipo del parámetro y el del argumento, reconocer los contextos donde no se deduce nada, predecir los fallos y escribir guías de deducción para plantillas de clase.',
  bloques: ['J'],
  temas: [
    {
      id: 'encaje-de-patrones',
      compromiso:
        'La deducción compara el tipo del parámetro (P) con el del argumento (A) como un patrón: qué forma tiene P y qué trozo de A queda en el sitio de T.',
    },
    {
      id: 'ajustes-previos',
      compromiso:
        'Los ajustes antes de comparar: si P no es una referencia, los arrays y las funciones pasan a punteros y se quita el const de primer nivel de A.',
    },
    {
      id: 'formas-de-p',
      compromiso:
        'Las formas de P de las que se puede deducir (T, T*, T&, T const&, T[N], vector<T>, T (*)(U)) y combinaciones de ellas, con un ejemplo de cada una.',
    },
    {
      id: 'deducciones-que-chocan',
      compromiso:
        'Cuando T aparece en dos parámetros se deduce por separado en cada uno y los resultados deben coincidir. Por eso maximo(1, 2.5) falla aunque exista la conversión de int a double.',
    },
    {
      id: 'dos-auto',
      compromiso:
        'Dos parámetros declarados con auto son dos parámetros de plantilla independientes, y f(1, 2.5) compila.',
    },
    {
      id: 'contextos-no-deducidos',
      compromiso:
        'Dónde no se deduce nada (typename T::value_type, expresiones que contienen T, argumentos por defecto) y std::type_identity_t para impedir la deducción a propósito.',
    },
    {
      id: 'conversiones-despues',
      compromiso:
        'Las pocas conversiones que se aceptan entre el argumento y el parámetro deducido, y por qué nunca se usan conversiones definidas por el usuario.',
    },
    {
      id: 'paquetes-y-tamanos',
      compromiso: 'Cómo se deducen los paquetes de parámetros y el tamaño N de un parámetro T(&)[N].',
    },
    {
      id: 'ctad',
      compromiso:
        'La deducción de argumentos de plantillas de clase (P0091, C++17): std::vector numeros{1, 2, 3} y las guías que el compilador genera a partir de los constructores.',
    },
    {
      id: 'guias-de-deduccion',
      compromiso:
        'Guías de deducción escritas a mano, como template<class It> Pila(It, It) -> Pila<typename std::iterator_traits<It>::value_type>;, y cuándo hacen falta.',
    },
    {
      id: 'sorpresas-de-ctad',
      compromiso:
        'std::vector v{v2} hace una copia en lugar de un vector de vectores, y otras sorpresas que aconsejan escribir los argumentos.',
    },
    {
      id: 'ctad-en-cpp20',
      compromiso:
        'La deducción para agregados y para plantillas de alias que añadió C++20, y lo que aceptan hoy GCC 15.2 y Clang 21.',
    },
    {
      id: 'local-frente-a-global',
      compromiso:
        'La deducción de C++ mira una sola llamada, mientras que el algoritmo de Damas y Milner (1982) infiere los tipos de un programa entero.',
    },
  ],
  prerrequisitos: ['deduccion-con-auto', 'instanciacion'],
  dialogaCon: ['inferencia-de-tipos', 'reenvio-perfecto', 'genericos-comparados'],
  seccionesOrigen: [25, 43],
  laboratorios: ['lab05'],
  laminas: ['lam-p-encaja-con-a'],
  instrumentos: ['ins-deduccion-paso-a-paso'],
  rayosx: ['rx-guia-de-deduccion-implicita'],
  terminos: ['deduccion-de-argumentos-de-plantilla', 'contexto-no-deducido', 'ctad', 'guia-de-deduccion'],
  fuentes: [
    '08-spec-2026-eel-temp-deduct',
    '08-spec-2026-eel-temp-deduct-call',
    '08-paper-2016-spertus-p0091r3-ctad',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: ['08-paper-1982-damas-milner-principal-types'],
});

const reenvioPerfecto = planificar({
  id: 'reenvio-perfecto',
  titulo: 'Reenviar argumentos sin cambiarlos',
  pregunta:
    'Escribes una función que solo pasa sus argumentos a otra, y de pronto los temporales se copian en lugar de moverse. ¿Qué hace std::forward que no hiciera std::move, y cuándo no basta ninguno?',
  promesa:
    'Sabrás distinguir referencias a rvalue de referencias de reenvío, aplicar el colapso de referencias, escribir funciones que pasan sus argumentos sin cambiarles la categoría, y reconocer los casos en que el reenvío falla.',
  bloques: ['I', 'J'],
  temas: [
    {
      id: 'el-problema',
      compromiso:
        'Una función intermedia debe pasar cada argumento como le llegó (lvalue o rvalue, const o no), y ni T& ni const T& lo consiguen.',
    },
    {
      id: 'referencia-de-reenvio',
      compromiso:
        'T&& con T deducido de la llamada es una referencia de reenvío: con un lvalue de tipo int, T se deduce como int& (la regla especial de [temp.deduct.call]).',
    },
    {
      id: 'colapso',
      compromiso:
        'El colapso de referencias (& con & da &, & con && da &, && con & da &, && con && da &&) y dónde ocurre: plantillas, alias y decltype.',
    },
    {
      id: 'cuando-no-es-de-reenvio',
      compromiso:
        'T const&&, vector<T>&& y un T&& dentro de una plantilla de clase cuyo T ya está fijado son referencias a rvalue normales, mientras que auto&& sí es de reenvío.',
    },
    {
      id: 'std-forward',
      compromiso:
        'std::forward<T>(x) devuelve un rvalue solo si T no es una referencia a lvalue: su implementación de dos líneas y por qué necesita que le digas T.',
    },
    {
      id: 'forward-y-move',
      compromiso:
        'std::move convierte siempre y std::forward solo cuando el argumento original era un rvalue, y lo que se rompe si se usan al revés.',
    },
    {
      id: 'reenviar-paquetes',
      compromiso:
        'template<class... Args> f(Args&&... args) con std::forward<Args>(args)..., que es lo que hacen make_unique y emplace_back.',
    },
    {
      id: 'cuando-falla',
      compromiso:
        'Los casos en que falla el reenvío: listas entre llaves, 0 o NULL como puntero nulo, nombres de funciones sobrecargadas o de plantillas, campos de bits y miembros static const sin definición.',
    },
    {
      id: 'reenviar-dos-veces',
      compromiso:
        'Reenviar el mismo argumento dos veces puede moverlo dos veces, así que se reenvía solo en el último uso.',
    },
    {
      id: 'devolver-lo-reenviado',
      compromiso:
        'Devolver lo reenviado con decltype(auto) y el riesgo de devolver una referencia a un temporal que ya ha muerto.',
    },
    {
      id: 'el-objeto-tambien',
      compromiso:
        'Reenviar el propio objeto: calificadores de referencia en funciones miembro y, desde C++23, un parámetro de objeto explícito deducido como referencia de reenvío.',
    },
  ],
  prerrequisitos: ['deduccion-de-plantillas', 'mover'],
  dialogaCon: ['envoltorio-de-invocacion', 'paquetes-y-lambdas', 'de-cpp20-a-cpp23'],
  seccionesOrigen: [26, 27],
  laboratorios: ['lab05'],
  laminas: ['lam-colapso-de-referencias'],
  instrumentos: ['ins-colapsador-de-referencias'],
  rayosx: ['rx-forward-no-genera-codigo'],
  terminos: ['referencia-de-reenvio', 'colapso-de-referencias', 'reenvio-perfecto'],
  fuentes: ['07-spec-2026-eel-forward', '08-spec-2026-eel-temp-deduct-call', '07-spec-2026-eel-dcl-ref'],
  lecturas: ['07-ref-2014-meyers-effective-modern-cpp'],
});

const nombresDependientes = planificar({
  id: 'nombres-dependientes',
  titulo: 'Nombres que dependen',
  pregunta:
    'Dentro de una plantilla el compilador te exige escribir typename T::value_type, x.template get<0>() o this->tamano, y fuera de ella no. ¿Por qué, y cómo encuentra std::cout << x un operador que no está en ningún espacio de nombres que hayas abierto?',
  promesa:
    'Sabrás reconocer nombres dependientes, usar typename, template y this-> donde la norma los exige (y saber dónde C++20 dejó de exigirlos), y predecir qué función encuentra la búsqueda dependiente de argumentos.',
  bloques: ['J', 'C'],
  temas: [
    {
      id: 'que-es-dependiente',
      compromiso:
        'Un nombre o una expresión es dependiente cuando su significado depende de un parámetro de plantilla, y por eso el compilador no puede saber qué es hasta instanciar.',
    },
    {
      id: 'typename',
      compromiso:
        'typename delante de un nombre calificado dependiente dice que es un tipo. Sin él, T::value_type * p se lee como una multiplicación.',
    },
    {
      id: 'menos-typename-en-cpp20',
      compromiso:
        'Los sitios donde C++20 dejó de pedir typename (P0634) porque allí solo puede haber un tipo.',
    },
    {
      id: 'template-como-desambiguador',
      compromiso:
        '.template, ->template y ::template indican que lo que sigue es una plantilla, para que el < no se lea como comparación.',
    },
    {
      id: 'base-dependiente',
      compromiso:
        'Los miembros de una clase base que depende de T no se encuentran sin this-> o Base<T>::, porque esa base podría especializarse y no tenerlos.',
    },
    {
      id: 'busqueda-no-calificada',
      compromiso:
        'La búsqueda no calificada paso a paso: de dentro afuera por los ámbitos, la ocultación de nombres, y en qué se diferencia dentro de clases y de plantillas.',
    },
    {
      id: 'adl',
      compromiso:
        'La búsqueda dependiente de argumentos (ADL, o búsqueda de Koenig): los espacios de nombres asociados a los tipos de los argumentos, y por qué std::cout << x encuentra el operator<< de std.',
    },
    {
      id: 'adl-sorpresas',
      compromiso:
        'Llamadas que encuentran por ADL una función que nadie esperaba, y el patrón `using std::swap; swap(a, b);` para elegir a propósito.',
    },
    {
      id: 'objetos-de-personalizacion',
      compromiso:
        'Los objetos de punto de personalización de C++20 (std::ranges::begin, std::ranges::swap) como respuesta a los problemas de ADL.',
    },
    {
      id: 'definicion-e-instanciacion',
      compromiso:
        'Qué se busca en el contexto de la definición y qué en el de la instanciación, con un ejemplo cuyo resultado cambia según el orden de las declaraciones.',
    },
    {
      id: 'mensajes-de-error',
      compromiso:
        'Los mensajes reales de GCC 15.2 y Clang 21 cuando falta typename o template, y cómo traducirlos.',
    },
  ],
  prerrequisitos: ['instanciacion', 'simbolos-y-contexto'],
  dialogaCon: ['analisis-semantico', 'operadores', 'iteradores-y-rangos'],
  seccionesOrigen: [31],
  laminas: ['lam-donde-busca-el-compilador'],
  instrumentos: ['ins-conjunto-de-busqueda'],
  rayosx: ['rx-adl-elige-funcion'],
  terminos: [
    'nombre-dependiente',
    'busqueda-no-calificada',
    'busqueda-dependiente-de-argumentos',
    'objeto-de-punto-de-personalizacion',
  ],
  fuentes: [
    '08-spec-2026-eel-temp-res',
    '08-spec-2026-eel-temp-names',
    '08-paper-2018-ranns-p0634r3-down-with-typename',
  ],
  lecturas: ['08-ref-2017-vandevoorde-cpp-templates2'],
});

const especializarYSobrecargar = planificar({
  id: 'especializar-y-sobrecargar',
  titulo: 'Sobrecargar y especializar',
  pregunta:
    'Tienes diez funciones que se llaman igual y el compilador elige una sin dudar, o se niega diciendo que la llamada es ambigua. ¿Cómo elige? ¿Y por qué tu especialización de una plantilla de función no se llamó nunca?',
  promesa:
    'Sabrás hacer la resolución de sobrecarga completa (candidatas, viables, mejor viable por secuencias de conversión y desempates), el orden parcial entre plantillas, y elegir entre especialización completa, especialización parcial de clases y sobrecarga.',
  bloques: ['J', 'C'],
  temas: [
    {
      id: 'tres-pasos',
      compromiso:
        'La resolución de sobrecarga en tres pasos: reunir candidatas (búsqueda normal y ADL), quedarse con las viables y elegir la mejor.',
    },
    {
      id: 'clasificar-secuencias',
      compromiso:
        'Cómo se clasifican las secuencias de conversión implícita (exacta, promoción, conversión, definida por el usuario, elipsis) y las subreglas sobre calificadores y referencias.',
    },
    {
      id: 'mejor-viable',
      compromiso:
        'La mejor función viable es igual o mejor en todos los argumentos y mejor en alguno. Si hay empate, se prefiere la que no es plantilla, después la más especializada y después la más restringida.',
    },
    {
      id: 'ambiguedad',
      compromiso:
        'Cómo se produce una llamada ambigua y cómo se lee el diagnóstico con la lista de candidatas de GCC 15.2 y Clang 21.',
    },
    {
      id: 'plantillas-que-compiten',
      compromiso:
        'Las plantillas de función entran en la sobrecarga después de deducir sus argumentos y compiten como una función más.',
    },
    {
      id: 'orden-parcial',
      compromiso:
        'El orden parcial de plantillas de función: cuándo una es más especializada que otra y cómo lo decide el compilador probando con tipos inventados.',
    },
    {
      id: 'especializacion-completa',
      compromiso:
        'La especialización completa con template<> de plantillas de clase y de función, y dónde debe declararse.',
    },
    {
      id: 'especializacion-parcial',
      compromiso:
        'La especialización parcial de plantillas de clase (para T*, para pair<T, T>) y cómo se elige entre varias.',
    },
    {
      id: 'funciones-sin-especializacion-parcial',
      compromiso:
        'No existe especialización parcial de plantillas de función, y una especialización completa de función no participa en la sobrecarga: el ejemplo de f(T) y f(T*) en el que la especialización que parece elegida no se llama nunca.',
    },
    {
      id: 'que-hacer-en-su-lugar',
      compromiso:
        'Las alternativas: sobrecargar, delegar en una plantilla de clase que sí se especializa parcialmente, o usar if constexpr.',
    },
    {
      id: 'especializar-en-std',
      compromiso:
        'Qué se puede especializar dentro de std (std::hash, std::formatter) y qué es comportamiento indefinido.',
    },
    {
      id: 'tres-palabras-parecidas',
      compromiso:
        'Sobrecarga, especialización y sobrescritura: tres mecanismos de nombre parecido que actúan en momentos distintos, en un solo programa.',
    },
  ],
  prerrequisitos: ['nombres-dependientes', 'conversiones', 'deduccion-de-plantillas'],
  dialogaCon: ['operadores', 'traits-y-sfinae', 'subsuncion-de-restricciones'],
  seccionesOrigen: [33],
  laminas: ['lam-embudo-de-la-sobrecarga'],
  instrumentos: ['ins-resolutor-de-sobrecarga'],
  rayosx: ['rx-especializacion-elegida'],
  terminos: [
    'resolucion-de-sobrecarga',
    'funcion-viable',
    'secuencia-de-conversion-implicita',
    'orden-parcial-de-plantillas',
    'especializacion-explicita',
    'especializacion-parcial',
  ],
  fuentes: ['08-spec-2026-eel-temp-spec-partial', '07-spec-2023-wg21-cpp23-n4950', '07-spec-2026-eel-conv'],
  lecturas: ['08-ref-2017-vandevoorde-cpp-templates2'],
});

const traitsYSfinae = planificar({
  id: 'traits-y-sfinae',
  titulo: 'Programas que preguntan por tipos',
  pregunta:
    '¿Cómo puede tu código preguntar si un tipo es entero, si tiene un método size() o si se puede copiar, y compilar una cosa u otra según la respuesta?',
  promesa:
    'Sabrás usar y escribir rasgos de tipo, elegir ramas con if constexpr, leer y escribir SFINAE con enable_if y void_t, y explicar por qué la metaprogramación con plantillas resultó ser Turing-completa y qué se pagó por ello.',
  bloques: ['J'],
  temas: [
    {
      id: 'rasgo-de-tipo',
      compromiso:
        'Un rasgo de tipo es una plantilla que responde una pregunta sobre un tipo, como std::is_integral<T>::value, con las abreviaturas _v y _t.',
    },
    {
      id: 'escribir-un-rasgo',
      compromiso:
        'Escribir QuitarPuntero<T> con una especialización parcial, y el catálogo de <type_traits> en [meta.trans.other].',
    },
    {
      id: 'transformaciones',
      compromiso:
        'Rasgos que fabrican tipos (remove_reference, decay, conditional, common_type) y su uso para calcular el tipo de retorno de una función genérica.',
    },
    {
      id: 'if-constexpr',
      compromiso:
        'if constexpr (P0292, C++17): la rama descartada no se instancia, mientras que en un if normal las dos ramas deben compilar.',
    },
    {
      id: 'rama-descartada',
      compromiso:
        'Qué se comprueba en una rama descartada y qué no, y static_assert(false) dentro de una plantilla, que C++23 permitió (P2593).',
    },
    {
      id: 'sfinae',
      compromiso:
        'SFINAE: un fallo al sustituir los argumentos en la firma retira esa candidata sin dar error, y qué cuenta como contexto inmediato.',
    },
    {
      id: 'enable-if',
      compromiso:
        'std::enable_if_t en el tipo de retorno, en un parámetro de plantilla con valor por defecto o en un parámetro, y el error de redeclarar la misma plantilla dos veces.',
    },
    {
      id: 'deteccion',
      compromiso:
        'El idioma de detección con void_t y decltype para preguntar si una expresión es válida para un tipo.',
    },
    {
      id: 'despacho-por-etiquetas',
      compromiso:
        'El despacho por etiquetas con iterator_category, la técnica que usaba la STL antes de SFINAE y de los conceptos.',
    },
    {
      id: 'metaprogramacion',
      compromiso:
        'La metaprogramación con plantillas: el programa de Unruh (1994) que calculaba números primos y los escribía en los mensajes del compilador, los artículos de Veldhuizen (1995) y su esbozo de demostración (2003) de que las plantillas son Turing-completas.',
    },
    {
      id: 'evaluacion-parcial',
      compromiso:
        'Las plantillas vistas como evaluación parcial (Veldhuizen, 1999): el compilador ejecuta una parte del programa, idea que después recogió constexpr.',
    },
    {
      id: 'lo-que-costo',
      compromiso:
        'Lo que costó: tiempo de compilación y mensajes de error que señalan el interior de la biblioteca y no tu llamada, medidos con un ejemplo, y cómo los conceptos y constexpr sustituyen a la mayor parte.',
    },
  ],
  prerrequisitos: ['especializar-y-sobrecargar', 'evaluar-al-compilar'],
  dialogaCon: ['conceptos', 'reflexion', 'lo-que-hace-el-compilador'],
  hitos: ['ms-1995-veldhuizen-template-metaprogramming'],
  seccionesOrigen: [32, 34, 35],
  laminas: ['lam-sfinae-poda-candidatas'],
  instrumentos: ['ins-consultor-de-rasgos'],
  rayosx: ['rx-rama-descartada'],
  terminos: [
    'rasgo-de-tipo',
    'if-constexpr',
    'sfinae',
    'idioma-de-deteccion',
    'despacho-por-etiquetas',
    'metaprogramacion-con-plantillas',
  ],
  fuentes: [
    '08-spec-2026-eel-meta-trans-other',
    '08-paper-2016-sutter-p0292r2-if-constexpr',
    '08-paper-1995-veldhuizen-template-metaprograms',
    '08-paper-2003-veldhuizen-turing-complete',
    '08-spec-2026-eel-stmt-if',
  ],
  lecturas: ['08-ref-2001-alexandrescu-modern-cpp-design', '08-paper-1999-veldhuizen-partial-evaluation'],
});

const conceptos = planificar({
  id: 'conceptos',
  titulo: 'Conceptos',
  pregunta:
    'Pasas a std::sort los iteradores de una std::list y el error sale dentro de stl_algo.h, quejándose de un operator- que tú no has escrito. ¿Cómo se escriben en el código los requisitos de una plantilla, y qué no puede comprobar nunca un concepto?',
  promesa:
    'Sabrás escribir conceptos y cláusulas requires, leer los cuatro tipos de requisito de una expresión requires, usar los conceptos de la biblioteca, contar la historia de los conceptos de 2005 a 2020 y explicar por qué comprueban sintaxis y no leyes semánticas.',
  bloques: ['J'],
  temas: [
    {
      id: 'de-implicito-a-explicito',
      compromiso:
        'Los requisitos que exige el cuerpo de una plantilla hechos explícitos en un concepto, con el mismo error de uso mostrado con y sin él en GCC 15.2 y Clang 21.',
    },
    {
      id: 'sumable',
      compromiso:
        '`template<class T> concept Sumable = requires(T a, T b) { { a + b } -> std::same_as<T>; };` desmontado, y por qué `Sumable<short>` es falso (`short + short` da `int`).',
    },
    {
      id: 'clausula-y-expresion',
      compromiso:
        'La cláusula requires (tras la lista de parámetros o al final de la declaración) frente a la expresión requires, que produce un bool, y por qué existe requires requires.',
    },
    {
      id: 'cuatro-requisitos',
      compromiso:
        'Los cuatro tipos de requisito de una expresión requires: simple, de tipo, compuesto (con noexcept y restricción del tipo) y anidado.',
    },
    {
      id: 'requisito-que-no-comprueba',
      compromiso:
        'requires { sizeof(T) > 4; } se cumple siempre porque solo comprueba que la expresión se puede escribir. Para comprobar el valor hace falta el requisito anidado requires (sizeof(T) > 4).',
    },
    {
      id: 'cuatro-formas',
      compromiso:
        'Cuatro maneras de escribir la misma restricción: cláusula requires, concepto en lugar de class, auto restringido (P1141) y plantilla abreviada.',
    },
    {
      id: 'conceptos-de-la-biblioteca',
      compromiso:
        'Los conceptos de <concepts>, <iterator> y <ranges>: same_as, convertible_to, integral, regular, invocable, totally_ordered y los de iteradores y rangos.',
    },
    {
      id: 'sintaxis-y-semantica',
      compromiso:
        'Un concepto comprueba que las expresiones existen y no lo que hacen (mito 13): sort exige un orden débil estricto ([alg.sorting]) y ningún compilador lo comprueba.',
    },
    {
      id: 'axiomas-de-stepanov',
      compromiso:
        'Los requisitos semánticos de Elements of Programming (regularidad, axiomas, complejidad) y cómo los conceptos de C++ los documentan sin poder comprobarlos.',
    },
    {
      id: 'historia',
      compromiso:
        'La historia: el diseño de 2005 (N1758), ConceptGCC (Gregor, Järvi, Siek, Stroustrup, Dos Reis y Lumsdaine, 2006), los conceptos de C++0x retirados en 2009, la reunión de Palo Alto de 2011, Concepts Lite, la especificación técnica y la entrada en C++20.',
    },
    {
      id: 'conceptos-y-clases-de-tipos',
      compromiso:
        'Conceptos frente a clases de tipos de Haskell y rasgos de Rust: C++ comprueba al usar la plantilla, Haskell y Rust al definirla.',
    },
    {
      id: 'leer-diagnosticos',
      compromiso:
        'Cómo se lee un diagnóstico de restricción no satisfecha en GCC 15.2 y Clang 21: qué restricción falló, en qué requisito y con qué tipos.',
    },
    {
      id: 'disenar-con-conceptos',
      compromiso:
        'La programación genérica basada en conceptos que describe Stroustrup en 2025: empezar el diseño por los conceptos.',
    },
  ],
  prerrequisitos: ['traits-y-sfinae', 'parametrizar'],
  dialogaCon: ['teoria-de-tipos', 'rasgos-en-rust', 'contratos', 'contenedores-iteradores-y-algoritmos'],
  hitos: ['ms-2006-dos-reis-stroustrup-concepts-evolution'],
  seccionesOrigen: [28, 29, 30],
  mitos: [13],
  laboratorios: ['lab05'],
  laminas: ['lam-anatomia-de-un-concepto'],
  instrumentos: ['ins-comprobador-de-requisitos'],
  rayosx: ['rx-concepto-sin-coste'],
  terminos: [
    'concepto',
    'restriccion',
    'clausula-requires',
    'expresion-requires',
    'requisito-compuesto',
    'plantilla-abreviada',
    'requisito-semantico',
  ],
  fuentes: [
    '08-spec-2026-eel-expr-prim-req',
    '08-spec-2026-eel-alg-sorting',
    '08-paper-2005-n1758-concepts-design',
    '08-paper-2006-dos-reis-stroustrup-popl06',
    '08-paper-2017-stroustrup-p0557r1-good-concepts',
    '08-paper-2018-sutter-p1141r2-constrained-declarations',
    '08-book-2009-stepanov-elements-of-programming',
    '08-paper-2025-stroustrup-concept-based-gp',
    '07-spec-2023-wg21-cpp23-n4950',
    '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020',
  ],
  lecturas: ['08-paper-2006-gregor-jarvi-oopsla06', '08-ref-2014-stepanov-rose-fm2gp'],
});

const subsuncionDeRestricciones = planificar({
  id: 'subsuncion-de-restricciones',
  titulo: 'Qué restricción es más específica',
  pregunta:
    'Tienes una sobrecarga para std::integral y otra para std::signed_integral, y la llamada con un int elige la segunda. ¿Cómo lo decide el compilador, y por qué con dos restricciones escritas igual a veces dice que es ambigua?',
  promesa:
    'Sabrás normalizar restricciones en conjunciones y disyunciones de restricciones atómicas, decidir a mano si una subsume a otra, ordenar sobrecargas por sus restricciones y usar lo que añade C++26 sabiendo qué compila hoy.',
  bloques: ['J'],
  temas: [
    {
      id: 'restricciones-atomicas',
      compromiso:
        'Qué es una restricción atómica y cuándo dos son la misma: tienen que salir de la misma expresión en el mismo lugar del código, y no basta con que el texto coincida.',
    },
    {
      id: 'forma-normal',
      compromiso:
        'La forma normal de una restricción: se sustituyen los conceptos por sus definiciones, se separan las conjunciones y disyunciones, y lo que queda son átomos.',
    },
    {
      id: 'subsuncion',
      compromiso:
        'La regla de subsunción de [temp.constr.order] aplicada a mano a cinco pares de restricciones.',
    },
    {
      id: 'orden-por-restricciones',
      compromiso:
        'La sobrecarga más restringida gana cuando todo lo demás empata, y cuándo el resultado es una ambigüedad.',
    },
    {
      id: 'conjuncion-y-disyuncion',
      compromiso:
        'Los operadores && y || entre restricciones forman conjunciones y disyunciones que la subsunción descompone, y los paréntesis no cambian nada. Cualquier otra expresión, como std::conjunction_v<...>, queda como un solo átomo.',
    },
    {
      id: 'nombrar-conceptos',
      compromiso:
        '`requires std::is_integral_v<T>` en una sobrecarga y `requires (std::is_integral_v<T> && std::is_signed_v<T>)` en otra dan una llamada ambigua en GCC 15.2 y Clang 21, porque los dos `is_integral_v` son átomos distintos. Con conceptos con nombre gana la segunda.',
    },
    {
      id: 'negacion',
      compromiso:
        '!C<T> no se descompone: es un átomo distinto de C<T>, así que la subsunción no relaciona las dos, y eso obliga a pensar cómo se escriben sobrecargas que se excluyen.',
    },
    {
      id: 'miembros-restringidos',
      compromiso:
        'Restricciones en funciones miembro de plantillas de clase, y los miembros especiales condicionalmente triviales de C++20 que usan optional y variant.',
    },
    {
      id: 'conceptos-como-parametros',
      compromiso:
        'Conceptos y plantillas de variable como parámetros de plantilla (P2841, C++26): sintaxis, para qué sirven, y que ni GCC 15.2 ni Clang 21 los aceptan todavía.',
    },
    {
      id: 'restricciones-sobre-paquetes',
      compromiso:
        'Las restricciones de plegado de C++26: (C<Ts> && ...) como restricción que sí participa en la subsunción.',
    },
    {
      id: 'coste-de-comprobar',
      compromiso:
        'Cuánto cuesta comprobar restricciones: el compilador recuerda el resultado de cada satisfacción, y la medida del tiempo de compilación con muchas sobrecargas restringidas.',
    },
  ],
  prerrequisitos: ['conceptos', 'especializar-y-sobrecargar'],
  dialogaCon: ['teoria-de-tipos', 'cpp26'],
  seccionesOrigen: [45],
  laminas: ['lam-forma-normal'],
  instrumentos: ['ins-calculadora-de-subsuncion'],
  terminos: [
    'restriccion-atomica',
    'forma-normal-de-una-restriccion',
    'subsuncion',
    'restriccion-de-plegado',
  ],
  fuentes: [
    '08-spec-2026-eel-temp-constr',
    '08-paper-2017-sutton-p0734r0-concepts',
    '08-paper-2025-jabot-p2841r7-concept-template-params',
    '07-spec-2026-wg21-cpp26-n5050',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-spec-2026-gcc-cxx-status',
    '07-spec-2026-clang-cxx-status',
  ],
  lecturas: ['05-2020-stroustrup-hopl4-thriving-cpp-2006-2020'],
});

const paquetesYLambdas = planificar({
  id: 'paquetes-y-lambdas',
  titulo: 'Paquetes y lambdas',
  pregunta:
    '¿Cómo se escribe una función que acepte cualquier número de argumentos de cualquier tipo sin perder los tipos, y qué es exactamente una lambda cuando el compilador termina con ella?',
  promesa:
    'Sabrás escribir plantillas variádicas, expandir paquetes en cada sitio donde se permite, usar expresiones de plegado y la indexación de paquetes de C++26, y explicar una lambda como una clase con operator(): capturas, mutable, lambdas genéricas y con lista de parámetros de plantilla.',
  bloques: ['J'],
  temas: [
    {
      id: 'plantillas-variadicas',
      compromiso:
        'Plantillas variádicas (N2242, C++11): paquetes de parámetros de plantilla y de función, y sizeof...(Ts) para contarlos.',
    },
    {
      id: 'expansion',
      compromiso:
        'Una expansión es un patrón seguido de ...: dónde se permite (argumentos, inicializadores, bases, capturas) y cómo std::forward<Ts>(valores)... se convierte en una lista de llamadas.',
    },
    {
      id: 'recursion-o-plegado',
      compromiso:
        'Recorrer un paquete con recursión y un caso base (C++11) o con una expresión de plegado (C++17), con el mismo ejemplo de las dos maneras.',
    },
    {
      id: 'plegados',
      compromiso:
        'Las cuatro formas de plegado (unaria y binaria, por la izquierda y por la derecha), (0 + ... + valores) desmontado, y qué da un plegado de un paquete vacío.',
    },
    {
      id: 'indexacion-de-paquetes',
      compromiso:
        'La indexación de paquetes de C++26 (P2662): Ts...[0] y valores...[1], que ya compilan GCC 15.2 y Clang 21.',
    },
    {
      id: 'paquetes-en-ligaduras-estructuradas',
      compromiso: 'auto [...xs] = t; de C++26 (P1061), que Clang 21 acepta y GCC 15.2 rechaza.',
    },
    {
      id: 'lambda-es-una-clase',
      compromiso:
        'Una lambda crea un objeto de un tipo de clausura sin nombre con un operator(), y la misma lambda escrita a mano como clase.',
    },
    {
      id: 'capturas',
      compromiso:
        'Capturar por valor, por referencia, con inicializador ([x = std::move(v)]), this y *this, y las trampas de [=] y [&].',
    },
    {
      id: 'mutable-y-estado',
      compromiso:
        'mutable en una lambda, lambdas que guardan estado entre llamadas, y por qué una lambda sin capturas se convierte en puntero a función.',
    },
    {
      id: 'lambdas-genericas',
      compromiso:
        'Lambdas con auto en los parámetros (C++14) y con lista de parámetros de plantilla (P0428, C++20): []<class T>(T a, T b) y []<std::integral T>(T a, T b).',
    },
    {
      id: 'lambdas-recientes',
      compromiso:
        'Lambdas constexpr y consteval, en contextos no evaluados (C++20), estáticas (C++23) y recursivas gracias al parámetro de objeto explícito (C++23).',
    },
    {
      id: 'capturas-colgantes',
      compromiso:
        'Una lambda que captura por referencia y sobrevive a las variables capturadas, y qué detectan y qué no GCC 15.2, Clang 21 y AddressSanitizer.',
    },
    {
      id: 'tamano-de-una-lambda',
      compromiso:
        'Una lambda ocupa lo que sus capturas, medido con sizeof, y std::function es otra cosa con otro tamaño.',
    },
  ],
  prerrequisitos: ['reenvio-perfecto', 'clases'],
  dialogaCon: ['clausuras', 'envoltorio-de-invocacion', 'borrado-de-tipos', 'cpp26'],
  seccionesOrigen: [36, 37, 45],
  laminas: ['lam-lambda-por-dentro'],
  instrumentos: ['ins-expansor-de-paquetes'],
  rayosx: ['rx-lambda-como-clase'],
  terminos: [
    'plantilla-variadica',
    'paquete-de-parametros',
    'expansion-de-paquete',
    'expresion-de-plegado',
    'indexacion-de-paquetes',
    'expresion-lambda',
    'tipo-de-clausura',
    'captura',
  ],
  fuentes: [
    '08-paper-2007-n2242-variadic-templates',
    '08-paper-2014-sutton-n4295-fold-expressions',
    '08-spec-2026-eel-expr-prim-fold',
    '08-spec-2026-eel-dcl-type-pack-index',
    '08-paper-2023-jabot-p2662r3-pack-indexing',
    '08-spec-2026-eel-expr-prim-lambda',
    '08-paper-2017-dionne-p0428r2-template-lambdas',
  ],
  lecturas: ['08-course-2026-stanford-cs106l-10'],
  hilos: ['mini-lenguaje'],
});

const envoltorioDeInvocacion = planificar({
  id: 'envoltorio-de-invocacion',
  titulo: 'Un envoltorio que lo reúne todo',
  pregunta:
    '¿Qué hace falta para escribir una función que llame a cualquier cosa que se pueda llamar, con cualquier argumento, sin copias de más, sin perder noexcept y devolviendo exactamente lo que devolvió la llamada?',
  promesa:
    'Sabrás leer y escribir capa a capa el envoltorio invocar del §38 (plantilla variádica, requires, constexpr, decltype(auto), reenvío, noexcept condicional y std::invoke) y explicar las reglas de INVOKE, que tratan igual funciones, punteros a miembro y objetos función.',
  bloques: ['J', 'C'],
  temas: [
    {
      id: 'siete-capas',
      compromiso:
        'Las siete capas de invocar, añadidas una a una, cada una con el programa que falla sin ella.',
    },
    {
      id: 'que-se-puede-llamar',
      compromiso:
        'Qué se puede invocar en C++: funciones, punteros a función, objetos con operator(), lambdas, punteros a función miembro y punteros a dato miembro.',
    },
    {
      id: 'reglas-de-invoke',
      compromiso:
        'Las reglas de INVOKE en [func.require]: cómo se llama a un puntero a miembro con un objeto, una referencia, un puntero o un reference_wrapper.',
    },
    {
      id: 'std-invoke',
      compromiso:
        'std::invoke y std::invoke_r, y cómo permiten que los algoritmos de rangos acepten proyecciones como &Persona::edad.',
    },
    {
      id: 'noexcept-condicional',
      compromiso:
        'noexcept(std::is_nothrow_invocable_v<F, Args...>) para que el envoltorio prometa lo mismo que la llamada envuelta, comprobado con el operador noexcept.',
    },
    {
      id: 'devolver-exactamente',
      compromiso:
        'decltype(auto) en el retorno devuelve referencias como referencias y valores como valores, y también funciona cuando la llamada devuelve void.',
    },
    {
      id: 'restringir',
      compromiso:
        'requires std::invocable<F, Args...> lleva el error a la línea de la llamada en lugar de dejarlo dentro de la plantilla.',
    },
    {
      id: 'constexpr',
      compromiso:
        'constexpr en un envoltorio genérico: permite evaluarlo al compilar cuando la llamada envuelta lo permite.',
    },
    {
      id: 'rasgos-de-invocacion',
      compromiso: 'std::invoke_result_t y std::is_invocable como rasgos construidos sobre INVOKE.',
    },
    {
      id: 'donde-aparece',
      compromiso:
        'Dónde usa la biblioteca este mismo patrón: std::bind_front, std::apply, std::thread, std::async y los algoritmos de rangos.',
    },
    {
      id: 'coste-cero',
      compromiso:
        'Con optimización el envoltorio no deja rastro en el ensamblador: la llamada queda igual que si se hubiera escrito directamente.',
    },
  ],
  prerrequisitos: ['paquetes-y-lambdas', 'conceptos'],
  dialogaCon: ['funciones', 'borrado-de-tipos', 'iteradores-y-rangos'],
  seccionesOrigen: [38],
  laminas: ['lam-siete-capas-de-invocar'],
  rayosx: ['rx-invocar-desaparece'],
  terminos: ['invocable', 'regla-invoke', 'noexcept-condicional'],
  fuentes: ['07-spec-2023-wg21-cpp23-n4950', '07-spec-2026-eel-forward', '08-spec-2026-eel-meta-trans-other'],
});

const contenedoresIteradoresYAlgoritmos = planificar({
  id: 'contenedores-iteradores-y-algoritmos',
  titulo: 'Un algoritmo para cualquier contenedor',
  pregunta:
    '¿Cómo consiguió la STL que el mismo std::sort ordene un array de C, un vector y un deque sin herencia ni punteros a función, y por qué no ordena una std::list?',
  promesa:
    'Sabrás explicar el diseño de Stepanov (contenedores, iteradores y algoritmos), las categorías de iteradores y sus conceptos de C++20, qué garantiza cada algoritmo en complejidad, cómo funcionan los asignadores de memoria (también los polimórficos) y por qué conviene no escribir bucles a mano.',
  bloques: ['J'],
  temas: [
    {
      id: 'tres-piezas',
      compromiso:
        'Contenedores que guardan, algoritmos que calculan e iteradores que los conectan: con N algoritmos y M contenedores basta con N más M implementaciones en lugar de N por M.',
    },
    {
      id: 'iterador-y-puntero',
      compromiso:
        'El iterador generaliza el puntero: *, ++ y ==, y el rango semiabierto [begin, end) que hace natural el rango vacío.',
    },
    {
      id: 'categorias',
      compromiso:
        'Las categorías de iteradores (entrada, salida, avance, bidireccional, acceso aleatorio, contiguo) y la operación que añade cada una.',
    },
    {
      id: 'conceptos-de-iteradores',
      compromiso:
        'Los conceptos de iteradores de C++20 (`std::input_iterator`, `std::random_access_iterator`, `std::contiguous_iterator`) y por qué sustituyen a las etiquetas.',
    },
    {
      id: 'requisitos-de-cada-algoritmo',
      compromiso:
        'sort pide iteradores de acceso aleatorio y un orden débil estricto, list trae su propio sort, y lower_bound sobre una lista hace un recorrido lineal.',
    },
    {
      id: 'complejidad',
      compromiso:
        'La norma garantiza la complejidad de cada algoritmo y no su implementación: «O(N log N) comparaciones» en sort, y el introsort de libstdc++ leído en su código.',
    },
    {
      id: 'sin-bucles-crudos',
      compromiso:
        'La propuesta de Sean Parent en 2013 de sustituir bucles por algoritmos con nombre, con sus ejemplos de rotate y stable_partition.',
    },
    {
      id: 'invalidacion',
      compromiso:
        'Qué operaciones invalidan los iteradores de cada contenedor, con el vector que se realoja como caso más frecuente.',
    },
    {
      id: 'asignadores',
      compromiso:
        'std::allocator y allocator_traits, por qué el asignador de memoria forma parte del tipo del contenedor, y los asignadores de memoria polimórficos de std::pmr, que no cambian el tipo.',
    },
    {
      id: 'adaptadores-de-iteradores',
      compromiso:
        'back_inserter, reverse_iterator, move_iterator e istream_iterator como iteradores que cambian el significado de * y de ++.',
    },
    {
      id: 'historia-de-la-stl',
      compromiso:
        'De la programación genérica de Musser y Stepanov (1988) al informe técnico de Stepanov y Lee (1995) y a C++98.',
    },
    {
      id: 'algoritmos-paralelos',
      compromiso:
        'Las políticas de ejecución de C++17 (std::execution::par) en los algoritmos y lo que prometen, con el detalle en el volumen de rendimiento.',
    },
  ],
  prerrequisitos: ['conceptos', 'plantillas-de-clase'],
  dialogaCon: ['arrays-vectores-y-listas', 'ordenar', 'asignador-por-dentro', 'iteradores-y-rangos'],
  laminas: ['lam-jerarquia-de-iteradores'],
  instrumentos: ['ins-que-algoritmo-acepta'],
  rayosx: ['rx-iterador-es-un-puntero'],
  terminos: [
    'contenedor',
    'iterador',
    'categoria-de-iterador',
    'rango-semiabierto',
    'algoritmo-generico',
    'asignador-de-memoria-polimorfico',
  ],
  fuentes: [
    '08-paper-1988-musser-stepanov-generic-programming',
    '08-paper-1995-stepanov-lee-stl',
    '07-paper-2013-sean-parent-cpp-seasoning',
    '07-spec-2023-wg21-cpp23-n4950',
  ],
  lecturas: ['07-book-2003-eckel-thinking-in-cpp-vol2'],
});

const iteradoresYRangos = planificar({
  id: 'iteradores-y-rangos',
  titulo: 'Rangos y vistas',
  pregunta:
    'v | views::filter(par) | views::transform(cuadrado) no crea ningún vector intermedio. ¿Dónde está entonces el resultado, cuándo se calcula y qué pasa si v desaparece antes?',
  promesa:
    'Sabrás usar los rangos y las vistas de C++20 y C++23, leer y escribir tuberías con |, explicar cuándo se calcula cada elemento y lo que cuesta, y manejar centinelas, proyecciones, rangos prestados y ranges::to.',
  bloques: ['J'],
  temas: [
    {
      id: 'que-es-un-rango',
      compromiso:
        'Un rango es cualquier cosa con begin y end, y el concepto std::ranges::range lo expresa junto con sus refinamientos.',
    },
    {
      id: 'algoritmos-de-rangos',
      compromiso:
        'Los algoritmos de std::ranges reciben el rango entero y están restringidos con conceptos, y por eso ranges::sort sobre una std::list da un error que nombra la restricción incumplida y no un fallo dentro de la implementación.',
    },
    {
      id: 'proyecciones',
      compromiso:
        'Ordenar personas por edad con ranges::sort(v, {}, &Persona::edad) y qué hace el tercer argumento.',
    },
    {
      id: 'centinelas',
      compromiso:
        'Un final de tipo distinto del iterador para recorrer una cadena terminada en cero o una secuencia sin fin.',
    },
    {
      id: 'vistas',
      compromiso: 'Las vistas son rangos que no poseen sus elementos y se copian en tiempo constante.',
    },
    {
      id: 'tuberias',
      compromiso:
        'v | views::filter(p) | views::transform(f) desmontada: cada | construye un adaptador, y el tipo resultante escrito entero.',
    },
    {
      id: 'calculo-perezoso',
      compromiso:
        'Nada se calcula hasta que se recorre la vista, comprobado contando cuántas veces se llama a cada función de la tubería.',
    },
    {
      id: 'catalogo-de-vistas',
      compromiso:
        'iota, take, drop, split, join, zip, enumerate, chunk, slide, stride y cartesian_product (C++23), y concat (C++26), con lo que compila cada una hoy.',
    },
    {
      id: 'ranges-to',
      compromiso: 'ranges::to (C++23) para guardar el resultado de una vista en un contenedor.',
    },
    {
      id: 'rangos-prestados',
      compromiso:
        'Los rangos prestados y std::ranges::dangling: cómo evitan los algoritmos devolver un iterador a un temporal que ya ha muerto.',
    },
    {
      id: 'trampas-de-las-vistas',
      compromiso:
        'Vistas que apuntan a temporales, filter que guarda en caché su begin, y modificar el contenedor mientras se recorre la vista.',
    },
    {
      id: 'coste',
      compromiso:
        'Si una tubería de vistas genera el mismo código que el bucle escrito a mano, comprobado en el ensamblador y medido en tiempo.',
    },
    {
      id: 'historia-de-los-rangos',
      compromiso:
        'De range-v3 y la especificación técnica de rangos (ISO/IEC TS 21425:2017) a P0896, de Niebler, Carter y Di Bella, que entró en C++20.',
    },
  ],
  prerrequisitos: ['contenedores-iteradores-y-algoritmos', 'paquetes-y-lambdas'],
  dialogaCon: ['evaluacion-perezosa', 'dos-streams', 'genericos-comparados'],
  seccionesOrigen: [39],
  laminas: ['lam-tuberia-de-vistas'],
  instrumentos: ['ins-calculo-perezoso-paso-a-paso'],
  rayosx: ['rx-vista-contra-bucle'],
  terminos: ['rango', 'vista', 'adaptador-de-rango', 'centinela', 'proyeccion', 'rango-prestado'],
  fuentes: [
    '08-paper-2018-niebler-p0896r4-ranges',
    '08-spec-2026-eel-range-adaptors',
    '07-spec-2023-wg21-cpp23-n4950',
    '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020',
  ],
});

const genericosOVirtuales = planificar({
  id: 'genericos-o-virtuales',
  titulo: 'Genéricos frente a virtuales',
  pregunta:
    'Tu motor dibuja formas: puedes hacer una jerarquía con funciones virtuales o una plantilla que reciba cualquier forma. ¿Qué cambia en la memoria, en la velocidad y en el tamaño del ejecutable?',
  promesa:
    'Sabrás elegir entre polimorfismo al compilar y al ejecutar con criterios que se pueden medir, explicar por qué vector<Perro> no es un vector<Animal>, y aplicar el patrón de la plantilla recurrente (CRTP), la interfaz no virtual y las plantillas de expresiones.',
  bloques: ['J', 'I'],
  temas: [
    {
      id: 'dos-versiones',
      compromiso:
        'Animal y Perro resueltos con herencia y virtual y con una plantilla: qué cambia en el código fuente, en la memoria y en el ejecutable.',
    },
    {
      id: 'como-elegir',
      compromiso:
        'Los criterios para elegir: si el conjunto de tipos está abierto o cerrado, si hay que mezclar tipos en un mismo contenedor, el tamaño del código, la velocidad, el tiempo de compilación y la estabilidad de la ABI.',
    },
    {
      id: 'contenedores-invariantes',
      compromiso:
        'vector<Perro> no es un vector<Animal>: qué se rompería si lo fuera, y por qué un vector<Animal> además recortaría cada perro.',
    },
    {
      id: 'crtp',
      compromiso:
        'La plantilla curiosamente recurrente (Coplien, 1995): la base conoce el tipo derivado como parámetro y llama a sus funciones sin vtable.',
    },
    {
      id: 'crtp-con-deducing-this',
      compromiso:
        'El mismo CRTP reescrito con un parámetro de objeto explícito de C++23, sin plantilla en la base.',
    },
    {
      id: 'interfaz-no-virtual',
      compromiso:
        'La interfaz no virtual (Sutter, 2001): funciones públicas no virtuales que llaman a virtuales privadas para controlar precondiciones y orden.',
    },
    {
      id: 'plantillas-de-expresiones',
      compromiso:
        'Las plantillas de expresiones de Veldhuizen (1995): a + b + c sin vectores temporales, guardando la expresión como un tipo, que es un pequeño lenguaje dentro de C++.',
    },
    {
      id: 'mixins',
      compromiso:
        'Mixins con plantillas (una clase que hereda de su parámetro) frente a la herencia múltiple.',
    },
    {
      id: 'tercer-camino-variant',
      compromiso:
        'variant y visit como tercera opción: conjunto cerrado de tipos, sin herencia, con despacho por tabla.',
    },
    {
      id: 'medir-las-tres',
      compromiso:
        'Las tres versiones (virtual, plantilla, variant) medidas en tamaño y en tiempo con la metodología del volumen de rendimiento.',
    },
    {
      id: 'catalogo-de-idiomas',
      compromiso:
        'El catálogo de More C++ Idioms y en qué capítulo del libro se cuenta cada idioma que no está aquí.',
    },
    {
      id: 'arbol-del-mini-lenguaje',
      compromiso:
        'El árbol de sintaxis del mini-lenguaje con nodos virtuales y con variant, comparados en código, memoria y velocidad.',
    },
  ],
  prerrequisitos: ['herencia-y-despacho', 'instanciacion', 'teoria-de-tipos'],
  dialogaCon: ['idiomas-de-cpp-y-rust', 'patrones-clasicos-de-estructura', 'borrado-de-tipos', 'medir'],
  hitos: ['ms-2000-cpp-idioms-pimpl-nvi-scopeguard-erasure'],
  hiperaristas: ['he-design-patterns-across-every-domain'],
  seccionesOrigen: [40],
  laboratorios: ['lab06'],
  laminas: ['lam-estatico-frente-a-dinamico'],
  instrumentos: ['ins-tres-polimorfismos-medidos'],
  rayosx: ['rx-crtp-sin-vtable'],
  terminos: [
    'polimorfismo-estatico',
    'polimorfismo-dinamico',
    'crtp',
    'interfaz-no-virtual',
    'plantilla-de-expresiones',
    'mixin',
  ],
  fuentes: [
    '08-paper-1995-veldhuizen-expression-templates',
    '07-paper-2001-sutter-virtuality-nvi',
    '07-book-2016-wikibooks-more-cpp-idioms',
    '07-paper-2021-azman-revzin-p0847r7-deducing-this',
  ],
  lecturas: ['08-ref-1995-coplien-crtp'],
  hilos: ['mini-lenguaje'],
});

const borradoDeTipos = planificar({
  id: 'borrado-de-tipos',
  titulo: 'Borrar el tipo',
  pregunta:
    'std::function<int(int)> guarda una lambda, un puntero a función o un objeto enorme, y con libstdc++ siempre ocupa 32 bytes. ¿Dónde mete lo que no cabe, y cómo se consigue polimorfismo en ejecución sin que tus tipos hereden de nada?',
  promesa:
    'Sabrás construir a mano el borrado de tipos con la técnica de concepto y modelo (Henney, Parent), explicar std::function y sus parientes con sus costes y su búfer interno, aplicar PImpl como cortafuegos de compilación y conocer std::indirect y std::polymorphic de C++26.',
  bloques: ['J', 'I'],
  temas: [
    {
      id: 'que-se-borra',
      compromiso:
        'Lo que desaparece al borrar el tipo (el tipo concreto) y lo que queda (un conjunto de operaciones), como en un tipo existencial.',
    },
    {
      id: 'any',
      compromiso: 'El any de Henney (2000), que guarda cualquier valor copiable, y std::any de C++17.',
    },
    {
      id: 'concepto-y-modelo',
      compromiso:
        'La técnica de Sean Parent: una interfaz interna (el concepto), una plantilla que la implementa para cada tipo (el modelo) y un envoltorio con semántica de valor, con el código completo y su dibujo en memoria.',
    },
    {
      id: 'herencia-por-dentro',
      compromiso:
        'Por qué Parent dice que la herencia es «la clase base del mal»: los tipos del usuario no heredan de nada y la herencia queda escondida dentro del envoltorio.',
    },
    {
      id: 'std-function',
      compromiso:
        'std::function en libstdc++: ocupa 32 bytes, guarda los objetos pequeños dentro y pide memoria para los grandes, medido contando llamadas a operator new.',
    },
    {
      id: 'familia-de-function',
      compromiso:
        'move_only_function (C++23), copyable_function y function_ref (C++26): qué resuelve cada una y que libstdc++ 15 todavía no trae las dos de C++26.',
    },
    {
      id: 'bufer-interno',
      compromiso:
        'La optimización del búfer pequeño: a partir de qué tamaño de lambda empieza a pedir memoria std::function, medido.',
    },
    {
      id: 'tablas-a-mano',
      compromiso:
        'El mismo borrado con una tabla de punteros a función escrita a mano, como en C, en lugar de funciones virtuales, y lo que cuesta cada versión.',
    },
    {
      id: 'pimpl',
      compromiso:
        'PImpl como cortafuegos de compilación: un puntero a la implementación para que cambiarla no obligue a recompilar a los clientes ni rompa la ABI, en sus versiones de 1997, rápida y con unique_ptr (GotW 24, 28, 100 y 101).',
    },
    {
      id: 'indirect-y-polymorphic',
      compromiso:
        'std::indirect y std::polymorphic (P3019, C++26) y su antecedente polymorphic_value (P0201): objetos en memoria dinámica que se copian como valores. libstdc++ 15 aún no los incluye.',
    },
    {
      id: 'lo-que-cuesta',
      compromiso:
        'Lo que cuesta borrar el tipo: una indirección por llamada y quizá una petición de memoria por objeto, comparado con una llamada virtual.',
    },
    {
      id: 'dos-borrados',
      compromiso:
        'El borrado de tipos de C++ y el borrado de los genéricos de Java comparten nombre en inglés y no son lo mismo: aquí un envoltorio esconde el tipo concreto detrás de una tabla de funciones que se consulta al ejecutar, y allí el compilador quita los argumentos de tipo del código que genera y pone moldes en su lugar.',
    },
  ],
  prerrequisitos: ['genericos-o-virtuales', 'semantica-de-valor', 'punteros-inteligentes'],
  dialogaCon: ['genericos-en-java', 'rasgos-en-rust', 'teoria-de-tipos', 'abi-y-ffi'],
  hitos: ['ms-2013-sean-parent-value-polymorphism'],
  laboratorios: ['lab06'],
  laminas: ['lam-concepto-y-modelo'],
  instrumentos: ['ins-memoria-que-pide-function'],
  rayosx: ['rx-llamada-a-traves-de-function'],
  terminos: ['borrado-de-tipos', 'optimizacion-de-bufer-pequeno', 'pimpl', 'cortafuegos-de-compilacion'],
  fuentes: [
    '08-paper-2000-henney-valued-conversions',
    '07-paper-2017-sean-parent-runtime-polymorphism',
    '08-paper-1988-mitchell-plotkin-existential-types',
    '07-paper-1998-sutter-compilation-firewalls-pimpl',
    '07-paper-2025-coe-parent-p3019r14',
    '07-paper-2022-coe-p0201r6-polymorphic-value',
  ],
  lecturas: [
    '07-guide-1997-sutter-gotw024',
    '07-guide-1998-sutter-gotw028',
    '07-guide-2011-sutter-gotw100',
    '07-guide-2011-sutter-gotw101',
    '07-paper-2013-sean-parent-cpp-seasoning',
  ],
});

const genericosComparados = planificar({
  id: 'genericos-comparados',
  titulo: 'Genéricos en otros lenguajes',
  pregunta:
    'Escribes la misma pila genérica en C++, Java, Rust, TypeScript y Python. ¿Por qué ocupa distinta memoria, genera distinto código y detecta distintos errores en cada uno?',
  promesa:
    'Sabrás comparar las maneras de implementar genéricos (monomorfización, borrado con conversiones y métodos puente, reificación en .NET, diccionarios en Go, objetos de rasgo en Rust, comprobación que desaparece al compilar en TypeScript, anotaciones en Python) por su representación, su comprobación y su coste.',
  bloques: ['J'],
  temas: [
    {
      id: 'mismo-programa',
      compromiso:
        'La misma pila genérica y la misma función maximo escritas en C, C++, Java, Rust, TypeScript y Python.',
    },
    {
      id: 'ejes',
      compromiso:
        'Los ejes de la comparación: cuándo se comprueba (al definir o al usar), qué se genera (una copia del código o varias), cómo se guardan los valores (en línea o en cajas) y qué queda del tipo en ejecución.',
    },
    {
      id: 'cpp',
      compromiso:
        'C++: plantillas monomorfizadas, comprobadas al instanciar (o al definir la interfaz, con conceptos), sin cajas y con una copia del código por instancia.',
    },
    {
      id: 'java',
      compromiso:
        'Java desde GJ (1998): los argumentos de tipo se borran a Object, el compilador inserta moldes y métodos puente, los primitivos viajan en cajas y la plantilla se comprueba al definirla.',
    },
    {
      id: 'dotnet',
      compromiso:
        'C# y .NET (Kennedy y Syme, 2001): genéricos que existen en ejecución, con código compartido para tipos referencia y especializado para tipos valor.',
    },
    {
      id: 'rust',
      compromiso:
        'Rust: monomorfización con rasgos comprobados al definir, y dyn Trait con un puntero gordo (dato más vtable) para el despacho dinámico.',
    },
    {
      id: 'go',
      compromiso:
        'Go según Featherweight Go (Griesemer, Wadler y otros, 2020): un modelo formal de los genéricos de Go y su traducción por monomorfización, que el artículo demuestra correcta.',
    },
    {
      id: 'typescript',
      compromiso:
        'TypeScript: genéricos estructurales que desaparecen al compilar a JavaScript, y la diferencia entre unknown, any y un parámetro de tipo.',
    },
    {
      id: 'python',
      compromiso:
        'Python: anotaciones genéricas que el intérprete no comprueba, el modelo de datos en el que los nombres apuntan a objetos y el tipado de pato.',
    },
    {
      id: 'tabla-final',
      compromiso:
        'La tabla final con representación en memoria, momento de comprobación, coste y errores detectados, respaldada por los programas de los seis lenguajes.',
    },
    {
      id: 'mito-14',
      compromiso:
        'Los genéricos no se implementan igual en todos los lenguajes (mito 14): tres contraejemplos medidos.',
    },
    {
      id: 'quien-copio-a-quien',
      compromiso:
        'Qué ha tomado cada lenguaje de los demás (conceptos y rasgos, borrado y reificación) y en qué fechas.',
    },
  ],
  prerrequisitos: ['borrado-de-tipos', 'instanciacion', 'conceptos'],
  dialogaCon: ['genericos-en-java', 'rasgos-en-rust', 'objetos-en-java', 'pyobject', 'mapa-de-lenguajes'],
  hiperaristas: ['he-type-systems-generics-and-polymorphism'],
  seccionesOrigen: [41],
  mitos: [14],
  laboratorios: ['lab06'],
  laminas: ['lam-cuatro-genericos-en-memoria'],
  instrumentos: ['ins-tabla-de-genericos'],
  rayosx: ['rx-pila-generica-comparada'],
  terminos: ['generico-reificado', 'tipado-de-pato'],
  fuentes: [
    '08-paper-1998-bracha-odersky-wadler-gj',
    '08-paper-2001-kennedy-syme-clr-generics',
    '08-spec-2025-oracle-jls25-ch4',
    '08-guide-2026-rust-book-ch10-generics',
    '08-guide-2026-typescript-handbook-generics',
    '08-guide-2026-python-datamodel',
  ],
  lecturas: ['08-paper-2020-griesemer-wadler-featherweight-go'],
});

const erroresYExcepciones = planificar({
  id: 'errores-y-excepciones',
  titulo: 'Cuando algo sale mal',
  pregunta:
    'Una función no puede hacer su trabajo. ¿Devuelve un código, lanza una excepción o devuelve un std::expected? ¿Y qué cuesta de verdad cada opción cuando no falla nada y cuando falla?',
  promesa:
    'Sabrás elegir entre códigos de error, excepciones y tipos resultado con criterios medibles, explicar cómo desenrolla la pila la ABI de Itanium en dos fases con tablas y rutina de personalidad, medir el coste de lanzar y escribir código que sigue siendo correcto cuando se lanza algo.',
  bloques: ['I', 'G'],
  temas: [
    {
      id: 'tres-maneras',
      compromiso:
        'Las tres maneras de comunicar un fallo (código de retorno, excepción y tipo resultado) aplicadas a la misma función de leer un archivo de configuración.',
    },
    {
      id: 'codigos-y-errno',
      compromiso:
        'Los códigos de error de C y errno (una por hilo), el código que se olvida comprobar y [[nodiscard]] como ayuda.',
    },
    {
      id: 'throw-try-catch',
      compromiso:
        'throw, try y catch: qué se copia al lanzar, por qué se captura por referencia (por valor se recorta), throw; para relanzar y std::exception_ptr para llevar una excepción a otro hilo.',
    },
    {
      id: 'jerarquia-estandar',
      compromiso:
        'La jerarquía de std::exception (logic_error, runtime_error, bad_alloc y las demás) y cuándo conviene derivar de ella.',
    },
    {
      id: 'dos-fases',
      compromiso:
        'El desenrollado en dos fases de la ABI de Itanium: primero se busca un manejador sin tocar la pila y después se limpian los marcos hasta llegar a él.',
    },
    {
      id: 'tablas-y-personalidad',
      compromiso:
        'Las tablas que lo hacen posible (.eh_frame, .gcc_except_table) y la rutina de personalidad __gxx_personality_v0, vistas con readelf y objdump en un programa pequeño.',
    },
    {
      id: 'coste-cero',
      compromiso:
        'El modelo de «coste cero»: el camino sin excepciones no ejecuta instrucciones extra, lanzar y capturar cuesta cientos de nanosegundos (unos 750 con un solo marco en la máquina de pruebas) y las tablas aumentan el tamaño del ejecutable, todo medido.',
    },
    {
      id: 'noexcept',
      compromiso:
        'noexcept como promesa comprobada en ejecución: si sale una excepción se llama a std::terminate, y cómo lo usan los contenedores para decidir entre mover y copiar.',
    },
    {
      id: 'expected',
      compromiso:
        'std::expected<T, E> (P0323, C++23) con and_then, transform y or_else, y su parecido con el Result de Rust.',
    },
    {
      id: 'error-code',
      compromiso:
        'std::error_code y std::system_error: categorías de error y cómo pasan los errores del sistema operativo a C++.',
    },
    {
      id: 'sin-excepciones',
      compromiso:
        'Compilar con -fno-exceptions: qué hace entonces la biblioteca estándar, por qué es habitual en sistemas empotrados y en videojuegos, y qué pierde el código.',
    },
    {
      id: 'historia',
      compromiso:
        'El diseño de Koenig y Stroustrup (1989): terminar en lugar de reanudar, lanzar objetos de cualquier tipo, y las razones que dieron para elegir así.',
    },
    {
      id: 'elegir',
      compromiso:
        'Cuándo conviene cada mecanismo según la frecuencia del fallo, quién debe tratarlo y las restricciones del sistema, con ejemplos del volumen de sistemas y de la GPU, donde no hay excepciones.',
    },
  ],
  prerrequisitos: ['raii', 'plantillas-de-clase'],
  dialogaCon: ['llamadas-y-pila', 'archivos-objeto', 'contratos', 'patrones-empotrados'],
  hitos: ['ms-1989-koenig-stroustrup-cpp-exceptions'],
  hiperaristas: ['he-embedded-freestanding-and-real-time'],
  laminas: ['lam-dos-fases-del-desenrollado'],
  instrumentos: ['ins-coste-de-lanzar'],
  rayosx: ['rx-tablas-de-excepciones'],
  terminos: [
    'excepcion',
    'manejo-de-excepciones',
    'codigo-de-error',
    'tipo-resultado',
    'rutina-de-personalidad',
    'tabla-de-excepciones',
  ],
  fuentes: [
    '07-paper-1989-koenig-stroustrup-exceptions',
    '06-2026-itanium-cxx-abi',
    '08-paper-2022-botet-p0323r12-std-expected',
    '07-spec-2026-eel-except-spec',
    '07-spec-2006-iso-tr18015',
  ],
  lecturas: ['08-course-2011-mit-6096-lec10'],
  hilos: ['mini-lenguaje'],
});

const contratos = planificar({
  id: 'contratos',
  titulo: 'Contratos',
  pregunta:
    'Escribes pre(x > 0) en la declaración de una función. ¿Quién comprueba eso, cuándo, qué ocurre si falla, y por qué tu compilador de hoy todavía no lo acepta?',
  promesa:
    'Sabrás escribir precondiciones, postcondiciones y aserciones con la sintaxis de C++26, explicar las cuatro semánticas de evaluación y el manejador de violaciones, saber qué no garantizan los contratos y comprobar qué acepta hoy cada compilador.',
  bloques: ['I', 'J'],
  temas: [
    {
      id: 'que-es-un-contrato',
      compromiso:
        'Un contrato son las condiciones que deben cumplirse al llamar a una función (precondición) y al volver de ella (postcondición), y la parte que el tipo no puede expresar.',
    },
    {
      id: 'assert-de-c',
      compromiso:
        'assert de C como primera herramienta: una macro que desaparece con NDEBUG, y los problemas que eso trae.',
    },
    {
      id: 'sintaxis',
      compromiso:
        'pre(x > 0), post(r: r > 0) y la sentencia contract_assert(...) de P2900, desmontados símbolo a símbolo.',
    },
    {
      id: 'semanticas-de-evaluacion',
      compromiso:
        'Las cuatro semánticas de evaluación (`ignore`, `observe`, `enforce` y `quick-enforce`), qué hace cada una cuando el predicado es falso y que la elige la implementación al compilar.',
    },
    {
      id: 'manejador-de-violaciones',
      compromiso:
        'El manejador de violaciones y el objeto std::contracts::contract_violation que recibe, y qué puede hacer el programa en él.',
    },
    {
      id: 'predicados-con-efectos',
      compromiso:
        'Un predicado puede evaluarse ninguna, una o varias veces, así que no debe tener efectos. Los nombres que usa dentro del predicado se tratan como const.',
    },
    {
      id: 'virtuales',
      compromiso:
        'P2900R14 declara mal formada una función virtual con pre o post, y deja ese caso para una extensión futura.',
    },
    {
      id: 'historia',
      compromiso:
        'Los contratos que estuvieron en el borrador de C++20 y salieron antes de publicarse, el grupo de estudio SG21 y la propuesta P2900 que entró en C++26.',
    },
    {
      id: 'estado-en-compiladores',
      compromiso:
        'Qué acepta hoy cada compilador: GCC 15.2 con -fcontracts solo la sintaxis antigua de atributos ([[pre: x > 0]]) y no la de P2900, y Clang 21 ninguna de las dos.',
    },
    {
      id: 'lo-que-no-hacen',
      compromiso:
        'Lo que los contratos no hacen: no demuestran nada al compilar, no convierten int en «entero positivo» como haría un tipo dependiente y no sustituyen a los conceptos, que solo miran la sintaxis.',
    },
    {
      id: 'otros-lenguajes',
      compromiso:
        'Los contratos de Eiffel y D, que P2900 cita como precedentes, comparados con el diseño de C++26.',
    },
  ],
  prerrequisitos: ['errores-y-excepciones', 'funciones'],
  dialogaCon: ['semantica-formal', 'conceptos', 'cpp26', 'pruebas-que-buscan'],
  seccionesOrigen: [45],
  laminas: ['lam-donde-viven-los-contratos'],
  instrumentos: ['ins-semanticas-de-evaluacion'],
  terminos: ['contrato', 'asercion-de-contrato', 'semantica-de-evaluacion', 'manejador-de-violaciones'],
  fuentes: [
    '08-paper-2025-berne-p2900r14-contracts',
    '08-spec-2026-eel-dcl-contract-func',
    '07-spec-2026-wg21-cpp26-n5050',
    '07-spec-2026-gcc-cxx-status',
  ],
  lecturas: ['05-2020-stroustrup-hopl4-thriving-cpp-2006-2020'],
});

const corutinasEnCpp = planificar({
  id: 'corutinas-en-cpp',
  titulo: 'Corutinas en C++',
  pregunta:
    'Una función con co_yield se detiene a mitad y luego continúa donde estaba, aunque su marco de pila ya no existe. ¿Dónde guarda sus variables mientras tanto, y quién decide cuándo sigue?',
  promesa:
    'Sabrás leer y escribir corutinas de C++20 de principio a fin (tipo promesa, coroutine_handle, esperables, transferencia simétrica), explicar en qué las transforma el compilador y dónde vive su marco, y evitar las referencias que quedan colgando entre suspensiones.',
  bloques: ['I', 'J'],
  temas: [
    {
      id: 'que-la-hace-corutina',
      compromiso:
        'Una función es corutina si su cuerpo contiene co_await, co_yield o co_return. La firma no cambia y el que llama no lo nota.',
    },
    {
      id: 'sin-pila-propia',
      compromiso:
        'Las corutinas de C++ no tienen pila propia: solo pueden suspenderse en su propio cuerpo, y sus variables viven en un marco que por defecto está en memoria dinámica.',
    },
    {
      id: 'transformacion',
      compromiso:
        'El código que la norma describe para el cuerpo de una corutina ([dcl.fct.def.coroutine]) y la máquina de estados que genera el compilador, vistos en el código intermedio.',
    },
    {
      id: 'tipo-promesa',
      compromiso:
        'El tipo promesa y sus funciones (get_return_object, initial_suspend, final_suspend, return_value o return_void, yield_value y unhandled_exception), escritas una a una para un generador.',
    },
    {
      id: 'coroutine-handle',
      compromiso:
        'std::coroutine_handle: resume, destroy, done y promise, y quién es responsable de destruir el marco.',
    },
    {
      id: 'esperables',
      compromiso:
        'El protocolo de los esperables (await_ready, await_suspend y await_resume), y suspend_always y suspend_never como los dos más simples.',
    },
    {
      id: 'transferencia-simetrica',
      compromiso:
        'Cuando await_suspend devuelve otra corutina, se salta a ella sin hacer crecer la pila, y así se evita el desbordamiento en cadenas largas.',
    },
    {
      id: 'marco-en-memoria',
      compromiso:
        'Dónde se pide la memoria del marco (operator new de la promesa), cuánto ocupa y cuándo el compilador lo coloca en la pila del que llama, medido contando las peticiones de memoria.',
    },
    {
      id: 'referencias-colgantes',
      compromiso:
        'Los parámetros se copian al marco, pero las referencias no: una corutina que recibe un const std::string& y se suspende puede usar después un objeto destruido.',
    },
    {
      id: 'std-generator',
      compromiso:
        'std::generator de C++23, que ya funciona en GCC 15.2 y Clang 21, comparado con el generador escrito a mano.',
    },
    {
      id: 'tareas-asincronas',
      compromiso:
        'Corutinas para código asíncrono: un tipo tarea mínimo y por qué la biblioteca estándar no trajo uno hasta std::execution en C++26.',
    },
    {
      id: 'excepciones',
      compromiso:
        'Qué pasa con una excepción dentro de una corutina: unhandled_exception y cómo se entrega al que espera el resultado.',
    },
    {
      id: 'otros-lenguajes',
      compromiso:
        'Las corutinas de C++ frente a los generadores de Python, el async de Rust (que también genera máquinas de estados) y las corutinas con pila propia.',
    },
  ],
  prerrequisitos: ['paquetes-y-lambdas', 'errores-y-excepciones', 'llamadas-y-pila'],
  dialogaCon: ['corutinas', 'futuros-y-pin', 'cpp26', 'evaluacion-perezosa'],
  laminas: ['lam-marco-de-corutina'],
  instrumentos: ['ins-estados-de-una-corutina'],
  rayosx: ['rx-corutina-como-maquina-de-estados'],
  terminos: [
    'corutina',
    'marco-de-corutina',
    'tipo-promesa',
    'esperable',
    'punto-de-suspension',
    'transferencia-simetrica',
  ],
  fuentes: [
    '07-spec-2023-wg21-cpp23-n4950',
    '07-book-2026-brokken-cpp-annotations',
    '07-spec-2020-wg21-cpp20-n4861',
  ],
  lecturas: ['08-ref-2021-fertig-programming-cpp20'],
  hilos: ['mini-lenguaje'],
});

const deCpp20ACpp23 = planificar({
  id: 'de-cpp20-a-cpp23',
  titulo: 'Lo que trajeron C++20 y C++23',
  pregunta:
    'Compilas con -std=c++23 sin errores. ¿Qué parte de C++20 y C++23 puedes usar de verdad con GCC 15.2 y Clang 21, y qué cambia en la manera de escribir C++ cada novedad?',
  promesa:
    'Sabrás situar cada novedad de C++11 a C++23 en el mecanismo que amplía, usar el parámetro de objeto explícito, los módulos (también import std) y la biblioteca de C++23, y comprobar con macros de prueba y con los dos compiladores qué está disponible.',
  bloques: ['I', 'J'],
  temas: [
    {
      id: 'mapa-de-ediciones',
      compromiso:
        'La tabla del §42 completada: qué añadió cada edición de C++11 a C++26 y qué mecanismo anterior amplía cada novedad.',
    },
    {
      id: 'cuatro-grandes',
      compromiso:
        'Las cuatro grandes novedades de C++20 (conceptos, rangos, corutinas y módulos) y en qué capítulo se cuenta cada una.',
    },
    {
      id: 'modulos',
      compromiso:
        'Módulos: export module, import, particiones, y qué cambia frente a las cabeceras en tiempo de compilación y en la regla de una definición.',
    },
    {
      id: 'import-std',
      compromiso:
        'import std; de C++23 en la práctica: con GCC 15.2 funciona tras compilar bits/std.cc con -fmodules, y Clang 21 con libstdc++ responde «module std not found».',
    },
    {
      id: 'resto-de-cpp20',
      compromiso:
        'El resto de C++20 que se usa a diario: <=>, inicializadores designados, std::span, std::format, std::jthread, std::source_location, using enum y [[likely]].',
    },
    {
      id: 'parametro-de-objeto-explicito',
      compromiso:
        'El parámetro de objeto explícito de C++23 (P0847): void incrementar(this Contador& self), una sola función en lugar de cuatro sobrecargas por calificadores, lambdas recursivas y CRTP sin plantilla en la base.',
    },
    {
      id: 'restricciones-del-parametro',
      compromiso:
        'Lo que no se puede combinar con un parámetro de objeto explícito (calificadores cv o de referencia detrás, virtual, static) y cómo cambia la llamada a través de un puntero a función miembro.',
    },
    {
      id: 'lenguaje-de-cpp23',
      compromiso:
        'El resto del lenguaje de C++23: if consteval, operator() y operator[] estáticos, operator[] con varios índices, auto(x), [[assume]] y el movimiento implícito simplificado.',
    },
    {
      id: 'biblioteca-de-cpp23',
      compromiso:
        'La biblioteca de C++23 comprobada en los dos compiladores: std::expected, std::print, std::generator, std::flat_map, ranges::to y las vistas nuevas funcionan. <mdspan> y std::start_lifetime_as no están en libstdc++ 15, y <stacktrace> necesita enlazar con -lstdc++exp.',
    },
    {
      id: 'macros-de-prueba',
      compromiso:
        'Las macros de prueba de rasgos (__cpp_concepts, __cpp_lib_expected) para escribir código que se adapta a lo que hay, con los valores reales de GCC 15.2 y Clang 21.',
    },
    {
      id: 'tablas-de-soporte',
      compromiso:
        'Cómo leer las tablas de soporte de GCC, Clang y cppreference, y por qué la biblioteca estándar que se enlaza importa tanto como el compilador.',
    },
  ],
  prerrequisitos: ['corutinas-en-cpp', 'iteradores-y-rangos', 'conceptos'],
  dialogaCon: ['unidades-de-traduccion', 'historia-de-cpp', 'genericos-o-virtuales'],
  hitos: ['ms-2020-cpp20-concepts-ranges-bitcast', 'ms-2023-cpp23-iso-14882-2024'],
  seccionesOrigen: [42, 44],
  laboratorios: ['lab05'],
  laminas: ['lam-mapa-de-ediciones'],
  rayosx: ['rx-objeto-explicito-en-la-llamada'],
  terminos: ['parametro-explicito-de-objeto'],
  fuentes: [
    '07-paper-2021-azman-revzin-p0847r7-deducing-this',
    '07-spec-2020-wg21-cpp20-n4861',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-spec-2026-cppreference-compiler-support',
  ],
  lecturas: ['07-ref-2022-stroustrup-tour-cpp3', '08-ref-2021-fertig-programming-cpp20'],
});

const cpp26 = planificar({
  id: 'cpp26',
  titulo: 'Lo que trae C++26',
  pregunta:
    'C++26 ya tiene texto casi definitivo. ¿Qué parte puedes compilar hoy con GCC 15.2 y Clang 21, qué parte está en el borrador pero no en los compiladores, y qué entró y luego salió?',
  promesa:
    'Sabrás distinguir norma, borrador, propuesta e implementación para cada novedad de C++26, explicar el comportamiento erróneo y la biblioteca endurecida, leer N5050 sin perderte y comprobar con un programa por novedad qué acepta cada compilador.',
  bloques: ['I', 'J'],
  temas: [
    {
      id: 'estado-normativo',
      compromiso:
        'Qué es N5050 (el borrador que se somete a votación final), qué falta para que sea ISO/IEC 14882 y cómo se cita un párrafo de un borrador.',
    },
    {
      id: 'novedades-que-ya-compilan',
      compromiso:
        'Las novedades del lenguaje que ya aceptan los dos compiladores: indexación de paquetes, la variable _, mensajes propios en static_assert, = delete con motivo, ligaduras estructuradas como condición, placement new constexpr, friend variádico y #embed, que Clang 21 acepta en C++ solo como extensión, con un aviso y sin definir __cpp_pp_embed.',
    },
    {
      id: 'comportamiento-erroneo',
      compromiso:
        'El comportamiento erróneo (P2795): leer una variable automática sin inicializar deja de ser comportamiento indefinido, y [[indeterminate]] para pedir lo contrario, que GCC 15.2 y Clang 21 aceptan pero ignoran con un aviso.',
    },
    {
      id: 'biblioteca-endurecida',
      compromiso:
        'La implementación endurecida de N5050 (§4.1.1): precondiciones de la biblioteca que se comprueban en ejecución, y lo que ya hace libstdc++ con _GLIBCXX_ASSERTIONS.',
    },
    {
      id: 'seguridad-de-memoria',
      compromiso:
        'Lo que C++26 hace por la seguridad de memoria (comportamiento erróneo, biblioteca endurecida, contratos) y lo que no entra en esta edición.',
    },
    {
      id: 'std-execution',
      compromiso:
        'std::execution (P2300): emisores, receptores y planificadores como modelo de asincronía, con un ejemplo leído, y que libstdc++ 15 todavía no lo incluye.',
    },
    {
      id: 'biblioteca-nueva',
      compromiso:
        'La biblioteca nueva de C++26 (inplace_vector, function_ref, indirect, polymorphic, hive, simd, optional<T&>, <debugging>, hazard pointers, RCU, text_encoding, aritmética saturada) con el estado medido de cada pieza.',
    },
    {
      id: 'lo-que-salio',
      compromiso:
        'La reubicación trivial (P2786): P2996R13 añadió sus rasgos porque estaba en el borrador, N5050 ya no la contiene, Clang 21 acepta trivially_relocatable_if_eligible y GCC 15.2 no.',
    },
    {
      id: 'matriz-de-estado',
      compromiso:
        'La matriz completa novedad por novedad con su documento, su estado normativo, el resultado en GCC 15.2 y Clang 21 y el valor de su macro de prueba.',
    },
    {
      id: 'leer-n5050',
      compromiso:
        'Cómo se lee N5050: nombres estables entre corchetes, el anexo C ([diff.cpp23]) con los cambios que pueden romper código de C++23, y el informe del editor N5051.',
    },
    {
      id: 'hacia-cpp29',
      compromiso:
        'Lo que queda para C++29: el borrador de trabajo nuevo y propuestas como la inyección de código (P3294), presentadas como propuestas y no como norma.',
    },
  ],
  prerrequisitos: ['de-cpp20-a-cpp23', 'contratos'],
  dialogaCon: ['defensas-de-memoria', 'comportamiento-indefinido', 'historia-de-c', 'reflexion'],
  hitos: ['ms-2026-cpp26-dis-reflection-contracts'],
  hiperaristas: ['he-provenance-aliasing-and-memory-safety', 'he-c-and-cpp-evolution-1972-2026'],
  seccionesOrigen: [45],
  laminas: ['lam-cpp26-por-estado'],
  instrumentos: ['ins-estado-de-cpp-en-compiladores'],
  rayosx: ['rx-comportamiento-erroneo'],
  terminos: ['comportamiento-erroneo', 'implementacion-endurecida', 'reubicacion-trivial'],
  fuentes: [
    '07-spec-2026-wg21-cpp26-n5050',
    '07-spec-2026-wg21-n5051-editors-report',
    '07-paper-2024-koppe-p2795r5-erroneous-behavior',
    '08-paper-2023-jabot-p2169r4-placeholder',
    '08-paper-2024-revzin-p2573r2-delete-reason',
    '08-paper-2023-jabot-p2741r3-static-assert-msg',
    '08-paper-2024-dominiak-p2300r10-std-execution',
    '07-spec-2026-gcc-cxx-status',
    '07-spec-2026-clang-cxx-status',
    '07-spec-2026-cppreference-compiler-support',
  ],
  lecturas: ['08-paper-2023-jabot-p2662r3-pack-indexing'],
});

const reflexion = planificar({
  id: 'reflexion',
  titulo: 'Reflexión estática',
  pregunta:
    '¿Puede un programa de C++ recorrer los miembros de su propia struct para imprimirlos o convertir un enum en su nombre sin escribir una tabla a mano? ¿Cómo, y por qué todavía no puedes compilarlo?',
  promesa:
    'Sabrás leer código con reflexión de C++26 (el operador `^^`, los empalmes `[: :]`, las metafunciones de `<meta>`, `template for`, `define_aggregate` y las anotaciones), explicar por qué todo ocurre al compilar y qué compiladores experimentales lo implementan, y escribir los ejemplos clásicos sabiendo que GCC 15.2 y Clang 21 aún no los aceptan.',
  bloques: ['J'],
  temas: [
    {
      id: 'que-es-reflexionar',
      compromiso:
        'Reflexión es que el programa trate sus propias declaraciones como datos: en C++26 ocurre al compilar y no deja nada en ejecución, a diferencia de la reflexión de Java.',
    },
    {
      id: 'operador-de-reflexion',
      compromiso:
        '^^int, ^^Particula o ^^std producen un valor de tipo std::meta::info, opaco y que solo existe durante la evaluación constante.',
    },
    {
      id: 'empalmes',
      compromiso:
        '[: r :] vuelve a convertir una reflexión en código (un tipo, una expresión o un miembro), y el ejemplo del §45 using Entero = [:reflejo:]; leído paso a paso.',
    },
    {
      id: 'metafunciones',
      compromiso:
        'Las funciones consteval de <meta> (members_of, nonstatic_data_members_of, identifier_of, type_of, substitute) y lo que devuelve cada una.',
    },
    {
      id: 'enum-a-cadena',
      compromiso:
        'El ejemplo de enum_to_string de P2996 (§3.6) desmontado: recorre los enumeradores al compilar y genera la comparación para cada uno.',
    },
    {
      id: 'sentencias-de-expansion',
      compromiso:
        'template for (P1306) como bucle que se repite al compilar, una vez por elemento de un paquete, una tupla o una lista de reflexiones, con cada cuerpo como código que se ejecuta después.',
    },
    {
      id: 'recorrer-una-struct',
      compromiso:
        'Recorrer los miembros de una struct para imprimirla o serializarla, y el ejemplo de P2996 (§3.10) que convierte una struct en una struct de arrays, la conversión de AoS a SoA de las partículas.',
    },
    {
      id: 'generar-tipos',
      compromiso:
        'define_aggregate para crear tipos al compilar, con las reglas que limitan dónde puede hacerse.',
    },
    {
      id: 'parametros-y-anotaciones',
      compromiso:
        'La reflexión de parámetros de función (P3096) y las anotaciones ([dcl.attr.annotation] en N5050), que añaden valores a las declaraciones para que la reflexión los lea.',
    },
    {
      id: 'implementaciones',
      compromiso:
        'Qué compila esto hoy: ni GCC 15.2 ni Clang 21 (no existe <meta>). P2996R13 remite a la implementación de EDG y a la rama de Clang de Bloomberg, disponibles en Compiler Explorer.',
    },
    {
      id: 'antes-de-la-reflexion',
      compromiso:
        'Lo que había que hacer antes para lo mismo (macros, generadores de código externos, trucos con __PRETTY_FUNCTION__) y lo que la reflexión sustituye.',
    },
    {
      id: 'inyeccion-de-codigo',
      compromiso:
        'La inyección de código (P3294) como propuesta para después de C++26: generar declaraciones a partir de fragmentos, presentado como propuesta y no como norma.',
    },
  ],
  prerrequisitos: ['cpp26', 'evaluar-al-compilar', 'paquetes-y-lambdas'],
  dialogaCon: ['traits-y-sfinae', 'serializacion', 'datos-y-cache', 'objetos-en-java'],
  seccionesOrigen: [45],
  laminas: ['lam-ida-y-vuelta-de-la-reflexion'],
  terminos: ['reflexion-estatica', 'empalme', 'sentencia-de-expansion', 'anotacion'],
  fuentes: [
    '08-paper-2025-childers-p2996r13-reflection',
    '08-spec-2026-eel-expr-reflect',
    '08-paper-2025-katz-p1306r5-expansion-statements',
    '08-spec-2026-eel-stmt-expand',
    '08-paper-2025-childers-p3096r12-param-reflection',
    '08-paper-2024-katz-p3294r2-code-injection',
    '07-spec-2026-wg21-cpp26-n5050',
  ],
  hilos: ['particulas'],
});

const leerCualquierLinea = planificar({
  id: 'leer-cualquier-linea',
  titulo: 'Leer cualquier línea',
  pregunta:
    'Te encuentras una línea de C++ que no entiendes. ¿Por dónde empiezas, en qué orden la miras, y cómo compruebas con el compilador que la has leído bien?',
  promesa:
    'Sabrás leer cualquier declaración o expresión de C++ en varias pasadas, separar los cinco análisis (sintaxis, nombres, tipos, operaciones elegidas, ejecución y vida), convertir cada hipótesis en un static_assert o en un volcado del árbol de Clang, y leer un diagnóstico de plantillas empezando por el sitio correcto.',
  bloques: ['C', 'J'],
  temas: [
    {
      id: 'varias-pasadas',
      compromiso:
        'Las seis pasadas del §46 sobre la declaración de transformar (entidad, parámetros de plantilla, requisitos, parámetros de función, retorno y comportamiento), y por qué la última dice que la firma no cuenta lo que hace el cuerpo.',
    },
    {
      id: 'cinco-analisis',
      compromiso:
        'Los cinco análisis del §47 (lectura sintáctica, búsqueda de nombres, tipos y deducción, selección de operaciones, ejecución y vida útil), cada uno con el capítulo del volumen que lo explica.',
    },
    {
      id: 'mezclar-analisis',
      compromiso:
        'Las conclusiones falsas que salen de mezclar análisis («veo &&, así que se mueve», «veo auto, así que el tipo no está fijo») y cómo las desmonta separar los cinco.',
    },
    {
      id: 'hipotesis-con-static-assert',
      compromiso:
        'Escribir cada hipótesis como static_assert(std::same_as<...>) para que el compilador la compruebe, con las tres del §48 y otras diez del volumen.',
    },
    {
      id: 'arbol-de-clang',
      compromiso:
        'clang++ -std=c++23 -Xclang -ast-dump -fsyntax-only y -ast-dump-filter para ver cómo representa el compilador una declaración, con la salida de Clang 21 leída nodo a nodo.',
    },
    {
      id: 'ocho-profundidades',
      compromiso:
        'Una misma línea vista en las ocho profundidades de los rayos X (fuente, gramática, semántica, árbol, código intermedio, ensamblador, bytes y máquina).',
    },
    {
      id: 'reducir-el-caso',
      compromiso:
        'Reducir un problema a un archivo mínimo y cambiar una sola cosa cada vez, con un error de plantilla real reducido paso a paso hasta unas pocas líneas.',
    },
    {
      id: 'diagnosticos-de-plantillas',
      compromiso:
        'Leer un diagnóstico de plantillas desde tu llamada: qué argumentos se dedujeron y cuál es el primer requisito concreto que no se cumple. El resto de líneas es el camino hasta él.',
    },
    {
      id: 'examen-del-origen',
      compromiso:
        'Los siete casos del examen del §49 resueltos con los cinco análisis y comprobados con GCC 15.2 y Clang 21.',
    },
    {
      id: 'examen-ampliado',
      compromiso:
        'Un examen nuevo con una línea por capítulo del volumen (declaradores de C, conversiones, sobrecarga, CTAD, subsunción, lambdas, rangos, corutinas y reflexión), resuelto paso a paso.',
    },
    {
      id: 'laboratorio-de-origen',
      compromiso:
        'El laboratorio del origen (compilado allí con GCC 14.2 y Clang 17) rehecho con GCC 15.2 y Clang 21 en C++23 y C++26, con avisos estrictos tratados como errores.',
    },
    {
      id: 'mapa-del-volumen',
      compromiso:
        'El mapa del volumen ordenado por los cinco análisis, para volver al capítulo correcto cuando una línea se resiste.',
    },
    {
      id: 'leer-c',
      compromiso:
        'El mismo método aplicado a C: declaraciones de la biblioteca estándar como signal, bsearch y qsort leídas en varias pasadas.',
    },
  ],
  prerrequisitos: ['declaradores', 'categorias-de-valor', 'especializar-y-sobrecargar', 'conceptos'],
  dialogaCon: ['analisis-semantico', 'investigar-una-duda', 'leer-ensamblador'],
  hitos: ['ms-2026-atlas-origin-synthesis'],
  seccionesOrigen: [46, 47, 48, 49],
  laboratorios: ['lab05'],
  laminas: ['lam-cinco-analisis'],
  instrumentos: ['ins-cinco-analisis-paso-a-paso'],
  rayosx: ['rx-una-linea-en-ocho-profundidades'],
  terminos: ['cinco-analisis', 'lectura-en-varias-pasadas'],
  fuentes: [
    '06-2026-clang-introduction-to-ast',
    '07-spec-2023-wg21-cpp23-n4950',
    '07-spec-2026-eel-dcl-meaning',
  ],
  lecturas: ['07-course-2014-mit-6s096-lec03a'],
});

/**
 * Disecciones propuestas por capítulo: cada una desmonta una sola línea de código símbolo a símbolo.
 * El plan de capítulo todavía no tiene campo para ellas; la línea exacta de cada una está en el
 * expediente del capítulo.
 */
export const diseccionesDelVolumen4: Readonly<Record<string, readonly IdDiseccion[]>> = {
  'historia-de-c': ['dis-embed', 'dis-bitint', 'dis-countof'],
  'historia-de-cpp': ['dis-macro-de-rasgo'],
  'c-frente-a-cpp': ['dis-malloc-sin-molde', 'dis-extern-c', 'dis-sizeof-de-un-caracter'],
  'que-es-un-tipo': ['dis-bit-cast-de-float'],
  'tipos-con-significado': ['dis-envoltorio-explicit', 'dis-duracion-chrono', 'dis-enum-class'],
  'simbolos-y-contexto': ['dis-t-asterisco-x', 'dis-mayor-mayor', 'dis-puntos-suspensivos'],
  declaradores: [
    'dis-coma-en-declaracion',
    'dis-puntero-a-array',
    'dis-array-de-punteros',
    'dis-crear',
    'dis-signal',
    'dis-espiral-falla',
  ],
  'type-id-y-const': ['dis-type-id-de-funcion', 'dis-const-por-capas', 'dis-alias-const'],
  referencias: ['dis-referencia-a-array', 'dis-const-ref-a-temporal'],
  funciones: ['dis-sumar', 'dis-puntero-a-funcion-miembro', 'dis-delete-con-motivo'],
  'evaluar-al-compilar': ['dis-consteval', 'dis-constinit', 'dis-if-consteval'],
  inicializacion: ['dis-analisis-irritante', 'dis-vector-con-llaves', 'dis-designadores'],
  'orden-de-evaluacion': ['dis-p-mas-mas', 'dis-cout-encadenado', 'dis-i-mas-mas'],
  conversiones: ['dis-menos-uno-sin-signo', 'dis-explicit-bool', 'dis-molde-de-c'],
  clases: ['dis-lista-de-inicializacion', 'dis-funcion-miembro-const'],
  'construir-y-destruir': ['dis-placement-new', 'dis-launder', 'dis-destructor-explicito'],
  raii: ['dis-lock-guard-sin-nombre', 'dis-guarda-de-ambito'],
  'semantica-de-valor': ['dis-regla-del-cinco', 'dis-copia-por-defecto'],
  operadores: ['dis-nave-espacial', 'dis-amigo-oculto', 'dis-literal-de-usuario'],
  'categorias-de-valor': ['dis-rvalue-con-nombre', 'dis-decltype-de-la-categoria'],
  mover: ['dis-constructor-de-movimiento', 'dis-std-move'],
  'punteros-inteligentes': ['dis-make-unique', 'dis-unique-ptr-con-eliminador', 'dis-weak-lock'],
  'herencia-y-despacho': ['dis-override-final', 'dis-virtual-pura'],
  'herencia-multiple-y-rtti': ['dis-dynamic-cast-a-referencia', 'dis-herencia-virtual'],
  'deduccion-con-auto': ['dis-auto-ref-a-array', 'dis-decltype-auto-de-retorno', 'dis-ligadura-estructurada'],
  'teoria-de-tipos': ['dis-identidad-parametrica', 'dis-variant-como-suma'],
  parametrizar: ['dis-maximo', 'dis-qsort'],
  'plantillas-de-clase': ['dis-constante-auto', 'dis-plantilla-de-plantilla', 'dis-plantilla-de-variable'],
  instanciacion: ['dis-extern-template', 'dis-nombre-decorado'],
  'deduccion-de-plantillas': ['dis-type-identity', 'dis-guia-de-deduccion'],
  'reenvio-perfecto': ['dis-forward', 'dis-referencia-de-reenvio'],
  'nombres-dependientes': ['dis-typename-template', 'dis-this-flecha'],
  'especializar-y-sobrecargar': ['dis-especializacion-parcial', 'dis-especializacion-completa'],
  'traits-y-sfinae': ['dis-enable-if', 'dis-void-t', 'dis-if-constexpr'],
  conceptos: ['dis-sumable', 'dis-requires-requires', 'dis-auto-restringido'],
  'subsuncion-de-restricciones': ['dis-conjuncion-de-restricciones', 'dis-concepto-como-parametro'],
  'paquetes-y-lambdas': [
    'dis-plegado',
    'dis-indexacion-de-paquete',
    'dis-lambda-con-plantilla',
    'dis-captura-con-inicializador',
  ],
  'envoltorio-de-invocacion': ['dis-invocar'],
  'contenedores-iteradores-y-algoritmos': ['dis-sort-con-comparador', 'dis-back-inserter'],
  'iteradores-y-rangos': ['dis-tuberia', 'dis-proyeccion'],
  'genericos-o-virtuales': ['dis-crtp', 'dis-interfaz-no-virtual'],
  'borrado-de-tipos': ['dis-std-function', 'dis-modelo-de-parent'],
  'genericos-comparados': ['dis-generico-en-java', 'dis-dyn-trait', 'dis-generico-en-typescript'],
  'errores-y-excepciones': ['dis-expected', 'dis-catch-por-referencia', 'dis-noexcept-condicional'],
  contratos: ['dis-pre-post'],
  'corutinas-en-cpp': ['dis-co-yield', 'dis-await-suspend'],
  'de-cpp20-a-cpp23': ['dis-objeto-explicito', 'dis-subindice-multiple', 'dis-import-std'],
  cpp26: ['dis-indeterminate', 'dis-variable-sin-nombre', 'dis-static-assert-con-mensaje'],
  reflexion: ['dis-reflexion-ida-y-vuelta', 'dis-template-for', 'dis-enum-a-cadena'],
  'leer-cualquier-linea': ['dis-transformar', 'dis-static-assert-de-categoria'],
};

export const volumen4: PlanDeVolumen = {
  numero: 4,
  nombre: 'C y C++',
  titulo: 'C y C++: la norma, los objetos, los tipos y las plantillas',
  resumen:
    'Cómo se escriben las normas de C y C++ y cómo se comprueba qué compila hoy en GCC y Clang. Cómo se lee cualquier declaración o expresión. Qué hace C++ con los objetos y los recursos, con los costes medidos en el ensamblador. De qué teoría salen los genéricos, y cómo funcionan las plantillas, los conceptos y lo nuevo de C++26.',
  carpetas: ['07_c_y_cpp_estandares_y_modelo_de_objetos', '08_tipado_estatico_genericos_y_metaprogramacion'],
  capitulos: [
    historiaDeC,
    historiaDeCpp,
    cFrenteACpp,
    queEsUnTipo,
    tiposConSignificado,
    simbolosYContexto,
    declaradores,
    typeIdYConst,
    referencias,
    funciones,
    evaluarAlCompilar,
    inicializacion,
    ordenDeEvaluacion,
    conversiones,
    clases,
    construirYDestruir,
    raii,
    semanticaDeValor,
    operadores,
    categoriasDeValor,
    mover,
    punterosInteligentes,
    herenciaYDespacho,
    herenciaMultipleYRtti,
    deduccionConAuto,
    teoriaDeTipos,
    parametrizar,
    plantillasDeClase,
    instanciacion,
    deduccionDePlantillas,
    reenvioPerfecto,
    nombresDependientes,
    especializarYSobrecargar,
    traitsYSfinae,
    conceptos,
    subsuncionDeRestricciones,
    paquetesYLambdas,
    envoltorioDeInvocacion,
    contenedoresIteradoresYAlgoritmos,
    iteradoresYRangos,
    genericosOVirtuales,
    borradoDeTipos,
    genericosComparados,
    erroresYExcepciones,
    contratos,
    corutinasEnCpp,
    deCpp20ACpp23,
    cpp26,
    reflexion,
    leerCualquierLinea,
  ],
};

export default volumen4;
