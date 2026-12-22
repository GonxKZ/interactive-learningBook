import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const DREPPER = 'drepper-2007-memory';

const texto = `	char                       clase;                /*    16     1 */

	/* XXX 7 bytes hole, try to pack */

	double                     y;                    /*    24     8 */
	int32_t                    color;                /*    32     4 */

	/* size: 40, cachelines: 1, members: 5 */
	/* sum members: 22, holes: 2, sum holes: 14 */
	/* padding: 4 */
`;

const trozo = (linea: number, busca: string) => {
  const columna = (texto.split('\n')[linea - 1] ?? '').indexOf(busca) + 1;
  return { linea, columna, lineaFinal: linea, columnaFinal: columna + busca.length } as const;
};

const diseccion: Diseccion = {
  id: 'dis-salida-de-pahole',
  titulo: 'La segunda mitad de una struct, según pahole',
  pregunta: '¿Cuánto sitio se pierde aquí, y dónde?',
  gramatica: 'c',
  texto,
  seLee:
    'Hay un `char` en el byte 16 y detrás siete bytes vacíos hasta el `double`, que empieza en el 24. La `struct` mide 40 bytes. Los miembros suman 22; de los otros 18, catorce están entre ellos y cuatro al final.',
  tramos: {
    miembro: [trozo(1, 'clase')],
    desplazamiento: [trozo(1, '16'), trozo(5, '24'), trozo(6, '32')],
    tamano: [trozo(1, ' 1 */'), trozo(5, ' 8 */'), trozo(6, ' 4 */')],
    hueco: [trozo(3, '/* XXX 7 bytes hole, try to pack */')],
    total: [trozo(8, 'size: 40')],
    lineas: [trozo(8, 'cachelines: 1')],
    suma: [trozo(9, 'sum members: 22')],
    huecos: [trozo(9, 'holes: 2, sum holes: 14')],
    final: [trozo(10, 'padding: 4')],
  },
  piezas: [
    {
      id: 'miembro',
      padre: null,
      nombre: 'El miembro',
      categoria: 'implementacion',
      queEs: 'Un campo de la `struct`, con su tipo delante.',
      porQue:
        '`pahole` no lee tu código fuente. Saca los nombres y los tipos de la información para depurar que deja `gcc -g`, así que cuenta lo que ha hecho el compilador de verdad.',
      cita: { recurso: DREPPER, lugar: '§6.2.1, p. 51 y 52' },
    },
    {
      id: 'desplazamiento',
      padre: null,
      nombre: 'Dónde empieza',
      ingles: 'offset',
      categoria: 'abi',
      queEs: 'Cuántos bytes hay desde el principio de la `struct`. Es lo que devuelve `offsetof`.',
      porQue: 'Restando dos seguidos se ve si queda sitio entre ellos.',
      detalle: ['`clase` está en el 16 y mide 1, y `y` empieza en el 24. De 17 a 24 van siete.'],
    },
    {
      id: 'tamano',
      padre: null,
      nombre: 'Cuánto mide',
      categoria: 'abi',
      queEs: 'El `sizeof` del miembro.',
      porQue: 'Sin él no se sabría si el sitio hasta el siguiente está ocupado o vacío.',
    },
    {
      id: 'hueco',
      padre: null,
      nombre: 'Un hueco',
      ingles: 'hole',
      categoria: 'abi',
      queEs: 'Siete bytes de relleno entre dos miembros.',
      porQue: '`XXX` es una marca que usan muchos programadores para encontrar después lo que hay que mirar.',
      detalle: [
        '«Try to pack» es un consejo: prueba a meter aquí otro miembro. No habla del atributo `packed`.',
      ],
      termino: 'relleno',
    },
    {
      id: 'total',
      padre: null,
      nombre: 'El tamaño',
      categoria: 'abi',
      queEs: 'Lo que devuelve `sizeof`, 40 bytes.',
      porQue: 'Es múltiplo de 8 porque hay dos `double`.',
    },
    {
      id: 'lineas',
      padre: null,
      nombre: 'Las líneas de caché',
      ingles: 'cache lines',
      categoria: 'implementacion',
      queEs: 'Cuántas líneas de 64 bytes toca, si empieza al principio de una.',
      porQue:
        'La memoria viaja a la caché por líneas enteras, y conviene que lo que se usa junto quepa en la misma.',
      cita: { recurso: DREPPER, lugar: '§6.2.1, p. 52' },
    },
    {
      id: 'suma',
      padre: null,
      nombre: 'Lo que suman los miembros',
      categoria: 'implementacion',
      queEs: 'Los bytes con datos, 22 de 40.',
      porQue: 'Comparado con el tamaño dice cuánto se podría ganar como mucho.',
    },
    {
      id: 'huecos',
      padre: null,
      nombre: 'Los huecos de en medio',
      categoria: 'implementacion',
      queEs: 'Dos, que juntos suman 14 bytes.',
      porQue: 'Son los que desaparecen al cambiar el orden de los miembros.',
    },
    {
      id: 'final',
      padre: null,
      nombre: 'El hueco del final',
      ingles: 'padding',
      categoria: 'implementacion',
      queEs: 'Cuatro bytes detrás de `color`.',
      porQue: '`pahole` lo cuenta aparte, con la palabra «padding», y llama «holes» a los de en medio.',
      sinElla:
        'En un array, el segundo elemento empezaría en el byte 36, y sus `double`, en sitios que no son múltiplos de 8.',
      termino: 'relleno',
    },
  ],
  relaciones: [
    {
      tipo: 'describe',
      desde: 'desplazamiento',
      hacia: 'miembro',
      explicacion: 'Dice en qué byte de la `struct` empieza.',
    },
    {
      tipo: 'describe',
      desde: 'tamano',
      hacia: 'miembro',
      explicacion: 'Dice cuántos bytes ocupa a partir de ahí.',
    },
    {
      tipo: 'alimenta',
      desde: 'desplazamiento',
      hacia: 'hueco',
      explicacion:
        '`clase` acaba en el byte 16 y el miembro siguiente empieza en el 24. Lo de en medio está vacío.',
    },
    {
      tipo: 'alimenta',
      desde: 'tamano',
      hacia: 'suma',
      explicacion: 'Es la suma de los tamaños de los cinco miembros, contando los dos que aquí no se ven.',
    },
    {
      tipo: 'alimenta',
      desde: 'total',
      hacia: 'lineas',
      explicacion: 'Cuarenta bytes caben en una línea de 64.',
    },
    {
      tipo: 'describe',
      desde: 'huecos',
      hacia: 'hueco',
      explicacion: 'La cuenta final suma los que han ido saliendo.',
    },
    {
      tipo: 'necesita',
      desde: 'total',
      hacia: 'final',
      explicacion: 'Los miembros acaban en el byte 36, y sin estos cuatro el tamaño no sería múltiplo de 8.',
    },
  ],
  recorridos: [
    {
      id: 'a-donde-van-los-bytes',
      titulo: 'Dónde están los bytes que faltan',
      pasos: [
        { pieza: 'total', texto: 'La `struct` mide 40 bytes.' },
        { pieza: 'suma', texto: 'Sus miembros solo ocupan 22. Hay que encontrar los otros 18.' },
        { pieza: 'huecos', texto: 'Catorce están repartidos en dos huecos, entre unos miembros y otros.' },
        { pieza: 'hueco', texto: 'Este es uno de los dos. Son siete bytes.' },
        {
          pieza: 'desplazamiento',
          texto:
            'Se puede comprobar restando. `clase` ocupa el byte 16 y el `double` no empieza hasta el 24.',
        },
        { pieza: 'final', texto: 'Los cuatro que quedan van detrás de `color`, el último miembro.' },
      ],
    },
  ],
  fuentes: [{ recurso: DREPPER, lugar: '§6.2.1, p. 51 y 52, y fig. 6.3' }],
};

export default diseccion;
