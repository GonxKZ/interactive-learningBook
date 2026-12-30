import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const PSABI = 'system-v-2025-amd64-psabi';

const texto = `00001040: ff 25 c2 2f 00 00 68 01 00 00 00 e9 d0 ff ff ff  .%./..h.........
`;

/** El tramo que ocupan, en el volcado, los `cuantos` bytes que empiezan en `desde`. */
const bytes = (desde: number, cuantos: number) =>
  [{ linea: 1, columna: 11 + 3 * desde, lineaFinal: 1, columnaFinal: 10 + 3 * (desde + cuantos) }] as const;

const diseccion: Diseccion = {
  id: 'dis-una-parada-de-la-plt',
  titulo: 'La parada de `hypotf`',
  pregunta: '¿Por qué hacen falta tres instrucciones para saltar a un sitio?',
  gramatica: 'txt',
  texto,
  seLee:
    'Salta a la dirección que haya en la casilla 4008. Si esa casilla te devuelve aquí, apunta que buscas la función número 1 y ve a la cabecera.',
  tramos: {
    salto: bytes(0, 6),
    'salto/orden': bytes(0, 2),
    'salto/distancia': bytes(2, 4),
    numero: bytes(6, 5),
    'numero/orden': bytes(6, 1),
    'numero/puesto': bytes(7, 4),
    vuelta: bytes(11, 5),
    'vuelta/orden': bytes(11, 1),
    'vuelta/distancia': bytes(12, 4),
  },
  piezas: [
    {
      id: 'salto',
      padre: null,
      nombre: 'Saltar a lo que diga la casilla',
      categoria: 'abi',
      queEs: '`jmp *0x2fc2(%rip)`. Lee ocho bytes de la GOT y sigue en la dirección que haya en ellos.',
      porQue: 'La dirección de `hypotf` cambia en cada proceso y el código no puede cambiar.',
      sinElla: 'No habría manera de llegar a la biblioteca sin tocar el código.',
      termino: 'got',
      cita: { recurso: PSABI, lugar: '§5.2, fig. 5.2' },
    },
    {
      id: 'salto/orden',
      padre: 'salto',
      nombre: 'Salto indirecto',
      categoria: 'implementacion',
      queEs: '`ff 25`. El destino está en la memoria, y dónde mirar se dice con una distancia.',
      porQue: 'Con un salto corriente, `e9`, el destino iría escrito aquí.',
    },
    {
      id: 'salto/distancia',
      padre: 'salto',
      nombre: 'A cuánto está la casilla',
      categoria: 'implementacion',
      queEs: '`2fc2`, contado desde la instrucción siguiente, la de `1046`. La suma da `4008`.',
      porQue: 'La parada y la GOT son del mismo archivo y se mueven juntas, así que la distancia es fija.',
      sinElla:
        'Habría que escribir la dirección de la casilla, y el código dejaría de valer en cualquier sitio.',
      termino: 'codigo-independiente-de-la-posicion',
    },
    {
      id: 'numero',
      padre: null,
      nombre: 'Decir a quién se busca',
      categoria: 'abi',
      queEs: '`push $1`. Deja un 1 en la pila.',
      porQue:
        'Quien hace la búsqueda es el mismo código para todas las funciones, y necesita saber cuál es esta.',
      sinElla: 'El enlazador dinámico no sabría qué nombre buscar.',
      termino: 'enlazado-perezoso',
      cita: { recurso: PSABI, lugar: '§5.2, p. 84' },
    },
    {
      id: 'numero/orden',
      padre: 'numero',
      nombre: 'Guardar en la pila',
      categoria: 'implementacion',
      queEs: '`68`, seguido de un número de 32 bits.',
      porQue: 'No se usa un registro porque todos los de los argumentos están ocupados con los de `hypotf`.',
    },
    {
      id: 'numero/puesto',
      padre: 'numero',
      nombre: 'El puesto en la lista',
      categoria: 'implementacion',
      queEs: '1. La 0 es `printf` y la 1, `hypotf`.',
      porQue:
        'Es el orden de las relocalizaciones de `.rela.plt`, y en cada una están el nombre y la casilla.',
      termino: 'relocalizacion',
    },
    {
      id: 'vuelta',
      padre: null,
      nombre: 'Ir a la cabecera',
      categoria: 'abi',
      queEs: '`jmp 1020`. Allí está el código común, que llama al enlazador dinámico.',
      porQue: 'Lo que falta es igual para todas, y así se escribe una sola vez.',
      sinElla: 'La primera llamada se perdería en la parada siguiente.',
      cita: { recurso: PSABI, lugar: '§5.2, fig. 5.2' },
    },
    {
      id: 'vuelta/orden',
      padre: 'vuelta',
      nombre: 'Salto corriente',
      categoria: 'implementacion',
      queEs: '`e9`, con la distancia detrás.',
      porQue: 'La cabecera está en esta misma sección, y su sitio se sabe al enlazar.',
    },
    {
      id: 'vuelta/distancia',
      padre: 'vuelta',
      nombre: 'Hacia atrás',
      categoria: 'implementacion',
      queEs:
        '`ffffffd0`, que con signo es −48. La instrucción siguiente está en `1050`, y `1050 − 30` es `1020`.',
      porQue: 'La cabecera va delante de todas las paradas.',
      termino: 'complemento-a-dos',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'salto',
      hacia: 'numero',
      explicacion:
        'Mientras nadie ha buscado `hypotf`, la casilla tiene la dirección `1046`, y el salto cae en la instrucción siguiente.',
    },
    {
      tipo: 'alimenta',
      desde: 'numero',
      hacia: 'vuelta',
      explicacion: 'El 1 se queda en la pila, y la cabecera lo encuentra allí.',
    },
    {
      tipo: 'controla',
      desde: 'salto/orden',
      hacia: 'salto/distancia',
      explicacion: 'Dice que los cuatro bytes llevan hasta el sitio donde está escrito el destino.',
    },
    {
      tipo: 'controla',
      desde: 'numero/orden',
      hacia: 'numero/puesto',
      explicacion: 'Dice que los cuatro bytes son el propio número.',
    },
    {
      tipo: 'controla',
      desde: 'vuelta/orden',
      hacia: 'vuelta/distancia',
      explicacion: 'Dice que los cuatro bytes se suman al contador de programa.',
    },
  ],
  fuentes: [{ recurso: PSABI, lugar: '§5.2, p. 83 a 85' }],
  recorridos: [
    {
      id: 'primera',
      titulo: 'La primera llamada',
      pasos: [
        { pieza: 'salto', texto: 'La casilla `4008` apunta a `1046`, que está aquí mismo.' },
        { pieza: 'numero', texto: 'Se guarda un 1.' },
        { pieza: 'vuelta', texto: 'Se va a la cabecera, y de allí al enlazador dinámico.' },
      ],
    },
    {
      id: 'siguientes',
      titulo: 'Las demás',
      pasos: [
        {
          pieza: 'salto/distancia',
          texto: 'La cuenta es la de siempre, y sale la casilla `4008`.',
        },
        {
          pieza: 'salto/orden',
          texto:
            'En la casilla está ya la dirección de `hypotf`. Las otras dos instrucciones no se ejecutan.',
        },
      ],
    },
  ],
};

export default diseccion;
