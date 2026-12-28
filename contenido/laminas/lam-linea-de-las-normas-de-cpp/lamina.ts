import type { Lamina } from '#dominio/anatomia/lamina.ts';

const HOPL2 = '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991';
const HOPL3 = '05-2007-stroustrup-hopl3-evolving-cpp-1991-2006';
const HOPL4 = '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020';
const N1905 = '07-spec-2005-wg21-cpp03-n1905';
const N3337 = '07-spec-2012-wg21-cpp11-n3337';
const N4296 = '07-spec-2014-wg21-cpp14-n4296';
const N4659 = '07-spec-2017-wg21-cpp17-n4659';
const N4861 = '07-spec-2020-wg21-cpp20-n4861';
const N4950 = '07-spec-2023-wg21-cpp23-n4950';
const N5050 = '07-spec-2026-wg21-cpp26-n5050';
const N5054 = '07-spec-2026-wg21-cpp29-n5054';
const N5051 = '07-spec-2026-wg21-n5051-editors-report';
const N5055 = '07-spec-2026-wg21-n5055-editors-report';
const GCC = '07-spec-2026-gcc-cxx-status';
const CLANG = '07-spec-2026-clang-cxx-status';
const COROUTINES = 'wg21-2018-n4775-coroutines';

const lamina: Lamina = {
  id: 'lam-linea-de-las-normas-de-cpp',
  titulo: 'C++, de 1979 a 2026',
  pregunta: '¿Qué trajo cada edición, dónde se lee y desde cuándo se puede usar?',
  omite: [
    'Los días exactos de cada votación y de cada publicación. Cada edición está en el año que lleva su nombre, y cada compilador, en el que salió.',
    'Microsoft C++ y EDG. El capítulo solo usa las tablas de GCC y de Clang.',
    'Los demás documentos que ISO ha publicado aparte, como los de conceptos, módulos, sistema de archivos o paralelismo.',
    'La biblioteca de cada compilador, que va a otro ritmo que el lenguaje.',
  ],
  fuentes: [
    { recurso: HOPL2, lugar: 'pp. 1 a 25 y 42 a 46' },
    { recurso: HOPL3, lugar: 'pp. 8, 9, 29 y 32' },
    { recurso: HOPL4, lugar: 'pp. 20, 21, 29 a 31, 64 a 66, 87, 96 y 112 a 117' },
    { recurso: N1905, lugar: 'portada, §7 y §23.2.4' },
    { recurso: N3337, lugar: 'portada, §1.10, §14.2 y anexos C.2 y D' },
    { recurso: N4296, lugar: 'portada, §5.1.3 y anexo C.3' },
    { recurso: N4659, lugar: 'portada, §11.6 y anexo C.4' },
    { recurso: N4861, lugar: 'portada y anexo C.1' },
    { recurso: N4950, lugar: 'portada, §6.7.7, §9.3.4.6, §15.11 y anexo C.1' },
    { recurso: N5050, lugar: 'portada, §4.1.2, §6.8.5, §7.5.5.4, §15.12 y anexo C.1' },
    { recurso: N5054, lugar: 'portada, §12.4.7.2 y anexo F' },
    { recurso: COROUTINES, lugar: 'portada y §21.11' },
    { recurso: N5051, lugar: '«New papers» y «Editorial changes»' },
    { recurso: N5055, lugar: '«New papers» y «Motions incorporated into working draft»' },
    { recurso: GCC, lugar: 'resumen de cada edición' },
    { recurso: CLANG, lugar: '«C++ Support in Clang»' },
  ],
  piezas: [
    {
      id: 'ediciones',
      padre: null,
      nombre: 'Ediciones',
      categoria: 'ilustracion',
      queEs: 'Lo que ha sido C++ en cada momento, de la más vieja a la más nueva.',
      porQue: 'Cada programa se compila con una, y hay que saber con cuál.',
      termino: 'norma-publicada',
      cita: { recurso: HOPL3, lugar: 'p. 8' },
    },
    {
      id: 'ediciones/con-clases',
      padre: 'ediciones',
      nombre: 'C con clases',
      categoria: 'implementacion',
      queEs: 'Un preprocesador de octubre de 1979 que añadía clases a C.',
      porQue: 'Stroustrup quería la organización de Simula y la velocidad de BCPL.',
      sinElla: 'No habría habido C++ con el que empezar.',
      cita: { recurso: HOPL2, lugar: 'p. 4' },
    },
    {
      id: 'ediciones/cfront',
      padre: 'ediciones',
      nombre: 'Cfront',
      categoria: 'implementacion',
      queEs:
        'El primer C++ que se vendió, en octubre de 1985. Traía funciones virtuales, sobrecarga, referencias y `const`.',
      porQue: 'C con clases añadía poco a C, y con un preprocesador no se llegaba más lejos.',
      cita: { recurso: HOPL2, lugar: 'pp. 1, 17, 18 y 21' },
    },
    {
      id: 'ediciones/arm',
      padre: 'ediciones',
      nombre: 'El ARM',
      categoria: 'norma',
      queEs:
        'El manual de Ellis y Stroustrup, de 1990. Cuenta las plantillas y las excepciones, que ningún Cfront tenía todavía.',
      porQue: 'Hacía falta una descripción que no fuera «lo que hace el compilador de AT&T».',
      cita: { recurso: HOPL2, lugar: 'p. 42' },
    },
    {
      id: 'ediciones/cpp98',
      padre: 'ediciones',
      nombre: 'C++98',
      categoria: 'norma',
      queEs: 'La primera norma. Trajo la biblioteca de contenedores y algoritmos.',
      porQue: 'Ya había varios compiladores y no todos aceptaban los mismos programas.',
      cifras: [
        {
          nombre: '__cplusplus',
          valor: '199711L',
          categoria: 'observacion',
          matiz: 'lo que escriben GCC 15.2 y Clang 21',
        },
      ],
      cita: { recurso: HOPL3, lugar: 'p. 9' },
    },
    {
      id: 'ediciones/cpp03',
      padre: 'ediciones',
      nombre: 'C++03',
      categoria: 'norma',
      queEs: 'El mismo lenguaje con fallos del texto corregidos.',
      porQue: 'Cinco años de preguntas habían encontrado párrafos que se contradecían.',
      cita: { recurso: HOPL3, lugar: 'p. 29' },
    },
    {
      id: 'ediciones/cpp11',
      padre: 'ediciones',
      nombre: 'C++11',
      categoria: 'norma',
      queEs:
        'Mover objetos, lambdas, `auto`, `constexpr`, punteros inteligentes, hilos y un modelo de memoria.',
      porQue: 'Recogió trece años de cosas pendientes.',
      sinElla: 'No habría forma de decir en C++ qué pasa cuando dos hilos tocan la misma variable.',
      cifras: [
        {
          nombre: '__cplusplus',
          valor: '201103L',
          categoria: 'observacion',
          matiz: 'lo que escriben GCC 15.2 y Clang 21',
        },
      ],
      cita: { recurso: HOPL4, lugar: 'p. 29' },
    },
    {
      id: 'ediciones/cpp14',
      padre: 'ediciones',
      nombre: 'C++14',
      categoria: 'norma',
      queEs: 'Los remates de C++11, como `auto` en los parámetros de una lambda y el apóstrofo entre cifras.',
      porQue: 'Con un plazo de tres años, terminar lo anterior podía ser una edición entera.',
      sinElla: 'Las lambdas seguirían pidiendo el tipo de cada parámetro.',
      cifras: [
        {
          nombre: '__cplusplus',
          valor: '201402L',
          categoria: 'observacion',
          matiz: 'lo que escriben GCC 15.2 y Clang 21',
        },
      ],
      cita: { recurso: HOPL4, lugar: 'p. 64' },
    },
    {
      id: 'ediciones/cpp17',
      padre: 'ediciones',
      nombre: 'C++17',
      categoria: 'norma',
      queEs: 'Devolver sin copiar, ligaduras estructuradas, `optional`, `variant` e `if constexpr`.',
      porQue: 'Muchas novedades sueltas, cada una para un problema.',
      sinElla: 'Un objeto que no se puede copiar no se podría devolver.',
      detalle: ['Es la que usan GCC 15 y Clang 21 si no se les dice otra.'],
      cifras: [
        {
          nombre: '__cplusplus',
          valor: '201703L',
          categoria: 'observacion',
          matiz: 'lo que escriben GCC 15.2 y Clang 21',
        },
      ],
      cita: { recurso: HOPL4, lugar: 'p. 96' },
    },
    {
      id: 'ediciones/cpp20',
      padre: 'ediciones',
      nombre: 'C++20',
      categoria: 'norma',
      queEs: 'Conceptos, rangos, corutinas y módulos.',
      porQue: 'Eran trabajos largos que coincidieron en el mismo tren.',
      sinElla: 'Lo que una plantilla le pide a sus tipos seguiría sin poder escribirse.',
      cifras: [
        {
          nombre: '__cplusplus',
          valor: '202002L',
          categoria: 'observacion',
          matiz: 'lo que escriben GCC 15.2 y Clang 21',
        },
      ],
      capitulo: 'de-cpp20-a-cpp23',
      hito: 'ms-2020-cpp20-concepts-ranges-bitcast',
      cita: { recurso: HOPL4, lugar: 'p. 110' },
    },
    {
      id: 'ediciones/cpp23',
      padre: 'ediciones',
      nombre: 'C++23',
      categoria: 'norma',
      queEs: 'Nombrar el objeto con `this auto& self`, `std::expected` y `std::print`, entre otras.',
      porQue: 'El tren de tres años siguió saliendo.',
      detalle: ['ISO la publicó en 2024 como ISO/IEC 14882:2024.'],
      cifras: [
        {
          nombre: '__cplusplus',
          valor: '202302L',
          categoria: 'norma',
          cita: { recurso: N4950, lugar: '§15.11, párr. 1' },
        },
      ],
      capitulo: 'de-cpp20-a-cpp23',
      hito: 'ms-2023-cpp23-iso-14882-2024',
      cita: { recurso: N4950, lugar: '§15.11' },
    },
    {
      id: 'ediciones/cpp26',
      padre: 'ediciones',
      nombre: 'C++26',
      categoria: 'norma',
      queEs: 'Reflexión, contratos e indexar paquetes, entre otras. Cerrada en junio de 2026.',
      porQue: 'Es la que están programando ahora los compiladores.',
      cifras: [
        {
          nombre: '__cplusplus',
          valor: '202603L',
          categoria: 'norma',
          cita: { recurso: N5050, lugar: '§15.12, párr. 1' },
        },
      ],
      capitulo: 'cpp26',
      cita: { recurso: N5051, lugar: '«New papers»' },
    },
    {
      id: 'borradores',
      padre: null,
      nombre: 'Se lee gratis en',
      categoria: 'ilustracion',
      queEs:
        'El borrador que más se parece a cada edición. Cada paquete de un montón son quinientas páginas. Todos avisan en la primera de que están «incomplet» e «incorrekt».',
      porQue: 'ISO vende la norma. El comité deja abiertos sus borradores.',
      termino: 'borrador-de-trabajo',
      cita: { recurso: N5055, lugar: '«New papers»' },
    },
    {
      id: 'borradores/n1905',
      padre: 'borradores',
      nombre: 'N1905',
      categoria: 'norma',
      queEs: 'De octubre de 2005. Es C++03 con lo primero que se había votado para la edición siguiente.',
      porQue: 'El texto exacto de C++03 no está abierto. Este se le acerca.',
      sinElla: 'Habría que comprarlo o fiarse de un resumen.',
      detalle: ['Tiene 879 páginas.'],
      cita: { recurso: N1905, lugar: 'portada' },
    },
    {
      id: 'borradores/n3337',
      padre: 'borradores',
      nombre: 'N3337',
      categoria: 'norma',
      queEs: 'De enero de 2012, el primero después de publicarse C++11.',
      porQue: 'El texto que se aprobó se vende. Este es el que vino detrás.',
      detalle: ['Tiene 1324 páginas.'],
      cita: { recurso: N3337, lugar: 'portada' },
    },
    {
      id: 'borradores/n4296',
      padre: 'borradores',
      nombre: 'N4296',
      categoria: 'norma',
      queEs: 'De noviembre de 2014, el que se usa para C++14.',
      porQue:
        'Es el que está abierto. Lleva dentro alguna cosa de C++17, como las expresiones de plegado de su §5.1.3, así que hay que mirar de qué edición es cada una.',
      detalle: ['Tiene 1368 páginas.'],
      cita: { recurso: N4296, lugar: 'portada y §5.1.3' },
    },
    {
      id: 'borradores/n4659',
      padre: 'borradores',
      nombre: 'N4659',
      categoria: 'norma',
      queEs: 'De marzo de 2017, el que se usa para C++17.',
      porQue: 'Su `__cplusplus` ya es el de C++17.',
      detalle: ['Tiene 1622 páginas.'],
      cita: { recurso: N4659, lugar: 'portada y §19.8' },
    },
    {
      id: 'borradores/n4861',
      padre: 'borradores',
      nombre: 'N4861',
      categoria: 'norma',
      queEs: 'De abril de 2020, el que se usa para C++20.',
      porQue: 'Ya están dentro los conceptos, los rangos, las corutinas y los módulos.',
      detalle: ['Tiene 1834 páginas.'],
      cita: { recurso: N4861, lugar: 'portada' },
    },
    {
      id: 'borradores/n4950',
      padre: 'borradores',
      nombre: 'N4950',
      categoria: 'norma',
      queEs: 'De mayo de 2023, el que se usa para C++23.',
      porQue: 'Es el que se cita en este libro cuando se habla de C++ sin decir más.',
      detalle: ['Tiene 2134 páginas.'],
      cita: { recurso: N4950, lugar: 'portada' },
    },
    {
      id: 'borradores/n5050',
      padre: 'borradores',
      nombre: 'N5050',
      categoria: 'norma',
      queEs: 'Del 1 de junio de 2026. El final de C++26 y el principio de C++29.',
      porQue: 'Es el texto que se mandó a los países.',
      detalle: ['Tiene 2679 páginas.'],
      cita: { recurso: N5051, lugar: '«New papers»' },
    },
    {
      id: 'borradores/n5054',
      padre: 'borradores',
      nombre: 'N5054',
      categoria: 'norma',
      queEs: 'Del 16 de julio de 2026. C++29 con lo que se votó en junio.',
      porQue: 'Aquí está `turno++` con `= default`.',
      sinElla: 'Lo votado solo se podría leer juntando propuestas sueltas.',
      detalle: ['Tiene 2737 páginas.'],
      cita: { recurso: N5054, lugar: 'portada y §12.4.7.2' },
    },
    {
      id: 'aparte',
      padre: null,
      nombre: 'Aparte',
      categoria: 'ilustracion',
      queEs: 'Documentos que ISO publica fuera de la norma, para probar algo entero antes de meterlo.',
      porQue: 'Una vez dentro de la norma, quitar algo cuesta muchos años.',
      termino: 'especificacion-tecnica',
      cita: { recurso: HOPL4, lugar: 'p. 20' },
    },
    {
      id: 'aparte/tr1',
      padre: 'aparte',
      nombre: 'TR1',
      categoria: 'norma',
      queEs: 'Tablas hash, expresiones regulares y punteros inteligentes, aprobado en 2004.',
      porQue: 'La edición siguiente quedaba lejos y la gente lo necesitaba ya.',
      cita: { recurso: HOPL3, lugar: 'p. 32' },
    },
    {
      id: 'aparte/corutinas',
      padre: 'aparte',
      nombre: 'TS de corutinas',
      categoria: 'norma',
      queEs: 'Funciones que se paran a medias y siguen luego. El borrador N4775 es de 2018.',
      porQue: 'Había varias maneras de hacerlo y se quiso probar una.',
      capitulo: 'corutinas-en-cpp',
      cita: { recurso: COROUTINES, lugar: 'portada' },
    },
    {
      id: 'compiladores',
      padre: null,
      nombre: 'Compiladores',
      categoria: 'ilustracion',
      queEs: 'Desde qué versión tienen cada edición, según sus propias tablas.',
      porQue: 'Una edición publicada no sirve de nada hasta que alguien la programa.',
      cita: { recurso: GCC, lugar: '«C++ Standards Support in GCC»' },
    },
    {
      id: 'compiladores/gcc481',
      padre: 'compiladores',
      nombre: 'GCC 4.8.1',
      categoria: 'implementacion',
      queEs: 'El primer compilador con todo el lenguaje de C++11, según su equipo.',
      porQue:
        'De la 4.3 a la 4.8 había ido llegando a trozos, y cada versión tenía su propia lista de lo que faltaba.',
      cita: { recurso: GCC, lugar: '«C++11 Support in GCC»' },
    },
    {
      id: 'compiladores/clang34',
      padre: 'compiladores',
      nombre: 'Clang 3.4',
      categoria: 'implementacion',
      queEs: 'La versión desde la que Clang da por hecho C++14.',
      porQue: 'Era una edición corta.',
      cita: { recurso: CLANG, lugar: '«C++ Support in Clang»' },
    },
    {
      id: 'compiladores/clang5',
      padre: 'compiladores',
      nombre: 'Clang 5',
      categoria: 'implementacion',
      queEs: 'La versión desde la que Clang da por hecho C++17.',
      porQue: 'GCC pone la suya como «casi completa».',
      cita: { recurso: CLANG, lugar: '«C++ Support in Clang»' },
    },
    {
      id: 'compiladores/gcc16',
      padre: 'compiladores',
      nombre: 'GCC 16',
      categoria: 'implementacion',
      queEs:
        'El primer GCC que usa C++20 si no le dices nada. Lo tiene casi todo, y los módulos siguen siendo experimentales.',
      porQue: 'Hasta aquí usaba C++17.',
      detalle: ['Clang pone «parcial» en C++20, C++23 y C++26.'],
      cita: { recurso: GCC, lugar: '«C++20 Support in GCC»' },
    },
    {
      id: 'programa',
      padre: null,
      nombre: 'Un programa',
      categoria: 'ilustracion',
      queEs: 'Un trozo de C++ que se pone al lado de cada edición, con lo que pasa con él ahí.',
      porQue: 'Con el mismo texto, una edición puede dar un error donde la siguiente da un resultado.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'ediciones',
      hacia: 'programa',
      explicacion: 'La que se elige al compilar dice qué líneas valen y qué hace cada una.',
    },
    {
      tipo: 'precede',
      desde: 'ediciones/con-clases',
      hacia: 'ediciones/cfront',
      explicacion: 'Cfront sustituyó al preprocesador.',
    },
    {
      tipo: 'precede',
      desde: 'ediciones/cfront',
      hacia: 'ediciones/arm',
      explicacion: 'El manual describe el lenguaje que había crecido con Cfront.',
    },
    {
      tipo: 'precede',
      desde: 'ediciones/arm',
      hacia: 'ediciones/cpp98',
      explicacion: 'El comité empezó a trabajar sobre este manual.',
    },
    {
      tipo: 'precede',
      desde: 'ediciones/cpp98',
      hacia: 'ediciones/cpp03',
      explicacion: 'Se arreglaron los fallos del texto.',
    },
    {
      tipo: 'precede',
      desde: 'ediciones/cpp03',
      hacia: 'ediciones/cpp11',
      explicacion: 'Ocho años y muchas novedades.',
    },
    {
      tipo: 'precede',
      desde: 'ediciones/cpp11',
      hacia: 'ediciones/cpp14',
      explicacion: 'La primera edición con plazo de tres años.',
    },
    { tipo: 'precede', desde: 'ediciones/cpp14', hacia: 'ediciones/cpp17', explicacion: 'Tres años.' },
    { tipo: 'precede', desde: 'ediciones/cpp17', hacia: 'ediciones/cpp20', explicacion: 'Tres años.' },
    { tipo: 'precede', desde: 'ediciones/cpp20', hacia: 'ediciones/cpp23', explicacion: 'Tres años.' },
    { tipo: 'precede', desde: 'ediciones/cpp23', hacia: 'ediciones/cpp26', explicacion: 'Tres años.' },
    {
      tipo: 'describe',
      desde: 'borradores/n1905',
      hacia: 'ediciones/cpp03',
      explicacion: 'Se le parece, con algún cambio posterior.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n3337',
      hacia: 'ediciones/cpp11',
      explicacion: 'Es el que se cita en su lugar.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n4296',
      hacia: 'ediciones/cpp14',
      explicacion: 'Es el que se cita en su lugar.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n4659',
      hacia: 'ediciones/cpp17',
      explicacion: 'Es el que se cita en su lugar.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n4861',
      hacia: 'ediciones/cpp20',
      explicacion: 'Es el que se cita en su lugar.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n4950',
      hacia: 'ediciones/cpp23',
      explicacion: 'Es el que se cita en su lugar.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n5050',
      hacia: 'ediciones/cpp26',
      explicacion: 'Es el borrador final.',
    },
    {
      tipo: 'precede',
      desde: 'borradores/n5050',
      hacia: 'borradores/n5054',
      explicacion: 'Entre los dos está lo que se votó en Brno.',
    },
    {
      tipo: 'transforma',
      desde: 'aparte/tr1',
      hacia: 'ediciones/cpp11',
      explicacion:
        'Las tablas hash, las expresiones regulares y los punteros inteligentes pasaron a la norma.',
    },
    {
      tipo: 'transforma',
      desde: 'aparte/corutinas',
      hacia: 'ediciones/cpp20',
      explicacion: 'Entraron en la norma dos años después del borrador.',
    },
    {
      tipo: 'necesita',
      desde: 'compiladores/gcc481',
      hacia: 'ediciones/cpp11',
      explicacion: 'Programa lo que dice esta edición.',
    },
    {
      tipo: 'necesita',
      desde: 'compiladores/clang34',
      hacia: 'ediciones/cpp14',
      explicacion: 'Programa lo que dice esta edición.',
    },
    {
      tipo: 'necesita',
      desde: 'compiladores/clang5',
      hacia: 'ediciones/cpp17',
      explicacion: 'Programa lo que dice esta edición.',
    },
    {
      tipo: 'necesita',
      desde: 'compiladores/gcc16',
      hacia: 'ediciones/cpp20',
      explicacion: 'Es la que usa si no se le dice otra.',
    },
  ],
  recorridos: [
    {
      id: 'de-una-edicion-a-otra',
      titulo: 'De un preprocesador a una edición cada tres años',
      pasos: [
        {
          pieza: 'ediciones/con-clases',
          texto:
            'En 1979, C++ era un programa que añadía clases a C y le dejaba el resto al compilador de C.',
        },
        {
          pieza: 'ediciones/cfront',
          texto: 'En 1985 tiene ya su nombre de ahora y un compilador que se puede comprar.',
        },
        {
          pieza: 'ediciones/arm',
          texto:
            'En 1990, un manual cuenta el lenguaje entero, también lo que ese compilador no sabe hacer todavía.',
        },
        {
          pieza: 'ediciones/cpp98',
          texto: 'En 1998 llega la primera norma, con más páginas de biblioteca que de lenguaje.',
        },
        {
          pieza: 'ediciones/cpp11',
          texto: 'La siguiente de verdad tarda trece años, porque la de 2003 solo corrige.',
        },
        {
          pieza: 'ediciones/cpp14',
          texto: 'Desde aquí sale una cada tres, con lo que esté listo, y lo demás espera a la próxima.',
        },
        {
          pieza: 'ediciones/cpp26',
          texto: 'La de 2026 está cerrada, y los compiladores la tienen a medias.',
        },
      ],
    },
    {
      id: 'una-clase-en-c',
      titulo: 'En qué se convierte `c.sumar(3)`',
      pasos: [
        {
          pieza: 'ediciones/con-clases',
          texto: '`c` es un objeto de una clase que lleva una cuenta, y le pides que sume 3.',
        },
        {
          pieza: 'ediciones/con-clases',
          texto:
            'El preprocesador lo cambia por una llamada de C con un dato más, la dirección de `c`, para que la función sepa en qué cuenta tiene que sumar.',
        },
      ],
    },
    {
      id: 'dos-con-el-mismo-nombre',
      titulo: 'Dos funciones que se llaman `print`',
      pasos: [
        {
          pieza: 'ediciones/con-clases',
          texto: 'Una escribe números y la otra, textos, pero en C con clases no pueden llamarse igual.',
        },
        {
          pieza: 'ediciones/cfront',
          texto:
            'Con `overload print;` escrito antes, Cfront deja que las dos se llamen igual y elige según lo que le des.',
        },
        {
          pieza: 'ediciones/cfront',
          texto: 'Desde la versión 2.0, de junio de 1989, no hace falta avisar y basta con escribir las dos.',
        },
      ],
    },
    {
      id: 'solo-en-el-manual',
      titulo: 'Una plantilla que está en el manual y no en Cfront',
      pasos: [
        {
          pieza: 'ediciones/arm',
          texto:
            'En 1990, el manual explica las plantillas, pero Cfront va por la versión 2.1 y no las conoce.',
        },
        {
          pieza: 'ediciones/cfront',
          texto: 'En septiembre de 1991 sale Cfront 3.0, que las hace como dice el manual.',
        },
      ],
    },
    {
      id: 'lo-retirado',
      titulo: 'Una promesa que duró diecinueve años',
      pasos: [
        {
          pieza: 'ediciones/arm',
          texto:
            '`throw(int)`, detrás de una función, promete que de ella no saldrá más excepción que un `int`. Está en el manual de 1990.',
        },
        {
          pieza: 'ediciones/cpp98',
          texto: 'En 1998 entra en la norma, así que tiene que valer en todos los compiladores.',
        },
        {
          pieza: 'ediciones/cpp11',
          texto: 'En 2011 se desaconseja. El programa compila todavía, pero GCC avisa.',
        },
        { pieza: 'ediciones/cpp17', texto: 'En 2017 se quita, y ya no compila.' },
      ],
    },
    {
      id: 'adelante-y-atras',
      titulo: 'Un programa viejo en una edición nueva, y al revés',
      pasos: [
        { pieza: 'ediciones/cpp98', texto: 'Una línea de un programa de 1998, que se compila como C++98.' },
        {
          pieza: 'ediciones/cpp26',
          texto: 'Con `-std=c++26`, el mismo archivo compila sin un solo aviso.',
        },
        {
          pieza: 'ediciones/cpp11',
          texto: 'Al revés va peor. Esta línea es de 2011 y usa un bucle que antes no existía.',
        },
        {
          pieza: 'ediciones/cpp98',
          texto: 'Si le pides al compilador que lo lea como C++98, no entiende el bucle ni `auto`.',
        },
      ],
    },
    {
      id: 'dos-angulos',
      titulo: 'Dos ángulos que se leían como uno',
      pasos: [
        {
          pieza: 'ediciones/cpp98',
          texto:
            'Esto es un conjunto de conjuntos de enteros. En C++98, `>>` siempre es el operador que desplaza bits, así que hay que separarlos y escribir `> >`.',
        },
        {
          pieza: 'ediciones/cpp03',
          texto: 'C++03 corrige el texto y deja las reglas como estaban, así que sigue sin compilar.',
        },
        {
          pieza: 'ediciones/cpp11',
          texto: 'C++11 mira si queda alguna lista por cerrar, y como quedan dos, cierra las dos.',
        },
      ],
    },
    {
      id: 'un-apostrofo',
      titulo: 'Un número largo con separadores',
      pasos: [
        {
          pieza: 'ediciones/cpp11',
          texto: "Para C++11, un apóstrofo abre una letra, como en `'a'`, y por eso esto no es un número.",
        },
        {
          pieza: 'ediciones/cpp14',
          texto: 'Desde C++14 también separa cifras, y el compilador se lo salta y lee 1 234 567.',
        },
      ],
    },
    {
      id: 'sin-copiar',
      titulo: 'Un cerrojo que no se puede copiar',
      pasos: [
        {
          pieza: 'ediciones/cpp14',
          texto:
            '`cerrar` hace un cerrojo y lo devuelve, pero en C++14 devolverlo es copiarlo, y copiar un cerrojo está prohibido.',
        },
        {
          pieza: 'ediciones/cpp17',
          texto: 'En C++17 se hace directamente en `mio`, y no hay nada que copiar.',
        },
      ],
    },
    {
      id: 'cambio-callado',
      titulo: 'La misma línea llama a otra función',
      pasos: [
        {
          pieza: 'ediciones/cpp17',
          texto:
            'Hay dos `apuntar`, una para textos y otra para `bool`. En C++17, `u8"año"` es un texto como cualquiera.',
        },
        {
          pieza: 'ediciones/cpp20',
          texto:
            'En C++20 está hecho de `char8_t` y no encaja en la primera, pero un puntero se puede convertir en `bool`, así que el compilador elige la segunda y no avisa.',
        },
      ],
    },
    {
      id: 'un-bucle-que-no-acaba',
      titulo: 'Un bucle que se queda esperando',
      pasos: [
        {
          pieza: 'ediciones/cpp20',
          texto:
            '`Candado(p)` cierra una puerta mientras se piden las notas. En C++20 se abre antes de la primera vuelta, así que dentro del bucle se puede cerrar otra vez, y salen las tres.',
        },
        {
          pieza: 'ediciones/cpp23',
          texto:
            'En C++23 la puerta sigue cerrada hasta que acabe el bucle. La primera vuelta quiere cerrarla y espera a que se abra, pero no se va a abrir mientras esa vuelta no termine.',
        },
      ],
    },
    {
      id: 'nombrar-el-objeto',
      titulo: 'Un nombre para el objeto',
      pasos: [
        {
          pieza: 'ediciones/cpp20',
          texto:
            'En C++20, una función que deja mirar una nota y también cambiarla se escribe dos veces, una con `const` y otra sin él.',
        },
        {
          pieza: 'ediciones/cpp23',
          texto:
            'En C++23 el objeto puede ser un parámetro con nombre, y como el compilador mira si es `const`, basta con una.',
        },
      ],
    },
    {
      id: 'dos-arrays',
      titulo: 'Comparar dos arrays iguales',
      pasos: [
        {
          pieza: 'ediciones/cpp23',
          texto:
            '`a` y `b` llevan los mismos tres números y la comparación da falso, porque lo que se compara es en qué dirección empieza cada uno.',
        },
        {
          pieza: 'ediciones/cpp26',
          texto:
            'C++26 no la deja escribir, y si lo que quieres es comparar direcciones, tienes que decirlo, con `a == +b`.',
        },
      ],
    },
    {
      id: 'que-documento-abro',
      titulo: 'De qué edición es cada una',
      pasos: [
        { pieza: 'borradores/n4950', texto: 'Buscas `cosas...[0]` en el texto de C++23 y no está.' },
        {
          pieza: 'borradores/n5050',
          texto: 'En el de C++26 sí sale, en el §7.5.5.4, así que es de esa edición.',
        },
        {
          pieza: 'borradores/n5050',
          texto: 'Buscas ahora el `turno++` que escribe el compilador, y en N5050 no sale.',
        },
        {
          pieza: 'borradores/n5054',
          texto:
            'Está en N5054, en el §12.4.7.2. Es de C++29, y hasta que esa edición se publique puede cambiar.',
        },
      ],
    },
    {
      id: 'lo-que-trae-de-mas',
      titulo: 'Lo que un borrador lleva de más',
      pasos: [
        {
          pieza: 'borradores/n1905',
          texto: 'Abres N1905 para leer C++03 y encuentras `static_assert`, que con `-std=c++03` no compila.',
        },
        {
          pieza: 'ediciones/cpp11',
          texto: 'Es de la edición siguiente, pero ya se había votado cuando se escribió el borrador.',
        },
        {
          pieza: 'borradores/n4296',
          texto: 'Con C++14 pasa igual, porque N4296 explica `(n + ...)`, que suma todos los argumentos.',
        },
        { pieza: 'ediciones/cpp17', texto: 'Y eso es de C++17.' },
      ],
    },
    {
      id: 'que-numero-contesta',
      titulo: 'Qué contesta cada una a `__cplusplus`',
      pasos: [
        { pieza: 'ediciones/cpp98', texto: 'En C++98, 199711, que es noviembre de 1997, cuando se votó.' },
        {
          pieza: 'ediciones/cpp03',
          texto: 'En C++03, el mismo, y por eso un programa no puede saber en cuál de las dos está.',
        },
        { pieza: 'ediciones/cpp11', texto: 'En C++11, 201103.' },
        { pieza: 'ediciones/cpp14', texto: 'En C++14, 201402.' },
        {
          pieza: 'ediciones/cpp17',
          texto: 'En C++17, 201703, que es lo que contestan hoy GCC 15.2 y Clang 21 si no les pides otra.',
        },
        { pieza: 'ediciones/cpp20', texto: 'En C++20, 202002.' },
        { pieza: 'ediciones/cpp23', texto: 'En C++23, 202302.' },
        {
          pieza: 'ediciones/cpp26',
          texto:
            'En C++26 tiene que ser 202603, pero los dos compiladores contestan 202400, porque todavía les faltan cosas.',
        },
      ],
    },
    {
      id: 'probar-antes',
      titulo: 'Lo que se probó aparte',
      pasos: [
        {
          pieza: 'aparte/tr1',
          texto: 'En 2004 se aprueba aparte un trozo de biblioteca, y sus cabeceras empiezan por `tr1/`.',
        },
        { pieza: 'ediciones/cpp11', texto: 'Siete años después está en la norma, y pierde el `tr1/`.' },
        {
          pieza: 'aparte/corutinas',
          texto: 'En 2018 las corutinas están también a prueba, y su cabecera empieza por `experimental/`.',
        },
        { pieza: 'ediciones/cpp20', texto: 'Entran en 2020, con su nombre definitivo.' },
      ],
    },
    {
      id: 'cuanto-se-espera',
      titulo: 'Cuánto se tarda en poder usarla',
      pasos: [
        { pieza: 'ediciones/cpp11', texto: 'C++11 sale en 2011, y ningún compilador la tiene entera.' },
        {
          pieza: 'compiladores/gcc481',
          texto: 'GCC 4.8.1 es el primero, en 2013, así que han sido dos años.',
        },
        { pieza: 'compiladores/clang34', texto: 'A C++14, Clang llega en unos meses.' },
        { pieza: 'compiladores/clang5', texto: 'A C++17, dentro del mismo año.' },
        {
          pieza: 'ediciones/cpp20',
          texto: 'C++20 es mucho más grande, con módulos, corutinas, conceptos y rangos en la misma edición.',
        },
        {
          pieza: 'compiladores/gcc16',
          texto: 'Seis años después, GCC 16 la usa sin pedírsela, y los módulos siguen aparte.',
        },
      ],
    },
  ],
};

export default lamina;
