/**
 * Lo que se lee de cada pieza. Todo lo que contesta un Lisp en los casos está en la página que se cita, y donde las fuentes
 * no dicen algo, aquí tampoco se dice.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  evolucion: '05-1993-steele-gabriel-hopl2-evolution-of-lisp',
  historia: '05-1979-mccarthy-hopl1-history-of-lisp',
  articulo: '05-1960-mccarthy-recursive-functions-symbolic-expressions',
  libro: '05-1990-steele-common-lisp-the-language-2ed-html',
  scheme: '05-2013-shinn-cowan-gleckler-r7rs-scheme-report',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  lisp: {
    apartados: [
      {
        parrafos: [
          'John McCarthy echó en falta un lenguaje para trabajar con listas en el verano de 1956, y hasta el otoño de 1958 no se empezó a hacer el programa.{historia pp. 2 y 7} El artículo que lo cuenta es de abril de 1960,{articulo p. 1} y a partir de ese año lo fueron teniendo otros.{evolucion p. 6}',
          'Son las cuatro fichas de su tira. Quien diga que LISP es de 1958 está mirando la cuadrada, y quien diga que es de 1960, la página.',
        ],
      },
      {
        titulo: 'Llevarlo a otra máquina era poco trabajo',
        parrafos: [
          'Casi todos los Lisp de aquellos años tenían un trozo pequeño escrito con las instrucciones de su ordenador, y lo demás estaba escrito en el propio Lisp.{evolucion p. 6} Al cambiar de ordenador se rehacía el trozo pequeño, y el resto ya estaba.',
          'Por eso en poco tiempo hubo muchos. En la PDP-1 coincidieron dos, el que hicieron en Stanford McCarthy y Steve Russell y el que hizo en 1963, en la empresa BBN, Peter Deutsch, que todavía iba al instituto.{evolucion p. 6}',
        ],
      },
      {
        titulo: 'Cinco años casi sin diferencias',
        parrafos: [
          'En 1965 todos seguían siendo iguales, o lo que cambiaba de uno a otro no tenía importancia.{evolucion p. 6} Y eso que cada grupo iba por su cuenta y trabajaba para los pocos investigadores que tenía al lado. El caso típico, según Steele y Gabriel, era «un laboratorio de inteligencia artificial con un mago de Lisp al fondo del pasillo».{evolucion p. 7}',
          'Si a ese mago se le ocurría cambiar algo, no tenía a quién pedir permiso. Con unos cuantos magos y diez años por delante [salieron lenguajes distintos](caso:separarse-y-juntarse).',
        ],
      },
      {
        titulo: 'Una pregunta que el artículo no contesta',
        parrafos: [
          'Al llamar a una función, los nombres que tiene escritos se emparejan con los datos que le llegan, el primero con el primero y así hasta que las dos listas se acaban a la vez.{articulo p. 14} Prueba a darle [dos datos a una que espera tres](caso:un-dato-de-menos). Queda un nombre suelto, esa situación no está en la regla, y cuando no se cumple ninguna de las condiciones escritas no hay valor.{articulo pp. 3 y 4}',
          'Un artículo se puede quedar ahí. Un programa no, porque algo tiene que hacer cuando se le llama así, y lo que hizo cada uno lo decidió quien lo escribía.',
        ],
      },
    ],
  },

  maclisp: {
    apartados: [
      {
        parrafos: [
          'Se usaba desde finales de los sesenta, y el primer manual que lo contaba de verdad entero es de abril de 1974.{evolucion pp. 7 y 11} Por eso en esta tira la ficha de usarlo va antes que la del texto, al contrario que en la de [LISP](lisp).',
          'Se hacía en el laboratorio de inteligencia artificial del MIT, y venía de otro Lisp que en 1964 había sido el primer programa escrito para la PDP-6.{evolucion p. 6}',
        ],
      },
      {
        titulo: 'La celda vuelve a caber en una palabra',
        parrafos: [
          'La PDP-6, y la PDP-10 que vino detrás, tenían palabras de 36 bits como la 704, pero sus direcciones eran de 18. Dos llenan la palabra sin que sobre un bit. Había además instrucciones que leían o escribían una mitad sola, y con ellas sacar el `CAR` o el `CDR` era muy rápido.{evolucion p. 6}',
        ],
      },
      {
        titulo: 'Tres datos son tres datos',
        parrafos: [
          'A una función de tres datos había que darle tres, ni uno más ni uno menos, y [con dos era un error](caso:un-dato-de-menos).{evolucion p. 18} Para quien programa es más incómodo, y a cambio el error sale en la línea donde está el olvido. En [Interlisp](interlisp) esa llamada seguía adelante y el problema aparecía después, si aparecía, en otra función que no tenía la culpa.',
        ],
      },
      {
        titulo: 'Compilar podía cambiar el resultado',
        parrafos: [
          'Pon una función que usa una `X` que no es suya. Como en casi todos los Lisp de entonces, el intérprete buscaba la de quien la hubiera llamado. El compilador daba por supuesto que las variables de cada función son solo de ella, así que las guardaba en un sitio [donde las demás no podían encontrarlas](caso:de-quien-es-la-x).{libro nodo 6}',
          'De modo que un programa que se había probado con el intérprete podía dejar de ir bien al compilarlo, sin que nadie hubiera tocado una letra. Para evitarlo había que avisar al compilador de qué variables se compartían.{evolucion p. 7}',
        ],
      },
      {
        titulo: 'El programa es lo que pone en el archivo',
        parrafos: [
          'En MacLisp, un programa se escribía con un editor de texto cualquiera y después se cargaba.{evolucion pp. 16 y 19} Las herramientas mejoraban por su lado y MacLisp se aprovechaba, aunque hasta que apareció Emacs hubo poco de lo que aprovecharse.{evolucion p. 19}',
          'Con [una palabra mal escrita](caso:una-errata) tocaba volver al archivo, buscarla, corregirla y cargarlo otra vez. En el otro Lisp grande de aquellos años no hacía falta.',
        ],
      },
    ],
  },

  interlisp: {
    apartados: [
      {
        parrafos: [
          '[Escribe `ESLE` donde iba `ELSE`](caso:una-errata) y el programa sigue. Interlisp ve que esa palabra no es el nombre de nada, la compara con las que conoce y pone la más parecida. Se le podía pedir que lo hiciera sin decir nada, que preguntara antes o que se limitara a avisar.{evolucion p. 15}',
          'Era el Lisp de la empresa BBN. En 1973 empezó a ocuparse de él también el centro de investigación de Xerox en Palo Alto, y entonces dejó de llamarse BBN Lisp.{evolucion p. 6}',
        ],
      },
      {
        titulo: 'Un 8 que era un paréntesis',
        parrafos: [
          'En un ejemplo de 1973, alguien quiere escribir el factorial, va muy deprisa y le sale `(IFFN=0 THENN 1 ESLE N*8FACTTORIALNN-1)`. Interlisp acababa sacando de ahí `(IF N=0 THEN 1 ELSE N*(FACTORIAL N-1))`. El 8 es un paréntesis de abrir al que le ha faltado la tecla de mayúsculas, porque en aquel teletipo estaban los dos en la misma tecla.{evolucion p. 16}',
          'Cuando se extendieron los teclados que llevan el paréntesis en la del 9, hubo que cambiar el corrector.{evolucion p. 16}',
        ],
      },
      {
        titulo: 'Se programaba sin salir de él',
        parrafos: [
          'Las funciones se escribían, se probaban y se cambiaban dentro de Interlisp, con un editor que en vez de mover letras movía listas. Lo que contaba era el programa que estaba en la memoria, y el archivo era su copia para cuando se apagara la máquina.{evolucion p. 16} Al corregir una errata se cambiaban los dos, así que no volvía a salir al día siguiente.',
        ],
      },
      {
        titulo: 'Cualquier número de datos vale',
        parrafos: [
          'Si a una función le llegan datos de más, se calculan y se tiran, y [los que le falten valen `NIL`](caso:un-dato-de-menos).{evolucion p. 18} Es cómodo cuando el último casi siempre es `NIL`, porque basta con no ponerlo. Lo malo es que olvidarse un dato y quitarlo adrede se escriben igual, y nadie puede avisar de lo primero.',
        ],
      },
      {
        titulo: 'El orden que tenía la función de 1960',
        parrafos: [
          'En el artículo, a la función que recorre una lista se le da primero la lista y después la función con la que la recorre.{articulo p. 21} Interlisp lo dejó como estaba, mientras que [MacLisp le dio la vuelta](caso:recorrer-una-lista).{evolucion p. 18}',
        ],
      },
      {
        titulo: 'Lo que costó cuidar tanto el entorno',
        parrafos: [
          'El corrector, el editor y lo demás se llevaron casi todo el trabajo, y el lenguaje de dentro apenas cambió. Steele y Gabriel creen que por eso Interlisp pesó tan poco cuando se hizo uno común.{evolucion p. 20} Xerox dejó el negocio y en 1989 se lo pasó a una empresa nueva, que duró tres años.{evolucion p. 53}',
        ],
      },
    ],
  },

  'maquinas-lisp': {
    apartados: [
      {
        parrafos: [
          'Con 18 bits se numeran 262 144 palabras, algo más de un megabyte, y en una PDP-10 un programa no podía pasar de ahí por mucha memoria que se comprara. A mediados de los setenta los de inteligencia artificial ya no cabían.{evolucion pp. 15 y 22}',
          'Con direcciones más largas ya no van dos en una palabra de 36 bits, y entonces hay que volver a pensar cómo se guarda casi todo.{evolucion p. 22} En 1974, Richard Greenblatt propuso en el laboratorio del MIT empezar de cero con un ordenador hecho para Lisp, uno por persona, que costara menos de 70 000 dólares.{evolucion p. 26} Siete años después los vendían dos empresas salidas de allí. Iba a ser una, pero quienes la montaban no se pusieron de acuerdo.{evolucion pp. 27 y 36}',
        ],
      },
      {
        titulo: 'Suma y comprueba a la vez',
        parrafos: [
          'En Lisp, un nombre puede tener dentro un número, una lista o un átomo, así que antes de sumar dos cosas hay que mirar que sean números. En un ordenador corriente son instrucciones de más en cada suma. Aquí lo comprueba un circuito mientras la suma ya va en marcha, y solo se pierde tiempo cuando no lo eran.{evolucion p. 26}',
        ],
      },
      {
        titulo: 'Quien escribe la función dice qué puede faltar',
        parrafos: [
          'Si delante del tercer nombre pone `&OPTIONAL`, [llamarla con dos datos vale](caso:un-dato-de-menos), y sin esa palabra tres son tres, como en [MacLisp](maclisp).{evolucion pp. 18 y 28} Se tiene la comodidad de Interlisp y el aviso de MacLisp, y para eso basta con haberlo dicho una vez, al escribir la función.',
        ],
      },
      {
        titulo: 'Llevarse la `X`, pero apuntándola',
        parrafos: [
          'Una función que se guarda para más tarde puede llevar consigo sus variables. En estas máquinas había que [decir cuáles, una por una](caso:de-quien-es-la-x),{evolucion p. 28} y la que se quedaba sin apuntar se buscaba después en quien la llamase, que es lo que se quería evitar.',
        ],
      },
      {
        titulo: 'Semanas con el recolector apagado',
        parrafos: [
          'Las máquinas Lisp tardaron años en tener un programa que recuperase las celdas abandonadas, y cuando lo tuvieron, quienes las usaban preferían apagarlo. El compilador y el editor se habían escrito procurando no gastar celdas, y había tanto sitio que se podía trabajar varios días, o semanas, antes de guardarlo todo en el disco y volver a arrancar.{evolucion p. 27}',
        ],
      },
      {
        titulo: 'Un manual con el título alrededor',
        parrafos: [
          'El manual es de noviembre de 1978, y las letras de la tapa eran tan grandes que daban la vuelta al libro. Visto de frente, en el libro ponía `CHINE NUAL`, y así lo llamaron.{evolucion pp. 15 y 109}',
        ],
      },
    ],
  },

  scheme: {
    apartados: [
      {
        parrafos: [
          'Se pensó y se hizo a la vez, y por eso su ficha cuadrada está encima de la redonda. En el otoño de 1975, Gerald Sussman y Guy Steele querían entender una teoría sobre objetos que se mandan mensajes, y programaron un Lisp de juguete para verla funcionar.{evolucion p. 33} El juguete se escribió en [MacLisp](maclisp), y a los pocos meses tenía un informe propio.{evolucion pp. 33 y 108}',
        ],
      },
      {
        titulo: 'La `X` que hay alrededor',
        parrafos: [
          'Como Sussman acababa de estudiar ALGOL, propuso que cada nombre se buscara donde la función está escrita.{evolucion p. 33} Una función guardada se lleva con ella esas variables sin que nadie tenga que apuntarlas, y [sale siempre el 1](caso:de-quien-es-la-x), la llame quien la llame.',
        ],
      },
      {
        titulo: 'Una construcción para cada cosa, y ninguna repetida',
        parrafos: [
          '«¿Para qué coger dos si basta con una?», dicen Steele y Gabriel al contar el informe de diciembre de 1975.{evolucion p. 34} Con tan poco dentro, era fácil montarlo encima de cualquier otro Lisp, y en unos años lo tenían en muchos sitios sin que hubiera un grupo encargado de repartirlo.{evolucion p. 35}',
          'Lo que el artículo de 1960 dejó sin contestar lo contesta el informe de 2013 en una línea. Una función escrita con tres nombres recibe [tres datos, ni más ni menos](caso:un-dato-de-menos).{scheme p. 13} Hasta la que recorre una lista perdió medio nombre, y se llama [`MAP`](caso:recorrer-una-lista).{scheme p. 51}',
        ],
      },
      {
        titulo: 'Un informe revisado siete veces',
        parrafos: [
          'El segundo informe se tituló «informe revisado», y era un guiño a ALGOL, que había tenido uno. Detrás vinieron el revisado revisado y los demás,{evolucion p. 34} hasta el de 2013, que para no repetir la palabra siete veces lleva un 7 pequeño encima.{scheme p. 1} Para saber si un programa está bien escrito en Scheme hay que decir antes con cuál de los informes se mira.',
        ],
      },
      {
        titulo: 'El único con una norma votada',
        parrafos: [
          'La norma del sello dorado es de 1990. Ese año, IEEE, una asociación de ingenieros que publica normas, aprobó un texto que dice qué es Scheme.{evolucion p. 103} En 1993 ninguno de los otros cinco tenía una norma votada, así que [si solo contaran las normas](caso:una-sola-fecha) este sería el más antiguo, y LISP no habría empezado.',
        ],
      },
    ],
  },

  'common-lisp': {
    apartados: [
      {
        parrafos: [
          'La página pálida con un interrogante es su norma. El comité que tenía que hacerla se propuso en diciembre de 1985, y en 1993, cuando Steele y Gabriel escribieron la historia de la que salen estas fechas, todavía no se había publicado.{evolucion pp. 54 y 56} Para entonces Common Lisp llevaba unos ocho años en uso.',
        ],
      },
      {
        titulo: 'Cuatro que venían del mismo sitio',
        parrafos: [
          'En 1981 había cuatro grupos haciendo un sucesor de [MacLisp](maclisp). Estaban el de las [máquinas Lisp](maquinas-lisp), el de Spice Lisp, para unos ordenadores personales de Carnegie Mellon, el de NIL, que era para el VAX, y el del S-1, un supercomputador.{libro nodo 6} Cada uno [tiraba hacia su máquina](caso:cuatro-direcciones), y quien les pagaba no quería pagar cuatro veces por lo mismo.{evolucion p. 36}',
        ],
      },
      {
        titulo: 'De dónde salió cada cosa',
        parrafos: [
          'Lo primero que apuntaron fue el ámbito léxico, que [Scheme](scheme) tenía desde 1975,{evolucion p. 37} y se exigió que, hasta donde se pudiera, el intérprete y el compilador [dieran lo mismo](caso:de-quien-es-la-x).{libro nodo 6} De las máquinas Lisp vino [poder decir qué datos pueden faltar](caso:un-dato-de-menos).{evolucion p. 37} En `MAPCAR` ganó [el orden de MacLisp](caso:recorrer-una-lista).{libro nodo 90}',
          'Cuando dos de los de antes no coincidían, y no había un buen motivo para otra cosa, estaba dicho a cuál parecerse. Primero, al de las máquinas Lisp, después a MacLisp y por último a Interlisp.{libro nodo 6}',
        ],
      },
      {
        titulo: 'El libro, y un programa gratis',
        parrafos: [
          'A principios de 1983 estaba decidido casi todo, y el libro salió al año siguiente.{evolucion p. 41} Un libro no se puede ejecutar, así que ayudó mucho que el grupo de Carnegie Mellon regalara su programa. Durante años, los fabricantes lo cogieron como punto de partida para tener uno en su ordenador.{evolucion p. 41}',
        ],
      },
      {
        titulo: 'Dos laboratorios con Lisp no se podían pasar un programa',
        parrafos: [
          'Antes de Common Lisp, que en dos sitios se usara Lisp no quería decir que lo de uno funcionase en el otro. El motivo se ve en cuanto se les pide lo mismo. Con [dos datos en vez de tres](caso:un-dato-de-menos), unos seguían y para otros era un error, y [una lista y una función](caso:recorrer-una-lista) las quería cada uno en su orden.',
        ],
      },
    ],
  },

  pensado: {
    apartados: [
      {
        parrafos: [
          'Es la ficha redonda, y dice cuándo alguien tuvo claro qué lenguaje quería, aunque todavía no hubiera nada que lo ejecutara. [De tres de los seis no se sabe](caso:una-sola-fecha), porque una idea no se publica el día en que se tiene. De LISP se sabe porque McCarthy lo contó más de veinte años después.{historia p. 2}',
        ],
      },
      {
        titulo: 'Lo que se intentó antes de hacer otro lenguaje',
        parrafos: [
          'Entre la redonda y la cuadrada de [LISP](lisp) hay dos años. En IBM, siguiendo el consejo de McCarthy, le añadieron listas a FORTRAN, y él, para un programa de ajedrez, le añadió una función que elegía entre dos valores según una condición. No le servía del todo, porque FORTRAN calcula los dos antes de entrar en la función, haga falta o no.{historia p. 5}',
          'En el verano de 1958 quiso hacer un programa que derivara fórmulas, y para eso una función tiene que poder llamarse a sí misma, cosa que en FORTRAN no se podía. No llegó a hacer el programa, y salió de allí sabiendo que necesitaba otro lenguaje.{historia p. 6}',
        ],
      },
      {
        titulo: 'En Common Lisp costó ponerse de acuerdo',
        parrafos: [
          'La barra que hay debajo de la ficha dice cuánto duró. En [Common Lisp](common-lisp) va de la reunión de abril de 1981 a principios de 1983, cuando estaba decidido casi todo.{evolucion pp. 36 y 41}',
          'Una de las cosas que se dejaron para el final fue `NIL`, que en los Lisp de antes era a la vez la lista vacía y un nombre como los demás. Symbolics, que vendía [máquinas Lisp](maquinas-lisp), contestó que en un lenguaje nuevo se lo habría pensado otra vez, pero que cambiarlo ahora costaba mucho más de lo que se ganaba, y amenazó con irse del grupo. Se quedó como estaba.{evolucion p. 40}',
        ],
      },
    ],
  },

  hecho: {
    apartados: [
      {
        parrafos: [
          'En el otoño de 1958, lo que hacían en el MIT era traducir a mano unas cuantas funciones a las instrucciones de la 704, para aprender cómo tendría que hacerlo un compilador.{historia p. 7} Con tan poca cosa ya cuenta la ficha cuadrada, que es de cuando se empieza a escribir el programa que va a ejecutar el lenguaje.',
        ],
      },
      {
        titulo: 'El primer programa deja el lenguaje fijado',
        parrafos: [
          'McCarthy no esperaba tener un intérprete, y cuando apareció, el lenguaje dejó de moverse. Lo que en el artículo se había decidido un poco a la ligera se quedó así, y años después reconocía que varias de esas cosas no habían sido un acierto. Una es que el mismo cero sirva de lista vacía y de «falso».{historia p. 10}',
        ],
      },
      {
        titulo: 'Hay cosas que solo se ven cuando funciona',
        parrafos: [
          'En el Lisp de juguete de [Sussman y Steele](scheme) había una palabra para crear funciones y otra para crear los objetos de la teoría. Cuando consiguieron que fuera bien, repasaron el programa y vieron que los trozos que se ocupaban de las dos eran idénticos, así que las dos cosas eran la misma.{evolucion pp. 33 y 34} En los artículos que habían leído no se notaba.',
        ],
      },
      {
        titulo: 'Contado así, faltan tres',
        parrafos: [
          'Solo tienen esta fecha LISP, las máquinas Lisp y Scheme. [Puestos en orden por ella](caso:una-sola-fecha), las máquinas van delante de Scheme, y si se mira cuándo se escribieron es al contrario. Common Lisp no aparece, porque lo que se hizo entre todos fue el texto. Programas hubo muchos y en muchos sitios, y las fuentes no dicen cuál fue el primero.',
        ],
      },
    ],
  },

  escrito: {
    apartados: [
      {
        parrafos: [
          'La página con la esquina cortada es la [única que tienen los seis](caso:una-sola-fecha), y es también la única fecha que se puede comprobar sin preguntar a nadie, porque el texto la lleva puesta.',
        ],
      },
      {
        titulo: 'Unos cuentan lo que hay y otros, lo que tiene que haber',
        parrafos: [
          'El manual de [MacLisp](maclisp) describe un programa que llevaba años funcionando, así que si los dos no coinciden lo que se corrige es el manual. El libro de [Common Lisp](common-lisp) salió cuando casi no había programas, y para que uno se pudiera llamar así tenía que hacer lo que pone en el libro.',
        ],
      },
      {
        titulo: 'Hacerse uno solo con leer',
        parrafos: [
          'En la universidad de Kioto, dos estudiantes, Yuasa y Hagiya, hicieron un Common Lisp sin formar parte del grupo que lo había diseñado. Lo que tenían era el libro. Entendieron mal algunos puntos, y aun así les salió muy fiel.{evolucion pp. 53 y 54}',
        ],
      },
      {
        titulo: 'Lo que no pone lo decide cualquiera',
        parrafos: [
          'En el artículo de 1960 no está qué pasa cuando [falta un dato](caso:un-dato-de-menos), y en 1981 había tres respuestas: `NIL`, un error, o lo que hubiera dicho quien escribió la función. Si está escrito ya no hay que adivinar nada, y el libro de Common Lisp le dedica un apartado entero.{libro nodo 64}',
        ],
      },
      {
        titulo: 'Un texto que se vota',
        parrafos: [
          'El sello dorado quiere decir que el texto lo ha aprobado una organización con un procedimiento, y que para cambiarlo hay que volver a pasar por él. De las ocho páginas que hay en las tiras lo lleva una, la de [Scheme](scheme) de 1990.',
        ],
      },
    ],
  },

  usado: {
    apartados: [
      {
        parrafos: [
          'Con [MacLisp](maclisp) se trabajó desde finales de los sesenta hasta principios de los ochenta,{evolucion p. 7} y por eso es el que tiene la barra más larga debajo de la ficha de seis lados, que es de cuando usan un lenguaje personas que no lo han hecho.',
        ],
      },
      {
        titulo: 'Ya no se puede cambiar gratis',
        parrafos: [
          'Pon que hay cien programas que recorren listas con `(MAPCAR L F)`, y que alguien piensa que quedaría mejor [con la función delante](caso:recorrer-una-lista). Al que lo hace le cuesta un rato. A los demás, abrir los cien programas y darle la vuelta a cada llamada, y en la que se les escape el Lisp nuevo cogerá la lista por la función.',
        ],
      },
      {
        titulo: 'Una docena de personas para dos cambios',
        parrafos: [
          'En 1974 se juntaron en el MIT los que hacían MacLisp y los que hacían Interlisp, con la idea de acercarse. MacLisp aceptó que el `CAR` y el `CDR` de `NIL` fueran `NIL`, y a cambio Interlisp se llevó las tablas con las que MacLisp decide qué significa cada carácter al leer.{evolucion p. 13} Lo de [los datos que faltan](caso:un-dato-de-menos) no tuvo arreglo.{evolucion p. 18}',
          'Steele y Gabriel creen que buena parte de la terquedad venía de lo justa que iba la PDP-10, con un megabyte y un millón de instrucciones por segundo.{evolucion p. 13}',
        ],
      },
      {
        titulo: 'Antes que el manual, o después',
        parrafos: [
          'El manual completo de MacLisp llegó cuando ya se llevaba unos cinco años trabajando con él.{evolucion pp. 11 y 13} Con [Common Lisp](common-lisp) fue al contrario, porque hasta 1985 o 1986 no se pudo conseguir uno con facilidad,{evolucion p. 45} y el libro ya llevaba uno o dos años en las librerías.',
        ],
      },
    ],
  },
};
