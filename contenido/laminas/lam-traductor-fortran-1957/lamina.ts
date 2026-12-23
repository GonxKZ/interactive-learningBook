import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cita = (lugar: string) => ({ recurso: '05-1957-backus-fortran-automatic-coding-system', lugar });
const historia = (lugar: string) => ({ recurso: '05-1978-backus-hopl1-history-of-fortran', lugar });
const instrucciones = (valor: string) =>
  [
    {
      nombre: 'instrucciones',
      valor,
      categoria: 'implementacion',
      matiz: 'más o menos',
      cita: cita('p. 198'),
    },
  ] as const;

const lamina: Lamina = {
  id: 'lam-traductor-fortran-1957',
  titulo: 'El traductor de FORTRAN I, por dentro',
  pregunta: '¿Qué hacía cada una de las seis secciones, y qué le dejaba a la siguiente?',
  omite: [
    'Las seis secciones se ejecutan una detrás de otra. El artículo no dice cómo se iban cargando en la memoria, y aquí se ponen en fila.',
    'Las tablas que llena la sección 1 eran varias. El artículo no da sus nombres y aquí son una pieza.',
  ],
  fuentes: [cita('p. 191 a 198'), historia('§3, p. 171 y 172')],
  piezas: [
    {
      id: 'tarjetas',
      padre: null,
      nombre: 'El programa, en tarjetas',
      ingles: 'source program',
      categoria: 'implementacion',
      queEs: 'Un montón de tarjetas perforadas con una sentencia en cada una.',
      porQue: 'Era la manera de darle un texto a la máquina.',
      sinElla: 'No habría nada que traducir.',
      detalle: [
        'De cada tarjeta, cinco columnas eran para el número de la sentencia y 66 para la sentencia. Si no cabía, seguía en otra tarjeta.',
      ],
      cita: cita('p. 191'),
    },
    {
      id: 'uno',
      padre: null,
      nombre: 'Sección 1, leer y traducir fórmulas',
      categoria: 'implementacion',
      queEs: 'Lee el programa entero, clasifica cada sentencia y traduce del todo las fórmulas.',
      porQue:
        'El programa solo se lee aquí. Lo que no se puede traducir todavía se apunta en tablas, y así nadie tiene que volver a las tarjetas.',
      sinElla: 'Las demás secciones no tendrían ni instrucciones ni tablas con las que trabajar.',
      cifras: instrucciones('5500'),
      detalle: ['La escribieron Beeber, Herrick, Nutt, Sheridan y Stern.'],
      capitulo: 'analisis-sintactico',
      cita: cita('p. 191 y 192'),
    },
    {
      id: 'uno/niveles',
      padre: 'uno',
      nombre: 'El análisis de niveles',
      ingles: 'level analysis',
      categoria: 'implementacion',
      queEs: 'Averigua en qué orden hay que hacer las cuentas de una fórmula.',
      porQue:
        'En `A + B**C*(E+F)` el orden no está escrito. Se sabe por costumbre, y la máquina no la tiene.',
      sinElla:
        'Las cuentas se harían de izquierda a derecha y casi todas las fórmulas darían otro resultado.',
      detalle: [
        'Quita también las cantidades que solo copian a otra, cambia de orden operaciones del mismo nivel para ir menos veces a la memoria y elimina cuentas repetidas.',
      ],
      cita: cita('p. 192 y 193'),
    },
    {
      id: 'uno/subindices',
      padre: 'uno',
      nombre: 'El nombre de cada combinación de subíndices',
      ingles: 'subscript combination',
      categoria: 'implementacion',
      queEs:
        'Cuando encuentra `A(I, J)`, apunta qué subíndices lleva y le pone a la instrucción un registro índice inventado, uno por combinación.',
      porQue: 'Todavía no se sabe qué va a valer ese registro. Eso lo averigua la sección 2.',
      sinElla: 'La sección 2 no sabría qué instrucciones tocan un array ni con qué subíndices.',
      cita: cita('p. 192'),
    },
    {
      id: 'compail',
      padre: null,
      nombre: 'El fichero COMPAIL',
      categoria: 'implementacion',
      queEs: 'Las instrucciones que ha podido escribir la sección 1.',
      porQue: 'Las secciones se pasan el trabajo hecho en ficheros, y lo que falta por decidir, en tablas.',
      sinElla: 'La sección 3 no tendría las cuentas.',
      detalle: [
        'Cada instrucción ocupa cuatro palabras, con el nombre del sitio en el que va, la operación, la dirección y el registro índice. Todo sigue con nombres hasta la sección 6.',
      ],
      cita: cita('p. 191 y 192'),
    },
    {
      id: 'tablas',
      padre: null,
      nombre: 'Las tablas',
      categoria: 'implementacion',
      queEs: 'Lo que la sección 1 ha leído y no ha podido convertir en instrucciones.',
      porQue:
        'Para escribir bien un bucle hay que haber visto el bucle entero. Es la razón que da el artículo para el ir y venir entre instrucciones y tablas.',
      sinElla: 'Habría que volver a leer el programa en cada sección.',
      cita: cita('p. 192'),
    },
    {
      id: 'dos',
      padre: null,
      nombre: 'Sección 2, los bucles y los subíndices',
      categoria: 'implementacion',
      queEs:
        'Escribe las instrucciones que mueven los registros índice y las que deciden si se da otra vuelta.',
      porQue:
        'Calcular la dirección de `A(I, J)` desde cero en cada vuelta gasta una multiplicación. Sumar lo que falta desde la vuelta anterior gasta una suma.',
      sinElla: 'Las instrucciones dirían «con el registro de I y J» y nadie lo habría puesto en su valor.',
      cifras: instrucciones('6000'),
      detalle: [
        'La hicieron Robert Nelson e Irving Ziller. Según Backus, no se volvió a ver algo igual hasta mediados de los años sesenta.',
        'Trabaja como si la máquina tuviera todos los registros índice que hicieran falta.',
      ],
      cita: cita('p. 191 y 193 a 195'),
    },
    {
      id: 'compdo',
      padre: null,
      nombre: 'El fichero COMPDO',
      categoria: 'implementacion',
      queEs: 'Las instrucciones de los bucles y de los subíndices.',
      porQue: 'Salen en otro orden que las de COMPAIL, y todavía no se han juntado.',
      sinElla: 'El programa no daría vueltas.',
      cita: cita('p. 191'),
    },
    {
      id: 'tres',
      padre: null,
      nombre: 'Sección 3, juntarlo todo',
      categoria: 'implementacion',
      queEs: 'Mezcla los dos ficheros en uno y acaba lo que había quedado a medias en la sección 1.',
      porQue: 'No estaba en los planes. Se añadió a finales de 1955, cuando las demás ya estaban repartidas.',
      sinElla: 'Las dos mitades del programa seguirían separadas.',
      cifras: instrucciones('2500'),
      detalle: [
        'De aquí sale un programa completo para una 704 que no existe, con todos los registros índice que haga falta.',
        'La hizo Richard Goldberg.',
      ],
      cita: historia('§3, p. 172'),
    },
    {
      id: 'cuatro',
      padre: null,
      nombre: 'Sección 4, por dónde se pasa más',
      categoria: 'implementacion',
      queEs: 'Parte el programa en bloques básicos y calcula cuántas veces se va a pasar de uno a otro.',
      porQue: 'Con tres registros no hay para todos, y conviene saber dónde duele más quedarse sin uno.',
      sinElla: 'La sección 5 repartiría los registros a ciegas.',
      cifras: instrucciones('3000'),
      detalle: ['La hizo Lois Haibt.'],
      capitulo: 'representacion-intermedia',
      cita: cita('p. 191 y 195'),
    },
    {
      id: 'cuatro/bloque',
      padre: 'cuatro',
      nombre: 'Un bloque básico',
      ingles: 'basic block',
      categoria: 'implementacion',
      queEs: 'Un trozo de programa con una sola entrada y una sola salida.',
      porQue: 'Dentro no hay nada que decidir. Si se entra, se hace entero.',
      sinElla: 'Habría que contar cuántas veces se pasa por cada instrucción.',
      cita: cita('p. 195'),
    },
    {
      id: 'cuatro/simulacion',
      padre: 'cuatro',
      nombre: 'La ejecución echada a suertes',
      ingles: 'Monte Carlo',
      categoria: 'implementacion',
      queEs:
        'Recorre el programa sin hacer las cuentas. En cada `IF` tira un número al azar y sigue por un lado o por otro.',
      porQue: 'Los datos no se conocen al traducir, así que no se puede saber por dónde irá de verdad.',
      sinElla: 'No habría manera de saber qué paso es el más frecuente.',
      detalle: [
        'El programador podía decir con la sentencia `FREQUENCY` cuántas veces esperaba ir por cada lado, y los números al azar se ajustaban a eso.',
      ],
      cita: cita('p. 195'),
    },
    {
      id: 'pred',
      padre: null,
      nombre: 'La tabla PRED',
      ingles: 'table of predecessors',
      categoria: 'implementacion',
      queEs: 'Para cada bloque básico, desde qué otros se llega a él y cuántas veces.',
      porQue: 'Es lo único que necesita la sección 5 del trabajo de la 4.',
      sinElla: 'La sección 5 no sabría por qué camino empezar.',
      cita: cita('p. 195'),
    },
    {
      id: 'cinco',
      padre: null,
      nombre: 'Sección 5, tres registros para todos',
      categoria: 'implementacion',
      queEs:
        'Convierte el programa de los registros sin límite en otro que solo usa los tres índices de la 704.',
      porQue: 'Los registros inventados hay que meterlos en los que hay.',
      sinElla: 'El programa sería para una máquina que no existe.',
      cifras: instrucciones('5000'),
      detalle: [
        'La hizo Sheldon Best, prestado por el MIT. David Sayre y Richard Goldberg se quedaron con ella para acabar de depurarla.',
        'Cada índice inventado tiene una celda en la memoria. Lo que se decide es cuándo traerlo de allí y cuándo devolverlo.',
      ],
      capitulo: 'generar-codigo',
      cita: cita('p. 191, 195 y 196'),
    },
    {
      id: 'cinco/regiones',
      padre: 'cinco',
      nombre: 'Las regiones',
      ingles: 'region',
      categoria: 'implementacion',
      queEs: 'Bloques básicos que se tratan juntos, empezando por el camino más frecuente.',
      porQue: 'Lo que más se repite se arregla primero, y los traslados caen en lo que casi no se usa.',
      sinElla: 'Los bucles de dentro podrían cargar con los traslados.',
      detalle: ['Al final queda una sola región, que es el programa entero.'],
      cita: cita('p. 196'),
    },
    {
      id: 'cinco/a-quien-se-echa',
      padre: 'cinco',
      nombre: 'A quién se echa',
      categoria: 'implementacion',
      queEs:
        'Si hace falta un índice que no está en ningún registro, mira hacia delante en el programa y sustituye el que menos daño haga.',
      porQue: 'El que tarda más en volver a hacer falta es el que menos estorba fuera.',
      sinElla: 'Se echaría a uno que hace falta en la instrucción siguiente.',
      cita: historia('§3, p. 172'),
    },
    {
      id: 'indices',
      padre: null,
      nombre: 'Los registros índice de la 704',
      ingles: 'index registers',
      categoria: 'implementacion',
      queEs:
        'Registros en los que se guarda lo que separa el principio de una lista del elemento que toca.',
      porQue: 'Con ellos se recorre una lista sin reescribir las órdenes.',
      sinElla: 'Habría que volver a los programas que se cambian solos.',
      familia: { cuantas: 3, seDistinguenPor: 'su número, que va escrito en la instrucción' },
      cita: cita('p. 191'),
    },
    {
      id: 'seis',
      padre: null,
      nombre: 'Sección 6, ensamblar',
      categoria: 'implementacion',
      queEs: 'Cambia los nombres por números y saca el programa acabado.',
      porQue: 'Hasta aquí todo iba con nombres. El artículo dice que es un ensamblador bastante corriente.',
      sinElla: 'La máquina no entendería nada de lo anterior.',
      cifras: instrucciones('2000'),
      detalle: [
        'La hizo Roy Nutt, de United Aircraft. Iba unas diez veces más deprisa que el ensamblador que usaban los clientes de la 704, porque sabía qué forma tenían los programas que le llegaban.',
        'Buscaba también en la biblioteca las rutinas que el programa necesitaba.',
      ],
      termino: 'ensamblador',
      capitulo: 'archivos-objeto',
      cita: historia('§3, p. 172'),
    },
    {
      id: 'binario',
      padre: null,
      nombre: 'El programa recolocable',
      ingles: 'relocatable binary program',
      categoria: 'implementacion',
      queEs:
        'Las instrucciones en números, con lo necesario para cargarlas en cualquier sitio de la memoria.',
      porQue:
        'Tiene que convivir con las rutinas de la biblioteca, y no se sabe de antemano dónde caerá cada cosa.',
      detalle: [
        'Si se pedía, salía también escrito con nombres, en el lenguaje ensamblador de los usuarios de la 704.',
      ],
      capitulo: 'archivos-objeto',
      cita: cita('p. 191'),
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'tarjetas',
      hacia: 'uno',
      explicacion: 'Las sentencias, una por tarjeta, leídas una sola vez.',
    },
    {
      tipo: 'alimenta',
      desde: 'uno/niveles',
      hacia: 'compail',
      explicacion: 'Las cuentas de cada fórmula, ya en orden.',
    },
    {
      tipo: 'alimenta',
      desde: 'uno/subindices',
      hacia: 'tablas',
      explicacion: 'Qué subíndices hay y a qué registro inventado corresponden.',
    },
    {
      tipo: 'alimenta',
      desde: 'uno',
      hacia: 'tablas',
      explicacion: 'Los `DO` y todo lo que no son fórmulas.',
    },
    {
      tipo: 'alimenta',
      desde: 'tablas',
      hacia: 'dos',
      explicacion: 'Los bucles y los subíndices de todo el programa.',
    },
    {
      tipo: 'alimenta',
      desde: 'dos',
      hacia: 'compdo',
      explicacion: 'Las instrucciones de poner, cambiar y mirar los índices.',
    },
    { tipo: 'alimenta', desde: 'compail', hacia: 'tres', explicacion: 'Las cuentas.' },
    { tipo: 'alimenta', desde: 'compdo', hacia: 'tres', explicacion: 'Las vueltas.' },
    { tipo: 'alimenta', desde: 'tablas', hacia: 'tres', explicacion: 'Lo que la sección 1 dejó a medias.' },
    {
      tipo: 'alimenta',
      desde: 'tres',
      hacia: 'cuatro',
      explicacion: 'El programa completo, con todos los índices que haga falta.',
    },
    {
      tipo: 'alimenta',
      desde: 'cuatro/simulacion',
      hacia: 'pred',
      explicacion: 'Cuántas veces se ha pasado de un bloque a otro.',
    },
    {
      tipo: 'necesita',
      desde: 'cuatro/simulacion',
      hacia: 'cuatro/bloque',
      explicacion: 'Va de bloque en bloque.',
    },
    { tipo: 'alimenta', desde: 'pred', hacia: 'cinco', explicacion: 'Por qué camino hay que empezar.' },
    {
      tipo: 'alimenta',
      desde: 'tres',
      hacia: 'cinco',
      explicacion: 'Las instrucciones que hay que arreglar.',
    },
    {
      tipo: 'precede',
      desde: 'cinco/regiones',
      hacia: 'cinco/a-quien-se-echa',
      explicacion: 'Primero se elige el camino y después se decide dentro de él.',
    },
    {
      tipo: 'controla',
      desde: 'cinco',
      hacia: 'indices',
      explicacion: 'Decide qué índice hay en cada uno en cada momento.',
    },
    {
      tipo: 'alimenta',
      desde: 'cinco',
      hacia: 'seis',
      explicacion: 'Un programa para la 704 de verdad, todavía con nombres.',
    },
    {
      tipo: 'transforma',
      desde: 'seis',
      hacia: 'binario',
      explicacion: 'Los nombres se vuelven números, y las direcciones quedan marcadas.',
    },
  ],
  recorridos: [
    {
      id: 'una-suma-en-un-bucle',
      titulo: 'De `3 SUM = SUM + A(I)` a la 704',
      pasos: [
        { pieza: 'tarjetas', texto: 'La sentencia va en una tarjeta, detrás de la del `DO`.' },
        { pieza: 'uno/niveles', texto: 'Es una suma de dos cosas. No hay nada que ordenar.' },
        {
          pieza: 'uno/subindices',
          texto:
            '`A(I)` lleva un subíndice. La instrucción que suma se queda con un registro inventado, el de `I`.',
        },
        {
          pieza: 'dos',
          texto:
            'Escribe las que ponen ese registro en su primer valor, lo mueven y miran si ya van cinco vueltas.',
        },
        { pieza: 'tres', texto: 'Las cuentas y las vueltas se juntan. El programa ya está completo.' },
        {
          pieza: 'cuatro/simulacion',
          texto: 'El paso del final del bucle a su principio sale mucho más que los demás.',
        },
        {
          pieza: 'cinco',
          texto:
            'Solo hay un índice, así que el registro inventado se convierte en uno de verdad y no hay que traerlo de la memoria en ninguna vuelta.',
        },
        { pieza: 'seis', texto: 'Los nombres se cambian por números.' },
        {
          pieza: 'binario',
          texto: 'La dirección de `A` queda marcada, para corregirla cuando se sepa dónde cae el programa.',
        },
      ],
    },
  ],
};

export default lamina;
