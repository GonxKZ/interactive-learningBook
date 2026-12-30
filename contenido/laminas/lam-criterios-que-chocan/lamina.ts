import type { Lamina } from '#dominio/anatomia/lamina.ts';

const HOARE = '05-1973-hoare-hints-on-programming-language-design';
const KERNIGHAN = '05-1981-kernighan-why-pascal-is-not-my-favorite-language';
const GABRIEL = '05-1991-gabriel-worse-is-better';
const STEELE = '05-1998-steele-growing-a-language';
const WIRTH = '05-2005-wirth-good-ideas-through-the-looking-glass';
const PIKE = '05-2012-pike-go-at-google-language-design';
const JAVA = '05-1996-gosling-mcgilton-java-wp-02-simple-familiar';
const MODULA = '05-2007-wirth-hopl3-modula2-and-oberon';
const RITCHIE = '05-1993-ritchie-hopl2-development-of-c-language-pdf';
const IVERSON = '05-1980-iverson-notation-as-a-tool-of-thought';

const lamina: Lamina = {
  id: 'lam-criterios-que-chocan',
  titulo: 'Los criterios que chocan',
  pregunta: '¿Qué se pierde cuando un lenguaje pone un criterio por delante de los demás?',
  omite: [
    'Cuánto pesa cada criterio. Depende de para qué sea el lenguaje, y eso no se puede dibujar.',
    'Todas las maneras en que chocan dos criterios. De cada pareja se cuenta un caso, el de quien se quejó.',
    'Los criterios que no salen en estas fuentes, como que haya gente que ya lo sepa o que venga con buenas herramientas.',
  ],
  fuentes: [
    { recurso: HOARE, lugar: 'pp. 3 a 9' },
    { recurso: KERNIGHAN, lugar: '§1, §2.1, §2.6 y §6' },
    { recurso: GABRIEL, lugar: '§2.1' },
    { recurso: STEELE, lugar: 'pp. 3 a 7' },
    { recurso: WIRTH, lugar: '§4.1 y §4.8' },
    { recurso: PIKE, lugar: '§4' },
    { recurso: JAVA, lugar: '§2.2.7' },
    { recurso: MODULA, lugar: '§2.1, p. 6' },
    { recurso: RITCHIE, lugar: 'p. 3' },
    { recurso: IVERSON, lugar: 'p. 4' },
  ],
  piezas: [
    {
      id: 'hoare',
      padre: null,
      nombre: 'Los cinco de Hoare',
      categoria: 'ilustracion',
      queEs: 'Los criterios con los que resume su charla de 1973.',
      porQue: 'Los da juntos y sin decir cuál gana si dos se llevan mal.',
    },
    {
      id: 'despues',
      padre: null,
      nombre: 'Los que pidieron otros',
      categoria: 'ilustracion',
      queEs: 'Lo que echaron en falta quienes escribieron programas grandes o hicieron compiladores.',
      porQue: 'Casi todos aparecen al protestar de un lenguaje que cumplía bien los otros.',
    },
    {
      id: 'hoare/sencillez',
      padre: 'hoare',
      nombre: 'Sencillez',
      categoria: 'observacion',
      queEs: 'Que se pueda aprender entero y recordar.',
      porQue: 'Quien no conoce una parte de su lenguaje no entiende el error cuando tropieza con ella.',
      cita: { recurso: HOARE, lugar: 'pp. 4 y 5' },
    },
    {
      id: 'hoare/seguridad',
      padre: 'hoare',
      nombre: 'Seguridad',
      categoria: 'observacion',
      queEs: 'Que cada error salga al compilar, o al ejecutar y siempre igual.',
      porQue: 'Un error que hace una cosa en cada máquina no se puede explicar con el lenguaje en la mano.',
      cita: { recurso: HOARE, lugar: 'pp. 3 y 6' },
    },
    {
      id: 'hoare/traduccion',
      padre: 'hoare',
      nombre: 'Traducción rápida',
      categoria: 'observacion',
      queEs: 'Que compilar no haga esperar.',
      porQue: 'Mientras se arregla, un programa se compila una y otra vez.',
      cita: { recurso: HOARE, lugar: 'p. 6' },
    },
    {
      id: 'hoare/codigo',
      padre: 'hoare',
      nombre: 'Código eficiente',
      categoria: 'observacion',
      queEs: 'Que el programa traducido no pierda el tiempo por culpa del lenguaje.',
      porQue: 'Los problemas crecen más deprisa de lo que se abaratan las máquinas.',
      cita: { recurso: HOARE, lugar: 'p. 8' },
    },
    {
      id: 'hoare/legibilidad',
      padre: 'hoare',
      nombre: 'Legibilidad',
      categoria: 'observacion',
      queEs: 'Que otra persona entienda el programa.',
      porQue: 'Lo van a leer otros, y también su autor antes de darlo por bueno.',
      cita: { recurso: HOARE, lugar: 'pp. 3 y 9' },
    },
    {
      id: 'despues/ortogonalidad',
      padre: 'despues',
      nombre: 'Ortogonalidad',
      categoria: 'observacion',
      queEs: 'Que cualquier pieza se combine con cualquier otra.',
      porQue:
        'Ahorra excepciones que aprender. Hoare la nombra para avisar de que no sustituye a la sencillez.',
      cita: { recurso: HOARE, lugar: 'p. 5' },
    },
    {
      id: 'despues/crecer',
      padre: 'despues',
      nombre: 'Que pueda crecer',
      categoria: 'observacion',
      queEs: 'Que lo que añade quien lo usa se vea igual que lo de fábrica.',
      porQue: 'Nadie puede prever todo lo que va a hacer falta.',
      cita: { recurso: STEELE, lugar: 'pp. 5 a 7' },
    },
    {
      id: 'despues/salida',
      padre: 'despues',
      nombre: 'Que tenga una salida',
      categoria: 'observacion',
      queEs: 'Que se pueda decir al compilador que se aparte.',
      porQue: 'Quien reparte la memoria maneja trozos que todavía no son de ningún tipo.',
      cita: { recurso: KERNIGHAN, lugar: '§2.6' },
    },
    {
      id: 'despues/por-dentro',
      padre: 'despues',
      nombre: 'Sencillez por dentro',
      categoria: 'observacion',
      queEs: 'Que el compilador o el sistema sean fáciles de hacer.',
      porQue: 'Lo que es fácil de hacer se lleva pronto a otras máquinas, y ahí se arregla.',
      cita: { recurso: GABRIEL, lugar: '§2.1' },
    },
    {
      id: 'despues/comodidad',
      padre: 'despues',
      nombre: 'Comodidad',
      categoria: 'observacion',
      queEs: 'Que se escriba con pocas letras.',
      porQue: 'Es agradable en un programa corto.',
      cita: { recurso: PIKE, lugar: '§4' },
    },
  ],
  relaciones: [
    {
      tipo: 'compite',
      desde: 'hoare/seguridad',
      hacia: 'hoare/codigo',
      explicacion:
        'Comprobar cada índice cuesta instrucciones, y no comprobarlo deja leer lo que hay al lado.',
      cita: { recurso: HOARE, lugar: 'p. 6' },
    },
    {
      tipo: 'compite',
      desde: 'hoare/seguridad',
      hacia: 'despues/crecer',
      explicacion:
        'En Pascal el tamaño va en el tipo del array. Se rechaza el que no es, y no se puede escribir una función que ordene cualquiera.',
      cita: { recurso: KERNIGHAN, lugar: '§2.1' },
    },
    {
      tipo: 'compite',
      desde: 'hoare/seguridad',
      hacia: 'despues/salida',
      explicacion:
        'Con una puerta para saltarse los tipos se escribe el repartidor de memoria, y el compilador ya no responde de nada.',
      cita: { recurso: KERNIGHAN, lugar: '§2.6' },
    },
    {
      tipo: 'compite',
      desde: 'hoare/seguridad',
      hacia: 'despues/comodidad',
      explicacion:
        'En Go los bloques llevan llaves porque la sangría se estropea al copiar un trozo dentro de otro archivo.',
      cita: { recurso: PIKE, lugar: '§4' },
    },
    {
      tipo: 'compite',
      desde: 'hoare/legibilidad',
      hacia: 'despues/comodidad',
      explicacion: 'Un solo signo para asignar ahorra una tecla y se confunde con el de comparar.',
      cita: { recurso: WIRTH, lugar: '§4.1, p. 12' },
    },
    {
      tipo: 'compite',
      desde: 'hoare/sencillez',
      hacia: 'despues/crecer',
      explicacion:
        'Java quitó los operadores definidos por el usuario para que el código fuera más sencillo. Steele los pidió dos años después.',
      cita: { recurso: JAVA, lugar: '§2.2.7' },
    },
    {
      tipo: 'compite',
      desde: 'hoare/sencillez',
      hacia: 'despues/por-dentro',
      explicacion:
        'Si llega una señal en mitad de una lectura, o la repite el sistema o le toca al programa.',
      cita: { recurso: GABRIEL, lugar: '§2.1' },
    },
    {
      tipo: 'compite',
      desde: 'hoare/sencillez',
      hacia: 'despues/ortogonalidad',
      explicacion: 'Como hay reales, enteros y reales complejos, tendría que haber enteros complejos.',
      cita: { recurso: HOARE, lugar: 'p. 5' },
    },
    {
      tipo: 'compite',
      desde: 'hoare/codigo',
      hacia: 'hoare/traduccion',
      explicacion:
        'Un compilador que optimiza mucho suele ser grande y lento, y por eso Hoare prefiere un lenguaje que no lo necesite.',
      cita: { recurso: HOARE, lugar: 'p. 9' },
    },
    {
      tipo: 'alimenta',
      desde: 'hoare/sencillez',
      hacia: 'hoare/traduccion',
      explicacion: 'Con un lenguaje complicado no se puede hacer un compilador pequeño y rápido.',
      cita: { recurso: HOARE, lugar: 'p. 4' },
    },
    {
      tipo: 'alimenta',
      desde: 'hoare/traduccion',
      hacia: 'hoare/seguridad',
      explicacion:
        'Si compilar es barato, se compila todo junto y las comprobaciones no se quedan en la puerta de cada archivo.',
      cita: { recurso: HOARE, lugar: 'pp. 6 y 7' },
    },
    {
      tipo: 'alimenta',
      desde: 'hoare/codigo',
      hacia: 'hoare/seguridad',
      explicacion: 'Si el programa va sobrado, se puede gastar una parte en comprobar.',
      cita: { recurso: HOARE, lugar: 'p. 3' },
    },
  ],
  recorridos: [
    {
      id: 'el-indice-de-mas',
      titulo: 'Leer la quinta caja de cuatro',
      pasos: [
        {
          pieza: 'hoare/seguridad',
          texto:
            'Rust mira el índice antes de leer. No hay quinta caja, así que el programa se para y dice en qué línea. En un bucle que solo lee, mirarlo sale a 7,1 instrucciones por elemento.',
        },
        {
          pieza: 'hoare/codigo',
          texto:
            'Sin mirarlo, el mismo bucle baja a 2,5. C no lo mira nunca, y al pedirle la quinta caja contesta 1234, que es la clave que había al lado.',
        },
        {
          pieza: 'hoare/seguridad',
          texto:
            'Si el bucle va de cero al final del array, el compilador ve que no se puede salir y quita él la comprobación. Aquí no hay que elegir.',
        },
      ],
    },
    {
      id: 'el-tamano-del-array',
      titulo: 'Una función para arrays de cualquier tamaño',
      pasos: [
        {
          pieza: 'hoare/seguridad',
          texto:
            'En Pascal, el tamaño va en el tipo. Donde se pide un array de diez no entra uno de veinte, y hace falta una función para cada tamaño.',
        },
        {
          pieza: 'despues/crecer',
          texto:
            'C se olvida del tamaño, y con una función basta. Pero le pasas veinte enteros y cree que son dos.',
        },
        {
          pieza: 'despues/crecer',
          texto:
            'Rust pasa la dirección y la cuenta juntas. La misma función suma diez y suma veinte, y sabe dónde acaba cada uno.',
        },
      ],
    },
    {
      id: 'el-repartidor-de-memoria',
      titulo: 'Escribir la función que reparte la memoria',
      pasos: [
        {
          pieza: 'hoare/seguridad',
          texto:
            'En Pascal, lo que se declara de un tipo se queda en él. La función que reparte la memoria no se puede escribir, porque tendría que devolver algo de cualquier tipo.',
        },
        {
          pieza: 'despues/salida',
          texto:
            'En C, `(int *) p` dice que en esa dirección hay un entero. El compilador se lo cree, lo haya o no.',
        },
        {
          pieza: 'despues/salida',
          texto:
            'Oberon también deja saltarse los tipos, y para eso hay que importar `SYSTEM`. Se ve al principio del archivo.',
        },
      ],
    },
    {
      id: 'un-signo-para-asignar',
      titulo: 'Asignar con un signo o con dos',
      pasos: [
        {
          pieza: 'despues/comodidad',
          texto:
            'C asigna con `=` y compara con `==`. En el programa del principio del capítulo se cayó un signo y desaparecieron siete partículas.',
        },
        {
          pieza: 'hoare/legibilidad',
          texto: 'ALGOL asigna con `:=`. Es una tecla más, y ya no se parece al signo de comparar.',
        },
        {
          pieza: 'hoare/seguridad',
          texto:
            'Java se quedó el `=`, y pide que una condición sea verdadera o falsa. Un número no le vale, así que el mismo despiste no compila.',
        },
      ],
    },
    {
      id: 'la-sangria',
      titulo: 'Decir con espacios dónde acaba un bloque',
      pasos: [
        {
          pieza: 'despues/comodidad',
          texto:
            'En Python no hay llaves. Una línea está dentro del `if` porque empieza más a la derecha, y si se mueve deja de estarlo.',
        },
        {
          pieza: 'hoare/seguridad',
          texto:
            'Los de Go habían visto estropearse así trozos de Python metidos en otros archivos. Pusieron llaves, aunque haya que escribirlas.',
        },
      ],
    },
    {
      id: 'la-senal-a-mitad',
      titulo: 'Una alarma en mitad de una lectura',
      pasos: [
        {
          pieza: 'despues/por-dentro',
          texto:
            'En UNIX, si suena una alarma mientras se lee, la lectura devuelve un error. Es fácil de hacer, y el programa tiene que acordarse de repetirla.',
        },
        {
          pieza: 'hoare/sencillez',
          texto:
            'Con la opción `SA_RESTART` la repite el sistema. El programa lee «hola» y no se entera de nada. El trabajo es el mismo, y ahora lo hace otro.',
        },
      ],
    },
    {
      id: 'los-numeros-grandes',
      titulo: 'Sumar números que no caben en un `int`',
      pasos: [
        {
          pieza: 'hoare/sencillez',
          texto:
            'En Java nadie puede poner un `+` suyo, y quien ve uno sabe lo que hace. Los números grandes se multiplican con un método, `x.multiply(y)`.',
        },
        {
          pieza: 'despues/crecer',
          texto:
            'En Python, un tipo hecho por ti puede decir qué es su `+`, y se usa como los de fábrica. Para saber qué hace uno, hay que mirar de qué tipo son los dos lados.',
        },
      ],
    },
    {
      id: 'los-enteros-complejos',
      titulo: 'Rellenar todos los huecos',
      pasos: [
        {
          pieza: 'despues/ortogonalidad',
          texto:
            'Una función de C puede devolver una `struct` con tres enteros dentro, y no puede devolver un array de tres. Bajan las dos, porque ese hueco hay que aprendérselo.',
        },
        {
          pieza: 'despues/ortogonalidad',
          texto:
            'gcc tiene enteros complejos, que no pedía nadie, para que no quede vacía esa casilla. Funcionan: el cuadrado de 2 + 3i es −5 + 12i. Y son otra cosa más que hay que saberse.',
        },
      ],
    },
    {
      id: 'el-compilador-que-optimiza',
      titulo: 'Un compilador que se lo piensa',
      pasos: [
        {
          pieza: 'hoare/codigo',
          texto:
            'Con `-O2`, LLVM da 105 pases a un programa, uno detrás de otro. El código sale mejor, y hay que esperarlo.',
        },
        {
          pieza: 'hoare/traduccion',
          texto:
            'Hoare quería un lenguaje del que saliera código decente sin tanto trabajo, traduciendo cada cosa tal cual está escrita.',
        },
      ],
    },
    {
      id: 'compilar-por-trozos',
      titulo: 'Compilar solo lo que ha cambiado',
      pasos: [
        {
          pieza: 'hoare/traduccion',
          texto:
            'Se parte el programa en archivos, y al cambiar una línea se compila solo el suyo. Pero si una función está en un archivo y la llaman desde otro, el compilador ve un lado de la llamada y no el otro.',
        },
        {
          pieza: 'hoare/seguridad',
          texto: 'Hoare prefería compilarlo todo junto cada vez, con un compilador que fuera muy deprisa.',
        },
        {
          pieza: 'hoare/seguridad',
          texto:
            'En Modula-2, cada módulo deja en un archivo de qué tipo es lo que ofrece. El compilador lo lee al traducir a quien lo usa, y comprueba los dos lados sin volver a compilarlo todo.',
        },
      ],
    },
    {
      id: 'lo-que-eligio-c',
      titulo: 'Lo que eligió C',
      pasos: [
        { pieza: 'hoare/codigo', texto: 'Los índices no se comprueban.' },
        {
          pieza: 'hoare/seguridad',
          texto: 'Es lo que se pierde. El error sale lejos de donde estaba, o no sale.',
        },
        { pieza: 'despues/salida', texto: 'Un puntero se convierte en otro con solo pedirlo.' },
        {
          pieza: 'despues/comodidad',
          texto: 'Se asigna con un signo y se compara con dos. Lo paga quien lee.',
        },
        {
          pieza: 'despues/por-dentro',
          texto:
            'El primer compilador tenía que caber en una máquina muy pequeña, y todavía hoy es fácil hacer uno.',
        },
      ],
    },
    {
      id: 'lo-que-eligio-pascal',
      titulo: 'Lo que eligió Pascal',
      pasos: [
        {
          pieza: 'hoare/seguridad',
          texto: 'El compilador sabe el tamaño de cada array, y no deja cambiar de tipo.',
        },
        {
          pieza: 'despues/crecer',
          texto: 'Kernighan no pudo hacer una biblioteca con él.',
        },
        {
          pieza: 'despues/salida',
          texto:
            'Los registros dejaban ver un mismo dato como dos tipos, pero no había ninguna orden para salirse. Cada grupo alargó el lenguaje a su manera.',
        },
      ],
    },
    {
      id: 'la-familia-de-hoare',
      titulo: 'Los que se ayudan',
      pasos: [
        {
          pieza: 'hoare/sencillez',
          texto: 'Un lenguaje que cabe en la cabeza cabe también en un compilador pequeño.',
        },
        { pieza: 'hoare/traduccion', texto: 'Y un compilador pequeño va deprisa.' },
        {
          pieza: 'hoare/seguridad',
          texto: 'Si va deprisa, se puede compilar todo junto, y lo mira todo.',
        },
        {
          pieza: 'hoare/codigo',
          texto: 'Lo que se ahorra al ejecutar se puede gastar en comprobar.',
        },
      ],
    },
  ],
};

export default lamina;
