import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const arm = (lugar: string): Cita => ({ recurso: 'arm-2010-cortex-m4-dgug', lugar });
const st: Cita = { recurso: 'cpq-2026-bare-metal-guide', lugar: 'Memory and registers' };

const sitio = (desde: string, hasta: string, mide: string, cita: Cita): readonly Cifra[] => [
  { nombre: 'Empieza en', valor: desde, categoria: 'implementacion', cita },
  { nombre: 'Acaba en', valor: hasta, categoria: 'implementacion', cita },
  { nombre: 'Mide', valor: mide, categoria: 'implementacion', cita },
];

const MAPA = arm('§2.2, p. 2-12');
const CAMINOS: Cita = { recurso: 'brown-2016-discovering-stm32', lugar: 'cap. 2, p. 36' };
const REGLAS = arm('§2.2.3, tabla 2-11, p. 2-14');
const ALIAS_DE_LA_SRAM = arm('§2.2.5, tabla 2-13, p. 2-16');
const ALIAS_DE_LOS_PERIFERICOS = arm('§2.2.5, tabla 2-14, p. 2-16');

const lamina: Lamina = {
  id: 'lam-mapa-de-memoria-cortex-m4',
  titulo: 'Los 4 GiB de direcciones de un Cortex-M4',
  pregunta: '¿Qué contesta en cada dirección, y cuántas de ellas llevan a algo?',
  omite: [
    'Los cajones y las casillas están a escala, y la flash llena las dos que le tocan. La SRAM, el puerto A y las memorias del otro chip serían más finas que un pelo, así que se dibujan más anchas.',
    'Del STM32F429 solo salen la flash, la SRAM y el puerto A. Lleva muchos más periféricos, y otros 64 KiB de memoria en otra parte del mapa.',
    'El camino del código son dos en el chip, uno para las instrucciones y otro para los datos que hay en la flash.',
    'En la mesa hay ocho teclas de la SRAM y dieciséis del puerto. En el chip hay una para cada bit del primer megabyte de cada región.',
    'Los pasos no dicen cuánto tarda cada viaje. Depende de la memoria y de la velocidad a la que vaya el chip.',
    'Los alias de los bits y la MPU son opcionales. Quien fabrica el chip puede no ponerlos.',
  ],
  fuentes: [
    MAPA,
    REGLAS,
    CAMINOS,
    st,
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§9.2.1, pp. 239-241' },
    { recurso: 'memfault-2019-cortex-m-hardfault', lugar: 'Bad Address Read' },
    { recurso: 'st-2020-pm0214-stm32-cortex-m4', lugar: '§4.2.4, p. 199' },
    { recurso: 'valvano-2014-ebook-c02-fundamental-concepts', lugar: '§2.3' },
    { recurso: '03-libro-2023-ostep-36-file-devices', lugar: '§36.6, p. 8' },
  ],
  piezas: [
    {
      id: 'procesador',
      padre: null,
      nombre: 'Procesador',
      ingles: 'Cortex-M4',
      categoria: 'implementacion',
      queEs: 'El que pide leer, escribir o ejecutar lo que hay en una dirección de 32 bits.',
      porQue:
        'Mirando solo los bits de más peso sabe en qué región cae, y con eso qué reglas tiene que seguir y por qué camino ir.',
      sinElla: 'Nadie pediría nada. El mapa es la lista de lo que él puede pedir.',
      cita: REGLAS,
    },
    {
      id: 'codigo',
      padre: null,
      nombre: 'Código',
      ingles: 'Code',
      categoria: 'implementacion',
      queEs: 'El primer medio gigabyte, para las instrucciones y las constantes.',
      porQue:
        'Tiene un camino propio hasta el procesador, así que se puede leer una instrucción de aquí a la vez que un dato de otra región.',
      sinElla:
        'Las instrucciones y los datos irían por el mismo camino y se estorbarían. Es lo que pasa al ejecutar desde la SRAM.',
      cifras: sitio('0x00000000', '0x1FFFFFFF', '512 MiB', MAPA),
      termino: 'mapa-de-direcciones-fisicas',
      cita: REGLAS,
    },
    {
      id: 'codigo/flash',
      padre: 'codigo',
      nombre: 'Flash del STM32F429',
      categoria: 'implementacion',
      queEs: 'La memoria que no pierde los bits al apagar. Aquí se graba el programa.',
      porQue: 'Cuando vuelve la corriente, es la única memoria del chip que todavía tiene algo.',
      sinElla: 'El chip se encendería sin ninguna instrucción que ejecutar.',
      cifras: sitio('0x08000000', '0x081FFFFF', '2 MiB', st),
      termino: 'memoria-flash',
      cita: st,
    },
    {
      id: 'sram',
      padre: null,
      nombre: 'SRAM',
      categoria: 'implementacion',
      queEs: 'El segundo medio gigabyte, para lo que cambia mientras el programa corre.',
      porQue:
        'El procesador puede cambiar el orden de los accesos o adelantar lecturas si el programa no lo nota.',
      sinElla: 'No habría dónde guardar las variables ni la pila.',
      cifras: sitio('0x20000000', '0x3FFFFFFF', '512 MiB', MAPA),
      cita: REGLAS,
    },
    {
      id: 'sram/memoria',
      padre: 'sram',
      nombre: 'SRAM del STM32F429',
      categoria: 'implementacion',
      queEs: 'Las variables y la pila. Al encender trae ruido.',
      porQue: 'Se lee y se escribe en cuanto se pide, tantas veces como haga falta.',
      sinElla: 'El programa solo podría usar los registros del procesador.',
      cifras: sitio('0x20000000', '0x2002FFFF', '192 KiB', st),
      termino: 'celda-sram',
      cita: st,
    },
    {
      id: 'sram/bits',
      padre: 'sram',
      nombre: 'Zona con alias',
      ingles: 'bit-band region',
      categoria: 'implementacion',
      queEs:
        'El primer megabyte de la región. Cada uno de sus bits tiene una palabra propia un poco más arriba.',
      porQue: 'Aquí se ponen las banderas que se cambian una a una, también desde una interrupción.',
      sinElla:
        'Para cambiar un bit habría que leer la palabra, cambiarla y escribirla con tres instrucciones.',
      cifras: sitio('0x20000000', '0x200FFFFF', '1 MiB', ALIAS_DE_LA_SRAM),
      termino: 'bit-banding',
      cita: ALIAS_DE_LA_SRAM,
    },
    {
      id: 'sram/alias',
      padre: 'sram',
      nombre: 'Alias de los bits de la SRAM',
      ingles: 'bit-band alias',
      categoria: 'implementacion',
      queEs:
        'Una palabra de 4 bytes por cada bit del primer megabyte. Es una tecla, y detrás no hay más memoria.',
      porQue: 'Escribir en una de ellas cambia un bit con una sola instrucción.',
      sinElla: 'Entre la lectura y la escritura de la palabra podría colarse una interrupción.',
      cifras: sitio('0x22000000', '0x23FFFFFF', '32 MiB', ALIAS_DE_LA_SRAM),
      termino: 'bit-banding',
      cita: ALIAS_DE_LA_SRAM,
    },
    {
      id: 'perifericos',
      padre: null,
      nombre: 'Periféricos',
      ingles: 'Peripheral',
      categoria: 'implementacion',
      queEs: 'El tercer medio gigabyte. Aquí contestan los circuitos que el fabricante ha puesto en el chip.',
      porQue:
        'El procesador respeta el orden de los accesos, porque a un motor le importa si la orden de parar llega antes o después que la de girar.',
      sinElla: 'Haría falta otra clase de instrucciones para hablar con los circuitos.',
      cifras: sitio('0x40000000', '0x5FFFFFFF', '512 MiB', MAPA),
      termino: 'periferico',
      capitulo: 'registros-del-hardware',
      cita: REGLAS,
    },
    {
      id: 'perifericos/puerto-a',
      padre: 'perifericos',
      nombre: 'Puerto A',
      ingles: 'GPIOA',
      categoria: 'implementacion',
      queEs: 'El circuito que maneja 16 patas del chip.',
      porQue:
        'Una de sus palabras pone a 1 o a 0 las patas que estén puestas como salida. Así se enciende una luz.',
      sinElla: 'El programa no podría tocar nada de fuera por esas patas.',
      cifras: sitio('0x40020000', '0x400203FF', '1 KiB', st),
      capitulo: 'registros-del-hardware',
      cita: st,
    },
    {
      id: 'perifericos/alias',
      padre: 'perifericos',
      nombre: 'Alias de los bits de los periféricos',
      ingles: 'bit-band alias',
      categoria: 'implementacion',
      queEs: 'Lo mismo que en la SRAM, para el primer megabyte de esta región.',
      porQue: 'Con él se cambia una pata del chip sin tocar las otras quince.',
      sinElla: 'Dos trozos del programa que manejaran patas distintas se podrían pisar.',
      cifras: sitio('0x42000000', '0x43FFFFFF', '32 MiB', ALIAS_DE_LOS_PERIFERICOS),
      termino: 'bit-banding',
      cita: ALIAS_DE_LOS_PERIFERICOS,
    },
    {
      id: 'ram-externa',
      padre: null,
      nombre: 'RAM externa',
      ingles: 'External RAM',
      categoria: 'implementacion',
      queEs: 'Un gigabyte para una memoria que se conecte por fuera del chip.',
      porQue: 'Si las variables no caben dentro, aquí hay direcciones para ellas.',
      cifras: sitio('0x60000000', '0x9FFFFFFF', '1 GiB', MAPA),
      cita: REGLAS,
    },
    {
      id: 'dispositivos-externos',
      padre: null,
      nombre: 'Dispositivos externos',
      ingles: 'External device',
      categoria: 'implementacion',
      queEs: 'Otro gigabyte, para circuitos de fuera del chip. Desde él no se pueden ejecutar instrucciones.',
      porQue: 'Un circuito de fuera necesita las mismas reglas de orden que uno de dentro.',
      cifras: sitio('0xA0000000', '0xDFFFFFFF', '1 GiB', MAPA),
      cita: REGLAS,
    },
    {
      id: 'bus-privado',
      padre: null,
      nombre: 'Bus privado del procesador',
      ingles: 'Private peripheral bus',
      categoria: 'implementacion',
      queEs: 'Un megabyte para los circuitos que el procesador lleva dentro.',
      porQue:
        'Están en las mismas direcciones en todos los Cortex-M4, así que el código que los maneja sirve para cualquiera de esos chips.',
      sinElla: 'Cada fabricante los pondría en un sitio y habría que escribir el arranque para cada chip.',
      cifras: sitio('0xE0000000', '0xE00FFFFF', '1 MiB', MAPA),
      cita: REGLAS,
    },
    {
      id: 'bus-privado/vtor',
      padre: 'bus-privado',
      nombre: 'VTOR',
      ingles: 'Vector Table Offset Register',
      categoria: 'implementacion',
      queEs: 'El registro que dice en qué dirección está la tabla de vectores.',
      porQue: 'Permite mover la tabla después de arrancar.',
      cifras: [
        {
          nombre: 'Está en',
          valor: '0xE000ED08',
          categoria: 'implementacion',
          cita: arm('§4.3, tabla 4-12, p. 4-11'),
        },
      ],
      capitulo: 'arranque-sin-sistema',
      cita: arm('§4.3.4, p. 4-16'),
    },
    {
      id: 'bus-privado/mpu',
      padre: 'bus-privado',
      nombre: 'MPU',
      ingles: 'Memory Protection Unit',
      categoria: 'implementacion',
      queEs: 'Ocho regiones con permisos que se comparan con cada acceso del programa.',
      porQue: 'Convierte una escritura equivocada en un fallo que señala la instrucción culpable.',
      sinElla:
        'Se puede escribir en toda la SRAM, y una pila demasiado larga borra las variables sin avisar.',
      termino: 'mpu',
      cita: arm('§4.5, p. 4-37'),
    },
    {
      id: 'fabricante',
      padre: null,
      nombre: 'Del fabricante',
      ingles: 'Vendor-specific memory',
      categoria: 'implementacion',
      queEs: 'Lo que queda hasta el final. Arm lo deja a quien fabrica el chip.',
      porQue: 'Así cada fabricante puede añadir lo suyo sin chocar con lo que ha repartido Arm.',
      cifras: sitio('0xE0100000', '0xFFFFFFFF', '511 MiB', MAPA),
      cita: REGLAS,
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'codigo/flash',
      hacia: 'procesador',
      explicacion: 'Le da las instrucciones por un camino que no comparte con las variables.',
    },
    {
      tipo: 'alimenta',
      desde: 'sram/memoria',
      hacia: 'procesador',
      explicacion: 'Le da los datos, y a la vez puede llegar una instrucción de la flash.',
    },
    {
      tipo: 'copia',
      desde: 'sram/memoria',
      hacia: 'codigo/flash',
      explicacion:
        'Las variables que empiezan con un valor lo tienen guardado en la flash, y alguien tiene que traerlo al encender.',
    },
    {
      tipo: 'equivale',
      desde: 'sram/alias',
      hacia: 'sram/bits',
      explicacion: 'Cada palabra de los alias es un bit de la zona, visto por otra dirección.',
    },
    {
      tipo: 'equivale',
      desde: 'perifericos/alias',
      hacia: 'perifericos/puerto-a',
      explicacion:
        'El puerto A está en el primer megabyte de los periféricos, así que sus bits también tienen alias.',
    },
    {
      tipo: 'controla',
      desde: 'procesador',
      hacia: 'perifericos/puerto-a',
      explicacion: 'Con una escritura normal en su dirección.',
    },
    {
      tipo: 'protege',
      desde: 'bus-privado/mpu',
      hacia: 'sram/memoria',
      explicacion: 'Si está encendida, para los accesos del programa que no permita ninguna región.',
    },
    {
      tipo: 'posee',
      desde: 'procesador',
      hacia: 'bus-privado',
      explicacion: 'Los lleva dentro, y para llegar a ellos no sale por ninguna puerta.',
    },
    {
      tipo: 'apunta',
      desde: 'bus-privado/vtor',
      hacia: 'codigo/flash',
      explicacion: 'Al empezar vale 0, y en un STM32 la flash se ve también desde ahí.',
      cita: CAMINOS,
    },
    {
      tipo: 'equivale',
      desde: 'ram-externa',
      hacia: 'sram',
      explicacion:
        'Las dos sirven para variables, y desde las dos se pueden ejecutar instrucciones. Aquí solo hay memoria si alguien la ha soldado en la placa.',
      cita: MAPA,
    },
    {
      tipo: 'equivale',
      desde: 'dispositivos-externos',
      hacia: 'perifericos',
      explicacion:
        'Las dos llevan a circuitos, y desde ninguna se ejecutan instrucciones. Cambia si el circuito está dentro o fuera del chip.',
      cita: MAPA,
    },
    {
      tipo: 'equivale',
      desde: 'fabricante',
      hacia: 'perifericos',
      explicacion: 'Arm le pone las mismas reglas que a los periféricos y deja que otro decida qué hay.',
      cita: MAPA,
    },
  ],
  recorridos: [
    {
      id: 'cifra-a-cifra',
      titulo: 'Leer una dirección cifra a cifra',
      pasos: [
        {
          pieza: 'perifericos',
          texto:
            'La primera cifra de `0x40020014` es un 4 y dice en qué armario está. Cada armario son 256 MiB.',
        },
        { pieza: 'perifericos', texto: 'La segunda es un 0 y elige el cajón de arriba, de 16 MiB.' },
        {
          pieza: 'perifericos',
          texto: 'La tercera, otro 0, es la primera de sus dieciséis casillas, y cada casilla es 1 MiB.',
        },
        {
          pieza: 'perifericos/puerto-a',
          texto:
            'Las cinco que quedan, 20014, son el byte 131\u202f092 de esa casilla. Ahí contesta el puerto A, con la palabra que maneja sus patas.',
        },
      ],
    },
    {
      id: 'una-suma-de-una-variable',
      titulo: 'Sumar 1 a una variable',
      pasos: [
        {
          pieza: 'codigo/flash',
          texto:
            'El procesador pide cuatro bytes de la flash, y en ellos vienen dos instrucciones, `ldr` y `adds`.',
        },
        {
          pieza: 'sram/memoria',
          texto:
            '`ldr` trae `pasos` de la SRAM, que vale 4. A la vez, por el otro camino, llegan las dos instrucciones siguientes.',
        },
        {
          pieza: 'procesador',
          texto: '`adds` hace 4 + 1 dentro del procesador, y para eso no hay que pedir ninguna dirección.',
        },
        { pieza: 'sram/memoria', texto: '`str` escribe el 5 en la misma dirección de la que salió el 4.' },
      ],
    },
    {
      id: 'el-programa-en-la-sram',
      titulo: 'Ejecutar una función que está en la SRAM',
      pasos: [
        {
          pieza: 'sram/memoria',
          texto:
            '`paso` se ha copiado a la SRAM, así que sus instrucciones vienen también por el camino del sistema.',
        },
        {
          pieza: 'sram',
          texto:
            'La que acaba de llegar, `ldr`, lee un número de la caja, que está en la misma memoria. La instrucción siguiente espera en la puerta.',
        },
        {
          pieza: 'sram/memoria',
          texto:
            'Cuando la lectura acaba, pasa la instrucción. Con `paso` en la flash habrían venido las dos a la vez.',
        },
      ],
    },
    {
      id: 'la-pila-por-delante',
      titulo: 'Quedarse sin pila con las variables detrás',
      pasos: [
        {
          pieza: 'sram/memoria',
          texto:
            'La pila está al principio de la SRAM y crece hacia la primera dirección. En `0x20000000` cabe todavía un registro.',
        },
        {
          pieza: 'codigo',
          texto:
            'El siguiente va cuatro bytes antes, en `0x1FFFFFFC`. Es la última casilla del armario 1, y allí no hay ninguna memoria.',
        },
        {
          pieza: 'procesador',
          texto:
            'Salta un fallo de bus. Las variables están al otro lado de la pila y no se ha pisado ninguna.',
        },
      ],
    },
    {
      id: 'encender-el-chip',
      titulo: 'Lo primero que se lee al encender',
      pasos: [
        {
          pieza: 'codigo/flash',
          texto:
            'Llega la corriente. El VTOR vale 0, y el procesador lee la palabra que hay en la dirección 0, que dice dónde empieza la pila.',
        },
        {
          pieza: 'codigo/flash',
          texto:
            'La segunda palabra, en la 4, dice dónde está la primera función. El último 1 no es de la dirección, es una marca que llevan todas las funciones de este procesador.',
        },
        {
          pieza: 'codigo/flash',
          texto:
            'Y la pide por su dirección de verdad, `0x0800008C`. Las dos palabras de antes eran de esta misma flash, que también se ve desde la 0.',
        },
      ],
    },
    {
      id: 'un-puntero-nulo',
      titulo: 'Leer con un puntero que vale 0',
      pasos: [
        {
          pieza: 'codigo',
          texto:
            '`p` vale 0 y el programa lee lo que hay allí. En el mapa, la 0 es una dirección como otra cualquiera.',
        },
        {
          pieza: 'codigo/flash',
          texto:
            'Contesta la flash con la primera palabra de la tabla. El programa recibe `0x20002000` y sigue como si fuera un dato suyo.',
        },
      ],
    },
    {
      id: 'leer-donde-no-hay-nada',
      titulo: 'Leer donde no hay nada',
      pasos: [
        {
          pieza: 'codigo',
          texto:
            '`0x0BADCAFE` cae en el primer armario, en una casilla vacía. El encargo sale por el camino del código y no contesta nadie.',
        },
        {
          pieza: 'procesador',
          texto:
            'El procesador deja la lectura en un fallo y apunta la dirección culpable en un registro suyo, el BFAR.',
        },
      ],
    },
    {
      id: 'escribir-donde-no-hay-nada',
      titulo: 'Escribir donde no hay nada',
      pasos: [
        {
          pieza: 'sram',
          texto:
            'El programa escribe ocho bytes en `0x30000000`, donde tampoco hay nada. El procesador los deja encargados.',
        },
        {
          pieza: 'procesador',
          texto:
            'Una escritura no trae ningún dato que haya que esperar, así que sigue con la instrucción siguiente.',
        },
        {
          pieza: 'procesador',
          texto:
            'El fallo llega tarde, cuando se está ejecutando otra cosa. El BFAR no vale, y la dirección de vuelta es de una función que no ha hecho nada malo.',
        },
        {
          pieza: 'procesador',
          texto:
            'Si se le pide que espere en cada escritura, va más despacio, pero el fallo señala la que lo ha provocado.',
        },
      ],
    },
    {
      id: 'una-bandera-perdida',
      titulo: 'Dos banderas en la misma palabra',
      pasos: [
        {
          pieza: 'sram/bits',
          texto:
            'El programa quiere encender la bandera 5. Lee la palabra entera, que vale 0, para cambiarle ese bit.',
        },
        { pieza: 'sram/bits', texto: 'Justo entonces salta una interrupción y enciende la bandera 0.' },
        {
          pieza: 'sram/bits',
          texto:
            'El programa sigue por donde iba y escribe su copia, con la 5 encendida y la 0 apagada. Una de las dos se ha perdido.',
        },
      ],
    },
    {
      id: 'una-bandera-con-su-alias',
      titulo: 'Las mismas banderas, cada una con su tecla',
      pasos: [
        {
          pieza: 'sram/alias',
          texto: 'El programa escribe un 1 en `0x22002014`, que es la dirección del bit 5 y de ningún otro.',
        },
        {
          pieza: 'sram/alias',
          texto:
            'Los circuitos leen la palabra, cambian ese bit y la vuelven a escribir, sin que nadie pueda ponerse en medio.',
        },
        {
          pieza: 'sram/alias',
          texto:
            'La interrupción hace lo mismo con el bit 0, en `0x22002000`. Las dos banderas se quedan encendidas.',
        },
      ],
    },
    {
      id: 'solo-cuenta-un-bit',
      titulo: 'Escribir 0x0E en una tecla',
      pasos: [
        {
          pieza: 'sram/alias',
          texto:
            'Las banderas 0 y 5 están encendidas, y el programa escribe `0x0E` en la tecla de la 5. En binario es 1110.',
        },
        {
          pieza: 'sram/alias',
          texto: 'Solo se mira el último bit, que es un 0, así que la bandera 5 se apaga.',
        },
        { pieza: 'sram/alias', texto: '`0xFF` acaba en 1 y la vuelve a encender.' },
        {
          pieza: 'sram/alias',
          texto: 'Si se lee la tecla, llega un 1. De las otras banderas de la palabra no trae nada.',
        },
      ],
    },
    {
      id: 'saltar-a-un-periferico',
      titulo: 'Ejecutar lo que hay en un periférico',
      pasos: [
        {
          pieza: 'perifericos',
          texto:
            'Un puntero a función estropeado vale `0x40020000`, y el procesador va a pedir allí su próxima instrucción.',
        },
        {
          pieza: 'procesador',
          texto:
            'En esta región no se ejecuta nada, y eso lo sabe él por la dirección. Por la puerta no sale nada y el programa acaba en un fallo.',
        },
      ],
    },
    {
      id: 'encender-una-pata',
      titulo: 'Poner una pata a 1',
      pasos: [
        {
          pieza: 'perifericos/alias',
          texto:
            '`0x42400294` está en los cajones de cartón. Es la tecla del bit 5 de `0x40020014`, la palabra de salida del puerto A.',
        },
        {
          pieza: 'perifericos/puerto-a',
          texto:
            'El 1 llega a la tecla. Al puerto le leen esa palabra y se la escriben con un solo bit cambiado.',
        },
        {
          pieza: 'perifericos/puerto-a',
          texto: 'La pata 5 pasa a 1 y las otras quince se quedan como estaban.',
        },
      ],
    },
    {
      id: 'escribir-la-palabra-entera',
      titulo: 'Escribir las 16 patas de una vez',
      pasos: [
        {
          pieza: 'perifericos/puerto-a',
          texto: 'Las patas 3 y 12 están a 1. En la palabra de salida, cada bit es una pata.',
        },
        {
          pieza: 'perifericos/puerto-a',
          texto:
            'El programa quiere encender la 5 y escribe `0x0020`. En ese número los bits 3 y 12 son ceros, y esas dos patas se apagan.',
        },
        {
          pieza: 'perifericos/puerto-a',
          texto:
            'Para respetarlas hay que leer antes la palabra, `0x1008`, y juntarle el bit. Se escribe `0x1028`.',
        },
      ],
    },
    {
      id: 'sin-reloj',
      titulo: 'Un puerto al que no le llega el reloj',
      pasos: [
        {
          pieza: 'perifericos/puerto-a',
          texto:
            'Al encender el chip, el puerto está sin reloj. La escritura sale igual, no hay ningún fallo y la pata no se mueve.',
        },
        {
          pieza: 'perifericos',
          texto:
            'El reloj lo reparte otro circuito, que contesta en `0x40023830`. Con un 1 en su primer bit se lo da al puerto A.',
        },
        {
          pieza: 'perifericos/puerto-a',
          texto: 'Con el reloj en marcha y la pata puesta como salida, la misma escritura la enciende.',
        },
      ],
    },
    {
      id: 'una-memoria-de-fuera',
      titulo: 'Una memoria soldada en la placa',
      pasos: [
        {
          pieza: 'ram-externa',
          texto:
            'Se suelda fuera del chip una memoria de 8 MiB que contesta a partir de `0x60000000`. En el cajón llena ocho casillas.',
        },
        {
          pieza: 'ram-externa',
          texto: 'El programa guarda en ella un 7 con la misma instrucción que usaría para la SRAM.',
        },
      ],
    },
    {
      id: 'una-pantalla-de-fuera',
      titulo: 'Dos órdenes a una pantalla',
      pasos: [
        {
          pieza: 'dispositivos-externos',
          texto:
            'La placa del LM3S8962, otro chip, lleva fuera una pantalla. Contesta a partir de `0xA0000000`, y lo primero que se le manda es que borre.',
        },
        {
          pieza: 'dispositivos-externos',
          texto:
            'Y después, una letra. En esta región las escrituras llegan en el orden del programa, y la A no se borra.',
        },
      ],
    },
    {
      id: 'mover-la-tabla',
      titulo: 'Cambiar de tabla sin apagar',
      pasos: [
        {
          pieza: 'bus-privado/vtor',
          texto:
            'El reloj avisa por tercera vez. Como el VTOR vale 0, el procesador busca en la tabla de la flash a qué función llamar.',
        },
        {
          pieza: 'bus-privado/vtor',
          texto:
            'El programa ha copiado la tabla a la SRAM con otra función en esa palabra. Ahora escribe en el VTOR dónde está la copia.',
        },
        {
          pieza: 'bus-privado/vtor',
          texto: 'En el cuarto aviso la palabra se lee de la SRAM, y se llama a la función nueva.',
        },
      ],
    },
    {
      id: 'sin-privilegios',
      titulo: 'Una tarea que no puede mover la tabla',
      pasos: [
        {
          pieza: 'procesador',
          texto: 'Una tarea que se ejecuta sin privilegios intenta escribir en el VTOR.',
        },
        {
          pieza: 'procesador',
          texto:
            'A los circuitos del procesador no llega. El VTOR sigue valiendo 0, y la tabla, en su sitio.',
        },
      ],
    },
    {
      id: 'una-region-prohibida',
      titulo: 'El mismo puntero nulo, con la MPU en marcha',
      pasos: [
        {
          pieza: 'bus-privado/mpu',
          texto:
            'El programa escribe en la MPU una región de 32 bytes que empieza en la 0 y en la que no se puede ni leer.',
        },
        {
          pieza: 'procesador',
          texto:
            'Cuando el puntero nulo pide la 0, la MPU no deja salir el acceso y en el MMFAR queda la dirección.',
        },
        {
          pieza: 'codigo/flash',
          texto:
            'En `0x08000000` la tabla se sigue pudiendo leer. La MPU compara el número que se pide, y no sabe que los dos llevan a la misma palabra.',
        },
      ],
    },
    {
      id: 'la-pila-llega-al-tope',
      titulo: 'Una pila que llega al trozo prohibido',
      pasos: [
        {
          pieza: 'sram/memoria',
          texto:
            'Detrás de las variables hay 32 bytes prohibidos, de `0x20000040` a `0x2000005F`. La pila viene bajando y ya va por `0x20000060`.',
        },
        {
          pieza: 'bus-privado/mpu',
          texto:
            'El registro siguiente iría a `0x2000005C`, que está dentro. La MPU lo para, y las variables se quedan como estaban.',
        },
      ],
    },
    {
      id: 'el-dma-no-pregunta',
      titulo: 'Escribir sin pasar por la MPU',
      pasos: [
        {
          pieza: 'bus-privado/mpu',
          texto:
            'Una región de solo lectura guarda `pasos`. El programa intenta escribir un 9 y la MPU lo para.',
        },
        {
          pieza: 'sram/memoria',
          texto:
            'El DMA copia datos por su cuenta y lleva mal una dirección. A él no lo mira la MPU, y `pasos` vale 9.',
        },
      ],
    },
    {
      id: 'otro-chip',
      titulo: 'El mismo mapa en otro chip',
      pasos: [
        {
          pieza: 'codigo/flash',
          texto:
            'En el STM32F429, la flash llena dos casillas a partir de `0x08000000`, y la SRAM, un trozo de otra.',
        },
        {
          pieza: 'codigo/flash',
          texto:
            'En el LM3S8962 la flash empieza en la 0 y no llena ni una. La SRAM y los circuitos del procesador siguen donde estaban.',
        },
      ],
    },
  ],
};

export default lamina;
