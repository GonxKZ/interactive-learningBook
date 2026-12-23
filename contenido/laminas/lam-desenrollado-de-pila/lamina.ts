import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const lamina: Lamina = {
  id: 'lam-desenrollado-de-pila',
  titulo: 'Tres funciones y una excepción que sube',
  pregunta: '¿Qué se destruye, qué se salva y en qué orden, entre el `throw` y el `catch`?',
  omite: [
    'Los objetos se dibujan del mismo tamaño y en el orden en que nacen. Dentro de un marco el compilador los pone donde quiere.',
    'No se ve cómo se busca el `catch`. Antes de destruir nada, la biblioteca recorre la pila entera para saber si hay alguno. Se cuenta en el capítulo de los errores.',
    'Las funciones de la biblioteca que hacen el trabajo tienen sus propios marcos, debajo de estos, mientras dura.',
    'Si se compila con optimización, varias de estas funciones pueden acabar en un solo marco. El orden en que se destruyen los objetos es el mismo.',
  ],
  fuentes: [
    cpp23('§14.2, §14.3 y §14.4'),
    { recurso: '07-paper-1989-koenig-stroustrup-exceptions', lugar: '§5, pp. 9 y 10' },
  ],
  piezas: [
    {
      id: 'main',
      padre: null,
      nombre: 'El marco de `main`',
      categoria: 'implementacion',
      queEs: 'Lo que ha reservado la primera función en la pila. Es el único que sigue aquí al final.',
      porQue: 'En él está el `catch`, y la excepción se para en el primero que la sepa atender.',
      sinElla:
        'Sin ningún `catch` el programa termina, y con GCC y Clang en Linux no se destruye nada antes.',
      termino: 'marco-de-llamada',
    },
    {
      id: 'main/ventana',
      padre: 'main',
      nombre: '`ventana`',
      categoria: 'norma',
      queEs: 'Un objeto declarado delante del `try`.',
      porQue: 'Nació antes de entrar en el bloque, y el desenrollado solo llega hasta ahí.',
      detalle: ['Se destruye al final de `main`, como si no hubiera pasado nada.'],
      cita: cpp23('§14.3, párr. 2'),
    },
    {
      id: 'main/try',
      padre: 'main',
      nombre: 'El bloque `try`',
      categoria: 'norma',
      queEs: 'El trozo de `main` del que se atienden las excepciones.',
      porQue: 'Marca hasta dónde se deshace. Lo que nació dentro se destruye, y lo de fuera se queda.',
    },
    {
      id: 'main/try/simulacion',
      padre: 'main/try',
      nombre: '`simulacion`',
      categoria: 'norma',
      queEs: 'Un objeto que nació dentro del `try`.',
      porQue:
        'Es el tercero en morir y el último. Está en el mismo marco que el `catch`, y aun así ha terminado antes de que este empiece.',
    },
    {
      id: 'main/catch',
      padre: 'main',
      nombre: 'El `catch`',
      ingles: 'handler',
      categoria: 'norma',
      queEs: 'El bloque que atiende las excepciones de tipo `std::domain_error`.',
      porQue: 'Cuando empieza a ejecutarse ya está todo deshecho por debajo.',
      sinElla: 'La excepción seguiría buscando más arriba.',
      cita: cpp23('§14.4, párr. 3'),
    },
    {
      id: 'paso',
      padre: null,
      nombre: 'El marco de `paso`',
      categoria: 'implementacion',
      queEs: 'La función de en medio. No sabe nada de excepciones y no tiene ningún `try`.',
      porQue: 'El compilador ha dejado preparado qué destruir si se sale de ella desde la llamada a `mover`.',
      sinElla:
        'Si el lenguaje no se ocupara, cada función intermedia tendría que atender la excepción, limpiar y volver a lanzarla.',
      termino: 'marco-de-llamada',
    },
    {
      id: 'paso/rejilla',
      padre: 'paso',
      nombre: '`rejilla`',
      categoria: 'norma',
      queEs: 'Un objeto que estaba vivo cuando `paso` llamó a `mover`.',
      porQue: 'Es el segundo en morir. Si tuviera un archivo abierto, se cerraría ahora.',
    },
    {
      id: 'paso/resumen',
      padre: 'paso',
      nombre: 'El sitio de `resumen`',
      categoria: 'norma',
      queEs: 'Unos bytes reservados para un objeto que no ha llegado a nacer.',
      porQue:
        'Se declara detrás de la llamada que ha lanzado. No se destruye, porque no hay nada que destruir.',
      cita: cpp23('§14.3, párr. 2'),
    },
    {
      id: 'mover',
      padre: null,
      nombre: 'El marco de `mover`',
      categoria: 'implementacion',
      queEs: 'La función más profunda, de la que sale la excepción.',
      porQue:
        'Es el primer marco que se abandona. `mover` no devuelve nada a quien la llamó ni sigue por la línea siguiente.',
      sinElla: '`paso` construiría `resumen` y todo acabaría por el camino corriente.',
      termino: 'marco-de-llamada',
    },
    {
      id: 'mover/fuerza',
      padre: 'mover',
      nombre: '`fuerza`',
      categoria: 'norma',
      queEs: 'El objeto que nació justo antes del `throw`.',
      porQue: 'Es el último que se construyó y el primero que se destruye.',
    },
    {
      id: 'mover/lanzar',
      padre: 'mover',
      nombre: '`throw`',
      categoria: 'norma',
      queEs: 'La línea que corta la ejecución. Crea la excepción y no vuelve.',
      porQue: 'La función no puede hacer lo que le han pedido, y no hay ningún valor que pueda devolver.',
      cita: cpp23('§14.2, párr. 2 y 3'),
    },
    {
      id: 'mover/aceleracion',
      padre: 'mover',
      nombre: 'El sitio de `aceleracion`',
      categoria: 'norma',
      queEs: 'Otros bytes sin estrenar.',
      porQue: 'La línea que lo declara está detrás del `throw`, y no se ha ejecutado.',
    },
    {
      id: 'excepcion',
      padre: null,
      nombre: 'La excepción',
      ingles: 'exception object',
      categoria: 'implementacion',
      queEs: 'El objeto `std::domain_error` que ha creado el `throw`, con su texto dentro.',
      porQue:
        'No puede estar en ningún marco de estos, porque se van a tirar. La biblioteca le busca un sitio aparte.',
      detalle: [
        'La norma no dice dónde. En la ABI de Itanium, que es la que usan GCC y Clang en Linux, es memoria pedida para ella con `__cxa_allocate_exception`.',
        'Se destruye cuando acaba el `catch` que la atiende.',
      ],
      cita: cpp23('§14.2, párr. 4'),
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'mover/lanzar',
      hacia: 'mover/aceleracion',
      explicacion: 'Está escrito delante, y al ejecutarse la línea de `aceleracion` ya no tiene turno.',
    },
    {
      tipo: 'necesita',
      desde: 'paso/resumen',
      hacia: 'mover',
      explicacion: 'Solo se construye cuando `mover` termina bien y se vuelve a `paso`.',
    },
    {
      tipo: 'alimenta',
      desde: 'mover/lanzar',
      hacia: 'excepcion',
      explicacion: 'El `throw` construye la excepción fuera de la pila.',
    },
    {
      tipo: 'apunta',
      desde: 'main/catch',
      hacia: 'excepcion',
      explicacion: '`e` es una referencia al objeto que se lanzó. Por eso todavía tiene su texto.',
    },
    {
      tipo: 'precede',
      desde: 'mover/fuerza',
      hacia: 'paso/rejilla',
      explicacion: 'Muere antes, porque nació después.',
    },
    {
      tipo: 'precede',
      desde: 'paso/rejilla',
      hacia: 'main/try/simulacion',
      explicacion: 'Un marco se vacía entero antes de tocar el de arriba.',
    },
    {
      tipo: 'precede',
      desde: 'main/try/simulacion',
      hacia: 'main/catch',
      explicacion: 'El `catch` no empieza hasta que no queda nada por destruir dentro del `try`.',
    },
    {
      tipo: 'protege',
      desde: 'main/try',
      hacia: 'main/ventana',
      explicacion: 'El desenrollado se para en el borde del bloque, y `ventana` está al otro lado.',
    },
    {
      tipo: 'necesita',
      desde: 'main',
      hacia: 'paso',
      explicacion: 'Espera a que vuelva. Con una excepción no va a volver, y sigue por el `catch`.',
    },
    {
      tipo: 'necesita',
      desde: 'paso',
      hacia: 'mover',
      explicacion: 'Espera a que vuelva para construir `resumen`.',
    },
  ],
  recorridos: [
    {
      id: 'sube-la-excepcion',
      titulo: 'Desde el `throw` hasta el `catch`',
      pasos: [
        { pieza: 'mover/lanzar', texto: 'La masa es cero. Se crea la excepción y `mover` no sigue.' },
        { pieza: 'excepcion', texto: 'Está fuera de la pila, y no le afecta lo que viene.' },
        { pieza: 'mover/fuerza', texto: 'Se destruye `fuerza`, que fue la última en nacer.' },
        { pieza: 'mover/aceleracion', texto: 'Aquí no hay ningún objeto. El marco de `mover` se abandona.' },
        { pieza: 'paso/rejilla', texto: 'En `paso` estaba viva `rejilla`. Se destruye.' },
        { pieza: 'paso/resumen', texto: '`resumen` no llegó a nacer. Se abandona también este marco.' },
        {
          pieza: 'main/try/simulacion',
          texto: 'Dentro del `try` de `main` queda `simulacion`, y se destruye.',
        },
        { pieza: 'main/catch', texto: 'Con todo deshecho, empieza el `catch`.' },
        { pieza: 'main/ventana', texto: '`ventana` sigue viva, y morirá al final de `main`.' },
      ],
    },
    {
      id: 'sin-excepcion',
      titulo: 'Si la masa no fuera cero',
      pasos: [
        { pieza: 'mover/fuerza', texto: 'Nace `fuerza`.' },
        {
          pieza: 'mover/aceleracion',
          texto: 'Nace `aceleracion`. Al acabar `mover` muere ella y después `fuerza`.',
        },
        { pieza: 'paso/resumen', texto: 'De vuelta en `paso` nace `resumen`. Mueren `resumen` y `rejilla`.' },
        {
          pieza: 'main/try/simulacion',
          texto: 'Al cerrar el `try` muere `simulacion`. El `catch` no se ejecuta.',
        },
        {
          pieza: 'main/ventana',
          texto: 'Y al final, `ventana`. El orden es siempre el contrario al de nacer.',
        },
      ],
    },
  ],
};

export default lamina;
