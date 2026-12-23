import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

const texto = `template <typename F, typename... Args>
    requires std::invocable<F, Args...>
constexpr decltype(auto) invocar(F&& f, Args&&... args)
    noexcept(std::is_nothrow_invocable_v<F, Args...>) {
    return std::invoke(std::forward<F>(f), std::forward<Args>(args)...);
}
`;

const diseccion: Diseccion = {
  id: 'dis-invocar',
  titulo: 'El envoltorio entero',
  pregunta: '¿Qué se notaría si faltara cada palabra?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Para cualquier cosa que se pueda llamar con esos argumentos, invocar la recibe con ellos sin copiar nada, la llama y devuelve lo mismo que ella. Vale también al compilar, y promete no lanzar si la otra lo promete.',
  tramos: {
    plantilla: [{ linea: 1, columna: 1, lineaFinal: 1, columnaFinal: 40 }],
    'plantilla/efe': [{ linea: 1, columna: 11, lineaFinal: 1, columnaFinal: 21 }],
    'plantilla/args': [{ linea: 1, columna: 23, lineaFinal: 1, columnaFinal: 39 }],
    requisito: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 40 }],
    constexpr: [{ linea: 3, columna: 1, lineaFinal: 3, columnaFinal: 10 }],
    vuelta: [{ linea: 3, columna: 11, lineaFinal: 3, columnaFinal: 25 }],
    recibir: [{ linea: 3, columna: 34, lineaFinal: 3, columnaFinal: 55 }],
    promesa: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 54 }],
    llamada: [{ linea: 5, columna: 12, lineaFinal: 5, columnaFinal: 72 }],
    'llamada/efe': [{ linea: 5, columna: 24, lineaFinal: 5, columnaFinal: 42 }],
    'llamada/args': [{ linea: 5, columna: 44, lineaFinal: 5, columnaFinal: 71 }],
  },
  piezas: [
    {
      id: 'plantilla',
      padre: null,
      nombre: 'La plantilla',
      categoria: 'norma',
      queEs: 'Un hueco para lo que se llama y un paquete para los argumentos.',
      porQue: 'Se escribe una vez y vale para cualquier cosa y cualquier número de argumentos.',
      sinElla: 'Habría que hacer un envoltorio para cada función.',
      cita: { recurso: CPP23, lugar: '§13.7.4' },
    },
    {
      id: 'plantilla/efe',
      padre: 'plantilla',
      nombre: '`F`',
      categoria: 'norma',
      queEs: 'El tipo de lo que se llama.',
      porQue:
        'Si llega una variable es una referencia, y si llega un temporal, el tipo a secas. Ahí queda apuntado cuál de los dos era.',
      cita: { recurso: CPP23, lugar: '§13.10.3.2, párr. 3' },
    },
    {
      id: 'plantilla/args',
      padre: 'plantilla',
      nombre: '`Args`',
      categoria: 'norma',
      queEs: 'Los tipos de los argumentos.',
      porQue: 'Hay uno por argumento, y puede no haber ninguno.',
      termino: 'paquete-de-parametros',
      cita: { recurso: CPP23, lugar: '§13.7.4, párr. 1' },
    },
    {
      id: 'requisito',
      padre: null,
      nombre: '`requires`',
      categoria: 'norma',
      queEs: 'Pide que la llamada se pueda hacer.',
      porQue:
        'El error sale en la línea que llama a `invocar`, y quien pregunte si se puede llamar recibe un no.',
      sinElla: 'El error saldría dentro, en la línea de `std::invoke`.',
      termino: 'invocable',
      cita: { recurso: CPP23, lugar: '§18.7.2' },
    },
    {
      id: 'constexpr',
      padre: null,
      nombre: '`constexpr`',
      categoria: 'norma',
      queEs: 'Deja usarlo mientras se compila.',
      porQue: 'Lo que envuelve puede ser `constexpr`, y se perdería por el camino.',
      sinElla: '`static_assert(invocar(cuadrado, 4) == 16)` no compilaría.',
      cita: { recurso: CPP23, lugar: '§9.2.6' },
    },
    {
      id: 'vuelta',
      padre: null,
      nombre: '`decltype(auto)`',
      categoria: 'norma',
      queEs: 'El tipo que devuelve, que es el de lo que hay en el `return`.',
      porQue: 'Si la llamada da una referencia, da una referencia. Si no da nada, tampoco da nada.',
      sinElla: 'Con `auto` saldría siempre una copia.',
      termino: 'decltype-auto',
      cita: { recurso: CPP23, lugar: '§9.2.9.6.1' },
    },
    {
      id: 'recibir',
      padre: null,
      nombre: '`F&&` y `Args&&...`',
      categoria: 'norma',
      queEs: 'Referencias a lo que ha llegado, sea variable o temporal.',
      porQue: 'No se copia nada al entrar.',
      sinElla:
        'Con `F f, Args... args` se copiaría todo, y los cambios de la función se quedarían en la copia.',
      cita: { recurso: CPP23, lugar: '§13.10.3.2, párr. 3' },
    },
    {
      id: 'promesa',
      padre: null,
      nombre: '`noexcept(…)`',
      categoria: 'norma',
      queEs: 'Promete no lanzar si la llamada lo promete.',
      porQue: 'Quien pregunta por el envoltorio recibe la misma respuesta que si preguntara por la función.',
      sinElla: 'Contestaría siempre que puede lanzar.',
      termino: 'noexcept-condicional',
      cita: { recurso: CPP23, lugar: '§14.5, párr. 2' },
    },
    {
      id: 'llamada',
      padre: null,
      nombre: '`std::invoke(…)`',
      categoria: 'norma',
      queEs: 'Hace la llamada como haya que hacerla.',
      porQue: 'Un puntero a miembro no se puede llamar con paréntesis.',
      sinElla: '`invocar(&Persona::edad, ana)` no compilaría.',
      termino: 'regla-invoke',
      cita: { recurso: CPP23, lugar: '§22.10.5' },
    },
    {
      id: 'llamada/efe',
      padre: 'llamada',
      nombre: '`std::forward<F>(f)`',
      categoria: 'norma',
      queEs: 'Devuelve a `f` lo que era al entrar.',
      porQue:
        '`f` tiene nombre, y con nombre todo se trata como una variable. Hay objetos que hacen otra cosa cuando son temporales.',
      sinElla: 'Un `operator()` con `&&` detrás no se usaría nunca.',
      cita: { recurso: CPP23, lugar: '§22.2.4' },
    },
    {
      id: 'llamada/args',
      padre: 'llamada',
      nombre: '`std::forward<Args>(args)...`',
      categoria: 'norma',
      queEs: 'Lo mismo, con cada argumento.',
      porQue: 'Los puntos van al final y repiten todo lo de delante, así que cada uno va con su tipo.',
      sinElla: 'Lo que se podía mover se copiaría.',
      termino: 'expansion-de-paquete',
      cita: { recurso: CPP23, lugar: '§13.7.4, párr. 5' },
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'plantilla/efe',
      hacia: 'recibir',
      explicacion: 'De ahí sale el tipo de `f`.',
    },
    { tipo: 'alimenta', desde: 'plantilla/args', hacia: 'recibir', explicacion: 'Y el de los demás.' },
    {
      tipo: 'controla',
      desde: 'requisito',
      hacia: 'plantilla',
      explicacion: 'Deja fuera lo que no se puede llamar.',
    },
    { tipo: 'alimenta', desde: 'recibir', hacia: 'llamada/efe', explicacion: 'Es el primer parámetro.' },
    { tipo: 'alimenta', desde: 'recibir', hacia: 'llamada/args', explicacion: 'Son los demás.' },
    {
      tipo: 'precede',
      desde: 'llamada/efe',
      hacia: 'llamada/args',
      explicacion: 'Primero va lo que se llama.',
    },
    {
      tipo: 'alimenta',
      desde: 'llamada',
      hacia: 'vuelta',
      explicacion: 'De aquí se deduce lo que devuelve.',
    },
    { tipo: 'describe', desde: 'promesa', hacia: 'llamada', explicacion: 'Dice si puede lanzar.' },
    {
      tipo: 'describe',
      desde: 'constexpr',
      hacia: 'llamada',
      explicacion: 'Dice que se puede hacer al compilar.',
    },
  ],
  recorridos: [
    {
      id: 'una-suma',
      titulo: '`invocar(sumar, 2, 3)`',
      pasos: [
        { pieza: 'plantilla/efe', texto: '`F` es `int (&)(int, int)`.' },
        { pieza: 'plantilla/args', texto: '`Args` son dos `int`.' },
        { pieza: 'requisito', texto: '`sumar` se puede llamar con dos `int`.' },
        { pieza: 'recibir', texto: 'Llegan dos temporales, y se reciben por referencia.' },
        { pieza: 'llamada', texto: 'Se llama a `sumar(2, 3)`.' },
        { pieza: 'vuelta', texto: 'Devuelve un `int`, el 5.' },
      ],
    },
    {
      id: 'una-edad',
      titulo: '`invocar(&Persona::edad, ana) = 32`',
      pasos: [
        { pieza: 'plantilla/efe', texto: '`F` es `int Persona::*`, un puntero a miembro.' },
        { pieza: 'plantilla/args', texto: '`Args` es `Persona&`, porque `ana` es una variable.' },
        { pieza: 'llamada', texto: 'Se hace `ana.*f`, que es `ana.edad`.' },
        { pieza: 'vuelta', texto: 'Es una referencia a la edad de `ana`, y ahí se escribe el 32.' },
      ],
    },
  ],
  fuentes: [{ recurso: CPP23, lugar: '§22.10.5' }],
};

export default diseccion;
