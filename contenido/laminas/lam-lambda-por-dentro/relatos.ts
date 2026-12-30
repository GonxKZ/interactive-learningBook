/**
 * Lo que se lee de cada pieza. Lo que devuelve cada llamada está grabado con GCC y con Clang en
 * `ejemplos/paquetes-y-lambdas/por-dentro` y en `despues`. En `a-un-algoritmo` está la lambda que se le da a
 * `std::for_each`, y en `medidas`, lo que ocupan.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  norma: '07-spec-2023-wg21-cpp23-n4950',
  hopl: '05-2020-stroustrup-hopl4-thriving-cpp-2006-2020',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  lambda: {
    apartados: [
      {
        parrafos: [
          '`sumar` tiene tres partes, y se lee de izquierda a derecha. Entre los corchetes va [lo que se lleva](lambda/copia) de las variables de alrededor, entre los paréntesis, [lo que recibe](lambda/parametros) cada vez que se la llama, y entre las llaves, [lo que hace con ello](lambda/cuerpo). Aquí, si el número pasa del tope, lo añade a una cuenta.',
        ],
      },
      {
        titulo: 'Escribirla no la ejecuta',
        parrafos: [
          'El compilador saca de ella [una clase](caso:compilarla). Cuando el programa llega a esa línea hace con ella [un objeto](caso:crearla) y sigue adelante, y el cuerpo espera a que alguien [la llame](caso:llamarla), que puede ser en la línea siguiente o dentro de una hora. En un bucle de tres vueltas saldrían tres objetos de una sola clase.',
        ],
      },
      {
        titulo: 'Una función corriente no tiene dónde guardar el tope',
        parrafos: [
          'Antes de C++11 había que ponerlo en una variable global, o escribir aparte una clase entera para llevarlo dentro. Se propuso permitir funciones dentro de otras y se rechazó, porque parecía una fuente de errores. En 2002, la biblioteca Boost.Lambda ya dejaba escribir `_1 < i` donde hiciera falta, pero Stroustrup la estuvo midiendo durante años y le salía 2,5 veces más lenta que lo mismo hecho a mano.{hopl §4.3.1, págs. 53 y 54}',
        ],
      },
      {
        titulo: 'Los corchetes obligan a decir qué se usa de fuera',
        parrafos: [
          'Mientras no se le diga otra cosa, una lambda no puede usar las variables de la función en la que está. Lo corriente es nombrarlas, y en cada nombre se ve si se copia o no. En la primera propuesta empezaba con `<>`, y se cambió por `[]`, en parte, para tener un sitio en el que ponerlas.{hopl §4.3.1, pág. 54}',
        ],
      },
      {
        titulo: 'Crearla puede costar una instrucción',
        parrafos: [
          'Cuesta lo que cueste copiar lo que se lleva, y aquí es poco. Si una función crea esta lambda y la devuelve, con `-O2` solo queda un `mov` antes del `ret`, el que pone la dirección de `total` donde va el resultado, porque el tope ya estaba en el registro en el que tenía que salir.',
        ],
      },
    ],
  },

  'lambda/copia': {
    apartados: [
      {
        parrafos: [
          'Al poner `tope` a secas, la lambda se lleva [una copia](objeto/copia) de lo que valga la variable cuando el programa pase por esa línea. A partir de ahí le da igual que la variable [cambie](caso:tope-nuevo) o que deje de existir. Con un ajuste que se elige antes y se usa después, suele ser lo que se quiere.',
        ],
      },
      {
        titulo: 'Con un `&` se mira la variable en cada llamada',
        parrafos: [
          '[`&tope`](caso:por-referencia) no guarda ningún número. La función va a ver cuánto vale la variable cada vez que la llaman, así que el 20 que se le pone más tarde sí cuenta. Las dos maneras hacen falta, y el compilador no tiene forma de saber cuál querías.',
        ],
      },
      {
        titulo: 'El nombre puede ser nuevo',
        parrafos: [
          '`[tope = 20.0, &total]` [mete en el objeto un tope](caso:un-valor-nuevo) al que se le da el valor ahí mismo. A la derecha del `=` va lo que haga falta, una cuenta o un `std::move`, y se calcula una sola vez, al crear la lambda.{norma §7.5.5.3, párrs. 6 y 15} Se puede desde C++14, y es como se mete en una lambda algo que no se deja copiar, como un `std::unique_ptr`.',
        ],
      },
      {
        titulo: 'Un `=` suelto copia todo lo que se use',
        parrafos: [
          '`[=]` ahorra escribir los nombres, y `[&]` hace lo mismo por referencia. A cambio, ya no se ve de un vistazo qué se lleva la lambda. En esta, `[=]` copiaría también `total`, y [el programa no compilaría](caso:por-copia).',
        ],
      },
    ],
  },

  'lambda/referencia': {
    apartados: [
      {
        parrafos: [
          'Con el `&` delante, la lambda no se lleva ningún número. Usa la misma variable que hay fuera, y lo que le suma en una llamada [sigue ahí](caso:llamarla) cuando la llamada acaba.',
        ],
      },
      {
        titulo: 'Este `&` es el de las referencias',
        parrafos: [
          'En una expresión cualquiera, `&total` da un puntero, y para llegar al número hay que escribir un `*`. Entre los corchetes se lee como en `double& r = total;`, y por eso en el cuerpo pone `total += x` sin ningún signo delante.',
        ],
      },
      {
        titulo: 'Si falta, puede que el programa compile igual',
        parrafos: [
          'Al quitarlo, [el compilador se queja](caso:por-copia), y así se ve que algo está mal. Pero si la lambda lleva `mutable`, [el programa compila](caso:con-mutable), las llamadas devuelven los mismos números que antes, y la única pista es que `total` sigue a 0.',
        ],
      },
      {
        titulo: 'La variable tiene que seguir ahí cuando se use la lambda',
        parrafos: [
          'De eso se encarga quien la escribe. Si se le da a un algoritmo, que la usa y acaba, no hay peligro. Si se guarda para más tarde, [`total` puede haber desaparecido](caso:demasiado-tarde) cuando se la llame, y ni GCC ni Clang avisan al compilar.',
        ],
      },
    ],
  },

  'lambda/parametros': {
    apartados: [
      {
        parrafos: [
          'Aquí va lo que cambia de una llamada a otra. `sumar` recibe [un 12 y luego un 3](caso:llamarla), y el tope con el que los compara es el mismo las dos veces.',
        ],
      },
      {
        titulo: 'El tope no puede entrar por aquí',
        parrafos: [
          'Se podría escribir `(double x, double tope)`, pero entonces quien llame tendría que dar las dos cosas. `std::for_each`, por ejemplo, va pasando los números de un vector de uno en uno, y no tiene nada más que dar. Con 12, 3 y 15 la cuenta acaba en 27, y el tope ha llegado por [los corchetes](lambda/copia) sin que el algoritmo sepa que existe.',
        ],
      },
      {
        titulo: '`mutable` se escribe detrás de los paréntesis',
        parrafos: [
          'Con esa palabra, la lambda [puede cambiar lo que se ha copiado](caso:con-mutable). Se pone cuando tiene que acordarse de algo de una llamada a la siguiente, y a quien la lee le dice que ahí dentro hay algo que va cambiando.',
        ],
      },
      {
        titulo: 'El tipo de lo que devuelve sale del `return`',
        parrafos: [
          'Aquí es un `double`, una copia de la cuenta.{norma §7.5.5.1, párr. 5} Con un `return 1;` y más abajo un `return x;` no compilaría, porque saldrían un `int` y un `double`, y habría que decir cuál se quiere con `-> double` detrás de los paréntesis.',
        ],
      },
    ],
  },

  'lambda/cuerpo': {
    apartados: [
      {
        parrafos: [
          'Se escribe como si estuviera en la función de alrededor, con `tope` y `total` a secas. El compilador cambia después cada nombre por lo que toca. Donde pone `tope` se lee [el número del objeto](objeto/copia){norma §7.5.5.3, párr. 11}, y donde pone `total`, [la variable de fuera](total).',
        ],
      },
      {
        titulo: 'Lo que no se ha capturado no se puede usar',
        parrafos: [
          '[Si se quita `tope` de los corchetes](caso:olvidada), la comparación no compila. GCC dice que no está capturado, y Clang, que no puede cogerlo por su cuenta si no hay un `=` o un `&`. A cambio de esa molestia, con los nombres puestos uno a uno basta con leer los corchetes para saber de qué depende lo que hay aquí.',
        ],
      },
      {
        titulo: 'Las variables de dentro empiezan de nuevo en cada llamada',
        parrafos: [
          'Una que se declare entre las llaves nace al entrar y desaparece al salir, y una cuenta puesta ahí no pasaría nunca del primer número. Con `static` sí se acordaría, pero sería la misma para todas las copias de la lambda. Lo que haya que recordar suele ir [en el objeto](caso:con-mutable) o [fuera de él](lambda/referencia).',
        ],
      },
      {
        titulo: 'Un 10 escrito a mano no hay que capturarlo',
        parrafos: [
          '`x > 10` vale si el tope no va a cambiar nunca. Así [no queda nada que llevarse](caso:sin-capturas), y la lambda se puede dar hasta donde se pide una función de C.',
        ],
      },
    ],
  },

  clase: {
    apartados: [
      {
        parrafos: [
          'Está en el programa como las demás, aunque no la haya escrito nadie. [El compilador la hace](caso:compilarla) al llegar a la lambda, con [un miembro](clase/miembro-copia) por cada cosa que se captura y [una función](clase/operador) con lo que va entre las llaves.{norma §7.5.5.2, párrs. 1 y 3}',
        ],
      },
      {
        titulo: 'No tiene nombre, y la lambda se guarda con `auto`',
        parrafos: [
          'Su tipo no se puede escribir, así que lo tiene que averiguar el compilador, con `auto sumar = …` o cuando la lambda se le da a una plantilla como `std::for_each`. En un vector de tareas sí hay que poner un tipo, y entonces se usa `std::function<double(double)>`, donde cabe cualquier cosa que reciba un `double` y devuelva otro.',
        ],
      },
      {
        titulo: 'Desde fuera no se llega a lo que lleva dentro',
        parrafos: [
          '`sumar.tope` no compila. Al miembro de una captura no se le pone nombre{norma §7.5.5.3, párr. 10}, y si en el dibujo lleva el de su variable es para poder señalarlo. `tope` solo vale entre las llaves. Quien tiene la lambda puede llamarla, copiarla, ver cuánto ocupa y poco más.',
        ],
      },
      {
        titulo: 'Se puede copiar, pero no volver a asignar',
        parrafos: [
          '`auto otra = sumar;` [hace un objeto nuevo](caso:copiarla). Si más abajo pone `otra = sumar;`, el programa no compila, porque a la clase de una lambda que captura algo le falta el operador de asignación.{norma §7.5.5.2, párr. 14} Desde C++20 sí lo tienen las que no capturan nada.',
        ],
      },
    ],
  },

  'clase/miembro-copia': {
    apartados: [
      {
        parrafos: [
          '[Al crear la lambda](caso:crearla), este miembro recibe lo que valga `tope` en ese momento. A partir de ahí hay dos números, y cada uno va por su lado.',
        ],
      },
      {
        titulo: 'Mide lo mismo que lo que se captura',
        parrafos: [
          'Un `double` son ocho bytes. Si se capturara un `std::string`, aquí habría otro `std::string`, que con GCC ocupa 32, y copiar uno largo obliga además a pedir memoria.',
        ],
      },
      {
        titulo: 'Con `tope = 20` saldría un entero',
        parrafos: [
          'Cuando el valor se da [en los corchetes](caso:un-valor-nuevo), el tipo se deduce como en una variable `auto`.{norma §7.5.5.3, párr. 6} De `20.0` sale un `double`, y de `20`, un `int`. Las comparaciones darían lo mismo y el objeto seguiría en 16 bytes, porque detrás del `int` quedarían cuatro sin usar para que la dirección empiece en un múltiplo de ocho.',
        ],
      },
      {
        titulo: 'Un `&` lo convierte en una referencia',
        parrafos: [
          'Con [`&tope`](caso:por-referencia) sería `double& tope;`. El objeto tampoco crecería, ya que una dirección y un `double` ocupan lo mismo.',
        ],
      },
    ],
  },

  'clase/miembro-referencia': {
    apartados: [
      {
        parrafos: [
          'Con una referencia no se sabe cuánto vale `total` hasta que se va a mirar. En el objeto acaba siendo [una dirección](objeto/direccion) de ocho bytes, y mediría lo mismo si `total` fuera un vector con un millón de números.',
        ],
      },
      {
        titulo: 'El `const` de la función no llega hasta la variable',
        parrafos: [
          '[`operator()`](clase/operador) acaba en `const` y aun así [suma en `total`](caso:llamarla). Lo que tiene prohibido es cambiar su objeto, y al sumar, la dirección que hay en él se queda como estaba, porque lo que cambia está fuera.',
        ],
      },
      {
        titulo: 'Sin el `&` sería un número más',
        parrafos: [
          'El compilador escribiría [`double total;`](caso:por-copia), y sumar en él sí es cambiar el objeto. El `const` lo prohíbe, y el programa no compila.',
        ],
      },
      {
        titulo: 'Otro compilador podría no ponerlo',
        parrafos: [
          'La norma deja sin decidir si lo que se captura por referencia ocupa algo en la clase.{norma §7.5.5.3, párr. 12} GCC y Clang guardan una dirección por cada `&`, y de ahí salen ocho de los 16 bytes de `sumar`.',
        ],
      },
    ],
  },

  'clase/operador': {
    apartados: [
      {
        parrafos: [
          '`sumar(12)` es la manera corta de escribir `sumar.operator()(12)`, que también compila. Mucho antes de que hubiera lambdas ya se podía llamar así a un objeto, si su clase tenía una función con ese nombre. Con una lambda, la clase la escribe el compilador.{hopl §4.3.1, pág. 55}',
        ],
      },
      {
        titulo: 'Con el 12 le llega también el objeto',
        parrafos: [
          '[Nadie lo ha escrito](caso:llamarla), pero la función recibe además dónde está `sumar`, y ahí encuentra el tope y la dirección de `total`. Si el compilador no consigue poner el cuerpo en el sitio de la llamada, eso es lo que cuesta de más haber capturado algo, una dirección que hay que pasar y dos lecturas.',
        ],
      },
      {
        titulo: 'Acaba en `const` mientras no se diga otra cosa',
        parrafos: [
          'Así no puede cambiar su objeto.{norma §7.5.5.2, párr. 5} Quien escribe `total += x` y se olvida del `&` se encuentra [con un error](caso:por-copia), y sin el `const` se encontraría con un 0 al final del programa. Con [`mutable`](caso:con-mutable) el `const` desaparece.',
        ],
      },
      {
        titulo: 'Todos los objetos usan la misma función',
        parrafos: [
          'Al [copiar la lambda](caso:copiarla) no se copia ni una instrucción. `sumar(12)` y `otra(15)` ejecutan el mismo código, y lo que cambia es el objeto en el que se busca el tope.',
        ],
      },
      {
        titulo: 'Sin capturas cabe en un puntero',
        parrafos: [
          '[Si no hay nada que buscar](caso:sin-capturas), se la puede llamar sin tener el objeto a mano. El compilador la convierte en un `bool (*)(double)` cuando se le pide{norma §7.5.5.2, párr. 8}, y así se le puede dar a una función de C, que de lambdas no sabe nada.',
        ],
      },
    ],
  },

  objeto: {
    apartados: [
      {
        parrafos: [
          '`sumar` es una variable más de la función que la crea, y dentro tiene [un 10](objeto/copia) y [una dirección](objeto/direccion). El código no está ahí, porque es el mismo para todos los objetos de su clase. Una lambda que no captura nada [ocupa un byte](caso:sin-capturas), y también se puede guardar y copiar.',
        ],
      },
      {
        titulo: 'Copiarla es copiar esos 16 bytes',
        parrafos: [
          'Lo que pase después depende de lo que haya en ellos. Con una dirección, [las dos suman en la misma variable](caso:copiarla), y con la cuenta dentro, [cada una lleva la suya](caso:copiar-la-mutable).',
        ],
      },
      {
        titulo: '`std::for_each` trabaja con una copia',
        parrafos: [
          'La recibe por valor, como casi todos los algoritmos. Si la cuenta va dentro y se repasa un vector con 12, 3 y 15, la copia llega a 27 y la que se le ha dado sigue a 0, igual que [al copiarla a mano](caso:copiar-la-mutable). `std::for_each` devuelve la suya al acabar, y ahí está el 27. Con `&total` da igual cuál se mire, porque las dos suman fuera.',
        ],
      },
      {
        titulo: 'Desaparece con el bloque en el que se creó',
        parrafos: [
          'Para que dure más hay que devolverla o copiarla a otra parte, y entonces importa [qué lleva dentro](caso:demasiado-tarde). El 10 se va con ella, y `total` se queda donde estaba.',
        ],
      },
    ],
  },

  'objeto/copia': {
    apartados: [
      {
        parrafos: [
          'Este 10 se escribió [al ejecutar la línea de la lambda](caso:crearla), y con él se comparan todos los números que lleguen.{norma §7.5.5.3, párr. 15} La función no puede cambiarlo, porque acaba en `const`, y desde fuera no hay manera de llegar a él.',
        ],
      },
      {
        titulo: 'El 20 que se pone después no le llega',
        parrafos: [
          'Por eso [el 15 pasa](caso:tope-nuevo), aunque la variable ya valga 20. Quien quiera lo contrario puede capturar [con `&`](caso:por-referencia) o volver a crear la lambda cuando cambie el tope.',
        ],
      },
      {
        titulo: 'Cada lambda que se crea lleva el suyo',
        parrafos: [
          'Si la línea está en un bucle y `tope` vale 10, luego 20 y luego 30, salen tres objetos de la misma clase que hacen cosas distintas, y un 15 solo pasa del tope del primero. Con funciones corrientes harían falta tres.',
        ],
      },
      {
        titulo: 'Sigue sirviendo cuando la variable ya no está',
        parrafos: [
          '[Al acabar el bloque](caso:demasiado-tarde) el `tope` de fuera desaparece, y la comparación se hace igual, porque este número es del objeto y se fue con él.',
        ],
      },
    ],
  },

  'objeto/direccion': {
    apartados: [
      {
        parrafos: [
          'Aquí no hay ningún 12. Para leer la cuenta o cambiarla, la función [va hasta `total`](caso:llamarla) con esta dirección, que es una lectura más que si el número estuviera en el objeto.',
        ],
      },
      {
        titulo: 'Dos copias de la dirección llevan al mismo sitio',
        parrafos: [
          'Con [`auto otra = sumar;`](caso:copiarla) los dos cables acaban en la misma variable. Se llama a una con 12 y a la otra con 15, y como la cuenta es una sola, va por 27.',
        ],
      },
      {
        titulo: 'Si la cuenta se copia, en este sitio va el número',
        parrafos: [
          'Con [`mutable`](caso:con-mutable), en estos bytes hay un `double` que pasa de 0 a 12 y de 12 a 27, mientras fuera no se mueve nada.',
        ],
      },
      {
        titulo: 'No sabe si la variable sigue existiendo',
        parrafos: [
          'Cuando [`total` desaparece](caso:demasiado-tarde), la dirección se queda como estaba, y como no hay nada en ella que diga que ya no vale, la función la usa igual que antes.',
        ],
      },
    ],
  },

  llamada: {
    apartados: [
      {
        parrafos: [
          'La lambda ya está creada, y en la pizarra se lee lo que se hace con ella después. [`sumar(12)`](caso:llamarla) se escribe igual que si `sumar` fuera una función, y quien lee esa línea no puede saber que detrás hay un objeto.',
        ],
      },
      {
        titulo: 'Lo que cambia entre dos llamadas puede contar o no',
        parrafos: [
          'Después de la primera se pone el tope a 20. La lambda que lo ha copiado [suma el 15](caso:tope-nuevo), y la que lleva `&tope`, [no](caso:por-referencia). Al leer `sumar(15)` no se ve cuál de las dos cosas va a pasar, porque se decidió más arriba, entre los corchetes.',
        ],
      },
      {
        titulo: 'Muchas veces la llama otro',
        parrafos: [
          'Se le da a un algoritmo o a un botón, que la llamará cuando le toque, y como solo pondrá el número, todo lo demás tiene que ir [en el objeto](objeto).',
        ],
      },
      {
        titulo: 'Con un error de compilación no llega a haber programa',
        parrafos: [
          'Si la lambda intenta [cambiar lo que ha copiado](caso:por-copia), aquí sale lo que dice Clang. GCC lo cuenta de otra manera, y habla de una variable de solo lectura. Cuando usa algo que [no está entre los corchetes](caso:olvidada) el mensaje más corto es el de GCC, que nombra la variable y nada más.',
        ],
      },
    ],
  },

  tope: {
    apartados: [
      {
        parrafos: [
          'La lambda [saca de aquí su copia](caso:crearla), y hasta ahí llega la relación entre las dos, así que después se le puede poner [un 20](caso:tope-nuevo) a esta variable sin que la lambda se entere.',
        ],
      },
      {
        titulo: 'Dentro de las llaves, `tope` es otro',
        parrafos: [
          'Como se llaman igual es fácil creer que son el mismo, pero entre las llaves el nombre lleva [al del objeto](objeto/copia), y fuera de ellas, a este. Con [`tope = 20.0`](caso:un-valor-nuevo) se nota más, porque la lambda compara con 20 mientras aquí sigue el 10.',
        ],
      },
      {
        titulo: 'Con `&tope` hay uno solo',
        parrafos: [
          'La lambda [lee esta variable](caso:por-referencia) en cada llamada, y al cambiarla cambia lo que hacen todas las que la miren. A cambio, tiene que durar tanto como ellas.',
        ],
      },
    ],
  },

  total: {
    apartados: [
      {
        parrafos: [
          '[Cuando un número pasa del tope](caso:llamarla), la función lo suma aquí. Después de la última llamada basta con leer esta variable, y la lambda ya no hace falta para nada.',
        ],
      },
      {
        titulo: 'Desaparece al acabar su bloque, y la lambda puede seguir viva',
        parrafos: [
          'Pasa cuando se la ha guardado en una variable que dura más, y entonces se la puede [llamar demasiado tarde](caso:demasiado-tarde). La función lee y escribe en un sitio que ya no es de `total`, y la norma no dice qué tiene que ocurrir.{norma §7.5.5.3, párr. 16}',
        ],
      },
      {
        titulo: 'El mismo programa da 27 o da 30',
        parrafos: [
          'Sin optimizar, ese sitio no lo ha tocado nadie, aún está el 12 y sale 27, que es lo que esperaba quien lo escribió. Con `-O2`, GCC 15 ha dejado ahí el 15 con el que se llama, y 15 más 15 son 30. Clang da 27 de las dos maneras, así que probarlo con otro compilador no basta para descubrirlo. AddressSanitizer sí lo encuentra con los dos, y lo llama *stack-use-after-scope*.',
        ],
      },
      {
        titulo: 'Para que dure, la cuenta tiene que ir con la lambda',
        parrafos: [
          'Se puede [llevar dentro](caso:copiar-la-mutable) con `mutable`, y cada copia tendrá la suya. Si tienen que compartirla, se guarda en un `std::shared_ptr` y se captura una copia de él. Todas suman entonces en la misma cuenta, que no se borra mientras quede alguna.',
        ],
      },
    ],
  },
};
