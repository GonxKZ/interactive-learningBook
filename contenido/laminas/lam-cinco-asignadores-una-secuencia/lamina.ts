import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Cita, IdTermino } from '#dominio/compartido/identificadores.ts';
import { ASIGNADORES, PASOS } from './montaje.ts';

const cifra = (numero: number): string =>
  numero < 10_000 ? String(numero) : String(numero).replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F');

/** Lo que cambia de un asignador a otro: qué hace con cada petición y dónde se le va la memoria. */
interface Palabras {
  readonly nombre: string;
  readonly termino?: IdTermino;
  readonly queEs: string;
  readonly porQue: string;
  readonly dentro: string;
  readonly fuera: string;
  /** Qué gana y qué pierde al perder la memoria por un lado y no por el otro. */
  readonly trato: string;
}

const PALABRAS: Readonly<Record<string, Palabras>> = {
  arena: {
    nombre: 'La arena',
    termino: 'arena',
    queEs: 'Pone cada objeto detrás del anterior y no hace caso de las liberaciones.',
    porQue: 'Pedir es sumar un número y liberar es no hacer nada. A cambio es la que más memoria ocupa.',
    dentro: 'Lo que se añade para que cada objeto empiece en un múltiplo de 16.',
    fuera: 'Todos los objetos ya muertos. Nadie vacía la arena durante la lista, así que siguen ahí.',
    trato: 'Redondear cada objeto cuesta poco. No reutilizar los sitios cuesta casi todo lo demás.',
  },
  pool: {
    nombre: 'El pool de 512 bytes',
    termino: 'pool',
    queEs: 'Da a cada objeto una casilla de 512 bytes, mida lo que mida.',
    porQue: 'Con todas las casillas iguales no hay nada que elegir, y los huecos se reutilizan todos.',
    dentro: 'Lo que le sobra a cada casilla. A un objeto de 24 bytes le sobran 488.',
    fuera: 'Las casillas libres y las que nadie ha estrenado en la última página, doce en total.',
    trato:
      'Con una sola medida de casilla fuera no queda casi nada, porque cualquier hueco sirve. Lo que sobra va dentro.',
  },
  slabs: {
    nombre: 'Los slabs, uno por tamaño',
    termino: 'slab',
    queEs: 'Tiene una caché de objetos para cada uno de los seis tamaños, con páginas de casillas a medida.',
    porQue: 'Las casillas miden casi lo que se pide, así que en cada una se pierde muy poco.',
    dentro: 'Lo que va de cada tamaño a su casilla, que es el múltiplo de 16 siguiente.',
    fuera: 'Las casillas libres de las páginas a medio llenar, sus fichas y lo que no da para otra casilla.',
    trato: 'Las casillas a medida quitan de dentro y dejan más páginas a medio llenar.',
  },
  buddy: {
    nombre: 'El sistema buddy',
    termino: 'sistema-buddy',
    queEs: 'Parte 64 KiB por la mitad hasta llegar a la potencia de dos en la que cabe cada objeto.',
    porQue: 'Encuentra al vecino con el que juntar cada hueco sin buscarlo.',
    dentro: 'Lo que va de cada tamaño a la potencia de dos siguiente.',
    fuera: 'Los bloques libres que hay en páginas ya estrenadas.',
    trato:
      'Las potencias de dos desperdician dentro, y a cambio los huecos de fuera se juntan sin buscarlos.',
  },
  malloc: {
    nombre: 'El `malloc` de glibc',
    queEs: 'Guarda los huecos en listas por tamaños, los parte y los junta con sus vecinos.',
    porQue: 'No sabe nada del programa y tiene que servir para todos. Aquí es el que menos memoria ocupa.',
    dentro: 'Las cabeceras de cada bloque y el redondeo a un múltiplo de 16.',
    fuera: 'Los huecos entre bloques vivos, que son pocos porque los reutiliza enseguida.',
    trato: 'Cada bloque gasta una cabecera, y con ella se pueden juntar los huecos de fuera.',
  },
};

