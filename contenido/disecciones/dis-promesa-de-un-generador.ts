import type { Diseccion } from '#dominio/anatomia/diseccion.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const texto = `struct promise_type {
    const T *actual = nullptr;

    generador get_return_object() { return generador{mango::from_promise(*this)}; }
    std::suspend_always initial_suspend() noexcept { return {}; }
    std::suspend_always final_suspend() noexcept { return {}; }
    std::suspend_always yield_value(const T &valor) noexcept {
        actual = &valor;
        return {};
    }
    void return_void() noexcept {}
    void unhandled_exception() { throw; }
};
`;

const diseccion: Diseccion = {
  id: 'dis-promesa-de-un-generador',
  titulo: 'La promesa de un generador',
  pregunta: '¿Quién llama a cada una de estas funciones, y cuándo?',
  gramatica: 'cpp',
  texto,
  seLee:
    'Un `struct` que lleva la dirección del último valor dado. Sabe fabricar el generador que recibe quien llama, y se para al principio, al final y en cada `co_yield`.',
  tramos: {
    nombre: [{ linea: 1, columna: 8, lineaFinal: 1, columnaFinal: 20 }],
    valor: [{ linea: 2, columna: 5, lineaFinal: 2, columnaFinal: 31 }],
    objeto: [{ linea: 4, columna: 5, lineaFinal: 4, columnaFinal: 84 }],
    'objeto/mango': [{ linea: 4, columna: 54, lineaFinal: 4, columnaFinal: 80 }],
    principio: [{ linea: 5, columna: 5, lineaFinal: 5, columnaFinal: 66 }],
    final: [{ linea: 6, columna: 5, lineaFinal: 6, columnaFinal: 64 }],
    'final/noexcept': [{ linea: 6, columna: 41, lineaFinal: 6, columnaFinal: 49 }],
    dar: [{ linea: 7, columna: 5, lineaFinal: 10, columnaFinal: 6 }],
    'dar/para': [{ linea: 7, columna: 5, lineaFinal: 7, columnaFinal: 24 }],
    'dar/apunta': [{ linea: 8, columna: 9, lineaFinal: 8, columnaFinal: 25 }],
    acabar: [{ linea: 11, columna: 5, lineaFinal: 11, columnaFinal: 35 }],
    fallo: [{ linea: 12, columna: 5, lineaFinal: 12, columnaFinal: 42 }],
  },
  piezas: [
    {
      id: 'nombre',
      padre: null,
      nombre: 'El nombre que se busca',
      categoria: 'norma',
      queEs: 'El compilador busca un tipo con este nombre dentro de lo que devuelve la función.',
      porQue: 'Así cada tipo de vuelta decide cómo se comportan sus corutinas.',
      sinElla: 'La función no compila, porque no hay promesa que usar.',
      termino: 'tipo-promesa',
      cita: cpp23('§17.12.3.2, párr. 1'),
    },
    {
      id: 'valor',
      padre: null,
      nombre: 'Lo que se comparte',
      categoria: 'norma',
      queEs: 'Un dato de la promesa, que se ve desde los dos lados.',
      porQue: 'La corutina lo escribe al parar, y quien está fuera lo lee con el mango.',
    },
    {
      id: 'objeto',
      padre: null,
      nombre: 'Lo que recibe quien llama',
      categoria: 'norma',
      queEs: 'Fabrica el valor que devuelve la llamada.',
      porQue: 'Se llama antes que a `initial_suspend`, cuando del cuerpo no se ha ejecutado nada.',
      cita: cpp23('§9.5.4, párr. 7'),
    },
    {
      id: 'objeto/mango',
      padre: 'objeto',
      nombre: 'De la promesa al mango',
      categoria: 'norma',
      queEs: 'Calcula la dirección del marco a partir de la de la promesa.',
      porQue: 'La promesa está siempre a la misma distancia del principio del marco.',
      cita: cpp23('§17.12.4.2'),
    },
    {
      id: 'principio',
      padre: null,
      nombre: 'La primera parada',
      categoria: 'norma',
      queEs: 'Decide si se empieza ya o cuando alguien lo pida.',
      porQue: 'Un generador no debe trabajar antes de que le pidan el primer valor.',
      termino: 'punto-de-suspension',
    },
    {
      id: 'final',
      padre: null,
      nombre: 'La última parada',
      categoria: 'norma',
      queEs: 'Decide si se para cuando ya ha acabado.',
      porQue: 'Parada aquí, el marco sigue existiendo y se puede preguntar si quedaba algo.',
      sinElla: 'La función no compila. Con `suspend_never`, el marco se destruiría solo.',
      termino: 'punto-de-suspension',
      cita: cpp23('§9.5.4, párr. 11'),
    },
    {
      id: 'final/noexcept',
      padre: 'final',
      nombre: 'No puede fallar',
      categoria: 'norma',
      queEs: 'Promete que de aquí no sale una excepción.',
      porQue: 'El cuerpo ya ha acabado y no queda nadie que la pudiera recoger.',
      cita: cpp23('§9.5.4, párr. 15'),
    },
    {
      id: 'dar',
      padre: null,
      nombre: 'Lo que hace `co_yield`',
      categoria: 'norma',
      queEs: 'Recibe lo que va detrás de `co_yield` y devuelve algo a lo que esperar.',
      porQue: '`co_yield e` es otra forma de escribir `co_await` sobre lo que devuelve esta función.',
      cita: cpp23('§7.6.17, párr. 1'),
    },
    {
      id: 'dar/para',
      padre: 'dar',
      nombre: 'Un esperable que siempre para',
      categoria: 'norma',
      queEs: 'Contesta que lo que se espera no está, y con eso la corutina se para.',
      porQue: 'Después de cada valor le toca a quien lo había pedido.',
      termino: 'esperable',
      cita: cpp23('§17.12.6'),
    },
    {
      id: 'dar/apunta',
      padre: 'dar',
      nombre: 'Una dirección, sin copiar',
      categoria: 'norma',
      queEs: 'Guarda dónde está el valor.',
      porQue:
        'Aunque sea un temporal, sigue en el marco mientras la corutina está parada, porque la expresión no ha terminado.',
    },
    {
      id: 'acabar',
      padre: null,
      nombre: 'El final del cuerpo',
      categoria: 'norma',
      queEs: 'Se llama en `co_return` y al llegar a la última llave.',
      porQue: 'Un generador ya ha dado todo y aquí no hace nada. Una tarea tendría `return_value`.',
      cita: cpp23('§8.7.5'),
    },
    {
      id: 'fallo',
      padre: null,
      nombre: 'Una excepción que nadie ha recogido',
      categoria: 'norma',
      queEs: 'Se llama desde un `catch` que envuelve todo el cuerpo.',
      porQue: 'Con `throw;` se lanza otra vez, y sale por el `resume` de quien pedía el valor.',
      cita: cpp23('§9.5.4, párr. 5 y 14'),
    },
  ],
  fuentes: [cpp23('§9.5.4')],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'nombre',
      hacia: 'objeto',
      explicacion: 'Encontrado el tipo, lo primero es fabricar lo que se devuelve.',
    },
    {
      tipo: 'precede',
      desde: 'objeto',
      hacia: 'principio',
      explicacion: 'Quien llama recibirá el generador aunque el cuerpo no haya empezado.',
    },
    { tipo: 'precede', desde: 'principio', hacia: 'dar', explicacion: 'Entre las dos corre el cuerpo.' },
    {
      tipo: 'alimenta',
      desde: 'dar/apunta',
      hacia: 'valor',
      explicacion: 'Deja en la promesa la dirección de lo que se da.',
    },
    {
      tipo: 'controla',
      desde: 'dar/para',
      hacia: 'dar',
      explicacion: 'Con lo que devuelve se decide si hay parada.',
    },
    {
      tipo: 'apunta',
      desde: 'objeto/mango',
      hacia: 'nombre',
      explicacion: 'El mango y la promesa están en el mismo marco.',
    },
    {
      tipo: 'precede',
      desde: 'acabar',
      hacia: 'final',
      explicacion: 'Se avisa de que ha acabado y después se para.',
    },
    {
      tipo: 'compite',
      desde: 'fallo',
      hacia: 'acabar',
      explicacion: 'De un cuerpo se sale por una o por la otra.',
    },
    {
      tipo: 'protege',
      desde: 'final/noexcept',
      hacia: 'final',
      explicacion: 'Impide que un fallo salga cuando ya no hay nadie esperando.',
    },
  ],
  recorridos: [
    {
      id: 'un-valor',
      titulo: 'Desde la llamada hasta el primer valor',
      pasos: [
        {
          pieza: 'nombre',
          texto: 'El compilador ha encontrado la promesa, y se construye dentro del marco.',
        },
        { pieza: 'objeto', texto: 'Se fabrica el generador.' },
        { pieza: 'principio', texto: 'La corutina se para, y la llamada vuelve con el generador.' },
        { pieza: 'dar', texto: 'Alguien ha pedido un valor. El cuerpo corre hasta su primer `co_yield`.' },
        { pieza: 'dar/apunta', texto: 'Se apunta dónde está el valor.' },
        { pieza: 'dar/para', texto: 'Se para otra vez.' },
        { pieza: 'valor', texto: 'Desde fuera se lee la dirección y se llega al valor.' },
      ],
    },
    {
      id: 'el-final',
      titulo: 'Cuando se acaba el cuerpo',
      pasos: [
        { pieza: 'acabar', texto: 'Se ha llegado a la última llave.' },
        { pieza: 'final', texto: 'Se para por última vez. `done` empieza a decir que sí.' },
        { pieza: 'fallo', texto: 'Si en vez de acabar hubiera lanzado, se habría pasado por aquí.' },
      ],
    },
  ],
};

export default diseccion;
