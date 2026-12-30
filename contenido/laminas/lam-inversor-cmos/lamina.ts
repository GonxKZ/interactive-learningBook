import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const valvano = (lugar: string) => ({ recurso: 'valvano-2014-ebook-c04-digital-logic', lugar });

interface Clase {
  readonly id: 'pmos' | 'nmos';
  readonly nombre: string;
  readonly lado: string;
  readonly con: 0 | 1;
  readonly queEs: string;
  readonly porQue: string;
  readonly sinElla: string;
}

/** Los dos transistores tienen las mismas cinco partes y se diferencian en cuándo se forma el canal. */
const transistor = ({ id, nombre, lado, con, queEs, porQue, sinElla }: Clase): readonly Pieza[] => [
  {
    id,
    padre: null,
    nombre,
    categoria: 'ilustracion',
    queEs,
    porQue,
    sinElla,
    termino: 'transistor',
    cita: valvano('§4.2, figura 4.4'),
  },
  {
    id: `${id}/mando`,
    padre: id,
    nombre: `Mando del ${nombre}`,
    ingles: 'gate',
    categoria: 'ilustracion',
    queEs: 'La placa conductora que está encima del óxido. Es el terminal que decide.',
    porQue:
      'Junto con el óxido y el silicio forma un condensador, y es la carga que se le pone lo que actúa sobre el canal.',
    sinElla: 'El transistor no tendría forma de recibir órdenes.',
    detalle: [
      'En primera aproximación no circula corriente por él. Lo que cuesta es cargarlo y descargarlo, y por eso una puerta tarda más cuantas más puertas tiene detrás.',
    ],
    cita: valvano('§4.2'),
  },
  {
    id: `${id}/oxido`,
    padre: id,
    nombre: `Óxido del ${nombre}`,
    ingles: 'gate oxide',
    categoria: 'ilustracion',
    queEs: 'Una capa aislante muy fina entre el mando y el silicio.',
    porQue: 'Deja actuar al campo eléctrico y no deja pasar la carga. Es la O de MOS.',
    sinElla:
      'La corriente de la entrada se iría por el transistor y la puerta anterior no podría mantener su nivel.',
  },
  {
    id: `${id}/canal`,
    padre: id,
    nombre: `Canal del ${nombre}`,
    ingles: 'channel',
    categoria: 'ilustracion',
    queEs:
      'La zona del silicio, justo debajo del óxido, por la que pasa la corriente cuando el transistor conduce.',
    porQue: `Es el interruptor propiamente dicho. En este transistor se forma cuando el mando tiene un ${con}.`,
    sinElla: 'La fuente y el drenador no se unirían nunca.',
  },
  {
    id: `${id}/fuente`,
    padre: id,
    nombre: `Fuente del ${nombre}`,
    ingles: 'source',
    categoria: 'ilustracion',
    queEs: `El extremo del camino que está unido ${lado}.`,
    porQue: 'La tensión del mando se mide respecto a ella. De esa diferencia depende que haya canal.',
    sinElla: 'La salida no tendría de dónde tomar su tensión.',
  },
  {
    id: `${id}/drenador`,
    padre: id,
    nombre: `Drenador del ${nombre}`,
    ingles: 'drain',
    categoria: 'ilustracion',
    queEs: 'El extremo del camino que está unido a la salida.',
    porQue: 'Por él llega a la salida la tensión que hay en la fuente, cuando hay canal.',
    sinElla: 'El transistor conduciría hacia ninguna parte.',
  },
];

/** Por dónde pasa la carga: al subir la salida llega de la alimentación, y al bajarla se va a tierra. */
const CAMINOS = [
  ['alimentacion', 'pmos/fuente', 'De aquí sale la tensión de un 1 entero.'],
  ['pmos/fuente', 'pmos/drenador', 'Los une el canal, y solo mientras lo haya.'],
  ['pmos/drenador', 'salida', 'Sube la salida hasta la alimentación.'],
  ['salida', 'nmos/drenador', 'La carga que había en la salida se va por aquí cuando toca un 0.'],
  ['nmos/drenador', 'nmos/fuente', 'Cruza el canal, y solo mientras lo haya.'],
  ['nmos/fuente', 'tierra', 'Aquí acaba, y la salida se queda a 0 V.'],
] as const;

