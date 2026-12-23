import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const GCC = (lugar: string) => ({ recurso: '06-2026-gcc-using-gnu-compiler-collection', lugar });
const INTEL = { recurso: 'intel-2025-sdm-vol2a', lugar: 'IN, pág. 3-448' };

const TEXTO = '__asm__ volatile("inl %1, %0" : "=a"(dato) : "d"(puerto));';

/** El tramo de la única línea en el que está ese texto. */
const donde = (texto: string): Tramo => {
  const principio = TEXTO.indexOf(texto) + 1;
  return { linea: 1, columna: principio, lineaFinal: 1, columnaFinal: principio + texto.length };
};

const diseccion: Diseccion = {
  id: 'dis-un-puerto-desde-c',
  titulo: 'Una instrucción con sus operandos, en medio de C',
  pregunta: '¿Cómo sabe el compilador de dónde sale el puerto y adónde va lo que se lea?',
  gramatica: 'c',
  texto: `${TEXTO}\n`,
  seLee:
    'Pon aquí la instrucción inl. Antes, deja el puerto en el registro de. Después, lo que haya en a es el valor de dato.',
  tramos: {
    orden: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: TEXTO.length + 1 }],
    'orden/volatile': [donde('volatile')],
    'orden/plantilla': [donde('"inl %1, %0"')],
    'orden/plantilla/instruccion': [donde('inl')],
    'orden/plantilla/huecos': [donde('%1, %0')],
    'orden/salidas': [donde('"=a"(dato)')],
    'orden/salidas/registro': [donde('"=a"')],
    'orden/entradas': [donde('"d"(puerto)')],
    'orden/entradas/registro': [donde('"d"')],
  },
  piezas: [
    {
      id: 'orden',
      padre: null,
      nombre: 'La orden entera',
      categoria: 'implementacion',
      queEs:
        'Mete una instrucción de ensamblador entre las que genera el compilador, y le dice qué lee y qué escribe.',
      porQue:
        'C no tiene ninguna manera de escribir `in` ni `out`. Son instrucciones de una sola familia de procesadores.',
      detalle: [
        'Es una extensión de GCC que Clang también entiende. En `cli` no hacían falta operandos, porque esa instrucción no lee ni escribe nada del programa.',
      ],
    },
    {
      id: 'orden/volatile',
      padre: 'orden',
      nombre: '`volatile`',
      categoria: 'implementacion',
      queEs: 'Le prohíbe al compilador quitar la instrucción o hacerla una sola vez si aparece en un bucle.',
      porQue:
        'Leer un puerto dos veces puede dar dos respuestas distintas, y el compilador no lo sabe. Sin esta palabra supondría que el resultado solo depende de `puerto`.',
      sinElla: 'Si nadie usara `dato`, la lectura del puerto desaparecería del programa.',
      cita: GCC('§6.11.2.1, pág. 737'),
    },
    {
      id: 'orden/plantilla',
      padre: 'orden',
      nombre: 'La plantilla',
      categoria: 'implementacion',
      queEs: 'El texto que acabará en el ensamblador, con huecos para los operandos.',
      porQue: 'El compilador no la entiende. Rellena los huecos, la copia y sigue.',
    },
    {
      id: 'orden/plantilla/instruccion',
      padre: 'orden/plantilla',
      nombre: '`inl`',
      categoria: 'implementacion',
      queEs: 'Lee 32 bits de un puerto. El invitado del reloj escribía `in` con `%al` al lado, y eso son 8.',
      porQue: 'Para pedir un número de páginas hacen falta más de 256 valores.',
    },
    {
      id: 'orden/plantilla/huecos',
      padre: 'orden/plantilla',
      nombre: '`%1, %0`',
      categoria: 'implementacion',
      queEs: 'Los operandos, contados en el orden en que están detrás. `%0` es `dato` y `%1` es `puerto`.',
      porQue: 'Así la plantilla no depende de qué registros se acaben usando.',
      detalle: ['En esta escritura, el destino va a la derecha. Se lee «del puerto `%1` a `%0`».'],
      sinElla:
        'Habría que escribir los registros a mano y cruzar los dedos para que coincidan con las listas.',
    },
    {
      id: 'orden/salidas',
      padre: 'orden',
      nombre: 'Lo que sale',
      categoria: 'implementacion',
      queEs: 'La lista de lo que escribe la instrucción, detrás de los primeros dos puntos.',
      porQue: 'Le dice al compilador que `dato` tiene un valor nuevo y dónde encontrarlo.',
      sinElla: 'La variable `dato` se quedaría con lo que tuviera.',
    },
    {
      id: 'orden/salidas/registro',
      padre: 'orden/salidas',
      nombre: '`"=a"`',
      categoria: 'implementacion',
      queEs: 'El registro, `eax`. El signo igual dice que solo se escribe.',
      porQue: '`in` deja siempre lo que lee en ese registro. No se puede elegir otro.',
      cita: INTEL,
    },
    {
      id: 'orden/entradas',
      padre: 'orden',
      nombre: 'Lo que entra',
      categoria: 'implementacion',
      queEs: 'La lista de lo que lee la instrucción, detrás de los segundos dos puntos.',
      porQue: 'El compilador tiene que poner `puerto` en su sitio antes de ejecutarla.',
      sinElla: 'En el registro del puerto habría cualquier cosa, y se leería de un puerto al azar.',
    },
    {
      id: 'orden/entradas/registro',
      padre: 'orden/entradas',
      nombre: '`"d"`',
      categoria: 'implementacion',
      queEs: 'El registro `dx`. El tamaño lo pone la variable, que es de 16 bits.',
      porQue: '`in` busca ahí el número del puerto cuando no va escrito dentro de la propia instrucción.',
    },
  ],
  relaciones: [
    {
      tipo: 'protege',
      desde: 'orden/volatile',
      hacia: 'orden/plantilla/instruccion',
      explicacion: 'El compilador no puede quitarla ni juntar dos en una.',
    },
    {
      tipo: 'controla',
      desde: 'orden/salidas/registro',
      hacia: 'orden/salidas',
      explicacion: 'Dice de qué registro se saca el valor nuevo de `dato`.',
    },
    {
      tipo: 'controla',
      desde: 'orden/entradas/registro',
      hacia: 'orden/entradas',
      explicacion: 'Dice en qué registro hay que dejar `puerto`.',
    },
    {
      tipo: 'alimenta',
      desde: 'orden/entradas',
      hacia: 'orden/plantilla/huecos',
      explicacion: 'Su registro ocupa el hueco `%1`.',
    },
    {
      tipo: 'alimenta',
      desde: 'orden/salidas',
      hacia: 'orden/plantilla/huecos',
      explicacion: 'Su registro ocupa el hueco `%0`.',
    },
    {
      tipo: 'necesita',
      desde: 'orden/plantilla/instruccion',
      hacia: 'orden/entradas',
      explicacion: 'Sin el puerto no sabe a quién preguntar.',
    },
    {
      tipo: 'necesita',
      desde: 'orden/plantilla/instruccion',
      hacia: 'orden/salidas',
      explicacion: 'Lo que lee tiene que acabar en una variable de C.',
    },
  ],
  recorridos: [
    {
      id: 'preguntar-cuantas',
      titulo: 'El invitado pregunta cuántas páginas le piden',
      pasos: [
        { pieza: 'orden/entradas', texto: 'El compilador deja `0x90` en `dx`.' },
        {
          pieza: 'orden/plantilla/instruccion',
          texto: 'El procesador ejecuta `inl` y sale de la máquina virtual. El anfitrión deja un 8192.',
        },
        { pieza: 'orden/salidas/registro', texto: 'Al volver, el 8192 está en `eax`.' },
        { pieza: 'orden/salidas', texto: 'El compilador lo toma como el valor de `dato`.' },
      ],
    },
  ],
  fuentes: [GCC('§6.11.2, pág. 735'), INTEL],
};

export default diseccion;
