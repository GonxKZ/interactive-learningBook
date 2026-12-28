/**
 * Lo que se lee de cada pieza de la lámina. `a()`, `b()` y `c()` devuelven 2, 3 y 4 mientras no se diga otra cosa, y todas
 * las cuentas salen de ahí. Lo que hacen GCC 15.2 y Clang 21 está grabado en los ejemplos del capítulo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  cpp23: '07-spec-2023-wg21-cpp23-n4950',
  cpp14: '07-spec-2014-wg21-cpp14-n4296',
  propuesta: '07-paper-2016-sutter-p0145r3-eval-order',
  manual: '05-1975-ritchie-c-reference-manual',
  razones: '04-especificacion-2003-wg14-c99-rationale',
  abi: 'system-v-2025-amd64-psabi',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  arbol: {
    apartados: [
      {
        parrafos: [
          'En esta lámina `a()`, `b()` y `c()` son tres funciones que devuelven 2, 3 y 4. Para calcular `a() + b() * c()` hay que saber qué dos números entran en cada operación, y eso es lo que dice el árbol, que pone cada una encima de los dos números que usa.',
          'Se lee de abajo arriba. [`b()`](arbol/b) y [`c()`](arbol/c) dan 3 y 4, el [`*`](arbol/producto) los junta en un 12 y el [`+`](arbol/suma) le añade el 2 de [`a()`](arbol/a), con lo que sale 14.',
        ],
      },
      {
        titulo: 'Unos paréntesis cambian el árbol',
        parrafos: [
          'La gramática de C++ deja que a cada lado de un `+` haya un producto entero, pero a los lados de un `*` solo admite una suma si va entre paréntesis.{cpp23 §7.6.5 y §7.6.6, p. 145} Por eso `(a() + b()) * c()` tiene otro árbol, y da 5 × 4 = 20.',
          'El de esta línea es el mismo en todos los compiladores, y está hecho antes de que el programa empiece a ejecutarse.',
        ],
      },
      {
        titulo: 'Multiplicar antes no obliga a llamar antes',
        parrafos: [
          'Como el producto se hace antes que la suma, casi todo el mundo supone que a `b()` y a `c()` también hay que llamarlas antes que a `a()`. El árbol no dice eso. Dice qué números se juntan, y a qué función se llama primero es otra pregunta.',
          '[De izquierda a derecha](caso:como-se-lee), por ejemplo, la primera llamada es a `a()`. Su 2 se queda esperando hasta el final, y mientras tanto el producto se hace antes que la suma, como manda el árbol.',
        ],
      },
    ],
  },

  'arbol/suma': {
    apartados: [
      {
        parrafos: [
          'Está en la raíz, así que es lo último que se calcula. Hasta que no tiene el 2 de [`a()`](arbol/a) y el 12 del [`*`](arbol/producto) no puede dar el 14.',
        ],
      },
      {
        titulo: 'Una línea larga se parte por el signo más flojo',
        parrafos: [
          'Busca el que menos se agarra a lo que tiene al lado, que entre `+` y `*` es el `+`, y esa es la raíz. En cada uno de los dos trozos que quedan vuelve a hacer lo mismo hasta que no haya signos.',
          'Si hay dos que se agarran igual, como en `10 - 4 - 3`, la raíz es el de la derecha. Queda `(10 - 4) - 3`, que da 3, mientras que con el otro en la raíz sería `10 - (4 - 3)` y daría 9. Las asignaciones van al revés: en `a = b = 5` la raíz es la de la izquierda, porque `a` recibe lo que valga `b = 5`.',
        ],
      },
      {
        titulo: 'Con decimales, agrupar de otra manera cambia la suma',
        parrafos: [
          'Un compilador puede agrupar los números como más le convenga siempre que sea seguro que sale lo mismo,{cpp23 §7.1, párr. 5, nota 4, p. 94} y con `double` casi nunca lo es. Suma `-1e20`, `1e20` y `1`. Si juntas antes los dos primeros te da 1, y si juntas los dos últimos te da 0, porque el 1 es tan pequeño al lado de `1e20` que se pierde al sumarlo.{razones §6.5, p. 59}',
        ],
      },
      {
        titulo: 'Una clase puede cambiar el orden, pero no el árbol',
        parrafos: [
          'Si los números son de una clase que trae su propio `+`, el signo se convierte en una llamada a una función con dos argumentos. No por eso se agarra más ni menos a lo que tiene al lado,{cpp23 §7.1, párr. 2, nota 2, p. 94} pero los argumentos se pueden preparar en otro orden, y GCC [empieza por el segundo](caso:los-dos-compiladores).',
        ],
      },
    ],
  },

  'arbol/producto': {
    apartados: [
      {
        parrafos: [
          'Multiplica el 3 de [`b()`](arbol/b) por el 4 de [`c()`](arbol/c), y su 12 es uno de los dos números del [`+`](arbol/suma). A cada número que usa una operación se le llama operando.',
        ],
      },
      {
        titulo: 'Le da igual cuál de los dos llegue antes',
        parrafos: [
          '[Si a `c()` se la llama antes que a `b()`](caso:el-producto-al-reves), el 4 espera guardado a que llegue el 3. Después cada uno va a su lado, porque el lado lo da el árbol y no la hora a la que ha llegado.',
          'Tampoco hace falta pedirlos seguidos. [Entre uno y otro puede ir `a()`](caso:uno-en-medio), que no tiene nada que ver con esta multiplicación.',
        ],
      },
      {
        titulo: 'Acabarlo pronto ahorra sitio',
        parrafos: [
          'Mientras está a medias hay que tener guardado uno de sus números, y si ya se ha llamado también a `a()`, son dos los que esperan. [Si se hace entero antes](caso:el-producto-antes), el 3 y el 4 se quedan en un 12, y basta con guardar ese.',
        ],
      },
    ],
  },

  'arbol/a': {
    apartados: [
      {
        parrafos: [
          'Da el primer número del [`+`](arbol/suma). Es lo primero que se lee en la línea y uno piensa que también será lo primero que se haga, pero de los seis [órdenes posibles](ordenes) eso solo pasa en dos. En otros dos va en medio, y en los que quedan es la última.',
        ],
      },
      {
        titulo: 'Llamarla antes o después puede cambiar la cuenta',
        parrafos: [
          'Mientras solo devuelva un 2, da lo mismo cuándo la llamen. Pon ahora que las tres funciones hacen `return ++i;`, o sea, que cada una suma 1 a una variable `i` que comparten y devuelve lo que queda. Con `i` a 1, `a()` devuelve un 2 [si va la primera](caso:cada-una-suma-uno), un 3 [si va en medio](caso:cada-una-suma-uno-con-a-en-medio) y un 4 [si va la última](caso:cada-una-suma-uno-al-reves), y la línea da 14, 11 o 10.',
          'Ninguno de los tres resultados es un error del compilador.',
        ],
      },
      {
        titulo: 'Con una línea para ella sola va siempre la primera',
        parrafos: [
          'Si escribes `int primero = a();` y, debajo, `primero + b() * c()`, todo lo que haga `a()` ha acabado cuando empieza la segunda línea.{cpp23 §6.9.1, párr. 9, p. 84}',
        ],
      },
    ],
  },

  'arbol/b': {
    apartados: [
      {
        parrafos: [
          'Da el número de la izquierda del [`*`](arbol/producto), un 3. En el árbol no hay nada que una esta llamada con la de [`a()`](arbol/a), y por eso se la puede hacer antes o después.',
        ],
      },
      {
        titulo: 'Un fallo aquí deja la línea a medias',
        parrafos: [
          'Una función que lanza una excepción acaba sin devolver nada, y la línea se queda donde estuviera. [Con `a()` ya llamada](caso:b-lanza), su 2 se pierde y a `c()` no se la llama nunca. En otro orden habría sido `c()` la que ya estaba hecha y `a()` la que no.',
          'Eso importa cuando las funciones hacen algo que no se deshace solo. Si `a()` cobra un billete y `b()` reserva el asiento, el orden decide si ya has pagado cuando falla la reserva.',
        ],
      },
      {
        titulo: 'Para escribir por pantalla sí hay un orden',
        parrafos: [
          'Desde C++17, en `a() << b()` la izquierda va siempre antes.{cpp23 §7.6.7, párr. 4, p. 147} Así se escribe casi toda la salida de un programa, con líneas como `std::cout << f() << g()`, y quienes propusieron el cambio querían que una costumbre tan extendida dejara de ser una trampa.{propuesta p. 3} Para `+` y `*` no se decidió nada.',
        ],
      },
    ],
  },

  'arbol/c': {
    apartados: [
      {
        parrafos: ['Da el número de la derecha del [`*`](arbol/producto), un 4.'],
      },
      {
        titulo: 'Las tres dejan su número en el mismo sitio',
        parrafos: [
          'En un x86-64 con Linux, una función que devuelve un entero lo deja en `rax`, una de las casillas que tiene el procesador para los números con los que está trabajando.{abi figura 3.4, p. 27} Si antes se ha llamado a `b()`, ahí estaba el 3 y el 4 lo borraría, así que antes de llamar a `c()` hay que [copiar el 3 en otra casilla](registros).',
        ],
      },
      {
        titulo: 'También puede ser el 4 el que espere',
        parrafos: [
          'Con `c()` [llamada antes que `b()`](caso:de-derecha-a-izquierda), lo que se guarda es el 4 y lo que llega después, el 3. El resultado no cambia, porque el 3 sigue siendo el número de la izquierda.',
        ],
      },
    ],
  },

  reglas: {
    apartados: [
      {
        parrafos: [
          'Aunque el orden de las llamadas no esté escrito, hay dos cosas que cumple cualquier compilador: [los operandos van antes que el resultado](reglas/operandos), y [cada llamada se hace de una vez](reglas/enteras).',
        ],
      },
      {
        titulo: 'De ciento veinte maneras quedan ocho',
        parrafos: [
          'En la línea hay cinco cosas que hacer, que son tres llamadas, un `*` y un `+`. Cinco cosas sueltas se pueden poner en fila de 5 × 4 × 3 × 2 × 1 = 120 maneras, pero como el `*` va detrás de `b()` y de `c()`, y el `+` detrás de todo lo demás, solo valen 8.',
          'Si te fijas nada más que en a quién se llama, son [seis](ordenes). Los otros dos salen porque, cuando `a()` va la última, el `*` se puede hacer antes o después de llamarla.',
        ],
      },
      {
        titulo: 'El número es el mismo si las funciones no comparten nada',
        parrafos: [
          'Cuando los números son de una clase, [GCC y Clang van en sentidos contrarios](caso:los-dos-compiladores) y los dos sacan 14, porque a cada operación le llegan los mismos operandos aunque lleguen en otro orden. En cuanto [las tres suman 1 a la misma variable](caso:cada-una-suma-uno-al-reves), el orden se ve en el resultado.',
        ],
      },
    ],
  },

  'reglas/operandos': {
    apartados: [
      {
        parrafos: [
          'No se puede multiplicar sin tener los dos números. La norma lo escribe así: el valor de los operandos se calcula antes que el valor del resultado.{cpp23 §6.9.1, párr. 10, p. 84} [En cualquier orden que mires](caso:el-producto-al-reves), el `*` solo se enciende cuando ya lo han hecho `b()` y `c()`.',
        ],
      },
      {
        titulo: 'De los cambios no dice nada',
        parrafos: [
          'La regla habla de valores, y hay expresiones que además de dar un valor cambian algo. `i++` vale lo que había en `i` y, aparte, le suma 1. Ese cambio se llama efecto secundario, y como la regla no cuenta cuándo se hace, por ese hueco se colaba [`i = i++ + 1`](asignacion).',
        ],
      },
      {
        titulo: 'A veces basta con el lado izquierdo',
        parrafos: [
          '`&&` y `||` miran antes el lado izquierdo, y si con él ya se sabe la respuesta no calculan el derecho.{cpp23 §7.6.14 y §7.6.15, p. 150} Gracias a eso se puede escribir `p != nullptr && *p == 7`: cuando `p` no apunta a nada, nadie llega a leer `*p`.',
        ],
      },
    ],
  },

  'reglas/enteras': {
    apartados: [
      {
        parrafos: [
          'Cuando empieza una función, acaba antes de que empiece otra de la misma expresión. La norma no dice cuál de las dos va primero, solo que una va entera antes que la otra.{cpp23 §6.9.1, párr. 11 y nota 38, p. 84}',
        ],
      },
      {
        titulo: 'Mezcladas perderían una suma',
        parrafos: [
          '`++i` parece una cosa y son tres, porque hay que leer `i`, sumarle 1 y guardar el resultado. Si dos funciones que hacen `return ++i;` se pudieran mezclar, [la segunda leería antes de que la primera guardase](caso:si-se-mezclaran), y después de dos sumas `i` solo habría subido una vez.',
          'Como van enteras, con `i` a 1 una devuelve 2 y la otra 3, y entre las dos suman siempre 5, sea cual sea la primera.',
        ],
      },
      {
        titulo: 'Partidas por la mitad, habría noventa órdenes',
        parrafos: [
          'Tres llamadas enteras se ordenan de [seis maneras](ordenes). Si cada una se pudiera partir en dos mitades habría que ordenar seis cosas, y seis cosas se ponen en fila de 720 maneras. Como la primera mitad de cada función va siempre antes que la segunda, hay que dividir ese número entre 2 una vez por función, y quedan 90.',
        ],
      },
      {
        titulo: 'La regla no protege a dos cambios sueltos',
        parrafos: [
          'En `++i + ++i` no hay ninguna función que vaya entera. Son dos cambios de la misma variable sin orden entre ellos, y ahí la norma deja de decir qué hace el programa,{cpp23 §6.9.1, párr. 10, p. 84} que es lo que se llama comportamiento indefinido.',
          'La regla tampoco llega a dos hilos. Si cada uno llama a una función, las dos se mezclan de verdad y pueden perder una suma como la del dibujo.',
        ],
      },
    ],
  },

  ordenes: {
    apartados: [
      {
        parrafos: [
          'Las [dos reglas](reglas) dejan sin decidir a qué función se llama antes. Para el primer puesto hay tres candidatas, para el segundo quedan dos y para el último una, así que hay 3 × 2 × 1 = 6 órdenes. Son las seis escaleras del dibujo, con la primera llamada en el peldaño más bajo.',
        ],
      },
      {
        titulo: 'Se dejó abierto para poder elegir el más barato',
        parrafos: [
          'Ya en 1975, el manual de C decía que el compilador puede calcular las partes de una expresión en el orden que le parezca más eficiente, aunque esas partes cambien cosas.{manual §7, p. 4} Y algo se gana eligiendo, porque en cuatro de los seis órdenes tiene que haber [dos números esperando](registros) y en los otros dos basta con uno.',
        ],
      },
      {
        titulo: 'Un mismo compilador puede usar varios',
        parrafos: [
          'Con enteros, GCC 15.2 y Clang 21 llaman en esta línea de izquierda a derecha. Con números de una clase, [GCC lo hace al revés](caso:los-dos-compiladores). Y si la línea se ejecuta dos veces, la norma deja incluso que la segunda vaya en otro orden que la primera.{cpp23 §6.9.1, párr. 10, nota 5, p. 84}',
        ],
      },
      {
        titulo: 'Dos funciones que comparten algo van en líneas distintas',
        parrafos: [
          'En cuanto una cambia algo que la otra lee, el resultado depende de la escalera que toque, y tú no eliges cuál. Cuando no comparten nada las seis llegan al mismo número, y pueden ir en la misma línea sin que haya que pensar en esto.',
        ],
      },
    ],
  },

  'ordenes/abc': {
    apartados: [
      {
        parrafos: [
          'Primero `a()`, después `b()` y al final `c()`, como se lee. Es el que usan GCC 15.2 y Clang 21 con enteros, y Clang lo usa también cuando los números son de una clase. [Cuando le toca a `c()`](caso:como-se-lee) hay dos números esperando en sus [casillas](registros), el 2 y el 3.',
        ],
      },
      {
        titulo: 'Que la prueba salga bien no dice nada del orden',
        parrafos: [
          'Escribes una línea que depende del orden, la pruebas, [sale 14](caso:cada-una-suma-uno) y la das por buena porque 14 es justo lo que esperabas. Quien la compile con otro compilador puede ver [un 10](caso:cada-una-suma-uno-al-reves) sin haber tocado el código.',
        ],
      },
    ],
  },

  'ordenes/acb': {
    apartados: [
      {
        parrafos: [
          'Empieza por `a()`, como la escalera anterior, pero después el producto pide antes el número de la derecha. Mientras se ejecuta `b()` están guardados el 2 y el 4, donde antes estaban el 2 y el 3. Las casillas que hacen falta siguen siendo dos.',
        ],
      },
      {
        titulo: 'Llegar antes no cambia un número de lado',
        parrafos: [
          'Aunque [el 4 llegue antes que el 3](caso:el-producto-al-reves), va a la derecha, que es su lado. Con una resta se vería mejor, porque en `b() - c()`, llames a quien llames primero, sale 3 − 4 = −1.',
        ],
      },
    ],
  },

  'ordenes/bac': {
    apartados: [
      {
        parrafos: [
          'Primero `b()`, después `a()` y al final `c()`. Es el que más extraña, porque [`a()` se cuela](caso:uno-en-medio) cuando al producto le falta uno de sus números.',
          'Está permitido, porque lo único que pide el [`*`](arbol/producto) es que `b()` y `c()` hayan acabado cuando le toque a él. Que además vayan seguidas no está escrito en ninguna regla.',
        ],
      },
      {
        titulo: 'Con la variable compartida sale once',
        parrafos: [
          'Si las tres hacen `return ++i;`, [`a()` es la segunda](caso:cada-una-suma-uno-con-a-en-medio) y devuelve un 3, con lo que sale 3 + 2 × 4 = 11. GCC 15.2 y Clang 21 no eligen este orden en esta línea, pero nada les impide hacerlo en otra versión.',
        ],
      },
    ],
  },

  'ordenes/bca': {
    apartados: [
      {
        parrafos: [
          'El producto entero y, cuando ya está hecho, `a()`. [Nunca espera más de un número](caso:el-producto-antes), que es el 3 mientras se ejecuta `c()` y el 12 mientras se ejecuta `a()`.',
        ],
      },
      {
        titulo: 'De catorce instrucciones a nueve',
        parrafos: [
          'Con una [casilla](registros/rbp) menos se ahorra también lo que cuesta prepararla y devolverla. Si escribes el producto en su propia línea, GCC 15.2 con `-O2` gasta 9 instrucciones, y con toda la cuenta en una sola gasta 14.',
        ],
      },
      {
        titulo: 'Da lo mismo que empezar por el final',
        parrafos: [
          'Con las funciones que suman 1 sale 4 + 2 × 3 = 10, igual que [en el orden contrario](caso:cada-una-suma-uno-al-reves), porque en los dos `a()` va la última y devuelve un 4.',
        ],
      },
    ],
  },

  'ordenes/cab': {
    apartados: [
      {
        parrafos: [
          'Primero `c()`, después `a()` y al final `b()`. [Esperan el 4 y el 2](caso:uno-en-medio-al-reves) mientras se ejecuta la última.',
        ],
      },
      {
        titulo: 'Seis órdenes y solo tres resultados',
        parrafos: [
          'Con las funciones que suman 1, `c()` devuelve un 2, `a()` un 3 y `b()` un 4. Sale 3 + 4 × 2 = 11, lo mismo que con [`b()`, `a()`, `c()`](ordenes/bac), porque al multiplicar da igual cuál de los dos es el 2 y cuál el 4. El único lugar que cuenta es el de `a()`, que puede ir al principio, en medio o al final.',
        ],
      },
    ],
  },

  'ordenes/cba': {
    apartados: [
      {
        parrafos: [
          'La línea, leída desde el final. [El producto está hecho](caso:de-derecha-a-izquierda) antes de llamar a `a()`, y con [una casilla](registros/rbx) hay bastante.',
        ],
      },
      {
        titulo: 'GCC lo usa con los números de una clase',
        parrafos: [
          'Cuando `+` y `*` son funciones, la línea pasa a ser una llamada con dos argumentos, algo como `suma(a(), producto(b(), c()))`, y GCC 15.2 prepara los argumentos [empezando por el último](caso:los-dos-compiladores). Si las funciones suman 1, [sale 10](caso:cada-una-suma-uno-al-reves) donde Clang da 14, y los dos cumplen la norma.',
        ],
      },
    ],
  },

  registros: {
    apartados: [
      {
        parrafos: [
          'Un registro es una casilla dentro del procesador, y en ella cabe un número. Un x86-64 tiene 16 para enteros.{abi §3.2.1, p. 21} Aquí hacen falta porque las tres funciones dejan lo que devuelven en el mismo, que es `rax`, y antes de llamar a la siguiente hay que copiar en otro lo que dejó la anterior.',
        ],
      },
      {
        titulo: 'Seis que siguen igual a la vuelta',
        parrafos: [
          'La función a la que llamas puede usar casi todos los registros para lo suyo y borrar lo que hubiera. En cambio, [`rbx`](registros/rbx), [`rbp`](registros/rbp) y los que van de `r12` a `r15` los tiene que devolver como los encontró,{abi §3.2.1, p. 21} y por eso los números que esperan se guardan en uno de esos.',
        ],
      },
      {
        titulo: 'Cada uno cuesta dos instrucciones',
        parrafos: [
          'La función que hace la cuenta también tiene que devolverlos como estaban, así que guarda primero en la pila lo que hubiera en ellos y lo repone antes de acabar. [De izquierda a derecha](caso:como-se-lee) lo hace con dos registros, y [con el producto delante](caso:el-producto-antes), con uno.',
        ],
      },
      {
        titulo: 'Los que no caben van a la memoria',
        parrafos: [
          'En una línea muy larga puede haber más números esperando que registros de esos seis. Los que sobran se guardan en la pila, que está en la memoria, y cuando les toca hay que ir a buscarlos.',
        ],
      },
    ],
  },

  'registros/rbx': {
    apartados: [
      {
        parrafos: [
          'La primera casilla que se ocupa. Hace falta en los seis órdenes, porque cada operación usa dos números y el de la primera llamada siempre tiene que esperar por lo menos a otra.',
        ],
      },
      {
        titulo: 'A veces guarda dos números, uno detrás de otro',
        parrafos: [
          '[De izquierda a derecha](caso:como-se-lee) está ocupada casi toda la línea, con el 2 de [`a()`](arbol/a) esperando a la [suma](arbol/suma). [Con el producto delante](caso:el-producto-antes) guarda primero el 3 y después el 12, y no hay problema en usar la misma, porque cuando llega el 12 el 3 ya está multiplicado.',
        ],
      },
      {
        titulo: 'Una excepción se lleva el número que esperaba',
        parrafos: [
          '[Si `b()` lanza](caso:b-lanza), el 2 que había aquí ya no lo va a usar nadie. Quien recoja la excepción tampoco lo ve, porque encuentra en `rbx` lo que tenía él antes de llamar.{abi §6.2.6, p. 105}',
        ],
      },
    ],
  },

  'registros/rbp': {
    apartados: [
      {
        parrafos: [
          'La segunda casilla. Se ocupa cuando se llama a la tercera función con los otros dos números todavía sin usar, que [en este orden](caso:uno-en-medio-al-reves) son el 4 y el 2. Qué número va a cada casilla lo elige el compilador, y aquí se llenan según llegan.',
        ],
      },
      {
        titulo: 'Se queda vacía si el producto se acaba antes',
        parrafos: [
          'Si las dos primeras son [`b()`](arbol/b) y [`c()`](arbol/c), en el orden que sea, [el `*` convierte dos números en uno](caso:de-derecha-a-izquierda) antes de llamar a `a()`, y con la otra casilla basta.',
          'Hay líneas en las que no se puede evitar. En `a() * b() + c() * d()`, llames a quien llames la última, mientras se ejecuta están esperando el producto que ya está hecho y uno de los números del otro.',
        ],
      },
      {
        titulo: 'Sin optimizar suele estar ocupada en otra cosa',
        parrafos: [
          'Un compilador puede usar `rbp` para marcar dónde empieza la zona de la pila de cada función, y es lo que suele hacer cuando no optimiza.{abi figura 3.4, p. 27} Al optimizar queda libre, y vale para guardar un número.',
        ],
      },
    ],
  },

  asignacion: {
    apartados: [
      {
        parrafos: [
          'Hasta aquí, cada función hacía lo suyo. En `i = i++ + 1` hay dos que quieren cambiar la misma variable, porque el `++` le suma 1 y el `=` guarda en ella el resultado. [La caja](asignacion/i) se queda con lo que se escriba al final.',
        ],
      },
      {
        titulo: 'Estuvo sin decidir hasta C++17',
        parrafos: [
          'Las normas anteriores no decían cuál de los dos cambios iba el último. La línea era comportamiento indefinido, y hasta salía como ejemplo en el propio texto.{cpp14 §1.9, párr. 15, p. 10} Ahora lo que hay a la derecha del `=` acaba, con sus cambios, antes de que empiece lo de la izquierda,{cpp23 §7.6.19, párr. 1, p. 153} y el `=` escribe siempre el último.',
        ],
      },
      {
        titulo: 'Con un 1 no se nota, y con un 5 sí',
        parrafos: [
          'Como [los dos escriben un 2](caso:dos-cambios), da igual quién vaya después. Cambia el 1 por un 5 y se distinguen, porque [queda un 6](caso:con-un-cinco) si el último es el `=` y [un 2](caso:el-cinco-al-reves) si lo es el `++`.',
        ],
      },
      {
        titulo: 'Con un solo cambio no hay duda',
        parrafos: [
          'Si quieres sumar 1, escribe `++i`. Si quieres sumar 5, `i += 5`. En ninguna de las dos hay un segundo cambio que pueda llegar tarde.',
        ],
      },
    ],
  },

  'asignacion/i': {
    apartados: [
      {
        parrafos: [
          'El sitio de la memoria donde está la variable. Cabe un número, y al escribir otro se pierde el que había, así que importa mucho quién escribe el último, si el [`++`](asignacion/sumar) o el [`=`](asignacion/guardar).',
          'Con un 5 en la línea, [la caja pasa por el 1, el 2 y el 6](caso:con-un-cinco). [Con los dos cambios al revés](caso:el-cinco-al-reves), por el 1, el 6 y el 2.',
        ],
      },
      {
        titulo: 'Tres sumas la dejan en 4, vayan como vayan',
        parrafos: [
          'Con `return ++i;` en las tres funciones [sube de 1 a 4](caso:cada-una-suma-uno), de uno en uno, y eso pasa en los seis órdenes. Lo que cambia de uno a otro es qué número se lleva cada función.',
          '[Si dos se pudieran mezclar](caso:si-se-mezclaran), después de dos sumas solo habría subido hasta 2.',
        ],
      },
    ],
  },

  'asignacion/leer': {
    apartados: [
      {
        parrafos: [
          'Copiar el número que hay en [la caja](asignacion/i). Esa copia es lo que vale `i++`.{cpp23 §7.6.1.6, párr. 1, nota 1, p. 126}',
        ],
      },
      {
        titulo: 'Delante o detrás, la caja acaba igual',
        parrafos: [
          'Si había un 1, tanto `i++` como `++i` la dejan en 2. La diferencia está en lo que te dan, que con `i++` es el 1 de antes y con `++i` es el 2.{cpp23 §7.6.2.3, párr. 1, p. 134}',
        ],
      },
      {
        titulo: 'Leer antes de sumar nunca estuvo en duda',
        parrafos: [
          'A un número que no se ha leído no se le puede sumar 1, y la norma ya decía antes de C++17 que el valor de `i++` se calcula antes de que `i` cambie.{cpp14 §5.2.6, párr. 1, p. 106} Lo que quedaba por decidir era el orden de [los dos cambios](caso:dos-cambios).',
        ],
      },
    ],
  },

  'asignacion/sumar': {
    apartados: [
      {
        parrafos: [
          'Escribir en la caja uno más de lo que se ha leído, 1 + 1 = 2. Un cambio como este, que sigue hecho cuando la expresión ha acabado, es un efecto secundario.',
        ],
      },
      {
        titulo: 'Hasta C++17 podía llegar el último',
        parrafos: [
          'Va siempre después de [leer](asignacion/leer), y ninguna llamada se puede colar entre la lectura y la escritura.{cpp23 §7.6.1.6, párr. 1, nota 2, p. 126} Faltaba por decir cuánto después, y con C++14 nada impedía que [llegase el último](caso:el-cinco-al-reves) y borrase un 6 con su 2.',
        ],
      },
      {
        titulo: 'Los compiladores de hoy no lo retrasan',
        parrafos: [
          'GCC 15.2 y Clang 21 dejan un 6 en `i = i++ + 5`, también si les pides C++11, y eso que la norma de entonces no lo aseguraba.',
        ],
      },
    ],
  },

  'asignacion/guardar': {
    apartados: [
      {
        parrafos: [
          'Escribir en la caja lo que ha dado el lado derecho. `i++ + 1` es 1 + 1 = 2, y el primer 1 es la [copia](asignacion/leer) de antes, así que el 2 que ha dejado el [`++`](asignacion/sumar) en la caja no entra en la cuenta.',
        ],
      },
      {
        titulo: 'Del otro cambio no queda nada',
        parrafos: [
          'Desde C++17 el `=` va el último{cpp23 §7.6.19, párr. 1, p. 153} y [escribe encima](caso:con-un-cinco), con lo que la línea deja en `i` lo mismo que `i = i + 1`.',
        ],
      },
      {
        titulo: 'Sin un igual, la cuenta no se guarda',
        parrafos: [
          'Escribe `i++ + 5;`, a secas. El 6 se calcula y se tira, y en la caja queda el 2 del `++`.',
        ],
      },
    ],
  },
};