const lamina: Lamina = {
  id: 'lam-inversor-cmos',
  titulo: 'Un inversor CMOS',
  pregunta:
    '¿Cómo ponen dos transistores en la salida lo contrario de lo que hay en la entrada, sin gastar cuando están quietos?',
  omite: [
    'Las proporciones no son las de ningún chip, y el óxido está dibujado mucho más grueso de lo que le toca para que se vea.',
    'No dibuja cómo se aísla un transistor del otro dentro del silicio ni con qué se fabrica cada zona.',
    'Cuando cuenta lo que hace un canal, levanta el mando y el óxido, que están siempre encima, para que se vea.',
    'No dibuja la fuga. Un transistor cortado deja escapar un poco de corriente.',
    'El paso de un nivel a otro está simplificado. Mientras la entrada cambia hay un momento en el que conducen los dos.',
  ],
  fuentes: [valvano('§4.2, figura 4.4'), { recurso: 'dive-into-systems-2020-c5-gates', lugar: '§5.3' }],
  piezas: [
    {
      id: 'entrada',
      padre: null,
      nombre: 'Entrada',
      categoria: 'ilustracion',
      queEs: 'El hilo que llega al mando de los dos transistores a la vez.',
      porQue:
        'Que los dos reciban la misma orden es lo que hace que uno conduzca cuando el otro está cortado.',
      sinElla: 'Los mandos se quedarían al aire y no se sabría qué transistor conduce.',
    },
    {
      id: 'alimentacion',
      padre: null,
      nombre: 'Alimentación',
      ingles: 'VDD',
      categoria: 'ilustracion',
      queEs: 'El metal que está a la tensión más alta. De él salen los unos.',
      porQue: 'La tensión de un 1 sale siempre de aquí, por mucho ruido que traiga la entrada.',
      sinElla: 'La salida podría bajar a 0, pero nada la subiría.',
    },
    ...transistor({
      id: 'pmos',
      nombre: 'pMOS',
      lado: 'a la alimentación',
      con: 0,
      queEs: 'El transistor de arriba. Conduce cuando la entrada es un 0.',
      porQue:
        'Va arriba porque deja pasar enteros los unos. Puesto abajo, dejaría los ceros a un umbral de tierra.',
      sinElla:
        'Haría falta una resistencia en su lugar, y gastaría corriente todo el tiempo que la salida estuviera a 0.',
    }),
    {
      id: 'salida',
      padre: null,
      nombre: 'Salida',
      categoria: 'ilustracion',
      queEs: 'El hilo que une los dos drenadores y se va hacia las puertas siguientes.',
      porQue:
        'Es el punto del que tiran los dos transistores, cada uno hacia su lado, y del que gana el que conduce.',
      sinElla: 'El resultado no saldría del inversor.',
    },
    ...transistor({
      id: 'nmos',
      nombre: 'nMOS',
      lado: 'a tierra',
      con: 1,
      queEs: 'El transistor de abajo. Conduce cuando la entrada es un 1.',
      porQue:
        'Va abajo porque deja pasar enteros los ceros. Puesto arriba, recortaría los unos en su umbral.',
      sinElla: 'La salida podría subir a 1, pero nada la bajaría.',
    }),
    {
      id: 'tierra',
      padre: null,
      nombre: 'Tierra',
      ingles: 'GND',
      categoria: 'ilustracion',
      queEs: 'El metal que se toma como 0 V.',
      porQue:
        'Es donde acaba la carga de la salida cada vez que baja a 0, después de calentar el nMOS por el camino.',
      sinElla: 'La salida podría subir a 1, pero no tendría por dónde descargarse.',
    },
  ],
  matices: [
    {
      id: 'lleva-corriente',
      verbo: 'alimenta',
      directa: 'lleva corriente a',
      inversa: 'recibe corriente de',
      detras: { directa: 'adonde va su corriente', inversa: 'de donde viene su corriente' },
      queSignifica: 'Por ahí pasa la carga cuando el camino está cerrado.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'entrada',
      hacia: 'pmos/mando',
      explicacion: 'Con un 1 lo corta y con un 0 lo hace conducir.',
    },
    {
      tipo: 'controla',
      desde: 'entrada',
      hacia: 'nmos/mando',
      explicacion: 'Con un 1 lo hace conducir y con un 0 lo corta.',
    },
    ...(['pmos', 'nmos'] as const).flatMap((clase) => [
      {
        tipo: 'controla' as const,
        desde: `${clase}/mando`,
        hacia: `${clase}/canal`,
        explicacion: 'Su campo eléctrico atraviesa el óxido, y con la tensión adecuada junta carga bajo él.',
      },
      {
        tipo: 'protege' as const,
        desde: `${clase}/oxido`,
        hacia: `${clase}/mando`,
        explicacion: 'Impide que su carga se escape hacia el silicio.',
      },
    ]),
    ...CAMINOS.map(([desde, hacia, explicacion]) => ({
      tipo: 'alimenta' as const,
      matiz: 'lleva-corriente',
      desde,
      hacia,
      explicacion,
    })),
    {
      tipo: 'compite',
      desde: 'pmos',
      hacia: 'nmos',
      explicacion:
        'Tiran de la salida hacia lados contrarios. Con un nivel entero en la entrada nunca lo hacen a la vez.',
    },
  ],
  recorridos: [
    {
      id: 'entra-un-uno',
      titulo: 'La entrada pasa de 0 a 1',
      pasos: [
        { pieza: 'entrada', texto: 'Llega un 1. Hay que cargar dos mandos.' },
        {
          pieza: 'pmos/canal',
          texto: 'El canal del pMOS se deshace, y la salida deja de estar unida a la alimentación.',
        },
        { pieza: 'nmos/canal', texto: 'Se forma el del nMOS.' },
        { pieza: 'salida', texto: 'La carga que había en la salida se va por él.' },
        { pieza: 'tierra', texto: 'Y acaba aquí. La energía que guardaba ha calentado el nMOS.' },
      ],
    },
    {
      id: 'entra-un-cero',
      titulo: 'La entrada pasa de 1 a 0',
      pasos: [
        { pieza: 'nmos', texto: 'En la entrada hay un 1. Conduce el nMOS, y la salida está a 0.' },
        { pieza: 'entrada', texto: 'Llega un 0, y los dos mandos se descargan.' },
        { pieza: 'nmos/canal', texto: 'El canal del nMOS se deshace y la salida se separa de tierra.' },
        { pieza: 'pmos/canal', texto: 'Se forma el del pMOS.' },
        {
          pieza: 'alimentacion',
          texto: 'La carga sale de aquí. La mitad de la energía que da se queda en el pMOS como calor.',
        },
        { pieza: 'salida', texto: 'La salida sube, deprisa al principio y cada vez más despacio.' },
      ],
    },
  ],
};

export default lamina;
