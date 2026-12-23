import type { Lamina } from '#dominio/anatomia/lamina.ts';

const G1 = '16_lib_2013_grigorik_hpbn_01_latency_and_bandwidth';
const G2 = '16_lib_2013_grigorik_hpbn_02_building_blocks_of_tcp';
const latencia = (lugar: string) => ({ recurso: G1, lugar });
const tcp = (lugar: string) => ({ recurso: G2, lugar });

const lamina: Lamina = {
  id: 'lam-una-peticion-de-nueva-york-a-londres',
  titulo: 'Lo que tarda una petición en ir de Nueva York a Londres y volver',
  pregunta: '¿En qué parte del camino se va el tiempo de una petición, y qué parte se puede acortar?',
  metros: 5_585_000,
  omite: [
    'El camino tiene más routers de los que se dibujan, y la vuelta puede ir por otros.',
    'El cable va en línea recta. Los de verdad rodean, y por eso ninguno baja de 56 ms de ida y vuelta.',
    'No se dibujan el wifi, la conversión de la señal en cada extremo del cable ni los repetidores que hay bajo el mar.',
  ],
  fuentes: [
    latencia('«The Many Components of Latency» y tabla 1-1'),
    latencia('«Last-Mile Latency» y «Bufferbloat in Your Local Router»'),
    tcp('«Three-Way Handshake» y «Slow-Start»'),
  ],
  piezas: [
    {
      id: 'casa',
      padre: null,
      nombre: 'Una casa en Nueva York',
      categoria: 'ilustracion',
      queEs: 'De donde sale la petición. Hay un ordenador y un router.',
      porQue: 'Todo el tiempo de este capítulo se cuenta desde aquí, porque aquí está quien espera.',
    },
    {
      id: 'navegador',
      padre: 'casa',
      nombre: 'El navegador',
      ingles: 'browser',
      categoria: 'implementacion',
      queEs:
        'El programa que pide la página. Le da unos bytes al núcleo del sistema operativo y espera otros.',
      porQue: 'Es el que sabe qué se quiere. No sabe nada de paquetes.',
      sinElla: 'No habría nada que pedir.',
    },
    {
      id: 'nucleo-de-casa',
      padre: 'casa',
      nombre: 'El TCP del ordenador',
      categoria: 'implementacion',
      queEs:
        'La parte del núcleo que abre la conexión, parte los datos en segmentos, los numera y repite los que se pierden.',
      porQue: 'La red puede perder y desordenar paquetes, y ningún programa quiere ocuparse de eso.',
      sinElla: 'El navegador recibiría trozos sueltos y tendría que ordenarlos y pedir los que faltan.',
      detalle: [
        'Sus dos esperas de una ida y vuelta, la de abrir TCP y la de abrir TLS 1.3, no dependen de lo rápido que sea el ordenador.',
      ],
      termino: 'nucleo-del-sistema-operativo',
      cita: tcp('«Three-Way Handshake»'),
    },
    {
      id: 'router-de-casa',
      padre: 'casa',
      nombre: 'El router de casa',
      categoria: 'implementacion',
      queEs:
        'Une la red de casa con la calle. Cambia la dirección de cada paquete por la suya y apunta de quién era.',
      porQue: 'No hay direcciones de IPv4 para todos los aparatos, así que comparten una.',
      sinElla: 'Las respuestas llegarían a una dirección que en internet no existe.',
      detalle: [
        'Si pasa un rato sin tráfico borra la línea de su tabla. En UDP es lo único que puede hacer, porque no ve ninguna despedida.',
      ],
    },
    {
      id: 'cola-de-subida',
      padre: 'router-de-casa',
      nombre: 'La cola de subida',
      ingles: 'buffer',
      categoria: 'implementacion',
      queEs: 'La memoria donde esperan los paquetes que van a salir por la línea.',
      porQue:
        'La red de casa es más rápida que la calle. Sin un sitio donde esperar, una ráfaga corta ya perdería paquetes.',
      sinElla: 'Cada ráfaga perdería lo que no cupiera en la línea en ese instante.',
      detalle: [
        'Si es demasiado grande es peor, porque se llena y todos los paquetes esperan a que salgan los de delante. Con 1 MB en una línea de 5 Mbit/s son 1,6 segundos.',
      ],
      cita: latencia('«Bufferbloat in Your Local Router»'),
    },
    {
      id: 'ultima-milla',
      padre: null,
      nombre: 'La última milla',
      ingles: 'last mile',
      categoria: 'implementacion',
      queEs: 'El tramo entre la casa y el proveedor.',
      porQue: 'Hay que juntar las señales de muchas casas y llevarlas hasta un nodo.',
      sinElla: 'La casa estaría aislada.',
      cifras: [
        {
          nombre: 'Con fibra',
          valor: '10-20 ms',
          categoria: 'observacion',
          matiz: 'en Estados Unidos, según su comisión de comunicaciones',
        },
        { nombre: 'Con cable', valor: '15-40 ms', categoria: 'observacion', matiz: 'en Estados Unidos' },
        { nombre: 'Con ADSL', valor: '30-65 ms', categoria: 'observacion', matiz: 'en Estados Unidos' },
      ],
      cita: latencia('«Last-Mile Latency»'),
    },
    {
      id: 'router-del-proveedor',
      padre: null,
      nombre: 'Un router del proveedor',
      ingles: 'router',
      categoria: 'implementacion',
      queEs: 'Lee la dirección de cada paquete y lo saca por el cable que toca.',
      porQue: 'No puede haber un cable entre cada pareja de máquinas del mundo.',
      sinElla: 'Los paquetes no sabrían por dónde seguir.',
      detalle: [
        'Aquí se pierde tiempo de tres maneras. Hay que leer la cabecera, esperar turno y poner los bits en el cable siguiente.',
        'Si le resta uno al tiempo de vida y queda en cero, tira el paquete y avisa. `traceroute` lo aprovecha para saber quién hay en el camino.',
      ],
      cita: latencia('«The Many Components of Latency»'),
    },
    {
      id: 'cable',
      padre: null,
      nombre: 'La fibra del Atlántico',
      ingles: 'submarine cable',
      categoria: 'implementacion',
      queEs:
        'Un cable de vidrio por el fondo del mar. La luz va por él a unos 200\u202F000 kilómetros por segundo.',
      porQue: 'Es el camino más corto que hay entre los dos lados y donde se va casi todo el tiempo.',
      sinElla: 'Habría que ir por satélite o dar un rodeo por otro cable.',
      cifras: [
        {
          nombre: 'Ida',
          valor: '28 ms',
          categoria: 'ilustracion',
          matiz: '5585 km en línea recta, con índice 1,5',
          cita: latencia('tabla 1-1'),
        },
        {
          nombre: 'Ida y vuelta del cable más corto',
          valor: '58,95 ms',
          categoria: 'observacion',
          matiz: 'Hibernia Express, 2015',
          cita: latencia('«Decreasing Transatlantic Latency with Hibernia Express»'),
        },
      ],
      detalle: [
        'Con más ancho de banda caben más bits a la vez y cada uno tarda lo mismo.',
        'A 1 Gbit/s, en una ida y vuelta de 56 ms hay 7 MB por el camino.',
      ],
      termino: 'latencia-de-propagacion',
    },
    {
      id: 'servidor-cercano',
      padre: null,
      nombre: 'Un servidor en la misma ciudad',
      ingles: 'content delivery network, CDN',
      categoria: 'implementacion',
      queEs:
        'Una máquina cercana que contesta en nombre de la de Londres y guarda copias de lo que más se pide.',
      porQue: 'La distancia no se puede acortar moviendo la fibra, pero sí poniendo la respuesta más cerca.',
      sinElla: 'Cada visita paga las idas y vueltas a Londres.',
      detalle: [
        'A 10 ms de ida y vuelta, abrir TCP, abrir TLS 1.3 y recibir la página cuesta 31 ms.',
        'Cuando no tiene la copia la pide por una conexión que ya está abierta. Entonces son 87 ms.',
      ],
    },
    {
      id: 'londres',
      padre: null,
      nombre: 'Una máquina en Londres',
      categoria: 'ilustracion',
      queEs: 'El servidor que tiene la página.',
      porQue: 'Alguien tiene que tener el original.',
    },
    {
      id: 'nucleo-de-londres',
      padre: 'londres',
      nombre: 'El TCP del servidor',
      categoria: 'implementacion',
      queEs: 'Contesta al saludo, guarda lo que llega y envía la respuesta tan deprisa como deje la ventana.',
      porQue: 'Decide cuánto manda de cada vez, porque nadie sabe cuánto aguanta el camino.',
      sinElla: 'El programa tendría que averiguar por su cuenta a qué ritmo mandar.',
      cifras: [
        {
          nombre: 'Primera ráfaga',
          valor: '10 segmentos',
          categoria: 'implementacion',
          matiz: 'en Linux 7.0',
          cita: { recurso: 'chu-2013-rfc6928-initial-window-10', lugar: '§2' },
        },
      ],
      termino: 'ventana-de-congestion',
      cita: tcp('«Slow-Start»'),
    },
    {
      id: 'programa',
      padre: 'londres',
      nombre: 'El programa del servidor',
      categoria: 'implementacion',
      queEs: 'Lee la petición y prepara la página.',
      porQue: 'Es la única parte de este dibujo que ha escrito el dueño de la página.',
      sinElla: 'Nadie contestaría.',
      detalle: ['En la petición del principio tarda 1 ms de 225. Hacerlo el doble de rápido ahorra medio.'],
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'navegador',
      hacia: 'nucleo-de-casa',
      explicacion: 'Le da la petición con una llamada al sistema.',
    },
    {
      tipo: 'alimenta',
      desde: 'nucleo-de-casa',
      hacia: 'router-de-casa',
      explicacion: 'Le manda los paquetes ya hechos, con la dirección de Londres.',
    },
    {
      tipo: 'alimenta',
      desde: 'cola-de-subida',
      hacia: 'ultima-milla',
      explicacion: 'Van saliendo de uno en uno, al paso de la línea.',
    },
    {
      tipo: 'alimenta',
      desde: 'ultima-milla',
      hacia: 'router-del-proveedor',
      explicacion: 'Es el primer router de la calle.',
    },
    {
      tipo: 'alimenta',
      desde: 'router-del-proveedor',
      hacia: 'cable',
      explicacion: 'Pasando por otros que no se dibujan, los paquetes acaban en el cable del mar.',
    },
    {
      tipo: 'alimenta',
      desde: 'cable',
      hacia: 'nucleo-de-londres',
      explicacion: 'Llegan 28 ms después de haber salido, como pronto.',
    },
    {
      tipo: 'alimenta',
      desde: 'nucleo-de-londres',
      hacia: 'programa',
      explicacion: 'Le da los bytes en orden y sin huecos.',
    },
    {
      tipo: 'acuerda',
      desde: 'nucleo-de-casa',
      hacia: 'nucleo-de-londres',
      explicacion:
        'Antes de mandar datos se dicen desde qué número cuentan, cuánto cabe en un segmento y cuánto les cabe a ellos.',
    },
    {
      tipo: 'alimenta',
      desde: 'router-del-proveedor',
      hacia: 'servidor-cercano',
      explicacion: 'Si la dirección que se pide es la suya, el paquete no llega a cruzar el mar.',
    },
    {
      tipo: 'copia',
      desde: 'servidor-cercano',
      hacia: 'programa',
      explicacion: 'Guarda respuestas que ya dio Londres.',
    },
    {
      tipo: 'compite',
      desde: 'servidor-cercano',
      hacia: 'cable',
      explicacion: 'Lo que contesta él es lo que no cruza el mar.',
    },
  ],
  recorridos: [
    {
      id: 'el-primer-paquete',
      titulo: 'El primer paquete, hasta que se puede enviar algo',
      pasos: [
        { pieza: 'navegador', texto: 'Pide una conexión con Londres y se queda esperando.' },
        { pieza: 'nucleo-de-casa', texto: 'Prepara un SYN. Son 60 bytes, ninguno de la petición.' },
        { pieza: 'router-de-casa', texto: 'Cambia la dirección de origen por la suya y lo apunta.' },
        {
          pieza: 'ultima-milla',
          texto: 'Tarda entre 10 y 65 ms, según la línea. La cuenta de los 225 no los incluye.',
        },
        { pieza: 'cable', texto: '28 ms de ida.' },
        { pieza: 'nucleo-de-londres', texto: 'Contesta con un SYN-ACK. El programa ni se ha enterado.' },
        { pieza: 'nucleo-de-casa', texto: 'Otros 28 ms después recibe la respuesta. Ya puede enviar datos.' },
      ],
    },
    {
      id: 'con-la-conexion-abierta',
      titulo: 'La petición, con todo abierto',
      pasos: [
        { pieza: 'navegador', texto: 'Manda la petición. No tiene que saludar a nadie.' },
        { pieza: 'cable', texto: '28 ms.' },
        { pieza: 'programa', texto: '1 ms para preparar la página.' },
        {
          pieza: 'nucleo-de-londres',
          texto: 'La página cabe en una ráfaga de diez segmentos y sale entera.',
        },
        { pieza: 'cable', texto: 'Otros 28.' },
        { pieza: 'navegador', texto: 'La tiene a los 57 ms.' },
      ],
    },
    {
      id: 'la-cola-llena',
      titulo: 'Alguien está subiendo un vídeo',
      pasos: [
        { pieza: 'router-de-casa', texto: 'Recibe el vídeo mucho más deprisa de lo que sale.' },
        { pieza: 'cola-de-subida', texto: 'Se llena. Un paquete pequeño del navegador se pone el último.' },
        { pieza: 'ultima-milla', texto: 'Va sacando los de delante. Con 1 MB a 5 Mbit/s son 1,6 segundos.' },
        { pieza: 'cable', texto: 'Y después, los mismos 28 ms de siempre.' },
      ],
    },
  ],
};

export default lamina;
