import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const ONEIL = '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree';
const PARTES: Cita = { recurso: ONEIL, lugar: '§2, p. 4' };
const PASO: Cita = { recurso: ONEIL, lugar: '§2, pp. 4-5' };
const CURSOR: Cita = { recurso: ONEIL, lugar: '§2.1, p. 6' };
const SITIO_NUEVO: Cita = { recurso: ONEIL, lugar: '§2.1, p. 7' };

const piezas: readonly Pieza[] = [
  {
    id: 'memoria',
    padre: null,
    nombre: 'La memoria',
    categoria: 'ilustracion',
    queEs: 'Lo que se pierde si se va la luz. Aquí están C₀ y los dos bloques con los que se trabaja.',
    porQue: 'Mezclar es comparar claves, y para compararlas hay que tenerlas en la memoria.',
    cita: PARTES,
  },
  {
    id: 'memoria/c0',
    padre: 'memoria',
    nombre: 'C₀',
    ingles: 'C0 component',
    categoria: 'implementacion',
    queEs: 'El árbol pequeño que recibe todo lo que llega.',
    porQue: 'Meter una entrada aquí no cuesta ningún acceso al disco.',
    sinElla: 'Cada fila tendría que ir directamente a su hoja del disco, como en un árbol B.',
    detalle: [
      'Puede ser un AVL o un árbol 2-3. Como no va al disco, sus nodos no tienen que medir una página.',
      'Donde más filas esperan es justo delante del cursor, porque es la parte por la que hace más tiempo que no pasa.',
    ],
    termino: 'memtable',
    cita: PARTES,
  },
  {
    id: 'memoria/c0/tramo',
    padre: 'memoria/c0',
    nombre: 'El tramo que toca',
    categoria: 'implementacion',
    queEs: 'Las entradas de C₀ cuyas claves caen dentro de la hoja que se está mezclando.',
    porQue: 'Son las que van a compartir el viaje de esa hoja. Cuantas más haya, a menos le sale a cada una.',
    cifras: [
      {
        nombre: 'Entradas por hoja',
        valor: 'unas diez',
        matiz: 'con 250 entradas por página y C₁ 25 veces mayor que C₀',
        categoria: 'ilustracion',
        cita: { recurso: ONEIL, lugar: '§3, p. 9' },
      },
    ],
    cita: PASO,
  },
  {
    id: 'memoria/se-vacia',
    padre: 'memoria',
    nombre: 'El bloque que se vacía',
    ingles: 'emptying block',
    categoria: 'implementacion',
    queEs: 'Un bloque de hojas viejas de C₁ que se ha traído del disco.',
    porQue:
      'Se traen muchas hojas de una vez porque colocar el brazo cuesta lo mismo para una que para todas.',
    sinElla: 'Habría que ir al disco a por cada hoja, y se perdería el ahorro de leer seguido.',
    cifras: [
      { nombre: 'Tamaño', valor: '256 KB', categoria: 'implementacion', cita: PARTES },
      { nombre: 'Hojas que caben', valor: '64', matiz: 'de 4 KB', categoria: 'ilustracion' },
    ],
    cita: PASO,
  },
  {
    id: 'memoria/se-vacia/hoja',
    padre: 'memoria/se-vacia',
    nombre: 'La hoja que se lee',
    categoria: 'implementacion',
    queEs: 'La hoja vieja por la que va la mezcla, con sus entradas en orden.',
    porQue: 'La mezcla avanza de hoja en hoja, y en cada paso solo mira esta.',
    cita: PASO,
  },
  {
    id: 'memoria/se-llena',
    padre: 'memoria',
    nombre: 'El bloque que se llena',
    ingles: 'filling block',
    categoria: 'implementacion',
    queEs: 'Un bloque que empieza vacío y va recibiendo las hojas ya mezcladas.',
    porQue: 'Se espera a que esté completo para escribirlo en el disco de una vez.',
    sinElla: 'Cada hoja mezclada iría al disco por su cuenta, en una escritura suelta.',
    cita: PASO,
  },
  {
    id: 'memoria/se-llena/hoja',
    padre: 'memoria/se-llena',
    nombre: 'La hoja nueva',
    categoria: 'implementacion',
    queEs: 'La hoja que se está escribiendo, con entradas viejas de C₁ y nuevas de C₀.',
    porQue:
      'Se llena del todo antes de empezar otra. Nadie va a venir a meter una entrada en medio, así que no hay que dejar hueco.',
    cita: PASO,
  },
  {
    id: 'cursor',
    padre: null,
    nombre: 'El cursor',
    ingles: 'merge cursor',
    categoria: 'implementacion',
    queEs: 'La clave por la que va la mezcla.',
    porQue:
      'Avanza de la menor a la mayor y vuelve a empezar. Lo que ha dejado atrás está recién escrito, y lo que tiene delante sigue como en la vuelta anterior.',
    sinElla: 'No se sabría qué parte de C₀ se puede quitar porque ya está en el disco.',
    termino: 'mezcla-rodante',
    cita: CURSOR,
  },
  {
    id: 'disco',
    padre: null,
    nombre: 'El disco',
    categoria: 'ilustracion',
    queEs: 'Donde está C₁, el árbol grande.',
    porQue: 'Guardar un megabyte aquí costaba en 1995 cien veces menos que en la memoria.',
    cifras: [
      {
        nombre: 'Precio de 1 MB',
        valor: '1 $ en el disco y 100 $ en la memoria',
        matiz: 'en 1995',
        categoria: 'observacion',
        cita: { recurso: ONEIL, lugar: '§3.1, p. 12' },
      },
    ],
    cita: PARTES,
  },
  {
    id: 'disco/recien-escritos',
    padre: 'disco',
    nombre: 'Los bloques nuevos',
    categoria: 'implementacion',
    queEs: 'Las hojas de C₁ por las que ya ha pasado el cursor en esta vuelta.',
    porQue: 'Están en un sitio distinto del que ocupaban, uno detrás de otro.',
    cita: SITIO_NUEVO,
  },
  {
    id: 'disco/por-mezclar',
    padre: 'disco',
    nombre: 'Los bloques por mezclar',
    categoria: 'implementacion',
    queEs: 'Las hojas de C₁ a las que el cursor no ha llegado todavía.',
    porQue: 'Siguen valiendo. Una búsqueda de una clave de este tramo las lee como siempre.',
    cita: CURSOR,
  },
  {
    id: 'disco/viejos',
    padre: 'disco',
    nombre: 'Los bloques viejos',
    categoria: 'implementacion',
    queEs: 'Las versiones anteriores de lo que ya se ha mezclado.',
    porQue:
      'Se quedan hasta que lo nuevo está a salvo en el disco. Si la luz se va antes, con ellas se puede volver a empezar.',
    sinElla: 'Un corte a mitad de una escritura estropearía la única copia que había.',
    detalle: [
      'Quedan libres enteros, porque el cursor ha pasado por todo el bloque. Se pueden reaprovechar sin leerlos.',
    ],
    cita: SITIO_NUEVO,
  },
  {
    id: 'disco/registro',
    padre: 'disco',
    nombre: 'El registro',
    ingles: 'log',
    categoria: 'implementacion',
    queEs: 'El archivo donde se apunta cada fila antes de meterla en C₀.',
    porQue: 'C₀ desaparece en un corte de luz, y con el registro se rehace.',
    sinElla: 'Se perderían todas las filas que no hubieran llegado a C₁.',
    termino: 'registro-de-escritura-anticipada',
    cita: PARTES,
  },
];

