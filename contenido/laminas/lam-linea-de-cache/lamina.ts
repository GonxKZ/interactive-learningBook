import type { Lamina } from '#dominio/anatomia/lamina.ts';

/** Todo lo que cuenta esta lámina sale de la guía de optimización de AMD para Zen 4. */
const guia = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });

const lamina: Lamina = {
  id: 'lam-linea-de-cache',
  titulo: 'Una línea de la caché L1 de datos',
  pregunta: '¿Cómo encuentra un núcleo Zen 4 los bytes que pide una carga dentro de su caché L1 de datos?',
  omite: [
    'Dibuja por dentro un solo conjunto y, en él, una sola vía. Los otros 63 conjuntos y las otras 7 vías son iguales.',
    'No dibuja los bits de estado de cada línea, como si es válida o si se ha modificado, porque la guía de AMD que se cita no los detalla.',
    'No dibuja la TLB, que traduce la dirección lineal a física, ni lo que ocurre cuando la línea tampoco está en la L2.',
  ],
  fuentes: [guia('§2.2 y §2.6, pp. 13 y 16-19')],
  piezas: [
    {
      id: 'direccion',
      padre: null,
      nombre: 'Dirección lineal',
      ingles: 'linear address',
      categoria: 'implementacion',
      queEs:
        'El número con el que una instrucción nombra el primer byte que quiere leer, tal como lo ve el programa.',
      porQue:
        'La memoria es enorme y la L1 cabe en 32 KiB. Para buscar deprisa, la caché parte la dirección en trozos y usa cada trozo para una cosa distinta.',
      cita: guia('§2.6.2.3, p. 19'),
    },
    {
      id: 'indice',
      padre: 'direccion',
      nombre: 'Índice',
      ingles: 'index',
      categoria: 'implementacion',
      queEs: 'Los bits 11 a 6 de la dirección lineal: un número del 0 al 63 que elige conjunto.',
      porQue:
        'Si una línea pudiera estar en cualquier sitio de la L1, habría que mirar los 32 KiB enteros. Con el índice basta mirar un conjunto de 8 líneas.',
      sinElla: 'La L1 tendría que comparar la dirección con sus 512 líneas en cada carga.',
      cifras: [
        {
          nombre: 'Bits',
          valor: '6 (del 11 al 6)',
          categoria: 'implementacion',
          cita: guia('§2.6.2.3, p. 19'),
        },
      ],
    },
    {
      id: 'desplazamiento',
      padre: 'direccion',
      nombre: 'Desplazamiento',
      ingles: 'offset',
      categoria: 'implementacion',
      queEs: 'Los 6 bits más bajos de la dirección: en qué byte de la línea empieza lo que se lee.',
      porQue:
        'La caché guarda y mueve líneas enteras de 64 bytes, y el programa pide bytes sueltos. El desplazamiento dice cuáles de esos 64.',
      detalle: [
        'Los bits 5 a 3, junto con el tamaño del acceso y la vía, deciden qué bancos de la L1 se leen. Si dos cargas necesitan el mismo banco a la vez, una de ellas tiene que repetirse y tarda más.',
        'Una carga que cruza una frontera de 64 bytes toca dos líneas y paga al menos un ciclo más.',
      ],
      cifras: [
        {
          nombre: 'Bits',
          valor: '6 (del 5 al 0)',
          categoria: 'implementacion',
          matiz: 'porque una línea tiene 64 bytes',
          cita: guia('§2.2, p. 13'),
        },
      ],
      cita: guia('§2.6.2 y §2.6.2.1, pp. 17-18'),
    },
    {
      id: 'l1d',
      padre: null,
      nombre: 'Caché L1 de datos',
      ingles: 'L1 data cache',
      categoria: 'implementacion',
      queEs: 'La caché más cercana a las unidades de carga de un núcleo Zen 4: 32 KiB solo para datos.',
      porQue:
        'Pedir un dato a la L2 cuesta al menos 14 ciclos. Si está en la L1, un dato para un registro entero llega en 4 o 5.',
      detalle: [
        'Es de escritura diferida (*write-back*): lo que se escribe se queda en la L1 y llega a la L2 más tarde.',
        'Está protegida con ECC contra errores en los bits.',
      ],
      cifras: [
        { nombre: 'Capacidad', valor: '32 KiB', categoria: 'implementacion', cita: guia('§2.6.2, p. 17') },
        { nombre: 'Vías por conjunto', valor: '8', categoria: 'implementacion', cita: guia('§2.6.2, p. 17') },
        {
          nombre: 'Latencia de una carga',
          valor: '4 o 5 ciclos',
          categoria: 'implementacion',
          matiz: 'si el dato va a un registro entero',
          cita: guia('§2.6.2, p. 17'),
        },
        {
          nombre: 'Latencia de una carga',
          valor: '7 u 8 ciclos',
          categoria: 'implementacion',
          matiz: 'si el dato va a la unidad de coma flotante',
          cita: guia('§2.6.2, p. 17'),
        },
        {
          nombre: 'Accesos por ciclo',
          valor: 'hasta 3',
          categoria: 'implementacion',
          matiz: 'como mucho dos de ellos escrituras',
          cita: guia('§2.6.2, p. 17'),
        },
      ],
      cita: guia('§2.6.2, p. 17'),
    },
    {
      id: 'conjunto',
      padre: 'l1d',
      nombre: 'Conjunto',
      ingles: 'set',
      categoria: 'implementacion',
      queEs:
        'Un grupo de 8 sitios en los que puede estar una línea. Cada dirección cae en uno solo de los 64.',
      porQue:
        'Es el término medio entre mirar un solo sitio, que es rápido pero hace que dos líneas que caen en él se echen una a otra, y mirarlos todos, que evita los choques pero es lento.',
      familia: {
        cuantas: 64,
        seDistinguenPor: 'los bits 11 a 6 de la dirección lineal, que forman el índice',
      },
      cifras: [
        {
          nombre: 'Conjuntos',
          valor: '64',
          categoria: 'implementacion',
          matiz: '32 KiB repartidos en líneas de 64 bytes, 8 por conjunto',
          cita: guia('§2.6.2 y §2.6.2.3, pp. 17 y 19'),
        },
      ],
    },
    {
      id: 'via',
      padre: 'conjunto',
      nombre: 'Vía',
      ingles: 'way',
      categoria: 'implementacion',
      queEs:
        'Uno de los 8 sitios de un conjunto. Guarda una línea: sus 64 bytes y lo necesario para reconocerlos.',
      porQue:
        'Con 8 vías, hasta 8 líneas cuyas direcciones tienen el mismo índice pueden estar en la L1 a la vez.',
      familia: {
        cuantas: 8,
        seDistinguenPor: 'su posición en el conjunto; una línea puede ir en cualquiera de las 8',
      },
    },
    {
      id: 'microetiqueta',
      padre: 'via',
      nombre: 'Microetiqueta',
      ingles: 'utag',
      categoria: 'implementacion',
      queEs: 'Un resumen (*hash*) de la dirección lineal con la que se trajo la línea.',
      porQue:
        'Permite leer una sola vía en lugar de las 8 sin esperar a que la TLB traduzca la dirección. Así se gasta menos energía y chocan menos cargas en los bancos.',
      sinElla: 'Cada carga tendría que leer las 8 vías del conjunto para quedarse con una.',
      detalle: [
        'Puede equivocarse en los dos sentidos: anunciar que la línea está cuando no está, y que no está cuando sí estaba. En los dos casos se pide la línea a la L2, y la microetiqueta se corrige cuando llega la respuesta.',
        'Si dos direcciones lineales distintas llevan al mismo byte de memoria física, se estorban: la línea solo responde a una de las dos, y la otra falla aunque los bytes estén en la L1.',
      ],
      cita: guia('§2.6.2.3, pp. 18-19'),
    },
    {
      id: 'datos',
      padre: 'via',
      nombre: 'Datos',
      categoria: 'implementacion',
      queEs: 'Los 64 bytes de memoria que guarda la vía, empezando en una dirección múltiplo de 64.',
      porQue:
        'Mover la memoria por líneas enteras aprovecha que los datos que están juntos se suelen usar juntos.',
      cifras: [
        {
          nombre: 'Tamaño de la línea',
          valor: '64 bytes',
          categoria: 'implementacion',
          cita: guia('§2.2, p. 13'),
        },
      ],
    },
    {
      id: 'l2',
      padre: null,
      nombre: 'Caché L2',
      ingles: 'L2 cache',
      categoria: 'implementacion',
      queEs: 'La caché de segundo nivel de cada núcleo: 1 MiB compartido por instrucciones y datos.',
      porQue:
        'Lo que no cabe en las L1 se queda a unos 14 ciclos, en lugar de tener que ir a la L3, que tarda unos 50 de media.',
      sinElla: 'Cada fallo de la L1 iría a la L3.',
      detalle: [
        'Incluye todo lo que hay en las L1 de su núcleo: una línea que está en la L1 también está aquí.',
      ],
      cifras: [
        {
          nombre: 'Capacidad',
          valor: '1 MiB',
          categoria: 'implementacion',
          matiz: 'algunos modelos llevan 512 KiB',
          cita: guia('§2.6.3, p. 19'),
        },
        { nombre: 'Vías por conjunto', valor: '8', categoria: 'implementacion', cita: guia('§2.6.3, p. 19') },
        {
          nombre: 'Latencia',
          valor: '14 ciclos o más',
          categoria: 'implementacion',
          cita: guia('§2.6.3, p. 19'),
        },
        {
          nombre: 'Ancho del camino a la L1',
          valor: '32 bytes',
          categoria: 'implementacion',
          cita: guia('§2.6.3, p. 19'),
        },
      ],
      cita: guia('§2.6.3 y §2.6.4, p. 19'),
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'indice',
      hacia: 'conjunto',
      explicacion: 'De los 64 conjuntos, el que dicen estos 6 bits. Si la línea está en la L1, está ahí.',
    },
    {
      tipo: 'apunta',
      desde: 'desplazamiento',
      hacia: 'datos',
      explicacion: 'Dónde empieza, dentro de los 64 bytes de la línea, lo que pide la carga.',
    },
    {
      tipo: 'transforma',
      desde: 'direccion',
      hacia: 'microetiqueta',
      explicacion:
        'Al traer la línea se guarda un resumen de su dirección lineal. Cada carga calcula el resumen de la suya y lo compara con las 8 microetiquetas del conjunto.',
    },
    {
      tipo: 'describe',
      desde: 'microetiqueta',
      hacia: 'via',
      explicacion: 'Si el resumen coincide con el de la carga, se lee esta vía y ninguna otra.',
    },
    {
      tipo: 'describe',
      desde: 'microetiqueta',
      hacia: 'datos',
      explicacion: 'Dice, resumida, de qué dirección lineal salieron estos 64 bytes.',
    },
    {
      tipo: 'alimenta',
      desde: 'l2',
      hacia: 'l1d',
      explicacion:
        'Cuando la línea no está en la L1, la L2 la envía por un camino de 32 bytes: hacen falta dos tandas para 64.',
    },
    {
      tipo: 'copia',
      desde: 'datos',
      hacia: 'l2',
      explicacion:
        'La L2 tiene todas las líneas de las L1 de su núcleo. Como la L1 escribe de forma diferida, su copia puede estar más al día que la de la L2 hasta que la escribe allí.',
    },
  ],
  recorridos: [
    {
      id: 'acierto',
      titulo: 'Una carga que encuentra su línea',
      pasos: [
        {
          pieza: 'direccion',
          texto: 'Una instrucción pide 8 bytes. La L1 no mira la dirección entera: la parte en trozos.',
        },
        {
          pieza: 'indice',
          texto: 'Los bits 11 a 6 eligen uno de los 64 conjuntos. Si la línea está, solo puede estar en ese.',
        },
        {
          pieza: 'microetiqueta',
          texto:
            'En lugar de leer las 8 vías, la carga compara el resumen de su dirección con las 8 microetiquetas, sin esperar a la TLB.',
        },
        { pieza: 'via', texto: 'Una coincide: se lee solo esa vía.' },
        {
          pieza: 'desplazamiento',
          texto: 'Los 6 bits más bajos dicen en qué byte de la línea empiezan los 8 que se piden.',
        },
        { pieza: 'datos', texto: 'Los bytes llegan al registro entero a los 4 o 5 ciclos de empezar.' },
      ],
    },
    {
      id: 'fallo',
      titulo: 'Una carga que no la encuentra',
      pasos: [
        {
          pieza: 'microetiqueta',
          texto: 'Ninguna de las 8 microetiquetas del conjunto coincide con el resumen de la dirección.',
        },
        { pieza: 'l2', texto: 'La L1 pide la línea entera a la L2. Contestar le cuesta al menos 14 ciclos.' },
        {
          pieza: 'l1d',
          texto:
            'La línea llega por un camino de 32 bytes, en dos tandas, y ocupa una de las 8 vías del conjunto.',
        },
        {
          pieza: 'microetiqueta',
          texto:
            'La vía que la recibe guarda el resumen de la nueva dirección. Si nada la echa antes, la próxima carga a esta línea la encontrará.',
        },
      ],
    },
  ],
};

export default lamina;
