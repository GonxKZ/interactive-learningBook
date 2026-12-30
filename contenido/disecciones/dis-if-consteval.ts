import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `if consteval {
    return doble(n);
} else {
    return n + n;
}
`;

const diseccion: Diseccion = {
  id: 'dis-if-consteval',
  titulo: 'Dos caminos en la misma función',
  pregunta: '¿Quién ejecuta cada uno?',
  gramatica: 'cpp',
  texto,
  seLee: 'Si esto se está evaluando al compilar, devuelve doble de n. Si no, devuelve n más n.',
  tramos: {
    pregunta: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 13 }],
    compilar: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 21 }],
    llaves: [
      { linea: 1, columna: 14, lineaFinal: 1, columnaFinal: 15 },
      { linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 2 },
      { linea: 5, columna: 1, lineaFinal: 5, columnaFinal: 2 },
    ],
    ejecutar: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 18 }],
  },
  piezas: [
    {
      id: 'pregunta',
      padre: null,
      nombre: '`if consteval`',
      categoria: 'norma',
      queEs: 'Pregunta si quien ejecuta esto es el compilador.',
      porQue: 'No lleva paréntesis porque no hay ninguna condición que escribir.',
      sinElla: 'Habría que elegir un solo algoritmo para los dos sitios.',
      detalle: ['También se puede escribir al revés, `if !consteval`.', 'Es de C++23.'],
      termino: 'evaluacion-constante',
      cita: { recurso: CPP23, lugar: '§8.5.2, párrs. 4 y 5' },
    },
    {
      id: 'compilar',
      padre: null,
      nombre: 'El camino del compilador',
      categoria: 'norma',
      queEs: 'Aquí se puede llamar a funciones `consteval`, también con `n`.',
      porQue: 'Este trozo solo se ejecuta al compilar, así que cuando se llegue a él `n` ya tendrá un valor.',
      sinElla: 'La función haría lo mismo en los dos sitios.',
      detalle: ['Con `if (std::is_constant_evaluated())` esta misma llamada no compila.'],
      termino: 'funcion-inmediata',
      cita: { recurso: CPP23, lugar: '§7.7, párr. 15' },
    },
    {
      id: 'llaves',
      padre: null,
      nombre: 'Las llaves',
      categoria: 'norma',
      queEs: 'Aquí son obligatorias, aunque haya una sola línea.',
      porQue:
        'La propuesta reconoce que no hacen falta. Están para que se vea que dentro valen otras reglas, como en `try`.',
      cita: { recurso: '08-paper-2021-revzin-p1938r3-if-consteval', lugar: '§4.4' },
    },
    {
      id: 'ejecutar',
      padre: null,
      nombre: 'El camino del programa',
      categoria: 'norma',
      queEs: 'Lo que se ejecuta cuando el programa está en marcha.',
      porQue:
        'Aquí se pueden usar cosas que el compilador no puede seguir, como una instrucción del procesador.',
      sinElla: 'Al ejecutar, la función acabaría sin devolver nada.',
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'pregunta',
      hacia: 'compilar',
      explicacion: 'Lo elige si se está compilando.',
    },
    { tipo: 'controla', desde: 'pregunta', hacia: 'ejecutar', explicacion: 'Y este, si no.' },
    {
      tipo: 'compite',
      desde: 'compilar',
      hacia: 'ejecutar',
      explicacion: 'Los dos tienen que dar el mismo resultado, y no lo comprueba nadie.',
    },
    {
      tipo: 'protege',
      desde: 'llaves',
      hacia: 'ejecutar',
      explicacion: 'Separan los dos caminos de la pregunta.',
    },
  ],
  recorridos: [
    {
      id: 'los-dos-momentos',
      titulo: 'La misma función, dos veces',
      pasos: [
        { pieza: 'pregunta', texto: '`constexpr int a = f(4);`. Pregunta el compilador.' },
        { pieza: 'compilar', texto: 'Va por aquí y sale un 8.' },
        { pieza: 'pregunta', texto: '`f(leido)`. Ahora pregunta el programa.' },
        { pieza: 'ejecutar', texto: 'Va por aquí.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§8.5.2 y §7.7' }],
};

export default diseccion;
