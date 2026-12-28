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
          'Lo que pedía Tony Hoare a un lenguaje en una charla de 1973: [sencillez](hoare/sencillez), [seguridad](hoare/seguridad), [traducción rápida](hoare/traduccion), [código eficiente](hoare/codigo) y [legibilidad](hoare/legibilidad).{hoare §13.3, p. 5}',
          'Cada una es una columna. Cuando un lenguaje la cuida, sube, y cuando la sacrifica por otra cosa, baja. En su tarjeta pone lo que ha ganado o lo que ha perdido en ese caso.',
        ],
      },
      {
        titulo: 'De dónde salen',
        parrafos: [
          'De lo que da trabajo al programar. Hay que explicarle el programa a quien lo lea después, y de ahí viene la legibilidad. Hay que encontrar los errores, y para eso pide seguridad y no tener que esperar al compilador. La sencillez va la primera porque sin ella no se consigue ninguna de las otras.{hoare pp. 3 y 4}',
        ],
      },
      {
        titulo: 'Cuatro que se llevan bien',
        parrafos: [
          'Hoare las pide juntas porque [se ayudan](caso:la-familia-de-hoare). Un lenguaje pequeño cabe en un compilador pequeño, que va deprisa, y si va deprisa puede mirar el programa entero cada vez.',
        ],
      },
      {
        titulo: 'Lo que no dijo',
        parrafos: [
          'Cuál gana si dos se llevan mal. Las barras son esos choques, y hay nueve. Cada una es algo que pasó en un lenguaje, y al tocar la frase que lo cuenta se ve qué sube y qué baja.',
          'Mirar una sola columna no sirve. El lenguaje más seguro del mundo sería uno que rechazara todos los programas.',
        ],
      },
    ],
  },

  'hoare/sencillez': {
    apartados: [
      {
        parrafos: [
          'Que quien usa el lenguaje se lo pueda aprender entero y recordarlo.{hoare p. 4} Es mucho pedir. No basta con que sea fácil empezar, ni con que cada uno se aprenda la parte que necesita.',
        ],
      },
      {
        titulo: 'Qué pasa con la parte que no te sabes',
        parrafos: [
          'Un día te equivocas al escribir, y lo que has puesto significa algo en esa parte. Con suerte el compilador protesta, y lo hace hablando de una cosa que no has oído nunca.{hoare p. 5} Sin suerte, compila y hace otra cosa.',
        ],
      },
      {
        titulo: 'Con quién choca',
        parrafos: [
          'Con que [todo se pueda combinar](despues/ortogonalidad). Quitar excepciones ayuda, porque son cosas que aprender. Luego hay quien rellena huecos que nadie echaba en falta, y [aparecen los enteros complejos](caso:los-enteros-complejos).',
          'Con que [pueda crecer](despues/crecer). Si el `+` es siempre el de los números, se lee y ya está. Si cada tipo trae el suyo, [hay que ir a mirarlo](caso:los-numeros-grandes).',
          'Y con [la sencillez por dentro](despues/por-dentro), que se llama casi igual. Una es para quien usa el lenguaje y la otra para quien lo hace. Una alarma [en mitad de una lectura](caso:la-senal-a-mitad) le complica la vida a uno de los dos, y alguien decide a cuál.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'No habría compilador pequeño ni rápido, según Hoare, y ni siquiera quien diseña el lenguaje podría saber qué consecuencias tiene lo que decide.{hoare p. 4} Por eso es la primera columna, y la [traducción](hoare/traduccion) está a su lado.',
        ],
      },
    ],
  },

  'hoare/seguridad': {
    apartados: [
      {
        parrafos: [
          'Que los errores se vean. Lo mejor es que los diga el compilador, antes de ejecutar nada. Los que no pueda, que salgan al ejecutar y sin costar mucho. Lo que Hoare no admite es un error que haga una cosa distinta en cada máquina, porque leyendo el programa no hay manera de entenderlo.{hoare p. 3}',
        ],
      },
      {
        titulo: 'Un error que no se ve',
        parrafos: [
          'Hay cuatro cajas y se pide la quinta. En C, [contesta 1234](caso:el-indice-de-mas), que es lo que había al lado, y el programa sigue como si nada. Cuando algo falle será en otra parte, y habrá que ir hacia atrás desde allí. Rust se para en esa línea.',
        ],
      },
      {
        titulo: 'Cuánto cuesta',
        parrafos: [
          'En un bucle que solo lee, comprobar cada índice sube de 2,5 a 7,1 instrucciones por elemento. En uno que va de cero al final, el compilador ve que no se puede salir y [no cuesta nada](caso:el-indice-de-mas).',
        ],
      },
      {
        titulo: 'Con quién choca',
        parrafos: [
          'Es la que más barras tiene, cuatro. Además de con [el código](hoare/codigo), choca con [crecer](despues/crecer), porque [el tamaño de un array en su tipo](caso:el-tamano-del-array) caza errores y estorba a quien escribe una biblioteca. Con [tener una salida](despues/salida), porque [quien reparte la memoria](caso:el-repartidor-de-memoria) necesita saltarse los tipos. Y con [la comodidad](despues/comodidad), porque [quitar las llaves](caso:la-sangria) ahorra teclas hasta que alguien mueve un trozo de sitio.',
        ],
      },
      {
        titulo: 'Quién la ayuda',
        parrafos: [
          'Un [compilador rápido](hoare/traduccion), porque deja [compilarlo todo junto](caso:compilar-por-trozos) y ver los dos lados de cada llamada. Y que [el código](hoare/codigo) vaya sobrado, porque lo que sobra se puede gastar en comprobar.{hoare p. 3}',
        ],
      },
    ],
  },

  'hoare/traduccion': {
    apartados: [
      {
        parrafos: [
          'Que compilar no haga esperar. Al principio se decía que daba igual, porque un programa se compila una vez y se ejecuta muchas. Luego se vio que muchas veces es al revés. Mientras se arregla, se compila, falla, se cambia una línea y se vuelve a compilar.{hoare p. 6}',
        ],
      },
      {
        titulo: 'Otra manera de no esperar',
        parrafos: [
          'Partir el programa en archivos y [compilar solo el que ha cambiado](caso:compilar-por-trozos). A Hoare no le gustaba. El compilador ve un archivo cada vez, y si una función se llama desde otro ya no puede comprobar que se le dé lo que pide.{hoare pp. 6 y 7} Modula-2 lo arregló guardando los tipos de lo que ofrece cada módulo en un archivo aparte, que el compilador sí lee.{modula §2.1, p. 6}',
        ],
      },
      {
        titulo: 'Con quién choca',
        parrafos: [
          'Con [el código eficiente](hoare/codigo). Para mejorar un programa hay que mirarlo muchas veces. LLVM, con `-O2`, [le da 105 pases](caso:el-compilador-que-optimiza).',
        ],
      },
      {
        titulo: 'De qué depende',
        parrafos: [
          'De que el lenguaje sea [sencillo](hoare/sencillez), y a veces de detalles de cómo se escribe. La máquina en la que se hizo B tenía tan poca memoria que no cabía el programa entero. Se cambió la manera de escribir algunas cosas para poder traducirlo sobre la marcha, y C lo heredó.{ritchie p. 3}',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Se compilaría menos veces y se cambiarían más cosas de golpe. Al fallar, habría que adivinar cuál de todas ha sido.',
        ],
      },
    ],
  },

  'hoare/codigo': {
    apartados: [
      {
        parrafos: [
          'Que el programa, ya traducido, no vaya lento por culpa del lenguaje. La medida de Hoare es lo que habría escrito a mano una persona que no sea tonta ni busque trucos.{hoare p. 9}',
        ],
      },
      {
        titulo: 'Cuánto se puede perder',
        parrafos: [
          'Un diez o un veinte por ciento le parece aceptable, y hasta un cuarenta. La mitad de la velocidad, o nueve décimas partes, no.{hoare p. 8} Las 7,1 instrucciones del [índice de más](caso:el-indice-de-mas) son casi el triple que las 2,5, aunque contar instrucciones no es lo mismo que medir tiempo. Un procesador hace varias a la vez.',
        ],
      },
      {
        titulo: '«Con las máquinas de ahora, da igual»',
        parrafos: [
          'Se decía ya en 1973. Hoare contesta que lo que se le pide a un ordenador crece más deprisa de lo que se abarata, y que una máquina rápida va más rápida si se aprovecha.{hoare p. 8}',
        ],
      },
      {
        titulo: 'Con quién choca',
        parrafos: [
          'Con [la seguridad](hoare/seguridad), que quiere comprobar cosas mientras el programa corre. Es [lo primero que eligió C](caso:lo-que-eligio-c). Y con [la traducción rápida](hoare/traduccion), si para conseguirlo hace falta un compilador que [le dé cien vueltas](caso:el-compilador-que-optimiza) al programa.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Lo pagaría la [legibilidad](hoare/legibilidad). Quien escribe acabaría retorciendo el programa para recuperar lo que el lenguaje le quita.{hoare p. 8}',
        ],
      },
    ],
  },

  'hoare/legibilidad': {
    apartados: [
      {
        parrafos: [
          'Que otra persona entienda el programa. A Hoare le importa muchísimo más que lo que cueste escribirlo.{hoare p. 3} Una línea se escribe una vez, y se lee al buscar un error, al cambiar lo de al lado y al explicársela a alguien.',
        ],
      },
      {
        titulo: 'Con quién choca',
        parrafos: [
          'Con [la comodidad](despues/comodidad). En C se asigna con `=` y se compara con `==`. Se escriben igual de deprisa y [se parecen demasiado](caso:un-signo-para-asignar).',
          'Wirth lo tiene en su lista de malas ideas por otra razón. En matemáticas, si `a = b` también `b = a`, y al asignar no. Con `:=` ya se ve que un lado cambia y el otro no.{wirth §4.1, p. 12}',
        ],
      },
      {
        titulo: 'Para quién',
        parrafos: [
          'La suma de los números del uno al cinco se escribe `+/⍳5` en APL.{iverson p. 4} Quien lo conoce lo lee de un vistazo, y quien no lo conoce no puede leerlo ni en voz alta. Un programa se lee bien o mal según quién lo lea, y por eso cada uno defiende el lenguaje que ya sabe.',
        ],
      },
      {
        titulo: 'Escribir menos no siempre estorba',
        parrafos: [
          'El `for` de C pone en una línea dónde empieza, hasta cuándo sigue y qué cambia en cada vuelta. Con un `while` se escribe más y hay que buscar las tres cosas en tres sitios.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'El programa funcionaría igual. Se notaría el día que hubiera que cambiarlo, porque para tocar algo hay que saber primero qué hace.',
        ],
      },
    ],
  },

  despues: {
    apartados: [
      {
        parrafos: [
          'Otras cinco cosas que se le pueden pedir a un lenguaje. No están entre [las de Hoare](hoare), y casi todas salieron de alguien que protestaba.',
        ],
      },
      {
        titulo: 'Quién pidió cada una',
        parrafos: [
          'Steele, que trabajaba en Java, quería que un lenguaje [pudiera crecer](despues/crecer). Kernighan echó en falta [una salida](despues/salida) después de meses escribiendo en Pascal. Gabriel dio con [la sencillez por dentro](despues/por-dentro) al preguntarse por qué UNIX y C estaban en todas partes y Lisp no.',
          'De [la comodidad](despues/comodidad) habla Pike para decir que Go renuncia a ella. Y de [la ortogonalidad](despues/ortogonalidad) habló Hoare, para avisar de que no hay que buscarla por sí misma.',
        ],
      },
      {
        titulo: 'Entre las diez',
        parrafos: [
          'No hay lenguaje que las tenga todas arriba. [C subió cuatro](caso:lo-que-eligio-c) y dejó caer la seguridad y la legibilidad. [Pascal](caso:lo-que-eligio-pascal) cuidó la seguridad y se quedó sin crecer y sin salida.',
          'Para que un juicio sobre un lenguaje sirva de algo tiene que decir qué sube, qué baja y a quién le viene bien.',
        ],
      },
      {
        titulo: 'Las que faltan',
        parrafos: [
          'Hay más. Que haya gente que ya lo sepa, que tenga buenas herramientas o que funcione en tu máquina también cuenta, y a veces es lo que decide. No están aquí porque no dependen de cómo esté hecho el lenguaje.',
        ],
      },
    ],
  },

  'despues/ortogonalidad': {
    apartados: [
      {
        parrafos: [
          'Que cualquier pieza se combine con cualquier otra y signifique siempre lo mismo. La palabra es de geometría. Ir hacia el norte y hacia el este son direcciones ortogonales porque moverse en una no te mueve en la otra.',
        ],
      },
      {
        titulo: 'El hueco que no se adivina',
        parrafos: [
          'En C, una función puede devolver una `struct` que lleve dentro tres enteros, y [no puede devolver un array de tres](caso:los-enteros-complejos). Nadie lo diría sin haberlo leído. Bajan las dos columnas, porque [la sencillez](hoare/sencillez) también pierde con cada excepción que hay que recordar.',
        ],
      },
      {
        titulo: 'El hueco que no hacía falta llenar',
        parrafos: [
          'Hay números enteros, hay reales y hay complejos hechos con reales. ¿Por qué no complejos hechos con enteros? Hoare lo puso como ejemplo de hasta dónde se puede llegar.{hoare p. 5} gcc los tiene. Alguien los ha tenido que escribir, probar y documentar, y ahí siguen por si alguien los usa.',
        ],
      },
      {
        titulo: 'Cómo distinguir uno de otro',
        parrafos: [
          'Prueba a escribir la combinación sin mirar el manual. Si a mucha gente se le ocurre y no funciona, es un hueco que molesta. Si hay que ponerse a pensar para qué serviría, estaba bien vacío.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Lo que vale en un sitio no valdría en otro, y habría que aprenderse el lenguaje caso por caso.',
        ],
      },
    ],
  },

  'despues/crecer': {
    apartados: [
      {
        parrafos: [
          'Que quien usa el lenguaje pueda añadir lo que le falte, y que se vea igual que lo de fábrica.{steele p. 7} Lo segundo es lo difícil.',
        ],
      },
      {
        titulo: 'Por qué hace falta',
        parrafos: [
          'Un lenguaje pequeño se queda corto, y uno grande tarda tanto en salir que nadie lo espera. Steele no quería hacer ninguno de los dos.{steele pp. 5 y 6} Si empieza pequeño y lo amplían los que lo usan, cada uno pone lo que necesita.',
        ],
      },
      {
        titulo: 'Que se vea igual',
        parrafos: [
          'En APL, lo de fábrica son signos y lo que añades tú son nombres, así que se nota siempre. En Lisp no se nota, y creció mucho más deprisa.{steele pp. 6 y 7} En Java, la misma cuenta es `x * y + 1` con los números de fábrica, y con los grandes [empieza por `x.multiply(y)`](caso:los-numeros-grandes).',
        ],
      },
      {
        titulo: 'Con quién choca',
        parrafos: [
          'Con [la sencillez](hoare/sencillez), si cada uno trae sus propios operadores. Y con [la seguridad](hoare/seguridad). En Pascal, [el tamaño de un array es parte de su tipo](caso:el-tamano-del-array), y una función que ordena diez números no ordena veinte. Para Kernighan es el mayor problema de Pascal.{kernighan §2.1}',
          'Rust guarda la cuenta junto a la dirección, y tiene las dos cosas.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Lo ampliaría cada grupo a su manera, cambiando el compilador. Es [lo que le pasó a Pascal](caso:lo-que-eligio-pascal), y un programa escrito para uno no servía en otro.{kernighan §6}',
        ],
      },
    ],
  },

  'despues/salida': {
    apartados: [
      {
        parrafos: [
          'Una manera de decirle al compilador que se aparte, que esta vez mandas tú. En C se pone un tipo entre paréntesis. [`(int *) p`](caso:el-repartidor-de-memoria) quiere decir que en la dirección `p` hay un entero, lo haya o no.',
        ],
      },
      {
        titulo: 'Para quién es',
        parrafos: [
          'Para quien escribe lo que hay debajo de los demás programas. El que reparte la memoria maneja trozos que todavía no son de ningún tipo, y se los da a quien pide enteros y a quien pide letras. En Pascal no se puede escribir, porque no hay forma de decir de qué tipo es lo que devuelve.{kernighan §2.6} Al que maneja un aparato le pasa algo parecido, porque sus registros están en una dirección fija.{wirth §4.8, p. 19}',
        ],
      },
      {
        titulo: 'Con quién choca',
        parrafos: [
          'Con [la seguridad](hoare/seguridad). Wirth puso salidas en Pascal, en Modula y en Oberon, y en 2005 las llamaba virus. En cuanto hay una la usa todo el mundo, también quien no la necesita, y más si el manual pide que no se use.{wirth §4.8, p. 19}',
        ],
      },
      {
        titulo: 'Una puerta con letrero',
        parrafos: [
          'Si tiene que haberla, que se vea. En Oberon hay que [importar `SYSTEM`](caso:el-repartidor-de-memoria), que sale escrito al principio del archivo.{wirth §4.8, p. 19} El compilador sigue sin poder responder de lo que pase ahí, pero quien busque un error raro ya sabe en qué archivos mirar.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'Habría que escribir esas partes en otro lenguaje y juntarlas después. Que es lo mismo que tener una salida, en otro archivo.',
        ],
      },
    ],
  },

  'despues/por-dentro': {
    apartados: [
      {
        parrafos: [
          'Que el compilador, o el sistema, sean fáciles de hacer. A quien los usa puede tocarle alguna rareza. Se parece a [la sencillez de Hoare](hoare/sencillez) en el nombre, y a menudo tiran cada una para su lado.',
        ],
      },
      {
        titulo: 'La conversación',
        parrafos: [
          'Gabriel cuenta una entre alguien del MIT y alguien de UNIX. Un programa está leyendo y [suena una alarma](caso:la-senal-a-mitad) de la que tiene que ocuparse. ¿Qué pasa con la lectura? En UNIX devuelve un error, y quien la quiera la repite. Al del MIT le parece mal, porque hacerlo es sencillo y usarlo se complica. El otro le dice que es justo lo que han elegido.{gabriel §2.1}',
        ],
      },
      {
        titulo: 'Qué se gana',
        parrafos: [
          'Llegar a todas partes. Lo que es fácil de hacer se lleva pronto a otra máquina, también a las malas, y la gente empieza a usarlo cuando hace la mitad de lo que haría falta. Luego hay muchos interesados en mejorarlo. Así ve Gabriel lo que les pasó a UNIX y a C.{gabriel §2.1}',
        ],
      },
      {
        titulo: 'Dónde va lo complicado',
        parrafos: [
          'A otro sitio. Alguien tiene que repetir esa lectura, y si no lo hace el sistema lo hacen todos los programas que leen. Python la repite por su cuenta, y entonces la complicación la llevan los que hicieron Python.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: ['Lo bien hecho tardaría en salir, y solo iría bien en las máquinas buenas.{gabriel §2.1}'],
      },
    ],
  },

  'despues/comodidad': {
    apartados: [
      {
        parrafos: [
          'Que se escriba con pocas letras. Se agradece en los programas cortos, que son los que uno hace cuando está probando un lenguaje.',
        ],
      },
      {
        titulo: 'Lo que cuesta una tecla',
        parrafos: [
          'C asigna con un signo donde ALGOL usaba dos. Si se cae uno de los dos de comparar, lo que queda [también es C](caso:un-signo-para-asignar), y el compilador lo traduce sin decir nada. La [legibilidad](hoare/legibilidad) lo nota, porque `=` y `==` se confunden al repasar.',
        ],
      },
      {
        titulo: 'Lo que cuesta quitar las llaves',
        parrafos: [
          'En Python, la sangría dice dónde acaba cada bloque. En Google metían trozos de Python dentro de otros archivos, y al mover la sangría de alrededor [cambiaba lo que hacían](caso:la-sangria) sin que se viera. Por eso Go lleva llaves. Pike lo dice así: mejor renunciar a la comodidad y ganar [seguridad](hoare/seguridad).{pike §4}',
        ],
      },
      {
        titulo: 'No todo lo cómodo se paga',
        parrafos: [
          'Java dejó el `=` y se quedó tan tranquilo, porque pide que una condición sea verdadera o falsa y [un número no le vale](caso:un-signo-para-asignar). La comodidad molesta cuando dos cosas distintas se escriben casi igual y las dos compilan.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'No dejaría de funcionar nada. Habría más que escribir, y también más que leer hasta encontrar lo que importa.',
        ],
      },
    ],
  },
};
