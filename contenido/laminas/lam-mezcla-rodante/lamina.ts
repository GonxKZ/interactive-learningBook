import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const ONEIL = '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree';
const PARTES: Cita = { recurso: ONEIL, lugar: '§2, p. 4' };
const PASO: Cita = { recurso: ONEIL, lugar: '§2, pp. 4-5' };
const CURSOR: Cita = { recurso: ONEIL, lugar: '§2.1, p. 6' };
const SITIO_NUEVO: Cita = { recurso: ONEIL, lugar: '§2.1, p. 7' };
const RECUPERAR: Cita = { recurso: ONEIL, lugar: '§4.2, pp. 24-25' };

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
    porQue: 'Meter una fila aquí no cuesta ningún acceso al disco.',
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
    queEs: 'Las filas de C₀ cuyas claves caen dentro de la hoja que se está mezclando.',
    porQue: 'Son las que van a compartir el viaje de esa hoja. Cuantas más haya, a menos le sale a cada una.',
    cifras: [
      {
        nombre: 'Filas nuevas por hoja',
        valor: 'unas diez',
        matiz: 'con la cuenta del artículo, 250 filas por hoja y C₁ 25 veces mayor que C₀',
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
    queEs: 'La hoja vieja por la que va la mezcla, con sus filas en orden.',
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
    queEs: 'La hoja que se está escribiendo, con filas viejas de C₁ y nuevas de C₀.',
    porQue:
      'Se llena del todo antes de empezar otra. Nadie va a venir a meter una fila en medio, así que no hay que dejar hueco.',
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
      'Se quedan hasta el siguiente punto de control. Si la luz se va antes, con ellos se puede volver a empezar.',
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
  {
    id: 'disco/punto-de-control',
    padre: 'disco',
    nombre: 'El punto de control',
    ingles: 'checkpoint',
    categoria: 'implementacion',
    queEs: 'Una copia de C₀, con unas notas de por dónde iba todo cuando se hizo.',
    porQue: 'Después de un corte se empieza por aquí, y del registro solo se lee lo que llegó más tarde.',
    sinElla: 'Habría que leer el registro desde el primer día.',
    cita: RECUPERAR,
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
      explicacion: 'Las filas nuevas salen de C₀ y entran en la hoja nueva, en su orden.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/se-vacia/hoja',
      hacia: 'memoria/se-llena/hoja',
      explicacion:
        'Las filas viejas se copian a la hoja nueva, salvo las que tengan una versión más reciente.',
    },
    {
      tipo: 'copia',
      desde: 'memoria/se-vacia',
      hacia: 'disco/por-mezclar',
      explicacion: 'El bloque siguiente se lee entero, 64 hojas en un solo viaje.',
    },
    {
      tipo: 'copia',
      desde: 'disco/recien-escritos',
      hacia: 'memoria/se-llena',
      explicacion: 'Cuando se llena, va al disco de una vez, a un sitio libre.',
    },
    {
      tipo: 'invalida',
      desde: 'disco/recien-escritos',
      hacia: 'disco/viejos',
      explicacion: 'Lo que dicen los bloques nuevos sustituye a lo que decían los viejos.',
    },
    {
      tipo: 'controla',
      desde: 'cursor',
      hacia: 'memoria/c0/tramo',
      explicacion: 'Por dónde va el cursor decide qué filas de C₀ salen ahora.',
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
    {
      tipo: 'copia',
      desde: 'disco/punto-de-control',
      hacia: 'memoria/c0',
      explicacion: 'Cada cierto tiempo se copia C₀ entera en el disco.',
    },
    {
      tipo: 'controla',
      desde: 'disco/punto-de-control',
      hacia: 'disco/registro',
      explicacion: 'Dice a partir de qué fila hay que leer después de un corte.',
    },
    {
      tipo: 'controla',
      desde: 'disco/punto-de-control',
      hacia: 'disco/viejos',
      explicacion: 'Con cada uno, los bloques viejos que había hasta entonces quedan libres.',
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
          texto: 'En C₀ hay unas diez filas que caen entre las claves de esa hoja.',
        },
        {
          pieza: 'memoria/se-llena/hoja',
          texto: 'Se juntan en orden en la hoja nueva. Si se llena, se empieza otra.',
        },
        {
          pieza: 'memoria/c0',
          texto: 'Esas filas se quitan de C₀, que vuelve a tener sitio para lo que llegue.',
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
          texto:
            'El de antes se guarda por si se va la luz. Después del próximo punto de control, su sitio valdrá para otro.',
        },
      ],
    },
    {
      id: 'dos-filas',
      titulo: 'Eva y Leo pagan a la vez',
      pasos: [
        {
          pieza: 'disco/registro',
          texto:
            'Eva y Leo pagan en el mismo momento, y sus dos filas se apuntan seguidas al final del registro.',
        },
        {
          pieza: 'memoria/c0',
          texto:
            'En C₀ va cada una al sitio de su cuenta. La de Eva cae un poco por delante del cursor, y la de Leo, un poco por detrás.',
        },
        {
          pieza: 'memoria/se-llena/hoja',
          texto: 'El cursor llega enseguida a la de Eva y se la lleva a la hoja nueva.',
        },
        {
          pieza: 'disco/recien-escritos',
          texto: 'Un segundo después está en el disco, con las demás de su bloque.',
        },
        {
          pieza: 'memoria/c0',
          texto:
            'La de Leo sigue donde estaba. El cursor tiene que llegar al final y volver a empezar, y en el banco del capítulo eso son más de seis horas.',
        },
      ],
    },
    {
      id: 'fin-de-vuelta',
      titulo: 'El cursor llega a la última cuenta',
      pasos: [
        {
          pieza: 'cursor',
          texto:
            'El cursor llega a la cuenta más alta. C₁ está escrito de nuevo de punta a punta, y en la mesa no queda ninguna hoja.',
        },
        {
          pieza: 'disco/punto-de-control',
          texto: 'Se hace un punto de control, y con él queda libre toda la fila de atrás.',
        },
        {
          pieza: 'cursor',
          texto:
            'Salta a la cuenta más baja y empieza otra vuelta. Ahí es donde más filas hay esperando en C₀.',
        },
        {
          pieza: 'disco/por-mezclar',
          texto:
            'A mitad de esta vuelta, las dos filas del disco han cambiado de papel. Se lee de la de delante y se escribe en la de atrás.',
        },
      ],
    },
    {
      id: 'buscar',
      titulo: 'Ada pide sus movimientos',
      pasos: [
        {
          pieza: 'memoria/c0',
          texto: 'Ada abre la aplicación. Se mira primero en C₀, donde están los últimos que ha hecho.',
        },
        {
          pieza: 'disco/por-mezclar',
          texto:
            'Los demás están en C₁. El cursor no ha llegado a su cuenta, así que valen los de siempre. Se trae esa hoja sola, sin el resto del bloque.',
        },
        {
          pieza: 'memoria/c0',
          texto:
            'Unas horas después vuelve a mirar. El cursor ya ha pasado por su cuenta, y en C₀ no hay casi nada suyo.',
        },
        {
          pieza: 'disco/recien-escritos',
          texto: 'Lo que había en C₀ está ahora en la hoja nueva, que ocupa otro sitio del disco.',
        },
      ],
    },
    {
      id: 'buscar-en-la-hoja',
      titulo: 'Noa pide justo la hoja que se está mezclando',
      pasos: [
        {
          pieza: 'memoria/se-vacia/hoja',
          texto:
            'Mientras se juntan, las dos hojas están cerradas. Unas filas ya están en la nueva, y otras siguen solo en la vieja.',
        },
        {
          pieza: 'memoria/se-vacia/hoja',
          texto: 'Noa pide sus movimientos, que caen justo ahí, y le toca esperar.',
        },
        {
          pieza: 'memoria/se-llena/hoja',
          texto:
            'La vieja se gasta y se abren los candados. Lo de Noa está en la hoja nueva, y como está en la memoria no hay que ir al disco.',
        },
        {
          pieza: 'memoria/se-llena',
          texto:
            'La hoja pasa a su bloque, que todavía no se ha escrito. Si Noa vuelve a mirar, se lee de aquí.',
        },
      ],
    },
    {
      id: 'borrar',
      titulo: 'Borrar una fila que ya está en el disco',
      pasos: [
        {
          pieza: 'memoria/c0',
          texto:
            'A Sara le han apuntado dos veces un pago. La fila que sobra está en el disco, en la cuenta acabada en 035, y no se va a buscarla. Se deja en C₀ una marca con su misma clave.',
        },
        {
          pieza: 'memoria/c0',
          texto:
            'Cuando Sara mira sus movimientos, la búsqueda se encuentra antes con la marca, y el pago repetido ya no sale.',
        },
        {
          pieza: 'memoria/se-vacia/hoja',
          texto:
            'El cursor llega a su cuenta. La marca sale de C₀ con las demás, y en la hoja vieja está la fila que borra.',
        },
        {
          pieza: 'memoria/se-llena/hoja',
          texto: 'Al juntarlas se anulan una a otra, y a la hoja nueva no pasa ninguna de las dos.',
        },
        {
          pieza: 'disco/viejos',
          texto: 'En el bloque viejo la fila sigue estando, hasta que se escriba otro encima.',
        },
      ],
    },
    {
      id: 'guardar',
      titulo: 'Se hace un punto de control',
      pasos: [
        {
          pieza: 'disco/punto-de-control',
          texto:
            'La mezcla acaba la hoja que tiene en la mesa y se para. C₀ se copia entera en el disco, y mientras tanto las filas nuevas esperan.',
        },
        {
          pieza: 'disco/recien-escritos',
          texto:
            'Los dos bloques que había en la memoria se escriben como están, el uno a medio llenar y el otro a medio vaciar.',
        },
        {
          pieza: 'disco/punto-de-control',
          texto:
            'Se anota hasta qué fila del registro llega la copia, por dónde va el cursor y qué sitios del disco están libres.',
        },
        {
          pieza: 'disco',
          texto: 'Los bloques viejos que se guardaban ya no hacen falta, y en sus sitios se puede escribir.',
        },
      ],
    },
    {
      id: 'se-va-la-luz',
      titulo: 'Se va la luz a mitad de la vuelta',
      pasos: [
        {
          pieza: 'memoria',
          texto: 'Se va la luz. De la memoria no queda nada, ni siquiera por dónde iba el cursor.',
        },
        {
          pieza: 'disco/punto-de-control',
          texto:
            'Al volver, se carga la copia de C₀ que había en el disco y se pone el cursor donde estaba entonces, dos bloques más atrás.',
        },
        {
          pieza: 'disco/registro',
          texto: 'Se lee el registro desde la señal, y las filas que habían llegado después vuelven a C₀.',
        },
        {
          pieza: 'disco/por-mezclar',
          texto:
            'Los dos bloques nuevos que se escribieron después del punto se dan por no hechos. Los viejos de los que salieron siguen ahí, y se vuelven a mezclar.',
        },
        {
          pieza: 'cursor',
          texto: 'Al cabo de un rato, el cursor está donde lo pilló el corte. No falta ninguna fila.',
        },
      ],
    },
    {
      id: 'encima-de-lo-viejo',
      titulo: 'Se va la luz, y se estaba escribiendo encima de lo viejo',
      pasos: [
        {
          pieza: 'disco/recien-escritos',
          texto: 'Supón que cada bloque nuevo se escribiera encima del viejo, para no gastar más sitio.',
        },
        {
          pieza: 'disco/recien-escritos',
          texto:
            'La luz se va a mitad del último, que se queda medio nuevo y medio viejo. En la mitad nueva hay también filas de C₀, así que no están todas las que había debajo. Las que faltan iban en la otra mitad.',
        },
        {
          pieza: 'disco/registro',
          texto:
            'El registro devuelve las filas que acababan de llegar. Las que se han pisado llevaban días en C₁, y en el registro ya no están.',
        },
        {
          pieza: 'disco/viejos',
          texto: 'Escribiendo en otro sitio, el viejo sigue entero y se puede volver a empezar por él.',
        },
      ],
    },
    {
      id: 'menos-memoria',
      titulo: 'C₀ con la quinta parte de memoria',
      pasos: [
        {
          pieza: 'memoria/c0',
          texto:
            'En C₀ cabe ahora la quinta parte, así que el cursor tiene que pasar por cada cuenta cinco veces más a menudo.',
        },
        {
          pieza: 'memoria/c0/tramo',
          texto: 'Cuando llega a una hoja, solo hay dos filas esperándola.',
        },
        {
          pieza: 'memoria/se-llena/hoja',
          texto: 'Para meter esas dos se vuelven a escribir otras 248 que no han cambiado.',
        },
        {
          pieza: 'disco/recien-escritos',
          texto:
            'En cada vuelta se escribe C₁ entero, igual que antes, y ahora hay que dar cinco vueltas en el tiempo de una.',
        },
      ],
    },
  ],
  omite: [
    'C₀ está en miniatura, y cada bolita son unas diecisiete filas. Las cuentas se han sorteado.',
    'Los nodos que hay por encima de las hojas. También se escriben en sitios nuevos, y tienen sus propios bloques a medio vaciar y a medio llenar.',
    'Las partes intermedias. Con más de dos hay una mezcla como esta entre cada una y la siguiente, y van todas a la vez.',
    'Los bloques nuevos tienen aquí una fila para ellos, y así se ven los dos a la vez. En un disco van cayendo en los sitios que han quedado libres un rato antes.',
  ],
  fuentes: [PARTES, PASO, CURSOR, SITIO_NUEVO, RECUPERAR],
};

export default lamina;
