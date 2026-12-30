/**
 * Lo que se lee de cada pieza. Lo que se devuelve en cada caso, y cuándo se para el programa, está grabado en
 * `ejemplos/semantica-de-valor/otras-copias`. Las tres instrucciones de la copia, lo que dice AddressSanitizer, el millón de
 * alturas compartidas y las peticiones de un vector de estelas se han comprobado aparte, con GCC 15.2 y glibc 2.43.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

export const OBRAS = {
  cpp23: '07-spec-2023-wg21-cpp23-n4950',
  guias: '07-guide-2026-isocpp-core-guidelines',
  hopl2: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991',
  malloc: '04-especificacion-2025-man3-malloc',
} as const;

export const RELATOS: Readonly<Record<string, Relato>> = {
  superficial: {
    apartados: [
      {
        parrafos: [
          'A la izquierda se ejecuta `Estela prueba = real;` con una clase que dice cómo nace una estela y cómo muere, y de copiarla no dice nada. La función que falta la pone el compilador, y [lo que hace la suya](caso:probar-con-la-del-compilador) es pasar de un objeto al otro todo lo que lleva dentro.',
        ],
      },
      {
        titulo: 'Las alturas no van dentro, y por eso no se copian',
        parrafos: [
          'Dentro hay dos miembros, [cuántas alturas son](superficial/real/n) y [dónde empiezan](superficial/real/y). El compilador los recorre en el orden en que están escritos y copia cada uno según de qué tipo sea.{cpp23 §11.4.5.3, párr. 14, p. 280} Con GCC y `-O2` son tres instrucciones, una que lee los 16 bytes, otra que los escribe y la de volver, y son las mismas aunque la estela tenga [un millón de alturas](caso:un-millon-de-alturas), porque [las alturas](superficial/alturas) están en otra parte de la memoria y la función no llega hasta ellas.',
        ],
      },
      {
        titulo: 'Con un vector dentro, la misma función acierta',
        parrafos: [
          'Desde la versión 2.0 de C++, que salió en junio de 1989, copiar un objeto es copiar sus miembros, y si uno es a su vez un objeto, copiar los suyos.{hopl2 §4.1, p. 32} Así que si el puntero se cambia por [un `std::vector`](caso:con-un-vector) y se quita el destructor, que ya no tiene nada que devolver, se llama a la copia del vector, que sí pide otro trozo, y el programa sale bien sin que nadie haya escrito cómo se copia.',
        ],
      },
      {
        titulo: 'Casi siempre es justo lo que hace falta',
        parrafos: [
          'Un punto con su `x` y su `y` lleva dentro todo lo que vale, así que copiar sus miembros es copiarlo entero. Y si un objeto guarda la dirección de algo que es de otro, como una partícula que apunta en qué simulación está, lo que se quiere es que las dos copias señalen a la misma. Falla cuando el objeto está obligado a devolver lo que hay al otro lado de la dirección, porque al copiarlo salen dos con esa obligación y un solo trozo.',
        ],
      },
    ],
  },

  'superficial/real': {
    apartados: [
      {
        parrafos: [
          'Nace la primera, y al nacer pide [un trozo de 24 bytes](superficial/alturas) para sus tres alturas. Ella ocupa 16, en la pila, y ocuparía los mismos con un millón.',
        ],
      },
      {
        titulo: 'No se entera de que la han copiado',
        parrafos: [
          'Sus 16 bytes siguen como estaban, sin ninguna marca que diga que otra estela cree tener esas alturas. Tampoco cambian cuando [`prueba`](superficial/prueba) muere y las devuelve. `real` sigue diciendo que tiene tres y dónde están, y quien vaya a leerlas se encuentra en las dos primeras lo que haya escrito glibc.',
        ],
      },
      {
        titulo: 'Con mirarla ya se estropea',
        parrafos: [
          '[`mirar(real)`](caso:pasarla-a-una-funcion) solo quiere escribir las alturas en la pantalla, pero recibe la estela por valor, y su parámetro es otra copia que muere al acabar la función y devuelve el trozo. En la llamada no hay ningún `=` que haga sospechar. Si el parámetro llevara un `&` no habría copia, porque la función recibiría [otro nombre](caso:otro-nombre) de `real` en lugar de otra estela.',
        ],
      },
      {
        titulo: 'El programa se para en ella, y el fallo está varias líneas antes',
        parrafos: [
          'Como nació la primera muere la última, y es su destructor el que se encuentra con que el trozo ya estaba devuelto. El mensaje de glibc no dice de qué línea viene. Si se compila con `-fsanitize=address` salen tres, la llave en la que se ha devuelto ahora, la llave en la que se devolvió antes y la línea en la que se pidió, y con eso se llega enseguida a `Estela prueba = real;`, que está entre las dos últimas.',
        ],
      },
    ],
  },

  'superficial/real/n': {
    apartados: [
      {
        parrafos: [
          'Dice cuántas alturas hay. Hace falta porque [`y_`](superficial/real/y) solo sabe dónde empieza la primera, y quien quiera leerlas tiene que saber en cuál parar.',
          'El destructor, en cambio, no lo mira. Devuelve el trozo dando solo la dirección, porque lo que mide lo tiene apuntado glibc en los 8 bytes de delante, y por eso una cuenta equivocada no impide devolver bien la memoria. Lo que hace es que un bucle se salga del trozo o se deje alturas sin leer, y de eso no avisa nadie.',
        ],
      },
      {
        titulo: 'De los dos miembros, este se copia bien',
        parrafos: [
          'Un número no lleva a ningún otro sitio, así que al copiarlo hay dos, y ya no tienen nada que ver uno con otro. Si la clase dejara quitar la última altura, `prueba` pasaría a tener dos y aquí seguiría poniendo 3, con las dos mirando el mismo trozo y sin ponerse de acuerdo en cuántas hay.',
        ],
      },
      {
        titulo: 'Con un 0 aquí, la dirección no es nula',
        parrafos: [
          '[Una estela vacía](caso:una-vacia) también ha llamado a `new`, pidiéndole 0 bytes, y ha recibido una dirección que no es nula y en la que no se puede leer.{cpp23 §6.7.5.5.2, párr. 2, p. 69} Quien quiera saber si hay alguna altura tiene que mirar esta cuenta, y no si `y_` vale `nullptr`.',
        ],
      },
    ],
  },

  'superficial/real/y': {
    apartados: [
      {
        parrafos: [
          'Guarda la dirección de la primera altura, en 8 bytes. Las alturas no pueden ir aquí mismo porque el compilador decide cuánto mide una estela antes de saber cuántas va a tener, así que se piden aparte con `new` y en el objeto se apunta dónde han quedado.',
        ],
      },
      {
        titulo: 'Con un array dentro, la copia habría salido bien',
        parrafos: [
          'Si el miembro fuera `double y_[3]`, cada estela mediría 32 bytes, con las tres alturas dentro, y la función del compilador las copiaría una a una.{cpp23 §11.4.5.3, párr. 14, p. 280} A cambio, todas tendrían tres, ni dos ni un millón. Es el precio de no usar una dirección, y para un punto o un color, que siempre llevan dos o tres números, es una buena compra.',
        ],
      },
      {
        titulo: 'En su tipo no pone que haya que devolver nada',
        parrafos: [
          '`double*` quiere decir que ahí hay un número. No dice si detrás hay más ni quién tiene que soltarlos, y las Core Guidelines piden que un puntero así se entienda siempre como alguien que mira y no tiene nada que devolver.{guias R.3} En esta clase es al revés, y solo se sabe leyendo el destructor. El compilador no lee destructores para decidir cómo se copia un puntero.',
        ],
      },
      {
        titulo: 'La dirección sigue ahí cuando ya no hay nada',
        parrafos: [
          'Cuando [`prueba`](superficial/prueba) devuelve el trozo, estos 8 bytes no cambian. Sigue poniendo …2b0, y compararla con `nullptr` no sirve para saber si todavía vale. La norma la llama entonces puntero no válido, y si se usa para leer ya no promete nada del programa.{cpp23 §6.7.5.1, párr. 4, p. 68} [En cuanto otra estela pide 24 bytes](caso:el-trozo-para-otra) le dan ese trozo, y `real` lee las alturas de la otra y se las cambia.',
        ],
      },
    ],
  },

  'superficial/prueba': {
    apartados: [
      {
        parrafos: [
          'Es la copia que se ha hecho para poder tocarla sin miedo. Tiene su sitio en la pila y sus 16 bytes, y vive en un bloque más corto que el de [`real`](superficial/real), así que muere antes.',
        ],
      },
      {
        titulo: 'Al morir hace lo que haría cualquier estela',
        parrafos: [
          'Todas las estelas comparten el mismo destructor, que devuelve el trozo que diga [su `y_`](superficial/prueba/y). Dentro de `prueba` no hay nada que indique que es una copia, ni que aquellas alturas las pidió otra que sigue viva.',
        ],
      },
      {
        titulo: 'Apuntar que es la copia no lo arregla',
        parrafos: [
          'Se podría guardar un `bool` que dijera «soy una copia» y, en ese caso, no devolver nada. Aquí funcionaría, porque el original vive más. Pero basta con guardar la copia en un vector que dure más que la función donde nació `real` para que ocurra lo contrario, que muera el original, devuelva las alturas y a la copia le quede una dirección que ya no vale. Para compartir sin ese riesgo hay que contar cuántos quedan y que devuelva el último, que es lo que hace `std::shared_ptr`.',
        ],
      },
      {
        titulo: 'Prohibirla adelanta el fallo hasta la compilación',
        parrafos: [
          'Cuando no está claro qué debería hacer la copia, o da pereza escribirla, se declaran el constructor y la asignación de copia con `= delete`. [La línea que copia deja de compilar](caso:copia-prohibida), y el error señala el sitio exacto en lugar de aparecer dos llaves más abajo con el programa en marcha. Las funciones que solo quieran mirarla la siguen recibiendo, por referencia.',
        ],
      },
    ],
  },

  'superficial/prueba/y': {
    apartados: [
      {
        parrafos: [
          'Es el mismo número que hay en [el `y_` de `real`](superficial/real/y). Un puntero se copia como cualquier otro número de 8 bytes, y por eso los dos hilos del dibujo acaban en el mismo sitio.',
        ],
      },
      {
        titulo: 'El compilador no puede adivinar qué hay al otro lado',
        parrafos: [
          'Para duplicar las alturas tendría que saber cuántas son, y eso está en [`n_`](superficial/real/n), que para él es un miembro sin ninguna relación con este. También tendría que saber si la estela es su dueña o solo las está mirando, y `double*` se escribe igual en los dos casos. Quien ha escrito la clase sí sabe las dos cosas.',
        ],
      },
      {
        titulo: 'Asignar pierde, además, lo que hubiera antes',
        parrafos: [
          '`prueba = real;` se parece a la línea que la creó y llama a otra función, porque ahora `prueba` ya existe y tiene sus propias alturas en otro trozo. [La que pone el compilador](caso:asignar-con-la-del-compilador) escribe esta dirección encima de la que había, y como de la vieja no queda copia en ninguna parte, aquel trozo ya no lo puede devolver nadie.',
          'Con glibc son 32 bytes, 24 de las alturas y 8 en los que apunta cuánto mide el trozo. Repetir la misma línea no pierde más, porque desde la segunda vez `prueba` ya guarda la dirección de `real`, pero asignar `real` a un millón de estelas que tuvieran cada una sus alturas deja perdidos 32 MB.',
        ],
      },
    ],
  },

  'superficial/alturas': {
    apartados: [
      {
        parrafos: [
          'Aquí están los números, tres de 8 bytes, en el trozo que pidió [`real`](superficial/real) al nacer. Lo que se pide con `new` hay que devolverlo una vez y solo una, y ahora hay dos estelas dispuestas a hacerlo.',
        ],
      },
      {
        titulo: 'Al devolverlo, glibc escribe donde estaban el 10 y el 9,5',
        parrafos: [
          'Un trozo devuelto está libre para el próximo que pida memoria, y mientras espera glibc usa sus 16 primeros bytes. En los ocho primeros guarda dónde está el siguiente trozo libre de su lista, y en los otros ocho pone una marca que quiere decir que este ya está apuntado. [La tercera altura](superficial/alturas/ultima) no la toca.',
        ],
      },
      {
        titulo: 'La segunda vez se encuentra con su propia marca',
        parrafos: [
          '[Cuando muere `real`](caso:probar-con-la-del-compilador) devuelve la misma dirección. glibc ve la marca, repasa la lista, comprueba que el trozo está en ella y para el programa con «free(): double free detected in tcache 2». Es lo mejor que podía ocurrir, porque el fallo sale a la luz la primera vez que se ejecuta esa línea.',
        ],
      },
      {
        titulo: 'Hay maneras de que glibc no se dé cuenta',
        parrafos: [
          'Devolver algo dos veces deja el programa sin ninguna garantía,{cpp23 §6.7.5.1, párr. 4, p. 68} y que glibc lo mire es un favor. [Si entre las dos veces el trozo se entrega a otra estela](caso:el-trozo-para-otra), la marca se borra, y desde entonces devolverlo le vuelve a parecer normal.',
        ],
      },
      {
        titulo: 'Con un millón de alturas falla antes y de otra manera',
        parrafos: [
          'Los trozos de más de 128 KiB glibc se los pide directamente al sistema,{malloc NOTES} y al devolverlos desaparecen de la memoria del programa. En cuanto `real` intenta leer una altura, el procesador no encuentra esa dirección y el programa se para con una violación de segmento, sin haber llegado a la segunda devolución.',
        ],
      },
    ],
  },

  'superficial/alturas/ultima': {
    apartados: [
      {
        parrafos: [
          'Es un número al que se llega por dos caminos. `prueba.y_[2]` y `real.y_[2]` hacen la misma cuenta, …2b0 más dos veces 8 bytes, y las dos dan …2c0.',
        ],
      },
      {
        titulo: 'La línea que lo cambia no nombra a `real`',
        parrafos: [
          'El 99 [se escribe a través de `prueba`](caso:probar-con-la-del-compilador), y quien busque por qué han cambiado las alturas de `real` puede repasar todas las líneas en las que sale y no encontrar nada. En un programa de seis líneas se ve enseguida. En uno de verdad la copia se hizo en otra función, y a veces en otro archivo.',
        ],
      },
      {
        titulo: 'Aguanta aunque el trozo se haya devuelto',
        parrafos: [
          'Sus 8 bytes van del 16 al 23, justo detrás de los que usa glibc, y por eso sigue valiendo 99 cuando [`prueba`](superficial/prueba) ya ha muerto. Quien mirase solo esta altura no notaría que el trozo ya está devuelto, y se enteraría al morir `real`, cuando se parase el programa.',
        ],
      },
      {
        titulo: 'A veces se quiere que lo vean los dos',
        parrafos: [
          'Si dos partes de un programa tienen que trabajar con los mismos datos, lo que estaría mal es duplicarlos. Para eso hay tipos que avisan de que comparten, como [una referencia](caso:otro-nombre), un puntero corriente o un `std::shared_ptr`. `Estela` no avisa, y quien escribe `Estela prueba = real;` espera tener dos.',
        ],
      },
    ],
  },

  profunda: {
    apartados: [
      {
        parrafos: [
          'A la derecha está el mismo programa con una clase que sí dice cómo se copia. Su constructor de copia [pide otro trozo y pasa a él los números](caso:probar-con-una-de-verdad), de modo que el 99 se queda en `prueba` y cada estela devuelve lo suyo.',
        ],
      },
      {
        titulo: 'Hay que escribir dos funciones, y la segunda se olvida',
        parrafos: [
          'El constructor de copia hace una estela nueva a partir de otra. La asignación cambia una que ya existe, y antes o después [tiene que soltar las alturas que hubiera](caso:asignar-con-una-de-verdad). Con solo la primera escrita, `prueba = real;` sigue compilando, porque la otra la pone el compilador, y vuelve todo lo que se ha visto en [la otra mitad](superficial).',
        ],
      },
      {
        titulo: 'El destructor es el mismo, letra por letra',
        parrafos: [
          'El destructor tiene en las dos mitades la misma línea, `delete[] y_`. Lo que ha cambiado es que ahora nunca hay dos estelas con la misma dirección, y con eso basta para que devolver sin preguntar sea correcto. El fallo de la izquierda sale en el destructor y se arregla en la copia.',
        ],
      },
      {
        titulo: 'Se paga por cada altura',
        parrafos: [
          'Con [un millón](caso:un-millon-de-alturas), la copia de la izquierda escribe 16 bytes y la de aquí 8 000 016, además de buscar sitio para ellos. Y lo que lleva estelas dentro se copia con todas, de manera que duplicar un vector con mil estelas de tres alturas son 1001 peticiones de memoria, una para el vector y otra por cada estela.',
          'Por eso en C++ se pregunta tanto si hace falta copiar. A quien solo va a leer se le pasa una referencia, y un original que ya no haga falta [se mueve](caso:mover-en-lugar-de-copiar).',
        ],
      },
    ],
  },

  'profunda/real': {
    apartados: [
      {
        parrafos: [
          'El constructor de copia la recibe como `const Estela&`. Lleva el `&` porque, si la recibiera por valor, para llamar al constructor de copia habría que copiarla antes, y la norma no deja ni que compile.{cpp23 §11.4.5.3, párr. 5, p. 279} El `const` es la promesa de que a quien se deja copiar no le pasa nada.',
        ],
      },
      {
        titulo: 'La promesa solo cubre sus 16 bytes',
        parrafos: [
          'Dentro del constructor no se puede cambiar el `n_` del original ni su `y_`. En cambio `otra.y_[0] = 5` compila sin un aviso, porque lo que queda fijo con ese `const` es la dirección, y no lo que hay en ella. Que [sus alturas](profunda/real/alturas) salgan intactas depende de quien ha escrito la clase.',
        ],
      },
      {
        titulo: 'Asignarla a sí misma es fácil sin darse cuenta',
        parrafos: [
          'Nadie escribe `real = real;`, pero `v[i] = v[j];` hace eso mismo cuando `i` y `j` coinciden. [Una asignación que suelte antes de copiar](caso:asignarla-a-si-misma) devuelve las alturas que iba a leer. Después pide un trozo, le dan ese mismo, copia encima lo que ha quedado, y el programa sigue adelante con dos alturas perdidas.',
          'Las Core Guidelines piden que `x = x` deje `x` como estaba,{guias C.62} y la que copia primero lo cumple sin ningún `if`.',
        ],
      },
      {
        titulo: 'Con `std::move` se deja vaciar',
        parrafos: [
          'Escribir `std::move(real)` es decir que ya no hace falta, y entonces [`prueba` se queda con sus alturas](caso:mover-en-lugar-de-copiar) en lugar de copiarlas. `real` se queda con un 0 y un puntero nulo. Todavía tiene que morir, como todas, y su destructor llama a `delete[]` con ese nulo, que está permitido y no hace nada.{cpp23 §7.6.2.9, párr. 2, p. 141}',
        ],
      },
    ],
  },

  'profunda/real/alturas': {
    apartados: [
      {
        parrafos: [
          'El constructor de copia las lee y no las cambia, así que cuando [se escribe el 99](caso:probar-con-una-de-verdad) en [`prueba`](profunda/prueba), aquí sigue el 8,1. Una vez leídas, `prueba` no guarda ninguna dirección de este trozo, y lo que le ocurra después a `real` ya no le afecta. A la izquierda había que saber cuál de las dos iba a morir antes.',
        ],
      },
      {
        titulo: 'Los tres números pasan de una vez',
        parrafos: [
          'La línea es `std::copy_n(otra.y_, n_, y_)`, y para un `double` copiar el número y copiar sus 8 bytes es lo mismo.{cpp23 §6.8.1, párr. 3, p. 75} GCC se aprovecha, y en lugar de dar una vuelta por altura llama a `memmove`, que pasa los 24 bytes seguidos. Si fueran textos habría que asignarlos de uno en uno, y los largos pedirían también su trozo.',
        ],
      },
      {
        titulo: 'En una asignación se leen antes de tocar nada',
        parrafos: [
          'La asignación de esta mitad [recibe la estela por valor](caso:asignar-con-una-de-verdad), y la copia se hace antes de que empiece. Si falta memoria, falla en ese momento, con `real` y `prueba` como estaban, y cuando la función se pone a trabajar ya solo le queda cambiar unas direcciones por otras, que es algo que no puede fallar.',
        ],
      },
    ],
  },

  'profunda/prueba': {
    apartados: [
      {
        parrafos: [
          'Recién hecha vale lo mismo que [`real`](profunda/real), tres alturas iguales y en el mismo orden, y aun así solo coincide uno de sus dos miembros. El 3 es el mismo, y en `y_` pone …2d0, que es donde están [las suyas](profunda/prueba/alturas).',
        ],
      },
      {
        titulo: 'Sus bytes son distintos, y es buena señal',
        parrafos: [
          'Si se comparan los 16 bytes de las dos con `memcmp`, sale que no son iguales. A la izquierda sale que sí, y allí es donde está el problema. Lo que vale una estela son sus alturas y no el sitio en el que se guardan, así que el `==` de una clase como esta hay que escribirlo, y tiene que ir a mirarlas. Con él, `prueba == real` se cumple nada más copiar.{guias C.61}',
        ],
      },
      {
        titulo: 'Ya se puede pasar por valor, y cuesta',
        parrafos: [
          'Una función que reciba una estela por valor tiene ahora la suya, la puede cambiar y al acabar devuelve solo lo que pidió. Las Core Guidelines dejan el paso por valor para lo que sea barato de copiar, dos o tres palabras de memoria, y para lo demás piden `const&`.{guias F.16} Una estela mide justo dos, y engaña, porque con ella se copian todas sus alturas.',
        ],
      },
      {
        titulo: 'Sin memoria no llega a nacer',
        parrafos: [
          'Su constructor copia primero el 3 y después pide el trozo. [Si `new` lanza una excepción](caso:sin-memoria-para-la-copia), se queda a la mitad, y a un objeto que no ha acabado de construirse no se le llama al destructor. Solo se destruyen las partes que ya estuvieran hechas,{cpp23 §14.3, párr. 3, p. 455} que aquí son un número y nada que devolver.',
        ],
      },
    ],
  },

  'profunda/prueba/alturas': {
    apartados: [
      {
        parrafos: [
          'El constructor de copia pide este trozo con `new double[3]`, y con él `prueba` tiene por fin algo que es solo suyo. Empieza en …2d0 y [el de `real`](profunda/real/alturas) en …2b0. De uno a otro hay 0x20, que son 32 bytes, los 24 de las alturas y 8 en los que glibc apunta cuánto mide el trozo.',
        ],
      },
      {
        titulo: 'Llega con lo que hubiera dejado otro',
        parrafos: [
          '`new double[3]` busca sitio y no escribe nada en él, así que hasta que se copian las alturas ahí puede haber cualquier cosa.{cpp23 §7.6.2.8, párr. 23, p. 140} Con `new double[3]{}` empezarían las tres en 0. En una copia no compensa, porque se escribirían para volver a escribirlas en la línea siguiente.',
        ],
      },
      {
        titulo: 'Una asignación podría ahorrárselo',
        parrafos: [
          'Si la estela que se va a cambiar ya tiene sitio para tres números, bastaría con escribir encima. `std::vector` lo hace en la biblioteca de GCC, y mientras los elementos le quepan no pide nada. [La asignación de aquí](caso:asignar-con-una-de-verdad) busca siempre un trozo nuevo y tira el viejo. A cambio son tres líneas que valen para cualquier tamaño y también para `real = real`.',
        ],
      },
      {
        titulo: 'Copiar una vacía también es pedir',
        parrafos: [
          'Para una estela sin alturas se piden [0 bytes](caso:una-vacia), pero `new` tiene que dar una dirección distinta de todas las que estén en uso,{cpp23 §6.7.5.5.2, párr. 2, p. 69} y para eso glibc gasta otros 32. Un `std::vector` vacío se lo ahorra guardando un puntero nulo.',
        ],
      },
    ],
  },

  'profunda/prueba/alturas/ultima': {
    apartados: [
      {
        parrafos: [
          'Está en …2e0, y la tercera altura de `real`, en …2c0. El 99 se escribe aquí y desde la otra estela no hay manera de verlo, que era lo que quería el programa del principio.',
        ],
      },
      {
        titulo: 'Para saber lo que vale `real` basta con leer sus líneas',
        parrafos: [
          'Desde que [cada una tiene sus alturas](caso:probar-con-una-de-verdad), lo que le pasa a una variable está escrito donde se la nombra. Al leer una función no hay que acordarse de quién se copió de quién, ni ir a buscar en otro archivo si alguien más tiene [la misma dirección](superficial/alturas/ultima).',
        ],
      },
      {
        titulo: 'Si nadie fuera a escribir, sobraría la copia',
        parrafos: [
          'El segundo trozo hace falta por este 99. Mientras las dos estelas solo se lean podrían estar mirando el mismo sin que se notara desde fuera, y por eso a una función que solo lee se le pasa [una referencia](caso:otro-nombre). Hubo cadenas de texto que apuraban la idea y compartían sus letras hasta que alguien cambiaba una.',
        ],
      },
    ],
  },
};
