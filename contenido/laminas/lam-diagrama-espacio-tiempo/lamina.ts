import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const REGLAS: Cita = { recurso: 'lamport-1978-time-clocks', lugar: 'p. 2 y figura 1' };
const MARCAS: Cita = { recurso: 'lamport-1978-time-clocks', lugar: 'p. 3' };
const VECTORES: Cita = {
  recurso: '16_pap_1989_mattern_virtual_time_global_states_vector_clocks',
  lugar: '§7 y §8, pp. 7-9',
};

/** Los sucesos, las marcas y los vectores son los que imprime `ver.py tabla`. */
const piezas: readonly Pieza[] = [
  {
    id: 'escalera',
    padre: null,
    nombre: 'Los peldaños',
    categoria: 'observacion',
    queEs:
      'Un peldaño por número. Cada suceso está en el más bajo que deja por debajo todo lo que ocurrió antes que él, y ese número es su marca de Lamport.',
    porQue: 'Siguiendo los hilos siempre se sube.',
    sinElla:
      'Los hilos dirían lo mismo de cada pareja. Lo que no habría es con qué poner los nueve sucesos en una sola fila.',
    termino: 'reloj-de-lamport',
    cita: MARCAS,
  },
  {
    id: 'norte',
    padre: null,
    nombre: 'La máquina del norte',
    categoria: 'ilustracion',
    queEs: 'Una alfombra que sube por la escalera, con lo que pasa en ella. Tiene tres sucesos.',
    porQue: 'Dentro de una máquina siempre se sabe qué fue antes. Basta con seguir su hilo.',
    cita: REGLAS,
  },
  {
    id: 'norte/pregunta',
    padre: 'norte',
    nombre: 'Ana pregunta',
    categoria: 'observacion',
    queEs:
      'Marca 1, vector (1, 0, 0). Las tres columnas cuentan lo que se conoce del norte, del sur y del este.',
    porQue: 'Es lo primero que ocurre aquí, y todavía no se sabe nada de las otras dos.',
  },
  {
    id: 'norte/envio',
    padre: 'norte',
    nombre: 'Sale la copia de la pregunta',
    categoria: 'observacion',
    queEs: 'Marca 2, vector (2, 0, 0). El mensaje se lleva las dos cosas.',
    porQue: 'Sin ellas, el sur no podría poner a la llegada un número mayor.',
    cita: MARCAS,
  },
  {
    id: 'norte/errata',
    padre: 'norte',
    nombre: 'Ana corrige una errata',
    categoria: 'observacion',
    queEs: 'Marca 3, vector (3, 0, 0).',
    porQue: 'De aquí no sale ningún hilo. Nadie más se entera, y es concurrente con casi todo.',
  },
  {
    id: 'sur',
    padre: null,
    nombre: 'La máquina del sur',
    categoria: 'ilustracion',
    queEs: 'Otra alfombra, con tres sucesos. Su reloj de cuarzo va atrasado, y aquí da lo mismo.',
    porQue:
      'Lo alto que está un suceso no es la hora a la que pasó. Es la marca, y solo depende de los hilos que llevan a él.',
  },
  {
    id: 'sur/llegada',
    padre: 'sur',
    nombre: 'Llega la pregunta',
    categoria: 'observacion',
    queEs: 'Marca 3, vector (2, 1, 0).',
    porQue: 'El contador estaba a cero y el mensaje traía un 2, así que salta al 3.',
    termino: 'reloj-de-lamport',
    cita: MARCAS,
  },
  {
    id: 'sur/respuesta',
    padre: 'sur',
    nombre: 'Bea contesta',
    categoria: 'observacion',
    queEs: 'Marca 4, vector (2, 2, 0).',
    porQue:
      'El 2 de la primera casilla dice que ha visto la pregunta y no la errata, que es la tercera del norte.',
    termino: 'reloj-vectorial',
    cita: VECTORES,
  },
  {
    id: 'sur/envio',
    padre: 'sur',
    nombre: 'Sale la respuesta',
    categoria: 'observacion',
    queEs: 'Marca 5, vector (2, 3, 0).',
    porQue: 'Con ella viaja también lo que el sur sabe del norte.',
  },
  {
    id: 'este',
    padre: null,
    nombre: 'La máquina del este',
    categoria: 'ilustracion',
    queEs: 'La tercera alfombra. Nunca le llega nada directamente del norte.',
    porQue: 'Aun así acaba sabiendo de él, por lo que le cuenta el sur.',
  },
  {
    id: 'este/foto',
    padre: 'este',
    nombre: 'Caro sube una foto',
    categoria: 'observacion',
    queEs: 'Marca 1, vector (0, 0, 1).',
    porQue:
      'Al este aún no le ha llegado nada ni ha salido nada de él, así que es concurrente con todo lo del norte y lo del sur.',
  },
  {
    id: 'este/llegada',
    padre: 'este',
    nombre: 'Llega la respuesta',
    categoria: 'observacion',
    queEs: 'Marca 6, vector (2, 3, 2).',
    porQue: 'De golpe se entera de cinco sucesos, dos del norte y tres del sur.',
    cita: VECTORES,
  },
  {
    id: 'este/gracias',
    padre: 'este',
    nombre: 'Caro da las gracias',
    categoria: 'observacion',
    queEs: 'Marca 7, vector (2, 3, 3).',
    porQue: 'Su marca es la mayor. No quiere decir que lo haya visto todo, porque le falta la errata.',
  },
];

