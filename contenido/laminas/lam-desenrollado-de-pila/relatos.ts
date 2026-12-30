/**
 * Lo que se lee de cada pieza. Quién muere en cada caso, y en qué orden, está grabado en `ejemplos/raii/otros-finales`. Lo
 * que ocupa cada marco se ha medido con `ejemplos/raii/desenrollado/subir.cpp`, GCC 15.2 y sin optimizar.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

export const OBRAS = {
  cpp23: '07-spec-2023-wg21-cpp23-n4950',
  koenig: '07-paper-1989-koenig-stroustrup-exceptions',
  abi: '06-2026-itanium-cxx-abi-exception-handling',
  guias: '07-guide-2026-isocpp-core-guidelines',
} as const;

export const RELATOS: Readonly<Record<string, Relato>> = {
  main: {
    apartados: [
      {
        parrafos: [
          'Cuando se llama a una función se le aparta un trozo de la pila, su marco de llamada, y en él viven sus variables hasta que acaba. Aquí hay tres a la vez, porque `main` ha llamado a [`paso`](paso) y está parada hasta que vuelva, y `paso` ha llamado a [`mover`](mover), que es la única que se está ejecutando.',
          '[Sigue a la excepción](caso:sube-la-excepcion) desde que sale de `mover` y verás que las otras dos funciones se vacían y desaparecen, mientras que `main` se queda, porque en ella está [el `catch`](main/catch).',
        ],
      },
      {
        titulo: 'En sus 96 bytes está apuntado cómo volver',
        parrafos: [
          'Son los que gasta GCC sin optimizar. Ocho guardan la dirección por la que tiene que seguir quien llamó a `main`, 24 guardan tres registros del procesador que ese otro estaba usando, y en los 64 que quedan están `ventana`, `simulacion` y lo que apunta el compilador para él. `paso` ocupa 64, y `mover`, 80. Para soltar los 240 no hace falta ningún gestor ni ningún `free`, porque basta con mover el registro que dice dónde acaba la pila.',
        ],
      },
      {
        titulo: 'Más arriba ya no hay a quién preguntar',
        parrafos: [
          '[Una excepción que no encaja](caso:sin-nadie-que-la-atienda) en este `catch` ha llegado al final, y el programa se para. Muchos programas ponen además un `catch (...)`, que vale para cualquiera y hace que la pila se recoja siempre. A cambio se pierde una pista, porque si nadie la atiende un depurador enseña todavía `mover`, `paso` y `main`, y se ve desde dónde se lanzó, mientras que dentro de ese `catch` ya solo queda `main`.',
        ],
      },
      {
        titulo: 'Con `std::exit` no se llega a la llave',
        parrafos: [
          '[Cuando `mover` llama a `std::exit`](caso:con-exit), el programa acaba allí mismo. `main` no sigue por ninguna parte, y los cuatro objetos se quedan como estaban{cpp23 §17.5, párr. 9, p. 525}, de modo que si alguno tenía que guardar algo al destruirse, no lo guarda.',
        ],
      },
    ],
  },

  'main/ventana': {
    apartados: [
      {
        parrafos: [
          'Es un `Aviso`, una clase pequeña que escribe una línea cuando nace y otra cuando muere, y que por dentro solo lleva la dirección de su nombre, 8 bytes. En el programa hay seis, para saber por lo que escriben en qué orden pasa todo.',
        ],
      },
      {
        titulo: 'Se salva porque nació una línea antes',
        parrafos: [
          'Al subir la excepción se destruye lo que se ha construido desde que se entró en [el `try`](main/try), y `ventana` ya estaba. Si su línea se bajara una, a la otra parte de la llave, moriría la cuarta y antes de que empezara el `catch`.',
        ],
      },
      {
        titulo: 'El `catch` todavía puede usarla',
        parrafos: [
          'Lo que haga falta para contar qué ha fallado o para volver a intentarlo, como el nombre del archivo que se estaba leyendo, se declara donde está ella, porque lo que hay dentro del `try`, como [`simulacion`](main/try/simulacion), ya no existe al llegar al `catch`.',
        ],
      },
      {
        titulo: 'Muere la última, si el programa llega a la llave',
        parrafos: [
          'Fue la primera en nacer y es la última en irse, [con excepción](caso:sube-la-excepcion) y [sin ella](caso:sin-excepcion). Se queda sin destruir cuando el programa acaba antes de esa llave, y eso pasa si alguien llama a [`std::exit`](caso:con-exit) o si la excepción se queda sin atender, porque [nadie la espera](caso:sin-nadie-que-la-atienda), porque [`paso` había prometido](caso:noexcept-en-medio) que de ella no saldría ninguna o porque por el camino [se ha juntado con otra](caso:un-destructor-que-lanza).',
        ],
      },
    ],
  },

  'main/try': {
    apartados: [
      {
        parrafos: [
          'Señala la parte de `main` de la que se van a atender las excepciones. Dentro están [`simulacion`](main/try/simulacion) y la llamada a `paso`, y detrás va [lo que hay que hacer](main/catch) si de ahí sale alguna.',
        ],
      },
      {
        titulo: 'Vale también para lo que está dos llamadas más abajo',
        parrafos: [
          'El `throw` está escrito en `mover`, lejos de estas llaves, y da igual. Lo que cuenta es por dónde se ha ido pasando al ejecutar, así que entra cualquier función a la que se haya llamado desde aquí, y también las que hayan llamado ellas.{koenig §2, p. 2}',
        ],
      },
      {
        titulo: 'Su primera llave es el borde de lo que se deshace',
        parrafos: [
          'Lo que ya vivía al llegar a ella se queda, como [`ventana`](main/ventana), y lo que ha nacido después se destruye.{cpp23 §14.3, párr. 2, p. 454} Son las tres muertes que hay [antes del `catch`](caso:sube-la-excepcion), una en cada función.',
        ],
      },
      {
        titulo: 'Entrar y salir de él no cuesta ni una instrucción',
        parrafos: [
          'GCC no añade ninguna, y [cuando nada falla](caso:sin-excepcion) el procesador ejecuta lo mismo con `try` que sin él. Dónde empieza y dónde acaba se deja escrito al compilar en una tabla, que solo se mira si alguien lanza algo.',
        ],
      },
      {
        titulo: 'Si hay muchos, alguien está limpiando a mano',
        parrafos: [
          'Un `try` puede llevar otro dentro, y entonces se pregunta primero al de dentro.{cpp23 §14.2, párr. 2, p. 454} Aun así, las Core Guidelines piden que haya pocos{guias E.18} y que no se atienda en cada función lo que allí no se sabe resolver.{guias E.17} Si lo único que se quería era soltar un archivo o un cerrojo, de eso ya se ocupa [un destructor](paso/rejilla).',
        ],
      },
    ],
  },

  'main/try/simulacion': {
    apartados: [
      {
        parrafos: [
          'Está en el mismo marco que [`ventana`](main/ventana) y es de la misma clase, y solo se diferencian en que la línea de `simulacion` está dentro del `try`. Con eso basta para que muera, la tercera, justo antes de que empiece el `catch`.',
        ],
      },
      {
        titulo: 'Se vacía una parte del marco, y el marco sigue',
        parrafos: [
          'A `mover` y a `paso` [se las abandona enteras](caso:sube-la-excepcion). Con `main` no se puede hacer lo mismo, porque es la que va a atender la excepción, así que se destruye lo que hay dentro del `try` y su hueco se queda ahí, vacío, en una función que va a continuar.',
        ],
      },
      {
        titulo: 'En el `catch` su nombre ya no existe',
        parrafos: [
          "Si ahí se escribe `simulacion.nombre`, GCC contesta `'simulacion' was not declared in this scope`, que no está declarada en ese sitio. Mejor que lo diga entonces, porque cuando esa línea se ejecutara no habría ninguna `simulacion` que leer. Lo que el `catch` tenga que saber va [dentro de la excepción](excepcion) o se declara delante del `try`.",
        ],
      },
      {
        titulo: 'Si nadie lanza, muere en la segunda llave del `try`',
        parrafos: [
          'Es lo que hace cuando [la masa no es cero](caso:sin-excepcion), y también cuando [`paso` ha atendido la excepción](caso:atender-en-medio) y aquí no ha llegado nada. En los dos casos el `catch` se salta entero, y el destructor de `simulacion` hace lo mismo que habría hecho al pasar la excepción.',
        ],
      },
    ],
  },

  paso: {
    apartados: [
      {
        parrafos: [
          'Llama a [`mover`](mover), espera a que vuelva y construye `resumen`. En su código no hay ni una palabra de excepciones, pero esta vez `mover` no vuelve, y a `paso` [la abandonan](caso:sube-la-excepcion) por la mitad.',
        ],
      },
      {
        titulo: 'El compilador le ha escrito una salida más',
        parrafos: [
          'En el código que hace GCC hay dos llamadas al destructor de [`rejilla`](paso/rejilla). Una está al final, donde la pondría cualquiera. La otra está en un trozo aparte al que solo se llega con una excepción, y que acaba mandándola seguir hacia arriba. De `resumen` solo hay una, la del final, porque si algo falla antes de que nazca no hay nada que destruir.',
        ],
      },
      {
        titulo: 'Una tabla dice qué hay que destruir en cada línea',
        parrafos: [
          'Koenig y Stroustrup contaron dos maneras de saberlo. En una, cada función va contando los objetos que construye{koenig §5, pp. 10 y 11}, y eso se paga siempre, aunque no falle nada. En la otra, que tomaron de dos lenguajes anteriores, Clu y Modula-2+, el compilador deja escrita una tabla que solo se mira cuando se lanza algo{koenig §16.5, p. 25}, y es la que usan GCC y Clang. La que hace GCC para `paso` tiene tres renglones: si se estaba construyendo `rejilla` no hay nada que destruir, si se estaba en la llamada a `mover` o [construyendo `resumen`](caso:un-constructor-que-lanza) hay que destruir la rejilla, y desde el propio trozo de limpieza ya no queda nada por hacer.',
        ],
      },
      {
        titulo: 'Con un `try` suyo decide si la excepción pasa',
        parrafos: [
          'Puede [atenderla](caso:atender-en-medio), y entonces `main` no se entera de que algo haya fallado. Si dentro de su `catch` escribe `throw;`, [la excepción continúa](caso:relanzar) cuando `paso` ha hecho lo que tuviera que hacer, como quitar un dato que se había quedado a medias. Atenderla y soltarla sin haber hecho nada es como no haber escrito el `try`, y las Core Guidelines lo ponen de ejemplo de lo que no hay que hacer.{guias E.17}',
        ],
      },
      {
        titulo: '`noexcept` es una promesa que nadie comprueba',
        parrafos: [
          '[Con esa palabra](caso:noexcept-en-medio) se dice que de `paso` no sale ninguna excepción. Que `mover` pueda lanzar no impide que compile, y el compilador ni siquiera tiene permitido rechazarlo.{cpp23 §14.5, párr. 5, p. 458} Si llega una, el programa se para en esta función, aunque en `main` hubiera quien supiera atenderla.',
        ],
      },
    ],
  },

  'paso/rejilla': {
    apartados: [
      {
        parrafos: [
          'Estaba viva cuando `paso` llamó a `mover`, así que se destruye al pasar la excepción, la segunda, detrás de [`fuerza`](mover/fuerza). Aquí solo escribe una línea. Si guardara un archivo abierto o un cerrojo echado, los soltaría en este momento, sin que `paso` lo haya pedido en ninguna parte.',
        ],
      },
      {
        titulo: 'De lo que se crea con `new` solo muere el puntero',
        parrafos: [
          '[Cámbiala](caso:con-un-puntero) por `Aviso* rejilla = new Aviso{"rejilla"};` y en el marco habrá una dirección de 8 bytes. Cuando `paso` se abandona se va la dirección, y la rejilla sigue en la memoria dinámica, viva y sin que nadie sepa ya dónde está, porque el `delete` se había escrito en la última línea, detrás de la llamada a `mover`.',
        ],
      },
      {
        titulo: 'Con dos excepciones a la vez no se sabe cuál seguir',
        parrafos: [
          'Cerrar un archivo puede fallar, y lo primero que se le ocurre a uno es lanzar desde el destructor. [Si ya estaba subiendo otra](caso:un-destructor-que-lanza), ahora hay dos. Koenig y Stroustrup no encontraron ninguna regla general para elegir entre la de antes y la nueva, y decidieron que el programa acabara.{koenig §5.2, p. 11}',
          'Hoy un destructor que lanza para el programa también cuando no hay ninguna otra, porque es `noexcept` mientras no se le escriba lo contrario a él o al de algo que lleve dentro.{cpp23 §14.5, párr. 8, p. 458} Al de este caso hubo que ponerle `noexcept(false)`.',
        ],
      },
      {
        titulo: 'Si la excepción se atiende en `paso`, a ella no le toca',
        parrafos: [
          '[El `try` de `paso`](caso:atender-en-medio) empieza una línea más abajo, y `rejilla` queda en el lado que se salva, como `ventana` en `main`. Muere después, en la llave de su función.',
        ],
      },
    ],
  },

  'paso/resumen': {
    apartados: [
      {
        parrafos: [
          'En el marco hay sitio para `resumen` desde que empezó `paso`, 8 bytes pegados a los de `rejilla`, y dentro no hay ningún `resumen`. Su línea está detrás de la llamada a [`mover`](mover), y no se ha llegado a ella.',
        ],
      },
      {
        titulo: 'Lo que no ha nacido no se destruye',
        parrafos: [
          'Su destructor leería en esos 8 bytes la dirección de un nombre, y lo que hay ahí es lo que dejara la última función que usó ese trozo de pila. Por eso [al subir](caso:sube-la-excepcion) solo se destruye lo que se ha llegado a construir{cpp23 §14.3, párr. 2, p. 454}, y el marco se abandona con este sitio sin tocar.',
        ],
      },
      {
        titulo: 'Un constructor que lanza deja el objeto sin nacer',
        parrafos: [
          '[Haz que falle el suyo](caso:un-constructor-que-lanza). El sitio estaba y el constructor había empezado, pero un objeto no está construido hasta que su constructor acaba{koenig §6, p. 11}, y su destructor no se ejecuta. Sí se destruyen los miembros que ya estuvieran hechos.{cpp23 §14.3, párr. 3, p. 455} De ahí sale el consejo de dejar cada recurso en un miembro distinto, porque si el segundo no se consigue, el primero se suelta sin que nadie lo pida.',
        ],
      },
      {
        titulo: 'Con un `return` nace de una cuenta que no se ha hecho',
        parrafos: [
          '[Cambia el `throw`](caso:con-return) por un `return` y `paso` seguirá por esta línea, porque nadie le ha dicho que algo haya ido mal. Se construye un resumen, el programa acaba con un 0 y el error se queda dentro de un resultado que parece bueno.',
        ],
      },
    ],
  },

  mover: {
    apartados: [
      {
        parrafos: [
          'Es la última a la que se ha llamado, y la que descubre que la masa es cero. Lo que no sabe es qué hacer con eso. Puede que la partícula venga de un archivo mal escrito, y entonces bastaría con saltársela, o que el fallo esté en el programa, y más valdría parar. Quien lo sabe es [`main`](main), que está dos llamadas más arriba y no mira las masas.{koenig §1, p. 1}',
        ],
      },
      {
        titulo: 'Sin excepciones podría hacer cuatro cosas',
        parrafos: [
          'Podría [parar el programa](caso:con-exit), sin consultarlo con nadie, o [volver como si nada](caso:con-return) y dejar que las cuentas siguieran mal. Si devuelve un valor que signifique «error», `paso` tiene que mirarlo y pasárselo a `main`, y lo mismo cada función que haya en medio. Le queda llamar a otra función que le hayan dado para estos casos, que si no lo arregla tendrá que elegir una de las tres de antes.{koenig §13, p. 19}',
        ],
      },
      {
        titulo: 'De una llamada que lanza no se vuelve a la línea siguiente',
        parrafos: [
          '`paso` esperaba a que `mover` terminase, y `mover` no termina. Se vacía, se abandonan sus 80 bytes y el procesador continúa en otro sitio, el trozo de limpieza de [`paso`](paso). Lo que hubiera en esos bytes sigue escrito hasta que otra llamada los ocupe, y ya no es de nadie.',
        ],
      },
      {
        titulo: 'Con una masa de 2 es una función como cualquiera',
        parrafos: [
          '[El `throw` no se ejecuta](caso:sin-excepcion), nacen sus dos objetos, mueren en la llave y se vuelve a `paso` con todo hecho. En ninguna de esas líneas se nota que la función pueda lanzar.',
        ],
      },
    ],
  },

  'mover/fuerza': {
    apartados: [
      {
        parrafos: [
          'Nació justo antes del `throw`, así que es la última que se construyó y la primera que se destruye. Detrás van [`rejilla`](paso/rejilla) y [`simulacion`](main/try/simulacion), al revés de como nacieron.{cpp23 §14.3, párr. 2, p. 455}',
        ],
      },
      {
        titulo: 'Se empieza por la última para no quitarle a nadie lo que usa',
        parrafos: [
          'Un objeto, cuando nace, puede apoyarse en los que ya están, y en los que vendrán después no. Si `fuerza` guardara una referencia a `rejilla`, su destructor todavía podría leerla, porque a la rejilla no le ha llegado el turno. En el otro orden se encontraría con un sitio del que ya se han llevado todo.',
        ],
      },
      {
        titulo: 'Su destructor no sabe por qué lo llaman',
        parrafos: [
          'Con [una masa que no es cero](caso:sin-excepcion), con [un `return`](caso:con-return) o con la excepción, es el mismo y escribe la misma línea. Si le hiciera falta saberlo, `std::uncaught_exceptions()` dice cuántas excepciones hay subiendo.{cpp23 §14.6.3, p. 460} Cuando da una más que al nacer, se está saliendo porque algo ha fallado.',
        ],
      },
      {
        titulo: 'La limpieza llega hasta donde se para la excepción',
        parrafos: [
          'Con [`noexcept` en `paso`](caso:noexcept-en-medio), `fuerza` muere y `rejilla` no, porque se va recogiendo función a función y al llegar a la que lo ha prometido se acaba el programa. Si [no hay quien la atienda](caso:sin-nadie-que-la-atienda), no se empieza siquiera, y `fuerza` sigue viva.',
        ],
      },
    ],
  },

  'mover/lanzar': {
    apartados: [
      {
        parrafos: [
          'En esta línea pasan dos cosas. Se construye [la excepción](excepcion), con el texto que va entre comillas, y se empieza a buscar quién la atienda. A la línea de abajo ya no se llega.',
        ],
      },
      {
        titulo: 'Primero se busca el `catch` y después se destruye',
        parrafos: [
          'La pila se recorre dos veces.{abi §1.1} En la primera se le pregunta a cada función, de `mover` para arriba, si tiene un `catch` que valga, y no se toca nada. Cuando aparece uno empieza la segunda, que es [la que destruye y abandona](caso:sube-la-excepcion). Si [no aparece ninguno](caso:sin-nadie-que-la-atienda), la segunda no llega a empezar, y los objetos siguen todos vivos cuando el programa se para.',
        ],
      },
      {
        titulo: 'No se llama `raise` porque ese nombre ya estaba cogido',
        parrafos: [
          '`raise` y `signal` eran funciones de la biblioteca de C, y Koenig y Stroustrup tuvieron que buscar otra palabra. Decían también que un `throw` se parece un poco a llamar a una función, porque se le da un valor, y otro poco a un `return`, porque se sale de donde se está.{koenig §2, p. 3}',
        ],
      },
      {
        titulo: 'Sale caro, y está pensado para usarse poco',
        parrafos: [
          'En una cadena de dieciséis llamadas, medida con GCC, llevar un error hasta arriba con códigos cuesta 217 instrucciones, y con una excepción, 50\u202F873. Cuando no falla nada pasa lo contrario, porque con los códigos hay que mirar en cada nivel y con la excepción no se mira en ninguno. Quienes las diseñaron contaban con que se lanzaran muy pocas, y no querían que sirvieran como otra manera de [volver](caso:con-return).{koenig §1, p. 1}',
        ],
      },
    ],
  },

  'mover/aceleracion': {
    apartados: [
      {
        parrafos: [
          'Su línea está detrás del `throw` y no se ejecuta. Los 8 bytes se apartaron al empezar `mover`, y [se van con el marco](caso:sube-la-excepcion) sin haber tenido nada dentro.',
        ],
      },
      {
        titulo: 'A partir de aquí la masa no puede ser cero',
        parrafos: [
          'Con el `if` y [su `throw`](mover/lanzar) hechos, en cualquier línea de detrás se puede dividir por la masa sin volver a mirarla, porque de un `throw` no se vuelve. En PL/I y en Mesa, quien atendía el error podía mandar seguir desde donde se había lanzado, y Koenig y Stroustrup lo descartaron porque entonces, aquí debajo, ya no se podría dar nada por hecho.{koenig §7, p. 13}',
        ],
      },
      {
        titulo: 'Una limpieza puesta en esta línea se salta',
        parrafos: [
          'Un `close` o un `unlock()` escrito aquí se ejecuta siempre que se prueba el programa con masas normales, y deja de ejecutarse el día que llega un cero. Es lo que le pasa al `delete` de [la rejilla hecha con `new`](caso:con-un-puntero). En [un destructor](mover/fuerza) no depende de que se llegue a ninguna línea.',
        ],
      },
      {
        titulo: 'Con una masa de 2 es la primera en morir',
        parrafos: [
          '[Nace](caso:sin-excepcion), y como ha sido la última, al acabar `mover` se destruye antes que `fuerza`.',
        ],
      },
    ],
  },

  excepcion: {
    apartados: [
      {
        parrafos: [
          'Es un objeto corriente, un `std::domain_error` con un texto dentro, y lo que tiene de raro es dónde está. En la pila no puede vivir, porque los marcos por los que va a pasar se van a abandonar. La norma dice que se le busca un sitio y no dice cuál{cpp23 §14.2, párr. 4, p. 454}, y GCC y Clang en Linux le piden memoria dinámica.{abi §2.4.2}',
        ],
      },
      {
        titulo: 'Una frase de 23 bytes necesita 192',
        parrafos: [
          'Son dos trozos. En uno de 144 va el objeto, que mide 16, y delante de él 128 en los que la biblioteca apunta de qué tipo es, cómo se destruye y cuántos la están atendiendo. En el otro, de 48, va el texto con su cero al final y 24 bytes más de cuenta.',
        ],
      },
      {
        titulo: 'Se puede lanzar aunque no quede memoria',
        parrafos: [
          'Si no le dan los bytes que pide, la biblioteca los saca de una reserva que tenía guardada para eso.{abi §3.3.1} Está sobre todo para `std::bad_alloc`, que avisa de que la memoria se ha acabado y tiene que poder salir justo entonces.{abi §2.4.2}',
        ],
      },
      {
        titulo: 'Se destruye al acabar el `catch`',
        parrafos: [
          '[El `catch`](main/catch) la mira donde está, y cuando acaba se destruye y se devuelven los dos trozos.{cpp23 §14.2, párr. 4, p. 454} Si alguien ha guardado `e.what()` en una variable de fuera para leerlo más tarde, lo que tiene es la dirección de un texto que ya se ha liberado. Hay que copiar el texto en un `std::string`.',
        ],
      },
      {
        titulo: '`throw;` sigue con la misma y `throw e;` lanza una copia',
        parrafos: [
          '[Con `throw;`](caso:relanzar) la que llega arriba es la de antes, entera. Con `throw e;` es otra, hecha con lo que ponga en el `catch`. Si ponía `std::exception& e`, solo se copia lo que tiene de `std::exception`, y nadie sabrá ya que era un `domain_error`.{koenig §4.1, p. 7}',
        ],
      },
      {
        titulo: 'Caben dos si la segunda no sale del destructor',
        parrafos: [
          'Mientras una sube, un destructor puede llamar a algo que lance otra y atenderla él mismo, y no pasa nada. Lo que [para el programa](caso:un-destructor-que-lanza) es que la segunda salga del destructor y se encuentre con la primera.',
        ],
      },
    ],
  },

  'main/catch': {
    apartados: [
      {
        parrafos: [
          'Cuando empieza, todo lo que había por debajo está ya recogido.{cpp23 §14.4, nota 3, p. 456} [`fuerza`, `rejilla` y `simulacion`](caso:sube-la-excepcion) han muerto, los marcos de `mover` y de `paso` están libres, y de lo que pasó allí solo queda lo que diga [la excepción](excepcion).',
        ],
      },
      {
        titulo: 'Atiende un tipo y los que derivan de él',
        parrafos: [
          'Este vale para `std::domain_error` y para cualquier clase que derive de ella.{cpp23 §14.4, párr. 3, p. 456} [Una `std::invalid_argument`](caso:sin-nadie-que-la-atienda) no entra aunque lleve el mismo texto, y al compilar no avisa nadie, porque leyendo `main` no se puede saber qué va a lanzar `mover`.',
        ],
      },
      {
        titulo: 'Si hay varios, se queda con ella el primero que valga',
        parrafos: [
          'Se prueban en el orden en que están escritos.{cpp23 §14.4, párr. 4, p. 456} De `std::exception` derivan todas las de la biblioteca, y su `catch` tiene que ir detrás de los demás, porque puesto delante se quedaría con todas y los de debajo no se ejecutarían nunca. De eso sí avisan GCC y Clang.',
        ],
      },
      {
        titulo: 'Al acabar se sigue por debajo del `try`',
        parrafos: [
          'A la línea que lanzó no se vuelve.{koenig §4.3, p. 7} Aquí lo que viene detrás es la última llave de `main`, donde muere [`ventana`](main/ventana), y el programa termina con un 0. Si lo ha llamado otro programa, creerá que todo ha ido bien, y para que no lo crea el `catch` tendría que hacer un `return 1;`.',
        ],
      },
      {
        titulo: 'Atender sin arreglar nada esconde el error',
        parrafos: [
          'Un `catch (...) {}` compila, y el programa sigue como si la cuenta estuviera hecha. Le pasa a `paso` cuando [la atiende ella](caso:atender-en-medio) y construye después un resumen de algo que nadie ha calculado.',
        ],
      },
    ],
  },
};
