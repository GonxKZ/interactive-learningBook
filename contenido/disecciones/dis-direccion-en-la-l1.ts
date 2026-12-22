import type { Diseccion } from '#dominio/anatomia/diseccion.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const AMD = 'amd-2023-sog-zen4-57647';

/** Un trozo de una línea: de la primera columna a la que va justo detrás de la última. */
const de = (linea: number, columna: number, columnaFinal: number): Tramo => ({
  linea,
  columna,
  lineaFinal: linea,
  columnaFinal,
});

const diseccion: Diseccion = {
  id: 'dis-direccion-en-la-l1',
  titulo: 'La dirección 0x7ffd3fc4 vista por la L1 de datos',
  pregunta: '¿Qué parte de una dirección elige el conjunto, cuál reconoce la línea y cuál encuentra el byte?',
  gramatica: 'txt',
  texto: '0x7ffd3fc4\n0111 1111 1111 1101 0011 1111 1100 0100\n',
  seLee:
    'Los seis bits de la derecha valen 4, así que el dato empieza en el byte 4 de su línea. Los seis siguientes valen 63, y la línea está en el conjunto 63, el último. Con el resto, 0x7ffd3, se comprueba que la línea que hay allí es esta.',
  tramos: {
    hexadecimal: [de(1, 1, 11)],
    'hexadecimal/arriba': [de(1, 3, 8)],
    'hexadecimal/abajo': [de(1, 8, 11)],
    binario: [de(2, 1, 40)],
    'binario/etiqueta': [de(2, 1, 25)],
    'binario/indice': [de(2, 26, 30), de(2, 31, 33)],
    'binario/desplazamiento': [de(2, 33, 35), de(2, 36, 40)],
  },
  piezas: [
    {
      id: 'hexadecimal',
      padre: null,
      nombre: 'La dirección en hexadecimal',
      categoria: 'ilustracion',
      queEs: 'Un número que dice de qué byte de la memoria se habla. Cada cifra resume cuatro bits.',
      porQue: 'En hexadecimal se lee mejor que en binario, y con esta L1 el corte cae entre dos cifras.',
      detalle: [
        'Una dirección de este procesador tiene más bits. Los que faltan por la izquierda son ceros.',
      ],
    },
    {
      id: 'hexadecimal/arriba',
      padre: 'hexadecimal',
      nombre: 'Las cifras de delante',
      categoria: 'implementacion',
      queEs: 'Todas menos las tres últimas. Son la etiqueta.',
      porQue: 'Dos direcciones que solo se diferencian aquí caen en el mismo conjunto.',
      detalle: ['Sumar 4096, que es `0x1000`, cambia estas cifras y deja quietas las tres de atrás.'],
    },
    {
      id: 'hexadecimal/abajo',
      padre: 'hexadecimal',
      nombre: 'Las tres últimas cifras',
      categoria: 'implementacion',
      queEs: 'Doce bits, seis de índice y seis de desplazamiento.',
      porQue:
        'Dicen en qué sitio de la caché hay que buscar. Si coinciden en dos direcciones, las dos quieren el mismo conjunto y el mismo byte.',
    },
    {
      id: 'binario',
      padre: null,
      nombre: 'La misma dirección en binario',
      categoria: 'ilustracion',
      queEs: 'Los mismos treinta y dos bits, de cuatro en cuatro.',
      porQue: 'El corte entre índice y desplazamiento cae en medio de una cifra hexadecimal, y aquí se ve.',
    },
    {
      id: 'binario/etiqueta',
      padre: 'binario',
      nombre: 'La etiqueta',
      ingles: 'tag',
      categoria: 'implementacion',
      queEs: 'Los bits del 12 en adelante. Se guardan al lado de la línea.',
      porQue:
        'En el conjunto 63 puede estar cualquiera de las líneas que acaban en `fc0`, y son millones. La etiqueta dice cuál es la que hay.',
      sinElla:
        'La caché entregaría la línea que hubiera en el conjunto, fuera la pedida o no, y el programa leería el dato de otro.',
      cifras: [
        { nombre: 'Aquí vale', valor: '0x7ffd3', categoria: 'ilustracion' },
        { nombre: 'Bits', valor: 'del 12 en adelante', categoria: 'implementacion' },
      ],
      termino: 'cache',
    },
    {
      id: 'binario/indice',
      padre: 'binario',
      nombre: 'El índice',
      ingles: 'index',
      categoria: 'implementacion',
      queEs: 'Los bits del 11 al 6. Son un número del 0 al 63 y eligen conjunto.',
      porQue: 'Con él se sabe dónde mirar antes de haber mirado nada.',
      sinElla: 'Habría que comparar la etiqueta con las 512 líneas de la caché en cada acceso.',
      cifras: [
        { nombre: 'Aquí vale', valor: '63', categoria: 'ilustracion' },
        {
          nombre: 'Bits',
          valor: '6 (del 11 al 6)',
          categoria: 'implementacion',
          cita: { recurso: AMD, lugar: '§2.6.2.3, p. 19' },
        },
      ],
      termino: 'asociatividad-de-cache',
    },
    {
      id: 'binario/desplazamiento',
      padre: 'binario',
      nombre: 'El desplazamiento',
      ingles: 'offset',
      categoria: 'implementacion',
      queEs: 'Los seis bits de la derecha. Dicen en qué byte de la línea empieza el dato.',
      porQue: 'La caché guarda líneas de 64 bytes y el programa ha pedido cuatro. Con esto se sabe cuáles.',
      detalle: [
        'Si el dato empieza en el byte 62 y ocupa cuatro, se sale de la línea y hay que leer dos.',
        'Para decidir si es un acierto no hace falta mirarlo.',
      ],
      cifras: [
        { nombre: 'Aquí vale', valor: '4', categoria: 'ilustracion' },
        { nombre: 'Bits', valor: '6 (del 5 al 0)', categoria: 'implementacion' },
      ],
      termino: 'linea-de-cache',
    },
  ],
  relaciones: [
    {
      tipo: 'equivale',
      desde: 'hexadecimal',
      hacia: 'binario',
      explicacion: 'Es el mismo número escrito en dos bases.',
    },
    {
      tipo: 'equivale',
      desde: 'hexadecimal/arriba',
      hacia: 'binario/etiqueta',
      explicacion: 'Cinco cifras hexadecimales son estos veinte bits.',
    },
    {
      tipo: 'alimenta',
      desde: 'hexadecimal/abajo',
      hacia: 'binario/indice',
      explicacion: 'De estos doce bits, los seis primeros son el índice.',
    },
    {
      tipo: 'alimenta',
      desde: 'hexadecimal/abajo',
      hacia: 'binario/desplazamiento',
      explicacion: 'De estos doce bits, los seis últimos son el desplazamiento.',
    },
    {
      tipo: 'precede',
      desde: 'binario/indice',
      hacia: 'binario/etiqueta',
      explicacion:
        'Primero se va al conjunto que dice el índice y después se compara la etiqueta con las que hay allí.',
    },
    {
      tipo: 'precede',
      desde: 'binario/etiqueta',
      hacia: 'binario/desplazamiento',
      explicacion:
        'Cuando se sabe en qué vía está la línea, el desplazamiento saca de ella los bytes que se han pedido.',
    },
  ],
  recorridos: [
    {
      id: 'buscar-la-direccion',
      titulo: 'Buscar 0x7ffd3fc4 en la L1 de datos',
      pasos: [
        {
          pieza: 'binario/indice',
          texto: 'Los bits del 11 al 6 son `111111`, que en decimal es 63. Se abre el conjunto 63.',
        },
        {
          pieza: 'binario/etiqueta',
          texto: 'De las ocho vías de ese conjunto, se busca la que tenga guardada la etiqueta `0x7ffd3`.',
        },
        {
          pieza: 'binario/desplazamiento',
          texto: 'Si alguna la tiene, `000100` dice que el dato empieza en el byte 4 de su línea.',
        },
      ],
    },
    {
      id: 'sumar-4096',
      titulo: 'Sumarle 4096',
      pasos: [
        {
          pieza: 'hexadecimal/arriba',
          texto: '4096 es `0x1000`. La dirección pasa a ser `0x7ffd4fc4`, y aquí cambia una cifra.',
        },
        { pieza: 'hexadecimal/abajo', texto: 'Estas tres siguen siendo `fc4`.' },
        {
          pieza: 'binario/indice',
          texto: 'El índice es el mismo, así que la dirección nueva compite por el conjunto 63 con la vieja.',
        },
      ],
    },
  ],
  fuentes: [
    { recurso: AMD, lugar: '§2.6.2 y §2.6.2.3, pp. 17 a 19' },
    { recurso: 'cmu-15213-2015-12-cache-memories', lugar: 'p. 7' },
  ],
};

export default diseccion;
