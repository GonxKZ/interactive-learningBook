import type { Lamina } from '#dominio/anatomia/lamina.ts';

const JVMS = '09-2026-jvms27';
const CARGA = { recurso: JVMS, lugar: '§5.3, pp. 363 a 367' };
const ENLACE = { recurso: JVMS, lugar: '§5.4, pp. 375 a 378' };
const INICIO = { recurso: JVMS, lugar: '§5.5, pp. 397 a 400' };
const VERIFICA = { recurso: JVMS, lugar: '§4.10, pp. 199 a 201' };
const JEP = { recurso: '09-2014-jep-122-remove-permgen', lugar: '«Description»' };

const lamina: Lamina = {
  id: 'lam-carga-de-una-clase',
  titulo: 'De un nombre a una clase que funciona',
  pregunta: '¿Qué le pasa a una clase entre que alguien la nombra y que se ejecuta su primera línea?',
  omite: [
    'Sigue a una clase sola. Antes que ella se carga su clase padre, y antes de inicializarla se inicializa el padre.',
    'Las clases que vienen en el archivo compartido se saltan casi todo el principio, porque ya están leídas y comprobadas.',
    'La especificación deja resolver los nombres antes o después. Aquí se resuelven cuando se usan, que es lo que hace HotSpot.',
  ],
  fuentes: [CARGA, ENLACE, INICIO, VERIFICA, JEP],
  piezas: [
    {
      id: 'nombre',
      padre: null,
      nombre: 'Un nombre',
      categoria: 'norma',
      queEs: 'Una entrada de la tabla de constantes de otra clase, que dice `Punto`.',
      porQue: 'Todo empieza cuando alguien la usa por primera vez.',
      sinElla: 'La clase se quedaría en su archivo sin que nadie la cargara.',
    },
    {
      id: 'cargadores',
      padre: null,
      nombre: 'Los cargadores',
      categoria: 'norma',
      queEs: 'Una fila en la que cada uno pregunta al de detrás antes de buscar él.',
      porQue: 'Así una clase básica la trae siempre el mismo, y es la misma para todos.',
      termino: 'cargador-de-clases',
      cita: CARGA,
    },
    {
      id: 'cargadores/aplicacion',
      padre: 'cargadores',
      nombre: 'El de la aplicación',
      ingles: 'app',
      categoria: 'implementacion',
      queEs: 'Busca en las carpetas y en los `.jar` que se le han dado a `java`.',
      porQue: 'Es a quien se le pide, y el último que busca.',
      sinElla: 'Solo se podrían usar las clases que vienen con Java.',
    },
    {
      id: 'cargadores/plataforma',
      padre: 'cargadores',
      nombre: 'El de la plataforma',
      ingles: 'platform',
      categoria: 'implementacion',
      queEs: 'Trae módulos de Java que no son los básicos, como el de las bases de datos.',
      porQue: 'Deja al de arranque solo con lo imprescindible.',
    },
    {
      id: 'cargadores/arranque',
      padre: 'cargadores',
      nombre: 'El de arranque',
      ingles: 'bootstrap',
      categoria: 'norma',
      queEs: 'Está dentro de la máquina, y un programa que pregunta por él recibe `null`.',
      porQue: 'Carga `Object`, `Class` y `ClassLoader`. Los demás son objetos y necesitan que esas ya estén.',
      sinElla: 'No habría por dónde empezar.',
      cita: { recurso: JVMS, lugar: '§5.3.1, pp. 365 y 366' },
    },
    {
      id: 'bytes',
      padre: null,
      nombre: 'Los bytes',
      categoria: 'norma',
      queEs: 'Lo que hay en el archivo class, o lo que el cargador haya sacado de otro sitio.',
      porQue: 'La máquina los recibe con `defineClass` y no pregunta de dónde vienen.',
      sinElla:
        'No habría clase. El error es `ClassNotFoundException`, y si la pidió una instrucción, `NoClassDefFoundError`.',
      termino: 'archivo-class',
    },
    {
      id: 'clase',
      padre: null,
      nombre: 'La clase en memoria',
      categoria: 'implementacion',
      queEs:
        'Lo que la máquina construye con los bytes, con otra forma y con más cosas. HotSpot lo guarda en el metaespacio.',
      porQue: 'Se distingue por su nombre y por el cargador que la ha definido.',
      cita: JEP,
    },
    {
      id: 'clase/tabla',
      padre: 'clase',
      nombre: 'Su tabla de constantes',
      ingles: 'run-time constant pool',
      categoria: 'norma',
      queEs: 'La del archivo, con sitio para apuntar lo que se vaya encontrando.',
      porQue:
        'Al principio son todo nombres. Cada uno se cambia por lo que nombra la primera vez que se usa.',
      sinElla: 'Habría que buscar el nombre en cada llamada.',
      cita: { recurso: JVMS, lugar: '§5.1' },
    },
    {
      id: 'clase/estaticos',
      padre: 'clase',
      nombre: 'Sus variables `static`',
      categoria: 'norma',
      queEs: 'Una de cada para toda la clase. HotSpot las tiene en el montón, con los objetos.',
      porQue:
        'Si dos cargadores definen la misma clase hay dos juegos, y por eso había dos cuentas de puntos.',
      sinElla: 'No habría dónde guardar lo que es de todos los objetos a la vez.',
      cita: JEP,
    },
    {
      id: 'verificar',
      padre: null,
      nombre: 'Verificar',
      categoria: 'norma',
      queEs: 'Se comprueba el código de todos sus métodos, sin ejecutarlo.',
      porQue: 'Después nadie va a volver a mirar si hay bastantes cosas en la pila.',
      sinElla: 'Un `int` podría usarse como dirección, y la máquina leería memoria al azar.',
      termino: 'verificador-de-bytecode',
      cita: VERIFICA,
    },
    {
      id: 'preparar',
      padre: null,
      nombre: 'Preparar',
      categoria: 'norma',
      queEs: 'Se crean las variables `static` con un cero, un `false` o un `null`.',
      porQue: 'Si algo las lee antes de tiempo encuentra un valor conocido.',
      sinElla: 'Se podría leer lo que hubiera antes en esa memoria.',
      cita: { recurso: JVMS, lugar: '§5.4.2, p. 376' },
    },
    {
      id: 'inicializar',
      padre: null,
      nombre: 'Inicializar',
      categoria: 'norma',
      queEs: 'Se ejecutan los valores iniciales y los bloques `static`, de arriba abajo.',
      porQue: 'Es el primer código suyo que se ejecuta, y ocurre una vez aunque lleguen varios hilos.',
      sinElla: 'Los campos `static` se quedarían a cero.',
      cita: INICIO,
    },
    {
      id: 'lista',
      padre: null,
      nombre: 'Lista',
      categoria: 'norma',
      queEs: 'La clase se puede usar, y nadie vuelve a preguntar por lo anterior.',
      porQue: 'Le quedan nombres sin resolver. Se irán buscando según se usen.',
    },
    {
      id: 'estropeada',
      padre: null,
      nombre: 'Estropeada',
      categoria: 'norma',
      queEs: 'Su inicialización acabó con una excepción. La máquina lo apunta y no lo vuelve a intentar.',
      porQue:
        'Puede haberse quedado a medias, y repetir los bloques desde el principio haría dos veces lo que ya se hizo.',
      cita: INICIO,
    },
    {
      id: 'resolver',
      padre: null,
      nombre: 'Resolver un nombre',
      categoria: 'norma',
      queEs: 'Encontrar la clase, el campo o el método que hay detrás de una entrada de la tabla.',
      porQue: 'Si no existe, el error sale aquí, en la línea del programa que lo usa.',
      sinElla: 'Una llamada sabría cómo se llama el método y no dónde está.',
      cita: { recurso: JVMS, lugar: '§5.4.3, pp. 377 y 378' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'nombre',
      hacia: 'cargadores/aplicacion',
      explicacion: 'Se le pide al cargador que trajo la clase en la que está el nombre.',
    },
    {
      tipo: 'espera',
      desde: 'cargadores/aplicacion',
      hacia: 'cargadores/plataforma',
      explicacion: 'Le pregunta, y solo busca él si vuelve con las manos vacías.',
    },
    {
      tipo: 'espera',
      desde: 'cargadores/plataforma',
      hacia: 'cargadores/arranque',
      explicacion: 'Lo mismo, un puesto más atrás.',
    },
    {
      tipo: 'alimenta',
      desde: 'cargadores',
      hacia: 'bytes',
      explicacion: 'El que la encuentra entrega los bytes.',
    },
    {
      tipo: 'transforma',
      desde: 'bytes',
      hacia: 'clase',
      explicacion: 'De una lista de bytes sale una estructura que se puede recorrer deprisa.',
    },
    {
      tipo: 'precede',
      desde: 'clase',
      hacia: 'verificar',
      explicacion: 'Primero tiene que estar entera en memoria.',
    },
    {
      tipo: 'precede',
      desde: 'verificar',
      hacia: 'preparar',
      explicacion: 'Las dos cosas acaban antes de que se ejecute nada de la clase.',
    },
    {
      tipo: 'alimenta',
      desde: 'preparar',
      hacia: 'clase/estaticos',
      explicacion: 'Las crea y las pone a cero.',
    },
    {
      tipo: 'precede',
      desde: 'preparar',
      hacia: 'inicializar',
      explicacion: 'Entre una y otra puede pasar mucho tiempo, o no llegar nunca la segunda.',
    },
    {
      tipo: 'transforma',
      desde: 'inicializar',
      hacia: 'clase/estaticos',
      explicacion: 'Cambia los ceros por lo que dice el programa.',
    },
    {
      tipo: 'precede',
      desde: 'inicializar',
      hacia: 'lista',
      explicacion: 'Si todo ha ido bien.',
    },
    {
      tipo: 'precede',
      desde: 'inicializar',
      hacia: 'estropeada',
      explicacion:
        'Si ha salido una excepción. El primer error dice cuál, y los siguientes, solo que no se pudo.',
    },
    {
      tipo: 'necesita',
      desde: 'resolver',
      hacia: 'clase/tabla',
      explicacion: 'Lee de ella el nombre y deja en ella lo que ha encontrado.',
    },
    {
      tipo: 'alimenta',
      desde: 'resolver',
      hacia: 'nombre',
      explicacion: 'Si es el nombre de una clase que aún no está, todo vuelve a empezar para ella.',
    },
    {
      tipo: 'precede',
      desde: 'lista',
      hacia: 'resolver',
      explicacion: 'Al ejecutar sus métodos aparecen nombres que todavía nadie había buscado.',
    },
  ],
  recorridos: [
    {
      id: 'el-camino-entero',
      titulo: 'El camino entero',
      pasos: [
        { pieza: 'nombre', texto: '`Dos` usa `Punto` por primera vez. De momento es un nombre.' },
        {
          pieza: 'cargadores/aplicacion',
          texto: 'Se lo piden al cargador de la aplicación, y él pregunta antes.',
        },
        {
          pieza: 'cargadores/arranque',
          texto: 'El de arranque no conoce ningún `Punto`. El de la plataforma tampoco.',
        },
        { pieza: 'bytes', texto: 'Así que lo busca en su carpeta y entrega los 749 bytes del archivo.' },
        { pieza: 'clase', texto: 'La máquina construye la clase y apunta quién la ha traído.' },
        { pieza: 'verificar', texto: 'Mira sus métodos uno a uno.' },
        { pieza: 'preparar', texto: '`creados` ya existe, y vale 0.' },
        {
          pieza: 'inicializar',
          texto: 'Alguien hace un `new Punto()`. Ahora se ejecuta lo que sea `static`.',
        },
        { pieza: 'lista', texto: 'Desde aquí es una clase como las demás.' },
      ],
    },
    {
      id: 'donde-puede-fallar',
      titulo: 'Dónde puede fallar, y con qué nombre',
      pasos: [
        {
          pieza: 'bytes',
          texto: 'Nadie encuentra el archivo. `ClassNotFoundException` o `NoClassDefFoundError`.',
        },
        { pieza: 'clase', texto: 'El archivo es de una versión más nueva. `UnsupportedClassVersionError`.' },
        { pieza: 'verificar', texto: 'El código no pasa la comprobación. `VerifyError`.' },
        {
          pieza: 'inicializar',
          texto: 'Un bloque `static` lanza una excepción. `ExceptionInInitializerError`.',
        },
        {
          pieza: 'estropeada',
          texto: 'Alguien vuelve a usar esa clase. `NoClassDefFoundError`, y esta vez el archivo está.',
        },
        { pieza: 'resolver', texto: 'Un método ya no existe o ha cambiado de tipo. `NoSuchMethodError`.' },
      ],
    },
  ],
};

export default lamina;
