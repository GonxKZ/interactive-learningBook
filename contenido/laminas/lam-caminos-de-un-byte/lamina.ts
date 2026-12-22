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
  metros: 0.1,
  omite: [
    'El ordenador en el que se han hecho las medidas del capítulo tiene un solo zócalo. El segundo se dibuja para explicar qué es NUMA.',
    'De los núcleos de cada procesador se dibujan cuatro. El del libro tiene ocho.',
    'La red que une los núcleos dentro del chip se dibuja como un anillo. Cada fabricante la hace a su manera, y no siempre lo publica.',
    'Las distancias no guardan proporción. Un procesador mide un par de centímetros y la placa, más de veinte.',
    'Faltan el disco, el puente que reúne los dispositivos lentos y la alimentación.',
    'El búfer y el anillo de fichas se dibujan enormes. Dentro de la memoria no se verían.',
  ],
  fuentes: [
    drepper('§2 y figuras 2.1 a 2.3, pp. 3-4; §5.4, pp. 45-46; §6.1, p. 47'),
    guiaDeDma('«CPU and DMA addresses», «Types of DMA mappings» y «Using Streaming DMA mappings»'),
    ldd3('cap. 15, pp. 440-449'),
    ostep('§36.5, pp. 6-7'),
    nodos('«What is NUMA?»'),
    a100('pp. 17 y 53'),
    consejosDeCuda('§10.1, pp. 31-33'),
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
      termino: 'gpu',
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
      titulo: 'Un núcleo copia un búfer grande',
      pasos: [
        { pieza: 'nucleo', texto: 'Pide 32 bytes del origen. No están en ninguna caché.' },
        {
          pieza: 'controlador-de-memoria',
          texto: 'Trae la línea de 64 bytes del origen. Es el primer viaje, y el único que uno esperaba.',
        },
        {
          pieza: 'caches-propias',
          texto:
            'El núcleo escribe en el destino, que tampoco está. Antes de cambiarlo hay que traerlo entero. Segundo viaje, para leer unos bytes que se van a pisar.',
        },
        {
          pieza: 'cache-compartida',
          texto:
            'La línea cambiada baja de caché en caché hasta que no cabe y hay que devolverla a la memoria. Tercer viaje.',
        },
        {
          pieza: 'bufer-de-escritura',
          texto:
            'Con escrituras no temporales, los 64 bytes se juntan aquí y salen de una vez. El segundo viaje no hace falta.',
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
            'El controlador reserva un hueco y pide una dirección de bus para él. Desde ese momento es de la tarjeta.',
        },
        {
          pieza: 'anillo',
          texto:
            'Escribe esa dirección y el tamaño en una ficha y, después de una barrera, la marca como lista.',
        },
        {
          pieza: 'registros-de-red',
          texto: 'Llama al timbre con el número de la ficha y se va a hacer otra cosa.',
        },
        {
          pieza: 'dma-de-red',
          texto:
            'Llega un paquete por el cable. La tarjeta lee la ficha y empieza a escribir en la dirección que pone.',
        },
        {
          pieza: 'iommu',
          texto:
            'Busca esa dirección en la tabla de la tarjeta de red y la cambia por la física. Si no estuviera, no pasaría.',
        },
        {
          pieza: 'cache-compartida',
          texto:
            'Si alguna caché tenía una copia de esas líneas, deja de valer. Lo bueno está ya en la memoria.',
        },
        { pieza: 'aviso', texto: 'La tarjeta marca la ficha como terminada y avisa.' },
        {
          pieza: 'nucleo',
          texto:
            'El controlador recupera el búfer y lo lee. Es la primera vez que esos bytes pasan por el procesador.',
        },
      ],
    },
    {
      id: 'llevar-a-la-gpu',
      titulo: 'Llevar datos a la tarjeta gráfica',
      pasos: [
        {
          pieza: 'bufer',
          texto: 'Los datos están en memoria corriente, la que da `malloc`. No está fijada.',
        },
        {
          pieza: 'nucleo',
          texto:
            'El controlador de la gráfica los copia a trozos a un búfer propio, que sí lo está. Trabaja un núcleo.',
        },
        {
          pieza: 'dma-de-gpu',
          texto:
            'El motor de copia lee cada trozo por DMA. Si los datos hubieran nacido en memoria fijada, se empezaría aquí.',
        },
        {
          pieza: 'enlace',
          texto:
            'Los bytes pasan repartidos entre los carriles. En esta parte del camino es donde menos caben.',
        },
        { pieza: 'memoria-de-gpu', texto: 'Se quedan en la memoria de la gráfica. Ahora hay dos copias.' },
        {
          pieza: 'calculo-de-gpu',
          texto:
            'Las unidades de cálculo empiezan. Mientras trabajan, el motor de copia puede ir trayendo el lote siguiente.',
        },
      ],
    },
    {
      id: 'leer-lejos',
      titulo: 'Leer la memoria del otro procesador',
      pasos: [
        {
          pieza: 'nucleo',
          texto: 'Lee una dirección como cualquier otra. No está en ninguna caché de este lado.',
        },
        { pieza: 'red-del-chip', texto: 'La dirección dice que esos bytes cuelgan del otro procesador.' },
        {
          pieza: 'conexion-entre-zocalos',
          texto: 'La petición cruza. De paso pregunta si alguna caché de allí tiene una copia más nueva.',
        },
        {
          pieza: 'otro-procesador',
          texto: 'Su controlador hace la lectura como si la hubiera pedido uno de sus núcleos.',
        },
        { pieza: 'memoria-lejana', texto: 'La DRAM tarda lo mismo que la de este lado.' },
        {
          pieza: 'nucleo',
          texto: 'La línea vuelve por donde fue la petición. Lo que ha costado de más es ese viaje.',
        },
      ],
    },
    {
      id: 'direccion-equivocada',
      titulo: 'Una tarjeta escribe donde no debe',
      pasos: [
        {
          pieza: 'anillo',
          texto: 'Un error del controlador deja en la ficha la dirección de un búfer que ya había devuelto.',
        },
        {
          pieza: 'dma-de-red',
          texto: 'La tarjeta no tiene manera de saberlo. Escribe el paquete donde le han dicho.',
        },
        {
          pieza: 'iommu',
          texto:
            'La dirección ya no está en su tabla. La escritura se queda aquí y el sistema apunta el fallo. Si la acaban de retirar, puede que todavía pase.',
        },
        {
          pieza: 'memoria',
          texto:
            'Sin IOMMU, el paquete habría caído encima de lo que hubiera ahora en esa página, que puede ser de cualquier programa.',
        },
      ],
    },
  ],
};

export default lamina;
