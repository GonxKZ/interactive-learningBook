import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const TEXTO =
  'gcc -O2 -fstack-protector-strong -U_FORTIFY_SOURCE -D_FORTIFY_SOURCE=3 -fcf-protection=full copia.c -o copia';

/** El tramo de la única línea en el que está ese texto. */
const donde = (texto: string): Tramo => {
  const principio = TEXTO.indexOf(texto) + 1;
  return { linea: 1, columna: principio, lineaFinal: 1, columnaFinal: principio + texto.length };
};

const SOK = (lugar: string) => ({ recurso: '04-paper-2013-szekeres-sok-2013', lugar });

const diseccion: Diseccion = {
  id: 'dis-las-protecciones-al-compilar',
  titulo: 'Las protecciones que se piden al compilar',
  pregunta: '¿Qué pide cada opción, y cómo se quita?',
  gramatica: 'bash',
  texto: `${TEXTO}\n`,
  seLee:
    'Compila optimizando, pon canario donde haya arrays, olvida el valor que tuviera _FORTIFY_SOURCE y dale un 3, marca los destinos de los saltos y deja el programa en copia.',
  tramos: {
    orden: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: TEXTO.length + 1 }],
    'orden/optimizar': [donde('-O2')],
    'orden/canario': [donde('-fstack-protector-strong')],
    'orden/quitar': [donde('-U_FORTIFY_SOURCE')],
    'orden/definir': [donde('-D_FORTIFY_SOURCE=3')],
    'orden/saltos': [donde('-fcf-protection=full')],
  },
  piezas: [
    {
      id: 'orden',
      padre: null,
      nombre: 'La orden entera',
      categoria: 'implementacion',
      queEs: 'Compila `copia.c` con las tres protecciones que pone GCC en el código.',
      porQue:
        'En Ubuntu vienen puestas sin pedirlas. Aquí se escriben todas para poder quitarlas de una en una.',
      detalle: [
        'Las otras dos defensas del capítulo no salen aquí. Que la pila no se ejecute lo pide el enlazador, y las direcciones al azar las pone Linux al arrancar el programa.',
      ],
    },
    {
      id: 'orden/optimizar',
      padre: 'orden',
      nombre: '`-O2`',
      categoria: 'implementacion',
      queEs: 'Pide que optimice.',
      porQue: '`_FORTIFY_SOURCE` necesita saber cuánto mide cada destino, y eso lo averigua el optimizador.',
      sinElla: 'Las copias se quedan sin comprobar, aunque se defina la macro. El canario sigue funcionando.',
    },
    {
      id: 'orden/canario',
      padre: 'orden',
      nombre: '`-fstack-protector-strong`',
      categoria: 'implementacion',
      queEs:
        'Pone canario en las funciones con arrays propios y en las que reparten direcciones de sus variables.',
      porQue: 'Son las que se pueden desbordar. En las demás sería gastar tiempo para nada.',
      sinElla: 'Con `-fno-stack-protector` no hay canario en ninguna.',
      detalle: ['`-fstack-protector-all` lo pone en todas.'],
      termino: 'canario',
      cita: SOK('pág. 12, §VIII.B'),
    },
    {
      id: 'orden/quitar',
      padre: 'orden',
      nombre: '`-U_FORTIFY_SOURCE`',
      categoria: 'implementacion',
      queEs: 'Olvida esa macro si ya estaba definida. La `U` es de *undefine*.',
      porQue: 'Así se parte de cero, traiga lo que traiga el compilador.',
      detalle: ['Si va sola, sin la opción siguiente, apaga las comprobaciones.'],
    },
    {
      id: 'orden/definir',
      padre: 'orden',
      nombre: '`-D_FORTIFY_SOURCE=3`',
      categoria: 'implementacion',
      queEs: 'Define la macro con el valor 3, como si el archivo empezara por `#define _FORTIFY_SOURCE 3`.',
      porQue:
        'Las cabeceras de la biblioteca de C la miran. Con ella cambian `memcpy`, `strcpy` y otras por versiones que reciben el tamaño del destino.',
      sinElla: 'Se llama a las funciones de siempre, que copian lo que se les diga.',
      detalle: [
        'El número dice cuánto se esfuerza. Con 3 vale también un tamaño que solo se sabe al ejecutar, como el de un `malloc(n)`.',
      ],
    },
    {
      id: 'orden/saltos',
      padre: 'orden',
      nombre: '`-fcf-protection=full`',
      categoria: 'implementacion',
      queEs:
        'Marca con `endbr64` las funciones a las que se puede llegar por un puntero, y apunta en el ejecutable que admite pila sombra.',
      porQue: 'Un procesador que sepa vigilar los saltos necesita saber cuáles son buenos.',
      sinElla:
        'Con `-fcf-protection=none` no hay marcas. Los rayos X de este capítulo se han hecho así, para que estorben menos.',
      cita: { recurso: 'intel-2026-sdm-vol1', lugar: '§18.1.2' },
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'orden/definir',
      hacia: 'orden/optimizar',
      explicacion: 'Sin optimizar, la macro no hace nada.',
    },
    {
      tipo: 'precede',
      desde: 'orden/quitar',
      hacia: 'orden/definir',
      explicacion: 'Primero se olvida el valor que hubiera y después se da el nuevo.',
    },
    {
      tipo: 'describe',
      desde: 'orden/canario',
      hacia: 'orden',
      explicacion: 'Se puede quitar sin tocar las otras dos.',
    },
    {
      tipo: 'describe',
      desde: 'orden/saltos',
      hacia: 'orden',
      explicacion: 'Deja marcas en el código que solo usan algunos procesadores.',
    },
  ],
  recorridos: [
    {
      id: 'de-la-mas-temprana-a-la-mas-tardia',
      titulo: 'En qué momento actúa cada una',
      pasos: [
        { pieza: 'orden/definir', texto: 'Antes de copiar. Si no cabe, no se copia.' },
        { pieza: 'orden/canario', texto: 'Al terminar la función, antes de volver.' },
        { pieza: 'orden/saltos', texto: 'Al saltar, y solo en un procesador que lo mire.' },
      ],
    },
  ],
  fuentes: [SOK('págs. 6 y 12')],
};

export default diseccion;
