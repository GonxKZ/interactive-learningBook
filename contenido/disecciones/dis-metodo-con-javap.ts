import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const JVMS = '09-2026-jvms27';

const texto = `static int suma(int, int);
  descriptor: (II)I
  flags: (0x0008) ACC_STATIC
  Code:
    stack=2, locals=3, args_size=2
       0: iload_0
       1: iload_1
       2: iadd
       3: istore_2
       4: iload_2
       5: bipush        10
       7: if_icmple     13
      10: iinc          2, -10
      13: iload_2
      14: ireturn
    LineNumberTable:
      line 4: 0
      line 5: 4
      line 6: 13
    StackMapTable: number_of_entries = 1
      frame_type = 252 /* append */
        offset_delta = 13
        locals = [ int ]
`;

const trozo = (linea: number, busca: string) => {
  const columna = (texto.split('\n')[linea - 1] ?? '').indexOf(busca) + 1;
  return { linea, columna, lineaFinal: linea, columnaFinal: columna + busca.length } as const;
};

const diseccion: Diseccion = {
  id: 'dis-metodo-con-javap',
  titulo: 'Un método entero, según javap -v',
  pregunta: '¿Qué sabe la máquina de `suma` antes de ejecutarla?',
  gramatica: 'txt',
  texto,
  seLee:
    'Un método `static` que recibe dos `int` y devuelve otro. Necesita una pila de dos y tres variables, y dos de ellas son sus parámetros. Detrás van las instrucciones con el byte en el que empieza cada una, la línea del programa de la que salieron y lo que tiene que haber en las variables al llegar al byte 13.',
  tramos: {
    descriptor: [trozo(2, '(II)I')],
    'descriptor/parametros': [trozo(2, '(II)')],
    'descriptor/devuelve': [{ linea: 2, columna: 19, lineaFinal: 2, columnaFinal: 20 }],
    permisos: [trozo(3, 'flags: (0x0008) ACC_STATIC')],
    medidas: [trozo(5, 'stack=2, locals=3, args_size=2')],
    'medidas/pila': [trozo(5, 'stack=2')],
    'medidas/variables': [trozo(5, 'locals=3')],
    'medidas/argumentos': [trozo(5, 'args_size=2')],
    instrucciones: [{ linea: 6, columna: 8, lineaFinal: 15, columnaFinal: 18 }],
    'instrucciones/sitio': [trozo(11, '5:'), trozo(12, '7:'), trozo(13, '10:'), trozo(14, '13:')],
    'instrucciones/dato': [trozo(11, '10'), trozo(13, '2, -10')],
    'instrucciones/salto': [trozo(12, 'if_icmple     13')],
    lineas: [{ linea: 16, columna: 5, lineaFinal: 19, columnaFinal: 17 }],
    nota: [{ linea: 20, columna: 5, lineaFinal: 23, columnaFinal: 25 }],
    'nota/clase': [trozo(21, 'frame_type = 252 /* append */')],
    'nota/sitio': [trozo(22, 'offset_delta = 13')],
    'nota/tipos': [trozo(23, 'locals = [ int ]')],
  },
  piezas: [
    {
      id: 'descriptor',
      padre: null,
      nombre: 'El tipo del método',
      ingles: 'method descriptor',
      categoria: 'norma',
      queEs:
        'Lo que recibe y lo que devuelve, escrito con letras. Está así en el archivo, en la tabla de constantes.',
      porQue:
        'Quien llama a `suma` lleva escrito el mismo texto. Si no coinciden, para la máquina es otro método.',
      sinElla: 'Dos métodos que se llamaran igual no se podrían distinguir.',
      cita: { recurso: JVMS, lugar: '§4.3.3' },
    },
    {
      id: 'descriptor/parametros',
      padre: 'descriptor',
      nombre: '`(II)`',
      categoria: 'norma',
      queEs: 'Dos parámetros, los dos `int`.',
      porQue: 'Dice cuántos valores hay que sacar de la pila de quien llama, y de qué tipo son.',
    },
    {
      id: 'descriptor/devuelve',
      padre: 'descriptor',
      nombre: 'La `I` de fuera',
      categoria: 'norma',
      queEs: 'Lo que devuelve, otro `int`. En un método `void` habría una `V`.',
      porQue:
        'Forma parte del nombre completo. Cambiar solo esto ya rompe a quien estaba compilado con lo anterior.',
    },
    {
      id: 'permisos',
      padre: null,
      nombre: '`ACC_STATIC`',
      ingles: 'access flags',
      categoria: 'norma',
      queEs:
        'Un número en el que cada bit es una palabra del programa. Aquí solo está puesto el de `static`.',
      porQue: 'En un método que no es `static`, la variable 0 es `this`, y los parámetros empiezan en la 1.',
      cita: { recurso: JVMS, lugar: '§4.6' },
    },
    {
      id: 'medidas',
      padre: null,
      nombre: 'El sitio que pide',
      categoria: 'norma',
      queEs: 'Lo que hay que reservar para una llamada. Lo ha calculado `javac`.',
      porQue: 'La máquina prepara el marco de una vez y no tiene que hacerlo crecer.',
      sinElla:
        'Habría que recorrer el método para saber cuánto ocupa, o comprobar si cabe en cada instrucción.',
      termino: 'marco-de-llamada',
      cita: { recurso: JVMS, lugar: '§2.6, p. 19' },
    },
    {
      id: 'medidas/pila',
      padre: 'medidas',
      nombre: '`stack=2`',
      categoria: 'norma',
      queEs: 'Lo más alta que va a estar la pila de operandos.',
      porQue: 'Al sumar y al comparar hay dos valores a la vez, y en ningún sitio hay tres.',
      termino: 'pila-de-operandos',
    },
    {
      id: 'medidas/variables',
      padre: 'medidas',
      nombre: '`locals=3`',
      categoria: 'norma',
      queEs: 'Cuántas variables hacen falta. Son `a`, `b` y `c`, y aquí se llaman 0, 1 y 2.',
      porQue: 'Las instrucciones las nombran por su número. Si hubiera un `long`, contaría como dos.',
    },
    {
      id: 'medidas/argumentos',
      padre: 'medidas',
      nombre: '`args_size=2`',
      categoria: 'implementacion',
      queEs: 'Cuántas de esas variables vienen ya con valor.',
      porQue: 'No está escrito en el archivo. `javap` lo saca del tipo del método y lo pone para ayudar.',
    },
    {
      id: 'instrucciones',
      padre: null,
      nombre: 'Las instrucciones',
      categoria: 'norma',
      queEs: 'Quince bytes, diez instrucciones.',
      porQue: 'Es lo único de todo esto que se ejecuta.',
      sinElla: 'Un método sin código es `abstract` o `native`.',
      termino: 'bytecode',
      cita: { recurso: JVMS, lugar: '§4.7.3' },
    },
    {
      id: 'instrucciones/sitio',
      padre: 'instrucciones',
      nombre: 'El byte en el que empieza',
      categoria: 'norma',
      queEs: 'La distancia desde el principio del método.',
      porQue: 'Se salta del 5 al 7 y del 7 al 10 porque unas instrucciones ocupan dos bytes y otras, tres.',
      sinElla: 'Los saltos y las notas no tendrían a qué referirse.',
    },
    {
      id: 'instrucciones/dato',
      padre: 'instrucciones',
      nombre: 'Lo que va dentro de la instrucción',
      categoria: 'norma',
      queEs: 'Un número pequeño que la instrucción lleva consigo, en los bytes de detrás.',
      porQue:
        '`iinc` lleva dos, la variable y lo que le suma. Los números que no caben así van a la tabla de constantes.',
    },
    {
      id: 'instrucciones/salto',
      padre: 'instrucciones',
      nombre: '`if_icmple 13`',
      categoria: 'norma',
      queEs: 'Saca dos `int` y, si el primero es menor o igual que el segundo, sigue por el byte 13.',
      porQue: 'En el archivo no pone 13. Pone 6, los bytes que hay que avanzar, y `javap` hace la suma.',
    },
    {
      id: 'lineas',
      padre: null,
      nombre: '`LineNumberTable`',
      categoria: 'norma',
      queEs: 'De qué línea del programa sale cada grupo de instrucciones.',
      porQue: 'Con ella una excepción puede decir en qué línea ha ocurrido.',
      sinElla:
        'El programa funcionaría igual, y los errores dirían en qué archivo han ocurrido y no en qué línea.',
      cita: { recurso: JVMS, lugar: '§4.7.12' },
    },
    {
      id: 'nota',
      padre: null,
      nombre: '`StackMapTable`',
      categoria: 'norma',
      queEs: 'Lo que tiene que haber en las variables y en la pila en cada sitio al que se salta.',
      porQue:
        'Al byte 13 se llega por dos caminos. Con esto, el verificador no tiene que recorrerlos todos para saber qué traen.',
      sinElla:
        'La máquina rechazaría la clase. En un archivo de esta versión no se puede saltar a un sitio sin nota.',
      termino: 'verificador-de-bytecode',
      cita: { recurso: JVMS, lugar: '§4.7.4, pp. 120 y 121' },
    },
    {
      id: 'nota/clase',
      padre: 'nota',
      nombre: '`append`',
      categoria: 'norma',
      queEs: 'Dice que las variables son las de la nota anterior y alguna más, y que la pila está vacía.',
      porQue:
        'La anterior no está escrita. Es la del principio del método, que se deduce de sus parámetros. Contar solo lo que cambia ocupa menos.',
    },
    {
      id: 'nota/sitio',
      padre: 'nota',
      nombre: '`offset_delta = 13`',
      categoria: 'norma',
      queEs: 'A qué byte se refiere. En la primera nota es el número tal cual.',
      porQue: 'En las siguientes es la distancia a la anterior, menos uno.',
    },
    {
      id: 'nota/tipos',
      padre: 'nota',
      nombre: '`locals = [ int ]`',
      categoria: 'norma',
      queEs: 'El tipo de la variable que se añade, la 2.',
      porQue:
        'Los valores no se pueden saber sin ejecutar el método. Los tipos sí, y al verificador le basta con ellos.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'descriptor/parametros',
      hacia: 'medidas/argumentos',
      explicacion: 'De los dos parámetros sale el 2.',
    },
    {
      tipo: 'describe',
      desde: 'descriptor/devuelve',
      hacia: 'instrucciones',
      explicacion: 'Obliga a que el método acabe con `ireturn`, la vuelta que devuelve un `int`.',
    },
    {
      tipo: 'controla',
      desde: 'permisos',
      hacia: 'medidas/argumentos',
      explicacion: 'Si no fuera `static` habría uno más, `this`.',
    },
    {
      tipo: 'describe',
      desde: 'medidas/pila',
      hacia: 'instrucciones',
      explicacion: 'Si alguna instrucción necesitara una pila más alta, la clase no pasaría la comprobación.',
    },
    {
      tipo: 'describe',
      desde: 'medidas/variables',
      hacia: 'instrucciones',
      explicacion: 'Ninguna puede nombrar una variable que no esté en la cuenta.',
    },
    {
      tipo: 'alimenta',
      desde: 'instrucciones/dato',
      hacia: 'instrucciones/salto',
      explicacion: 'El 10 que pone `bipush` en la pila es uno de los dos números que compara.',
    },
    {
      tipo: 'necesita',
      desde: 'instrucciones/salto',
      hacia: 'nota',
      explicacion: 'Tiene que haber una nota para el byte 13, porque se puede saltar a él.',
    },
    {
      tipo: 'necesita',
      desde: 'instrucciones/salto',
      hacia: 'instrucciones/sitio',
      explicacion: 'El destino tiene que ser el principio de una instrucción, y el 13 lo es.',
    },
    {
      tipo: 'traduce',
      desde: 'lineas',
      hacia: 'instrucciones',
      explicacion: '`line 5: 4` dice que lo que empieza en el byte 4 salió de la línea 5.',
    },
    {
      tipo: 'describe',
      desde: 'nota/sitio',
      hacia: 'instrucciones/sitio',
      explicacion: 'Señala el `iload_2` del byte 13.',
    },
    {
      tipo: 'describe',
      desde: 'nota/tipos',
      hacia: 'medidas/variables',
      explicacion: 'Las variables 0 y 1 son `int` desde el principio, y esta es la que faltaba.',
    },
    {
      tipo: 'controla',
      desde: 'nota/clase',
      hacia: 'nota/tipos',
      explicacion: 'Cada clase de nota lleva unos datos distintos. Esta lleva los tipos que se añaden.',
    },
  ],
  recorridos: [
    {
      id: 'como-lo-lee-el-verificador',
      titulo: 'En el orden en que lo usa la máquina',
      pasos: [
        { pieza: 'descriptor', texto: 'Quien llama ha pedido `suma` con dos `int`. Este es el que buscaba.' },
        { pieza: 'medidas', texto: 'Ya se sabe cuánto va a ocupar el marco de cada llamada.' },
        {
          pieza: 'instrucciones',
          texto: 'El verificador las recorre una vez, de arriba abajo, apuntando tipos.',
        },
        {
          pieza: 'instrucciones/salto',
          texto: 'Aquí se puede seguir por dos sitios. Mira si hay nota para el 13.',
        },
        { pieza: 'nota', texto: 'La hay. Pide tres `int` y la pila vacía, y es lo que trae este camino.' },
        {
          pieza: 'instrucciones/dato',
          texto:
            'Por el otro camino pasa el `iinc`. Le suma algo a la variable 2, que sigue siendo un `int`.',
        },
        { pieza: 'nota/tipos', texto: 'Al llegar al 13 vuelve a comparar, y también coincide.' },
        {
          pieza: 'lineas',
          texto: 'Esto no lo ha mirado para nada. Solo sirve si un día salta una excepción.',
        },
      ],
    },
  ],
  fuentes: [{ recurso: JVMS, lugar: '§4.6 y §4.7.3' }],
};

export default diseccion;
