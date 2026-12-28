/**
 * Lo que se lee de cada pieza de la lámina. `a()`, `b()` y `c()` devuelven 2, 3 y 4 mientras no se diga otra cosa, y todas
 * las cuentas salen de ahí. Lo que hacen GCC 15.2 y Clang 21 está grabado en los ejemplos del capítulo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  cpp23: '07-spec-2023-wg21-cpp23-n4950',
  cpp14: '07-spec-2014-wg21-cpp14-n4296',
  manual: '05-1975-ritchie-c-reference-manual',
  razones: '04-especificacion-2003-wg14-c99-rationale',
  abi: 'system-v-2025-amd64-psabi',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  arbol: {
    apartados: [
      {
        parrafos: [
          'En esta lámina `a()`, `b()` y `c()` son tres funciones que devuelven 2, 3 y 4. Para calcular `a() + b() * c()` hay que saber qué dos números entran en cada operación, y eso es lo que dice el árbol: cada operación está encima de los dos que usa.',
          'Se lee de abajo arriba. [`b()`](arbol/b) y [`c()`](arbol/c) dan 3 y 4, el [`*`](arbol/producto) los junta en un 12 y el [`+`](arbol/suma) le añade el 2 de [`a()`](arbol/a). Sale 14.',
        ],
      },
      {
        titulo: 'Quién decide su forma',
        parrafos: [
          'La gramática de C++. A cada lado de un `+` puede haber un producto entero, y a los lados de un `*` solo puede haber una suma si va entre paréntesis.{cpp23 §7.6.5 y §7.6.6, p. 145}',
          'Por eso `(a() + b()) * c()` tiene otro árbol, y da 5 × 4 = 20. El de esta línea es el mismo en todos los compiladores, y está hecho antes de que el programa empiece a ejecutarse.',
        ],
      },
      {
        titulo: 'Lo que no dice',
        parrafos: [
          'A qué función se llama primero. De ahí viene el error más común con esta línea: como se multiplica antes de sumar, parece que también se llame antes a `b()` y a `c()`.',
          'No tiene por qué. [De izquierda a derecha](caso:como-se-lee), la primera llamada es a `a()`, y el producto se sigue haciendo antes que la suma.',
        ],
      },
    ],
  },

  'arbol/suma': {
    apartados: [
      {
        parrafos: [
          'La raíz del árbol, que es lo último que se calcula. Sus dos números son el 2 de [`a()`](arbol/a) y el 12 del [`*`](arbol/producto).',
        ],
      },
      {
        titulo: 'Cómo se encuentra la raíz de una línea larga',
        parrafos: [
          'Busca el signo que menos se agarra a lo que tiene al lado. Entre `+` y `*` es el `+`. Parte la línea por ahí, y en cada trozo vuelve a hacer lo mismo hasta que no queden signos.',
          'Si hay dos que se agarran igual, como en `10 - 4 - 3`, la raíz es el de la derecha. Queda `(10 - 4) - 3`, que da 3. Con el otro en la raíz sería `10 - (4 - 3)`, y daría 9.',
          'Con las asignaciones es al revés. En `a = b = 5` la raíz es la de la izquierda, porque `a` recibe lo que valga `b = 5`.',
        ],
      },
      {
        titulo: 'Cuándo puede el compilador agrupar de otra manera',
        parrafos: [
          'Cuando da lo mismo seguro.{cpp23 §7.1, párr. 5, nota 4, p. 94} Con `double` no se puede contar con ello. Suma `-1e20`, `1e20` y `1`: si juntas antes los dos primeros, te da 1. Si juntas los dos últimos, el 1 es tan pequeño al lado de `1e20` que se pierde, y te da 0.{razones §6.5, p. 59}',
        ],
      },
      {
        titulo: 'Si los números fueran de una clase',
        parrafos: [
          'Una clase puede traer su propio `+`, y entonces el signo se convierte en una llamada a una función. El árbol no cambia.{cpp23 §7.1, párr. 2, nota 2, p. 94} Lo que puede cambiar es el orden, y [GCC lo cambia](caso:los-dos-compiladores).',
        ],
      },
    ],
  },

  'arbol/producto': {
    apartados: [
      {
        parrafos: [
          'Multiplica el 3 de [`b()`](arbol/b) por el 4 de [`c()`](arbol/c). Su 12 es uno de los dos números del [`+`](arbol/suma). A cada número que usa una operación se le llama operando.',
        ],
      },
      {
        titulo: 'Qué necesita para hacerse',
        parrafos: [
          'Sus dos operandos, lleguen en el orden que lleguen. [Si `c()` va antes](caso:el-producto-al-reves), el 4 espera guardado a que llegue el 3. Después cada uno va a su lado, porque el lado lo da el árbol.',
          'Tampoco hace falta pedirlos seguidos. [Entre uno y otro puede ir `a()`](caso:uno-en-medio), que no tiene nada que ver con esta multiplicación.',
        ],
      },
      {
        titulo: 'Qué se gana acabándolo pronto',
        parrafos: [
          'Sitio. A medias hay que tener guardado uno de sus números, y si ya se ha llamado también a `a()`, son dos. [Si se hace entero antes](caso:el-producto-antes), el 3 y el 4 se quedan en un 12, y basta con guardar ese.',
        ],
      },
    ],
  },

  'arbol/a': {
    apartados: [
      {
        parrafos: [
          'Da el primer número del [`+`](arbol/suma). Es lo primero que lees en la línea, y es fácil creer que también es lo primero que se hace.',
          'De los seis [órdenes posibles](ordenes), en dos va la primera y en otros dos, en medio. En los dos que quedan es la última.',
        ],
      },
      {
        titulo: 'Cuándo se nota su lugar',
        parrafos: [
          'Si solo devuelve un 2, nunca. Se nota si hace algo más. Pon que las tres funciones hacen `return ++i;`: suman 1 a una variable `i` que comparten y devuelven lo que queda. Con `i` a 1, `a()` devuelve un 2 [si va la primera](caso:cada-una-suma-uno), un 3 [si va en medio](caso:cada-una-suma-uno-con-a-en-medio) y un 4 [si va la última](caso:cada-una-suma-uno-al-reves).',
          'La línea da entonces 14, 11 o 10, y ninguno de los tres es un error del compilador.',
        ],
      },
      {
        titulo: 'Cómo conseguir que vaya la primera',
        parrafos: [
          'Dándole su propia línea. Con `int primero = a();` y, debajo, `primero + b() * c()`, todo lo que haga `a()` ha acabado cuando empieza la segunda línea.{cpp23 §6.9.1, párr. 9, p. 84}',
        ],
      },
    ],
  },

  'arbol/b': {
    apartados: [
      {
        parrafos: [
          'Da el número de la izquierda del [`*`](arbol/producto), un 3. En el árbol no hay nada que lo una con [`a()`](arbol/a), y por eso se la puede llamar antes o después.',
        ],
      },
      {
        titulo: 'Si falla',
        parrafos: [
          'Una función puede acabar sin devolver nada. Si lanza una excepción, la línea se deja donde estuviera. [Con `a()` ya llamada](caso:b-lanza), su 2 se pierde y a `c()` no se la llama nunca.',
          'En otro orden habría sido `c()` la que ya estaba hecha y `a()` la que no. Pon que `a()` cobra un billete y `b()` reserva el asiento. El orden decide si ya has pagado cuando falla la reserva.',
        ],
      },
      {
        titulo: 'Un signo que sí decide',
        parrafos: [
          'Con `a() << b()`, desde C++17 la izquierda va siempre antes.{cpp23 §7.6.7, párr. 4, p. 147} Para `+` y `*` no se decidió nada.',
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
        titulo: 'Dónde deja su número',
        parrafos: [
          'En el mismo sitio que las otras dos. En un x86-64 con Linux, una función que devuelve un entero lo deja en `rax`, una de las casillas que tiene el procesador para los números con los que está trabajando.{abi figura 3.4, p. 27}',
          'Si antes se ha llamado a `b()`, el 3 estaba ahí, y el 4 lo borraría. Por eso, antes de llamar a `c()`, hay que [copiar el 3 en otra casilla](registros).',
        ],
      },
      {
        titulo: 'Si va la primera',
        parrafos: [
          'Entonces [el que espera es el 4](caso:de-derecha-a-izquierda) y el que llega después, el 3. La cuenta no cambia: el 3 sigue siendo el de la izquierda.',
        ],
      },
    ],
  },

  reglas: {
    apartados: [
      {
        parrafos: [
          'Que el orden no esté escrito no quiere decir que valga todo. Cualquier compilador cumple dos reglas: [los operandos van antes que el resultado](reglas/operandos), y [cada llamada se hace de una vez](reglas/enteras).',
        ],
      },
      {
        titulo: 'Cuántos órdenes quitan',
        parrafos: [
          'En la línea hay cinco cosas que hacer: tres llamadas, un `*` y un `+`. Cinco cosas sueltas se pueden poner en fila de 5 × 4 × 3 × 2 × 1 = 120 maneras. Como el `*` va detrás de `b()` y de `c()`, y el `+` va detrás de todo, quedan 8.',
          'Si solo miras a quién se llama, son [seis](ordenes). Los otros dos salen porque, cuando `a()` va la última, el `*` se puede hacer antes o después de llamarla.',
        ],
      },
      {
        titulo: 'Qué aseguran',
        parrafos: [
          'Que el número sea el mismo. [GCC y Clang van en sentidos contrarios](caso:los-dos-compiladores) cuando los números son de una clase, y los dos sacan 14.',
          'Eso, mientras las funciones no compartan nada. [Si las tres suman 1 a la misma variable](caso:cada-una-suma-uno-al-reves), el orden ya se ve en el resultado.',
        ],
      },
    ],
  },

  'reglas/operandos': {
    apartados: [
      {
        parrafos: [
          'No se puede multiplicar sin tener los dos números. La norma lo dice así: el valor de los operandos se calcula antes que el valor del resultado.{cpp23 §6.9.1, párr. 10, p. 84}',
          '[En cualquier orden que mires](caso:el-producto-al-reves), el `*` solo se enciende cuando ya lo han hecho `b()` y `c()`.',
        ],
      },
      {
        titulo: 'El hueco que deja',
        parrafos: [
          'La regla habla de valores. Pero hay expresiones que, además de dar un valor, cambian algo: `i++` vale lo que había en `i` y, aparte, le suma 1. A ese cambio se le llama efecto secundario, y la regla no dice cuándo se hace.',
          'Por ese hueco se colaba [`i = i++ + 1`](asignacion).',
        ],
      },
      {
        titulo: 'Los que no esperan a los dos',
        parrafos: [
          '`&&` y `||` miran antes el lado izquierdo, y si con él ya se sabe la respuesta no calculan el derecho.{cpp23 §7.6.14 y §7.6.15, p. 150} En `p != nullptr && *p == 7`, si `p` no apunta a nada, nadie llega a leer `*p`.',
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
        titulo: 'Qué evita',
        parrafos: [
          '`++i` parece una cosa y son tres: leer `i`, sumarle 1 y guardar el resultado. Si dos funciones que hacen `return ++i;` se pudieran mezclar, [la segunda leería antes de que la primera guardase](caso:si-se-mezclaran). Habría dos sumas, y `i` solo subiría una vez.',
          'Como van enteras, con `i` a 1 la suma de las dos es siempre 2 + 3 = 5, sea cual sea la primera.',
        ],
      },
      {
        titulo: 'Cuántos órdenes se ahorran',
        parrafos: [
          'Enteras, tres llamadas se ordenan de [seis maneras](ordenes). Si cada una se pudiera partir en dos mitades serían 90: las 720 de ordenar seis cosas, entre dos por cada función, porque su primera mitad va siempre antes que la segunda.',
        ],
      },
      {
        titulo: 'Dónde no llega',
        parrafos: [
          'Si escribes `++i + ++i`, no hay ninguna función que vaya entera. Son dos cambios de la misma variable sin orden entre ellos, y la norma deja de decir qué hace el programa.{cpp23 §6.9.1, párr. 10, p. 84} A eso se le llama comportamiento indefinido.',
          'Tampoco llega a dos hilos. Si cada uno llama a una función, sí se mezclan, y pueden perder una suma como la del dibujo.',
        ],
      },
    ],
  },

  ordenes: {
    apartados: [
      {
        parrafos: [
          'Las [dos reglas](reglas) dejan una cosa sin decidir: a qué función se llama antes. Para el primer puesto hay tres candidatas, para el segundo quedan dos y para el último, una. 3 × 2 × 1 = 6, y son las seis escaleras. El peldaño más bajo es la primera llamada.',
        ],
      },
      {
        titulo: 'Por qué se dejó abierto',
        parrafos: [
          'El manual de C de 1975 ya lo decía: el compilador puede calcular las partes de una expresión en el orden que le parezca más eficiente, aunque esas partes cambien cosas.{manual §7, p. 4}',
          'Hay órdenes más baratos que otros. En cuatro de los seis tiene que haber [dos números esperando](registros), y en los otros dos, uno.',
        ],
      },
      {
        titulo: 'Cuál toca',
        parrafos: [
          'Con enteros, GCC 15.2 y Clang 21 llaman en esta línea de izquierda a derecha. Con números de una clase, [GCC lo hace al revés](caso:los-dos-compiladores).',
          'Ni siquiera tiene que ser siempre el mismo. Si la línea se ejecuta dos veces, la norma deja que la segunda vaya en otro orden.{cpp23 §6.9.1, párr. 10, nota 5, p. 84}',
        ],
      },
      {
        titulo: 'Qué hacer con los seis',
        parrafos: [
          'Escribir la línea de manera que den lo mismo. Si una función cambia algo que otra lee, llámalas en líneas separadas.',
        ],
      },
    ],
  },

  'ordenes/abc': {
    apartados: [
      {
        parrafos: [
          'Primero `a()`, después `b()` y al final `c()`, como se lee. Es el de GCC 15.2 y Clang 21 con enteros, y Clang lo usa también cuando los números son de una clase.',
        ],
      },
      {
        titulo: 'Cuánto hay que guardar',
        parrafos: [
          '[Cuando le toca a `c()`](caso:como-se-lee) hay dos números esperando en sus [casillas](registros): el 2 y el 3.',
        ],
      },
      {
        titulo: 'Por qué engaña',
        parrafos: [
          'Porque es el que uno espera. Escribes una línea que depende del orden, la pruebas, [sale 14](caso:cada-una-suma-uno) y la das por buena. Quien la compile con otro compilador puede ver [un 10](caso:cada-una-suma-uno-al-reves) sin haber tocado el código.',
        ],
      },
    ],
  },

  'ordenes/acb': {
    apartados: [
      {
        parrafos: ['Primero `a()`, y el producto pide antes el número de la derecha.'],
      },
      {
        titulo: 'Por qué no le da la vuelta a la cuenta',
        parrafos: [
          '[El 4 llega antes que el 3](caso:el-producto-al-reves), pero va al lado derecho, que es el suyo. Con una resta se vería mejor: en `b() - c()`, llames a quien llames primero, sale 3 − 4 = −1.',
        ],
      },
      {
        titulo: 'Quién espera',
        parrafos: [
          'Mientras se ejecuta `b()` están guardados el 2 y el 4. En [el orden en que se lee](ordenes/abc) eran el 2 y el 3. Cambia uno de los números, y las casillas siguen siendo dos.',
        ],
      },
    ],
  },

  'ordenes/bac': {
    apartados: [
      {
        parrafos: [
          'Primero `b()`, después `a()` y al final `c()`. Es el que más extraña, porque [`a()` se cuela](caso:uno-en-medio) cuando al producto le falta uno de sus números.',
        ],
      },
      {
        titulo: 'Por qué está permitido',
        parrafos: [
          'Lo único que pide el [`*`](arbol/producto) es que `b()` y `c()` hayan acabado cuando le toque a él. Que vayan seguidas no está escrito en ninguna regla.',
        ],
      },
      {
        titulo: 'Qué cambia si las funciones cuentan',
        parrafos: [
          'Con las tres haciendo `return ++i;`, [`a()` es la segunda](caso:cada-una-suma-uno-con-a-en-medio) y devuelve un 3. Sale 3 + 2 × 4 = 11. GCC 15.2 y Clang 21 no eligen este orden en esta línea, pero nada les impide hacerlo en otra versión.',
        ],
      },
    ],
  },

  'ordenes/bca': {
    apartados: [
      {
        parrafos: [
          'El producto entero y, cuando ya está hecho, `a()`. [Nunca espera más de un número](caso:el-producto-antes): el 3 mientras se ejecuta `c()`, y el 12 mientras se ejecuta `a()`.',
        ],
      },
      {
        titulo: 'Qué ahorra',
        parrafos: [
          'Una [casilla](registros/rbp), y con ella lo que cuesta prepararla y devolverla. Si escribes el producto en su propia línea, GCC 15.2 con `-O2` gasta 9 instrucciones. Con toda la cuenta en una línea gasta 14.',
        ],
      },
      {
        titulo: 'Con las funciones que suman 1',
        parrafos: [
          'Sale 4 + 2 × 3 = 10, lo mismo que [empezando por `c()`](caso:cada-una-suma-uno-al-reves). En los dos órdenes `a()` va la última y devuelve un 4.',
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
        titulo: 'Por qué da lo mismo que el tercero',
        parrafos: [
          'Con las funciones que suman 1, `c()` devuelve un 2, `a()` un 3 y `b()` un 4. Sale 3 + 4 × 2 = 11, igual que con [`b()`, `a()`, `c()`](ordenes/bac), porque al multiplicar da igual cuál de los dos es el 2 y cuál el 4.',
          'Por eso seis órdenes dan solo tres resultados. El único lugar que importa es el de `a()`.',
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
        titulo: 'Cuándo lo usa GCC',
        parrafos: [
          'Cuando `+` y `*` son funciones de una clase. La línea pasa a ser una llamada con dos argumentos, como `suma(a(), producto(b(), c()))`, y GCC 15.2 prepara los argumentos [empezando por el último](caso:los-dos-compiladores).',
          'Si las funciones suman 1, [sale 10](caso:cada-una-suma-uno-al-reves) donde Clang da 14. Los dos cumplen la norma.',
        ],
      },
    ],
  },

  registros: {
    apartados: [
      {
        parrafos: [
          'Un registro es una casilla dentro del procesador, y en ella cabe un número. Un x86-64 tiene 16 para enteros.{abi §3.2.1, p. 21}',
          'Aquí hacen falta porque las tres funciones dejan lo que devuelven en el mismo registro, `rax`. Antes de llamar a la siguiente hay que copiar en otro lo que dejó la anterior.',
        ],
      },
      {
        titulo: 'Por qué no vale cualquiera',
        parrafos: [
          'La función a la que llamas puede usar casi todos los registros para lo suyo y borrar lo que hubiera. [`rbx`](registros/rbx), [`rbp`](registros/rbp) y los que van de `r12` a `r15` los tiene que devolver como los encontró.{abi §3.2.1, p. 21} Lo que se guarda en uno de esos sigue ahí a la vuelta.',
        ],
      },
      {
        titulo: 'Qué cuesta cada uno',
        parrafos: [
          'Dos instrucciones. Quien quiere usarlo guarda primero en la pila lo que tuviera, y lo repone antes de acabar. [De izquierda a derecha](caso:como-se-lee) hay que hacerlo con dos registros. [Con el producto delante](caso:el-producto-antes), con uno.',
        ],
      },
      {
        titulo: 'Si hacen falta más',
        parrafos: [
          'En una línea muy larga puede haber más números esperando que registros de esos seis. Los que no caben se guardan en la pila, que está en la memoria.',
        ],
      },
    ],
  },

  'registros/rbx': {
    apartados: [
      {
        parrafos: [
          'La primera casilla que se ocupa. Hace falta en los seis órdenes: cada operación usa dos números, así que el de la primera llamada siempre tiene que esperar por lo menos a otra.',
        ],
      },
      {
        titulo: 'Cuánto tiempo está ocupada',
        parrafos: [
          '[De izquierda a derecha](caso:como-se-lee), casi toda la línea: guarda el 2 de [`a()`](arbol/a) hasta la [suma](arbol/suma).',
          '[Con el producto delante](caso:el-producto-antes) guarda primero el 3 y después el 12. Cuando llega el 12, el 3 ya está multiplicado y se puede borrar.',
        ],
      },
      {
        titulo: 'Si la línea se deja a medias',
        parrafos: [
          '[Cuando `b()` lanza una excepción](caso:b-lanza), el 2 que había aquí ya no lo va a usar nadie. Quien recoja la excepción encuentra en `rbx` lo que tenía él antes de llamar.{abi §6.2.6, p. 105}',
        ],
      },
    ],
  },

  'registros/rbp': {
    apartados: [
      {
        parrafos: [
          'La segunda casilla. Se ocupa cuando se llama a la tercera función con los otros dos números todavía sin usar. [En este orden](caso:uno-en-medio-al-reves) son el 4 y el 2.',
          'Qué número va a cada casilla lo elige el compilador. Aquí se llenan según llegan.',
        ],
      },
      {
        titulo: 'Cuándo se queda vacía',
        parrafos: [
          'Cuando las dos primeras son [`b()`](arbol/b) y [`c()`](arbol/c), en el orden que sea. [El `*` convierte dos números en uno](caso:de-derecha-a-izquierda) antes de llamar a `a()`.',
          'Hay líneas en las que no se puede evitar. En `a() * b() + c() * d()`, mientras se ejecuta la última función esperan un producto ya hecho y uno de los números del otro.',
        ],
      },
      {
        titulo: 'Su otro trabajo',
        parrafos: [
          'Un compilador puede usar `rbp` para marcar dónde empieza la zona de la pila de cada función, y es lo que suele hacer sin optimizar.{abi figura 3.4, p. 27} Al optimizar queda libre, y vale para guardar un número.',
        ],
      },
    ],
  },

  asignacion: {
    apartados: [
      {
        parrafos: [
          'Hasta aquí, cada función hacía lo suyo. En `i = i++ + 1` hay dos que quieren cambiar la misma variable: el `++`, que le suma 1, y el `=`, que guarda en ella el resultado. [La caja](asignacion/i) se queda con lo que se escriba al final.',
        ],
      },
      {
        titulo: 'Qué dice la norma',
        parrafos: [
          'Hasta C++14, nada sobre cuál de los dos cambios va el último. La línea era comportamiento indefinido, y salía como ejemplo en la propia norma.{cpp14 §1.9, párr. 15, p. 10}',
          'Desde C++17, lo que hay a la derecha del `=` acaba, con sus cambios, antes de que empiece lo de la izquierda.{cpp23 §7.6.19, párr. 1, p. 153} El `=` escribe siempre el último.',
        ],
      },
      {
        titulo: 'Por qué con un 1 no se ve',
        parrafos: [
          '[Los dos escriben un 2](caso:dos-cambios), y da igual quién vaya después. Cambia el 1 por un 5 y se distinguen: [queda un 6](caso:con-un-cinco) si el último es el `=` y [un 2](caso:el-cinco-al-reves) si lo es el `++`.',
        ],
      },
      {
        titulo: 'Cómo evitarlo',
        parrafos: [
          'Con un solo cambio en cada línea. Si quieres sumar 1, `++i`. Si quieres sumar 5, `i += 5`.',
        ],
      },
    ],
  },

  'asignacion/i': {
    apartados: [
      {
        parrafos: [
          'El sitio de la memoria donde está la variable. Cabe un número. Al escribir otro, el que había se pierde, y por eso importa tanto quién escribe el último, si el [`++`](asignacion/sumar) o el [`=`](asignacion/guardar).',
        ],
      },
      {
        titulo: 'Por qué números pasa',
        parrafos: [
          '[Con un 5](caso:con-un-cinco), por el 1, el 2 y el 6. [Con los dos cambios al revés](caso:el-cinco-al-reves), por el 1, el 6 y el 2.',
        ],
      },
      {
        titulo: 'Si la comparten tres funciones',
        parrafos: [
          'Con `return ++i;` en las tres, [sube de 1 a 4](caso:cada-una-suma-uno), una vez en cada llamada. Acaba en 4 en cualquiera de los seis órdenes. Lo que cambia es qué número se ha llevado cada función.',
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
        titulo: 'Con los dos signos delante',
        parrafos: [
          'Tanto `i++` como `++i` dejan la caja en 2 si había un 1. Cambia lo que te dan: `i++` te da el 1 de antes, y `++i`, el 2.{cpp23 §7.6.2.3, párr. 1, p. 134}',
        ],
      },
      {
        titulo: 'Por qué va siempre la primera',
        parrafos: [
          'Porque no se le puede sumar 1 a un número que no se ha leído. Sobre esto no había dudas ni antes de C++17: el valor de `i++` se calcula antes de que `i` cambie.{cpp14 §5.2.6, párr. 1, p. 106} Lo que quedaba por decidir era el orden de [los dos cambios](caso:dos-cambios).',
        ],
      },
    ],
  },

  'asignacion/sumar': {
    apartados: [
      {
        parrafos: [
          'Escribir en la caja uno más de lo que se ha leído: 1 + 1 = 2. Un cambio como este, que sigue hecho cuando la expresión ha acabado, es un efecto secundario.',
        ],
      },
      {
        titulo: 'Cuándo se hace',
        parrafos: [
          'Siempre después de [leer](asignacion/leer), y ninguna llamada se puede colar entre la lectura y la escritura.{cpp23 §7.6.1.6, párr. 1, nota 2, p. 126} Faltaba por decir cuánto después. Con C++14 nada impedía que [llegase el último](caso:el-cinco-al-reves) y borrase un 6 con su 2.',
        ],
      },
      {
        titulo: 'Qué hacen los compiladores',
        parrafos: [
          'GCC 15.2 y Clang 21 dejan un 6 en `i = i++ + 5`, también si les pides C++11. Que salga bien no quiere decir que la norma de entonces lo asegurase.',
        ],
      },
    ],
  },

  'asignacion/guardar': {
    apartados: [
      {
        parrafos: [
          'Escribir en la caja lo que ha dado el lado derecho. `i++ + 1` es 1 + 1 = 2.',
          'El primer 1 es la [copia](asignacion/leer) de antes. El 2 que ha dejado el [`++`](asignacion/sumar) en la caja no entra en la cuenta.',
        ],
      },
      {
        titulo: 'Qué queda del otro cambio',
        parrafos: [
          'Nada. Desde C++17 el `=` va el último{cpp23 §7.6.19, párr. 1, p. 153} y [escribe encima](caso:con-un-cinco). La línea deja en `i` lo mismo que `i = i + 1`.',
        ],
      },
      {
        titulo: 'Si no hubiera un igual',
        parrafos: [
          'En `i++ + 5;`, a secas, el 6 no se guarda en ninguna parte. En la caja queda el 2 del `++`.',
        ],
      },
    ],
  },
};
