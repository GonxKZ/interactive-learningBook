import type { Lamina } from '#dominio/anatomia/lamina.ts';

const amd = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });
const mutlu = (lugar: string) => ({ recurso: 'mutlu-eth-2021-lec15b-ooo', lugar });

const lamina: Lamina = {
  id: 'lam-tabla-de-renombrado',
  titulo: 'La tabla de renombrado',
  pregunta: '¿Cómo reparte un núcleo Zen 4 sus 224 registros físicos entre los dieciséis nombres de x86-64?',
  omite: [
    'AMD da las cantidades y no publica cómo es el circuito por dentro. La tabla, la lista de libres y su orden están dibujadas como las explica Onur Mutlu en sus clases.',
    'Solo dibuja los registros enteros. Los vectoriales tienen su propio banco y su propia tabla, y las banderas, un banco aparte.',
    'Dibuja un hilo. Con dos en el mismo núcleo, cada uno tiene su tabla y los dos sacan registros de la misma lista.',
    'Dibuja una instrucción entrando. En realidad entran hasta seis por ciclo y hay que comparar sus nombres entre sí.',
    'AMD dice que poner a cero no ocupa ninguna unidad, y no cómo lo apunta. El 0 en la fila de `rax` es una manera de dibujarlo.',
  ],
  fuentes: [mutlu('diaps. 6 y 22'), amd('§2.10.1 a §2.10.3, págs. 33 y 34')],
  piezas: [
    {
      id: 'instruccion',
      padre: null,
      nombre: 'Instrucción que entra',
      categoria: 'ilustracion',
      queEs: '`imul rax, rsi`, recién decodificada y todavía con los nombres que escribió el compilador.',
      porQue:
        'El programa solo puede hablar de nombres. Antes de ejecutarla hay que cambiar cada nombre por el sitio donde está, o estará, su valor.',
      detalle: [
        'Las instrucciones pasan por aquí en el orden en que están escritas, aunque después se ejecuten en otro. La tabla dice dónde está cada nombre en este punto del programa, y ese dato solo es cierto si se han apuntado todas las anteriores.',
      ],
    },
    {
      id: 'destino',
      padre: 'instruccion',
      nombre: 'Destino',
      ingles: 'destination operand',
      categoria: 'norma',
      queEs: 'El nombre en el que la instrucción deja su resultado. En la sintaxis de Intel va el primero.',
      porQue: 'Es el único de los tres que hace cambiar la tabla y gasta un registro.',
      termino: 'registro-arquitectonico',
    },
    {
      id: 'operandos',
      padre: 'instruccion',
      nombre: 'Operandos que lee',
      ingles: 'source operands',
      categoria: 'norma',
      queEs:
        'Los nombres cuyo valor necesita. `imul rax, rsi` lee `rax` y `rsi`, y el primero es también su destino.',
      porQue:
        'Se buscan en la tabla antes de apuntar el destino. Al revés, la instrucción encontraría su propio registro y se quedaría esperándose a sí misma.',
    },
    {
      id: 'tabla',
      padre: null,
      nombre: 'Tabla de renombrado',
      ingles: 'register alias table',
      categoria: 'implementacion',
      queEs:
        'Una fila por nombre. Cada fila guarda el número del registro físico que tiene ahora ese nombre.',
      porQue:
        'Separa el nombre del sitio. Gracias a eso, dos instrucciones que escriben en `rax` pueden estar en marcha a la vez.',
      sinElla:
        'Cada nombre tendría un solo registro. Toda instrucción que escribiera en uno tendría que esperar a que terminaran las que todavía lo leen.',
      cifras: [
        {
          nombre: 'Filas',
          valor: '16',
          categoria: 'norma',
          matiz: 'los registros de propósito general de x86-64',
          cita: { recurso: 'intel-2026-sdm-vol1', lugar: '§3.4.1' },
        },
        {
          nombre: 'Renombrados por ciclo',
          valor: '6',
          categoria: 'implementacion',
          matiz: 'en Zen 4',
          cita: amd('§2.9.8, pág. 31'),
        },
      ],
      termino: 'renombrado-de-registros',
      cita: mutlu('diap. 6'),
    },
    {
      id: 'fila-rax',
      padre: 'tabla',
      nombre: 'Fila de rax',
      categoria: 'ilustracion',
      queEs: 'El sitio de `rax`. Dice P5 antes de que entre la instrucción y P6 después.',
      porQue:
        'Cambia cada vez que alguien escribe en `rax`, y ninguna de las instrucciones que ya han pasado lo nota.',
      familia: {
        cuantas: 16,
        seDistinguenPor: 'el nombre, que va escrito en 4 bits dentro de la instrucción',
      },
    },
    {
      id: 'fila-rsi',
      padre: 'tabla',
      nombre: 'Fila de rsi',
      categoria: 'ilustracion',
      queEs: 'El sitio de `rsi`, que es P3 durante todo el bucle.',
      porQue:
        'Nadie escribe en `rsi`, así que su fila no cambia y todas las multiplicaciones leen el mismo registro.',
    },
    {
      id: 'libres',
      padre: null,
      nombre: 'Lista de libres',
      ingles: 'free list',
      categoria: 'ilustracion',
      queEs: 'Los números de los registros físicos que no está usando nadie.',
      porQue:
        'Hay que dar uno a cada instrucción que escribe, y no se puede dar uno que alguien todavía tenga que leer.',
      sinElla:
        'No se sabría qué registro se puede pisar, y no podría entrar ninguna instrucción que escriba en uno.',
      detalle: [
        'Si se vacía, la siguiente instrucción que escriba un registro no puede entrar, y las que van detrás tampoco, porque se entra en orden.',
      ],
      cifras: [
        {
          nombre: 'Disponibles para renombrar',
          valor: '186 o más',
          categoria: 'implementacion',
          matiz: '224 menos los 38 que, como mucho, ocupan por hilo los nombres y el estado interno',
          cita: amd('§2.10.3, pág. 34'),
        },
      ],
    },
    {
      id: 'banco',
      padre: null,
      nombre: 'Registros físicos',
      ingles: 'physical register file',
      categoria: 'implementacion',
      queEs: 'Las filas de celdas en las que están de verdad los valores, numeradas dentro del núcleo.',
      porQue:
        'Con más sitios que nombres, los valores viejos de un nombre siguen ahí mientras alguien los necesite.',
      sinElla: 'No habría dónde guardar un resultado sin pisar otro.',
      cifras: [
        {
          nombre: 'Registros enteros',
          valor: '224',
          categoria: 'implementacion',
          matiz: 'en Zen 4; en Zen 5 son 240',
          cita: amd('§2.10.3, pág. 34'),
        },
        {
          nombre: 'Tamaño de cada uno',
          valor: '64 bits',
          categoria: 'implementacion',
          cita: { recurso: 'agner-fog-2026-microarchitecture', lugar: '§24, pág. 249' },
        },
      ],
      termino: 'registro-fisico',
      cita: amd('§2.10.3, pág. 34'),
    },
    {
      id: 'registro-viejo',
      padre: 'banco',
      nombre: 'P5',
      categoria: 'ilustracion',
      queEs: 'El registro en el que estaba `rax` hasta ahora. Lo escribió el `mov` de antes.',
      porQue:
        'La multiplicación que entra todavía tiene que leerlo. Aunque la tabla ya no lo nombre, no se puede soltar.',
      detalle: [
        'Se suelta cuando se retira la instrucción que lo sustituyó. Hasta entonces hace falta también por si esa instrucción falla y hay que volver atrás.',
      ],
      familia: { cuantas: 224, seDistinguenPor: 'su número, que ningún programa puede escribir' },
    },
    {
      id: 'registro-nuevo',
      padre: 'banco',
      nombre: 'P6',
      categoria: 'ilustracion',
      queEs: 'El registro que acaba de salir de la lista de libres para guardar el producto.',
      porQue:
        'Las instrucciones posteriores que lean `rax` leerán este, aunque su valor tarde tres ciclos en llegar.',
    },
    {
      id: 'valor',
      padre: 'registro-nuevo',
      nombre: 'Valor',
      categoria: 'implementacion',
      queEs: 'Los 64 bits del dato.',
      porQue: 'Es lo que pasa de una instrucción a otra.',
    },
    {
      id: 'listo',
      padre: 'registro-nuevo',
      nombre: '¿Ha llegado?',
      ingles: 'valid bit',
      categoria: 'ilustracion',
      queEs: 'Un bit que dice si el valor ya está o lo está calculando alguien.',
      porQue: 'Una instrucción empieza cuando están puestos los bits de todos los registros que lee.',
      sinElla: 'Una instrucción leería un registro antes de tiempo y se llevaría lo que hubiera de antes.',
      cita: mutlu('diap. 22'),
    },
    {
      id: 'cola',
      padre: null,
      nombre: 'Planificadores',
      ingles: 'schedulers',
      categoria: 'implementacion',
      queEs:
        'Las colas donde esperan las instrucciones ya renombradas. Aquí `imul rax, rsi` es P6 = P5 × P3 y ya no lleva ningún nombre.',
      porQue:
        'La que tiene todos sus registros sale hacia su unidad, aunque otra más antigua siga esperando.',
      detalle: [
        'Un planificador recibe hasta dos instrucciones por ciclo y envía una a cada una de sus unidades.',
      ],
      capitulo: 'fuera-de-orden',
      cita: amd('§2.10.1, pág. 33'),
    },
    {
      id: 'multiplicador',
      padre: null,
      nombre: 'Multiplicador',
      categoria: 'implementacion',
      queEs:
        'La unidad que multiplica enteros de 64 bits. En Zen 4 solo la tiene la segunda de las cuatro ALU.',
      porQue:
        'Es la que pone el límite de una multiplicación por ciclo cuando ya nadie espera por un nombre.',
      cifras: [
        { nombre: 'Latencia', valor: '3 ciclos', categoria: 'implementacion', cita: amd('§2.10.2, pág. 33') },
        {
          nombre: 'Caudal',
          valor: '1 por ciclo',
          categoria: 'implementacion',
          cita: amd('§2.10.2, pág. 33'),
        },
      ],
      cita: amd('§2.10.2, pág. 33'),
    },
    {
      id: 'retiro',
      padre: null,
      nombre: 'Retiro',
      ingles: 'retire control unit',
      categoria: 'implementacion',
      queEs:
        'Da por terminadas las instrucciones en el orden del programa, y también lleva la cuenta del renombrado.',
      porQue: 'Alguien tiene que decir cuándo no va a necesitar nadie un registro, y eso depende del orden.',
      sinElla: 'Los registros no volverían a la lista y se agotarían en unos cuantos ciclos.',
      termino: 'retiro',
      capitulo: 'fuera-de-orden',
      cita: amd('§2.10.3, págs. 33 y 34'),
    },
  ],
  relaciones: [
    {
      tipo: 'apunta',
      desde: 'fila-rax',
      hacia: 'registro-nuevo',
      explicacion: 'Desde que entra esta instrucción, `rax` quiere decir P6.',
    },
    {
      tipo: 'traduce',
      desde: 'tabla',
      hacia: 'operandos',
      explicacion: 'Cambia `rax` y `rsi` por P5 y P3, los registros en los que están sus valores.',
    },
    {
      tipo: 'apunta',
      desde: 'fila-rsi',
      hacia: 'banco',
      explicacion: 'Lleva al registro P3, que es el mismo en todas las vueltas.',
    },
    {
      tipo: 'necesita',
      desde: 'destino',
      hacia: 'libres',
      explicacion: 'Para escribir hace falta un registro que no use nadie. Si no queda ninguno, no se entra.',
    },
    {
      tipo: 'controla',
      desde: 'destino',
      hacia: 'fila-rax',
      explicacion: 'El nombre del destino elige qué fila de la tabla cambia.',
    },
    {
      tipo: 'alimenta',
      desde: 'libres',
      hacia: 'registro-nuevo',
      explicacion: 'P6 era el primero de la lista.',
    },
    {
      tipo: 'transforma',
      desde: 'instruccion',
      hacia: 'cola',
      explicacion: 'Sale de la tabla convertida en P6 = P5 × P3 y se pone a esperar sus operandos.',
    },
    {
      tipo: 'espera',
      desde: 'cola',
      hacia: 'registro-viejo',
      explicacion: 'La multiplicación no puede empezar hasta que el `mov` haya dejado su valor en P5.',
    },
    {
      tipo: 'alimenta',
      desde: 'cola',
      hacia: 'multiplicador',
      explicacion: 'Con P5 y P3 listos, los dos valores entran en la unidad.',
    },
    {
      tipo: 'alimenta',
      desde: 'multiplicador',
      hacia: 'valor',
      explicacion: 'Tres ciclos después, el producto queda guardado en P6.',
    },
    {
      tipo: 'controla',
      desde: 'multiplicador',
      hacia: 'listo',
      explicacion: 'Al llegar el producto se enciende el bit, y quien lo esperaba puede empezar.',
    },
    {
      tipo: 'alimenta',
      desde: 'retiro',
      hacia: 'libres',
      explicacion: 'Al retirarse una instrucción, vuelve a la lista el registro que sustituyó.',
    },
    {
      tipo: 'necesita',
      desde: 'libres',
      hacia: 'retiro',
      explicacion: 'Es el único que devuelve registros a la lista. Sin él, se vaciaría.',
    },
    {
      tipo: 'protege',
      desde: 'retiro',
      hacia: 'registro-viejo',
      explicacion:
        'No lo suelta hasta que se retira la multiplicación, por si hay que volver al estado anterior a ella.',
    },
    {
      tipo: 'necesita',
      desde: 'tabla',
      hacia: 'banco',
      explicacion: 'Cada fila es el número de un registro. Sin registros no hay nada que apuntar.',
    },
  ],
  recorridos: [
    {
      id: 'el-mismo-nombre-dos-veces',
      titulo: 'Una multiplicación que escribe donde lee',
      pasos: [
        {
          pieza: 'instruccion',
          texto:
            'Llega `imul rax, rsi`. La anterior era `mov rax, 3`, que recibió P5 y todavía no ha terminado.',
        },
        {
          pieza: 'operandos',
          texto: 'Primero se busca lo que lee. La tabla dice que `rax` está en P5 y `rsi` en P3.',
        },
        {
          pieza: 'libres',
          texto: 'Después se coge un registro para el resultado. El primero de la lista es P6.',
        },
        {
          pieza: 'fila-rax',
          texto: 'Y al final se apunta que `rax` está en P6. Quien venga detrás ya no encontrará P5.',
        },
        {
          pieza: 'cola',
          texto:
            'La instrucción es ahora P6 = P5 × P3. Espera a que P5 tenga su valor, y no espera a nadie más.',
        },
        {
          pieza: 'multiplicador',
          texto: 'Llega el 3 a P5 y empieza la multiplicación. Tarda tres ciclos.',
        },
        {
          pieza: 'listo',
          texto:
            'A los tres ciclos el producto está en P6 y se enciende su bit. Ya lo puede leer quien lo esperaba.',
        },
        {
          pieza: 'retiro',
          texto: 'Cuando la multiplicación se retira, P5 vuelve a la lista. Ya no lo necesita nadie.',
        },
      ],
    },
    {
      id: 'poner-a-cero',
      titulo: '`xor eax, eax` no llega a la cola',
      pasos: [
        {
          pieza: 'instruccion',
          texto:
            'Entra `xor eax, eax`. Dice que lee `eax` dos veces, pero el resultado es cero valga lo que valga.',
        },
        {
          pieza: 'tabla',
          texto: 'El núcleo reconoce la pareja de nombres iguales y apunta que `rax` vale cero.',
        },
        {
          pieza: 'libres',
          texto:
            'La lista no se toca. Hemos metido 250 seguidas en un Zen 4 y no se ha gastado ningún registro.',
        },
      ],
    },
  ],
};

export default lamina;