function delAsignador({ id, vivo, dentro, fuera, ns }: (typeof ASIGNADORES)[number]): readonly Pieza[] {
  const palabras = PALABRAS[id];
  if (palabras === undefined) return [];
  const bytes = (cuantos: number): Pick<Pieza, 'cifras'> => ({
    cifras: [{ nombre: 'En este momento', valor: `${cifra(cuantos)} bytes`, categoria: 'observacion' }],
  });
  return [
    {
      id,
      padre: null,
      nombre: palabras.nombre,
      categoria: 'observacion',
      queEs: palabras.queEs,
      porQue: palabras.porQue,
      ...(palabras.termino === undefined ? {} : { termino: palabras.termino }),
      cifras: [
        { nombre: 'Ocupa', valor: `${cifra(vivo + dentro + fuera)} bytes`, categoria: 'observacion' },
        {
          nombre: 'Tarda',
          valor: `${ns.toFixed(1).replace('.', ',')} ns por paso`,
          categoria: 'observacion',
          matiz: 'en un Ryzen 9 8945HS en modo de ahorro, a 1,4 GHz',
        },
      ],
    },
    {
      id: `${id}/vivo`,
      padre: id,
      nombre: 'Lo que usa el programa',
      categoria: 'observacion',
      queEs: 'Los bytes que se habían pedido y no se habían liberado.',
      porQue: 'Es lo único que el programa quería. Mide igual en las cinco torres.',
      ...bytes(vivo),
    },
    {
      id: `${id}/dentro`,
      padre: id,
      nombre: 'Lo que se pierde dentro',
      ingles: 'internal fragmentation',
      categoria: 'observacion',
      queEs: palabras.dentro,
      porQue: 'Está dentro de bloques entregados, así que no lo puede usar nadie más hasta que se liberen.',
      ...bytes(dentro),
    },
    {
      id: `${id}/fuera`,
      padre: id,
      nombre: 'Lo que está ocupado y no usa nadie',
      ingles: 'external fragmentation',
      categoria: 'observacion',
      queEs: palabras.fuera,
      porQue: 'Son páginas que ya tienen marco, y ningún otro programa puede usarlas.',
      ...bytes(fuera),
    },
  ];
}

const relaciones: readonly Relacion[] = ASIGNADORES.flatMap(({ id }, lugar): readonly Relacion[] => {
  const siguiente = ASIGNADORES[lugar + 1];
  return [
    {
      tipo: 'alimenta',
      desde: 'secuencia',
      hacia: id,
      explicacion: 'Recibe las mismas peticiones y las mismas liberaciones, en el mismo orden.',
    },
    {
      tipo: 'compite',
      desde: `${id}/dentro`,
      hacia: `${id}/fuera`,
      explicacion: PALABRAS[id]?.trato ?? '',
    },
    ...(siguiente === undefined
      ? []
      : [
          {
            tipo: 'equivale' as const,
            desde: `${id}/vivo`,
            hacia: `${siguiente.id}/vivo`,
            explicacion: 'Son los mismos objetos. Lo que cambia entre las torres es lo que va encima.',
          },
        ]),
  ];
});

const HANSON: Cita = { recurso: '04-paper-1988-hanson-arena-1990', lugar: 'p. 1' };

const lamina: Lamina = {
  id: 'lam-cinco-asignadores-una-secuencia',
  titulo: 'Cinco asignadores con la misma lista',
  pregunta: '¿Cuánta memoria ocupa cada asignador para guardar los mismos objetos, y en qué se le va?',
  piezas: [
    {
      id: 'secuencia',
      padre: null,
      nombre: 'La lista de peticiones',
      categoria: 'observacion',
      queEs: `${PASOS} pasos, cada uno una petición o una liberación, con seis tamaños de 24 a 500 bytes.`,
      porQue:
        'Para comparar asignadores tienen que recibir lo mismo. Casi todos los objetos viven poco, como en un programa corriente.',
      cifras: [{ nombre: 'Pasos', valor: String(PASOS), categoria: 'observacion' }],
    },
    ...ASIGNADORES.flatMap(delAsignador),
  ],
  relaciones,
  recorridos: [
    {
      id: 'donde-se-va-la-memoria',
      titulo: 'En qué se le va la memoria a cada uno',
      pasos: [
        {
          pieza: 'secuencia',
          texto: 'Los cinco reciben la misma lista. Paramos cuando hay más objetos vivos.',
        },
        {
          pieza: 'malloc/vivo',
          texto: 'El programa está usando 29\u202F788 bytes. Es el pie de las cinco torres.',
        },
        { pieza: 'arena/fuera', texto: 'La arena guarda además todo lo que ya ha muerto, diez veces más.' },
        {
          pieza: 'pool/dentro',
          texto:
            'El pool reutiliza sus casillas, pero cada una es de 512 bytes y casi siempre le sobra sitio.',
        },
        {
          pieza: 'slabs/dentro',
          texto: 'Con una casilla a la medida de cada tamaño, esa pérdida casi desaparece.',
        },
        { pieza: 'slabs/fuera', texto: 'A cambio, cada tamaño tiene alguna página a medio llenar.' },
        {
          pieza: 'buddy/fuera',
          texto: 'El buddy ha estrenado doce páginas, y casi la tercera parte de ellas está sin usar.',
        },
        {
          pieza: 'malloc',
          texto:
            'Con listas por tamaños, cortes y uniones, `malloc` se queda en nueve páginas, 36\u202F864 bytes. En tiempo es de los más lentos.',
        },
      ],
    },
  ],
  omite: [
    'Es un solo instante, el de más objetos vivos. Antes y después las torres miden otra cosa.',
    'Cada torre agrupa los bytes por lo que les pasa y no dice en qué dirección están.',
    'Solo se cuentan las páginas con marco. `malloc` había pedido al sistema 132 KiB, y el buddy lleva aparte una tabla que no se ve.',
    'Con otra lista de peticiones el orden cambia. Si todos los objetos murieran a la vez, la arena no perdería casi nada.',
  ],
  fuentes: [HANSON, { recurso: '04-paper-1994-bonwick-slab-1994', lugar: '§5.2' }],
};

export default lamina;
