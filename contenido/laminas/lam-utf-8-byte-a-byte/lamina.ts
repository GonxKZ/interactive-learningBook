import type { Lamina } from '#dominio/anatomia/lamina.ts';

const rfc3629 = (lugar: string) => ({ recurso: 'yergeau-2003-rfc3629-utf8', lugar });

const lamina: Lamina = {
  id: 'lam-utf-8-byte-a-byte',
  titulo: 'De un carácter a sus bytes',
  pregunta: '¿Cómo se reparten los bits de un carácter entre uno, dos, tres o cuatro bytes?',
  omite: [
    'Enseña un punto de código cada vez. Una letra y su acento suelto son dos, y cada uno pasa por aquí por separado.',
    'El dibujo de la letra lo pone el tipo de letra de tu pantalla. Ni Unicode ni UTF-8 dicen cómo es.',
    'En «El último que cabe en cada tamaño» el papel de la letra se queda en blanco. Unos números no son de ninguna, y otros son de alfabetos que este libro no trae.',
  ],
  fuentes: [
    rfc3629('§1, §3, §4 y §10'),
    {
      recurso: 'pike-2003-utf8-history',
      lugar: 'correo del 30 de abril de 2003 y textos de Thompson que lleva detrás',
    },
  ],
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
      id: 'los-de-arriba',
      padre: 'bits',
      nombre: 'Los que sobran arriba',
      ingles: 'high bits',
      categoria: 'norma',
      queEs: 'Lo que queda después de repartir grupos de seis desde la derecha. En la «ñ», `00011`.',
      porQue: 'El primer byte gasta más sitio en su marca, así que le tocan menos bits.',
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
        {
          pieza: 'tamano',
          texto: 'Pasa de U+007F, que es 127, y no llega a U+07FF, que es 2047. Le toca la de dos bytes.',
        },
        {
          pieza: 'bits',
          texto: 'Es `110xxxxx 10xxxxxx`, con once huecos. A la izquierda quedan tres sitios sin cifra.',
        },
        {
          pieza: 'ceros-de-delante',
          texto: 'Se ponen tres ceros. Queda `00011110001`, que sigue siendo 241.',
        },
        {
          pieza: 'grupo-de-seis',
          texto: 'Se cuentan seis desde la derecha, `110001`, y se separan de los demás.',
        },
        {
          pieza: 'hueco-de-seis',
          texto: 'Van al segundo byte, detrás de su `10`. Sale `10110001`, que es `b1`.',
        },
        {
          pieza: 'hueco-de-arriba',
          texto:
            'Quedan cinco, `00011`, que van al primero. Detrás de su `110` sale `11000011`, que es `c3`.',
        },
        { pieza: 'primer-byte', texto: 'En el archivo van seguidos, `c3 b1`, sin nada que los separe.' },
      ],
    },
    {
      id: 'una-a',
      titulo: 'Guardar una A',
      pasos: [
        { pieza: 'caracter', texto: 'Alguien escribe «A».' },
        { pieza: 'punto', texto: 'Es U+0041, que en decimal es 65. Es el número que ya tenía en ASCII.' },
        { pieza: 'bits', texto: 'En binario es `1000001`. Son siete cifras.' },
        { pieza: 'tamano', texto: 'No pasa de U+007F, así que le basta con un byte.' },
        { pieza: 'marca-de-cuantos', texto: 'Ese byte lleva un cero delante y tiene siete huecos.' },
        {
          pieza: 'hueco-de-arriba',
          texto: 'Bajan las siete sin repartir nada. Sale `01000001`, que es `41`.',
        },
        {
          pieza: 'primer-byte',
          texto: 'En el archivo queda `41`, igual que lo habría escrito un programa que solo supiera ASCII.',
        },
      ],
    },
    {
      id: 'una-cara',
      titulo: 'Guardar una cara',
      pasos: [
        { pieza: 'caracter', texto: 'Alguien manda una cara sonriente.' },
        { pieza: 'punto', texto: 'Es U+1F600. En decimal, 128 512.' },
        {
          pieza: 'bits',
          texto: 'En binario tiene diecisiete cifras, `11111011000000000`.',
        },
        {
          pieza: 'tamano',
          texto: 'Pasa de U+FFFF, el último que cabe en tres bytes. Le toca la plantilla de cuatro.',
        },
        {
          pieza: 'bits',
          texto:
            'Son veintiún huecos, tres en el primer byte y seis en cada uno de los demás. Faltan cuatro cifras.',
        },
        { pieza: 'ceros-de-delante', texto: 'Se ponen cuatro ceros delante.' },
        {
          pieza: 'grupo-de-seis',
          texto: 'Contando desde la derecha salen tres grupos, `000000`, `011000` y `011111`.',
        },
        {
          pieza: 'bits',
          texto: 'Cada uno llena un byte de los de detrás. Quedan `80`, `98` y `9f`.',
        },
        {
          pieza: 'hueco-de-arriba',
          texto: 'Para el primero solo quedan tres ceros. Con su marca sale `11110000`, que es `f0`.',
        },
        {
          pieza: 'primer-byte',
          texto: 'En el archivo van `f0 9f 98 80`. La cara ocupa lo mismo que cuatro letras del inglés.',
        },
      ],
    },
    {
      id: 'el-ultimo-que-cabe',
      titulo: 'El último que cabe en cada tamaño',
      pasos: [
        { pieza: 'primer-byte', texto: 'U+007F son siete unos. Es el último que cabe en un byte, `7f`.' },
        {
          pieza: 'bits',
          texto: 'El siguiente, U+0080, tiene ocho cifras y ya ocupa dos bytes, `c2 80`.',
        },
        { pieza: 'bits', texto: 'U+07FF son once unos y llena los huecos de los dos. Sale `df bf`.' },
        { pieza: 'bits', texto: 'U+0800 tiene doce cifras y ocupa tres bytes, `e0 a0 80`.' },
        { pieza: 'bits', texto: 'U+FFFF son dieciséis unos y llena los de tres. Sale `ef bf bf`.' },
        { pieza: 'bits', texto: 'U+10000 tiene diecisiete y ocupa cuatro, `f0 90 80 80`.' },
        {
          pieza: 'bits',
          texto:
            'U+10FFFF es el último de Unicode, `f4 8f bf bf`. En veintiún huecos cabría casi el doble de números.',
        },
      ],
    },
    {
      id: 'de-vuelta',
      titulo: 'Leer un euro',
      pasos: [
        { pieza: 'primer-byte', texto: 'Llega un byte, `e2`. En binario es `11100010`.' },
        {
          pieza: 'byte-que-sigue',
          texto: 'Empieza por tres unos y un cero. El carácter tiene tres bytes, así que faltan dos.',
        },
        {
          pieza: 'bits',
          texto: 'Quitada la marca queda `0010`, el principio del número. De momento vale 2.',
        },
        {
          pieza: 'marca-de-seguir',
          texto: 'Llega `82`, que es `10000010`. Empieza por `10`, así que es la continuación.',
        },
        {
          pieza: 'bits',
          texto: 'Sus seis bits, `000010`, se ponen detrás. Ahora el número vale 2 × 64 + 2, que son 130.',
        },
        { pieza: 'byte-que-sigue', texto: 'Llega `ac`, que es `10101100`. También empieza por `10`.' },
        {
          pieza: 'bits',
          texto: 'Con sus seis, `101100`, están los dieciséis. Son 130 × 64 + 44, o sea, 8364.',
        },
        {
          pieza: 'tamano',
          texto:
            'En hexadecimal es U+20AC. Un número así pide tres bytes y en tres ha venido, así que se da por bueno.',
        },
        { pieza: 'caracter', texto: 'En la lista de Unicode es «€».' },
      ],
    },
    {
      id: 'caer-en-medio',
      titulo: 'Empezar a leer por la mitad',
      pasos: [
        {
          pieza: 'marca-de-seguir',
          texto:
            'Alguien salta a un punto cualquiera de un archivo y encuentra un `98`. Empieza por `10`, así que ha caído dentro de un carácter.',
        },
        {
          pieza: 'byte-que-sigue',
          texto: 'Retrocede uno y encuentra `9f`, que también empieza por `10`.',
        },
        { pieza: 'primer-byte', texto: 'Retrocede otro y encuentra `f0`, que ya es un principio.' },
        {
          pieza: 'byte-que-sigue',
          texto: 'Tiene cuatro unos, así que son cuatro bytes. El que falta por mirar es `80`.',
        },
        {
          pieza: 'caracter',
          texto: 'Era una cara. Ha hecho falta retroceder dos bytes, y nunca hacen falta más de tres.',
        },
      ],
    },
    {
      id: 'falta-el-ultimo',
      titulo: 'Falta el último byte',
      pasos: [
        { pieza: 'primer-byte', texto: 'Llega `e2`, que anuncia tres bytes.' },

        { pieza: 'byte-que-sigue', texto: 'Llega `82`, y ahí se acaba el archivo.' },
        {
          pieza: 'bits',
          texto:
            'Hay diez cifras de dieciséis. Según las seis que faltan, podía ser cualquiera de 64 números, de U+2080 a U+20BF.',
        },
        {
          pieza: 'caracter',
          texto: 'Quien lee no adivina. Pone «�», que está reservado para lo que no se ha podido leer.',
        },
      ],
    },
    {
      id: 'partida-en-dos',
      titulo: 'Una eñe partida entre dos lecturas',
      pasos: [
        {
          pieza: 'primer-byte',
          texto:
            'Un programa lee un archivo de 4096 en 4096 bytes. El primer trozo acaba en `c3`, que anuncia dos, y ahí solo está él.',
        },
        {
          pieza: 'caracter',
          texto: 'Si no lo guarda, pone «�» en su lugar y pide el trozo siguiente.',
        },
        {
          pieza: 'byte-que-sigue',
          texto:
            'Ese trozo empieza por `b1`, que es una continuación y no tiene nada delante. Pone otro «�». Donde había una eñe salen dos.',
        },
        {
          pieza: 'primer-byte',
          texto: 'Si lo guarda, lo pone delante de lo que llega. `c3` y `b1` vuelven a estar juntos.',
        },
        { pieza: 'caracter', texto: 'Sale la «ñ», como si nadie la hubiera partido.' },
      ],
    },
    {
      id: 'anio-en-latin-1',

      titulo: 'Un archivo que no era UTF-8',
      pasos: [
        {
          pieza: 'primer-byte',
          texto:
            'Alguien guardó «año» con Latin-1, que da a la «ñ» un solo byte, `f1`. Quien lo lee cree que es UTF-8.',
        },
        {
          pieza: 'byte-que-sigue',
          texto: '`f1` es `11110001`. Empieza por cuatro unos y un cero, así que anuncia tres bytes más.',
        },
        {
          pieza: 'byte-que-sigue',
          texto: 'Detrás viene la «o», `6f`, que es `01101111`. No empieza por `10`: no continúa nada.',
        },
        {
          pieza: 'caracter',
          texto: 'En lugar del `f1` se pone «�», y se vuelve a empezar en la «o». Sale «a�o».',
        },
      ],
    },
    {
      id: 'enie-en-latin-1',
      titulo: 'La eñe leída con otra tabla',
      pasos: [
        {
          pieza: 'primer-byte',
          texto: 'En el archivo hay una «ñ», `c3 b1`, y quien lo abre cree que es Latin-1.',
        },
        {
          pieza: 'marca-de-cuantos',
          texto: 'En Latin-1 cada byte es una letra y no hay marcas. `11000011` se lee entero.',
        },
        { pieza: 'punto', texto: 'Es el 195, y en esa tabla el 195 es «Ã».' },
        {
          pieza: 'caracter',
          texto:
            'El otro, `10110001`, es el 177, «±». Donde había una eñe salen dos letras, y no salta ningún error.',
        },
        {
          pieza: 'primer-byte',
          texto:
            'Si ahora se guarda en UTF-8, la «Ã» es una letra como otra cualquiera, la 195, y ocupa dos bytes, `c3 83`.',
        },
        {
          pieza: 'byte-que-sigue',
          texto:
            'La «±», que es la 177, ocupa otros dos, `c2 b1`. La eñe tenía dos bytes, y lo que hay ahora en su lugar tiene cuatro.',
        },
      ],
    },
    {
      id: 'se-pierden-tres',
      titulo: 'Tres bytes que se pierden sin que se note',
      pasos: [
        {
          pieza: 'byte-que-sigue',
          texto:
            'Un texto termina en «€…». El euro son `e2 82 ac`, y los tres puntos, que van en un solo carácter, `e2 80 a6`.',
        },
        { pieza: 'byte-que-sigue', texto: 'Por el camino se pierden los tres del medio, `ac e2 80`.' },
        {
          pieza: 'marca-de-seguir',
          texto: 'Detrás de `82` llega ahora `a6`. Empieza por `10`, así que se toma por la continuación.',
        },
        {
          pieza: 'caracter',
          texto: 'Sale «₦», un signo correcto que nadie había escrito. Ningún programa protesta.',
        },
      ],
    },
    {
      id: 'dos-es',
      titulo: 'Una é hecha con una e y un acento',
      pasos: [
        {
          pieza: 'bits',
          texto: 'La «é» tiene un punto de código para ella, U+00E9. Son dos bytes, `c3 a9`.',
        },
        {
          pieza: 'punto',
          texto:
            'También se puede escribir con dos puntos de código. El primero es el de la «e» corriente, U+0065, y ocupa un byte, `65`.',
        },
        {
          pieza: 'bits',
          texto:
            'El otro es U+0301, un acento que se dibuja encima de lo que tenga delante. Ocupa dos, `cc 81`.',
        },
        {
          pieza: 'caracter',
          texto:
            'En la pantalla salen iguales. En el archivo una ocupa dos bytes y la otra, tres, y un programa que los compare dirá que son textos distintos.',
        },
      ],
    },
    {
      id: 'demasiado-largo',
      titulo: 'El punto que se cuela',
      pasos: [
        {
          pieza: 'primer-byte',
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
          texto:
            'Quien lee junta los once bits y le sale otra vez U+002E. Ese número pide un byte, y han venido dos.',
        },
        {
          pieza: 'caracter',
          texto:
            'Tiene que rechazarlo. Si lo da por bueno, el punto aparece cuando el filtro ya ha dejado pasar el texto.',
        },
      ],
    },
    {
      id: 'caben-y-no-valen',
      titulo: 'Números que caben y no valen',
      pasos: [
        { pieza: 'bits', texto: 'U+D800 tiene dieciséis cifras. Caben en tres bytes, `ed a0 80`.' },
        {
          pieza: 'caracter',
          texto:
            'Pero no es de ningún carácter. De U+D800 a U+DFFF hay 2048 números apartados para UTF-16, y en UTF-8 está prohibido escribirlos.',
        },
        { pieza: 'bits', texto: 'U+110000 tiene veintiuna. Caben en cuatro bytes, `f4 90 80 80`.' },
        {
          pieza: 'caracter',
          texto: 'Tampoco vale. La lista de Unicode termina en el número anterior, U+10FFFF.',
        },
      ],
    },
  ],
};

export default lamina;
