import type { Lamina } from '#dominio/anatomia/lamina.ts';

const cpp23 = (lugar: string) => ({ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar });

const lamina: Lamina = {
  id: 'lam-desenrollado-de-pila',
  titulo: 'Tres funciones y una excepción que sube',
  pregunta: '¿Qué se destruye, qué se salva y en qué orden, entre el `throw` y el `catch`?',
  omite: [
    'Los objetos se dibujan del mismo tamaño y en el orden en que nacen. Dentro de un marco el compilador los pone donde quiere.',
    'De las dos veces que se recorre la pila solo se ve la segunda, la que destruye. La primera, la que busca el `catch`, no cambia nada.',
    'En el letrero del `catch` no caben `const`, `std::` ni el nombre `e`, que en el programa sí están.',
    'Las funciones de la biblioteca que hacen el trabajo tienen sus propios marcos, debajo de estos, mientras dura.',
    'Si se compila con optimización, varias de estas funciones pueden acabar en un solo marco. El orden en que se destruyen los objetos es el mismo.',
  ],
  fuentes: [
    cpp23('§14.2 a §14.6 y §17.5'),
    { recurso: '07-paper-1989-koenig-stroustrup-exceptions', lugar: '§1, §2, §4 a §7, §13 y §16.5' },
    { recurso: '06-2026-itanium-cxx-abi-exception-handling', lugar: '§1.1, §2.4 y §3.3.1' },
    { recurso: '07-guide-2026-isocpp-core-guidelines', lugar: 'E.17 y E.18' },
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
        'Es el tercero en morir, y el último de los que se lleva la excepción. Está en el mismo marco que el `catch`, y termina antes de que este empiece.',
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
      capitulo: 'errores-y-excepciones',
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
        {
          pieza: 'mover/lanzar',
          texto:
            'La masa es cero, y `mover` no puede hacer lo que le han pedido. Crea la excepción y no sigue.',
        },
        {
          pieza: 'excepcion',
          texto: 'La excepción se guarda fuera de la pila, así que no le afecta nada de lo que viene ahora.',
        },
        {
          pieza: 'mover/fuerza',
          texto:
            'Antes de salir de `mover` se destruye `fuerza`. Es la última que nació, y muere la primera.',
        },
        {
          pieza: 'mover/aceleracion',
          texto:
            '`aceleracion` no llegó a nacer. Como no queda nada más que destruir, el marco de `mover` se abandona.',
        },
        {
          pieza: 'paso/rejilla',
          texto: 'En `paso` estaba viva `rejilla`, y se destruye aunque `paso` no diga nada de excepciones.',
        },
        {
          pieza: 'paso/resumen',
          texto:
            '`resumen` iba a nacer cuando volviera `mover`, y no ha vuelto. Su sitio está vacío, y este marco también se abandona.',
        },
        {
          pieza: 'main/try/simulacion',
          texto:
            'La excepción llega al `try` de `main`. De lo que nació dentro queda `simulacion`, y se destruye.',
        },
        {
          pieza: 'main/catch',
          texto: 'Con todo recogido por debajo empieza el `catch`, que mira la excepción allí donde está.',
        },
        {
          pieza: 'main/ventana',
          texto:
            'Al acabar el `catch` se destruye la excepción. `ventana` nació antes del `try`, así que llega viva al final de `main` y muere la última.',
        },
      ],
    },
    {
      id: 'sin-excepcion',
      titulo: 'Con una masa que no es cero',
      pasos: [
        {
          pieza: 'mover/fuerza',
          texto: 'La masa es 2. `fuerza` ya ha nacido, y el `throw` de la línea siguiente no se ejecuta.',
        },
        {
          pieza: 'mover/aceleracion',
          texto: 'Nace `aceleracion`, y con ella `mover` ha hecho todo su trabajo.',
        },
        {
          pieza: 'paso/resumen',
          texto:
            'Al volver de `mover` mueren `aceleracion` y `fuerza`, y en `paso` le llega el turno a `resumen`.',
        },
        {
          pieza: 'main/try/simulacion',
          texto:
            'Acaba `paso` y mueren `resumen` y `rejilla`. Al cerrar el `try` muere `simulacion`, y el `catch` se salta entero.',
        },
        {
          pieza: 'main/ventana',
          texto:
            'Muere `ventana`, que fue la primera en nacer. Cada objeto ha muerto antes que los que ya estaban cuando él nació.',
        },
      ],
    },
    {
      id: 'con-return',
      titulo: '`return` en lugar de `throw`',
      pasos: [
        {
          pieza: 'mover/lanzar',
          texto: '`mover` ve que la masa es cero y vuelve sin haber calculado nada. A `paso` no se lo dice.',
        },
        {
          pieza: 'mover/fuerza',
          texto: 'Con un `return` también se sale de la función, así que `fuerza` se destruye igual.',
        },
        {
          pieza: 'paso/resumen',
          texto:
            '`paso` sigue por la línea de después, como si todo hubiera ido bien, y construye un `resumen` de una cuenta que no se ha hecho.',
        },
        {
          pieza: 'main/try/simulacion',
          texto: 'Lo demás muere en orden. El `catch` no se ejecuta, porque nadie ha lanzado nada.',
        },
        {
          pieza: 'main/ventana',
          texto:
            '`ventana` muere la última y el programa acaba con un 0, que es lo que se devuelve cuando no ha fallado nada.',
        },
      ],
    },
    {
      id: 'atender-en-medio',
      titulo: '`paso` la atiende, y no sube más',
      pasos: [
        {
          pieza: 'paso',
          texto:
            'Esta versión de `paso` llama a `mover` dentro de un `try`, y su `catch (...)` vale para cualquier excepción. `mover` acaba de lanzar una.',
        },
        {
          pieza: 'mover/fuerza',
          texto: '`fuerza` se destruye y el marco de `mover` se abandona, igual que antes.',
        },
        {
          pieza: 'paso',
          texto:
            'El `catch` de `paso` recoge la excepción. `rejilla` sigue viva, porque nació antes de ese `try`.',
        },
        {
          pieza: 'paso/resumen',
          texto:
            'Al acabar el `catch` la excepción se destruye y `paso` sigue por la línea siguiente. Nace `resumen`, aunque `mover` no haya calculado nada.',
        },
        {
          pieza: 'main/ventana',
          texto:
            'A `main` no le llega ninguna noticia. Su `catch` se salta, y los cuatro que quedaban mueren por el camino corriente.',
        },
      ],
    },
    {
      id: 'relanzar',
      titulo: '`paso` la atiende y la deja seguir',
      pasos: [
        {
          pieza: 'paso',
          texto:
            '`fuerza` ya ha muerto, y el `catch (...)` de `paso` tiene la excepción. Dentro hay un `throw;`, sin nada detrás.',
        },
        {
          pieza: 'paso/rejilla',
          texto:
            '`throw;` la deja seguir subiendo, así que también se sale de `paso`. `rejilla` muere y `resumen` no llega a nacer.',
        },
        {
          pieza: 'main/try/simulacion',
          texto: 'La subida continúa como si `paso` no hubiera dicho nada, y en `main` muere `simulacion`.',
        },
        {
          pieza: 'excepcion',
          texto: 'El `catch` de `main` recibe la misma excepción, con su tipo y su texto.',
        },
      ],
    },
    {
      id: 'sin-nadie-que-la-atienda',
      titulo: 'Una excepción que nadie atiende',
      pasos: [
        {
          pieza: 'excepcion',
          texto:
            '`mover` lanza una excepción de otro tipo, `std::invalid_argument`, con el mismo texto de antes.',
        },
        {
          pieza: 'main/catch',
          texto:
            'El único `catch` que hay es para `domain_error`, y esta no lo es. No queda nadie a quien preguntar.',
        },
        {
          pieza: 'main',
          texto:
            'Se llama a `std::terminate` y el programa se para. Con GCC y Clang en Linux se para antes de haber destruido nada, y los cuatro objetos siguen vivos.',
        },
      ],
    },
    {
      id: 'noexcept-en-medio',
      titulo: '`paso` promete que no sale ninguna',
      pasos: [
        {
          pieza: 'paso',
          texto:
            '`paso` lleva `noexcept`, con lo que promete que de ella no sale ninguna excepción. `mover` no ha prometido nada, y acaba de lanzar una.',
        },
        {
          pieza: 'mover/fuerza',
          texto: 'De `mover` sale como siempre, y `fuerza` se destruye.',
        },
        {
          pieza: 'main',
          texto:
            'De `paso` no puede salir, así que se llama a `std::terminate`. El `catch` de `main` se queda sin empezar, y `rejilla`, `simulacion` y `ventana`, sin destruir.',
        },
      ],
    },
    {
      id: 'un-destructor-que-lanza',
      titulo: 'Un destructor que también lanza',
      pasos: [
        {
          pieza: 'mover/fuerza',
          texto: '`mover` ha lanzado y `fuerza` se ha destruido. Hasta aquí, todo como siempre.',
        },
        {
          pieza: 'paso/rejilla',
          texto:
            'En esta versión `rejilla` guarda un archivo y lo cierra al destruirse. El disco está lleno, así que su destructor lanza otra excepción.',
        },
        {
          pieza: 'excepcion',
          texto: 'Hay dos en marcha, y el lenguaje no tiene ninguna regla para quedarse con una.',
        },
        {
          pieza: 'main',
          texto:
            'Por eso se llama a `std::terminate`. Lo que se lee en la pantalla es el texto de la segunda, y de la partícula sin masa no se entera nadie.',
        },
      ],
    },
    {
      id: 'con-exit',
      titulo: '`std::exit` en mitad de `mover`',
      pasos: [
        {
          pieza: 'mover/lanzar',
          texto: '`mover` decide que así no se puede seguir, y llama a `std::exit`.',
        },
        {
          pieza: 'main',
          texto:
            'De esa llamada no se vuelve. Los cuatro objetos se quedan sin destruir, y el programa acaba con el código que le han dado, un 0 que dice que todo ha ido bien.',
        },
      ],
    },
    {
      id: 'con-un-puntero',
      titulo: '`rejilla` hecha con `new`',
      pasos: [
        {
          pieza: 'paso/rejilla',
          texto:
            'Esta versión de `paso` construye la rejilla con `new`. En su marco solo hay un puntero, y la rejilla está fuera de la pila.',
        },
        {
          pieza: 'mover/fuerza',
          texto: '`mover` lanza como antes, y `fuerza` se destruye.',
        },
        {
          pieza: 'paso',
          texto:
            'El puntero desaparece con el marco de `paso`. El `delete` estaba escrito detrás de la llamada, y esa línea no se ha ejecutado.',
        },
        {
          pieza: 'paso/rejilla',
          texto:
            'La excepción se atiende en `main` y el programa sigue, pero de esta rejilla ya no sabe nadie la dirección, y no se puede liberar.',
        },
      ],
    },
    {
      id: 'un-constructor-que-lanza',
      titulo: 'Lanza el constructor de `resumen`',
      pasos: [
        {
          pieza: 'mover',
          texto: 'Con una masa de 2, `mover` hace su trabajo y vuelve. Sus dos objetos ya se han destruido.',
        },
        {
          pieza: 'paso/resumen',
          texto: 'Le toca a `resumen`, y su constructor lanza una excepción antes de acabar.',
        },
        {
          pieza: 'paso/rejilla',
          texto:
            '`rejilla` se destruye, porque estaba viva. De `resumen` no se ejecuta el destructor, porque nunca llegó a estar construido.',
        },
        {
          pieza: 'excepcion',
          texto: 'En `main` se atiende igual que las otras, y lo único que cambia es el texto.',
        },
      ],
    },
  ],
};

export default lamina;