const lamina: Lamina = {
  id: 'lam-mezcla-rodante',
  titulo: 'La mezcla rodante, a mitad de una vuelta',
  pregunta: '¿Cómo pasan las filas de la memoria al disco sin ir a buscar cada página?',
  piezas,
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'memoria/c0/tramo',
      hacia: 'memoria/se-llena/hoja',
      explicacion: 'Las entradas nuevas salen de C₀ y entran en la hoja nueva, en su orden.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/se-vacia/hoja',
      hacia: 'memoria/se-llena/hoja',
      explicacion:
        'Las entradas viejas se copian a la hoja nueva, salvo las que tengan una versión más reciente.',
    },
    {
      tipo: 'copia',
      desde: 'disco/por-mezclar',
      hacia: 'memoria/se-vacia',
      explicacion: 'El bloque siguiente se lee entero, 64 hojas en un solo viaje.',
    },
    {
      tipo: 'copia',
      desde: 'memoria/se-llena',
      hacia: 'disco/recien-escritos',
      explicacion: 'Cuando se llena, va al disco de una vez, a un sitio libre.',
    },
    {
      tipo: 'invalida',
      desde: 'disco/recien-escritos',
      hacia: 'disco/viejos',
      explicacion: 'En cuanto lo nuevo está escrito, los bloques de los que salió dejan de valer.',
    },
    {
      tipo: 'controla',
      desde: 'cursor',
      hacia: 'memoria/c0/tramo',
      explicacion: 'Por dónde va el cursor decide qué entradas de C₀ salen ahora.',
    },
    {
      tipo: 'controla',
      desde: 'cursor',
      hacia: 'memoria/se-vacia/hoja',
      explicacion: 'El cursor va por la misma clave en C₀ y en C₁.',
    },
    {
      tipo: 'protege',
      desde: 'disco/registro',
      hacia: 'memoria/c0',
      explicacion: 'Lo que hay en C₀ está también apuntado aquí, y se puede rehacer.',
    },
  ],
  recorridos: [
    {
      id: 'un-paso',
      titulo: 'Un paso de la mezcla',
      pasos: [
        {
          pieza: 'cursor',
          texto: 'El cursor está en mitad de las claves. A su izquierda, C₁ ya está hecho de nuevo.',
        },
        { pieza: 'memoria/se-vacia/hoja', texto: 'Se toma la hoja vieja que toca.' },
        {
          pieza: 'memoria/c0/tramo',
          texto: 'En C₀ hay unas diez entradas que caen entre las claves de esa hoja.',
        },
        {
          pieza: 'memoria/se-llena/hoja',
          texto: 'Se juntan en orden en la hoja nueva. Si se llena, se empieza otra.',
        },
        {
          pieza: 'memoria/c0',
          texto: 'Esas entradas se quitan de C₀, que vuelve a tener sitio para lo que llegue.',
        },
      ],
    },
    {
      id: 'un-bloque',
      titulo: 'La vida de un bloque',
      pasos: [
        { pieza: 'disco/por-mezclar', texto: 'Un bloque de C₁ espera a que llegue el cursor.' },
        { pieza: 'memoria/se-vacia', texto: 'Se trae entero a la memoria y se va leyendo hoja a hoja.' },
        {
          pieza: 'memoria/se-llena',
          texto: 'Lo que tenía, con lo nuevo, va pasando a otro bloque.',
        },
        { pieza: 'disco/recien-escritos', texto: 'El nuevo se llena y se escribe en un sitio libre.' },
        {
          pieza: 'disco/viejos',
          texto: 'El de antes ya no hace falta. Su sitio queda libre para otro bloque.',
        },
      ],
    },
  ],
  omite: [
    'C₀ está en miniatura, y cada bolita son unas diecisiete filas. Las cuentas se han sorteado.',
    'Los nodos que hay por encima de las hojas. También se escriben en sitios nuevos, y tienen sus propios bloques a medio vaciar y a medio llenar.',
    'Las partes intermedias. Con más de dos hay una mezcla como esta entre cada una y la siguiente, y van todas a la vez.',
    'Las búsquedas que llegan mientras se mezcla, y cómo se evita que lean una hoja a medio cambiar.',
  ],
  fuentes: [PARTES, PASO, CURSOR, SITIO_NUEVO],
};

export default lamina;
