import type { Lamina } from '#dominio/anatomia/lamina.ts';

const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const guiaDeDma = (lugar: string) => ({ recurso: 'linux-2026-dma-api-howto', lugar });
const ldd3 = (lugar: string) => ({ recurso: 'corbet-rubini-kroah-hartman-2005-ldd3', lugar });
const ostep = (lugar: string) => ({ recurso: '03-libro-2023-ostep-36-file-devices', lugar });
const nodos = (lugar: string) => ({ recurso: '03-especificacion-2025-kdoc-mm_numa', lugar });
const a100 = (lugar: string) => ({ recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar });
const consejosDeCuda = (lugar: string) => ({ recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar });
const zen4 = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });

const lamina: Lamina = {
  id: 'lam-caminos-de-un-byte',
  titulo: 'Los caminos de un byte',
  pregunta:
    '¿Por dónde pasa un byte para llegar a otro núcleo, a otro zócalo, a la red o a la tarjeta gráfica, y quién lo lleva?',
  metros: 0.3,
  omite: [
    'El ordenador en el que se han hecho las medidas del capítulo tiene un solo zócalo. El segundo se dibuja para explicar qué es NUMA.',
    'De los núcleos de cada procesador se dibujan cuatro, y uno es mayor que los demás porque es el que se abre. El del libro tiene ocho.',
    'La red que une los núcleos dentro del chip se dibuja como un anillo. Cada fabricante la hace a su manera, y no siempre lo publica.',
    'Las distancias no guardan proporción. Un procesador mide un par de centímetros y la placa, unos treinta.',
    'Faltan el disco, el puente que reúne los dispositivos lentos y la alimentación.',
    'El búfer y el anillo de fichas se dibujan enormes. Dentro de la memoria no se verían.',
    'La tabla de la IOMMU está de verdad en la memoria. Aquí se dibuja a su lado para poder leerla.',
    'Los hilos que cruzan la placa marcan por dónde acaba de pasar algo. No son cables.',
  ],
  fuentes: [
    drepper(
      '§2 y figuras 2.1 a 2.3, pp. 3-4; §2.3, p. 13; §5.2, p. 44; §5.4 y figura 5.2, pp. 45-46; §6.1, p. 47; §6.3.5, pp. 64-65',
    ),
    zen4('§2.6.2, p. 17; §2.13.4 y §2.13.5, pp. 43-44'),
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.5.1, p. 50' },
    nodos('«What is NUMA?»'),
    ostep('§36.1, pp. 1-3; §36.4 a §36.6, pp. 5-8'),
    ldd3('cap. 15, pp. 413, 425 y 440-450; cap. 17, pp. 525-526'),
    guiaDeDma(
      '«CPU and DMA addresses», «What memory is DMA’able?», «Types of DMA mappings» y «Using Streaming DMA mappings»',
    ),
    a100('pp. 17 y 53'),
    consejosDeCuda('§10.1, pp. 31-33'),
    { recurso: '17-2012-harris-optimize-data-transfers', lugar: '«Pinned Host Memory»' },
  ],
  piezas: [
    {
      id: 'procesador',
      padre: null,
      nombre: 'Procesador',
      ingles: 'socket',
      categoria: 'implementacion',
      queEs:
        'Un chip con varios núcleos, sus cachés, el controlador de la memoria y la salida hacia los dispositivos.',
      porQue: 'Cuanto más cerca están las partes que más se hablan, menos tarda cada conversación.',
      sinElla: 'No hay quien pida ninguna transferencia. Los dispositivos esperan órdenes que no llegan.',
      detalle: [
        'Hasta mediados de los años 2000, en los ordenadores corrientes el controlador de memoria estaba en otro chip de la placa, el puente norte, y todos los procesadores pasaban por él. Llevarlo dentro del procesador quitó un atasco y trajo otro problema, que se ve al poner dos procesadores.',
      ],
      cita: drepper('§2 y figuras 2.1 y 2.3, pp. 3-4'),
    },
    {
      id: 'nucleo',
      padre: 'procesador',
      nombre: 'Núcleo',
      ingles: 'core',
      categoria: 'implementacion',
      queEs:
        'El que ejecuta instrucciones. Para copiar, lee bytes a sus registros y los escribe en otra dirección.',
      porQue: 'Alguien tiene que decidir qué se lleva, adónde y cuándo.',
      sinElla: 'Nadie prepara las fichas del dispositivo ni llama a su timbre.',
      detalle: [
        'Copiar con un núcleo es sencillo y lo ocupa entero. Durante ese tiempo no calcula nada, aunque la mayor parte la pase esperando a la memoria.',
        'Si los datos van a hacer falta en el propio núcleo enseguida, la copia no se desperdicia, porque los deja en sus cachés.',
      ],
      familia: { cuantas: 8, seDistinguenPor: 'su número y las dos cachés que solo usa él' },
      cita: ostep('§36.5, pp. 6-7'),
    },
    {
      id: 'caches-propias',
      padre: 'nucleo',
      nombre: 'Cachés del núcleo',
      ingles: 'L1 and L2 caches',
      categoria: 'implementacion',
      termino: 'cache',
      capitulo: 'jerarquia-de-caches',
      queEs: 'La L1 y la L2, dos copias pequeñas y rápidas de lo que ese núcleo ha usado hace poco.',
      porQue: 'La memoria está demasiado lejos para ir a ella en cada instrucción.',
      sinElla: 'Cada byte leído o escrito costaría un viaje a la DRAM.',
      detalle: [
        'Al escribir en una línea que no está, el núcleo la trae primero entera y después la cambia. Quien copia un búfer grande lee dos cosas, el origen y el destino, aunque el destino lo vaya a pisar.',
        'Lo último que se ha escrito puede estar solo aquí. Un dispositivo que leyera la DRAM a ciegas se llevaría un valor viejo.',
      ],
      cita: drepper('§6.1, p. 47'),
    },
    {
      id: 'cache-compartida',
      padre: 'procesador',
      nombre: 'Caché compartida',
      ingles: 'L3 cache',
      categoria: 'implementacion',
      termino: 'cache',
      capitulo: 'jerarquia-de-caches',
      queEs: 'La L3, la última parada antes de salir del chip. La usan todos los núcleos.',
      porQue:
        'Un dato que acaba de usar un núcleo suele hacerle falta a otro, y así no hay que bajar a la memoria.',
      sinElla:
        'Dos núcleos que se pasan un dato tendrían que ir a la DRAM, o buscarlo en las cachés del otro.',
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '16 MiB',
          categoria: 'implementacion',
          matiz: 'en el ordenador del libro',
        },
      ],
      cita: drepper('§3, pp. 13-14'),
    },
    {
      id: 'red-del-chip',
      padre: 'procesador',
      nombre: 'Red dentro del chip',
      ingles: 'on-chip interconnect',
      categoria: 'implementacion',
      queEs:
        'Los cables por los que se hablan los núcleos, la L3, el controlador de memoria y los dispositivos.',
      porQue: 'Con un cable entre cada dos partes harían falta demasiados. Una red los comparte.',
      sinElla: 'Cada núcleo se quedaría solo con sus cachés.',
      detalle: [
        'Suele ser un anillo o una malla. En un anillo el mensaje va pasando de parada en parada y, al añadir núcleos, el camino medio se alarga. En una malla hay filas y columnas de paradas, con varios caminos posibles.',
        'Llevan peticiones, líneas de 64 bytes y avisos de coherencia. A igual tamaño, un aviso pesa mucho menos que una línea.',
      ],
      cita: { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.5.1' },
    },
    {
      id: 'controlador-de-memoria',
      padre: 'procesador',
      nombre: 'Controlador de memoria',
      ingles: 'memory controller',
      categoria: 'implementacion',
      capitulo: 'dram',
      queEs: 'Recibe las peticiones de todos y las convierte en órdenes para los chips de la memoria.',
      porQue:
        'Las filas, los bancos y los refrescos tienen sus plazos, y alguien tiene que llevar la cuenta.',
      sinElla: 'La memoria no contesta. No sabe hablar con un núcleo ni con un dispositivo.',
      detalle: [
        'No distingue si quien pide es un núcleo o una tarjeta. El ancho de banda se reparte entre todos, así que un dispositivo que escribe mucho por DMA hace esperar al programa que está calculando.',
      ],
      cita: drepper('§2.3, p. 13'),
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'Memoria principal',
      ingles: 'main memory',
      categoria: 'implementacion',
      termino: 'dram',
      capitulo: 'dram',
      abre: 'lam-organizacion-de-la-dram',
      queEs: 'Los módulos de DRAM que cuelgan de este procesador.',
      porQue: 'Es donde se encuentran todos, los núcleos y los dispositivos.',
      sinElla: 'El dispositivo no tiene dónde dejar lo que trae.',
      cifras: [
        {
          nombre: 'Lo más que pueden dar sus canales',
          valor: '89,6 GB/s',
          categoria: 'implementacion',
          matiz: 'en el ordenador del libro, entre lecturas y escrituras',
        },
      ],
      cita: drepper('§2, pp. 3-4'),
    },
    {
      id: 'bufer-de-escritura',
      padre: 'nucleo',
      nombre: 'Búferes para juntar escrituras',
      ingles: 'write combining buffers',
      categoria: 'implementacion',
      queEs: 'Unos huecos de 64 bytes donde se reúnen las escrituras que no van a pasar por las cachés.',
      porQue: 'La memoria se escribe por líneas. Mandar un viaje por cada 8 bytes lo multiplicaría por ocho.',
      sinElla: 'Las escrituras no temporales saldrían a trozos, y serían más lentas que las corrientes.',
      detalle: [
        'Cuando un hueco se llena, la línea sale entera hacia la memoria y nadie ha tenido que leerla antes.',
        'Si se queda a medias, puede tardar en salir. Por eso la guía de AMD recomienda empezar en una dirección múltiplo de 64, y las copias de este tipo acaban con una instrucción, `sfence`, que obliga a vaciarlos.',
      ],
      cita: zen4('§2.13.4, p. 43'),
    },
    {
      id: 'otro-procesador',
      padre: null,
      nombre: 'Segundo procesador',
      ingles: 'remote socket',
      categoria: 'implementacion',
      termino: 'numa',
      queEs: 'Otro chip igual que el primero, con su propio controlador y su propia memoria.',
      porQue: 'Con dos controladores hay el doble de ancho de banda para repartir entre los programas.',
      sinElla: 'La mitad de la memoria desaparece, porque solo se llega a ella a través de él.',
      cita: nodos('«What is NUMA?»'),
    },
    {
      id: 'conexion-entre-zocalos',
      padre: null,
      nombre: 'Conexión entre procesadores',
      ingles: 'socket interconnect',
      categoria: 'implementacion',
      queEs: 'El enlace que une dos procesadores de la misma placa.',
      porQue: 'Cada procesador tiene su memoria, y los programas esperan poder usarla entera.',
      sinElla:
        'Serían dos ordenadores en una caja. Un hilo del primero no alcanzaría la memoria del segundo.',
      detalle: [
        'Lleva también los avisos de coherencia, porque las cachés de los dos procesadores tienen que ponerse de acuerdo.',
        'Con más de dos procesadores puede haber que cruzar varios enlaces seguidos, y el coste sube con cada uno.',
      ],
      cita: drepper('§2, p. 4'),
    },
    {
      id: 'memoria-lejana',
      padre: null,
      nombre: 'Memoria del otro procesador',
      ingles: 'remote memory',
      categoria: 'implementacion',
      termino: 'numa',
      queEs: 'Módulos iguales a los de este lado. Lo único que cambia es por dónde hay que ir.',
      porQue:
        'Repartir la memoria entre los procesadores evita que todos hagan cola en el mismo controlador.',
      sinElla: 'El programa tendría la mitad de memoria, y toda cerca.',
      detalle: [
        'El programa no nota nada raro. La dirección es normal, la instrucción es la misma y el resultado también. Solo cambia el tiempo.',
        'Linux intenta dar a cada hilo memoria del nodo en el que está corriendo. Si después el hilo se muda, su memoria se queda atrás.',
      ],
      cifras: [
        {
          nombre: 'Lecturas a un salto',
          valor: 'un 9 % más lentas',
          categoria: 'implementacion',
          matiz: 'en un Opteron de cuatro procesadores, según AMD; Drepper midió un 20 % leyendo seguido',
          cita: drepper('§5.4, p. 46'),
        },
        {
          nombre: 'Lecturas a dos saltos',
          valor: 'un 30 % más lentas',
          categoria: 'implementacion',
          matiz: 'en el mismo ordenador',
          cita: drepper('§5.4, p. 46'),
        },
      ],
      cita: nodos('«What is NUMA?»'),
    },
    {
      id: 'salida-pcie',
      padre: 'procesador',
      nombre: 'Salida hacia los dispositivos',
      ingles: 'PCIe root complex',
      categoria: 'implementacion',
      queEs: 'La parte del procesador donde empiezan los enlaces PCIe.',
      porQue:
        'Un núcleo habla de direcciones y líneas, y un enlace, de paquetes. Aquí se pasa de lo uno a lo otro.',
      sinElla: 'No se puede llegar a la gráfica, ni a la red, ni a los discos.',
      detalle: [
        'Cuando un núcleo escribe en una dirección que pertenece a un registro de la tarjeta, la escritura no va a la DRAM. Sale por aquí.',
      ],
      cita: ostep('§36.6, p. 8'),
    },
    {
      id: 'enlace',
      padre: null,
      nombre: 'Enlace PCIe',
      ingles: 'PCI Express link',
      categoria: 'norma',
      termino: 'pcie',
      queEs: 'Una conexión directa entre el procesador y un dispositivo, hecha de carriles.',
      porQue:
        'Un cable que comparten muchos aparatos obliga a turnarse y limita la velocidad. Con uno para cada uno no hay que esperar a nadie.',
      sinElla: 'La tarjeta tiene corriente y está sola.',
      detalle: [
        'Va en los dos sentidos a la vez, y cada sentido tiene sus propios cables. Mandar datos a la gráfica no le quita sitio a lo que vuelve.',
        'Lo que da depende de cuatro cosas. La generación dice a qué ritmo cambia cada cable, el número de carriles dice cuántos hay, y falta por descontar lo que se va en la codificación y en las cabeceras de cada paquete.',
        'Cuando nadie lo usa baja el ritmo para gastar menos. Leerlo en ese momento engaña.',
      ],
      cifras: [
        {
          nombre: 'PCIe 4.0 con 16 carriles, por sentido',
          valor: '31,5 GB/s',
          categoria: 'implementacion',
          matiz: 'según NVIDIA, en la A100',
          cita: a100('p. 53'),
        },
        {
          nombre: 'PCIe 3.0 con 16 carriles, por sentido',
          valor: '15,75 GB/s',
          categoria: 'implementacion',
          cita: a100('p. 17'),
        },
      ],
      cita: a100('pp. 17 y 53'),
    },
    {
      id: 'carril',
      padre: 'enlace',
      nombre: 'Carril',
      ingles: 'lane',
      categoria: 'norma',
      queEs: 'Dos pares de cables, uno para cada sentido. Por cada par pasa un bit detrás de otro.',
      porQue:
        'A ese ritmo, llevar 32 cables al compás es muy difícil. Es más fácil ir deprisa por pocos y juntar varios.',
      sinElla:
        'Con menos carriles el enlace sigue funcionando, más despacio. Una gráfica de 16 puede trabajar con 8.',
      cifras: [
        {
          nombre: 'Ritmo en PCIe 4.0',
          valor: '16 GT/s',
          categoria: 'norma',
          matiz: 'miles de millones de bits por segundo en cada par',
        },
      ],
      familia: { cuantas: 8, seDistinguenPor: 'su posición en el enlace, que reparte los bytes entre todos' },
    },
    {
      id: 'tarjeta-de-red',
      padre: null,
      nombre: 'Tarjeta de red',
      ingles: 'network interface card',
      categoria: 'implementacion',
      queEs: 'Convierte lo que llega por el cable en bytes en la memoria, y al revés.',
      porQue: 'Un paquete llega cuando quiere. No puede esperar a que el programa esté mirando.',
      sinElla: 'El ordenador no tiene con quién hablar.',
      cita: ostep('§36.5, pp. 6-7'),
    },
    {
      id: 'registros-de-red',
      padre: 'tarjeta-de-red',
      nombre: 'Registros de la tarjeta',
      ingles: 'device registers',
      categoria: 'implementacion',
      capitulo: 'registros-del-hardware',
      queEs: 'Unas pocas casillas de la tarjeta que el procesador ve como direcciones de memoria.',
      porQue: 'Hace falta una manera de darle órdenes, y el núcleo ya sabe escribir en direcciones.',
      sinElla: 'La tarjeta no se entera de que hay fichas nuevas.',
      detalle: [
        'Uno de ellos hace de timbre. Escribir en él un número quiere decir «hay fichas hasta la 57».',
      ],
      cita: ostep('§36.6, p. 8'),
    },
    {
      id: 'anillo',
      padre: 'memoria',
      nombre: 'Anillo de fichas',
      ingles: 'descriptor ring',
      categoria: 'implementacion',
      queEs:
        'Una tabla circular con una ficha por búfer, que dice dónde está, cuánto mide y si ya está listo.',
      porQue: 'Con muchas fichas preparadas, el dispositivo empieza con la siguiente sin esperar a nadie.',
      sinElla: 'El dispositivo no sabe qué búfer usar, y habría que decírselo uno a uno.',
      detalle: [
        'Aquí escriben los dos, el núcleo y el dispositivo, y cada uno lee lo que ha escrito el otro. Por eso se pide con una correspondencia coherente, que vale para toda la vida del controlador.',
        'El orden importa. Si la marca de «lista» llegara a la memoria antes que la dirección, el dispositivo escribiría en cualquier parte. La guía de Linux pone una barrera entre las dos escrituras.',
      ],
      cita: guiaDeDma('«Types of DMA mappings»'),
    },
    {
      id: 'bufer',
      padre: 'memoria',
      nombre: 'Búfer de la transferencia',
      ingles: 'DMA buffer',
      categoria: 'implementacion',
      queEs: 'Los bytes que se van a mandar, o el hueco para los que van a llegar.',
      porQue: 'Emisor y receptor trabajan a ritmos distintos y necesitan un sitio donde dejarse las cosas.',
      sinElla: 'El dispositivo tendría que esperar a que un núcleo recogiera cada palabra.',
      detalle: [
        'Tiene tres direcciones a la vez. La virtual, con la que lo ve el programa. La física, con la que lo ve el controlador de memoria. Y la de bus, con la que lo ve el dispositivo.',
        'Tiene que quedarse quieto. Si el sistema operativo lo llevara al disco a mitad de una transferencia, el dispositivo escribiría en una página que ya es de otro. Por eso se fija antes de empezar.',
        'Mientras dura la transferencia pertenece al dispositivo, y el programa no debe tocarlo.',
      ],
      cita: ldd3('cap. 15, pp. 445 y 449'),
    },
    {
      id: 'dma-de-red',
      padre: 'tarjeta-de-red',
      nombre: 'Motor de DMA de la tarjeta',
      ingles: 'DMA engine',
      categoria: 'implementacion',
      termino: 'dma',
      queEs:
        'Un circuito que lee y escribe en la memoria principal siguiendo las fichas, sin ayuda del procesador.',
      porQue: 'Llevar un paquete palabra a palabra ocuparía un núcleo en un trabajo que no necesita pensar.',
      sinElla: 'Un núcleo tendría que copiar cada palabra a mano, como se hacía en los primeros PC.',
      detalle: [
        'El trabajo no desaparece, cambia de sitio. Preparar la ficha, fijar el búfer, dar su dirección y atender el aviso los sigue haciendo el procesador. Para mandar 64 bytes puede salir más caro que copiarlos.',
      ],
      cita: ostep('§36.5, pp. 6-7'),
    },
    {
      id: 'iommu',
      padre: 'procesador',
      nombre: 'IOMMU',
      ingles: 'I/O memory management unit',
      categoria: 'implementacion',
      termino: 'iommu',
      queEs:
        'Traduce las direcciones que escriben los dispositivos y no deja pasar las que nadie les ha concedido.',
      porQue:
        'Una tarjeta puede escribir en la memoria sin que el procesador la vea. Conviene que solo alcance lo suyo.',
      sinElla:
        'La dirección de bus es la física. Un error en un controlador, o una tarjeta malintencionada, llegan a cualquier byte.',
      detalle: [
        'Retirar un permiso cuesta, y muchos sistemas juntan varios para quitarlos a la vez. Ganan velocidad, y dejan un rato en el que el dispositivo aún puede escribir en un búfer que ya ha devuelto.',
        'También sirve para que un búfer repartido en páginas sueltas le parezca seguido al dispositivo, y para que uno que solo sabe escribir direcciones de 32 bits llegue a memoria que está más arriba.',
        'En 2005, el manual de controladores de Linux decía que los x86 no lo tenían. El del ordenador del libro sí, y casi todos sus dispositivos pasan por él.',
      ],
      cifras: [
        {
          nombre: 'Dispositivos con traducción',
          valor: '30 grupos de 32',
          categoria: 'implementacion',
          matiz: 'en el ordenador del libro',
        },
      ],
      cita: ldd3('cap. 15, p. 445'),
    },
    {
      id: 'aviso',
      padre: 'tarjeta-de-red',
      nombre: 'Interrupción',
      ingles: 'interrupt',
      categoria: 'implementacion',
      queEs: 'El aviso de la tarjeta al procesador de que ha terminado.',
      porQue: 'Preguntarle sin parar si ha acabado gastaría el tiempo que el DMA acaba de ahorrar.',
      sinElla: 'El programa no sabe cuándo puede leer el búfer.',
      detalle: [
        'Con muchos paquetes por segundo, atender un aviso por cada uno cuesta más que el propio trabajo. Las tarjetas esperan un poco y avisan de varios a la vez, o el sistema deja de escuchar los avisos y pregunta él.',
      ],
      cita: ostep('§36.4 y §36.5, pp. 5-7'),
    },
    {
      id: 'gpu',
      padre: null,
      nombre: 'Tarjeta gráfica',
      ingles: 'GPU',
      categoria: 'implementacion',
      queEs: 'Un procesador con miles de unidades de cálculo y su propia memoria.',
      porQue:
        'Hay trabajos en los que la misma cuenta se repite millones de veces, y ahí gana a cualquier CPU.',
      sinElla: 'El cálculo se queda en los núcleos, y no hay que mandar nada a ninguna parte.',
      cita: consejosDeCuda('§10.1, p. 31'),
    },
    {
      id: 'dma-de-gpu',
      padre: 'gpu',
      nombre: 'Motor de copia',
      ingles: 'copy engine',
      categoria: 'implementacion',
      termino: 'dma',
      queEs: 'El circuito de la tarjeta que trae los datos por DMA mientras el resto calcula.',
      porQue:
        'Si trajeran los datos las propias unidades de cálculo, estarían paradas durante toda la copia.',
      sinElla: 'Copiar y calcular tendrían que ir uno detrás de otro.',
      detalle: [
        'Solo puede leer memoria fijada. Si el búfer es de los que da `malloc`, el controlador de la gráfica lo va copiando antes a uno propio que sí lo está, y la copia se hace dos veces.',
      ],
      cita: { recurso: '17-2012-harris-optimize-data-transfers', lugar: '«Pinned Host Memory»' },
    },
    {
      id: 'memoria-de-gpu',
      padre: 'gpu',
      nombre: 'Memoria de la gráfica',
      ingles: 'device memory',
      categoria: 'implementacion',
      queEs: 'Una memoria aparte, soldada junto a la GPU.',
      porQue:
        'Miles de unidades piden datos a la vez. La memoria principal, al otro lado de un enlace, no da abasto.',
      sinElla: 'La gráfica calcularía al ritmo del enlace, que es muchas veces menor.',
      cifras: [
        {
          nombre: 'Lo que da en una V100',
          valor: '898 GB/s',
          categoria: 'implementacion',
          matiz: 'frente a los 16 del enlace PCIe 3.0 de 16 carriles que la une al resto',
          cita: consejosDeCuda('§10.1, p. 31'),
        },
      ],
      cita: consejosDeCuda('§10.1, p. 31'),
    },
    {
      id: 'calculo-de-gpu',
      padre: 'gpu',
      nombre: 'Unidades de cálculo',
      ingles: 'streaming multiprocessors',
      categoria: 'implementacion',
      queEs: 'Las que hacen las cuentas. Leen de la memoria de la gráfica.',
      porQue: 'Son la razón de haber traído los datos hasta aquí.',
      sinElla: 'La gráfica sería una memoria muy cara.',
      cita: consejosDeCuda('§10.1, p. 31'),
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'nucleo',
      hacia: 'caches-propias',
      explicacion: 'Cada instrucción que lee o escribe pregunta primero en ellas.',
    },
    {
      tipo: 'alimenta',
      desde: 'cache-compartida',
      hacia: 'caches-propias',
      explicacion: 'Le pasa la línea entera de 64 bytes, aunque la instrucción haya pedido uno.',
    },
    {
      tipo: 'necesita',
      desde: 'cache-compartida',
      hacia: 'red-del-chip',
      explicacion: 'Sin ella no le llegan peticiones ni puede contestarlas.',
    },
    {
      tipo: 'alimenta',
      desde: 'controlador-de-memoria',
      hacia: 'cache-compartida',
      explicacion: 'Trae la línea que faltaba y, al copiar, también la del destino que se va a pisar.',
      cita: drepper('§6.1, p. 47'),
    },
    {
      tipo: 'controla',
      desde: 'controlador-de-memoria',
      hacia: 'memoria',
      explicacion: 'Abre y cierra las filas, elige el orden y reparte los refrescos.',
    },
    {
      tipo: 'necesita',
      desde: 'controlador-de-memoria',
      hacia: 'red-del-chip',
      explicacion: 'Por ella le llegan las peticiones de los núcleos y las de los dispositivos.',
    },
    {
      tipo: 'alimenta',
      desde: 'bufer-de-escritura',
      hacia: 'controlador-de-memoria',
      explicacion: 'Le entrega líneas completas que no hace falta leer antes.',
      cita: zen4('§2.13.4, p. 43'),
    },
    {
      tipo: 'invalida',
      desde: 'bufer-de-escritura',
      hacia: 'caches-propias',
      explicacion:
        'Si la línea estaba en alguna caché, esa copia deja de valer. Quien vuelva a leerla tendrá que ir hasta la memoria.',
    },
    {
      tipo: 'controla',
      desde: 'nucleo',
      hacia: 'registros-de-red',
      explicacion: 'Escribe en el timbre el número de la última ficha que ha preparado.',
      cita: ostep('§36.6, p. 8'),
    },
    {
      tipo: 'transforma',
      desde: 'nucleo',
      hacia: 'anillo',
      explicacion: 'Rellena una ficha con la dirección de bus, el tamaño y, al final, la marca de lista.',
      cita: guiaDeDma('«Types of DMA mappings»'),
    },
    {
      tipo: 'describe',
      desde: 'anillo',
      hacia: 'bufer',
      explicacion: 'Dice en qué dirección de bus empieza y cuántos bytes caben.',
    },
    {
      tipo: 'necesita',
      desde: 'dma-de-red',
      hacia: 'anillo',
      explicacion: 'De ahí saca dónde escribir. Sin una ficha libre, el paquete que llega se pierde.',
    },
    {
      tipo: 'necesita',
      desde: 'dma-de-red',
      hacia: 'registros-de-red',
      explicacion: 'Se entera de que hay trabajo porque alguien ha escrito en el timbre.',
    },
    {
      tipo: 'necesita',
      desde: 'dma-de-red',
      hacia: 'enlace',
      explicacion: 'Todo lo que lee y escribe en la memoria pasa por él.',
    },
    {
      tipo: 'alimenta',
      desde: 'dma-de-red',
      hacia: 'bufer',
      explicacion: 'Escribe en él los bytes del paquete sin que pasen por ningún registro del procesador.',
      cita: ostep('§36.5, p. 7'),
    },
    {
      tipo: 'traduce',
      desde: 'iommu',
      hacia: 'dma-de-red',
      explicacion: 'Cambia cada dirección de bus que usa la tarjeta por la física que le corresponde.',
      cita: guiaDeDma('«CPU and DMA addresses»'),
    },
    {
      tipo: 'traduce',
      desde: 'iommu',
      hacia: 'dma-de-gpu',
      explicacion:
        'Hace lo mismo con la gráfica, con otra tabla. Cada dispositivo ve sus propias direcciones.',
      cita: guiaDeDma('«CPU and DMA addresses»'),
    },
    {
      tipo: 'protege',
      desde: 'iommu',
      hacia: 'memoria',
      explicacion:
        'Una dirección de bus que no está en la tabla no llega a ninguna parte, y el sistema se entera.',
    },
    {
      tipo: 'espera',
      desde: 'nucleo',
      hacia: 'aviso',
      explicacion: 'Hasta que llega, el búfer es del dispositivo. Mientras tanto ejecuta otra cosa.',
      cita: ostep('§36.5, p. 7'),
    },
    {
      tipo: 'precede',
      desde: 'dma-de-red',
      hacia: 'aviso',
      explicacion: 'Se avisa cuando el último byte y la marca de la ficha ya están en la memoria.',
    },
    {
      tipo: 'compite',
      desde: 'dma-de-red',
      hacia: 'nucleo',
      explicacion:
        'Los dos quieren el mismo ancho de banda de la memoria. Lo que gasta uno le falta al otro.',
      cita: drepper('§2.3, p. 13'),
    },
    {
      tipo: 'invalida',
      desde: 'dma-de-red',
      hacia: 'cache-compartida',
      explicacion:
        'En los PC lo hace el propio hardware cuando el dispositivo escribe en una línea que estaba en una caché. En otras máquinas tiene que pedirlo el controlador.',
      cita: ldd3('cap. 15, pp. 445-446'),
    },
    {
      tipo: 'necesita',
      desde: 'enlace',
      hacia: 'carril',
      explicacion: 'Lo que da es la suma de lo que dan sus carriles.',
    },
    {
      tipo: 'necesita',
      desde: 'enlace',
      hacia: 'salida-pcie',
      explicacion: 'Es uno de sus dos extremos. El otro está en la tarjeta.',
    },
    {
      tipo: 'alimenta',
      desde: 'salida-pcie',
      hacia: 'red-del-chip',
      explicacion:
        'Mete en el chip las peticiones de los dispositivos, que siguen por donde las de los núcleos.',
    },
    {
      tipo: 'necesita',
      desde: 'dma-de-gpu',
      hacia: 'enlace',
      explicacion: 'Trae por él cada byte. Con el enlace a su máximo, no hay motor de copia que lo mejore.',
    },
    {
      tipo: 'alimenta',
      desde: 'bufer',
      hacia: 'dma-de-gpu',
      explicacion: 'Le da los bytes, si está fijado. Si no lo está, antes hay que copiarlo a otro que sí.',
      cita: consejosDeCuda('§10.1.1, p. 32'),
    },
    {
      tipo: 'alimenta',
      desde: 'dma-de-gpu',
      hacia: 'memoria-de-gpu',
      explicacion: 'Deja allí los datos. A partir de ese momento hay dos copias, y solo una se actualiza.',
    },
    {
      tipo: 'copia',
      desde: 'memoria-de-gpu',
      hacia: 'bufer',
      explicacion: 'Si el programa cambia el original después, la gráfica sigue con lo que tenía.',
    },
    {
      tipo: 'necesita',
      desde: 'calculo-de-gpu',
      hacia: 'memoria-de-gpu',
      explicacion: 'Lee de ella a cientos de gigabytes por segundo. Por el enlace pasaría hambre.',
      cita: consejosDeCuda('§10.1, p. 31'),
    },
    {
      tipo: 'necesita',
      desde: 'otro-procesador',
      hacia: 'conexion-entre-zocalos',
      explicacion:
        'Es su única manera de llegar a la memoria de este lado, y la nuestra de llegar a la suya.',
    },
    {
      tipo: 'necesita',
      desde: 'memoria-lejana',
      hacia: 'otro-procesador',
      explicacion: 'Cuelga de su controlador. Sin él no hay quien la lea.',
    },
    {
      tipo: 'espera',
      desde: 'nucleo',
      hacia: 'memoria-lejana',
      explicacion:
        'Al tiempo de la DRAM se le suman la ida y la vuelta por la conexión. A eso se le llama factor NUMA.',
      cita: drepper('§2, p. 4'),
    },
    {
      tipo: 'equivale',
      desde: 'memoria-lejana',
      hacia: 'memoria',
      explicacion: 'Para el programa son lo mismo. Las dos se leen con la misma instrucción.',
      cita: nodos('«What is NUMA?»'),
    },
  ],
  recorridos: [
    {
      id: 'copiar-con-el-nucleo',
      titulo: 'Un núcleo copia una línea',
      pasos: [
        {
          pieza: 'nucleo',
          texto:
            'Quiere copiar 64 bytes. Pide los 32 primeros del origen, que es lo que le cabe en uno de sus registros.',
        },
        {
          pieza: 'controlador-de-memoria',
          texto:
            'No estaban en ninguna caché. De la memoria no sale menos de una línea, así que vienen los 64. Primer viaje.',
        },
        {
          pieza: 'caches-propias',
          texto:
            'La línea se queda en sus cachés, así que los otros 32 bytes ya están aquí y leerlos no costará casi nada.',
        },
        {
          pieza: 'nucleo',
          texto:
            'Escribe los 32 que ha leído en el destino, que tampoco está en ninguna caché. Con eso cambia media línea, y la otra media hay que conservarla, porque el núcleo no sabe si también se va a pisar.',
        },
        {
          pieza: 'controlador-de-memoria',
          texto: 'Para no perderla, trae la línea del destino entera. Segundo viaje.',
        },
        {
          pieza: 'caches-propias',
          texto:
            'Aquí se cambian los 32 primeros y, enseguida, los otros 32. De lo que se ha ido a buscar no queda nada.',
        },
        {
          pieza: 'memoria',
          texto:
            'Más tarde, cuando haga falta el sitio, la línea cambiada baja a la memoria. Tercer viaje, para copiar 64 bytes.',
        },
      ],
    },
    {
      id: 'copiar-sin-cache',
      titulo: 'La misma copia, sin pasar por las cachés',
      pasos: [
        { pieza: 'caches-propias', texto: 'La línea del origen se lee como antes. Un viaje.' },
        {
          pieza: 'bufer-de-escritura',
          texto:
            'Los 32 primeros bytes no van a la caché. Se quedan en uno de estos huecos, que está a medio llenar.',
        },
        {
          pieza: 'bufer-de-escritura',
          texto: 'Llegan los otros 32. La línea está completa, y nadie ha ido a ver qué había antes.',
        },
        {
          pieza: 'controlador-de-memoria',
          texto: 'Sale entera hacia la memoria, y el hueco queda libre.',
        },
        {
          pieza: 'memoria',
          texto: 'Segundo viaje, y último. La línea está ya en la memoria, y en ninguna caché.',
        },
        {
          pieza: 'caches-propias',
          texto:
            'Si el programa la lee a continuación tiene que bajar a por ella, y el viaje que se había ahorrado lo gasta ahora.',
        },
      ],
    },
    {
      id: 'hueco-a-medias',
      titulo: 'Un hueco se queda a medias',
      pasos: [
        {
          pieza: 'bufer-de-escritura',
          texto: 'La copia era de 40 bytes y se ha acabado sin llenar el hueco.',
        },
        {
          pieza: 'memoria',
          texto:
            'A la memoria no ha llegado nada. El hueco espera a los 24 que faltan, y puede pasar bastante rato.',
        },
        {
          pieza: 'nucleo',
          texto: 'Por eso estas copias acaban en `sfence`, que obliga a vaciar los huecos.',
        },
        { pieza: 'memoria', texto: 'Los 40 bytes salen, aunque no llenen una línea.' },
      ],
    },
    {
      id: 'de-un-nucleo-a-otro',
      titulo: 'Un núcleo lee lo que acaba de escribir el de al lado',
      pasos: [
        {
          pieza: 'procesador',
          texto: 'Un núcleo escribe en una línea. La única copia buena está en sus cachés.',
        },
        {
          pieza: 'red-del-chip',
          texto:
            'El de al lado la necesita. La petición sale a la red, y por ella se averigua quién la tiene.',
        },
        {
          pieza: 'cache-compartida',
          texto: 'La línea sale de la caché del primero y cruza el chip. La memoria no se entera.',
        },
        {
          pieza: 'caches-propias',
          texto:
            'Llega en 24 nanosegundos, medidos en el ordenador del libro. Si ya hubiera estado aquí, habría sido uno.',
        },
      ],
    },
    {
      id: 'esperar-turno',
      titulo: 'Un núcleo y una tarjeta piden a la vez',
      pasos: [
        { pieza: 'nucleo', texto: 'Un núcleo pide una línea que no está en ninguna caché.' },
        {
          pieza: 'salida-pcie',
          texto: 'En ese momento la tarjeta de red está dejando un paquete, y entra por aquí.',
        },
        {
          pieza: 'controlador-de-memoria',
          texto:
            'Los dos llegan al mismo sitio, y el controlador no distingue a uno de otro. Esta vez ha pasado antes el de la red, y el núcleo espera.',
        },
        {
          pieza: 'nucleo',
          texto:
            'Su línea llega un poco más tarde. No estaba haciendo nada para la tarjeta, y aun así lo nota.',
        },
      ],
    },
    {
      id: 'leer-lejos',
      titulo: 'Leer la memoria del otro procesador',
      pasos: [
        {
          pieza: 'nucleo',
          texto: 'Lee una dirección con la instrucción de siempre. No está en ninguna caché de este lado.',
        },
        {
          pieza: 'red-del-chip',
          texto:
            'Por el número se sabe que esos bytes cuelgan del otro procesador, y la petición sale hacia allí.',
        },
        {
          pieza: 'conexion-entre-zocalos',
          texto: 'Cruza. De paso pregunta si alguna caché de allí tiene una copia más nueva.',
        },
        {
          pieza: 'otro-procesador',
          texto: 'Su controlador la atiende como si la hubiera pedido uno de sus núcleos.',
        },
        {
          pieza: 'memoria-lejana',
          texto: 'La memoria contesta. Es igual que la de este lado y tarda lo mismo.',
        },
        {
          pieza: 'nucleo',
          texto:
            'La línea vuelve por donde fue la petición. Si de cerca cuesta 100, así han sido 109 en el ordenador que midió AMD. Con dos conexiones por medio eran 130.',
        },
      ],
    },
    {
      id: 'el-hilo-se-muda',
      titulo: 'El hilo se muda y su memoria no',
      pasos: [
        {
          pieza: 'nucleo',
          texto: 'Un hilo corre en este núcleo. Linux le ha dado memoria de la de al lado.',
        },
        {
          pieza: 'otro-procesador',
          texto: 'Este procesador se llena de trabajo, y el sistema pasa el hilo a un núcleo del otro.',
        },
        {
          pieza: 'conexion-entre-zocalos',
          texto: 'La memoria se ha quedado donde estaba. Desde ahora cada línea que pide tiene que cruzar.',
        },
        {
          pieza: 'memoria-lejana',
          texto:
            'La que reserve a partir de aquí sí será de esta. La otra seguirá lejos, salvo que alguien la traslade página a página.',
        },
      ],
    },
    {
      id: 'a-que-ritmo-va',
      titulo: 'Lo que cabe por el enlace',
      pasos: [
        {
          pieza: 'enlace',
          texto: 'Nadie lo está usando, y para gastar menos ha bajado a 2,5 GT/s.',
        },
        {
          pieza: 'enlace',
          texto: 'Hay algo que mandar y sube a 16. Se encienden los cables de ida, y los de vuelta no.',
        },
        {
          pieza: 'carril',
          texto:
            'Por cada carril pasan 16\u202f000 millones de bits por segundo, que son 2 GB. Con los ocho salen 16, y quitando lo que el enlace añade por su cuenta quedan 15,75.',
        },
        {
          pieza: 'enlace',
          texto: 'Si solo hay cuatro conectados todo sigue funcionando, pero cabe la mitad.',
        },
      ],
    },
    {
      id: 'recibir-un-paquete',
      titulo: 'La tarjeta de red deja un paquete en la memoria',
      pasos: [
        {
          pieza: 'bufer',
          texto:
            'El controlador de la tarjeta, que es un programa del sistema, reserva un hueco para un paquete que todavía no ha llegado. Está vacío, y fijado para que nadie lo cambie de sitio.',
        },
        {
          pieza: 'anillo',
          texto:
            'Escribe en una ficha dónde está y cuánto cabe y, después de una barrera, la marca como lista.',
        },
        {
          pieza: 'registros-de-red',
          texto:
            'Toca el timbre, que es escribir en un registro de la tarjeta el número de la última ficha buena.',
        },
        {
          pieza: 'dma-de-red',
          texto:
            'El núcleo ya está con otra cosa cuando llega un paquete de 512 bytes, ocho líneas. El motor lee la ficha y sabe dónde dejarlo.',
        },
        {
          pieza: 'iommu',
          texto:
            'En la ficha pone la página 7, que solo significa algo para la tarjeta. Aquí se mira en la tabla y sale la 49, la de verdad.',
        },
        {
          pieza: 'bufer',
          texto: 'Las ocho líneas van cayendo en el búfer. Ninguna ha pasado por un núcleo.',
        },
        { pieza: 'aviso', texto: 'La tarjeta marca la ficha como usada y avisa.' },
        {
          pieza: 'nucleo',
          texto:
            'El núcleo deja lo que hacía, recupera el búfer y lo lee. Es la primera vez que esos bytes pasan por él.',
        },
      ],
    },
    {
      id: 'mandar-un-paquete',
      titulo: 'La tarjeta de red se lleva un paquete de la memoria',
      pasos: [
        {
          pieza: 'bufer',
          texto:
            'Un programa quiere mandar 512 bytes. Un núcleo los deja en el búfer, y ya no va a tocarlos más.',
        },
        {
          pieza: 'anillo',
          texto: 'Escribe en una ficha dónde empiezan y cuántos son, y la marca como lista.',
        },
        { pieza: 'registros-de-red', texto: 'Toca el timbre. Lo que queda no es cosa suya.' },
        {
          pieza: 'dma-de-red',
          texto:
            'El motor lee la ficha y va a buscar los bytes. Hacen el camino al revés que cuando llega un paquete.',
        },
        {
          pieza: 'tarjeta-de-red',
          texto: 'Salen por el cable. En el búfer siguen estando, porque leer no gasta nada.',
        },
        {
          pieza: 'aviso',
          texto:
            'La tarjeta avisa de que ya los ha leído. Hasta ahora el programa no podía escribir otra cosa en el búfer.',
        },
      ],
    },
    {
      id: 'leer-antes',
      titulo: 'Leer el búfer antes del aviso',
      pasos: [
        { pieza: 'bufer', texto: 'En este búfer hubo otro paquete. Ya se usó, y sus bytes siguen ahí.' },
        { pieza: 'bufer', texto: 'Está llegando uno nuevo. De sus ocho líneas han caído tres.' },
        {
          pieza: 'nucleo',
          texto:
            'Un programa con prisa lo lee sin esperar. Se lleva tres líneas del paquete nuevo y cinco del viejo, pegadas.',
        },
        {
          pieza: 'bufer',
          texto: 'Caen las otras cinco. El programa ya se ha ido con la mezcla, y nada le ha avisado.',
        },
        { pieza: 'aviso', texto: 'El aviso llega ahora. Era lo que había que esperar.' },
      ],
    },
    {
      id: 'sin-fichas',
      titulo: 'Llegan más paquetes que fichas hay',
      pasos: [
        { pieza: 'anillo', texto: 'Hay ocho fichas listas, cada una con su búfer.' },
        {
          pieza: 'dma-de-red',
          texto:
            'Llegan ocho paquetes seguidos y el núcleo está con otra cosa. Cada paquete gasta una ficha.',
        },
        {
          pieza: 'tarjeta-de-red',
          texto:
            'Llega el noveno. No queda ficha que diga dónde dejarlo, y se queda en la tarjeta, que tiene un poco de memoria suya.',
        },
        {
          pieza: 'tarjeta-de-red',
          texto: 'Ahí cabe poco. Como el núcleo no vuelve a tiempo, el paquete se pierde.',
        },
        {
          pieza: 'nucleo',
          texto: 'El núcleo lee por fin tres paquetes, y sus fichas vuelven a estar listas.',
        },
        { pieza: 'dma-de-red', texto: 'El siguiente que llega ya tiene dónde caer.' },
      ],
    },
    {
      id: 'un-aviso-para-ocho',
      titulo: 'Un aviso para muchos paquetes',
      pasos: [
        {
          pieza: 'aviso',
          texto:
            'Con un aviso por paquete, el núcleo suelta cada vez lo que tiene entre manos. Por un cable de 1 Gbit/s llegan unos 80\u202f000 paquetes de 1500 bytes por segundo, uno cada 12 microsegundos.',
        },
        {
          pieza: 'aviso',
          texto: 'Así que le dice a la tarjeta que se calle, y sigue con lo suyo.',
        },
        { pieza: 'anillo', texto: 'Los paquetes siguen cayendo y no molestan a nadie.' },
        { pieza: 'nucleo', texto: 'De vez en cuando mira él el anillo y los recoge todos seguidos.' },
      ],
    },
    {
      id: 'la-marca-se-adelanta',
      titulo: 'La marca llega antes que la dirección',
      pasos: [
        {
          pieza: 'anillo',
          texto:
            'El núcleo reutiliza una ficha, que todavía lleva la dirección de la última vez. Escribe la nueva y luego la marca de lista, en ese orden.',
        },
        {
          pieza: 'anillo',
          texto:
            'A la memoria pueden llegar al revés. La marca ya se ve, y la dirección sigue siendo la vieja.',
        },
        { pieza: 'dma-de-red', texto: 'La tarjeta ve la marca y se fía de lo que hay escrito.' },
        {
          pieza: 'memoria',
          texto: 'Si nadie lo para, el paquete cae en una página que ya es de otro.',
        },
        {
          pieza: 'anillo',
          texto:
            'Con una barrera entre las dos escrituras, la marca no puede llegar antes. Cuando se ve, la dirección ya es la buena.',
        },
      ],
    },
    {
      id: 'dato-solo-en-la-cache',
      titulo: 'La tarjeta manda un dato viejo',
      pasos: [
        {
          pieza: 'caches-propias',
          texto:
            'En una placa sin ayuda del hardware, un programa suma del 1 al 8 y guarda el total. El 36 está en la caché. En la memoria sigue el 0 de antes.',
        },
        {
          pieza: 'dma-de-red',
          texto: 'Le pide a la tarjeta que lo mande. Ella lee la memoria y se lleva el 0.',
        },
        {
          pieza: 'bufer',
          texto: 'Faltaba un paso. Antes de dar el encargo hay que bajar la línea a la memoria.',
        },
        { pieza: 'dma-de-red', texto: 'Ahora lo que sale es el 36.' },
      ],
    },
    {
      id: 'copia-vieja',
      titulo: 'El programa lee el paquete anterior',
      pasos: [
        {
          pieza: 'caches-propias',
          texto:
            'En la misma placa, el núcleo leyó este búfer la última vez que se usó. En su caché queda una copia.',
        },
        {
          pieza: 'bufer',
          texto: 'La tarjeta deja en la memoria un paquete nuevo. Nadie se lo ha dicho a la caché.',
        },
        {
          pieza: 'nucleo',
          texto:
            'El programa lee el búfer. La caché tiene esas direcciones y contesta enseguida, con lo viejo.',
        },
        { pieza: 'caches-propias', texto: 'Antes de leer había que tirar esa copia.' },
        {
          pieza: 'nucleo',
          texto: 'Sin ella, la lectura baja hasta la memoria y encuentra el paquete nuevo.',
        },
      ],
    },
    {
      id: 'linea-compartida',
      titulo: 'Un búfer y un contador en la misma línea',
      pasos: [
        {
          pieza: 'bufer',
          texto:
            'También en esa placa. El búfer acaba a mitad de una línea, y en los 16 bytes que sobran el programa lleva una cuenta. Va por 4.',
        },
        {
          pieza: 'caches-propias',
          texto: 'El núcleo le suma uno. Para eso se ha traído la línea entera, con los 48 bytes del búfer.',
        },
        {
          pieza: 'bufer',
          texto: 'La tarjeta deja en la memoria esos 48 bytes. La caché no se entera.',
        },
        {
          pieza: 'bufer',
          texto:
            'Más tarde la línea baja de la caché, entera. La cuenta queda bien, y encima del paquete ha caído lo que había antes.',
        },
      ],
    },
    {
      id: 'no-le-llega',
      titulo: 'Una tarjeta que no llega hasta el búfer',
      pasos: [
        {
          pieza: 'bufer',
          texto:
            'El búfer ha tocado por encima de los 4 GiB. Esta tarjeta escribe las direcciones con 32 bits, y no llega tan arriba. El ordenador no traduce.',
        },
        {
          pieza: 'memoria',
          texto: 'El sistema le da otro hueco más abajo, y el paquete cae ahí.',
        },
        {
          pieza: 'nucleo',
          texto: 'Después, un núcleo lo copia a su sitio. El trabajo que se iba a ahorrar lo hace ahora.',
        },
        { pieza: 'bufer', texto: 'Ya está donde lo esperaba el programa, con una copia de más.' },
        {
          pieza: 'iommu',
          texto:
            'Si alguien traduce, sobra todo esto. La tarjeta escribe un número que le cabe, y aquí se cambia por el de la página de arriba.',
        },
      ],
    },
    {
      id: 'direccion-equivocada',
      titulo: 'Una tarjeta escribe donde no debe',
      pasos: [
        {
          pieza: 'anillo',
          texto:
            'Un búfer se ha devuelto, y su página es ya de otro programa. Su fila se ha borrado de la tabla. Por un error, su dirección sigue en la ficha.',
        },
        {
          pieza: 'dma-de-red',
          texto: 'La tarjeta no tiene manera de saberlo. Llega un paquete y va a dejarlo donde le han dicho.',
        },
        {
          pieza: 'iommu',
          texto: 'Esa dirección ya no lleva a ninguna parte. La escritura se queda delante del arco.',
        },
        {
          pieza: 'nucleo',
          texto:
            'La página está como estaba, y el sistema apunta que la tarjeta ha pedido algo que no era suyo.',
        },
      ],
    },
    {
      id: 'sin-iommu',
      titulo: 'El mismo error, sin nadie que mire',
      pasos: [
        {
          pieza: 'iommu',
          texto:
            'Sin traducción no hay tabla que mirar. La dirección que escribe la tarjeta es la de la memoria.',
        },
        {
          pieza: 'dma-de-red',
          texto: 'La ficha lleva la dirección de un búfer que ya se devolvió, y llega un paquete.',
        },
        {
          pieza: 'memoria',
          texto: 'Cae encima de la página de otro programa. No ha saltado ningún error.',
        },
        {
          pieza: 'nucleo',
          texto:
            'Cuando ese programa lea su página encontrará trozos de un paquete. El fallo sale ahí, lejos de quien lo cometió.',
        },
      ],
    },
    {
      id: 'llevar-a-la-gpu',
      titulo: 'Llevar a la gráfica lo que hay en memoria corriente',
      pasos: [
        {
          pieza: 'bufer',
          texto:
            'Los datos están en memoria de la que da `malloc`. El sistema puede cambiarla de sitio cuando quiera, y una tarjeta no puede leer algo que se mueve.',
        },
        {
          pieza: 'nucleo',
          texto: 'Así que un núcleo los va copiando a otra parte. Es aquí donde trabaja.',
        },
        {
          pieza: 'memoria',
          texto:
            'La otra parte es un búfer del controlador de la gráfica, que está fijado. El núcleo ha acabado con esta línea.',
        },
        {
          pieza: 'dma-de-gpu',
          texto: 'El motor de copia va a buscarla ahí sin que le ayude nadie.',
        },
        {
          pieza: 'enlace',
          texto:
            'La línea cruza, repartida entre los ocho carriles. Podrían llevar casi el triple, pero las líneas les llegan al ritmo al que copia el núcleo.',
        },
        {
          pieza: 'memoria-de-gpu',
          texto:
            'Y se queda en la memoria de la gráfica. Medio gigabyte tarda así 102 milisegundos, y el núcleo ha trabajado 92.',
        },
        {
          pieza: 'calculo-de-gpu',
          texto: 'Las unidades de cálculo ya pueden leerla, a la velocidad de su propia memoria.',
        },
      ],
    },
    {
      id: 'desde-memoria-fijada',
      titulo: 'Lo mismo, desde memoria fijada',
      pasos: [
        {
          pieza: 'bufer',
          texto: 'El mismo medio gigabyte, en un búfer que el programa pidió fijado. No se va a mover.',
        },
        {
          pieza: 'nucleo',
          texto:
            'El núcleo escribe el encargo, de dónde a dónde y cuántos bytes. Son 0,11 milisegundos, y ha terminado.',
        },
        {
          pieza: 'dma-de-gpu',
          texto: 'El motor de copia lee directamente del búfer. El núcleo está con otra cosa.',
        },
        { pieza: 'enlace', texto: 'Cruza a 13,3 GB/s, cerca de los 15,75 que caben.' },
        { pieza: 'memoria-de-gpu', texto: 'Son 40 milisegundos en vez de 102.' },
      ],
    },
    {
      id: 'solapar',
      titulo: 'Traer un lote mientras se calcula otro',
      pasos: [
        {
          pieza: 'dma-de-gpu',
          texto: 'Hay tres lotes. En el primer turno el motor trae el 1 y las unidades esperan.',
        },
        {
          pieza: 'calculo-de-gpu',
          texto: 'En el segundo calculan con él, y mientras tanto el motor trae el 2.',
        },
        { pieza: 'calculo-de-gpu', texto: 'En el tercero calculan con el 2 y llega el 3.' },
        {
          pieza: 'calculo-de-gpu',
          texto: 'En el cuarto acaban. De uno en uno, traer y calcular habrían sido seis turnos.',
        },
      ],
    },
  ],
};

export default lamina;