const lamina: Lamina = {
  id: 'lam-diagrama-espacio-tiempo',
  titulo: 'Quién ha podido influir en quién',
  pregunta: '¿De qué sucesos se puede llegar a cuáles siguiendo los hilos, sin bajar nunca?',
  piezas,
  relaciones: [
    {
      tipo: 'precede',
      desde: 'norte/pregunta',
      hacia: 'norte/envio',
      explicacion: 'Son de la misma máquina.',
    },
    { tipo: 'precede', desde: 'norte/envio', hacia: 'norte/errata', explicacion: 'Son de la misma máquina.' },
    {
      tipo: 'precede',
      desde: 'norte/envio',
      hacia: 'sur/llegada',
      explicacion: 'Un mensaje no puede llegar antes de salir. Es el único que sale del norte.',
    },
    {
      tipo: 'precede',
      desde: 'sur/llegada',
      hacia: 'sur/respuesta',
      explicacion: 'Bea contesta después de leerla.',
    },
    { tipo: 'precede', desde: 'sur/respuesta', hacia: 'sur/envio', explicacion: 'Son de la misma máquina.' },
    {
      tipo: 'precede',
      desde: 'sur/envio',
      hacia: 'este/llegada',
      explicacion: 'Con este mensaje llega al este lo del sur y lo del norte.',
    },
    { tipo: 'precede', desde: 'este/foto', hacia: 'este/llegada', explicacion: 'Son de la misma máquina.' },
    {
      tipo: 'precede',
      desde: 'este/llegada',
      hacia: 'este/gracias',
      explicacion: 'Son de la misma máquina.',
    },
    {
      tipo: 'necesita',
      desde: 'norte',
      hacia: 'escalera',
      explicacion: 'Sus tres sucesos van seguidos, del primer peldaño al tercero.',
    },
    {
      tipo: 'necesita',
      desde: 'sur',
      hacia: 'escalera',
      explicacion:
        'Empieza en el tercero, porque lo primero que le pasa es recibir un mensaje que salió del segundo.',
    },
    {
      tipo: 'necesita',
      desde: 'este',
      hacia: 'escalera',
      explicacion: 'Salta del primero al sexto. El mensaje que le llega ahí salió del quinto.',
    },
  ],
  recorridos: [
    {
      id: 'de-la-pregunta-a-las-gracias',
      titulo: 'De la pregunta a las gracias',
      pasos: [
        { pieza: 'norte/pregunta', texto: 'El contador del norte estaba en cero. La pregunta es el 1.' },
        {
          pieza: 'norte/envio',
          texto: 'Mandar la copia cuenta como otro suceso, el 2. El mensaje se lleva ese número.',
        },
        {
          pieza: 'sur/llegada',
          texto: 'En el sur no había pasado nada. El mensaje trae un 2, así que la llegada es el 3.',
        },
        { pieza: 'sur/envio', texto: 'Bea contesta en el 4 y su respuesta sale del 5, ahora hacia el este.' },
        { pieza: 'este/llegada', texto: 'El este iba por el 1. Le llega un 5 y salta al 6.' },
        {
          pieza: 'este/gracias',
          texto: 'Las gracias son el 7. Hay camino desde la pregunta, y el número ha subido en cada paso.',
        },
      ],
    },
    {
      id: 'la-ha-leido',
      titulo: '¿Ha leído Bea la pregunta?',
      pasos: [
        {
          pieza: 'norte/pregunta',
          texto: 'La pregunta tiene 1, 0, 0 y la respuesta, 2, 2, 0. En ninguna columna gana la pregunta.',
        },
        {
          pieza: 'sur/respuesta',
          texto:
            'Basta con la columna del norte. La pregunta fue lo primero que pasó allí, y Bea conoce dos cosas.',
        },
      ],
    },
    {
      id: 'la-errata-se-queda-sola',
      titulo: '¿Se puede ir de la errata a la respuesta?',
      pasos: [
        {
          pieza: 'norte/errata',
          texto: 'Es lo último del norte, y de aquí no sale ningún mensaje.',
        },
        {
          pieza: 'norte/envio',
          texto: 'El mensaje salió un peldaño más abajo. Para cogerlo habría que bajar, y eso no vale.',
        },
        {
          pieza: 'sur/respuesta',
          texto:
            'La errata gana en la columna del norte, 3 contra 2, y la respuesta en la del sur. Ninguna va antes.',
        },
      ],
    },
    {
      id: 'corregir-antes-de-mandar',
      titulo: 'Corregir antes de mandar',
      pasos: [
        {
          pieza: 'norte/errata',
          texto: 'Ana corrige y después manda la copia. La errata es ahora el 2 y el envío, el 3.',
        },
        {
          pieza: 'sur/respuesta',
          texto: 'Todo lo del sur sube un peldaño. Bea conoce tres cosas del norte, y la errata es una.',
        },
        {
          pieza: 'norte/errata',
          texto: 'La errata tiene 2, 0, 0 y la respuesta, 3, 2, 0. Ahora sí va antes.',
        },
      ],
    },
    {
      id: 'se-corta-la-red',
      titulo: 'Se corta la red entre el norte y el sur',
      pasos: [
        {
          pieza: 'norte/envio',
          texto: 'El mensaje sale con su 2 y se queda por el camino. En el norte no cambia nada.',
        },
        {
          pieza: 'sur/respuesta',
          texto:
            'Bea no tiene a qué contestar y escribe otra cosa. Su contador estaba en cero, y lleva un 1.',
        },
        {
          pieza: 'este/llegada',
          texto: 'Lo de Bea llega al este y es el 3. En la columna del norte trae un cero.',
        },
        {
          pieza: 'norte/pregunta',
          texto: 'Entre la pregunta y las gracias ya no hay camino. Cada una gana en alguna columna.',
        },
      ],
    },
    {
      id: 'se-para-el-sur',
      titulo: 'Se para la máquina del sur',
      pasos: [
        {
          pieza: 'sur/respuesta',
          texto: 'Bea contesta y la máquina se apaga. El contador se queda en el 4, y su respuesta no sale.',
        },
        {
          pieza: 'este/gracias',
          texto: 'Al este no le llega nada. Caro escribe otra cosa y lleva un 2.',
        },
        {
          pieza: 'sur/envio',
          texto: 'Esta vez el sur funciona y se pierde el mensaje. En el este hay los mismos números.',
        },
      ],
    },
    {
      id: 'ponerlos-en-fila',
      titulo: 'Ponerlos todos en una fila',
      pasos: [
        {
          pieza: 'este/foto',
          texto: 'En el primer peldaño hay dos. Por orden alfabético, el este va antes que el norte.',
        },
        {
          pieza: 'norte/errata',
          texto: 'En el tercero también hay dos, y el norte va antes que el sur.',
        },
        {
          pieza: 'este/gracias',
          texto: 'Cualquiera que tenga los números saca esta misma fila sin preguntar a nadie.',
        },
        {
          pieza: 'norte/pregunta',
          texto: 'Con el norte por delante en los empates, la foto es la segunda. También vale.',
        },
      ],
    },
    {
      id: 'una-llamada-de-telefono',
      titulo: 'Caro llama a Bea por teléfono',
      pasos: [
        {
          pieza: 'este/gracias',
          texto: 'Caro da las gracias, llama a Bea y le dice que ya está resuelto.',
        },
        {
          pieza: 'sur',
          texto: 'Bea cierra la pregunta. El sur iba por el 5, así que es el 6, y las gracias eran el 7.',
        },
        {
          pieza: 'este/gracias',
          texto: 'Las columnas tampoco lo ven. Para el foro, ninguna de las dos va antes.',
        },
      ],
    },
    {
      id: 'cortar-el-dibujo',
      titulo: 'Lo que ha pasado y lo que no',
      pasos: [
        {
          pieza: 'escalera',
          texto: 'Se corta por detrás del tercer peldaño. Han pasado los cinco que están encendidos.',
        },
        {
          pieza: 'sur/respuesta',
          texto: 'La raya puede ir torcida. Esta vale, porque todo lo que ha llegado había salido antes.',
        },
        {
          pieza: 'sur/llegada',
          texto: 'La pregunta ha llegado al sur y en el norte no ha salido. Así no ha estado el foro nunca.',
        },
      ],
    },
  ],
  omite: [
    'La hora a la que ocurrió cada cosa. La pregunta y la foto están en el mismo peldaño, y entre las dos podrían haber pasado horas.',
    'Las copias que el norte y el sur le deben a los demás. En el foro de verdad, cada mensaje iría a las otras dos máquinas.',
  ],
  fuentes: [REGLAS, MARCAS, VECTORES],
};

export default lamina;
