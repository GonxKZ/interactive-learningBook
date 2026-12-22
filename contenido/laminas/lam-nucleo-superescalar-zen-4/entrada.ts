import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import { agner, amd, caso, cifra, zen5 } from './fuentes.ts';

export const entrada: readonly Pieza[] = [
  {
    id: 'frente',
    padre: null,
    material: 'silicio',
    nombre: 'La entrada',
    ingles: 'front end',
    categoria: 'ilustracion',
    queEs:
      'La parte que trabaja en el orden del programa: decide por dónde sigue, trae las instrucciones, las traduce y las reparte.',
    porQue:
      'Las unidades de detrás solo pueden adelantar trabajo que ya esté dentro. Si la entrada se retrasa, se quedan sin él.',
    detalle: [
      'Una instrucción de x86-64 ocupa entre 1 y 15 bytes y puede pedir varias cosas a la vez. Las unidades necesitan órdenes sencillas y todas del mismo tamaño, y prepararlas también es trabajo de esta parte.',
    ],
    capitulo: 'segmentacion',
    cita: amd('§2.3 y §2.9, pp. 14 y 26'),
  },
  {
    id: 'predictor',
    padre: 'frente',
    nombre: 'Predictor de saltos',
    ingles: 'branch prediction',
    categoria: 'implementacion',
    queEs: 'Dice qué dirección hay que leer después, sin esperar a que se resuelvan los saltos.',
    porQue:
      'En la ventana caben cientos de instrucciones, y entre ellas hay muchos saltos. Sin adivinarlos no se podría llenar.',
    sinElla: 'El núcleo dejaría de leer en cada salto hasta que se ejecutase.',
    casos: [
      caso(
        'Acierta',
        'El salto no cuesta nada, o cuesta de uno a tres ciclos según de dónde salga su destino. Cuando se resuelve, lo que venía detrás ya está a medias.',
      ),
      caso(
        'Falla',
        'Se tira todo lo que entró detrás y se empieza otra vez. Lo normal son 13 ciclos, y nunca menos de 11.',
        '§2.8, p. 21',
      ),
    ],
    cifras: [
      cifra('Lo que cuesta fallar', '13 ciclos', '§2.8, p. 21', 'lo normal; entre 11 y 18 según el salto'),
    ],
    termino: 'prediccion-de-saltos',
    capitulo: 'prediccion-de-saltos',
    cita: amd('§2.8 y figura 4, pp. 16 y 21'),
  },
  {
    id: 'siguiente-direccion',
    padre: 'predictor',
    nombre: 'Siguiente dirección',
    ingles: 'next-address logic',
    categoria: 'implementacion',
    queEs: 'Decide en cada ciclo de qué dirección se busca a continuación.',
    porQue:
      'Mientras no haya saltos, lo que sigue es el bloque de 64 bytes de detrás. Cuando los hay, tiene que juntar lo que dicen los demás predictores y elegir otro.',
    sinElla: 'No se sabría qué buscar en el ciclo siguiente.',
    casos: [
      caso(
        'No hay saltos en el bloque',
        'Se busca el bloque de 64 bytes que viene detrás.',
        '§2.8.1.1, p. 21',
      ),
      caso('Hay un salto que se toma', 'Se busca en su destino, y del bloque actual solo vale lo de antes.'),
      caso(
        'Se salta al final de una línea',
        'Ese bloque sale corto, porque solo se aprovecha lo que queda de la línea.',
        '§2.8.1.1, p. 21',
      ),
    ],
    cita: amd('§2.8.1.1, p. 21'),
  },
  {
    id: 'btb',
    padre: 'predictor',
    nombre: 'Destinos de salto',
    ingles: 'branch target buffer (BTB)',
    categoria: 'implementacion',
    queEs: 'Una caché de saltos ya vistos: dónde está cada uno y adónde va.',
    porQue:
      'El destino de un salto está escrito dentro de la instrucción, y todavía no se ha decodificado. Aquí se busca con la dirección del bloque anterior, sin mirar el código.',
    casos: [
      caso(
        'Un condicional que nunca ha saltado',
        'No está apuntado. Se da por hecho que no salta.',
        '§2.8.1.5, p. 23',
      ),
      caso(
        'Dos saltos en la misma línea',
        'Caben en una sola entrada, y en un ciclo se predicen dos búsquedas.',
        '§2.8.1.2, p. 22',
      ),
      caso(
        'El destino está muy lejos',
        'Su dirección necesita más bits y puede que la entrada solo tenga sitio para ese salto.',
        '§2.8.1.2, p. 22',
      ),
    ],
    cita: amd('§2.8.1.2, p. 22'),
  },
  {
    id: 'btb-l1',
    padre: 'btb',
    nombre: 'Primer nivel',
    ingles: 'L1 BTB',
    categoria: 'implementacion',
    queEs: 'Las 1536 entradas que contestan a tiempo para el ciclo siguiente.',
    porQue: 'Un bucle corto salta cada pocos ciclos. Perder uno en cada vuelta se notaría.',
    cabida: [{ cuantos: 1536, de: 'entradas' }],
    cifras: [
      cifra('Entradas', '1536', '§2.8.1.2, p. 22'),
      cifra('Ciclos perdidos', '0', '§2.8.1.2, p. 22', 'en saltos directos'),
      cifra('Ciclos perdidos', '1', '§2.8.1.2, p. 22', 'en llamadas, retornos y saltos indirectos'),
    ],
    cita: amd('§2.8.1.2, p. 22'),
  },
  {
    id: 'btb-l2',
    padre: 'btb',
    nombre: 'Segundo nivel',
    ingles: 'L2 BTB',
    categoria: 'implementacion',
    queEs: 'Otras 7680 entradas, más lentas, para los saltos que no caben en el primero.',
    porQue:
      'Un programa grande tiene miles de saltos en uso. Encontrarlos aquí cuesta tres ciclos, y no encontrarlos en ningún sitio, once o más.',
    cabida: [{ cuantos: 7680, de: 'entradas' }],
    cifras: [
      cifra('Entradas', '7680', '§2.8.1.2, p. 22'),
      cifra('Ciclos perdidos', '3', '§2.8.1.2, p. 22', 'si contradice al primer nivel'),
    ],
    cita: amd('§2.8.1.2, p. 22'),
  },
  {
    id: 'pila-de-retornos',
    padre: 'predictor',
    nombre: 'Pila de retornos',
    ingles: 'return address stack (RAS)',
    categoria: 'implementacion',
    queEs: 'Apunta de dónde salió cada `call`, para saber adónde vuelve su `ret`.',
    porQue:
      'La misma función se llama desde sitios distintos, así que el destino de su `ret` cambia cada vez. Recordar el último no sirve. Una pila acierta, porque se vuelve en orden inverso.',
    casos: [
      caso(
        'Se ha ejecutado por un camino equivocado',
        'Ha metido y sacado direcciones que no tocaban. Casi siempre se puede deshacer, y si no, se vacía.',
        '§2.8.1.3, p. 22',
      ),
      caso(
        'Hay más de 32 llamadas anidadas',
        'Una función recursiva llega fácilmente. Solo caben 32 direcciones, así que las de más atrás no están cuando hacen falta.',
      ),
      caso(
        '`call` a la instrucción siguiente',
        'Es un truco para leer el contador de programa y no lleva `ret`. Se reconoce y no descoloca la pila.',
        '§2.8.1.3.1, p. 22',
      ),
    ],
    cabida: [{ cuantos: 32, de: 'direcciones' }],
    cifras: [cifra('Entradas', '32', '§2.8.1.3, p. 22', 'para cada hilo')],
    cita: amd('§2.8.1.3, p. 22'),
  },
  {
    id: 'saltos-indirectos',
    padre: 'predictor',
    nombre: 'Saltos indirectos',
    ingles: 'indirect target predictor',
    categoria: 'implementacion',
    queEs: 'Elige destino para los saltos que lo leen de un registro o de la memoria.',
    porQue:
      'Una llamada virtual o un puntero a función pueden ir a un sitio distinto cada vez. Aquí se elige según los saltos que ha habido antes.',
    casos: [
      caso(
        'Siempre ha ido al mismo sitio',
        'No se consulta. Basta con lo que apuntan los destinos de salto.',
        '§2.8.1.4, p. 23',
      ),
      caso(
        'Ha ido a varios',
        'Se elige uno, y llega con el retraso del segundo nivel de destinos.',
        '§2.8.1.4, p. 23',
      ),
    ],
    cabida: [{ cuantos: 3072, de: 'destinos' }],
    cifras: [cifra('Entradas', '3072', '§2.8.1.4, p. 23')],
    cita: amd('§2.8.1.4, p. 23'),
  },
  {
    id: 'direccion-condicional',
    padre: 'predictor',
    nombre: '¿Salta o no?',
    ingles: 'conditional branch direction predictor',
    categoria: 'implementacion',
    queEs: 'Predice si un salto condicional se va a tomar, mirando qué hicieron los anteriores.',
    porQue:
      'Un `if` depende a menudo de otro que acaba de ocurrir. Con la historia de los últimos saltos se acierta mucho más que mirando cada uno por separado.',
    casos: [
      caso('Nunca se ha tomado', 'Se predice que no salta, sin consultar nada.', '§2.8.1.5, p. 23'),
      caso('Se ha tomado siempre', 'Se predice que salta, también sin consultar.', '§2.8.1.5, p. 23'),
      caso(
        'Unas veces sí y otras no',
        'Se consulta la historia de los saltos anteriores.',
        '§2.8.1.5, p. 23',
      ),
      caso(
        'Depende de datos al azar',
        'La historia no ayuda y se falla a menudo. Un `cmov`, que no salta, puede salir más barato.',
        '§2.8.1.2 y §2.8.1.5, pp. 22-23',
      ),
    ],
    cita: amd('§2.8.1.5, p. 23'),
  },
  {
    id: 'ventanas',
    padre: 'predictor',
    nombre: 'Ventanas de búsqueda',
    ingles: 'fetch window tracking structure',
    categoria: 'implementacion',
    queEs: 'Una fila con lo que se predijo para cada línea de 64 bytes que está en el núcleo.',
    porQue:
      'Cuando un salto acaba, hay que comparar lo que hizo con lo que se predijo y corregir las tablas. Eso puede pasar cientos de instrucciones después.',
    sinElla: 'Nadie recordaría qué se predijo, y las tablas no aprenderían de sus fallos.',
    casos: [
      caso(
        'Está llena',
        'La búsqueda se para hasta que se retiren instrucciones o un salto mal predicho vacíe parte.',
        '§2.8.1.6, p. 24',
      ),
      caso(
        'Una línea con muchos saltos',
        'Ocupa varias entradas. Una sin ninguno ocupa una sola.',
        '§2.8.1.6, p. 24',
      ),
    ],
    cabida: [{ cuantos: 96, de: 'entradas' }],
    cifras: [cifra('Entradas', '96', '§2.8.1.6, p. 24', '48 por hilo con dos hilos')],
    cita: amd('§2.8.1.6, p. 24'),
  },
  {
    id: 'cache-de-instrucciones',
    padre: 'frente',
    nombre: 'Caché de instrucciones',
    ingles: 'L1 instruction cache',
    categoria: 'implementacion',
    queEs: 'Guarda copias de los bytes del programa que se han leído hace poco.',
    porQue: 'La memoria principal tarda cientos de ciclos, y aquí hacen falta instrucciones en cada uno.',
    sinElla: 'Cada bloque de código habría que pedirlo a la L2, que tarda 14 ciclos o más.',
    casos: [
      caso('La línea está', 'Salen 32 bytes en ese ciclo.', '§2.6.1, p. 17'),
      caso(
        'La línea no está',
        'Se pide a la L2, y si tampoco la tiene, a la L3 y a la memoria.',
        '§2.6.1, p. 17',
      ),
      caso(
        'Es código que no se ha visto nunca',
        'El predictor supone que sigue recto, y así se van pidiendo las líneas de detrás.',
        '§2.6.1, p. 17',
      ),
      caso('Hay que echar una línea', 'Se va la que lleva más tiempo sin usarse.', '§2.6.1, p. 17'),
      caso(
        'Un bit cambia solo',
        'La paridad lo descubre. No hace falta corregirlo, porque la línea se puede volver a pedir.',
        '§2.6.1, p. 17',
      ),
    ],
    cabida: [
      { cuantos: 64, de: 'conjuntos' },
      { cuantos: 8, de: 'vías' },
      { cuantos: 64, de: 'bytes' },
    ],
    cifras: [
      cifra('Tamaño', '32 KiB', '§2.6.1 y figura 4, pp. 16-17'),
      cifra('Lee por ciclo', '32 bytes', '§2.9, p. 26'),
    ],
    capitulo: 'cache',
    cita: amd('§2.6.1 y figura 4, pp. 16-17'),
  },
  {
    id: 'itlb',
    padre: 'frente',
    nombre: 'TLB de instrucciones',
    ingles: 'instruction TLB',
    categoria: 'implementacion',
    capitulo: 'tlb',
    queEs: 'Recuerda en qué sitio de la memoria física está cada página de código que se usa.',
    porQue:
      'El programa nombra direcciones virtuales y las cachés guardan líneas de la memoria física. Consultar las tablas de páginas en cada búsqueda costaría varias lecturas de memoria.',
    cita: amd('§2.7, p. 20'),
  },
  {
    id: 'itlb-l1',
    padre: 'itlb',
    nombre: 'Primer nivel',
    ingles: 'L1 ITLB',
    categoria: 'implementacion',
    queEs: 'Las 64 traducciones de código que se consultan primero.',
    porQue: 'Con páginas de 4 KiB cubre 256 KiB de código, que es más de lo que ocupan muchos bucles.',
    cabida: [{ cuantos: 64, de: 'traducciones' }],
    cifras: [
      cifra('Entradas', '64', '§2.7.1, p. 20', 'una traducción puede ir en cualquiera'),
      cifra('Tamaños de página', '4 KiB, 2 MiB y 1 GiB', '§2.7.1, p. 20'),
    ],
    cita: amd('§2.7.1, p. 20'),
  },
  {
    id: 'itlb-l2',
    padre: 'itlb',
    nombre: 'Segundo nivel',
    ingles: 'L2 ITLB',
    categoria: 'implementacion',
    queEs: 'Otras 512 traducciones de código, en conjuntos de 8.',
    porQue:
      'Un programa con mucho código repartido pasa de 64 páginas. Aquí caben 2 MiB de páginas pequeñas.',
    casos: [
      caso('La página es de 1 GiB', 'No cabe aquí. Solo la recuerda el primer nivel.', '§2.7.2, p. 20'),
      caso('Tampoco está aquí', 'Un recorredor lee las tablas de páginas.', '§2.7.3, p. 20'),
    ],
    cabida: [
      { cuantos: 64, de: 'conjuntos' },
      { cuantos: 8, de: 'traducciones' },
    ],
    cifras: [
      cifra('Entradas', '512', '§2.7.2, p. 20'),
      cifra('Tamaños de página', '4 KiB y 2 MiB', '§2.7.2, p. 20'),
    ],
    cita: amd('§2.7.2, p. 20'),
  },
  {
    id: 'cola-de-bytes',
    padre: 'frente',
    nombre: 'Cola de bytes',
    ingles: 'instruction byte queue (IBQ)',
    categoria: 'implementacion',
    queEs: 'Donde esperan los bytes del programa hasta que se decodifican.',
    porQue:
      'La búsqueda y la decodificación no van siempre al mismo paso. Con una cola en medio, un tropiezo de una no para a la otra enseguida.',
    sinElla: 'La decodificación se pararía cada vez que la búsqueda perdiese un ciclo.',
    casos: [
      caso('Está vacía', 'El decodificador no tiene qué hacer. Pasa después de un salto mal predicho.'),
      caso('Está llena', 'No se buscan más bytes hasta que el decodificador se lleve algunos.'),
    ],
    cabida: [
      { cuantos: 24, de: 'entradas' },
      { cuantos: 16, de: 'bytes' },
    ],
    cifras: [cifra('Entradas', '24 de 16 bytes', '§2.9, p. 26', '12 por hilo con dos hilos')],
    cita: amd('§2.9, p. 26'),
  },
  {
    id: 'decodificador',
    padre: 'frente',
    nombre: 'Decodificador',
    ingles: 'decode',
    categoria: 'implementacion',
    queEs:
      'Separa las instrucciones, que no miden todas lo mismo, y convierte cada una en una o varias *macro ops*.',
    porQue:
      'Las instrucciones no llevan ninguna marca que las separe. Para saber dónde empieza la cuarta hay que medir las tres primeras. Detrás solo se manejan operaciones de tamaño fijo.',
    sinElla: 'El núcleo tendría los bytes del programa y no sabría qué piden.',
    casos: [
      caso('Una instrucción sencilla', 'Da una macro op.', '§2.3, p. 14'),
      caso(
        'Un `add` que suma sobre la memoria',
        'Da dos, porque tiene que leer, sumar y escribir.',
        'tabla 1, p. 14',
      ),
      caso(
        'Una que pide mucho, como `rep movs`',
        'Las macro ops salen de un microprograma guardado en el núcleo.',
        'tabla 1, p. 14',
      ),
      caso(
        'Una comparación y el salto que la sigue',
        'Se funden en una sola macro op, si entre las dos no pasan de 15 bytes.',
        '§2.9.3, pp. 28-29',
      ),
    ],
    cifras: [
      cifra('Instrucciones por ciclo', 'hasta 4', '§2.9, p. 26'),
      cifra('Bytes que mira', '32', '§2.9, p. 26', 'dos entradas de la cola de bytes'),
    ],
    capitulo: 'isa-y-microarquitectura',
    cita: amd('§2.3, §2.9 y §2.9.3, pp. 14, 26 y 28'),
  },
  {
    id: 'ranura',
    padre: 'decodificador',
    nombre: 'Ranura',
    ingles: 'decode slot',
    categoria: 'implementacion',
    queEs: 'Decodifica una instrucción por ciclo.',
    porQue: 'Con cuatro trabajando a la vez se decodifican cuatro instrucciones seguidas en el mismo ciclo.',
    casos: [
      caso(
        'Dos instrucciones largas entre cuatro seguidas',
        'No van en el mismo ciclo. Las de más de 10 bytes solo caben en la primera ranura.',
        '§2.9, p. 26',
      ),
    ],
    familia: {
      cuantas: 4,
      seDistinguenPor: 'su puesto; solo la primera admite instrucciones de más de 10 bytes',
    },
    cita: amd('§2.9, p. 26'),
  },
  {
    id: 'cache-de-operaciones',
    padre: 'frente',
    nombre: 'Caché de operaciones',
    ingles: 'op cache',
    categoria: 'implementacion',
    queEs: 'Guarda las instrucciones ya traducidas.',
    porQue: 'Un bucle repite las mismas. Si caben aquí, el decodificador, que es más estrecho, descansa.',
    sinElla: 'Ningún bucle pasaría de cuatro instrucciones por ciclo.',
    casos: [
      caso(
        'El código está aquí',
        'Se empieza a leer justo después de un salto tomado, no en cualquier momento.',
        '§2.9.1, p. 27',
      ),
      caso(
        'Falta un trozo',
        'Se vuelve a la caché de instrucciones y al decodificador hasta el próximo salto tomado.',
        '§2.9.1, p. 27',
      ),
      caso(
        'El bucle no cabe',
        'Se va cambiando de un camino al otro, y cada cambio se paga. Desenrollar demasiado un bucle puede acabar así.',
        '§2.9.1, p. 27',
      ),
      caso('Dos hilos con el mismo código', 'Comparten las entradas.', '§2.9.1, p. 27'),
    ],
    cabida: [
      { cuantos: 64, de: 'conjuntos' },
      { cuantos: 12, de: 'vías' },
      { cuantos: 9, de: 'macro ops' },
    ],
    cifras: [
      {
        nombre: 'Capacidad',
        valor: '6912 macro ops',
        categoria: 'implementacion',
        matiz: 'como mucho; la guía de AMD escribe 6,75 K',
        cita: agner('§24.5, p. 249'),
      },
      cifra('Saca por ciclo', '9 macro ops', '§2.9.1, p. 26'),
    ],
    cita: amd('§2.9.1, pp. 26-27'),
  },
  {
    id: 'entrada-de-operaciones',
    padre: 'cache-de-operaciones',
    nombre: 'Entrada',
    ingles: 'op cache entry',
    categoria: 'implementacion',
    queEs: 'Hasta 9 macro ops de instrucciones que van seguidas.',
    porQue: 'Se guardan y se leen juntas porque se van a ejecutar una detrás de otra.',
    casos: [
      caso(
        'Instrucciones con constantes grandes',
        'Hay sitio para 8 de 32 bits. Una de 64 ocupa dos sitios, así que caben menos operaciones.',
        '§2.9.1, p. 27',
      ),
      caso('Instrucciones de AVX-512', 'Caben 7 como mucho.', '§2.9.1, p. 27'),
      caso('El código pasa a otra línea', 'Vale si es la de al lado. De una tercera, no.', '§2.9.1, p. 27'),
    ],
    familia: { cuantas: 768, seDistinguenPor: 'el conjunto y la vía en que están' },
    cita: amd('§2.9.1, p. 27'),
  },
  {
    id: 'cola-de-operaciones',
    padre: 'frente',
    nombre: 'Cola de operaciones',
    ingles: 'op queue',
    categoria: 'implementacion',
    queEs: 'Donde se juntan las macro ops, vengan del decodificador o de su caché.',
    porQue: 'De un lado llegan hasta 9 por ciclo y del otro hasta 4, y el despacho se lleva 6 como mucho.',
    sinElla: 'El despacho no tendría de dónde coger.',
    detalle: ['Con dos hilos, la mitad es de cada uno.'],
    cita: amd('figura 4 y tabla 4, pp. 16 y 45'),
  },
  {
    id: 'despacho',
    padre: 'frente',
    nombre: 'Despacho',
    ingles: 'dispatch',
    categoria: 'implementacion',
    queEs:
      'Reparte las operaciones entre las colas, y a cada una le da su entrada en el búfer de reordenación.',
    porQue:
      'Es el paso más estrecho de los que no se pueden saltar. Ningún programa mantiene más operaciones por ciclo de las que caben aquí.',
    sinElla: 'Nada de lo que se decodifica llegaría a ejecutarse.',
    casos: [
      caso(
        'Varias seguidas piden lo mismo',
        'Salen menos de 6. De cada seis caben una división, dos multiplicaciones o dos saltos.',
        '§2.9.8, p. 31',
      ),
      caso(
        'El búfer de reordenación está lleno',
        'No se despacha nada. Es lo que pasa cuando una lectura va a la memoria principal.',
      ),
      caso(
        'Llega un `pause`',
        'Ese hilo deja de despachar unos 64 ciclos. Se usa mientras se espera un cerrojo.',
        '§2.9.9, p. 31',
      ),
    ],
    cifras: [
      cifra('Por ciclo', '6 macro ops', '§2.9.8, p. 31'),
      {
        nombre: 'Por ciclo en Zen 5',
        valor: '8 macro ops',
        categoria: 'implementacion',
        cita: zen5('§2.9.7, p. 39'),
      },
    ],
    capitulo: 'fuera-de-orden',
    cita: amd('§2.9.8, p. 31'),
  },
];
