import type { Lamina } from '#dominio/anatomia/lamina.ts';

const wheeler = (lugar: string) => ({ recurso: '05-2009-wheeler-diverse-double-compiling', lugar });
const BCPL = { recurso: '05-2023-richards-bcpl-cintsys-manual', lugar: '§8, p. 181' };
const EN_1967 = { recurso: '05-2023-richards-bcpl-cintsys-manual', lugar: 'p. vii' };
const GCC = { recurso: '06-2026-gcc-internals-manual-gccint', lugar: 'p. 69' };
const EN_CMASMAS = { recurso: '06-2026-gcc-internals-manual-gccint', lugar: '§15.6, p. 347' };
const COMPARAR = { recurso: '06-2026-gcc-internals-manual-gccint', lugar: 'p. 70' };
const WIRTH = { recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§5.5, p. 24' };
const CRUZADOS = { recurso: '06-2005-wirth-compiler-construction-part1', lugar: 'p. 8' };
const RITCHIE = { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'p. 5' };
const THOMPSON = { recurso: '05-1984-thompson-reflections-on-trusting-trust', lugar: 'pp. 762 y 763' };

const lamina: Lamina = {
  id: 'lam-diagramas-en-t',
  titulo: 'Compiladores en forma de T',
  pregunta: '¿Con qué se compila un compilador?',
  omite: [
    'Las bibliotecas, el ensamblador y el enlazador, que hacen falta para que lo compilado se ejecute.',
    'La máquina en la que se ejecuta cada compilación. En la mudanza, las dos se hacen en la vieja.',
    'El lenguaje auxiliar al que se tradujo a mano el primer compilador de Pascal, del que Wirth no da el nombre.',
  ],
  fuentes: [
    wheeler('§4.1 y §4.2, pp. 31 a 34'),
    EN_1967,
    BCPL,
    GCC,
    COMPARAR,
    EN_CMASMAS,
    WIRTH,
    CRUZADOS,
    RITCHIE,
    THOMPSON,
  ],
  piezas: [
    {
      id: 't',
      padre: null,
      nombre: 'Un compilador',
      categoria: 'ilustracion',
      queEs:
        'Tres lenguajes puestos en una T. En un brazo va el que lee, en el otro el que escribe y en el pie el suyo.',
      porQue: 'Con las tres letras se ve si dos compiladores encajan.',
      cita: wheeler('§4.1, p. 31'),
    },
    {
      id: 't/de',
      padre: 't',
      nombre: 'El que lee',
      ingles: 'source language',
      categoria: 'ilustracion',
      queEs: 'El lenguaje de los programas que se le dan.',
      porQue: 'Aquí se apoya el pie de lo que se compila, y tienen que ser el mismo.',
    },
    {
      id: 't/a',
      padre: 't',
      nombre: 'El que escribe',
      ingles: 'target language',
      categoria: 'ilustracion',
      queEs: 'El lenguaje en el que deja lo que ha traducido. Suele ser el de un procesador.',
      porQue: 'Es el pie que tendrá lo que salga.',
    },
    {
      id: 't/en',
      padre: 't',
      nombre: 'En el que está escrito',
      ingles: 'implementation language',
      categoria: 'ilustracion',
      queEs: 'El lenguaje de su propio código. Si es el de la máquina, se puede ejecutar.',
      porQue: 'Es lo único que cambia al compilarlo.',
    },
    {
      id: 'mudanza',
      padre: null,
      nombre: 'La mudanza de BCPL',
      categoria: 'observacion',
      queEs: 'Llevar el compilador de la máquina A, donde funciona, a la B, donde no hay nada.',
      porQue: 'Solo se escribe a mano la parte que genera el código de B.',
      cita: BCPL,
    },
    {
      id: 'mudanza/viejo',
      padre: 'mudanza',
      nombre: 'El que ya funciona, BCPL a A, en A',
      categoria: 'observacion',
      queEs: 'El ejecutable de la máquina de siempre.',
      porQue: 'Es lo único que sabe leer BCPL.',
      sinElla: 'La fuente nueva sería un texto que no puede compilar nadie.',
    },
    {
      id: 'mudanza/fuente',
      padre: 'mudanza',
      nombre: 'La fuente nueva, BCPL a B, en BCPL',
      categoria: 'observacion',
      queEs: 'El mismo compilador, con otro generador de código.',
      porQue: 'La parte que lee BCPL y escribe OCODE no se ha tocado.',
      sinElla: 'Habría que escribir el compilador entero en el lenguaje de B.',
      cita: BCPL,
    },
    {
      id: 'mudanza/cruzado',
      padre: 'mudanza',
      nombre: 'El cruzado, BCPL a B, en A',
      categoria: 'observacion',
      queEs: 'Lo que sale de compilar la fuente nueva con el viejo.',
      porQue: 'Se ejecuta en A y escribe para B.',
      sinElla: 'No habría nada que escribiera instrucciones de B.',
      termino: 'compilacion-cruzada',
    },
    {
      id: 'mudanza/nuevo',
      padre: 'mudanza',
      nombre: 'El que se copia a B, BCPL a B, en B',
      categoria: 'observacion',
      queEs: 'Lo que sale de compilar la misma fuente con el cruzado.',
      porQue: 'Este ya se ejecuta en B, y desde allí puede compilarse a sí mismo.',
    },
    {
      id: 'pascal',
      padre: null,
      nombre: 'El primer compilador de Pascal',
      categoria: 'observacion',
      queEs:
        'El de Wirth y su equipo, de 1969. Estaba escrito en Pascal y no había otro con el que compilarlo.',
      porQue: 'La primera vez hizo de compilador una persona.',
      termino: 'arranque-de-un-compilador',
      cita: WIRTH,
    },
    {
      id: 'pascal/fuente',
      padre: 'pascal',
      nombre: 'La fuente, en Pascal',
      categoria: 'observacion',
      queEs: 'El compilador, escrito sin haberlo podido probar ni una vez.',
      porQue: 'Un intento anterior, en Fortran, no se pudo pasar a Pascal.',
      sinElla: 'No habría nada que traducir.',
      cita: WIRTH,
    },
    {
      id: 'pascal/a-mano',
      padre: 'pascal',
      nombre: 'La copia hecha a mano',
      categoria: 'observacion',
      queEs: 'El mismo programa, traducido a un lenguaje sencillo que sí tenía compilador.',
      porQue: 'La hizo uno del equipo, en su casa, en dos semanas.',
      sinElla: 'La fuente en Pascal seguiría sin que nadie la pudiera leer.',
      cita: WIRTH,
    },
    {
      id: 'pascal/primero',
      padre: 'pascal',
      nombre: 'El que se compiló a sí mismo',
      categoria: 'observacion',
      queEs: 'Lo que salió de compilar la fuente con la copia hecha a mano.',
      porQue: 'Desde aquí la copia ya no hacía falta, y la tiraron.',
      cita: WIRTH,
    },
    {
      id: 'gcc',
      padre: null,
      nombre: 'Las tres etapas de GCC',
      categoria: 'implementacion',
      queEs: 'La misma fuente, compilada tres veces seguidas.',
      porQue: 'La tercera no hace falta para tener el compilador. Es la prueba.',
      cita: GCC,
    },
    {
      id: 'gcc/el-de-antes',
      padre: 'gcc',
      nombre: 'El que había en la máquina',
      categoria: 'implementacion',
      queEs: 'Cualquier compilador que entienda la fuente.',
      porQue: 'Con él se empieza y luego se olvida.',
      sinElla: 'No habría con qué hacer la primera etapa.',
      cita: GCC,
    },
    {
      id: 'gcc/fuente',
      padre: 'gcc',
      nombre: 'La fuente de GCC',
      categoria: 'implementacion',
      queEs: 'La de la versión que se quiere tener.',
      porQue: 'Es la misma en las tres etapas.',
      sinElla: 'No habría nada que compilar.',
    },
    {
      id: 'gcc/una',
      padre: 'gcc',
      nombre: 'Etapa 1',
      ingles: 'stage 1',
      categoria: 'implementacion',
      queEs: 'GCC, con el código máquina escrito por el compilador de antes.',
      porQue: 'Hace lo que tiene que hacer, y a lo mejor despacio.',
      sinElla: 'La segunda etapa tendría que hacerla también el de antes.',
    },
    {
      id: 'gcc/dos',
      padre: 'gcc',
      nombre: 'Etapa 2',
      ingles: 'stage 2',
      categoria: 'implementacion',
      queEs: 'GCC, con el código máquina escrito por GCC.',
      porQue: 'Del compilador de antes ya no queda ninguna instrucción.',
      sinElla: 'No habría con qué hacer la tercera, ni nada con lo que compararla.',
    },
    {
      id: 'gcc/tres',
      padre: 'gcc',
      nombre: 'Etapa 3',
      ingles: 'stage 3',
      categoria: 'implementacion',
      queEs: 'Otra vez lo mismo, hecho por la etapa 2.',
      porQue: 'Tiene que salir igual que ella. `make compare` lo mira.',
      cita: COMPARAR,
    },
    {
      id: 'caminos',
      padre: null,
      nombre: 'La doble compilación de Wheeler',
      ingles: 'diverse double-compiling',
      categoria: 'observacion',
      queEs: 'Un compilador del que se duda y otro distinto, los dos con la misma fuente.',
      porQue: 'Si el dudoso sale de esa fuente, por el otro camino se tiene que llegar a él.',
      cita: wheeler('§4.2, pp. 32 a 34'),
    },
    {
      id: 'caminos/dudoso',
      padre: 'caminos',
      nombre: 'El dudoso',
      categoria: 'observacion',
      queEs: 'Un ejecutable. Dicen que sale de la fuente que lo acompaña.',
      porQue: 'Es lo que se quiere comprobar.',
      cita: wheeler('p. 33'),
    },
    {
      id: 'caminos/fuente',
      padre: 'caminos',
      nombre: 'Su fuente',
      categoria: 'observacion',
      queEs: 'El texto del que dicen que sale.',
      porQue: 'Se puede leer, y se compila dos veces.',
      sinElla: 'No habría nada que compilar por el otro camino.',
    },
    {
      id: 'caminos/otro',
      padre: 'caminos',
      nombre: 'El de confianza',
      ingles: 'trusted compiler',
      categoria: 'observacion',
      queEs: 'Un compilador del mismo lenguaje, hecho por otros.',
      porQue: 'Puede ser lento y malo. Basta con que no tenga la misma trampa.',
      sinElla: 'Solo quedaría compilarlo consigo mismo, y así la trampa se copia.',
      cita: wheeler('§4.3, pp. 35 y 36'),
    },
    {
      id: 'caminos/aparte',
      padre: 'caminos',
      nombre: 'La primera compilación',
      categoria: 'observacion',
      queEs: 'La fuente, compilada por el de confianza.',
      porQue: 'Hace lo mismo que el dudoso y sus bytes son otros, porque los ha escrito otro.',
      sinElla: 'No habría con qué hacer la segunda.',
    },
    {
      id: 'caminos/comprobado',
      padre: 'caminos',
      nombre: 'La segunda',
      categoria: 'observacion',
      queEs: 'La misma fuente, compilada por lo que ha salido de la primera.',
      porQue: 'Aquí sí tiene que coincidir con el dudoso, byte a byte.',
      cita: wheeler('§4.2, p. 33'),
    },
  ],
  relaciones: [
    {
      tipo: 'acuerda',
      desde: 't/en',
      hacia: 't/de',
      explicacion:
        'Para compilar un compilador con otro, el pie del primero y este brazo del segundo tienen que decir lo mismo.',
    },
    {
      tipo: 'transforma',
      desde: 't/a',
      hacia: 't/en',
      explicacion: 'Lo que pone en este brazo es el pie de todo lo que él compile.',
    },
    {
      tipo: 'transforma',
      desde: 'mudanza/fuente',
      hacia: 'mudanza/cruzado',
      explicacion: 'La primera vez la compila el viejo.',
    },
    {
      tipo: 'necesita',
      desde: 'mudanza/cruzado',
      hacia: 'mudanza/viejo',
      explicacion: 'Lo ha compilado él, y por eso se ejecuta en A.',
    },
    {
      tipo: 'transforma',
      desde: 'mudanza/fuente',
      hacia: 'mudanza/nuevo',
      explicacion: 'La segunda vez la compila el cruzado.',
    },
    {
      tipo: 'necesita',
      desde: 'mudanza/nuevo',
      hacia: 'mudanza/cruzado',
      explicacion: 'Lo ha compilado él, y por eso se ejecuta en B.',
    },
    {
      tipo: 'transforma',
      desde: 'pascal/fuente',
      hacia: 'pascal/a-mano',
      explicacion: 'La traduce una persona.',
    },
    {
      tipo: 'transforma',
      desde: 'pascal/fuente',
      hacia: 'pascal/primero',
      explicacion: 'Ahora la traduce un programa.',
    },
    {
      tipo: 'necesita',
      desde: 'pascal/primero',
      hacia: 'pascal/a-mano',
      explicacion: 'Lo ha compilado ella.',
    },
    { tipo: 'transforma', desde: 'gcc/fuente', hacia: 'gcc/una', explicacion: 'La compila el que había.' },
    {
      tipo: 'necesita',
      desde: 'gcc/una',
      hacia: 'gcc/el-de-antes',
      explicacion: 'Su código máquina lo ha escrito él.',
    },
    { tipo: 'necesita', desde: 'gcc/dos', hacia: 'gcc/una', explicacion: 'La compila la primera.' },
    { tipo: 'necesita', desde: 'gcc/tres', hacia: 'gcc/dos', explicacion: 'La compila la segunda.' },
    {
      tipo: 'equivale',
      desde: 'gcc/dos',
      hacia: 'gcc/tres',
      explicacion: 'Si todo va bien, son los mismos bytes.',
    },
    {
      tipo: 'transforma',
      desde: 'caminos/fuente',
      hacia: 'caminos/aparte',
      explicacion: 'La compila el de confianza.',
    },
    {
      tipo: 'necesita',
      desde: 'caminos/aparte',
      hacia: 'caminos/otro',
      explicacion: 'Sus bytes los ha escrito él.',
    },
    {
      tipo: 'transforma',
      desde: 'caminos/fuente',
      hacia: 'caminos/comprobado',
      explicacion: 'La compila lo que acaba de salir.',
    },
    {
      tipo: 'necesita',
      desde: 'caminos/comprobado',
      hacia: 'caminos/aparte',
      explicacion: 'Sale de él, y tiene los bytes que escribiría el dudoso.',
    },
    {
      tipo: 'equivale',
      desde: 'caminos/comprobado',
      hacia: 'caminos/dudoso',
      explicacion: 'Coinciden si el dudoso sale de esa fuente. Si no, hay algo que la fuente no cuenta.',
    },
  ],
  recorridos: [
    {
      id: 'cambia-el-pie',
      titulo: 'Compilar un compilador',
      pasos: [
        {
          pieza: 't/en',
          texto: 'Recién escrito es un texto en C. Lo que dice se puede leer, y ninguna máquina lo ejecuta.',
        },
        { pieza: 't/en', texto: 'Pasa por un compilador que escribe x86. Solo ha cambiado el pie.' },
        {
          pieza: 't/en',
          texto: 'Con otro que escriba ARM, el pie es ARM. Este corre en un ARM y sigue escribiendo x86.',
        },
      ],
    },
    {
      id: 'tres-que-existen',
      titulo: 'Tres que existen',
      pasos: [
        {
          pieza: 't',
          texto: 'El gcc de un ordenador corriente. Lee C, escribe x86 y está hecho de instrucciones x86.',
        },
        {
          pieza: 't/a',
          texto: 'clang, cuando se le pide `--target=aarch64-linux-gnu`. Corre aquí y escribe para un ARM.',
        },
        {
          pieza: 't/de',
          texto:
            'El primer compilador de arroba, el lenguaje de este capítulo. Escribe C, y del resto se encarga gcc.',
        },
      ],
    },
    {
      id: 'mudarse',
      titulo: 'De la máquina A a la B',
      pasos: [
        { pieza: 'mudanza/viejo', texto: 'En A hay un compilador que funciona.' },
        { pieza: 'mudanza/fuente', texto: 'Se le cambia el generador de código. Está escrita en BCPL.' },
        { pieza: 'mudanza/cruzado', texto: 'El viejo la compila. Sale uno que corre en A y escribe para B.' },
        { pieza: 'mudanza/nuevo', texto: 'El cruzado compila la misma fuente. Este tiene la B en el pie.' },
        { pieza: 'mudanza/nuevo', texto: 'Se copia a la máquina B, y allí se ejecuta.' },
      ],
    },
    {
      id: 'copiar-el-cruzado',
      titulo: 'Copiar demasiado pronto',
      pasos: [
        { pieza: 'mudanza/cruzado', texto: 'Con una sola compilación ya sale uno que escribe para B.' },
        { pieza: 'mudanza/cruzado', texto: 'Lo copias a B y no corre. El pie dice A.' },
        {
          pieza: 'mudanza/nuevo',
          texto: 'Falta una vuelta, y hay que darla en A. De ella sale el del pie B.',
        },
      ],
    },
    {
      id: 'empezar-por-la-b',
      titulo: 'Empezar por la B',
      pasos: [
        { pieza: 'mudanza/fuente', texto: 'La fuente nueva se copia derecha a la máquina nueva.' },
        { pieza: 'mudanza/fuente', texto: 'Allí es un texto que nadie sabe leer.' },
        { pieza: 'mudanza/viejo', texto: 'En A sí lo hay, y por eso se empieza en ella.' },
      ],
    },
    {
      id: 'con-un-compilador-de-c',
      titulo: 'Con un compilador de otro lenguaje',
      pasos: [
        { pieza: 'mudanza/fuente', texto: 'Imagina que en A solo hubiera un compilador de C.' },
        { pieza: 'mudanza/fuente', texto: 'Un pie que dice BCPL no encaja en un brazo que dice C.' },
      ],
    },
    {
      id: 'un-ano-despues',
      titulo: 'Un año después, en la B',
      pasos: [
        { pieza: 'mudanza/nuevo', texto: 'En B hay ya un compilador, y la máquina A se puede apagar.' },
        { pieza: 'mudanza/fuente', texto: 'Le añades algo al lenguaje. La fuente ha cambiado y está en B.' },
        { pieza: 'mudanza/nuevo', texto: 'La compila el que hay, y sale el de la versión siguiente.' },
      ],
    },
    {
      id: 'dos-semanas-en-casa',
      titulo: 'Dos semanas en casa',
      pasos: [
        {
          pieza: 'pascal/fuente',
          texto: 'El compilador de Pascal está escrito en Pascal, y no hay ninguno.',
        },
        { pieza: 'pascal/a-mano', texto: 'Uno del equipo lo traduce a mano a otro lenguaje.' },
        { pieza: 'pascal/primero', texto: 'La copia compila la fuente, y sale un compilador de Pascal.' },
        { pieza: 'pascal/primero', texto: 'La copia se tira. A partir de aquí la fuente la compila él.' },
      ],
    },
    {
      id: 'primero-en-fortran',
      titulo: 'El intento anterior',
      pasos: [
        { pieza: 'pascal/fuente', texto: 'El primero lo escribieron en Fortran, que sí tenía compilador.' },
        { pieza: 'pascal/fuente', texto: 'Después había que pasarlo a Pascal, y no hubo manera.' },
        { pieza: 'pascal/fuente', texto: 'Lo volvieron a escribir desde el principio, ya en Pascal.' },
      ],
    },
    {
      id: 'un-error-en-la-copia',
      titulo: 'Si la copia llevara un error',
      pasos: [
        { pieza: 'pascal/a-mano', texto: 'Imagina que al copiar se cuela un número mal puesto. Es el cubo.' },
        { pieza: 'pascal/primero', texto: 'La fuente está bien, y lo que sale lleva el error.' },
        { pieza: 'pascal/primero', texto: 'Sin la copia el error sigue ahí, y en la fuente no se ve.' },
      ],
    },
    {
      id: 'tres-etapas',
      titulo: 'Tres veces lo mismo',
      pasos: [
        { pieza: 'gcc/el-de-antes', texto: 'El que hay en la máquina compila la fuente.' },
        { pieza: 'gcc/una', texto: 'Lo que sale es GCC, y sus instrucciones las ha escrito otro.' },
        { pieza: 'gcc/dos', texto: 'Compila la misma fuente. Ahora las ha escrito GCC.' },
        { pieza: 'gcc/tres', texto: 'La segunda la compila otra vez.' },
        { pieza: 'gcc/tres', texto: 'Se comparan las dos últimas, y son iguales byte a byte.' },
      ],
    },
    {
      id: 'la-primera-con-la-segunda',
      titulo: 'La primera y la segunda',
      pasos: [
        { pieza: 'gcc/dos', texto: 'Dos etapas hechas, con la misma fuente las dos.' },
        {
          pieza: 'gcc/una',
          texto: 'No son iguales, y está bien. Cada una la ha escrito un compilador distinto.',
        },
      ],
    },
    {
      id: 'no-salen-iguales',
      titulo: 'Cuando no salen iguales',
      pasos: [
        { pieza: 'gcc/dos', texto: 'Imagina que el compilador deja escrita la hora en lo que compila.' },
        { pieza: 'gcc/tres', texto: 'La tercera lleva otra hora, y ya no son el mismo archivo.' },
        { pieza: 'gcc/tres', texto: 'Sin la hora vuelven a coincidir. No había nada mal traducido.' },
      ],
    },
    {
      id: 'iguales-y-mal',
      titulo: 'Iguales, y con un error',
      pasos: [
        {
          pieza: 'gcc/fuente',
          texto: 'La fuente traduce mal una cosa que el propio GCC no usa. Es el cubo.',
        },
        { pieza: 'gcc/una', texto: 'La primera etapa sale con él.' },
        { pieza: 'gcc/tres', texto: 'Las tres lo llevan, y las dos últimas son iguales.' },
      ],
    },
    {
      id: 'dos-caminos',
      titulo: 'Por el otro camino',
      pasos: [
        { pieza: 'caminos/dudoso', texto: 'Te dan un ejecutable.' },
        { pieza: 'caminos/fuente', texto: 'Y la fuente de la que dicen que sale.' },
        { pieza: 'caminos/otro', texto: 'Buscas otro compilador del mismo lenguaje, hecho por otra gente.' },
        { pieza: 'caminos/aparte', texto: 'Compila la fuente. Sus bytes no se pueden comparar todavía.' },
        {
          pieza: 'caminos/comprobado',
          texto: 'Lo que ha salido la compila otra vez. Estos sí, y son iguales que los del dudoso.',
        },
      ],
    },
    {
      id: 'demasiado-pronto',
      titulo: 'Comparar demasiado pronto',
      pasos: [
        { pieza: 'caminos/aparte', texto: 'La fuente, compilada una vez por el de confianza.' },
        { pieza: 'caminos/aparte', texto: 'No es igual que el dudoso, y no hay ninguna trampa.' },
      ],
    },
    {
      id: 'con-una-trampa',
      titulo: 'Con una trampa dentro',
      pasos: [
        { pieza: 'caminos/dudoso', texto: 'Este lleva algo que su fuente no cuenta. Es el cubo.' },
        { pieza: 'caminos/aparte', texto: 'Por el otro camino no entra, porque en la fuente no está.' },
        { pieza: 'caminos/comprobado', texto: 'No coinciden, y ahora sí tendrían que coincidir.' },
      ],
    },
    {
      id: 'consigo-mismo',
      titulo: 'Compilarlo consigo mismo',
      pasos: [
        { pieza: 'caminos/dudoso', texto: 'Le das la fuente limpia al propio dudoso.' },
        { pieza: 'caminos/dudoso', texto: 'Sale otro con la trampa, igual que él. No se descubre nada.' },
      ],
    },
    {
      id: 'lo-hizo-el-de-antes',
      titulo: 'Lo compiló la versión de antes',
      pasos: [
        { pieza: 'caminos/dudoso', texto: 'Este compilador es la versión 2, y lo compiló la versión 1.' },
        {
          pieza: 'caminos/dudoso',
          texto:
            'Compila su propia fuente y sale otro distinto. No hay trampa. La 1 y la 2 no escriben igual.',
        },
        {
          pieza: 'caminos/aparte',
          texto: 'Entonces se empieza por la fuente de la versión 1, y la compila el de confianza.',
        },
        {
          pieza: 'caminos/comprobado',
          texto: 'Lo que sale compila la fuente de la versión 2, y ahora sí es igual que el dudoso.',
        },
      ],
    },
    {
      id: 'la-misma-trampa',
      titulo: 'Si los dos llevan la misma',
      pasos: [
        { pieza: 'caminos/otro', texto: 'El de confianza lleva la misma trampa que el dudoso.' },
        { pieza: 'caminos/aparte', texto: 'Se la pasa a lo que compila.' },
        { pieza: 'caminos/comprobado', texto: 'Y este a lo siguiente. Coinciden, y los dos están mal.' },
      ],
    },
    {
      id: 'escrita-en-la-fuente',
      titulo: 'Si la trampa está en la fuente',
      pasos: [
        {
          pieza: 'caminos/fuente',
          texto: 'Esta vez las líneas de más están escritas, a la vista de cualquiera.',
        },
        { pieza: 'caminos/aparte', texto: 'El de confianza las traduce como todas las demás.' },
        {
          pieza: 'caminos/comprobado',
          texto: 'Coinciden, y es verdad que uno sale de la otra. Falta leerla.',
        },
      ],
    },
  ],
};

export default lamina;
