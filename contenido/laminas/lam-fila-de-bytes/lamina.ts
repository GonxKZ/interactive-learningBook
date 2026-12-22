import type { Lamina } from '#dominio/anatomia/lamina.ts';

const c23 = (lugar: string) => ({ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar });
const intel = (lugar: string) => ({ recurso: 'intel-2026-sdm-vol1', lugar });
const psabi = (lugar: string) => ({ recurso: 'system-v-2025-amd64-psabi', lugar });
const rfc3629 = (lugar: string) => ({ recurso: 'yergeau-2003-rfc3629-utf8', lugar });

/** Un byte en su casilla: lo que hay escrito y dónde está. */
const casilla = (byte: string, direccion: string) =>
  [
    { nombre: 'Byte', valor: byte, categoria: 'observacion' },
    { nombre: 'Dirección', valor: direccion, categoria: 'ilustracion', matiz: 'en este dibujo' },
  ] as const;

const lamina: Lamina = {
  id: 'lam-fila-de-bytes',
  titulo: 'Una fila de bytes y lo que hay guardado en ella',
  pregunta: '¿Qué hay de verdad en la memoria cuando un programa guarda un número, un texto y una struct?',
  omite: [
    'Las direcciones empiezan en 1000 para que se lean bien. Las de un programa de 64 bits son números mucho más grandes, y cambian de una ejecución a otra.',
    'Junta en 32 bytes seguidos cuatro cosas que un compilador podría dejar en cualquier orden y en sitios distintos.',
    'No enseña los chips. Dos bytes vecinos aquí pueden estar en chips diferentes, y eso se cuenta en el volumen 6.',
    'Los bytes son los de un PC con Linux. El orden se puede cambiar en el dibujo; los tamaños y las alineaciones, no.',
  ],
  fuentes: [c23('§3.7, §6.2.6.1 y §6.2.8'), intel('§1.3.1, §4.1.1 y §4.2.2'), psabi('§3.1.2'), rfc3629('§3')],
  piezas: [
    {
      id: 'direcciones',
      padre: null,
      nombre: 'Direcciones',
      ingles: 'addresses',
      categoria: 'norma',
      queEs: 'El número de cada casilla. Cada una guarda un byte y tiene el siguiente al de su vecina.',
      porQue: 'El programa tiene que poder decir cuál quiere, y un número vale para nombrar cualquiera.',
      sinElla: 'Los bytes seguirían ahí y no habría manera de pedir uno en concreto.',
      detalle: [
        'Los bits no tienen dirección. Para mirar uno hay que leer su byte entero y quedarse con ese bit.',
        'Una cosa que ocupa varias casillas se nombra por la primera. El número de este dibujo está «en la 1000» y llega hasta la 1003.',
      ],
      familia: { cuantas: 32, seDistinguenPor: 'su número, de 1000 a 1031' },
      termino: 'direccion',
      cita: c23('§3.7'),
    },
    {
      id: 'orden',
      padre: null,
      nombre: 'El orden',
      ingles: 'endianness',
      categoria: 'implementacion',
      queEs: 'La costumbre del procesador: qué byte de un número pone en la dirección más baja.',
      porQue:
        'Un número de cuatro bytes necesita cuatro casillas, y las casillas van en fila. Alguien tiene que decidir por qué extremo se empieza.',
      sinElla: 'Con los cuatro bytes delante no se sabría si el número es 313 210 061 o 3 442 780 946.',
      detalle: [
        'Solo cambia los números que ocupan más de un byte. El texto y los `char` se quedan donde estaban.',
        'Tampoco toca los bits de dentro de cada byte. `cd` se sigue escribiendo `cd` en los dos órdenes.',
      ],
      cifras: [
        {
          nombre: 'En un PC',
          valor: 'little-endian',
          categoria: 'implementacion',
          matiz: 'en x86-64',
          cita: intel('§1.3.1'),
        },
      ],
      termino: 'endianness',
      hito: 'ms-1980-cohen-endianness',
      cita: intel('§1.3.1'),
    },
    {
      id: 'lectura',
      padre: null,
      nombre: 'El tipo',
      ingles: 'type',
      categoria: 'norma',
      queEs: 'La regla con la que el programa lee unos bytes: cuántos toma y qué cuenta hace con ellos.',
      porQue: 'Los mismos cuatro bytes valen para un entero, para un trozo de texto y para un decimal.',
      sinElla: 'Quedan 32 bytes con números del 0 al 255, y ninguna pista de qué querían decir.',
      detalle: [
        'No está en la memoria. Vive en el código fuente, y el compilador lo convierte en la instrucción que lee.',
        'Un `unsigned char` lee los bytes tal como son, uno a uno, sin juntarlos con ninguna regla.',
      ],
      cita: c23('§6.2.6.1, párr. 4'),
    },
    {
      id: 'entero',
      padre: null,
      nombre: 'uint32_t',
      ingles: 'unsigned 32-bit integer',
      categoria: 'norma',
      queEs: 'El número `0x12ab34cd`, que son 313 210 061. Ocupa cuatro casillas seguidas.',
      porQue: 'Con un solo byte no se pasa de 255.',
      sinElla: 'Habría que guardar cada byte del número por separado y juntarlos a mano al leer.',
      cifras: [
        { nombre: 'Tamaño', valor: '4 bytes', categoria: 'norma' },
        {
          nombre: 'Alineación',
          valor: '4',
          categoria: 'abi',
          matiz: 'en Linux sobre x86-64',
          cita: psabi('§3.1.2'),
        },
      ],
      capitulo: 'enteros',
      termino: 'entero-sin-signo',
    },
    {
      id: 'pesa-1',
      padre: 'entero',
      nombre: 'cd',
      ingles: 'least significant byte',
      categoria: 'norma',
      queEs: 'El byte de las unidades. Son 205, y cuentan de una en una.',
      porQue: 'En toda escritura por posiciones hay una cifra que cuenta unidades.',
      cifras: [
        { nombre: 'Peso', valor: '1', categoria: 'norma' },
        { nombre: 'Aporta', valor: '205', categoria: 'norma' },
        { nombre: 'Dirección', valor: '1000 o 1003', categoria: 'implementacion', matiz: 'según el orden' },
      ],
    },
    {
      id: 'pesa-256',
      padre: 'entero',
      nombre: '34',
      categoria: 'norma',
      queEs: 'El segundo byte empezando por abajo. Son 52 grupos de 256.',
      porQue: 'Cuando las unidades llegan a 256 ya no caben en su byte, y se cuentan en el siguiente.',
      cifras: [
        { nombre: 'Peso', valor: '256', categoria: 'norma' },
        { nombre: 'Aporta', valor: '13 312', categoria: 'norma' },
        { nombre: 'Dirección', valor: '1001 o 1002', categoria: 'implementacion', matiz: 'según el orden' },
      ],
    },
    {
      id: 'pesa-65536',
      padre: 'entero',
      nombre: 'ab',
      categoria: 'norma',
      queEs: 'El tercero empezando por abajo. Son 171 grupos de 65 536.',
      porQue: 'Cada byte pesa 256 veces más que el anterior, porque un byte tiene 256 valores.',
      cifras: [
        { nombre: 'Peso', valor: '65 536', categoria: 'norma' },
        { nombre: 'Aporta', valor: '11 206 656', categoria: 'norma' },
        { nombre: 'Dirección', valor: '1002 o 1001', categoria: 'implementacion', matiz: 'según el orden' },
      ],
    },
    {
      id: 'pesa-mas',
      padre: 'entero',
      nombre: '12',
      ingles: 'most significant byte',
      categoria: 'norma',
      queEs: 'El byte que más pesa. Son 18 grupos de 16 777 216, casi todo el número.',
      porQue: 'Es la primera pareja de cifras cuando escribes el número en hexadecimal.',
      cifras: [
        { nombre: 'Peso', valor: '16 777 216', categoria: 'norma' },
        { nombre: 'Aporta', valor: '301 989 888', categoria: 'norma' },
        { nombre: 'Dirección', valor: '1003 o 1000', categoria: 'implementacion', matiz: 'según el orden' },
      ],
    },
    {
      id: 'texto',
      padre: null,
      nombre: '«café»',
      ingles: 'string',
      categoria: 'norma',
      queEs: 'Cuatro letras en UTF-8. Ocupan cinco casillas, porque la «é» gasta dos.',
      porQue: 'La memoria solo guarda números, así que cada letra tiene que tener el suyo.',
      detalle: [
        'Va seguida, sin huecos y sin dar la vuelta. Cada letra se lee por separado, y la primera siempre está en la dirección más baja.',
        'Un texto de C llevaría detrás un byte a cero para marcar el final. Aquí no está.',
      ],
      cifras: [
        { nombre: 'Tamaño', valor: '5 bytes', categoria: 'norma', cita: rfc3629('§3') },
        { nombre: 'Alineación', valor: '1', categoria: 'norma', cita: c23('§6.2.8') },
      ],
      termino: 'utf-8',
    },
    {
      id: 'letra-c',
      padre: 'texto',
      nombre: '63',
      categoria: 'norma',
      queEs: 'La «c», que es el 99.',
      porQue: 'Las letras sin acento conservan el número que tenían en ASCII, y caben en un byte.',
      cifras: casilla('63', '1004'),
      termino: 'ascii',
    },
    {
      id: 'letra-a',
      padre: 'texto',
      nombre: '61',
      categoria: 'norma',
      queEs: 'La «a», que es el 97.',
      porQue: 'En ASCII las minúsculas van seguidas y empiezan aquí.',
      cifras: casilla('61', '1005'),
      termino: 'ascii',
    },
    {
      id: 'letra-f',
      padre: 'texto',
      nombre: '66',
      categoria: 'norma',
      queEs: 'La «f», que es el 102. Está cinco números después de la «a».',
      porQue: 'Que vayan seguidas permite saber si algo es una letra con dos comparaciones.',
      cifras: casilla('66', '1006'),
      termino: 'ascii',
    },
    {
      id: 'e-empieza',
      padre: 'texto',
      nombre: 'c3',
      ingles: 'lead byte',
      categoria: 'norma',
      queEs: 'El primer byte de la «é». En binario empieza por `110`, que anuncia dos bytes.',
      porQue: 'El que lee necesita saber cuántos tiene que juntar antes de haberlos leído todos.',
      sinElla: 'El byte que queda, `a9`, no es ninguna letra por sí solo, y el descodificador da un error.',
      cifras: casilla('c3', '1007'),
      cita: rfc3629('§3'),
    },
    {
      id: 'e-sigue',
      padre: 'texto',
      nombre: 'a9',
      ingles: 'continuation byte',
      categoria: 'norma',
      queEs: 'El segundo byte de la «é». Empieza por `10`, la marca de los que continúan.',
      porQue: 'Los bits de la «é» no caben en un byte junto con las marcas.',
      sinElla: 'El anterior anuncia dos bytes y falta uno. Tampoco así hay letra.',
      cifras: casilla('a9', '1008'),
      cita: rfc3629('§3'),
    },
    {
      id: 'hueco',
      padre: null,
      nombre: 'Hueco',
      ingles: 'gap',
      categoria: 'abi',
      queEs: 'Siete casillas que no son de nadie, de la 1009 a la 1015.',
      porQue:
        'El decimal que viene detrás tiene que empezar en un múltiplo de 8, y el siguiente a 1008 es 1016.',
      detalle: [
        'Los bytes que hay dentro son los que dejó quien usó antes esa memoria. Aquí se dibujan sin número porque ningún programa correcto depende de ellos.',
      ],
      cifras: [{ nombre: 'Tamaño', valor: '7 bytes', categoria: 'abi', matiz: 'en este dibujo' }],
      termino: 'alineacion',
      cita: psabi('§3.1.2'),
    },
    {
      id: 'decimal',
      padre: null,
      nombre: 'double',
      ingles: 'double-precision number',
      categoria: 'implementacion',
      queEs: 'El número 1,0. Ocupa ocho casillas y casi todas están a cero.',
      porQue:
        'Con enteros no se puede guardar 0,5. Un `double` guarda aparte las cifras y por dónde va la coma.',
      detalle: [
        'Leídos como un entero de 64 bits, los mismos ocho bytes son 4 607 182 418 800 017 408. Que un 1,0 y un 1 se parezcan tan poco por dentro es lo normal.',
      ],
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '8 bytes',
          categoria: 'implementacion',
          matiz: 'en x86-64',
          cita: intel('§4.2.2'),
        },
        {
          nombre: 'Alineación',
          valor: '8',
          categoria: 'abi',
          matiz: 'en Linux sobre x86-64',
          cita: psabi('§3.1.2'),
        },
      ],
      capitulo: 'coma-flotante',
    },
    {
      id: 'cifras-del-decimal',
      padre: 'decimal',
      nombre: 'Seis ceros',
      ingles: 'fraction',
      categoria: 'implementacion',
      queEs: 'Los seis bytes que llevan las últimas cifras del número.',
      porQue: 'Un 1,0 no tiene cifras detrás de la coma. En un 0,1 estarían llenos.',
      cifras: [
        { nombre: 'Bytes', valor: '00 00 00 00 00 00', categoria: 'observacion' },
        {
          nombre: 'Direcciones',
          valor: '1016 a 1021, o 1018 a 1023',
          categoria: 'implementacion',
          matiz: 'según el orden',
        },
      ],
      cita: intel('§4.2.2'),
    },
    {
      id: 'signo-y-exponente',
      padre: 'decimal',
      nombre: 'f0 3f',
      ingles: 'sign and exponent',
      categoria: 'implementacion',
      queEs:
        'Los dos bytes que llevan el signo y por dónde va la coma. Al número se le lee `3ff0`, y en un PC están al revés.',
      porQue:
        'Con once bits para la coma, el mismo tipo sirve para números enormes y para números diminutos.',
      cifras: [
        { nombre: 'Bytes', valor: 'f0 3f', categoria: 'observacion', matiz: 'en little-endian' },
        {
          nombre: 'Direcciones',
          valor: '1022 y 1023, o 1016 y 1017',
          categoria: 'implementacion',
          matiz: 'según el orden',
        },
      ],
      cita: intel('§4.2.2'),
    },
    {
      id: 'medida',
      padre: null,
      nombre: 'struct medida',
      ingles: 'struct',
      categoria: 'abi',
      queEs: 'Una `struct` con un `char` y un `int`. Los datos son cinco bytes y ella ocupa ocho.',
      porQue: 'El programa quiere tratar la unidad y el valor como una sola cosa.',
      detalle: [
        'Es la segunda del programa del capítulo. Antes de llenarla, `memset` puso todos sus bytes a `ff`.',
      ],
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '8 bytes',
          categoria: 'abi',
          matiz: 'en Linux sobre x86-64',
          cita: psabi('§3.1.2'),
        },
        {
          nombre: 'Alineación',
          valor: '4',
          categoria: 'abi',
          matiz: 'la de su miembro más exigente',
          cita: psabi('§3.1.2'),
        },
      ],
      capitulo: 'structs-por-dentro',
    },
    {
      id: 'unidad',
      padre: 'medida',
      nombre: 'unidad',
      categoria: 'norma',
      queEs: 'Un `char` con una «m». Es el primer miembro, así que está donde empieza la `struct`.',
      porQue: 'Dice en qué se mide el valor.',
      cifras: casilla('6d', '1024'),
    },
    {
      id: 'relleno',
      padre: 'medida',
      nombre: 'Relleno',
      ingles: 'padding',
      categoria: 'abi',
      queEs: 'Tres bytes que el compilador deja vacíos entre los dos miembros.',
      porQue: '`valor` tiene que empezar en un múltiplo de 4, y el 1025 no lo es.',
      sinElla: '`valor` quedaría en la 1025, y habría procesadores que no podrían leerlo de una vez.',
      detalle: [
        'Aquí hay `ff` porque los dejó `memset`. La norma no dice qué tienen que valer, y por eso dos `struct` iguales pueden dar distinto en `memcmp`.',
      ],
      cifras: [
        { nombre: 'Bytes', valor: 'ff ff ff', categoria: 'observacion', matiz: 'en este programa' },
        { nombre: 'Direcciones', valor: '1025 a 1027', categoria: 'ilustracion', matiz: 'en este dibujo' },
      ],
      cita: c23('§6.2.6.1, párr. 6'),
    },
    {
      id: 'valor',
      padre: 'medida',
      nombre: 'valor',
      categoria: 'abi',
      queEs: 'Un `int` que vale 7. Ocupa cuatro bytes, y tres están a cero.',
      porQue: 'Es la medida. Lo de delante solo dice en qué unidades va.',
      cifras: [
        { nombre: 'Bytes', valor: '07 00 00 00', categoria: 'observacion', matiz: 'en little-endian' },
        { nombre: 'Direcciones', valor: '1028 a 1031', categoria: 'ilustracion', matiz: 'en este dibujo' },
      ],
      termino: 'complemento-a-dos',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'direcciones',
      hacia: 'entero',
      explicacion: 'Lo nombra la primera de sus cuatro, la 1000.',
    },
    {
      tipo: 'controla',
      desde: 'orden',
      hacia: 'entero',
      explicacion: 'Decide si en la 1000 va el `cd` o el `12`.',
    },
    {
      tipo: 'controla',
      desde: 'orden',
      hacia: 'decimal',
      explicacion: 'También da la vuelta a los ocho bytes de un `double`.',
      categoria: 'implementacion',
    },
    {
      tipo: 'controla',
      desde: 'orden',
      hacia: 'valor',
      explicacion:
        'Dentro de una `struct` cada miembro se da la vuelta por su cuenta. Los miembros no cambian de sitio.',
    },
    {
      tipo: 'traduce',
      desde: 'lectura',
      hacia: 'entero',
      explicacion: 'Toma cuatro bytes, multiplica cada uno por su peso y los suma.',
    },
    {
      tipo: 'traduce',
      desde: 'lectura',
      hacia: 'decimal',
      explicacion: 'Toma ocho, separa el signo, el exponente y las cifras, y hace otra cuenta.',
    },
    {
      tipo: 'traduce',
      desde: 'lectura',
      hacia: 'texto',
      explicacion: 'Busca en una tabla la letra de cada número.',
    },
    {
      tipo: 'precede',
      desde: 'pesa-1',
      hacia: 'pesa-256',
      explicacion: 'Cuando este llega a 255 y se le suma uno, vuelve a cero y el siguiente sube.',
    },
    {
      tipo: 'precede',
      desde: 'pesa-256',
      hacia: 'pesa-65536',
      explicacion: 'Le pasa el 1 que ya no le cabe.',
    },
    {
      tipo: 'precede',
      desde: 'pesa-65536',
      hacia: 'pesa-mas',
      explicacion: 'Le pasa el 1 que ya no le cabe.',
    },
    {
      tipo: 'precede',
      desde: 'letra-c',
      hacia: 'letra-a',
      explicacion: 'En un texto manda el orden en que se lee, y no lo cambia el procesador.',
    },
    {
      tipo: 'precede',
      desde: 'letra-a',
      hacia: 'letra-f',
      explicacion: 'Una casilla más allá está la letra siguiente.',
    },
    {
      tipo: 'precede',
      desde: 'letra-f',
      hacia: 'e-empieza',
      explicacion: 'Detrás de la «f» viene un byte que ya no es ASCII.',
    },
    {
      tipo: 'necesita',
      desde: 'e-empieza',
      hacia: 'e-sigue',
      explicacion: 'Lleva solo una parte de los bits de la «é».',
    },
    {
      tipo: 'necesita',
      desde: 'e-sigue',
      hacia: 'e-empieza',
      explicacion: 'Un byte que empieza por `10` no dice nada si no se sabe a quién continúa.',
    },
    {
      tipo: 'precede',
      desde: 'hueco',
      hacia: 'decimal',
      explicacion: 'Está ahí para que el `double` caiga en la 1016, que es 8 por 127.',
    },
    {
      tipo: 'compite',
      desde: 'signo-y-exponente',
      hacia: 'cifras-del-decimal',
      explicacion:
        'Se reparten 64 bits. Los que se gastan en decir por dónde va la coma se le quitan a las cifras.',
    },
    {
      tipo: 'precede',
      desde: 'unidad',
      hacia: 'relleno',
      explicacion: 'El `char` acaba en la 1024 y lo que sigue ya no es de ningún miembro.',
    },
    {
      tipo: 'necesita',
      desde: 'valor',
      hacia: 'relleno',
      explicacion: 'Esos tres bytes son los que lo llevan hasta un múltiplo de 4.',
    },
  ],
  recorridos: [
    {
      id: 'los-dos-ordenes',
      titulo: 'Un número que se guarda del derecho y del revés',
      pasos: [
        {
          pieza: 'entero',
          texto:
            'El programa guarda `0x12ab34cd`. Son cuatro bytes, `12`, `ab`, `34` y `cd`, y cuatro casillas.',
        },
        {
          pieza: 'orden',
          texto: 'Hay que decidir por qué extremo se empieza. En un PC se empieza por el que menos pesa.',
        },
        {
          pieza: 'pesa-1',
          texto: 'El `cd` cuenta unidades, así que va a la 1000. En una máquina big-endian iría a la 1003.',
        },
        {
          pieza: 'pesa-256',
          texto: 'Al `34` le toca la 1001. Sus dos cifras no se separan ni se dan la vuelta.',
        },
        { pieza: 'pesa-65536', texto: 'El `ab` va a la 1002, y al cambiar de orden, a la 1001.' },
        {
          pieza: 'pesa-mas',
          texto:
            'El `12` queda en la 1003. Si alguien lee estos cuatro bytes al revés, contará 18 unidades y 205 grupos de 16 777 216.',
        },
        {
          pieza: 'texto',
          texto:
            'Cambia el orden otra vez y mira «café». No se mueve, porque cada letra se guarda por su cuenta.',
        },
      ],
    },
    {
      id: 'donde-puede-empezar',
      titulo: 'Dónde puede empezar cada cosa',
      pasos: [
        { pieza: 'entero', texto: 'Un `uint32_t` pide un múltiplo de 4, y el 1000 lo es.' },
        {
          pieza: 'texto',
          texto: 'Un carácter puede empezar en cualquier sitio. «café» va de la 1004 a la 1008.',
        },
        {
          pieza: 'hueco',
          texto:
            'La primera libre es la 1009. Un `double` pide un múltiplo de 8, y hasta la 1016 no hay ninguno.',
        },
        {
          pieza: 'decimal',
          texto: 'Empieza en la 1016 y acaba en la 1023. Siete casillas se han quedado sin usar.',
        },
        {
          pieza: 'unidad',
          texto: 'Dentro de la `struct` pasa lo mismo a pequeña escala. El `char` ocupa la 1024.',
        },
        {
          pieza: 'relleno',
          texto: 'La 1025, la 1026 y la 1027 no son múltiplos de 4, así que se quedan vacías.',
        },
        {
          pieza: 'valor',
          texto: 'El `int` empieza en la 1028. Con sus cuatro bytes la `struct` llega a ocho.',
        },
      ],
    },
    {
      id: 'leer-con-otro-tipo',
      titulo: 'Leer lo que otro escribió',
      pasos: [
        {
          pieza: 'texto',
          texto: 'Apunta con un `uint32_t` a la 1004, donde empieza «café», y toma cuatro bytes.',
        },
        {
          pieza: 'lectura',
          texto: 'Nada lo impide desde la memoria. El tipo dice que hay que sumar pesos, y eso se hace.',
        },
        {
          pieza: 'e-empieza',
          texto: 'El cuarto byte es la mitad de una «é» y pasa por ser el que más pesa. Sale 3 278 266 723.',
        },
        {
          pieza: 'e-sigue',
          texto:
            'La otra mitad se ha quedado fuera. Este número no quiere decir nada, y el procesador no avisa.',
        },
      ],
    },
  ],
};

export default lamina;
