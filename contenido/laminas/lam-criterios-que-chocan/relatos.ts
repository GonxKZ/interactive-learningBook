/**
 * Lo que se lee de cada criterio. Lo que se mide está en `ejemplos/criterios-de-diseno-de-lenguajes`, y una prueba
 * compara los números con esos resultados.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  hoare: '05-1973-hoare-hints-on-programming-language-design',
  kernighan: '05-1981-kernighan-why-pascal-is-not-my-favorite-language',
  gabriel: '05-1991-gabriel-worse-is-better',
  steele: '05-1998-steele-growing-a-language',
  wirth: '05-2005-wirth-good-ideas-through-the-looking-glass',
  pike: '05-2012-pike-go-at-google-language-design',
  modula: '05-2007-wirth-hopl3-modula2-and-oberon',
  ritchie: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
  iverson: '05-1980-iverson-notation-as-a-tool-of-thought',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  hoare: {
    apartados: [
      {
        parrafos: [
          'En 1973 Tony Hoare dio una charla sobre cómo hacer buenos lenguajes, y la resumió en cinco cosas que hay que pedirles: [sencillez](hoare/sencillez), [seguridad](hoare/seguridad), [traducción rápida](hoare/traduccion), [código eficiente](hoare/codigo) y [legibilidad](hoare/legibilidad).{hoare §13.3, p. 5}',
          'Cada una es una columna del dibujo. Sube cuando un lenguaje la cuida y baja cuando la sacrifica por otra cosa, y en su tarjeta pone qué ha ganado o qué ha perdido en ese caso.',
        ],
      },
      {
        titulo: 'Todas vienen de lo que da trabajo al programar',
        parrafos: [
          'Hay que explicarle el programa a quien lo lea después, y de ahí sale la legibilidad. Hay que encontrar los errores, y para eso hacen falta la seguridad y no tener que esperar al compilador. Y la sencillez va la primera porque sin ella, según él, no se consigue ninguna de las otras.{hoare pp. 3 y 4}',
        ],
      },
      {
        titulo: 'Una familia bien avenida',
        parrafos: [
          'Cuatro de las cinco [se ayudan unas a otras](caso:la-familia-de-hoare). Un lenguaje pequeño cabe en un compilador pequeño, que va deprisa, y uno que va deprisa puede mirar el programa entero cada vez y encontrar más errores. Y si el programa ya traducido va sobrado, se puede gastar una parte en seguir comprobando mientras corre.',
        ],
      },
      {
        titulo: 'Nueve choques',
        parrafos: [
          'Lo que Hoare no dice es cuál gana cuando dos se estorban, y es lo que tiene que decidir quien hace un lenguaje. Las barras del dibujo son esos choques. Cada una cuenta algo que pasó de verdad, y al tocar la frase que lo cuenta se ve qué sube y qué baja.',
          'Fijarse en una sola columna no lleva a ninguna parte, porque el lenguaje más seguro del mundo sería uno que rechazara todos los programas.',
        ],
      },
    ],
  },

  'hoare/sencillez': {
    apartados: [
      {
        parrafos: [
          'Hoare pide que quien usa el lenguaje se lo pueda aprender entero y recordarlo.{hoare p. 4} No basta con que sea fácil empezar, ni con que cada uno se aprenda la parte que necesita y se olvide del resto.',
        ],
      },
      {
        titulo: 'La parte que no te sabes',
        parrafos: [
          'Un día te equivocas al escribir, y resulta que lo que has puesto significa algo en esa parte. Con suerte el compilador protesta, aunque lo hace hablando de una cosa que no has oído nunca. Sin suerte compila, y el programa hace algo que no hay manera de entender.{hoare p. 5}',
        ],
      },
      {
        titulo: 'Por dónde se pierde',
        parrafos: [
          'Un lenguaje deja de ser sencillo por tres sitios. El primero es querer que [todo se pueda combinar](despues/ortogonalidad) con todo. Empieza bien, porque cada excepción que se quita es una cosa menos que aprender, y acaba con alguien rellenando huecos que nadie echaba en falta, como [los enteros complejos](caso:los-enteros-complejos).',
          'El segundo es dejar que [el lenguaje crezca](despues/crecer), porque mientras el `+` sea siempre el de los números se lee y ya está, pero si cada tipo puede traer el suyo [hay que ir a mirarlo](caso:los-numeros-grandes).',
          'Y el tercero se llama casi igual, [la sencillez por dentro](despues/por-dentro). Una es para quien usa el lenguaje y la otra para quien lo hace, así que cuando suena una alarma [en mitad de una lectura](caso:la-senal-a-mitad) se le complica la vida a uno de los dos, y alguien decide a cuál.',
        ],
      },
      {
        titulo: 'Por qué es la primera columna',
        parrafos: [
          'Sin sencillez no habría compilador pequeño ni rápido, y ni siquiera quien diseña el lenguaje podría saber qué consecuencias tiene lo que decide.{hoare p. 4} Las demás dependen de ella, empezando por la [traducción](hoare/traduccion), que está a su lado.',
        ],
      },
    ],
  },

  'hoare/seguridad': {
    apartados: [
      {
        parrafos: [
          'Un lenguaje es seguro, para Hoare, cuando los errores se ven. Lo mejor es que los diga el compilador antes de ejecutar nada, y los que se le escapen tienen que poder descubrirse al ejecutar sin que salga caro. Lo que no admite es un error que haga una cosa distinta en cada máquina, porque ese no se entiende por mucho que se lea el programa.{hoare p. 3}',
        ],
      },
      {
        titulo: 'La quinta caja de cuatro',
        parrafos: [
          'Pedirla es un error, y en C la respuesta es [1234](caso:el-indice-de-mas), que es lo que había al lado en la memoria. El programa sigue como si nada, así que cuando algo falle será en otra parte, y habrá que ir hacia atrás desde allí hasta dar con esta línea, que es donde Rust se habría parado.',
        ],
      },
      {
        titulo: 'Lo que cuesta mirar el índice',
        parrafos: [
          'En un bucle que solo lee, comprobarlo cada vez sube de 2,5 a 7,1 instrucciones por elemento. No siempre se paga, porque si el bucle va de cero al final el compilador ve que no se puede salir y [quita él la comprobación](caso:el-indice-de-mas).',
          'También hay quien deja las comprobaciones puestas mientras prueba el programa y las quita al entregarlo. A Hoare le recordaba a un aficionado a la vela que se pone el chaleco salvavidas para entrenar en tierra y se lo quita al salir al mar.{hoare p. 6}',
        ],
      },
      {
        titulo: 'A quién le estorba',
        parrafos: [
          'La seguridad es la columna con más barras, cuatro. Una va al [código](hoare/codigo), y es la que se acaba de contar. Otra va a [crecer](despues/crecer), porque llevar [el tamaño de un array en su tipo](caso:el-tamano-del-array) caza errores y a la vez no deja escribir una biblioteca.',
          'Las otras dos salen de querer saltársela. [Quien reparte la memoria](caso:el-repartidor-de-memoria) necesita [una salida](despues/salida), porque trabaja con trozos que todavía no son de ningún tipo. Y a quien le gusta [la comodidad](despues/comodidad) le sobran las llaves, hasta que alguien mueve un trozo de sitio y [el programa hace otra cosa](caso:la-sangria).',
        ],
      },
      {
        titulo: 'Quién le echa una mano',
        parrafos: [
          'La ayudan dos de su misma fila. Un [compilador rápido](hoare/traduccion) permite [compilarlo todo junto](caso:compilar-por-trozos) y ver los dos lados de cada llamada, y cuando el [código](hoare/codigo) va sobrado, lo que sobra se puede gastar en comprobar.{hoare p. 3}',
        ],
      },
    ],
  },

  'hoare/traduccion': {
    apartados: [
      {
        parrafos: [
          'Al principio se decía que daba igual lo que tardara el compilador, porque un programa se compila una vez y se ejecuta muchas. Luego se vio que a menudo es al revés. Mientras se arregla, el programa se compila, falla, se cambia una línea y se vuelve a compilar, y en cada una de esas vueltas hay alguien esperando.{hoare p. 6}',
        ],
      },
      {
        titulo: 'Compilar solo el archivo que ha cambiado',
        parrafos: [
          'Hay otra manera de no esperar, que es traducir solo lo que se ha tocado, y a Hoare no le gustaba. [Con el programa partido](caso:compilar-por-trozos) el compilador ve un archivo cada vez, así que si una función se llama desde otro ya no puede comprobar que se le dé lo que pide.{hoare pp. 6 y 7} Modula-2 lo arregló guardando en un archivo aparte los tipos de lo que ofrece cada módulo, para que el compilador los lea al traducir a quien lo usa.{modula §2.1, p. 6}',
        ],
      },
      {
        titulo: 'Mejorar un programa lleva tiempo',
        parrafos: [
          'Para que salga [código eficiente](hoare/codigo) hay que mirar el programa muchas veces. LLVM con `-O2` [le da 105 pases](caso:el-compilador-que-optimiza), uno detrás de otro, y quien ha pedido compilar los espera todos.',
        ],
      },
      {
        titulo: 'La máquina en la que se hizo B',
        parrafos: [
          'Que se pueda traducir deprisa depende de que el lenguaje sea [sencillo](hoare/sencillez), y a veces también de cómo se escriban algunas cosas. El lenguaje B, del que salió C, viene de otro que se llamaba BCPL. En BCPL una función podía usar otra que estaba más abajo, y para traducirla había que tener el programa entero en la memoria. En la máquina en la que se hizo B no cabía, así que allí las funciones se declaran de otra manera y se van traduciendo según se leen. C lo heredó.{ritchie p. 3}',
        ],
      },
      {
        titulo: 'Con un compilador lento se trabaja de otra manera',
        parrafos: [
          'Se compila menos veces y se cambian más cosas de golpe, y cuando falla hay que adivinar cuál de todas ha sido.',
        ],
      },
    ],
  },

  'hoare/codigo': {
    apartados: [
      {
        parrafos: [
          'El programa, ya traducido, no puede ir lento por culpa del lenguaje. La medida de Hoare es lo que habría escrito a mano una persona que no sea tonta ni busque trucos.{hoare p. 9}',
        ],
      },
      {
        titulo: 'Hasta dónde se puede perder',
        parrafos: [
          'Un diez o un veinte por ciento le parece aceptable, y hasta un cuarenta. La mitad de la velocidad, o nueve décimas partes, no.{hoare p. 8} Con esa vara, las 7,1 instrucciones del [índice de más](caso:el-indice-de-mas) son demasiadas, casi el triple que las 2,5, aunque contar instrucciones no es lo mismo que medir tiempo, porque un procesador hace varias a la vez.',
        ],
      },
      {
        titulo: '«Con las máquinas de ahora, da igual»',
        parrafos: [
          'Se decía ya en 1973. Hoare contesta que lo que se le pide a un ordenador crece más deprisa de lo que se abarata, y que una máquina rápida va más rápida si se aprovecha.{hoare p. 8}',
        ],
      },
      {
        titulo: 'Lo primero que eligió C',
        parrafos: [
          'En C los índices [no se comprueban](caso:lo-que-eligio-c), y ahí el código eficiente choca con [la seguridad](hoare/seguridad), que quiere mirar cosas mientras el programa corre. Con [la traducción rápida](hoare/traduccion) se estorba si, para conseguir buen código, hace falta un compilador que [le dé cien vueltas](caso:el-compilador-que-optimiza) al programa.',
        ],
      },
      {
        titulo: 'Quién lo paga si no se cuida',
        parrafos: [
          'Si el lenguaje es lento, acaba perdiendo la [legibilidad](hoare/legibilidad), porque quien escribe retuerce el programa para recuperar lo que le han quitado.{hoare p. 8}',
        ],
      },
    ],
  },

  'hoare/legibilidad': {
    apartados: [
      {
        parrafos: [
          'Que otra persona entienda el programa le importa a Hoare muchísimo más que lo que cueste escribirlo.{hoare p. 3} Una línea se escribe una vez, y después se lee al buscar un error, al cambiar lo de al lado y al explicársela a alguien.',
        ],
      },
      {
        titulo: 'Dos signos que se parecen demasiado',
        parrafos: [
          'En C se asigna con `=` y se compara con `==`. Es [cómodo](despues/comodidad), porque los dos se escriben deprisa, y al repasar el programa [cuesta ver cuál es cuál](caso:un-signo-para-asignar).',
          'Wirth lo tiene en su lista de malas ideas por otra razón. En matemáticas, si `a = b` también `b = a`, y al asignar no, porque un lado cambia y el otro se queda como estaba. Con el `:=` de ALGOL eso se ve.{wirth §4.1, p. 12}',
        ],
      },
      {
        titulo: 'Depende de quién lea',
        parrafos: [
          'La suma de los números del uno al cinco se escribe `+/⍳5` en APL.{iverson p. 4} Quien lo conoce lo lee de un vistazo, y quien no lo conoce no puede leerlo ni en voz alta. Por eso, cuando se discute qué lenguaje se lee mejor, cada uno defiende el que ya sabe.',
        ],
      },
      {
        titulo: 'Lo que el `for` tiene de bueno',
        parrafos: [
          'Escribir menos no siempre estorba. El `for` de C pone juntos dónde se empieza, hasta cuándo se sigue y qué cambia en cada vuelta, mientras que con un `while` se escribe más y hay que buscar esas tres cosas en tres sitios.',
        ],
      },
      {
        titulo: 'El día que hay que cambiarlo',
        parrafos: [
          'Un programa que no hay quien lea funciona igual de bien que uno claro. La diferencia se nota al tocarlo, porque para cambiar algo hay que saber primero qué hace.',
        ],
      },
    ],
  },

  despues: {
    apartados: [
      {
        parrafos: [
          'Estas otras cinco cosas no están entre [las de Hoare](hoare). Casi todas salieron de alguien que protestaba por el lenguaje que le había tocado.',
        ],
      },
      {
        titulo: 'Quién echó en falta cada una',
        parrafos: [
          'Steele trabajaba en Java y quería que un lenguaje [pudiera crecer](despues/crecer). Kernighan pidió [una salida](despues/salida) después de intentar pasar a Pascal los programas de un libro suyo.{kernighan §1} Gabriel dio con [la sencillez por dentro](despues/por-dentro) al preguntarse por qué UNIX y C estaban en todas partes y Lisp no.',
          'Las otras dos las nombró gente que desconfiaba de ellas. Pike habla de [la comodidad](despues/comodidad) para decir que Go renuncia a ella, y Hoare de [la ortogonalidad](despues/ortogonalidad) para avisar de que no hay que buscarla por sí misma.',
        ],
      },
      {
        titulo: 'Ningún lenguaje las tiene todas arriba',
        parrafos: [
          '[C subió cuatro](caso:lo-que-eligio-c) y dejó caer la seguridad y la legibilidad. [Pascal](caso:lo-que-eligio-pascal) cuidó la seguridad y se quedó sin crecer y sin salida. Decir que un lenguaje es bueno o malo no significa gran cosa mientras no se diga qué sube, qué baja y a quién le viene bien.',
        ],
      },
      {
        titulo: 'Algunas que no salen en el dibujo',
        parrafos: [
          'Que haya gente que ya lo sepa, que tenga buenas herramientas o que funcione en tu máquina también cuenta, y a veces es lo que decide. No están aquí porque no dependen de cómo esté hecho el lenguaje.',
        ],
      },
    ],
  },

  'despues/ortogonalidad': {
    apartados: [
      {
        parrafos: [
          'La palabra viene de la geometría. Ir hacia el norte y hacia el este son direcciones ortogonales porque moverse en una no te mueve en la otra. En un lenguaje quiere decir que cualquier pieza se puede combinar con cualquier otra, y que significa siempre lo mismo.',
        ],
      },
      {
        titulo: 'Un hueco que no se adivina',
        parrafos: [
          'En C una función puede devolver una `struct` que lleve dentro tres enteros, y [no puede devolver un array de tres](caso:los-enteros-complejos). Nadie lo diría sin haberlo leído, y como es una excepción más que hay que recordar, con ella baja también [la sencillez](hoare/sencillez).',
        ],
      },
      {
        titulo: 'Un hueco que no hacía falta llenar',
        parrafos: [
          'Si hay números enteros, hay reales y hay complejos hechos con reales, ¿por qué no complejos hechos con enteros? Hoare lo puso como ejemplo de hasta dónde se puede llegar por este camino.{hoare p. 5} gcc los tiene. Alguien ha tenido que escribirlos, probarlos y documentarlos, y ahí siguen por si alguien los usa.',
        ],
      },
      {
        titulo: 'Escribirlo sin mirar el manual',
        parrafos: [
          'Para distinguir un hueco de otro sirve preguntarse cuánta gente escribiría esa combinación sin haber leído nada. Si a muchos se les ocurre y no funciona, el hueco molesta. Si hay que ponerse a pensar para qué serviría, estaba bien vacío.',
        ],
      },
      {
        titulo: 'Un lenguaje que hay que aprenderse caso por caso',
        parrafos: [
          'Cuando nadie se preocupa de la ortogonalidad, lo que vale en un sitio deja de valer en el de al lado y no hay ninguna regla de la que tirar.',
        ],
      },
    ],
  },

  'despues/crecer': {
    apartados: [
      {
        parrafos: [
          'Guy Steele lo contó en 1998 con una charla en la que solo se permitía palabras de una sílaba. Para usar cualquier otra tenía que definirla antes, y así, además de explicar qué es un lenguaje que crece, hacía crecer uno delante del público.{steele p. 3}',
          'Lo que pedía es que quien usa el lenguaje pueda añadir lo que le falte, y que se vea igual que lo de fábrica.{steele p. 7} Lo segundo es lo difícil.',
        ],
      },
      {
        titulo: 'Ni pequeño ni grande',
        parrafos: [
          'Un lenguaje pequeño se queda corto y uno grande tarda tanto en salir que nadie lo espera, así que Steele no quería hacer ninguno de los dos.{steele pp. 5 y 6} Si empieza pequeño y lo amplían los que lo usan, cada uno pone lo que necesita.',
        ],
      },
      {
        titulo: 'Que no se note la costura',
        parrafos: [
          'En APL lo de fábrica son signos y lo que añades tú son nombres, de modo que se nota siempre. En Lisp no se nota, y creció mucho más deprisa.{steele pp. 6 y 7} Java se queda en medio, porque la misma cuenta es `x * y + 1` con los números de fábrica y con los grandes [empieza por `x.multiply(y)`](caso:los-numeros-grandes).',
        ],
      },
      {
        titulo: 'Diez números, y no veinte',
        parrafos: [
          'En Pascal [el tamaño de un array es parte de su tipo](caso:el-tamano-del-array), y una función que ordena diez números no ordena veinte. Eso lo hace [la seguridad](hoare/seguridad), que así caza errores, pero nadie puede escribir la función una vez y dársela a los demás. Para Kernighan es el mayor problema de Pascal.{kernighan §2.1}',
          'No siempre hay que elegir. Rust guarda la cuenta junto a la dirección, y tiene las dos cosas.',
        ],
      },
      {
        titulo: 'Un Pascal distinto en cada sitio',
        parrafos: [
          'Como desde fuera no se le podía añadir nada, cada grupo [lo amplió a su manera](caso:lo-que-eligio-pascal), cambiando el compilador, y un programa escrito para uno no servía en otro.{kernighan §6}',
        ],
      },
    ],
  },

  'despues/salida': {
    apartados: [
      {
        parrafos: [
          'Hay veces en que quien programa sabe algo que el compilador no puede saber, y necesita decirle que se aparte. En C se hace poniendo un tipo entre paréntesis. [`(int *) p`](caso:el-repartidor-de-memoria) quiere decir que en la dirección `p` hay un entero, lo haya o no.',
        ],
      },
      {
        titulo: 'Quién la necesita de verdad',
        parrafos: [
          'Las salidas hacen falta para escribir lo que hay debajo de los demás programas. El que reparte la memoria maneja trozos que todavía no son de ningún tipo, y se los da igual a quien pide enteros que a quien pide letras. En Pascal no se puede escribir, porque no hay forma de decir de qué tipo es lo que devuelve.{kernighan §2.6} Al que maneja un aparato le pasa algo parecido, porque los registros del aparato están en una dirección fija.{wirth §4.8, p. 19}',
        ],
      },
      {
        titulo: 'Wirth las llamaba virus',
        parrafos: [
          'Puso una en Pascal, otra en Modula y otra en Oberon, y en 2005 lo contaba con cierto apuro. En cuanto hay una salida la usa todo el mundo, también quien no la necesita, y más todavía si el manual pide que no se use.{wirth §4.8, p. 19} Lo paga [la seguridad](hoare/seguridad), porque de lo que pase detrás el compilador ya no puede responder.',
        ],
      },
      {
        titulo: 'Una puerta con letrero',
        parrafos: [
          'Si tiene que haberla, que se vea. En Oberon hay que [importar `SYSTEM`](caso:el-repartidor-de-memoria), que sale escrito al principio del archivo.{wirth §4.8, p. 19} Lo que haya detrás sigue sin comprobarlo nadie, pero quien busque un error raro ya sabe en qué archivos mirar.',
        ],
      },
      {
        titulo: 'Un lenguaje sin ninguna',
        parrafos: [
          'Las partes de abajo habría que escribirlas en otro lenguaje y juntarlas después, que es lo mismo que tener una salida, solo que en otro archivo.',
        ],
      },
    ],
  },

  'despues/por-dentro': {
    apartados: [
      {
        parrafos: [
          'Quien hace un compilador o un sistema agradece que sea sencillo de hacer, aunque a quien lo use le toque alguna rareza. Se parece a [la sencillez de Hoare](hoare/sencillez) en el nombre, y a menudo tiran cada una para su lado.',
        ],
      },
      {
        titulo: 'La conversación que cuenta Gabriel',
        parrafos: [
          'Hablan alguien del MIT y alguien de UNIX. Un programa está leyendo y [suena una alarma](caso:la-senal-a-mitad) de la que tiene que ocuparse. ¿Qué pasa con la lectura? En UNIX devuelve un error, y quien la quiera la repite. Al del MIT le parece mal, porque hacerlo así es sencillo y usarlo se complica, y el otro le contesta que eso es justo lo que han elegido.{gabriel §2.1}',
        ],
      },
      {
        titulo: 'Lo fácil de hacer llega antes',
        parrafos: [
          'Un sistema que es sencillo por dentro se lleva pronto a otra máquina, también a las malas, y la gente empieza a usarlo cuando hace la mitad de lo que haría falta. Para entonces ya hay muchos interesados en mejorarlo. Así explica Gabriel que UNIX y C acabaran en todas partes, mientras que lo bien hecho tardaba en salir y solo iba bien en las máquinas buenas.{gabriel §2.1}',
        ],
      },
      {
        titulo: 'Lo complicado se va a otro sitio',
        parrafos: [
          'Alguien tiene que repetir esa lectura, y si no lo hace el sistema lo hacen todos los programas que leen. Python la repite por su cuenta, así que ahí la complicación se la han quedado los que hicieron Python.',
        ],
      },
    ],
  },

  'despues/comodidad': {
    apartados: [
      {
        parrafos: [
          'Escribir con pocas letras se agradece sobre todo en los programas cortos, que son los que uno hace cuando está probando un lenguaje. Lo que cuesta se nota más tarde, cuando el programa ha crecido y lo toca más gente.{pike §4}',
        ],
      },
      {
        titulo: 'Un signo menos que teclear',
        parrafos: [
          'C asigna con un signo donde ALGOL usaba dos. El problema viene al comparar, que se escribe con dos iguales. Si se cae uno, lo que queda [también es C](caso:un-signo-para-asignar) y el compilador lo traduce, y quien repasa el programa puede no verlo, porque `=` y `==` [se confunden](hoare/legibilidad).',
        ],
      },
      {
        titulo: 'Las llaves de Go',
        parrafos: [
          'En Python la sangría dice dónde acaba cada bloque. En Google metían trozos de Python dentro de otros archivos, y al mover la sangría de alrededor [cambiaba lo que hacían](caso:la-sangria) sin que se viera. Por eso Go lleva llaves, y Pike lo explica diciendo que es mejor renunciar a la comodidad y ganar [seguridad](hoare/seguridad).{pike §4}',
        ],
      },
      {
        titulo: 'No todo lo cómodo se paga',
        parrafos: [
          'Java dejó el `=` y se quedó tan tranquilo, porque pide que una condición sea verdadera o falsa y [un número no le vale](caso:un-signo-para-asignar). La comodidad molesta cuando dos cosas distintas se escriben casi igual y las dos compilan.',
        ],
      },
      {
        titulo: 'Decirlo todo también estorba',
        parrafos: [
          'Un lenguaje que obligara a escribir cada detalle funcionaría igual, pero habría más que teclear y más que leer hasta encontrar lo que importa.',
        ],
      },
    ],
  },
};
