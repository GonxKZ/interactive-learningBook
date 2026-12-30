import type { Lamina } from '#dominio/anatomia/lamina.ts';

const C99 = '07-spec-2007-wg14-c99-n1256';
const C11 = '04-especificacion-2011-wg14-c11-n1570';
const C17 = '07-spec-2018-wg14-c17-n2310';
const C23 = '04-especificacion-2024-wg14-c23-n3220';
const C2Y = '07-spec-2026-wg14-c2y-n3998';
const RAZONES = '04-especificacion-2003-wg14-c99-rationale';
const PROCEDENCIA = '04-especificacion-2024-wg14-ts6010-n3231';
const APLAZAR = '04-especificacion-2026-wg14-defer-n3928';
const PROYECTOS = '07-spec-2026-wg14-projects';
const RITCHIE = '05-1993-ritchie-hopl2-development-of-c-language-pdf';
const CLANG = '07-spec-2026-clang-c-status';
const GCC = '07-spec-2026-gcc-c-status';

const lamina: Lamina = {
  id: 'lam-linea-de-las-normas-de-c',
  titulo: 'Los documentos de C, de 1978 a 2026',
  pregunta: '¿En qué documento está escrito cada cosa y cuándo llega a un compilador?',
  omite: [
    'Las fechas exactas de cada votación. Cada edición está en el año que da la página del comité, y cada compilador, en el que salió.',
    'Las correcciones de las demás ediciones. C90 tuvo dos y C11, una, y aquí solo están las tres de C99.',
    'Los demás documentos que el comité ha publicado aparte, como los de C para sistemas empotrados o el de código seguro.',
    'Las versiones de los compiladores que faltan. Solo están las que hacen falta para seguir a `_Countof`.',
  ],
  fuentes: [
    { recurso: PROYECTOS, lugar: '«Revision of the C standard» y «Milestones»' },
    { recurso: C23, lugar: 'anexo M' },
    { recurso: C2Y, lugar: 'portada y anexo M' },
    { recurso: C17, lugar: 'prólogo, §6.5.2.2, §6.11 y nota 182' },
    { recurso: C11, lugar: 'prólogo, §6.10.8 y anexo K' },
    { recurso: C99, lugar: 'portada, §6.4.6 y §7.26.9' },
    { recurso: RAZONES, lugar: '§0 y §6.4.9' },
    { recurso: RITCHIE, lugar: 'pp. 9 a 11' },
    { recurso: PROCEDENCIA, lugar: '§§1 a 4' },
    { recurso: APLAZAR, lugar: '§6.4' },
    { recurso: GCC, lugar: 'tablas de C2y, C23 y C17' },
    { recurso: CLANG, lugar: 'tablas de C2y y C17' },
  ],
  piezas: [
    {
      id: 'normas',
      padre: null,
      nombre: 'Normas',
      categoria: 'ilustracion',
      queEs: 'Las ediciones aprobadas y publicadas, de la más vieja a la más nueva.',
      porQue:
        'Son el único carril que no cambia hacia atrás. Una vez publicada, cada una se queda como está.',
      sinElla: 'Los compiladores no tendrían con qué compararse y volverían a ser cada uno de su manera.',
      termino: 'norma-publicada',
      cita: { recurso: PROYECTOS, lugar: '«Revision of the C standard»' },
    },
    {
      id: 'normas/kr',
      padre: 'normas',
      nombre: 'K&R',
      categoria: 'norma',
      queEs:
        'El libro de Kernighan y Ritchie, de 1978. No era una norma, aunque hizo de norma durante más de diez años.',
      porQue: 'Era la única descripción completa del lenguaje a la que se podía acudir.',
      sinElla: 'El primer comité no habría tenido un texto del que partir.',
      cita: { recurso: RITCHIE, lugar: '«Portability», p. 9' },
    },
    {
      id: 'normas/c89',
      padre: 'normas',
      nombre: 'C89 y C90',
      categoria: 'norma',
      queEs:
        'La primera norma, la de Estados Unidos en 1989 y la internacional en 1990. El lenguaje es el mismo.',
      porQue:
        'En 1982 el libro ya no describía el lenguaje que se usaba, y cada compilador llenaba los huecos a su manera.',
      sinElla: 'No habría prototipos en C ni una biblioteca que esté en todas partes.',
      cita: { recurso: RITCHIE, lugar: '«Standardization», pp. 10 y 11' },
    },
    {
      id: 'normas/c95',
      padre: 'normas',
      nombre: 'C95',
      categoria: 'norma',
      queEs:
        'Una enmienda de 1995 con cabeceras para caracteres anchos y otra forma de escribir algunos signos.',
      porQue:
        'Los caracteres de un byte no bastan para muchas lenguas, y hay juegos de caracteres en los que ni siquiera están las llaves.',
      cifras: [
        {
          nombre: '__STDC_VERSION__',
          valor: '199409L',
          categoria: 'norma',
          cita: { recurso: C17, lugar: 'nota 182' },
        },
      ],
      cita: { recurso: C23, lugar: 'anexo M.5' },
    },
    {
      id: 'normas/c99',
      padre: 'normas',
      nombre: 'C99',
      categoria: 'norma',
      queEs:
        'La segunda edición. Trajo `long long`, `<stdint.h>`, declaraciones en cualquier sitio y comentarios con `//`.',
      porQue: 'Diez años de extensiones de los compiladores pedían entrar en el texto común.',
      cifras: [
        {
          nombre: '__STDC_VERSION__',
          valor: '199901L',
          categoria: 'norma',
          cita: { recurso: C23, lugar: 'anexo M.5' },
        },
      ],
      cita: { recurso: C23, lugar: 'anexo M.5' },
    },
    {
      id: 'normas/correcciones',
      padre: 'normas',
      nombre: 'Las correcciones de C99',
      categoria: 'norma',
      queEs: 'Tres documentos cortos, de 2001, 2004 y 2007, que cambian frases de C99.',
      porQue:
        'Un texto de quinientas páginas se publica con erratas, y no se espera doce años para arreglarlas.',
      cita: { recurso: PROYECTOS, lugar: '«Milestones»' },
    },
    {
      id: 'normas/c11',
      padre: 'normas',
      nombre: 'C11',
      categoria: 'norma',
      queEs: 'La tercera edición. Hilos, variables atómicas, `_Generic` y el adiós a `gets`.',
      porQue:
        'Los ordenadores ya tenían varios núcleos y la norma no decía nada de dos hilos que tocan la misma variable.',
      cifras: [
        {
          nombre: '__STDC_VERSION__',
          valor: '201112L',
          categoria: 'norma',
          cita: { recurso: C23, lugar: 'anexo M.4' },
        },
      ],
      cita: { recurso: C23, lugar: 'anexo M.4' },
    },
    {
      id: 'normas/c17',
      padre: 'normas',
      nombre: 'C17',
      categoria: 'norma',
      queEs: 'La cuarta edición. Corrige las erratas de la tercera y no añade nada al lenguaje.',
      porQue: 'Una norma también tiene errores, y alguna vez hay que publicarla con ellos arreglados.',
      cifras: [
        {
          nombre: '__STDC_VERSION__',
          valor: '201710L',
          categoria: 'norma',
          cita: { recurso: C23, lugar: 'anexo M.3' },
        },
      ],
      cita: { recurso: C23, lugar: 'anexo M.3' },
    },
    {
      id: 'normas/c23',
      padre: 'normas',
      nombre: 'C23',
      categoria: 'norma',
      queEs:
        'La quinta y la última publicada, ISO/IEC 9899:2024. `nullptr`, `constexpr`, `#embed`, `_BitInt` y los paréntesis vacíos con otro significado.',
      porQue:
        'Juntó en un solo texto lo que se había ido probando y quitó dos cosas que se arrastraban desde 1978.',
      sinElla: '`area(3, 4)` seguiría compilando con `int area()`.',
      cifras: [
        {
          nombre: '__STDC_VERSION__',
          valor: '202311L',
          categoria: 'norma',
          cita: { recurso: C23, lugar: 'anexo M.2' },
        },
      ],
      cita: { recurso: C23, lugar: 'anexo M.2' },
    },
    {
      id: 'borradores',
      padre: null,
      nombre: 'Borradores',
      categoria: 'ilustracion',
      queEs:
        'Los documentos con la norma entera que el comité deja leer gratis. Cada uno lleva una N y un número. Cada paquete de un montón son quinientas páginas.',
      porQue: 'La norma se vende. El borrador más parecido se puede abrir en cualquier navegador.',
      termino: 'borrador-de-trabajo',
      cita: { recurso: PROYECTOS, lugar: '«Similar draft»' },
    },
    {
      id: 'borradores/n1256',
      padre: 'borradores',
      nombre: 'N1256',
      categoria: 'norma',
      queEs: 'C99 con sus tres correcciones ya puestas.',
      porQue: 'Para leer C99 sin tener al lado tres documentos más.',
      detalle: ['Tiene 552 páginas.'],
      cita: { recurso: PROYECTOS, lugar: '«Similar draft»' },
    },
    {
      id: 'borradores/n1570',
      padre: 'borradores',
      nombre: 'N1570',
      categoria: 'norma',
      queEs: 'El último borrador de C11 antes de publicarla.',
      porQue: 'Es el que se cita cuando se habla de C11.',
      detalle: ['Tiene 701 páginas.'],
      cita: { recurso: PROYECTOS, lugar: '«Similar draft»' },
    },
    {
      id: 'borradores/n2310',
      padre: 'borradores',
      nombre: 'N2310',
      categoria: 'norma',
      queEs: 'Un primer borrador de C23, casi idéntico a C17.',
      porQue: 'Es el que da el comité a quien busca el texto de C17.',
      detalle: ['Tiene 535 páginas.'],
      cita: { recurso: PROYECTOS, lugar: '«Similar draft»' },
    },
    {
      id: 'borradores/n3220',
      padre: 'borradores',
      nombre: 'N3220',
      categoria: 'norma',
      queEs:
        'El primer borrador de C2y. Se diferencia de C23 en una nota al pie, y por eso se usa para citarla.',
      porQue: 'Es el texto de C23 que se puede leer sin pagar.',
      detalle: ['Tiene 759 páginas.'],
      cita: { recurso: C23, lugar: 'portada' },
    },
    {
      id: 'borradores/n3998',
      padre: 'borradores',
      nombre: 'N3998',
      categoria: 'norma',
      queEs: 'Cómo iba C2y el 21 de octubre de 2026.',
      porQue: 'Quien hace un compilador necesita saber qué se ha aprobado ya.',
      sinElla: 'Cada equipo programaría la versión de la propuesta que tuviera a mano.',
      detalle: ['Tiene 793 páginas.'],
      cifras: [
        {
          nombre: '__STDC_VERSION__',
          valor: '202ymmL',
          categoria: 'norma',
          matiz: 'aún sin número',
          cita: { recurso: C2Y, lugar: 'anexo M.2' },
        },
      ],
      cita: { recurso: C2Y, lugar: 'portada, p. i' },
    },
    {
      id: 'aparte',
      padre: null,
      nombre: 'Aparte',
      categoria: 'ilustracion',
      queEs: 'Documentos de ISO que añaden algo a C sin tocar la norma.',
      porQue: 'Sirven para publicar una idea entera y ver si alguien la quiere.',
      termino: 'especificacion-tecnica',
      cita: { recurso: PROYECTOS, lugar: '«TS 6010» y siguientes' },
    },
    {
      id: 'aparte/tr24731',
      padre: 'aparte',
      nombre: 'TR 24731-1',
      categoria: 'norma',
      queEs: 'Versiones de `strcpy` y otras funciones que reciben también el tamaño del destino. De 2007.',
      porQue: 'Se escribía fuera de los arrays, y se quiso dar unas funciones que lo miraran.',
      cita: { recurso: PROYECTOS, lugar: '«TR 24731-1»' },
    },
    {
      id: 'aparte/ts18661',
      padre: 'aparte',
      nombre: 'TS 18661',
      categoria: 'norma',
      queEs: 'Coma flotante, en cinco partes publicadas entre 2014 y 2016.',
      porQue: 'La norma de coma flotante cambió mucho en 2008, y C11 seguía hablando de la de 1985.',
      cita: { recurso: PROYECTOS, lugar: '«TS 18661»' },
    },
    {
      id: 'aparte/ts6010',
      padre: 'aparte',
      nombre: 'TS 6010',
      categoria: 'norma',
      queEs: 'De qué objeto sale cada puntero, y qué se puede hacer con él. De mayo de 2025.',
      porQue: 'La norma no lo aclara, y cada compilador lo entendía de una manera.',
      capitulo: 'procedencia-de-punteros',
      cita: { recurso: PROYECTOS, lugar: '«TS 6010»' },
    },
    {
      id: 'aparte/ts25755',
      padre: 'aparte',
      nombre: 'TS 25755',
      categoria: 'norma',
      queEs:
        '`_Defer`, para dejar escrito al principio lo que hay que hacer al salir. Todavía es un borrador.',
      porQue: 'Cerrar y liberar por todos los caminos de una función es fácil de olvidar.',
      capitulo: 'raii',
      cita: { recurso: PROYECTOS, lugar: '«TS 25755»' },
    },
    {
      id: 'countof',
      padre: null,
      nombre: 'El viaje de `_Countof`',
      categoria: 'ilustracion',
      queEs: 'Las paradas de un operador, de propuesta a compilador.',
      porQue: 'Con un caso se ve que los carriles no avanzan a la vez.',
    },
    {
      id: 'countof/n3369',
      padre: 'countof',
      nombre: 'N3369',
      categoria: 'norma',
      queEs: 'La propuesta que entró en el borrador en el otoño de 2024. El operador se llamaba `_Lengthof`.',
      porQue: 'Contar elementos dividiendo tamaños da un número falso si lo que hay es un puntero.',
      sinElla: 'No habría operador al que cambiarle el nombre.',
      cita: { recurso: C2Y, lugar: 'portada, p. ii' },
    },
    {
      id: 'countof/n3469',
      padre: 'countof',
      nombre: 'N3469',
      categoria: 'norma',
      queEs: 'La que le cambió el nombre en febrero de 2025 y añadió la cabecera `<stdcountof.h>`.',
      porQue: 'Antes se hizo una encuesta sobre el nombre, y el título de la propuesta lo cuenta.',
      sinElla: 'Habría que escribir `_Lengthof`.',
      cita: { recurso: C2Y, lugar: 'portada, p. iii' },
    },
    {
      id: 'countof/clang21',
      padre: 'countof',
      nombre: 'Clang 21',
      categoria: 'implementacion',
      queEs: 'El primer Clang que lo compila.',
      porQue: 'Su equipo lo programó con C2y todavía abierto.',
      cita: { recurso: CLANG, lugar: '«_Countof operator»' },
    },
    {
      id: 'countof/gcc16',
      padre: 'countof',
      nombre: 'GCC 16',
      categoria: 'implementacion',
      queEs: 'La versión de GCC en la que llega. En la 15.2 no está.',
      porQue:
        'Cada equipo elige por dónde empieza. GCC 15 ya tenía las declaraciones en `if` y los bucles con nombre.',
      cita: { recurso: GCC, lugar: '«_Countof»' },
    },
    {
      id: 'programa',
      padre: null,
      nombre: 'Un programa',
      categoria: 'ilustracion',
      queEs: 'Un trozo de C que va de edición en edición, con lo que cada una dice de él.',
      porQue: 'El mismo texto puede ser correcto en una, estar prohibido en otra o dar otro resultado.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'normas',
      hacia: 'programa',
      explicacion: 'La que se elige al compilar dice qué líneas valen y qué hace cada una.',
    },
    {
      tipo: 'precede',
      desde: 'normas/kr',
      hacia: 'normas/c89',
      explicacion: 'El comité partió del apéndice A del libro.',
    },
    {
      tipo: 'precede',
      desde: 'normas/c89',
      hacia: 'normas/c95',
      explicacion: 'La enmienda se escribió sobre C90.',
    },
    {
      tipo: 'precede',
      desde: 'normas/c95',
      hacia: 'normas/c99',
      explicacion: 'C99 se tragó la enmienda entera.',
    },
    {
      tipo: 'transforma',
      desde: 'normas/correcciones',
      hacia: 'normas/c99',
      explicacion: 'Cambian frases suyas, y desde entonces C99 es el texto de 1999 con ellas puestas.',
    },
    {
      tipo: 'precede',
      desde: 'normas/correcciones',
      hacia: 'borradores/n1256',
      explicacion: 'Este documento las lleva ya dentro del texto.',
    },
    {
      tipo: 'precede',
      desde: 'normas/c99',
      hacia: 'normas/c11',
      explicacion: 'La tercera edición sustituyó a la segunda.',
    },
    {
      tipo: 'precede',
      desde: 'normas/c11',
      hacia: 'normas/c17',
      explicacion: 'El mismo lenguaje con el texto corregido.',
    },
    {
      tipo: 'precede',
      desde: 'normas/c17',
      hacia: 'normas/c23',
      explicacion: 'La quinta edición sustituyó a la cuarta.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n1256',
      hacia: 'normas/c99',
      explicacion: 'Dice lo mismo que C99 con sus tres correcciones.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n1570',
      hacia: 'normas/c11',
      explicacion: 'Es el borrador que más se le parece.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n2310',
      hacia: 'normas/c17',
      explicacion: 'Es el borrador que más se le parece, aunque se escribió para la edición siguiente.',
    },
    {
      tipo: 'describe',
      desde: 'borradores/n3220',
      hacia: 'normas/c23',
      explicacion: 'Solo cambia una nota al pie.',
    },
    {
      tipo: 'precede',
      desde: 'borradores/n3220',
      hacia: 'borradores/n3998',
      explicacion: 'Entre los dos están todos los cambios aprobados de 2024 a 2026.',
    },
    {
      tipo: 'transforma',
      desde: 'aparte/tr24731',
      hacia: 'normas/c11',
      explicacion: 'Se convirtió en su anexo K, que es opcional.',
    },
    {
      tipo: 'transforma',
      desde: 'aparte/ts18661',
      hacia: 'normas/c23',
      explicacion: 'Las tres primeras partes entraron enteras y la cuarta, a medias.',
    },
    {
      tipo: 'describe',
      desde: 'aparte/ts6010',
      hacia: 'normas/c17',
      explicacion: 'Está escrita como una lista de cambios sobre su texto.',
    },
    {
      tipo: 'describe',
      desde: 'aparte/ts25755',
      hacia: 'normas/c23',
      explicacion: 'Parte de su texto y le añade una orden.',
    },
    {
      tipo: 'precede',
      desde: 'countof/n3369',
      hacia: 'countof/n3469',
      explicacion: 'Primero se aceptó el operador y después se le cambió el nombre.',
    },
    {
      tipo: 'alimenta',
      desde: 'countof/n3469',
      hacia: 'borradores/n3998',
      explicacion: 'Le da el nombre y el texto del operador.',
    },
    {
      tipo: 'necesita',
      desde: 'countof/clang21',
      hacia: 'countof/n3469',
      explicacion: 'Usa el nombre que fijó esta propuesta.',
    },
    {
      tipo: 'necesita',
      desde: 'countof/gcc16',
      hacia: 'countof/n3469',
      explicacion: 'Usa el nombre que fijó esta propuesta.',
    },
  ],
  recorridos: [
    {
      id: 'de-una-edicion-a-otra',
      titulo: 'De un libro a la quinta edición',
      pasos: [
        { pieza: 'normas/kr', texto: 'En 1978, el lenguaje era lo que decía un libro.' },
        {
          pieza: 'normas/c89',
          texto:
            'En 1989, un comité puso las reglas por escrito, y con ellas una biblioteca que tenía que estar en todas las máquinas.',
        },
        {
          pieza: 'normas/c99',
          texto: 'Diez años después entraron las extensiones que todos usaban, como el entero de 64 bits.',
        },
        {
          pieza: 'normas/c11',
          texto:
            'Con varios núcleos en cada ordenador, en 2011 hubo que decir qué pasa cuando dos hilos tocan la misma variable.',
        },
        {
          pieza: 'normas/c17',
          texto: 'La de 2018 solo corrigió, porque lo que hacía falta era un texto limpio.',
        },
        {
          pieza: 'normas/c23',
          texto: 'La de 2024 añadió mucho y retiró dos cosas que venían del libro de 1978.',
        },
      ],
    },
    {
      id: 'dos-argumentos-de-mas',
      titulo: 'Dos argumentos para una función que no recibe ninguno',
      pasos: [
        {
          pieza: 'normas/kr',
          texto:
            'En 1978, `int area();` dice que la función devuelve un `int` y calla qué recibe, así que cuando el compilador ve `area(3, 4)` no tiene con qué comparar.',
        },
        {
          pieza: 'normas/c89',
          texto:
            'En 1989 ya se puede escribir `int area(void)`, que dice que no recibe nada. Los paréntesis vacíos siguen callándoselo, aunque se avisa de que algún día se quitarán.',
        },
        {
          pieza: 'normas/c17',
          texto:
            'En 2018 siguen ahí. Sobran dos argumentos y el programa se hace igual, sin que GCC 15.2 diga nada, y Clang 21 avisa de que en C23 no valdrá.',
        },
        {
          pieza: 'normas/c23',
          texto:
            'En C23, `int area()` dice lo mismo que `int area(void)`, así que ya hay con qué comparar y el compilador tiene que avisar.',
        },
      ],
    },
    {
      id: 'una-linea-y-dos-cuentas',
      titulo: 'Una línea que da 4 y después da 13',
      pasos: [
        {
          pieza: 'normas/c89',
          texto:
            'En C89, la primera barra divide, y la segunda abre con el asterisco un comentario que acaba en `*/`. Queda 12 / 4 + 1, que son 4.',
        },
        {
          pieza: 'normas/c99',
          texto:
            'En C99, dos barras seguidas empiezan un comentario que se lleva el resto del renglón, y el 4 se va con él. Queda 12 + 1, que son 13.',
        },
      ],
    },
    {
      id: 'el-final-de-gets',
      titulo: 'Una función que se retira en dos pasos',
      pasos: [
        {
          pieza: 'normas/c99',
          texto:
            '`gets(v)` lee un renglón y lo guarda en el array `v`. No hay forma de decirle cuántas letras caben, y aun así está en la biblioteca.',
        },
        {
          pieza: 'borradores/n1256',
          texto:
            'En 2007, el texto de C99 con sus correcciones la declara obsoleta. Todavía se puede usar, pero con el aviso de que quizá la quiten.',
        },
        {
          pieza: 'normas/c11',
          texto: 'En C11 ya no está, y hay que escribir `fgets`, que sí recibe el tamaño.',
        },
      ],
    },
    {
      id: 'con-una-edicion-de-antes',
      titulo: 'Un programa de ahora con una edición de antes',
      pasos: [
        {
          pieza: 'normas/c23',
          texto: '`constexpr int LADOS = 3;` hace una constante, y como es de C23, con `-std=c23` compila.',
        },
        {
          pieza: 'normas/c17',
          texto:
            'Con `-std=c17`, el mismo archivo no compila. Allí `constexpr` no es nada, así que el compilador cree que es un nombre tuyo, y GCC 15.2 contesta que delante de `int` falta un punto y coma.',
        },
        {
          pieza: 'normas/c99',
          texto:
            'Más atrás pasa igual con otra línea, porque un bucle solo puede declarar su contador entre los paréntesis desde C99.',
        },
        {
          pieza: 'normas/c89',
          texto:
            'Con `-std=c89`, GCC lo rechaza, aunque esta vez el mensaje sí habla de ediciones y dice que eso solo vale en C99 o en C11.',
        },
      ],
    },
    {
      id: 'que-numero-contesta',
      titulo: 'Qué contesta cada una a `__STDC_VERSION__`',
      pasos: [
        {
          pieza: 'normas/c89',
          texto:
            'La primera norma no tiene ese nombre, y aun así se puede preguntar. En un `#if`, un nombre que no existe vale 0, así que `#if __STDC_VERSION__ >= 199901L` contesta que no.',
        },
        {
          pieza: 'normas/c95',
          texto: 'La enmienda lo inventa y le da 199409, que es un año y un mes, septiembre de 1994.',
        },
        { pieza: 'normas/c99', texto: 'En C99 vale 199901, y ahí la misma pregunta contesta que sí.' },
        { pieza: 'normas/c11', texto: 'En C11, 201112, diciembre de 2011.' },
        {
          pieza: 'normas/c17',
          texto: 'En C17, 201710, y de ahí sale el nombre de la edición, aunque se publicó en 2018.',
        },
        {
          pieza: 'normas/c23',
          texto: 'En C23, 202311, que es lo que contesta hoy GCC 15.2 si no le pides ninguna.',
        },
        {
          pieza: 'borradores/n3998',
          texto: 'El borrador de la siguiente lleva letras donde irán las cifras que aún no se saben.',
        },
      ],
    },
    {
      id: 'tres-correcciones',
      titulo: 'C99 y sus tres correcciones, en un solo texto',
      pasos: [
        {
          pieza: 'normas/c99',
          texto: 'C99 sale en 1999 y, como cualquier texto de más de quinientas páginas, lleva fallos.',
        },
        {
          pieza: 'normas/correcciones',
          texto:
            'En 2001 se publica la primera corrección, y para saber qué dice C99 ya hacen falta dos documentos.',
        },
        { pieza: 'normas/correcciones', texto: 'Con la segunda, de 2004, son tres.' },
        {
          pieza: 'normas/correcciones',
          texto: 'Y con la tercera, de 2007, cuatro documentos para una sola norma.',
        },
        {
          pieza: 'borradores/n1256',
          texto: 'El comité las mete en el texto y deja leer el resultado, que es N1256. Con ese solo basta.',
        },
      ],
    },
    {
      id: 'un-operador',
      titulo: 'Un operador, de la propuesta al compilador',
      pasos: [
        {
          pieza: 'countof/n3369',
          texto:
            'En el otoño de 2024, el comité acepta un operador que cuenta los elementos de un array y se llama `_Lengthof`.',
        },
        {
          pieza: 'countof/n3469',
          texto:
            'En febrero de 2025 pasa a llamarse `_Countof`, porque en C la longitud de un texto no cuenta el cero del final y este operador sí.',
        },
        {
          pieza: 'countof/clang21',
          texto: 'Clang 21 es el primero que lo compila, y solo conoce el nombre nuevo.',
        },
        { pieza: 'countof/gcc16', texto: 'GCC lo tiene desde la 16. En la 15.2 no está.' },
        {
          pieza: 'borradores/n3998',
          texto:
            'En octubre de 2026 está en el §6.5.4.5 del borrador, pero en una norma publicada no estará hasta la edición siguiente.',
        },
      ],
    },
    {
      id: 'por-fuera',
      titulo: 'Lo que entró por la puerta de al lado',
      pasos: [
        {
          pieza: 'aparte/tr24731',
          texto:
            'En 2007 se publican aparte unas funciones de copiar texto a las que se les dice cuánto cabe en el destino.',
        },
        {
          pieza: 'normas/c11',
          texto:
            'C11 las mete en su anexo K, que es opcional, y la biblioteca de C de casi todos los Linux no las trae.',
        },
        { pieza: 'aparte/ts18661', texto: 'La coma flotante se publica también aparte, en cinco partes.' },
        { pieza: 'normas/c23', texto: 'C23 adopta tres partes enteras y un trozo de otra.' },
      ],
    },
    {
      id: 'los-que-esperan',
      titulo: 'Dos que todavía están fuera',
      pasos: [
        {
          pieza: 'aparte/ts6010',
          texto:
            'En mayo de 2025 se publica cómo saber de qué variable salió un puntero. Está escrito como una lista de cambios sobre C17, y de ahí el hilo.',
        },
        {
          pieza: 'aparte/ts25755',
          texto:
            '`_Defer` es de 2026 y parte ya de C23. Todavía es un borrador, y ninguna edición lleva ninguna de las dos cosas.',
        },
      ],
    },
  ],
};

export default lamina;
