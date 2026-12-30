import type { Lamina } from '#dominio/anatomia/lamina.ts';

const COMPACTA = { recurso: '09-2017-jep-254-compact-strings', lugar: '«Description»' };
const MOTIVO = { recurso: '09-2017-jep-254-compact-strings', lugar: '«Motivation»' };
const UNIDADES = { recurso: '09-2026-jls27', lugar: '§3.1, pp. 19 y 20' };
const CABECERA = {
  recurso: '09-2025-jep-450-compact-object-headers-exp',
  lugar: '«Current object headers»',
};

const lamina: Lamina = {
  id: 'lam-string-compacta',
  titulo: 'Un texto de Java son dos objetos',
  pregunta: '¿Dónde están las letras de un `String`, y cuántos bytes ocupa cada una?',
  omite: [
    'Los sitios de los campos son los de HotSpot 21 en x86-64 con las opciones que trae puestas.',
    'Los nombres de los campos son de la biblioteca de Java 21 y no los promete nadie. En otra versión pueden ser otros.',
    'La cabecera se dibuja entera, sin separar la marca de la clase.',
  ],
  fuentes: [COMPACTA, MOTIVO, UNIDADES, CABECERA],
  piezas: [
    {
      id: 'variable',
      padre: null,
      nombre: 'La variable `s`',
      categoria: 'implementacion',
      queEs: 'Una referencia al `String`.',
      porQue: 'En una variable de Java no hay letras. Hay cómo llegar al objeto que sabe de ellas.',
      sinElla: 'No quedaría manera de llegar al texto, y el recolector se lo llevaría.',
    },
    {
      id: 'texto',
      padre: null,
      nombre: 'El objeto `String`',
      categoria: 'observacion',
      queEs: 'Veinticuatro bytes, los mismos para un texto de una letra que para uno de un millón.',
      porQue: 'Lo que cambia de tamaño está fuera, en el array.',
      sinElla: 'Un array de bytes suelto no dice con qué juego de caracteres hay que leerlo.',
    },
    {
      id: 'texto/cabecera',
      padre: 'texto',
      nombre: 'Cabecera, bytes 0 a 11',
      ingles: 'object header',
      categoria: 'implementacion',
      queEs: 'La marca y la clase, como en cualquier otro objeto.',
      porQue:
        'Un texto se puede guardar en una variable de tipo `Object`, y hay que poder preguntarle qué es.',
      sinElla: 'La máquina no sabría que esto es un `String`.',
      cita: CABECERA,
    },
    {
      id: 'texto/hash',
      padre: 'texto',
      nombre: '`hash`, bytes 12 a 15',
      categoria: 'observacion',
      queEs: 'Un cero, hasta que alguien pide el hash. Desde entonces, el número.',
      porQue: 'Para calcularlo hay que leer todas las letras, y como no cambian, vale con hacerlo una vez.',
      sinElla: 'Buscar en un mapa con una clave larga costaría leerla entera cada vez.',
    },
    {
      id: 'texto/coder',
      padre: 'texto',
      nombre: '`coder`, byte 16',
      categoria: 'implementacion',
      queEs: 'Un 0 si las letras van en Latin-1, una por byte, y un 1 si van en UTF-16.',
      porQue: 'Los bytes `c3 b1` son dos letras o una, según cómo se lean.',
      sinElla: 'Habría que gastar siempre dos bytes, como hasta Java 8.',
      cita: COMPACTA,
    },
    {
      id: 'texto/es-cero',
      padre: 'texto',
      nombre: '`hashIsZero`, byte 17',
      categoria: 'observacion',
      queEs: 'Dice que el hash ya se ha calculado y ha salido cero.',
      porQue:
        'Un cero en `hash` quiere decir «no se ha calculado», y algunos textos tienen ese hash de verdad.',
      sinElla: 'A esos textos se les volvería a hacer la cuenta en cada búsqueda.',
    },
    {
      id: 'texto/hueco',
      padre: 'texto',
      nombre: 'Dos bytes sin usar',
      categoria: 'observacion',
      queEs: 'Relleno, el 18 y el 19.',
      porQue: 'La referencia que viene detrás tiene que empezar en un múltiplo de cuatro.',
    },
    {
      id: 'texto/value',
      padre: 'texto',
      nombre: '`value`, bytes 20 a 23',
      categoria: 'implementacion',
      queEs: 'Una referencia comprimida al array donde están las letras.',
      porQue:
        'Un objeto de Java mide lo mismo que los demás de su clase, así que las letras no caben dentro.',
      sinElla: 'El objeto no sabría dónde están sus letras.',
      cita: COMPACTA,
    },
    {
      id: 'array',
      padre: null,
      nombre: 'El `byte[]`',
      categoria: 'implementacion',
      queEs: 'El otro objeto. Aquí sí están las letras.',
      porQue: 'Desde Java 9 es un array de bytes. Antes era de `char`, con dos bytes para cada letra.',
      sinElla: 'No habría texto.',
      cita: COMPACTA,
    },
    {
      id: 'array/cabecera',
      padre: 'array',
      nombre: 'Cabecera, bytes 0 a 11',
      categoria: 'implementacion',
      queEs: 'Otra más. Un texto paga dos.',
      porQue: 'Es otro objeto, y dos textos pueden compartirlo.',
      cita: CABECERA,
    },
    {
      id: 'array/longitud',
      padre: 'array',
      nombre: 'Longitud, bytes 12 a 15',
      categoria: 'observacion',
      queEs: 'Cuántos bytes hay. En `año` son 3, y en `5€`, 4.',
      porQue: 'De aquí sale `length()`. Con un 0 en `coder` es este número, y con un 1, la mitad.',
      sinElla: 'No se sabría dónde acaba. Un texto de Java no lleva un cero al final.',
    },
    {
      id: 'array/letras',
      padre: 'array',
      nombre: 'Las letras, desde el byte 16',
      categoria: 'observacion',
      queEs: 'En `año`, los bytes `61 f1 6f`. En `5€`, `35 00 ac 20`.',
      porQue:
        'La ñ es el número 241 y cabe en un byte. El euro es el 8364 y no cabe, y obliga al 5 a ocupar dos.',
      sinElla: 'Quedaría el texto vacío, que es así, con un array de longitud cero.',
      cita: MOTIVO,
    },
    {
      id: 'array/relleno',
      padre: 'array',
      nombre: 'El final',
      categoria: 'observacion',
      queEs: 'Lo que falta hasta un múltiplo de ocho. En `año` son cinco bytes, y en `5€`, cuatro.',
      porQue: 'Ningún objeto de HotSpot puede empezar en otro sitio.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'variable',
      hacia: 'texto',
      explicacion: 'Lleva hasta el primero de los dos objetos.',
    },
    {
      tipo: 'describe',
      desde: 'texto/cabecera',
      hacia: 'texto',
      explicacion: 'Dice que es un `String`, y con eso se sabe qué hay en cada byte.',
    },
    {
      tipo: 'precede',
      desde: 'array/cabecera',
      hacia: 'array/longitud',
      explicacion: 'Un array lleva detrás de la cabecera cuántos elementos tiene. Un objeto corriente, no.',
    },
    {
      tipo: 'apunta',
      desde: 'texto/value',
      hacia: 'array',
      explicacion: 'Y este, hasta el segundo. Para leer una letra se siguen dos referencias.',
    },
    {
      tipo: 'controla',
      desde: 'texto/coder',
      hacia: 'array/letras',
      explicacion: 'Dice si hay que leer los bytes de uno en uno o de dos en dos.',
      cita: COMPACTA,
    },
    {
      tipo: 'controla',
      desde: 'texto/es-cero',
      hacia: 'texto/hash',
      explicacion: 'Dice cómo hay que entender un cero.',
    },
    {
      tipo: 'describe',
      desde: 'array/longitud',
      hacia: 'array/letras',
      explicacion: 'Las cuenta en bytes.',
    },
    {
      tipo: 'alimenta',
      desde: 'array/letras',
      hacia: 'texto/hash',
      explicacion: 'De todas ellas sale el número.',
    },
    {
      tipo: 'precede',
      desde: 'texto/es-cero',
      hacia: 'texto/hueco',
      explicacion: 'Se dejan dos bytes para que `value` caiga en el 20.',
    },
    {
      tipo: 'precede',
      desde: 'array/letras',
      hacia: 'array/relleno',
      explicacion: 'Se redondea hacia arriba.',
    },
  ],
  recorridos: [
    {
      id: 'leer-la-segunda-letra',
      titulo: 'Leer la segunda letra de `año`',
      pasos: [
        { pieza: 'variable', texto: 'Se empieza por la referencia que hay en `s`.' },
        { pieza: 'texto/coder', texto: 'Hay un 0, así que cada letra ocupa un byte.' },
        { pieza: 'texto/value', texto: 'Esta referencia lleva al array.' },
        { pieza: 'array/longitud', texto: 'Son 3 bytes. La posición 1 existe.' },
        { pieza: 'array/letras', texto: 'En el byte 1 está `f1`, que es la ñ.' },
      ],
    },
    {
      id: 'con-un-euro',
      titulo: 'Lo que cambia en `5€`',
      pasos: [
        { pieza: 'array/letras', texto: 'El euro es U+20AC y no cabe en un byte.' },
        { pieza: 'texto/coder', texto: 'Por eso aquí hay un 1, que vale para el texto entero.' },
        { pieza: 'array/longitud', texto: 'Cuatro bytes para dos letras. `length()` contesta 2.' },
        { pieza: 'array/relleno', texto: 'Con 16 de cabecera y longitud son 20, que se redondean a 24.' },
        { pieza: 'texto', texto: 'El `String` mide lo mismo que el de `año`. En total, 48 bytes cada uno.' },
      ],
    },
    {
      id: 'como-clave-de-un-mapa',
      titulo: 'La primera vez que hace de clave',
      pasos: [
        { pieza: 'texto/hash', texto: 'Hay un cero. O no se ha calculado, o salió cero.' },
        { pieza: 'texto/es-cero', texto: 'Dice que no, que no salió cero.' },
        { pieza: 'array/letras', texto: 'Entonces se leen todas y se hace la cuenta.' },
        { pieza: 'texto/hash', texto: 'El número se queda aquí. La segunda vez no se lee ninguna letra.' },
      ],
    },
  ],
};

export default lamina;
