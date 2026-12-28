import type { Lamina } from '#dominio/anatomia/lamina.ts';

const salp = (lugar: string) => ({ recurso: 'kim-mutlu-2012-salp-dram', lugar });
const rowhammer = (lugar: string) => ({ recurso: 'kim-mutlu-2014-rowhammer', lugar });
const drepper = (lugar: string) => ({ recurso: 'drepper-2007-memory', lugar });
const latencia = (lugar: string) => ({ recurso: 'chang-mutlu-2016-dram-latency', lugar });
const clase = (lugar: string) => ({ recurso: 'mutlu-eth-2022-lec22-dram', lugar });

/** Lo que da el fabricante de este módulo y ningún documento de la biblioteca repite. */
const SEGUN_MICRON = 'según la hoja de datos de Micron para la velocidad DDR3-1600';

const lamina: Lamina = {
  id: 'lam-organizacion-de-la-dram',
  titulo: 'Un módulo de memoria, hasta el condensador',
  pregunta: '¿Dónde está guardado un bit de la memoria principal, y qué hay que mover para leerlo?',
  metros: 0.133,
  omite: [
    'El módulo es DDR3 de 2 GiB, como los que se estudiaron en el artículo de RowHammer de 2014. Los de hoy son DDR4 o DDR5, con más capacidad y otros tiempos.',
    'Dibuja por dentro un solo chip, un solo banco y un solo subarray. Los demás son iguales y, dentro del mismo rango, los ocho chips hacen lo mismo a la vez.',
    'El reparto de la dirección entre fila, banco y columna es un ejemplo. Cada controlador tiene el suyo, e Intel no publica el de los procesadores que cita el artículo de RowHammer.',
    'No dibuja las filas y columnas de repuesto con las que el fabricante sustituye las que salen defectuosas.',
    'La desviación de la línea de bit al leer se dibuja mucho mayor de lo que es, porque a su tamaño no se vería.',
  ],
  fuentes: [
    salp('§2, pp. 2-4, figuras 1 a 6 y tabla 1'),
    rowhammer('§2, pp. 2-3, figura 2'),
    drepper('§2.1.2 a §2.2.3, pp. 5-10; §3.5.2, pp. 34-35'),
    latencia('§2, pp. 3-4'),
    clase('diapositivas 98 a 124'),
  ],
  piezas: [
    {
      id: 'linea-de-cache',
      padre: null,
      nombre: 'Línea de caché pedida',
      ingles: 'cache line',
      categoria: 'implementacion',
      queEs: 'Los 64 bytes que el procesador pide a la memoria cuando no los encuentra en ninguna caché.',
      porQue:
        'Abrir una fila cuesta mucho y leer de ella cuesta poco. Pedir 64 bytes seguidos reparte ese gasto entre todos.',
      detalle: [
        'Los 64 bytes no están juntos en ningún chip. Cada uno de los ocho guarda 8 bytes, uno de cada ocho de la línea.',
      ],
      cifras: [
        { nombre: 'Tamaño', valor: '64 bytes', categoria: 'implementacion', cita: latencia('§2.3, p. 4') },
        {
          nombre: 'Viajes por el bus',
          valor: '8, de 64 bits cada uno',
          categoria: 'implementacion',
          cita: latencia('§2.3, p. 4'),
        },
      ],
    },
    {
      id: 'direccion',
      padre: null,
      nombre: 'Dirección física',
      ingles: 'physical address',
      categoria: 'ilustracion',
      queEs: 'El número del byte que se busca, entre los 2 GiB del módulo: 31 bits.',
      porQue:
        'El controlador la parte en trozos. Unos eligen banco, otros fila y otros columna, y cada trozo viaja en un momento distinto.',
      cifras: [
        {
          nombre: 'Bits',
          valor: '31',
          categoria: 'implementacion',
          matiz: '15 de fila, 3 de banco, 10 de columna y 3 para el byte dentro de los 64 bits del bus',
          cita: rowhammer('§2.1 y figura 2, p. 2'),
        },
      ],
    },
    {
      id: 'direccion/fila',
      padre: 'direccion',
      nombre: 'Bits de fila',
      ingles: 'row address',
      categoria: 'ilustracion',
      queEs: '15 bits que eligen una de las 32 768 filas de un banco.',
      porQue: 'Viajan primero, con la orden de abrir.',
    },
    {
      id: 'direccion/banco',
      padre: 'direccion',
      nombre: 'Bits de banco',
      ingles: 'bank address',
      categoria: 'ilustracion',
      queEs: '3 bits que eligen uno de los 8 bancos.',
      porQue:
        'Si cambian de una petición a la siguiente, las dos caen en bancos distintos y se atienden solapadas.',
      detalle: [
        'AMD publica qué bits de la dirección usa para elegir banco. Intel no lo hacía en 2014, y los autores de RowHammer averiguaron una parte probando.',
      ],
      cita: rowhammer('§4, p. 3, nota 4'),
    },
    {
      id: 'direccion/columna',
      padre: 'direccion',
      nombre: 'Bits de columna',
      ingles: 'column address',
      categoria: 'ilustracion',
      queEs:
        '10 bits que eligen dentro de la fila abierta. Los 7 altos eligen una de sus 128 líneas de caché; los 3 bajos, por cuál de los ocho viajes empezar.',
      porQue: 'Viajan después, por las mismas patas que los de fila. Así el chip necesita la mitad de patas.',
      cita: drepper('§2.1.3, p. 7'),
    },
    {
      id: 'controlador',
      padre: null,
      nombre: 'Controlador de memoria',
      ingles: 'memory controller',
      categoria: 'implementacion',
      queEs:
        'La parte del procesador que recibe las peticiones de las cachés y las convierte en órdenes para los chips.',
      porQue:
        'El módulo no decide nada. Alguien tiene que saber qué fila hay abierta en cada banco, cuánto falta para poder tocarla y cuándo toca refrescar.',
      sinElla:
        'Nadie abre filas y nadie refresca. Antes de un cuarto de segundo ya habría filas con datos perdidos.',
      detalle: [
        'Habla con cuatro órdenes: abrir una fila (*ACTIVATE*), leer o escribir una columna (*READ*, *WRITE*), cerrar (*PRECHARGE*) y refrescar (*REFRESH*).',
        'Puede dejar una fila abierta por si la siguiente petición cae en ella, o cerrarla enseguida para que el banco esté listo. Ninguna de las dos apuestas gana siempre.',
      ],
      cita: rowhammer('§2.3 y tabla 1, pp. 2-3'),
    },
    {
      id: 'canal',
      padre: null,
      nombre: 'Canal',
      ingles: 'channel',
      categoria: 'implementacion',
      termino: 'canal-de-memoria',
      queEs: 'Los cables que unen el controlador con uno o más módulos.',
      porQue:
        'Todos los bancos que cuelgan de un canal comparten sus cables y se turnan para usarlos. Dos canales no se estorban.',
      sinElla: 'El controlador y el módulo no tienen por dónde hablar.',
      cita: salp('§2, p. 2'),
    },
    {
      id: 'canal/ordenes',
      padre: 'canal',
      nombre: 'Cables de órdenes y direcciones',
      ingles: 'command and address bus',
      categoria: 'implementacion',
      queEs: 'Los cables por los que van las órdenes y, con cada una, el banco, la fila o la columna.',
      porQue: 'Todos los chips del rango reciben la misma orden a la vez.',
      sinElla: 'Los chips no saben qué fila abrir.',
      cita: rowhammer('§2.3, p. 2'),
    },
    {
      id: 'canal/datos',
      padre: 'canal',
      nombre: 'Cables de datos',
      ingles: 'data bus',
      categoria: 'implementacion',
      termino: 'ancho-de-banda',
      queEs: '64 cables, 8 por chip. Cada uno lleva un bit en cada viaje.',
      porQue:
        'Un chip con 64 patas de datos saldría caro. Se ponen ocho chips en fila, cada uno con 8, y entre todos llenan los 64.',
      sinElla: 'Los datos salen de los chips y no llegan a ninguna parte.',
      cifras: [
        { nombre: 'Ancho', valor: '64 bits', categoria: 'implementacion', cita: latencia('§2.1, p. 3') },
        {
          nombre: 'Viajes por segundo',
          valor: '1600 millones',
          categoria: 'implementacion',
          matiz: 'en los módulos DDR3-1600',
          cita: rowhammer('tabla 3, p. 5'),
        },
        {
          nombre: 'Ancho de banda',
          valor: '12,8 GB/s',
          categoria: 'implementacion',
          matiz: '1600 millones de viajes de 8 bytes; es el máximo, con el bus siempre ocupado',
        },
      ],
    },
    {
      id: 'modulo',
      padre: null,
      nombre: 'Módulo',
      ingles: 'DIMM',
      categoria: 'implementacion',
      queEs: 'La placa que se pincha en el ordenador. Esta lleva ocho chips, todos en la misma cara.',
      porQue:
        'Un chip suelto guarda poco y tiene pocas patas de datos. La placa junta los que hacen falta y se puede cambiar.',
      cifras: [
        {
          nombre: 'Capacidad',
          valor: '2 GiB',
          categoria: 'implementacion',
          cita: rowhammer('figura 2, p. 2'),
        },
        {
          nombre: 'Celdas',
          valor: '17 179 869 184',
          categoria: 'implementacion',
          matiz: 'una por bit: 2³⁴',
        },
        {
          nombre: 'Medidas',
          valor: 'unos 133 × 30 mm',
          categoria: 'implementacion',
          matiz: 'según la hoja de datos del módulo MT8JTF25664AZ de Micron',
        },
      ],
      cita: rowhammer('§2.1, p. 2'),
    },
    {
      id: 'contacto',
      padre: 'modulo',
      nombre: 'Contacto',
      ingles: 'pin',
      categoria: 'implementacion',
      queEs: 'Una de las láminas doradas del borde. Al pinchar el módulo toca un cable de la placa.',
      porQue: 'Es la forma de unir y separar 240 cables con la mano.',
      familia: { cuantas: 240, seDistinguenPor: 'la señal que llevan: datos, órdenes, reloj o alimentación' },
      cifras: [
        {
          nombre: 'Contactos',
          valor: '240, 120 por cara',
          categoria: 'implementacion',
          matiz: 'según la hoja de datos del módulo MT8JTF25664AZ de Micron',
        },
      ],
    },
    {
      id: 'spd',
      padre: 'modulo',
      nombre: 'Ficha del módulo',
      ingles: 'serial presence detect, SPD',
      categoria: 'implementacion',
      queEs:
        'Una memoria permanente de 256 bytes en la que el módulo lleva escritos su tamaño y sus tiempos.',
      porQue:
        'Al arrancar, el controlador todavía no sabe qué hay pinchado. La BIOS lee esta ficha y le dice cuánto tiene que esperar tras cada orden.',
      sinElla: 'El controlador no sabría los tiempos del módulo.',
      cifras: [
        { nombre: 'Tamaño', valor: '256 bytes', categoria: 'implementacion', cita: salp('§5.4, p. 8') },
      ],
      cita: salp('§5.4, p. 8'),
    },
    {
      id: 'rango',
      padre: 'modulo',
      nombre: 'Rango',
      ingles: 'rank',
      categoria: 'implementacion',
      queEs: 'Los ocho chips que obedecen juntos la misma orden y llenan entre todos los 64 cables de datos.',
      porQue: 'Cada chip da 8 bits por viaje y el bus necesita 64.',
      detalle: [
        'Un módulo puede llevar más de un rango. Comparten los cables, y una señal aparte dice a cuál se le habla.',
      ],
      cifras: [
        {
          nombre: 'Filas',
          valor: '262 144',
          categoria: 'implementacion',
          matiz: '8 bancos de 32 768',
          cita: rowhammer('figura 2, p. 2'),
        },
      ],
      cita: latencia('§2.1, p. 3'),
    },
    {
      id: 'chip',
      padre: 'rango',
      nombre: 'Chip',
      ingles: 'DRAM chip',
      categoria: 'implementacion',
      termino: 'dram',
      queEs: 'Una pastilla de silicio con 2 147 483 648 celdas y 8 patas de datos.',
      porQue:
        'Con pocas patas el chip sale barato, y con muchas celdas también, porque el silicio se paga por superficie.',
      sinElla: 'A cada línea de caché le faltan 8 de sus 64 bytes.',
      familia: { cuantas: 8, seDistinguenPor: 'los 8 cables de datos que le tocan: el primero, del 0 al 7' },
      cifras: [
        {
          nombre: 'Capacidad',
          valor: '2 Gibit',
          categoria: 'implementacion',
          cita: rowhammer('tabla 3, p. 5'),
        },
        {
          nombre: 'Superficie del silicio',
          valor: '73 mm²',
          categoria: 'implementacion',
          matiz: 'en un chip de 2 Gbit fabricado en 55 nm',
          cita: salp('§6.1, p. 8'),
        },
        {
          nombre: 'Alimentación',
          valor: '1,5 V',
          categoria: 'implementacion',
          matiz: 'en DDR3',
          cita: salp('§6.2, p. 8'),
        },
      ],
      cita: latencia('§2.1, p. 3'),
    },
    {
      id: 'contador-de-refresco',
      padre: 'chip',
      nombre: 'Contador de refresco',
      ingles: 'refresh counter',
      categoria: 'implementacion',
      queEs: 'El número de la siguiente fila que toca refrescar.',
      porQue:
        'El controlador solo dice «refresca». Es el chip el que lleva la cuenta de por qué fila va y avanza solo.',
      sinElla: 'El controlador tendría que abrir él mismo las filas, una por una.',
      cita: drepper('§2.2.3, p. 10'),
    },
    {
      id: 'patas-de-datos',
      padre: 'chip',
      nombre: 'Patas de datos',
      ingles: 'DQ pins',
      categoria: 'implementacion',
      queEs: 'Las 8 salidas del chip hacia el bus.',
      porQue:
        'Dentro, el chip saca 64 bits de golpe. Por las patas salen en ocho viajes de 8 bits, mucho más seguidos de lo que la matriz podría darlos.',
      sinElla: 'El bit está leído y no puede salir del chip.',
      cifras: [
        {
          nombre: 'Patas',
          valor: '8',
          categoria: 'implementacion',
          cita: rowhammer('tabla 3, p. 5'),
        },
        {
          nombre: 'Bits leídos por orden',
          valor: '64',
          categoria: 'implementacion',
          matiz: 'ocho viajes de 8 bits',
          cita: latencia('§2.1 y §2.3, pp. 3-4'),
        },
      ],
    },
    {
      id: 'banco',
      padre: 'chip',
      nombre: 'Banco',
      ingles: 'bank',
      categoria: 'implementacion',
      termino: 'banco-de-memoria',
      queEs: 'Una matriz de 32 768 filas por 8192 columnas de celdas que trabaja por su cuenta.',
      porQue:
        'Mientras un banco abre una fila, los otros siete pueden estar haciendo otra cosa. Dos peticiones al mismo banco, en cambio, van una detrás de otra.',
      sinElla: 'Con una sola matriz, cada petición esperaría a que acabase la anterior.',
      familia: { cuantas: 8, seDistinguenPor: 'los 3 bits de banco de la dirección' },
      cifras: [
        {
          nombre: 'Filas',
          valor: '32 768',
          categoria: 'implementacion',
          cita: rowhammer('figura 2, p. 2'),
        },
        {
          nombre: 'Columnas de celdas',
          valor: '8192',
          categoria: 'implementacion',
          matiz: 'en cada chip; entre los ocho, 65 536',
          cita: salp('§2.3 y figura 5, p. 3-4'),
        },
        {
          nombre: 'Entre abrir una fila y abrir otra (tRC)',
          valor: '48,125 ns',
          categoria: 'implementacion',
          matiz:
            'en los módulos DDR3-1600 del estudio de RowHammer; el reloj va de 1,25 en 1,25 ns, así que el controlador espera 48,75',
          cita: rowhammer('tabla 3, p. 5'),
        },
      ],
      cita: salp('§2.1, p. 2'),
    },
    {
      id: 'registro-de-fila',
      padre: 'banco',
      nombre: 'Registro de fila',
      ingles: 'global row-address latch',
      categoria: 'implementacion',
      queEs: 'Guarda la dirección de la fila que se ha mandado abrir.',
      porQue:
        'La dirección pasa un instante por los cables, y la fila tiene que seguir abierta mucho más tiempo.',
      sinElla: 'La fila se cerraría en cuanto cambiase la dirección en los cables.',
      detalle: [
        'Hay uno por banco. Por eso solo puede haber una fila abierta en todo el banco, aunque cada subarray tenga sus propios amplificadores.',
      ],
      cita: salp('§2.3 y figura 6, p. 4'),
    },
    {
      id: 'descodificador-de-filas',
      padre: 'banco',
      nombre: 'Descodificador de filas',
      ingles: 'row decoder',
      categoria: 'implementacion',
      queEs: 'Recibe los 15 bits de fila y sube la tensión de una sola línea de palabra entre 32 768.',
      porQue: 'Hacen falta 32 768 señales y solo llegan 15 cables.',
      sinElla: 'No hay forma de elegir una fila.',
      cita: drepper('§2.1.3 y figura 2.7, p. 7'),
    },
    {
      id: 'descodificador-de-columnas',
      padre: 'banco',
      nombre: 'Selector de columna',
      ingles: 'column decoder',
      categoria: 'implementacion',
      queEs: 'De los 8192 bits de la fila abierta, deja pasar los 64 que se han pedido.',
      porQue: 'La fila sale entera y casi nunca se quiere entera.',
      sinElla: 'La fila está leída y no se puede sacar de ella un trozo.',
      cita: drepper('§2.1.3, p. 7'),
    },
    {
      id: 'bufer-global',
      padre: 'banco',
      nombre: 'Amplificadores de salida',
      ingles: 'global row-buffer',
      categoria: 'implementacion',
      queEs: 'Una segunda tanda de amplificadores, más estrecha, entre los subarrays y las patas de datos.',
      porQue:
        'Los amplificadores de cada subarray son débiles y los cables que cruzan el banco son largos. Sin refuerzo tardarían mucho.',
      sinElla: 'Leer una columna tardaría bastante más.',
      cita: salp('§2.3 y figura 6, p. 4, con la nota 5'),
    },
    {
      id: 'subarray',
      padre: 'banco',
      nombre: 'Subarray',
      ingles: 'subarray',
      categoria: 'implementacion',
      queEs: '512 filas del banco con sus propios amplificadores.',
      porQue:
        'Si un cable cruzase las 32 768 filas, sería tan largo que la carga de una celda apenas movería su tensión. Se corta en tramos de 512.',
      familia: { cuantas: 64, seDistinguenPor: 'los 6 bits altos de la dirección de fila' },
      detalle: [
        'El artículo de 2012 que propuso aprovecharlos, SALP, parte de que cada uno podría trabajar por su cuenta y casi nada se lo impide salvo el registro de fila y los cables que comparten.',
      ],
      cifras: [
        { nombre: 'Filas', valor: '512', categoria: 'implementacion', cita: salp('figura 1, p. 2') },
        { nombre: 'Por banco', valor: '64', categoria: 'implementacion', cita: salp('figura 1, p. 2') },
      ],
      cita: salp('§2.3, pp. 3-4'),
    },
    {
      id: 'tesela',
      padre: 'subarray',
      nombre: 'Tesela',
      ingles: 'tile, mat',
      categoria: 'implementacion',
      queEs: 'Un cuadro de 512 × 512 celdas. Dieciséis en fila forman un subarray.',
      porQue:
        'También la línea de palabra sería demasiado larga. En cada tesela hay unos transistores que la refuerzan.',
      familia: { cuantas: 16, seDistinguenPor: 'las 512 columnas que le tocan de las 8192' },
      cifras: [
        {
          nombre: 'Celdas',
          valor: '512 × 512',
          categoria: 'implementacion',
          matiz: 'el tamaño corriente, según el artículo',
          cita: salp('§2.3 y figura 5, pp. 3-4'),
        },
      ],
      cita: salp('§2.3 y figura 5, pp. 3-4'),
    },
    {
      id: 'fila',
      padre: 'subarray',
      nombre: 'Fila',
      ingles: 'row',
      categoria: 'implementacion',
      queEs: 'Las celdas que se abren juntas: 8192 en cada chip, 65 536 entre los ocho.',
      porQue:
        'Todas cuelgan de la misma línea de palabra. No se puede leer una celda sin tocar toda su fila.',
      familia: { cuantas: 512, seDistinguenPor: 'los 9 bits bajos de la dirección de fila' },
      cifras: [
        {
          nombre: 'Datos por fila',
          valor: '8 KiB',
          categoria: 'implementacion',
          matiz: 'entre los ocho chips; 1 KiB en cada uno',
          cita: rowhammer('§2.2, p. 2'),
        },
        {
          nombre: 'Líneas de caché por fila',
          valor: '128',
          categoria: 'implementacion',
          matiz: '8 KiB entre 64 bytes',
        },
      ],
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      id: 'linea-de-palabra',
      padre: 'fila',
      nombre: 'Línea de palabra',
      ingles: 'wordline',
      categoria: 'implementacion',
      queEs: 'El cable horizontal que recorre la fila y hace que todos sus transistores conduzcan o corten.',
      porQue: 'Un solo cable gobierna 8192 celdas, así que el descodificador solo tiene que elegir uno.',
      sinElla: 'Los transistores de la fila no conducen nunca y sus condensadores quedan aislados.',
      detalle: [
        'Para abrir la fila sube a una tensión mayor que la de alimentación. Así el transistor deja pasar la carga entera.',
        'Al subir y bajar una y otra vez molesta a las filas de al lado. De ahí sale RowHammer.',
      ],
      cita: salp('§2.1 y figura 4, p. 3'),
    },
    {
      id: 'celda',
      padre: 'fila',
      nombre: 'Celda',
      ingles: 'DRAM cell',
      categoria: 'implementacion',
      termino: 'celda-dram',
      abre: 'lam-celda-dram',
      queEs: 'Un transistor y un condensador. Guarda un bit.',
      porQue:
        'Es lo mínimo con lo que se puede guardar un bit y volver a encontrarlo. Una celda de SRAM lleva seis transistores y ocupa muchas veces más.',
      familia: { cuantas: 8192, seDistinguenPor: 'su columna' },
      cifras: [
        {
          nombre: 'Superficie que le toca',
          valor: '0,034 µm²',
          categoria: 'ilustracion',
          matiz:
            '73 mm² repartidos entre 2³¹ celdas, contando también lo que ocupan amplificadores y descodificadores: un cuadrado de 184 nm de lado',
          cita: salp('§6.1, p. 8'),
        },
      ],
      cita: drepper('§2.1.2 y figura 2.5, pp. 5-6'),
    },
    {
      id: 'transistor',
      padre: 'celda',
      nombre: 'Transistor de acceso',
      ingles: 'access transistor',
      categoria: 'implementacion',
      queEs: 'El interruptor que une el condensador con la línea de bit.',
      porQue: 'De cada línea de bit cuelgan 512 celdas y solo una puede hablar a la vez.',
      sinElla: 'Las 512 celdas de la columna mezclarían sus cargas.',
      detalle: ['Cuando corta, tampoco aísla del todo. Por él se escapa parte de la carga.'],
      cita: rowhammer('§2.2 y §2.4, pp. 2-3'),
    },
    {
      id: 'condensador',
      padre: 'celda',
      nombre: 'Condensador',
      ingles: 'capacitor',
      categoria: 'implementacion',
      queEs: 'Un depósito diminuto de carga. Lleno es un valor del bit; vacío, el otro.',
      porQue: 'Ocupa muy poco y se fabrica a miles de millones. A cambio, pierde la carga.',
      sinElla: 'No hay dónde guardar el bit.',
      detalle: [
        'En unas celdas lleno significa 1 y en otras significa 0. Lo decide el fabricante. En esta lámina, lleno es 1.',
        'Si pasa demasiado tiempo sin que nadie lo recargue, lleno y vacío dejan de distinguirse.',
      ],
      cifras: [
        {
          nombre: 'Electrones cuando está lleno',
          valor: 'unas decenas de miles',
          categoria: 'implementacion',
          cita: drepper('§2.1.2, p. 6'),
        },
        {
          nombre: 'Tiempo que tiene que aguantar',
          valor: '64 ms',
          categoria: 'norma',
          matiz: 'lo garantiza la especificación de DDR3',
          cita: rowhammer('§2.4, p. 3'),
        },
      ],
      cita: rowhammer('§2.2 y §6.4, pp. 2 y 9'),
    },
    {
      id: 'linea-de-bit',
      padre: 'subarray',
      nombre: 'Línea de bit',
      ingles: 'bitline',
      categoria: 'implementacion',
      queEs: 'El cable vertical que une las 512 celdas de una columna con su amplificador.',
      porQue: 'Por él sale la carga al leer y vuelve a entrar al reescribir.',
      sinElla: 'La carga del condensador no llega a ningún sitio.',
      familia: { cuantas: 8192, seDistinguenPor: 'la columna que recorren' },
      detalle: [
        'Es tan larga, comparada con el condensador, que al juntarse los dos su tensión apenas se mueve.',
      ],
      cifras: [
        {
          nombre: 'Tensión en reposo',
          valor: '0,75 V',
          categoria: 'implementacion',
          matiz: 'la mitad de los 1,5 V de alimentación',
          cita: salp('§2.1 y figura 4, p. 3'),
        },
      ],
      cita: salp('§2.1 y §2.3, pp. 2-3'),
    },
    {
      id: 'bufer-de-fila',
      padre: 'subarray',
      nombre: 'Búfer de fila',
      ingles: 'row buffer',
      categoria: 'implementacion',
      termino: 'bufer-de-fila',
      queEs: 'Los 8192 amplificadores del subarray, uno por columna. Guardan la fila mientras está abierta.',
      porQue:
        'Las celdas se han quedado a medias al leerlas. Alguien tiene que recordar lo que había, y ya que lo recuerda, las siguientes lecturas de esa fila salen de aquí.',
      sinElla: 'Leer una fila la borraría.',
      cifras: [
        {
          nombre: 'Leer de la fila abierta',
          valor: '13,75 ns',
          categoria: 'implementacion',
          matiz: `hasta el primer dato (CL), ${SEGUN_MICRON}`,
        },
        {
          nombre: 'Leer con el banco cerrado',
          valor: '27,5 ns',
          categoria: 'implementacion',
          matiz: `hasta el primer dato (tRCD + CL), ${SEGUN_MICRON}`,
        },
        {
          nombre: 'Leer con otra fila abierta',
          valor: '41,25 ns',
          categoria: 'implementacion',
          matiz: `hasta el primer dato (tRP + tRCD + CL), ${SEGUN_MICRON}`,
        },
      ],
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      id: 'amplificador',
      padre: 'bufer-de-fila',
      nombre: 'Amplificador de lectura',
      ingles: 'sense amplifier',
      categoria: 'implementacion',
      queEs:
        'Un circuito que nota si la línea de bit ha subido o bajado un poco respecto a la mitad, y la empuja hasta el final por ese lado.',
      porQue:
        'La carga de un condensador es demasiado pequeña para mover nada. Y al empujar la línea de bit, el condensador, que sigue unido a ella, se vuelve a llenar o a vaciar.',
      sinElla: 'La diferencia no se puede leer y el condensador se queda a medias.',
      familia: { cuantas: 8192, seDistinguenPor: 'la línea de bit que vigilan' },
      cita: salp('§2.1 y figura 4, p. 3'),
    },
    {
      id: 'precarga',
      padre: 'bufer-de-fila',
      nombre: 'Precarga',
      ingles: 'precharge',
      categoria: 'implementacion',
      queEs:
        'El circuito que deja las líneas de bit a la mitad de la tensión de alimentación antes de abrir otra fila.',
      porQue:
        'Para notar un empujón muy pequeño hay que partir de un punto conocido, justo entre el 0 y el 1.',
      sinElla: 'La línea de bit recordaría la fila anterior y el amplificador leería cualquier cosa.',
      cifras: [
        {
          nombre: 'Tiempo (tRP)',
          valor: '13,75 ns',
          categoria: 'implementacion',
          matiz: SEGUN_MICRON,
        },
      ],
      cita: salp('§2.1 y figura 4, p. 3'),
    },
    {
      id: 'fila-vecina',
      padre: 'subarray',
      nombre: 'Fila vecina',
      ingles: 'victim row',
      categoria: 'observacion',
      termino: 'rowhammer',
      queEs: 'La fila que está pegada a la que se abre. Nadie la ha pedido.',
      porQue:
        'Las líneas de palabra están tan juntas que mover la tensión de una altera a la de al lado, y sus celdas pierden carga más deprisa.',
      cifras: [
        {
          nombre: 'Aperturas hasta el primer error',
          valor: '139 000',
          categoria: 'observacion',
          matiz: 'el mínimo que se midió, con las filas refrescándose cada 64 ms',
          cita: rowhammer('§6.2, p. 7'),
        },
        {
          nombre: 'Módulos con errores',
          valor: '110 de 129',
          categoria: 'observacion',
          cita: rowhammer('resumen, p. 1'),
        },
      ],
      cita: rowhammer('§3 y §6.3, pp. 3 y 8-9'),
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'celda',
      hacia: 'transistor',
      explicacion: 'Sin él no se puede hablar con una celda y dejar en paz a las demás de su columna.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      tipo: 'necesita',
      desde: 'celda',
      hacia: 'condensador',
      explicacion: 'Es donde está el bit.',
      cita: drepper('§2.1.2, p. 5'),
    },
    {
      tipo: 'necesita',
      desde: 'condensador',
      hacia: 'controlador',
      explicacion: 'Pierde la carga solo. Alguien tiene que mandar que se rellene antes de 64 ms.',
      cita: rowhammer('§2.4, p. 3'),
    },
    {
      tipo: 'necesita',
      desde: 'linea-de-cache',
      hacia: 'canal/datos',
      explicacion: 'Es el único camino entre los chips y el procesador.',
      cita: salp('§2, p. 2'),
    },

    {
      tipo: 'describe',
      desde: 'direccion',
      hacia: 'linea-de-cache',
      explicacion: 'Dice en qué byte del módulo empieza lo que se pide.',
    },
    {
      tipo: 'controla',
      desde: 'controlador',
      hacia: 'canal/ordenes',
      explicacion: 'Pone las órdenes en los cables y respeta los tiempos entre una y otra.',
      cita: salp('§2.2 y tabla 1, p. 3'),
    },
    {
      tipo: 'transforma',
      desde: 'direccion',
      hacia: 'canal/ordenes',
      explicacion: 'La dirección sale partida en dos órdenes: primero banco y fila, después banco y columna.',
      cita: drepper('§2.1.3, p. 7'),
    },
    {
      tipo: 'apunta',
      desde: 'direccion/banco',
      hacia: 'banco',
      explicacion: 'Tres bits, ocho bancos.',
    },
    {
      tipo: 'apunta',
      desde: 'direccion/fila',
      hacia: 'fila',
      explicacion: 'Seis bits eligen el subarray y nueve la fila dentro de él.',
    },
    {
      tipo: 'apunta',
      desde: 'direccion/columna',
      hacia: 'descodificador-de-columnas',
      explicacion: 'Siete bits eligen 64 de los 8192 que tiene la fila abierta en cada chip.',
    },
    {
      tipo: 'alimenta',
      desde: 'canal/ordenes',
      hacia: 'registro-de-fila',
      explicacion: 'Con la orden de abrir llegan los 15 bits de fila, y aquí se quedan.',
      cita: salp('§2.3, p. 4'),
    },
    {
      tipo: 'alimenta',
      desde: 'spd',
      hacia: 'controlador',
      explicacion: 'Los tiempos del módulo, que la BIOS lee al arrancar.',
      cita: salp('§5.4, p. 8'),
    },
    {
      tipo: 'necesita',
      desde: 'controlador',
      hacia: 'spd',
      explicacion: 'Sin los tiempos no sabe cuánto esperar entre orden y orden.',
      cita: salp('§5.4, p. 8'),
    },
    {
      tipo: 'necesita',
      desde: 'rango',
      hacia: 'canal/ordenes',
      explicacion: 'Los ocho chips esperan la misma orden.',
      cita: latencia('§2.1, p. 3'),
    },
    {
      tipo: 'alimenta',
      desde: 'contacto',
      hacia: 'rango',
      explicacion: 'Todo lo que entra o sale del módulo pasa por uno de los 240 contactos.',
    },
    {
      tipo: 'alimenta',
      desde: 'registro-de-fila',
      hacia: 'descodificador-de-filas',
      explicacion: 'La dirección de fila, sostenida mientras la fila siga abierta.',
      cita: salp('§2.3 y figura 6, p. 4'),
    },
    {
      tipo: 'necesita',
      desde: 'descodificador-de-filas',
      hacia: 'registro-de-fila',
      explicacion: 'Si la dirección cambia, cambia la fila elegida.',
      cita: salp('§2.3 y figura 6, p. 4'),
    },
    {
      tipo: 'controla',
      desde: 'descodificador-de-filas',
      hacia: 'linea-de-palabra',
      explicacion: 'Sube la tensión de una y deja las demás a cero.',
      cita: salp('§2.1, p. 3'),
    },
    {
      tipo: 'necesita',
      desde: 'fila',
      hacia: 'descodificador-de-filas',
      explicacion: 'Una fila que nadie elige no se abre.',
    },
    {
      tipo: 'controla',
      desde: 'linea-de-palabra',
      hacia: 'transistor',
      explicacion: 'Con la tensión alta, el transistor conduce; a cero, corta.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      tipo: 'necesita',
      desde: 'transistor',
      hacia: 'linea-de-palabra',
      explicacion: 'Es su único mando.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      tipo: 'protege',
      desde: 'transistor',
      hacia: 'condensador',
      explicacion: 'Mientras la fila está cerrada, separa el condensador de la línea de bit.',
      cita: drepper('§2.1.2, p. 5'),
    },
    {
      tipo: 'alimenta',
      desde: 'condensador',
      hacia: 'linea-de-bit',
      explicacion:
        'Cuando el transistor conduce, la carga se reparte entre los dos y el condensador pierde su valor.',
      cita: latencia('§2.3, pp. 3-4'),
    },
    {
      tipo: 'alimenta',
      desde: 'linea-de-bit',
      hacia: 'amplificador',
      explicacion: 'Un poco más o un poco menos de la mitad de la tensión.',
      cita: salp('§2.1 y figura 4, p. 3'),
    },
    {
      tipo: 'necesita',
      desde: 'amplificador',
      hacia: 'linea-de-bit',
      explicacion: 'Es lo único que ve de la celda.',
      cita: salp('§2.1, p. 2'),
    },
    {
      tipo: 'controla',
      desde: 'amplificador',
      hacia: 'linea-de-bit',
      explicacion: 'La empuja hasta los 1,5 V o hasta cero, según hacia dónde se hubiera movido.',
      cita: salp('§2.1 y figura 4, p. 3'),
    },
    {
      tipo: 'alimenta',
      desde: 'amplificador',
      hacia: 'condensador',
      explicacion: 'Le devuelve por la línea de bit la carga que perdió al leerlo. Leer termina escribiendo.',
      cita: latencia('§2.3, p. 4'),
    },
    {
      tipo: 'necesita',
      desde: 'condensador',
      hacia: 'amplificador',
      explicacion: 'Si nadie lo rellena después de leerlo, el dato se ha perdido.',
      cita: drepper('§2.1.2, p. 6'),
    },
    {
      tipo: 'precede',
      desde: 'precarga',
      hacia: 'amplificador',
      explicacion: 'Primero se ponen las líneas de bit a la mitad; después se abre la fila.',
      cita: salp('§2.1, p. 3'),
    },
    {
      tipo: 'necesita',
      desde: 'amplificador',
      hacia: 'precarga',
      explicacion: 'Compara con la mitad, así que alguien tiene que haber dejado la línea en la mitad.',
      cita: salp('§2.1, p. 3'),
    },
    {
      tipo: 'copia',
      desde: 'bufer-de-fila',
      hacia: 'fila',
      explicacion: 'Mientras la fila está abierta, los amplificadores tienen sus 8192 bits.',
      cita: rowhammer('§2.2, p. 2'),
    },
    {
      tipo: 'alimenta',
      desde: 'bufer-de-fila',
      hacia: 'descodificador-de-columnas',
      explicacion: 'La fila entera, de la que solo pasarán 64 bits.',
      cita: salp('§2.3, p. 4, nota 5'),
    },
    {
      tipo: 'alimenta',
      desde: 'descodificador-de-columnas',
      hacia: 'bufer-global',
      explicacion: 'Los 64 bits elegidos.',
      cita: salp('§2.3, p. 4, nota 5'),
    },
    {
      tipo: 'alimenta',
      desde: 'bufer-global',
      hacia: 'patas-de-datos',
      explicacion: 'Los 64 bits, que saldrán de 8 en 8.',
      cita: salp('§2.3, p. 4, nota 5'),
    },
    {
      tipo: 'necesita',
      desde: 'patas-de-datos',
      hacia: 'bufer-global',
      explicacion: 'Es de donde reciben los bits.',
    },
    {
      tipo: 'alimenta',
      desde: 'patas-de-datos',
      hacia: 'canal/datos',
      explicacion: '8 bits por viaje, a los 8 cables que le tocan a ese chip.',
      cita: clase('diapositivas 113 a 118'),
    },
    {
      tipo: 'necesita',
      desde: 'patas-de-datos',
      hacia: 'canal/datos',
      explicacion: 'Mientras otro chip u otro rango usa los cables, hay que esperar.',
      cita: salp('§2, p. 2'),
    },
    {
      tipo: 'transforma',
      desde: 'canal/datos',
      hacia: 'linea-de-cache',
      explicacion: 'Ocho viajes de 8 bytes son los 64 bytes de la línea.',
      cita: latencia('§2.3, p. 4'),
    },
    {
      tipo: 'necesita',
      desde: 'linea-de-cache',
      hacia: 'chip',
      explicacion: 'Cada chip tiene 8 de sus 64 bytes. Con siete no se puede completar.',
      cita: clase('diapositivas 113 a 118'),
    },
    {
      tipo: 'controla',
      desde: 'registro-de-fila',
      hacia: 'subarray',
      explicacion:
        'Solo guarda una dirección. Por eso, de los 64 subarrays del banco, solo uno puede tener una fila abierta.',
      cita: salp('§2.3, p. 4'),
    },
    {
      tipo: 'controla',
      desde: 'contador-de-refresco',
      hacia: 'descodificador-de-filas',
      explicacion: 'Al refrescar, la fila la elige el contador y no la dirección.',
      cita: drepper('§2.2.3, p. 10'),
    },
    {
      tipo: 'controla',
      desde: 'controlador',
      hacia: 'contador-de-refresco',
      explicacion: 'Una orden de refresco cada 7,8 µs hace avanzar el contador.',
      cita: rowhammer('§2.4, p. 3'),
    },
    {
      tipo: 'alimenta',
      desde: 'tesela',
      hacia: 'linea-de-palabra',
      explicacion:
        'Unos transistores refuerzan la señal de la línea de palabra al entrar en cada tramo de 512 celdas.',
      cita: salp('§2.3 y figura 5, p. 4'),
    },
    {
      tipo: 'invalida',
      desde: 'linea-de-palabra',
      hacia: 'fila-vecina',
      explicacion:
        'Subirla y bajarla cien mil veces hace que las celdas de al lado pierdan la carga antes de que les toque refresco.',
      categoria: 'observacion',
      cita: rowhammer('§3, p. 3'),
    },
  ],
  recorridos: [
    {
      id: 'bajar',
      titulo: 'Del módulo al condensador',
      pasos: [
        {
          pieza: 'modulo',
          texto:
            'Esto es lo que se pincha: 2 GiB en trece centímetros. Ocho chips iguales y, entre ellos, uno diminuto con la ficha del módulo.',
        },
        {
          pieza: 'rango',
          texto:
            'Los ocho chips reciben cada orden a la vez. Para la placa son una sola memoria de 64 bits de ancho.',
        },
        {
          pieza: 'chip',
          texto:
            'Dentro de cada chip hay 2³¹ celdas y solo 8 patas para sacar datos. Lo que le toca de una línea de caché son 8 bytes.',
        },
        {
          pieza: 'banco',
          texto:
            'El chip está partido en ocho matrices iguales. Cada una puede tener abierta una fila distinta.',
        },
        {
          pieza: 'subarray',
          texto:
            'La matriz tampoco es de una pieza. Son 64 franjas de 512 filas, cada una con sus amplificadores.',
        },
        {
          pieza: 'fila',
          texto: 'Una fila son 8192 celdas colgadas del mismo cable. Se abren todas o ninguna.',
        },
        { pieza: 'celda', texto: 'Un bit. Un transistor que hace de interruptor y un condensador detrás.' },
        {
          pieza: 'condensador',
          texto: 'Aquí está el dato: unas decenas de miles de electrones, o ninguno. Y se están escapando.',
        },
      ],
    },
    {
      id: 'subir',
      titulo: 'Del condensador a la línea de caché',
      pasos: [
        {
          pieza: 'condensador',
          texto:
            'Este condensador guarda un bit de tu variable. Los otros siete de su byte están en la misma fila de este mismo chip.',
        },
        {
          pieza: 'linea-de-bit',
          texto: 'Solo puede salir por este cable, que comparte con otras 511 celdas.',
        },
        {
          pieza: 'amplificador',
          texto: 'Al final del cable, un amplificador decide si era 1 o 0 y lo sostiene.',
        },
        {
          pieza: 'bufer-de-fila',
          texto: 'A su lado, otros 8191 han hecho lo mismo con el resto de la fila.',
        },
        { pieza: 'descodificador-de-columnas', texto: 'De los 8192 bits, siguen adelante 64.' },
        { pieza: 'patas-de-datos', texto: 'Salen del chip de ocho en ocho, en ocho viajes.' },
        {
          pieza: 'canal/datos',
          texto:
            'En cada viaje, los otros siete chips ponen sus 8 bits en los cables vecinos: 64 bits por viaje.',
        },
        {
          pieza: 'linea-de-cache',
          texto: 'Tras el octavo viaje están los 64 bytes. Tu variable son cuatro de ellos.',
        },
      ],
    },
    {
      id: 'leer-con-el-banco-cerrado',
      titulo: 'Leer una línea con el banco cerrado',
      pasos: [
        {
          pieza: 'precarga',
          texto: 'Antes de empezar: ninguna fila abierta y todas las líneas de bit a 0,75 V, la mitad justa.',
        },
        {
          pieza: 'controlador',
          texto: '0 ns. El controlador manda abrir: banco 3, fila 12 345. La orden llega a los ocho chips.',
        },
        {
          pieza: 'registro-de-fila',
          texto: 'El banco se guarda el número de fila, porque los cables van a llevar otra cosa enseguida.',
        },
        {
          pieza: 'linea-de-palabra',
          texto: 'De 32 768 líneas de palabra sube una. En cada chip empiezan a conducir 8192 transistores.',
        },
        {
          pieza: 'condensador',
          texto:
            'Cada condensador se junta con su línea de bit y reparte su carga con ella. El dato ya no está en la celda.',
        },
        {
          pieza: 'linea-de-bit',
          texto:
            'La línea de bit sube un poco si el condensador estaba lleno y baja un poco si estaba vacío.',
        },
        {
          pieza: 'amplificador',
          texto:
            '13,75 ns. El amplificador ha notado hacia qué lado iba y la ha empujado casi hasta el final. Ya se puede leer.',
        },
        {
          pieza: 'descodificador-de-columnas',
          texto: 'El controlador manda leer la columna. De los 8192 bits de cada chip pasan 64.',
        },
        {
          pieza: 'canal/datos',
          texto:
            '27,5 ns. Sale el primer dato. En 5 ns pasan los ocho viajes y la línea está completa a los 32,5 ns.',
        },
        {
          pieza: 'condensador',
          texto:
            '35 ns. Mientras tanto, los amplificadores han vuelto a llenar los condensadores que estaban llenos. Hasta aquí no se puede cerrar la fila.',
        },
      ],
    },
    {
      id: 'leer-de-la-fila-abierta',
      titulo: 'Leer otra línea de la misma fila',
      pasos: [
        {
          pieza: 'bufer-de-fila',
          texto: 'La fila sigue abierta y los amplificadores guardan sus 8 KiB, que son 128 líneas de caché.',
        },
        {
          pieza: 'descodificador-de-columnas',
          texto: '0 ns. Basta mandar otra columna. No hay nada que abrir.',
        },
        { pieza: 'canal/datos', texto: '13,75 ns. Sale el primer dato, en la mitad de tiempo que antes.' },
      ],
    },
    {
      id: 'conflicto-de-fila',
      titulo: 'Leer de otra fila del mismo banco',
      pasos: [
        {
          pieza: 'bufer-de-fila',
          texto:
            'El banco tiene una fila abierta desde hace más de 35 ns y se pide otra. Los amplificadores están ocupados.',
        },
        {
          pieza: 'linea-de-palabra',
          texto:
            '0 ns. Orden de cerrar. La línea de palabra baja a cero y los condensadores, ya rellenos, quedan aislados.',
        },
        { pieza: 'precarga', texto: 'Las líneas de bit vuelven a la mitad de la tensión.' },
        { pieza: 'registro-de-fila', texto: '13,75 ns. Ahora sí se puede abrir la otra fila.' },
        { pieza: 'amplificador', texto: '27,5 ns. Los amplificadores tienen la fila nueva.' },
        {
          pieza: 'canal/datos',
          texto: '41,25 ns. Primer dato, el triple de lo que cuesta con la fila abierta.',
        },
      ],
    },
    {
      id: 'refrescar',
      titulo: 'Un refresco',
      pasos: [
        {
          pieza: 'condensador',
          texto:
            'Nadie ha tocado esta fila desde hace casi 64 ms. A los condensadores llenos les queda menos carga que al principio.',
        },
        { pieza: 'controlador', texto: 'Cada 7,8 µs, el controlador manda refrescar. No dice qué filas.' },
        {
          pieza: 'contador-de-refresco',
          texto: 'Lo sabe el contador del chip. Con cada orden tocan, de media, 32 filas: cuatro por banco.',
        },
        {
          pieza: 'linea-de-palabra',
          texto: 'Refrescar una fila es abrirla, dejar que los amplificadores la reescriban y cerrarla.',
        },
        {
          pieza: 'amplificador',
          texto:
            'Lo que quedaba de carga basta para inclinar la línea de bit, y el amplificador completa el resto. El condensador vuelve a estar lleno.',
        },
        {
          pieza: 'rango',
          texto: 'Entre tanto nadie puede leer. En este módulo son 160 ns de cada 7812,5: un 2 % del tiempo.',
        },
      ],
    },
    {
      id: 'martillear',
      titulo: 'RowHammer: leer una fila hasta cambiar la de al lado',
      pasos: [
        {
          pieza: 'linea-de-palabra',
          texto:
            'Un programa lee dos direcciones de filas distintas del mismo banco, por turnos. Cada lectura obliga a cerrar una fila y abrir la otra.',
        },
        {
          pieza: 'fila',
          texto:
            'Las celdas de la fila martilleada están a salvo, porque cada vez que se abre se reescriben.',
        },
        {
          pieza: 'fila-vecina',
          texto:
            'Las de la fila de al lado, no. Cada subida y bajada del cable vecino les hace perder un poco más de carga.',
        },
        {
          pieza: 'condensador',
          texto:
            'En el módulo más sensible de los tres que se estudiaron a fondo, 139 000 aperturas bastaron para que un condensador perdiera su dato antes de que le tocase refresco.',
        },
        {
          pieza: 'amplificador',
          texto:
            'Cuando por fin se refresca, el amplificador lee mal ese bit y lo escribe mal, con toda su fuerza. El error se queda ahí hasta que alguien escriba otra cosa encima.',
        },
      ],
    },
  ],
};

export default lamina;
