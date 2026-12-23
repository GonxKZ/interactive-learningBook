import type { Lamina } from '#dominio/anatomia/lamina.ts';

const HOARE = '05-1973-hoare-hints-on-programming-language-design';
const KERNIGHAN = '05-1981-kernighan-why-pascal-is-not-my-favorite-language';
const GABRIEL = '05-1991-gabriel-worse-is-better';
const STEELE = '05-1998-steele-growing-a-language';
const WIRTH = '05-2005-wirth-good-ideas-through-the-looking-glass';
const PIKE = '05-2012-pike-go-at-google-language-design';
const JAVA = '05-1996-gosling-mcgilton-java-wp-02-simple-familiar';

const lamina: Lamina = {
  id: 'lam-criterios-que-chocan',
  titulo: 'Los criterios que chocan',
  pregunta: '¿Qué se pierde cuando un lenguaje pone un criterio por delante de los demás?',
  omite: [
    'Cuánto pesa cada criterio. Depende de para qué sea el lenguaje, y eso no se puede dibujar.',
    'Los casos en que dos criterios de los que chocan se llevan bien. Solo hay uno por pareja, el que cuenta quien se quejó.',
    'Los criterios que no salen en estas fuentes, como que haya gente que ya lo sepa o que venga con buenas herramientas.',
  ],
  fuentes: [
    { recurso: HOARE, lugar: 'pp. 3 a 9' },
    { recurso: KERNIGHAN, lugar: '§2.1 y §2.6' },
    { recurso: GABRIEL, lugar: '§2.1' },
    { recurso: STEELE, lugar: 'pp. 5 a 7' },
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
      id: 'lo-que-eligio-c',
      titulo: 'Lo que eligió C',
      pasos: [
        { pieza: 'hoare/codigo', texto: 'Los índices no se comprueban.' },
        {
          pieza: 'hoare/seguridad',
          texto: 'Es lo que se pierde. El error sale lejos de donde estaba, o no sale.',
        },
        { pieza: 'despues/salida', texto: 'Un puntero se convierte en otro con solo pedirlo.' },
        { pieza: 'despues/comodidad', texto: 'Se asigna con un signo, y se compara con dos.' },
        { pieza: 'despues/por-dentro', texto: 'El compilador cabía en una máquina pequeña.' },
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
        { pieza: 'despues/crecer', texto: 'Kernighan no pudo hacer una biblioteca con él.' },
        {
          pieza: 'despues/salida',
          texto:
            'Quedaba un agujero en los registros y ninguna orden, y cada grupo alargó el lenguaje a su manera.',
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
        { pieza: 'hoare/seguridad', texto: 'Si va deprisa, se le puede pedir que lo mire todo.' },
        { pieza: 'hoare/codigo', texto: 'Lo que se ahorra en otra parte paga esas comprobaciones.' },
      ],
    },
  ],
};

export default lamina;
