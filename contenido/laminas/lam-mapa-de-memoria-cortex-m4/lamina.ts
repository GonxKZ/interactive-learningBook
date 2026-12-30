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
const REGLAS = arm('§2.2.3, tabla 2-11, p. 2-14');
const ALIAS_DE_LA_SRAM = arm('§2.2.5, tabla 2-13, p. 2-16');
const ALIAS_DE_LOS_PERIFERICOS = arm('§2.2.5, tabla 2-14, p. 2-16');

const lamina: Lamina = {
  id: 'lam-mapa-de-memoria-cortex-m4',
  titulo: 'Los 4 GiB de direcciones de un Cortex-M4',
  pregunta: '¿Qué contesta en cada dirección, y cuántas de ellas llevan a algo?',
  omite: [
    'Las regiones están a escala entre ellas y las memorias están a escala dentro de su región. La flash ocupa la parte que le toca de su medio gigabyte, y por eso casi no se ve.',
    'El puerto A, el VTOR y la MPU se dibujan mucho más grandes de lo que les toca, porque a su escala no se verían. El puerto A es 32 veces más ancho.',
    'Del STM32F429 solo salen la flash, la SRAM y el puerto A. Lleva muchos más periféricos.',
    'La flash aparece repetida desde la dirección 0 cuando el chip arranca, y aquí no se dibuja.',
    'Los alias de los bits y la MPU son opcionales. Quien fabrica el chip puede no ponerlos.',
  ],
  fuentes: [MAPA, REGLAS, st],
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
      porQue: 'Es la única parte del chip que sabe qué hacer cuando vuelve la corriente.',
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
        'Al ser memoria normal, el procesador puede cambiar el orden de los accesos o adelantar lecturas si el programa no lo nota.',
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
      queEs: 'Una palabra de 4 bytes por cada bit del primer megabyte. No es otra memoria.',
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
      tipo: 'apunta',
      desde: 'bus-privado/vtor',
      hacia: 'codigo/flash',
      explicacion: 'Al empezar vale 0, y en un STM32 la flash se ve también desde ahí.',
      cita: { recurso: 'brown-2016-discovering-stm32', lugar: 'cap. 2, p. 36' },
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
      id: 'una-suma-de-una-variable',
      titulo: 'Sumar 1 a una variable',
      pasos: [
        { pieza: 'codigo/flash', texto: 'El procesador lee la instrucción que carga la variable.' },
        { pieza: 'sram/memoria', texto: 'La variable está en la SRAM, y de ahí pasa a un registro.' },
        {
          pieza: 'codigo/flash',
          texto: 'Mientras llegaba, por el otro camino ya venía la instrucción de sumar.',
        },
        { pieza: 'procesador', texto: 'Suma dentro del procesador, sin tocar ninguna memoria.' },
        { pieza: 'sram/memoria', texto: 'Escribe el resultado en la misma dirección de la que lo leyó.' },
      ],
    },
    {
      id: 'encender-una-pata',
      titulo: 'Poner una pata a 1',
      pasos: [
        { pieza: 'procesador', texto: 'Escribe un 1 en 0x42400294.' },
        { pieza: 'perifericos/alias', texto: 'Esa dirección es un alias. Es la palabra de un solo bit.' },
        {
          pieza: 'perifericos/puerto-a',
          texto: 'El hardware cambia el bit 5 de 0x40020014, la palabra con los datos de salida del puerto.',
        },
      ],
    },
  ],
};

export default lamina;
