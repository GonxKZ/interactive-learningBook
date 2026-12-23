import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const BIGTABLE = '16_pap_2006_chang_dean_ghemawat_bigtable_osdi';

const tramo = (linea: number, columna: number, columnaFinal: number) =>
  ({ linea, columna, lineaFinal: linea, columnaFinal }) as const;

const diseccion: Diseccion = {
  id: 'dis-una-sstable',
  titulo: 'Los 128 bytes de una SSTable',
  pregunta: '¿Cómo se encuentra una clave sin leer el archivo entero?',
  gramatica: 'txt',
  texto: [
    '0a 00 00 00 00 00 00 00 07 00 00 00 00 00 00 00',
    '14 00 00 00 00 00 00 00 03 00 00 00 00 00 00 00',
    '1e 00 00 00 00 00 00 00 ff ff ff ff ff ff ff ff',
    '28 00 00 00 00 00 00 00 09 00 00 00 00 00 00 00',
    '32 00 00 00 00 00 00 00 01 00 00 00 00 00 00 00',
    '3c 00 00 00 00 00 00 00 05 00 00 00 00 00 00 00',
    '0a 00 00 00 00 00 00 00 32 00 00 00 00 00 00 00',
    '06 00 00 00 00 00 00 00 02 00 00 00 00 00 00 00',
    '',
  ].join('\n'),
  seLee:
    'Seis entradas ordenadas, en dos bloques. Las claves son 10, 20, 30, 40, 50 y 60, y la 30 está borrada. Detrás va el índice, que dice que el primer bloque empieza en la 10 y el segundo en la 50. Al final, cuántas entradas y cuántos bloques hay.',
  tramos: {
    'primer-bloque': [{ linea: 1, columna: 1, lineaFinal: 4, columnaFinal: 48 }],
    'primer-bloque/clave': [tramo(1, 1, 24)],
    'primer-bloque/valor': [tramo(1, 25, 48)],
    'primer-bloque/borrada': [tramo(3, 25, 48)],
    'segundo-bloque': [{ linea: 5, columna: 1, lineaFinal: 6, columnaFinal: 48 }],
    indice: [tramo(7, 1, 48)],
    'indice/del-primero': [tramo(7, 1, 24)],
    'indice/del-segundo': [tramo(7, 25, 48)],
    pie: [tramo(8, 1, 48)],
    'pie/entradas': [tramo(8, 1, 24)],
    'pie/bloques': [tramo(8, 25, 48)],
  },
  fuentes: [{ recurso: BIGTABLE, lugar: '§4, pp. 3-4' }],
  piezas: [
    {
      id: 'primer-bloque',
      padre: null,
      nombre: 'El primer bloque',
      categoria: 'ilustracion',
      queEs: 'Cuatro entradas de 16 bytes, de la clave 10 a la 40.',
      porQue:
        'Un bloque es lo que se lee del disco de una vez. Aquí caben cuatro entradas para que se vean todas. En el programa que mide caben 256.',
      sinElla: 'Sin partir la tabla en bloques, para mirar una clave habría que leerla entera.',
      detalle: ['En Bigtable un bloque suele medir 64 KB, y se puede cambiar.'],
      cita: { recurso: BIGTABLE, lugar: '§4, p. 4' },
    },
    {
      id: 'primer-bloque/clave',
      padre: 'primer-bloque',
      nombre: 'Una clave',
      categoria: 'ilustracion',
      queEs: 'Un 10 en ocho bytes, con el de menor peso delante. `0a` es 10 en hexadecimal.',
      porQue: 'Todas miden lo mismo, así que la entrada número tres empieza siempre en el byte 32.',
      detalle: [
        'En una SSTable de verdad las claves son textos de cualquier largo, y hay que apuntar cuánto mide cada una.',
      ],
    },
    {
      id: 'primer-bloque/valor',
      padre: 'primer-bloque',
      nombre: 'Su valor',
      categoria: 'ilustracion',
      queEs: 'Lo que se guardó con la clave 10. Es un 7.',
      porQue: 'La tabla es un mapa de claves a valores, y lo que quiere quien busca es esto.',
    },
    {
      id: 'primer-bloque/borrada',
      padre: 'primer-bloque',
      nombre: 'Una entrada de borrado',
      ingles: 'tombstone',
      categoria: 'ilustracion',
      queEs: 'La clave 30 con todos los bits del valor a uno. Quiere decir que la 30 está borrada.',
      porQue:
        'En otra tabla más vieja puede seguir la 30 con su valor. Esta entrada se encuentra antes y la tapa.',
      sinElla:
        'La búsqueda seguiría hasta la tabla vieja y contestaría con un valor que ya se había borrado.',
      detalle: [
        'Por usar un valor para esto, en nuestro programa nadie puede guardar ese número. Los motores de verdad llevan aparte la clase de cada entrada.',
      ],
      termino: 'entrada-de-borrado',
    },
    {
      id: 'segundo-bloque',
      padre: null,
      nombre: 'El segundo bloque',
      categoria: 'ilustracion',
      queEs: 'Las dos entradas que quedaban, la 50 y la 60. El último bloque puede ir a medias.',
      porQue: 'Las entradas están ordenadas, así que todas las de aquí son mayores que las del primero.',
    },
    {
      id: 'indice',
      padre: null,
      nombre: 'El índice',
      ingles: 'block index',
      categoria: 'ilustracion',
      queEs: 'La primera clave de cada bloque, en orden.',
      porQue:
        'Se carga en la memoria al abrir la tabla. Con él se sabe en qué bloque tendría que estar una clave antes de leer ninguno.',
      sinElla: 'Habría que buscar por mitades dentro del archivo, con una lectura del disco en cada intento.',
      detalle: [
        'Va al final porque la tabla se escribe de un tirón, y hasta que no se ha escrito el último bloque no se sabe con qué clave empieza cada uno.',
      ],
      cita: { recurso: BIGTABLE, lugar: '§4, p. 4' },
    },
    {
      id: 'indice/del-primero',
      padre: 'indice',
      nombre: 'Dónde empieza el primero',
      categoria: 'ilustracion',
      queEs: 'Un 10, la primera clave del primer bloque.',
      porQue: 'Una clave menor que 10 no está en la tabla, y se sabe sin leer nada.',
    },
    {
      id: 'indice/del-segundo',
      padre: 'indice',
      nombre: 'Dónde empieza el segundo',
      categoria: 'ilustracion',
      queEs: 'Un 50, la primera clave del segundo bloque.',
      porQue: 'De 10 a 49 hay que mirar en el primer bloque, y desde 50, en el segundo.',
    },
    {
      id: 'pie',
      padre: null,
      nombre: 'El pie',
      ingles: 'footer',
      categoria: 'ilustracion',
      queEs: 'Los últimos 16 bytes. Miden siempre lo mismo.',
      porQue:
        'Quien abre la tabla solo sabe cuánto mide el archivo. Lee el final, y de ahí saca dónde está lo demás.',
      sinElla: 'No habría manera de saber en qué byte acaban las entradas y empieza el índice.',
    },
    {
      id: 'pie/entradas',
      padre: 'pie',
      nombre: 'Cuántas entradas hay',
      categoria: 'ilustracion',
      queEs: 'Un 6. Seis entradas de 16 bytes ocupan 96, así que el índice empieza en el byte 96.',
      porQue: 'Con este número y el tamaño de la entrada se calcula dónde acaba el último bloque.',
      sinElla:
        'No se sabría que el último bloque va a medias, y se leerían como entradas los bytes del índice.',
    },
    {
      id: 'pie/bloques',
      padre: 'pie',
      nombre: 'Cuántos bloques hay',
      categoria: 'ilustracion',
      queEs: 'Un 2. Son las claves que tiene el índice.',
      porQue: 'Dice cuántos bytes del índice hay que cargar en la memoria.',
      sinElla:
        'Habría que calcularlo con la cuenta de entradas y lo que cabe en un bloque, y eso obliga a que todos vayan llenos.',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'primer-bloque/clave',
      hacia: 'primer-bloque/valor',
      explicacion: 'El valor es el que se guardó con esa clave.',
    },
    {
      tipo: 'compite',
      desde: 'primer-bloque/borrada',
      hacia: 'primer-bloque/valor',
      explicacion:
        'Van en el mismo sitio de la entrada. O hay un número guardado, o hay una marca de borrado.',
    },
    {
      tipo: 'necesita',
      desde: 'segundo-bloque',
      hacia: 'pie/entradas',
      explicacion: 'Con la cuenta de entradas se sabe que en este bloque solo hay dos.',
    },
    {
      tipo: 'necesita',
      desde: 'indice',
      hacia: 'pie/bloques',
      explicacion: 'Dice cuántas claves tiene el índice.',
    },
    {
      tipo: 'apunta',
      desde: 'indice/del-segundo',
      hacia: 'segundo-bloque',
      explicacion: 'La segunda clave del índice es la primera del segundo bloque.',
    },
    {
      tipo: 'apunta',
      desde: 'indice/del-primero',
      hacia: 'primer-bloque',
      explicacion: 'La primera clave del índice es la primera del primer bloque.',
    },
    {
      tipo: 'equivale',
      desde: 'indice/del-primero',
      hacia: 'primer-bloque/clave',
      explicacion: 'Es la misma clave, copiada en los dos sitios.',
    },
    {
      tipo: 'necesita',
      desde: 'indice',
      hacia: 'pie',
      explicacion: 'Dónde empieza el índice se calcula con los números del pie.',
    },
  ],
  recorridos: [
    {
      id: 'buscar',
      titulo: 'Buscar la clave 60',
      pasos: [
        {
          pieza: 'pie',
          texto: 'Al abrir la tabla se leen los últimos 16 bytes. Hay seis entradas y dos bloques.',
        },
        {
          pieza: 'indice',
          texto:
            'Se carga el índice, que empieza en el byte 96. Se queda en la memoria para todas las búsquedas que vengan.',
        },
        {
          pieza: 'indice/del-segundo',
          texto:
            'Alguien pide la 60. La última clave del índice que no se pasa es la 50, así que solo puede estar en el segundo bloque.',
        },
        {
          pieza: 'segundo-bloque',
          texto:
            'Se lee ese bloque, y dentro está la 60 con su valor, un 5. Ha hecho falta una lectura del disco.',
        },
      ],
    },
  ],
};

export default diseccion;
