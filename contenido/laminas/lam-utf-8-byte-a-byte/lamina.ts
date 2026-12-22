import type { Lamina } from '#dominio/anatomia/lamina.ts';

const rfc3629 = (lugar: string) => ({ recurso: 'yergeau-2003-rfc3629-utf8', lugar });

const lamina: Lamina = {
  id: 'lam-utf-8-byte-a-byte',
  titulo: 'De un carácter a sus bytes',
  pregunta: '¿Cómo se reparten los bits de un carácter entre uno, dos, tres o cuatro bytes?',
  omite: [
    'Enseña cuatro caracteres, uno por cada tamaño: «A», «ñ», «€» y «😀». Con cualquier otro se hace lo mismo.',
    'El dibujo de la letra lo pone el tipo de letra de tu pantalla. Ni Unicode ni UTF-8 dicen cómo es.',
    'No salen los caracteres que se forman con varios puntos de código, como una letra y un acento sueltos. Cada punto pasa por aquí por separado.',
  ],
  fuentes: [rfc3629('§1, §3, §4 y §10')],
  piezas: [
    {
      id: 'caracter',
      padre: null,
      nombre: 'Carácter',
      ingles: 'character',
      categoria: 'norma',
      queEs: 'Lo que alguien ha escrito. En el recorrido, una «ñ».',
      porQue: 'Es lo que hay que guardar, y la memoria no sabe guardar letras.',
      sinElla: 'No hay nada que codificar.',
      termino: 'unicode',
    },
    {
      id: 'punto',
      padre: null,
      nombre: 'Punto de código',
      ingles: 'code point',
      categoria: 'norma',
      queEs: 'El número que Unicode le da al carácter. El de la «ñ» es U+00F1, que es 241.',
      porQue: 'Con una sola lista para todos los alfabetos, un número quiere decir lo mismo en todas partes.',
      sinElla:
        'Cada país volvería a tener su tabla, y con los bytes habría que mandar el nombre de la tabla.',
      detalle: [
        'Es un número y nada más. No dice cuántos bytes ocupa.',
        'Hay sitio hasta U+10FFFF. De U+D800 a U+DFFF no hay caracteres, porque esos números se reservaron para UTF-16, y UTF-8 no los admite.',
      ],
      cifras: [
        { nombre: '«A»', valor: 'U+0041', categoria: 'norma' },
        { nombre: '«ñ»', valor: 'U+00F1', categoria: 'norma' },
        { nombre: '«€»', valor: 'U+20AC', categoria: 'norma' },
        { nombre: '«😀»', valor: 'U+1F600', categoria: 'norma' },
      ],
      termino: 'punto-de-codigo',
      cita: rfc3629('§3'),
    },
    {
      id: 'tamano',
      padre: null,
      nombre: 'Cuántos bytes',
      ingles: 'sequence length',
      categoria: 'norma',
      queEs: 'La regla que elige la plantilla mirando lo grande que es el número.',
      porQue:
        'Si todos gastaran cuatro bytes, un texto en inglés ocuparía cuatro veces más. Los números pequeños van en uno y los demás pagan lo que gastan.',
      sinElla:
        'Un mismo carácter se podría escribir de varias maneras, y un filtro que busque una no vería las otras.',
      detalle: [
        'Siempre vale la plantilla más corta en la que quepa. La norma prohíbe usar una más larga y rellenar con ceros.',
      ],
      cifras: [
        { nombre: 'Un byte', valor: 'hasta U+007F', categoria: 'norma', cita: rfc3629('§3') },
        { nombre: 'Dos', valor: 'hasta U+07FF', categoria: 'norma', cita: rfc3629('§3') },
        { nombre: 'Tres', valor: 'hasta U+FFFF', categoria: 'norma', cita: rfc3629('§3') },
        { nombre: 'Cuatro', valor: 'hasta U+10FFFF', categoria: 'norma', cita: rfc3629('§3') },
      ],
      cita: rfc3629('§3'),
    },
    {
      id: 'bits',
      padre: null,
      nombre: 'Los bits del número',
      ingles: 'code point bits',
      categoria: 'norma',
      queEs: 'El punto de código en binario, con ceros delante hasta llenar los huecos de la plantilla.',
      porQue: 'Los bytes guardan bits, y hay que saber cuál va a cada hueco.',
      sinElla: 'Quedarían las marcas de los bytes, y dentro nada.',
      cifras: [
        { nombre: 'En un byte', valor: '7 bits', categoria: 'norma' },
        { nombre: 'En dos', valor: '11 bits', categoria: 'norma' },
        { nombre: 'En tres', valor: '16 bits', categoria: 'norma' },
        { nombre: 'En cuatro', valor: '21 bits', categoria: 'norma' },
      ],
      cita: rfc3629('§3'),
    },
    {
      id: 'ceros-de-delante',
      padre: 'bits',
      nombre: 'Ceros de delante',
      ingles: 'leading zeros',
      categoria: 'norma',
      queEs:
        'Los que completan el número por la izquierda. La «ñ» tiene ocho cifras y once huecos, así que lleva tres.',
      porQue: 'Por la izquierda no cambian el valor. Por la derecha lo doblarían con cada cero.',
    },
    {
      id: 'los-de-arriba',
      padre: 'bits',
      nombre: 'Los que sobran arriba',
      ingles: 'high bits',
      categoria: 'norma',
      queEs: 'Lo que queda después de repartir grupos de seis desde la derecha. En la «ñ», `00011`.',
      porQue: 'El primer byte gasta más sitio en su marca, así que le tocan menos bits.',
    },
    {
      id: 'grupo-de-seis',
      padre: 'bits',
      nombre: 'Grupo de seis',
      ingles: 'six-bit group',
      categoria: 'norma',
      queEs: 'Seis bits seguidos, contados desde la derecha. En la «ñ» hay uno, `110001`.',
      porQue: 'Un byte tiene ocho y los que continúan gastan dos en la marca.',
      detalle: ['En «€» hay dos grupos y en «😀», tres. Por eso el programa desplaza de seis en seis.'],
    },
    {
      id: 'primer-byte',
      padre: null,
      nombre: 'Primer byte',
      ingles: 'lead byte',
      categoria: 'norma',
      queEs: 'El que va delante. Con mirarlo se sabe cuántos hay que juntar.',
      porQue: 'Quien lee recibe los bytes de uno en uno y tiene que saber cuándo ha terminado un carácter.',
      sinElla: 'Los de detrás no se pueden leer. Falta la parte alta del número y no se sabe cuántos eran.',
      cifras: [
        { nombre: 'En «ñ»', valor: 'c3', categoria: 'norma' },
        { nombre: 'En «€»', valor: 'e2', categoria: 'norma' },
        { nombre: 'En «😀»', valor: 'f0', categoria: 'norma' },
      ],
      termino: 'utf-8',
      cita: rfc3629('§3'),
    },
    {
      id: 'marca-de-cuantos',
      padre: 'primer-byte',
      nombre: 'Marca de cuántos',
      ingles: 'length prefix',
      categoria: 'norma',
      queEs: 'Tantos unos como bytes tiene el carácter, y un cero para cerrar la cuenta.',
      porQue:
        'El cero hace falta. Sin él, el primer bit del número se confundiría con otro uno de la cuenta.',
      sinElla: 'No se podría distinguir este byte de una letra suelta ni de uno que continúa.',
      cifras: [
        { nombre: 'Un byte', valor: '0', categoria: 'norma' },
        { nombre: 'Dos', valor: '110', categoria: 'norma' },
        { nombre: 'Tres', valor: '1110', categoria: 'norma' },
        { nombre: 'Cuatro', valor: '11110', categoria: 'norma' },
      ],
      cita: rfc3629('§3'),
    },
    {
      id: 'hueco-de-arriba',
      padre: 'primer-byte',
      nombre: 'Hueco del primero',
      categoria: 'norma',
      queEs: 'Lo que queda libre detrás de la marca. Ahí van los bits altos del número.',
      porQue: 'Si solo llevara la marca, se perdería casi un byte en cada carácter.',
      cifras: [
        { nombre: 'Un byte', valor: '7 bits', categoria: 'norma' },
        { nombre: 'Dos', valor: '5 bits', categoria: 'norma' },
        { nombre: 'Tres', valor: '4 bits', categoria: 'norma' },
        { nombre: 'Cuatro', valor: '3 bits', categoria: 'norma' },
      ],
      cita: rfc3629('§3'),
    },
    {
      id: 'byte-que-sigue',
      padre: null,
      nombre: 'Byte de continuación',
      ingles: 'continuation byte',
      categoria: 'norma',
      queEs: 'Cada uno de los que van detrás. La «A» no tiene, la «ñ» tiene uno, «€» tiene dos y «😀», tres.',
      porQue: 'Los números grandes no caben en el primero.',
      sinElla: 'El primero anuncia más bytes de los que hay, y el descodificador lo da por inválido.',
      cifras: [
        { nombre: 'En «ñ»', valor: 'b1', categoria: 'norma' },
        { nombre: 'En «€»', valor: '82 ac', categoria: 'norma' },
        { nombre: 'En «😀»', valor: '9f 98 80', categoria: 'norma' },
      ],
      cita: rfc3629('§3'),
    },
    {
      id: 'marca-de-seguir',
      padre: 'byte-que-sigue',
      nombre: 'Marca de seguir',
      ingles: 'continuation prefix',
      categoria: 'norma',
      queEs: 'Un `10` al principio. No lo lleva ningún primer byte.',
      porQue: 'Quien caiga en medio de un texto lo ve y sabe que tiene que retroceder.',
      sinElla:
        'Un byte de detrás podría valer lo mismo que una barra o una coma, y un programa partiría el texto por ahí.',
      cita: rfc3629('§1'),
    },
    {
      id: 'hueco-de-seis',
      padre: 'byte-que-sigue',
      nombre: 'Hueco de seis',
      categoria: 'norma',
      queEs: 'Los seis bits libres. Aquí va un grupo del número, tal como estaba.',
      porQue:
        'Los grupos se copian sin darles la vuelta, y por eso el orden de los bytes coincide con el de los números.',
      cita: rfc3629('§1'),
    },
  ],
  relaciones: [
    {
      tipo: 'traduce',
      desde: 'punto',
      hacia: 'caracter',
      explicacion: 'Unicode empareja cada carácter con un número. Aquí termina su trabajo.',
    },
    {
      tipo: 'transforma',
      desde: 'punto',
      hacia: 'bits',
      explicacion: 'El mismo número, escrito en base dos.',
    },
    {
      tipo: 'controla',
      desde: 'punto',
      hacia: 'tamano',
      explicacion: 'Cuanto más grande es el número, más bytes pide.',
    },
    {
      tipo: 'controla',
      desde: 'tamano',
      hacia: 'marca-de-cuantos',
      explicacion: 'Pone un uno por byte y el cero que cierra.',
    },
    {
      tipo: 'controla',
      desde: 'tamano',
      hacia: 'ceros-de-delante',
      explicacion: 'Según los huecos que haya, faltan más o menos cifras.',
    },
    {
      tipo: 'alimenta',
      desde: 'los-de-arriba',
      hacia: 'hueco-de-arriba',
      explicacion: 'Van al primer byte en el mismo orden.',
    },
    {
      tipo: 'alimenta',
      desde: 'grupo-de-seis',
      hacia: 'hueco-de-seis',
      explicacion: 'Cada grupo entero llena un byte de los que siguen.',
    },
    {
      tipo: 'describe',
      desde: 'marca-de-cuantos',
      hacia: 'byte-que-sigue',
      explicacion: 'Dice cuántos vienen detrás.',
    },
    {
      tipo: 'necesita',
      desde: 'primer-byte',
      hacia: 'byte-que-sigue',
      explicacion: 'En cuanto el carácter pasa de U+007F, el primero solo lleva una parte del número.',
    },
    {
      tipo: 'necesita',
      desde: 'byte-que-sigue',
      hacia: 'primer-byte',
      explicacion: 'Suelto no se sabe de qué carácter era.',
    },
    {
      tipo: 'protege',
      desde: 'marca-de-seguir',
      hacia: 'primer-byte',
      explicacion: 'Impide que un byte de detrás se confunda con el principio de otro carácter.',
    },
  ],
  recorridos: [
    {
      id: 'una-enie',
      titulo: 'Guardar una eñe',
      pasos: [
        { pieza: 'caracter', texto: 'Alguien escribe «ñ».' },
        { pieza: 'punto', texto: 'Unicode dice que es U+00F1. En decimal, 241.' },
        {
          pieza: 'bits',
          texto: 'En binario es `11110001`, con ocho cifras. En la plantilla de un byte solo caben siete.',
        },
        { pieza: 'tamano', texto: 'Le toca la de dos bytes, `110xxxxx 10xxxxxx`, que tiene once huecos.' },
        { pieza: 'ceros-de-delante', texto: 'Se ponen tres ceros a la izquierda. Queda `00011110001`.' },
        { pieza: 'grupo-de-seis', texto: 'Los seis de la derecha, `110001`, forman un grupo.' },
        {
          pieza: 'hueco-de-seis',
          texto: 'Van al segundo byte, detrás de su `10`. Sale `10110001`, que es `b1`.',
        },
        { pieza: 'los-de-arriba', texto: 'Quedan cinco, `00011`.' },
        { pieza: 'hueco-de-arriba', texto: 'Van al primero, detrás de `110`. Sale `11000011`, que es `c3`.' },
        { pieza: 'primer-byte', texto: 'En el archivo queda `c3 b1`.' },
      ],
    },
    {
      id: 'de-vuelta',
      titulo: 'Leer un euro',
      pasos: [
        { pieza: 'primer-byte', texto: 'Llega `e2`, que en binario es `11100010`.' },
        {
          pieza: 'marca-de-cuantos',
          texto: 'Empieza por tres unos y un cero. El carácter tiene tres bytes.',
        },
        { pieza: 'hueco-de-arriba', texto: 'Quitada la marca queda `0010`, el principio del número.' },
        {
          pieza: 'byte-que-sigue',
          texto: 'Los dos siguientes son `82` y `ac`. Los dos empiezan por `10`, así que valen.',
        },
        { pieza: 'hueco-de-seis', texto: 'Sin sus marcas dejan `000010` y `101100`.' },
        { pieza: 'bits', texto: 'Uno detrás de otro son `0010000010101100`.' },
        {
          pieza: 'punto',
          texto: 'Es el `0x20ac`. Pide tres bytes y ha venido en tres, así que se da por bueno.',
        },
        { pieza: 'caracter', texto: 'En la lista de Unicode es «€».' },
      ],
    },
    {
      id: 'caer-en-medio',
      titulo: 'Empezar a leer por la mitad',
      pasos: [
        {
          pieza: 'byte-que-sigue',
          texto: 'Alguien salta a un punto cualquiera de un archivo y se encuentra un `98`.',
        },
        { pieza: 'marca-de-seguir', texto: 'Empieza por `10`. Está dentro de un carácter.' },
        {
          pieza: 'primer-byte',
          texto:
            'Retrocede uno y encuentra `9f`, que también empieza por `10`. Retrocede otro y encuentra `f0`, que ya es un principio.',
        },
        {
          pieza: 'marca-de-cuantos',
          texto: 'Cuatro unos, cuatro bytes. Era «😀», y ha hecho falta retroceder dos.',
        },
      ],
    },
    {
      id: 'demasiado-largo',
      titulo: 'El punto que se cuela',
      pasos: [
        {
          pieza: 'punto',
          texto: 'El punto de una ruta es U+002E. Cabe en un byte, `2e`, y ahí tendría que acabar todo.',
        },
        {
          pieza: 'ceros-de-delante',
          texto: 'Alguien le pone cinco ceros delante, y con once cifras llena la plantilla de dos.',
        },
        {
          pieza: 'primer-byte',
          texto: 'Salen `c0` y `ae`. Un filtro que busca el byte `2e` no encuentra ninguno.',
        },
        {
          pieza: 'tamano',
          texto: 'El descodificador tiene que rechazarlo. Con ese número tocaba un byte, y han venido dos.',
        },
      ],
    },
  ],
};

export default lamina;
