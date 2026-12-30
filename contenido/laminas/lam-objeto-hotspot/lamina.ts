import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CABECERA = {
  recurso: '09-2025-jep-450-compact-object-headers-exp',
  lugar: '«Current object headers»',
};
const COMPACTA = {
  recurso: '09-2025-jep-450-compact-object-headers-exp',
  lugar: '«Compact object headers»',
};
const COMPRIMIDA = {
  recurso: '09-2019-shipilev-quark-23-compressed-references',
  lugar: '«Zero-Based Mode»',
};
const ALINEADO = { recurso: '09-2019-shipilev-quark-24-object-alignment', lugar: '«Theory»' };
const HASH = { recurso: '09-2021-shipilev-quark-26-identity-hash-code', lugar: '«Theory»' };

const lamina: Lamina = {
  id: 'lam-objeto-hotspot',
  titulo: 'Los 32 bytes de una partícula',
  pregunta: '¿Qué hay en la memoria cuando Java crea un objeto con cuatro campos?',
  omite: [
    'Es HotSpot 21 en x86-64 con las opciones que trae puestas. En los otros casos cambian los sitios, y eso está en el segundo recorrido.',
    'De la descripción de la clase solo se dibuja que existe. Por dentro lleva sus métodos, sus constantes y mucho más.',
    'La cabecera es la de un objeto que nadie tiene cerrado. Con un cerrojo, en Java 21 esos ocho bytes guardan otra cosa.',
  ],
  fuentes: [CABECERA, COMPACTA, COMPRIMIDA, ALINEADO, HASH],
  piezas: [
    {
      id: 'variable',
      padre: null,
      nombre: 'La variable `p`',
      categoria: 'implementacion',
      queEs: 'Una referencia. En la pila o en un registro va la dirección entera, sin comprimir.',
      porQue:
        'El objeto puede cambiar de sitio y ser compartido. Lo que se copia al asignar o al llamar es esto.',
      sinElla: 'No habría manera de llegar al objeto, y el recolector se lo llevaría.',
      cita: COMPRIMIDA,
    },
    {
      id: 'objeto',
      padre: null,
      nombre: 'La partícula',
      categoria: 'implementacion',
      queEs: 'Treinta y dos bytes seguidos que empiezan en un múltiplo de ocho.',
      porQue: 'Los campos suman 17. El resto son la cabecera y los huecos.',
      sinElla: 'La referencia no llevaría a ninguna parte.',
      cita: ALINEADO,
    },
    {
      id: 'objeto/marca',
      padre: 'objeto',
      nombre: 'La marca, bytes 0 a 7',
      ingles: 'mark word',
      categoria: 'implementacion',
      queEs: 'Las notas que HotSpot toma sobre este objeto. Recién creado, vale 1.',
      porQue:
        'Cualquier objeto se puede cerrar, mover o usar como clave, y hay que apuntarlo en alguna parte.',
      sinElla: 'Haría falta una tabla aparte, con una entrada por objeto.',
      cita: CABECERA,
    },
    {
      id: 'objeto/marca/etiqueta',
      padre: 'objeto/marca',
      nombre: 'Etiqueta, bits 0 y 1',
      ingles: 'tag',
      categoria: 'implementacion',
      queEs: 'Dos bits que dicen cómo hay que leer el resto. 01 es que nadie lo tiene cerrado.',
      porQue: 'Los mismos ocho bytes se usan para varias cosas, y no a la vez.',
      sinElla: 'No se sabría si lo que hay es un hash o la dirección de un cerrojo.',
      cita: CABECERA,
    },
    {
      id: 'objeto/marca/edad',
      padre: 'objeto/marca',
      nombre: 'Edad, bits 3 a 6',
      ingles: 'GC age',
      categoria: 'implementacion',
      queEs: 'Cuatro bits para el recolector. Llevan la edad del objeto.',
      porQue: 'Un objeto que ya ha durado se trata de otra manera que uno nuevo.',
      sinElla: 'El recolector volvería a copiar una y otra vez lo que nunca se muere.',
      cita: CABECERA,
    },
    {
      id: 'objeto/marca/hash',
      padre: 'objeto/marca',
      nombre: 'Hash, bits 8 a 38',
      ingles: 'identity hash code',
      categoria: 'implementacion',
      queEs: 'Treinta y un bits a cero, hasta que alguien pregunta por el hash.',
      porQue: 'El número se elige al azar, así que hay que guardarlo para dar siempre el mismo.',
      sinElla: 'Una tabla que usara el objeto como clave no volvería a encontrarlo.',
      cita: HASH,
    },
    {
      id: 'objeto/clase',
      padre: 'objeto',
      nombre: 'La clase, bytes 8 a 11',
      ingles: 'class word',
      categoria: 'implementacion',
      queEs: 'Un puntero comprimido a la descripción de `Particula`. Todas las partículas llevan el mismo.',
      porQue: 'De ella salen los métodos que hay que llamar y cuánto mide el objeto.',
      sinElla: 'Desde una variable de tipo `Object` no se podría averiguar qué hay al otro lado.',
      cita: CABECERA,
    },
    {
      id: 'objeto/id',
      padre: 'objeto',
      nombre: '`id`, bytes 12 a 15',
      categoria: 'observacion',
      queEs: 'El `int`, que en la clase está escrito el tercero.',
      porQue: 'Detrás de la cabecera quedan cuatro bytes en los que no cabe el `double`, y este sí.',
      sinElla: 'Esos cuatro bytes se quedarían vacíos.',
    },
    {
      id: 'objeto/x',
      padre: 'objeto',
      nombre: '`x`, bytes 16 a 23',
      categoria: 'observacion',
      queEs: 'El `double`. Vale 0,5, y sus bytes son `3fe0000000000000`.',
      porQue: 'Ocho bytes tienen que empezar en un múltiplo de ocho. El 16 es el primero que queda libre.',
    },
    {
      id: 'objeto/viva',
      padre: 'objeto',
      nombre: '`viva`, byte 24',
      categoria: 'observacion',
      queEs: 'El `boolean`, en un byte entero. Está escrito el primero en la clase.',
      porQue: 'Va detrás de los números más grandes, que son más difíciles de colocar.',
    },
    {
      id: 'objeto/hueco',
      padre: 'objeto',
      nombre: 'Tres bytes sin usar',
      categoria: 'observacion',
      queEs: 'Relleno, del 25 al 27.',
      porQue: 'La referencia que viene detrás ocupa cuatro y tiene que empezar en un múltiplo de cuatro.',
      sinElla: 'La referencia empezaría en el 25 y habría que leerla en dos trozos.',
    },
    {
      id: 'objeto/nombre',
      padre: 'objeto',
      nombre: '`nombre`, bytes 28 a 31',
      categoria: 'observacion',
      queEs: 'Una referencia comprimida. Multiplicada por ocho es la dirección del texto.',
      porQue: 'El texto es otro objeto, con su propia cabecera, y puede estar en cualquier parte.',
      sinElla: 'Las letras tendrían que ir dentro, y no todas las partículas medirían lo mismo.',
    },
    {
      id: 'descripcion',
      padre: null,
      nombre: 'La descripción de la clase',
      categoria: 'implementacion',
      queEs: 'Lo que se guardó en el metaespacio al cargar `Particula`. Hay una para todas.',
      porQue: 'Lo que es igual en todos los objetos se escribe una vez.',
      sinElla: 'Cada partícula tendría que llevar encima la lista de sus métodos.',
      cita: CABECERA,
    },
    {
      id: 'texto',
      padre: null,
      nombre: 'El `String` «azul»',
      categoria: 'observacion',
      queEs: 'Otro objeto, de 24 bytes. Las letras están en un tercero.',
      porQue: 'Si diez partículas se llaman igual, pueden compartirlo.',
      sinElla: '`nombre` valdría `null`, que se guarda como un cero.',
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'variable',
      hacia: 'objeto',
      explicacion: 'Lleva la dirección del byte 0.',
    },
    {
      tipo: 'apunta',
      desde: 'objeto/clase',
      hacia: 'descripcion',
      explicacion: 'Por aquí se llega a los métodos cada vez que se llama a uno.',
    },
    {
      tipo: 'describe',
      desde: 'descripcion',
      hacia: 'objeto',
      explicacion:
        'Dice cuánto mide y en qué bytes hay referencias, que es lo que el recolector necesita saber.',
    },
    {
      tipo: 'apunta',
      desde: 'objeto/nombre',
      hacia: 'texto',
      explicacion: 'La partícula no contiene el texto. Sabe dónde está.',
    },
    {
      tipo: 'controla',
      desde: 'objeto/marca/etiqueta',
      hacia: 'objeto/marca/hash',
      explicacion: 'Solo con un 01 en la etiqueta hay un hash en esos bits.',
    },
    {
      tipo: 'controla',
      desde: 'objeto/marca/etiqueta',
      hacia: 'objeto/marca/edad',
      explicacion: 'Lo mismo. Con otra etiqueta, en Java 21, ahí hay parte de una dirección.',
    },
    {
      tipo: 'precede',
      desde: 'objeto/clase',
      hacia: 'objeto/id',
      explicacion: 'La cabecera acaba en el 12, y el primer campo empieza donde acaba.',
    },
    {
      tipo: 'precede',
      desde: 'objeto/id',
      hacia: 'objeto/x',
      explicacion: 'Con el `int` en medio, el `double` cae justo en el 16.',
    },
    {
      tipo: 'precede',
      desde: 'objeto/x',
      hacia: 'objeto/viva',
      explicacion: 'De mayor a menor, una vez tapado el hueco de la cabecera.',
    },
    {
      tipo: 'necesita',
      desde: 'objeto/nombre',
      hacia: 'objeto/hueco',
      explicacion: 'Del 25 hay que pasar al 28 para que caiga en un múltiplo de cuatro.',
    },
  ],
  recorridos: [
    {
      id: 'de-la-variable-al-texto',
      titulo: 'De la variable a las letras',
      pasos: [
        { pieza: 'variable', texto: 'Lleva la dirección de la partícula, y nada más.' },
        { pieza: 'objeto', texto: 'Ahí empiezan los 32 bytes.' },
        { pieza: 'objeto/clase', texto: 'Si hubiera que llamar a un método, se empezaría por aquí.' },
        { pieza: 'descripcion', texto: 'Con ella se sabe qué método es y dónde está cada campo.' },
        {
          pieza: 'objeto/nombre',
          texto: 'En el byte 28 hay otra referencia, comprimida. Por ocho, es una dirección.',
        },
        { pieza: 'texto', texto: 'Y en ese otro objeto hay otra más, que lleva a las letras.' },
      ],
    },
    {
      id: 'cinco-configuraciones',
      titulo: 'La misma partícula en cinco máquinas',
      pasos: [
        { pieza: 'objeto', texto: 'Java 21, tal como viene. Cabecera de 12 bytes y 32 en total.' },
        {
          pieza: 'objeto/clase',
          texto:
            'Sin comprimir la clase, este campo mide ocho bytes. Los datos empiezan en el 16, `x` pasa a ser el primero y la partícula mide 40.',
        },
        {
          pieza: 'objeto/nombre',
          texto:
            'Sin comprimir las referencias, esta mide ocho bytes y se va al 32. Otra vez son 40 en total.',
        },
        { pieza: 'objeto/id', texto: 'En Java 25, sin tocar nada, todo está donde estaba.' },
        {
          pieza: 'objeto/marca',
          texto:
            'Con cabeceras compactas, la clase se mete aquí y los datos empiezan en el 8. Quedan 28 bytes, que se redondean a 32.',
        },
      ],
    },
    {
      id: 'lo-que-cambia-solo',
      titulo: 'Lo que cambia sin que escribas en él',
      pasos: [
        { pieza: 'objeto/marca/hash', texto: 'Pasa de cero a un número la primera vez que alguien lo pide.' },
        { pieza: 'objeto/marca/edad', texto: 'La va subiendo el recolector.' },
        {
          pieza: 'objeto/marca/etiqueta',
          texto: 'Cambia mientras un hilo lo tiene cerrado con `synchronized`.',
        },
        {
          pieza: 'objeto/nombre',
          texto: 'Cambia si el recolector mueve el texto, aunque el texto sea el mismo.',
        },
        { pieza: 'variable', texto: 'Y esta también, si se mueve la partícula.' },
      ],
    },
  ],
};

export default lamina;
