/**
 * Lo que se lee de cada pieza. Los casos están pasados uno por uno en `limites-del-recolector/limpiador`, y los números que no
 * se hacen aquí mismo salen de `blandas`, `fases`, `vieja` y `turno`, que están en la misma carpeta.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  ref: '09-2026-java-lang-ref-package-javadoc',
  hotspot: '09-2026-hotspot-gc-tuning-guide-se25',
  jep421: '09-2022-jep-421-deprecate-finalization',
  shipilev: '09-2020-shipilev-quark-08-local-var-reachability',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  flechas: {
    apartados: [
      {
        parrafos: [
          'Hay una foto y cuatro referencias que llevan a ella. Las cuatro saben cuál es, pero no la sujetan igual, y de eso depende que [el recolector](recolector) se la pueda llevar.',
        ],
      },
      {
        titulo: 'Un cable, una goma, un hilo y unos puntos',
        parrafos: [
          'La [fuerte](fuerte) es una variable corriente y va dibujada como un cable, que no cede, y la [blanda](blanda) es una goma, que aguanta mientras en [el montón](memoria) sobre sitio. La [débil](debil) es un hilo de coser, atado a la foto pero sin fuerza para sostenerla, y la [fantasma](fantasma) la señala desde lejos y no llega a tocarla.',
          'En las fichas pone lo que se recibe al pedir la foto por cada sitio, que en las tres últimas se hace con el método `get()`. Donde dice `null` es que por ahí ya no se llega.',
        ],
      },
      {
        titulo: 'Antes solo había cables',
        parrafos: [
          'En las primeras versiones de Java todas las referencias eran como la fuerte, y las otras tres llegaron con la 1.2.{ref «Since»} Un visor que quisiera tener a mano las fotos ya leídas, por si se las volvían a pedir, tenía que elegir entre guardarlas para siempre y leerlas del disco cada vez. Tampoco había manera de apuntar algo sobre un objeto de otra parte del programa sin impedir, solo con eso, que se fuera.',
        ],
      },
      {
        titulo: 'De cada camino cuenta lo más flojo',
        parrafos: [
          'A un objeto se puede llegar por varios sitios. Cada camino vale lo que su flecha más floja, y al objeto se le trata según el mejor que tenga.{ref «Reachability»} Con diez hilos y un cable, la foto no se mueve. [Con una goma que sujeta un álbum](caso:un-album) y un cable que va del álbum a la foto, la foto dura lo que dure la goma, aunque su cable esté entero.',
        ],
      },
      {
        titulo: 'Lo que ocupan ellas',
        parrafos: [
          'Una referencia fuerte son los 4 bytes de la variable en la que está. Las otras tres son objetos de la biblioteca de Java y hay que crearlos, a 32 bytes la débil y la fantasma y a 40 la blanda. Al lado de una foto de un megabyte no se nota, pero un programa que apunte un millón de cosas pequeñas con referencias débiles gasta 32 MB solo en ellas.',
        ],
      },
      {
        titulo: 'Qué pregunta la lámina',
        parrafos: [
          'Si se corta el cable, cuándo se va la foto con cada una de las otras. [Se pueden ver soltándose una detrás de otra](caso:de-mas-a-menos), y para entender por qué lo hacen en ese orden hay que saber antes qué quiere decir que [la foto](foto) esté sujeta.',
        ],
      },
    ],
  },

  foto: {
    apartados: [
      {
        parrafos: [
          'Es un objeto con los bytes de una imagen, un megabyte en total. El programa los va leyendo de un archivo, el que está abierto a la derecha, y habrá que cerrarlo cuando la foto ya no esté.',
          'Cuelga de la viga para que se vea quién la sostiene, aunque ella no lo sabe, porque en un objeto de Java no hay ningún sitio en el que ponga quién lo está usando.',
        ],
      },
      {
        titulo: 'Soltarla no la mueve',
        parrafos: [
          'Cuando el programa suelta la última referencia no ocurre nada. [La foto sigue donde estaba](caso:todavia-la-da), con todos sus bytes, hasta que pasa [el recolector](recolector) y ve que no cuelga de ningún sitio. Puede ser enseguida o dentro de una hora, y si el programa termina antes no llega a ocurrir.',
        ],
      },
      {
        titulo: 'También ella está fuerte, blanda o débil',
        parrafos: [
          'Las palabras de las fichas sirven para las referencias y para el objeto. La foto está fuerte si tiene un camino hecho solo de cables, blanda si el mejor que le queda pasa por una goma, y débil si pasa por un hilo. Cuando no le queda ninguno de esos tres pero hay una fantasma que la señala, está fantasma. Y si no tiene ni eso, su sitio se puede aprovechar sin avisar a nadie.{ref «Reachability»}',
        ],
      },
      {
        titulo: 'Cae con el álbum en el que está',
        parrafos: [
          'Si la goma se suelta, [el álbum que colgaba de ella se cae](caso:un-album) y la foto va detrás. Con un objeto se va todo lo que dependía de él, y por eso soltar la raíz de un documento de mil párrafos le cuesta al programa lo mismo que soltar un párrafo.',
        ],
      },
      {
        titulo: 'Todavía puede volver',
        parrafos: [
          'Si su clase tiene un método `finalize`, el recolector lo manda ejecutar antes de tirarla, y ese método puede [guardarla otra vez en una variable](caso:vuelve).{jep421 «Finalization — and its flaws»} A eso se le llama resurrección. Sale bien una vez por objeto, porque el método no se repite.',
        ],
      },
      {
        titulo: 'Su sitio pasa a ser de otro',
        parrafos: [
          'Una vez recogida, en ese megabyte se escribe lo siguiente que se cree. En C, quien conservara la dirección estaría leyendo los bytes de otra cosa. Aquí no puede ocurrir, porque el recolector, antes de llevársela, ha puesto en `null` las referencias que conducían a ella.',
        ],
      },
    ],
  },

  recolector: {
    apartados: [
      {
        parrafos: [
          'Se pone en marcha cuando al programa le falta sitio para crear algo, busca lo que ya no se puede usar y devuelve su memoria. En el dibujo es la caja de debajo, que sube hasta [la foto](foto) para mirar de qué cuelga.',
        ],
      },
      {
        titulo: 'Los cables se siguen primero',
        parrafos: [
          'Sale de las variables del programa y va de objeto en objeto por las referencias corrientes, marcando todo lo que encuentra. Si por el camino da con una de las otras tres, la aparta en una lista y no mira lo que hay detrás, salvo que sea una blanda y sobre memoria. Al acabar, lo que está marcado se queda, y falta decidir qué se hace con las de las listas.',
        ],
      },
      {
        titulo: 'Las listas van en orden',
        parrafos: [
          'HotSpot, la máquina de Java con la que están hechas estas pruebas, escribe en su registro por dónde va. Pasa por las blandas, las débiles, los objetos con finalizador y, al final, las fantasmas. Si la foto de una referencia ha quedado marcada por otro camino, la deja como está, y si no, la borra, y desde ese momento contesta `null`.',
          'En un programa con mil referencias de cada clase, y nadie más sujetando sus objetos, el registro cuenta mil débiles, mil finalizadores, mil fantasmas y ninguna blanda. Como sobraba memoria, las blandas las había seguido igual que si fueran cables, y con ellas no quedaba nada que decidir.',
        ],
      },
      {
        titulo: 'Por qué la fantasma espera al final',
        parrafos: [
          'Un finalizador puede [devolverle la foto al programa](caso:vuelve), y por eso los objetos que lo tienen se conservan enteros hasta que se ha ejecutado. Si las fantasmas avisaran antes, estarían dando por perdido algo que a lo mejor vuelve.',
        ],
      },
      {
        titulo: 'Con la goma mira cuánto sitio queda',
        parrafos: [
          '[Con 192 MiB libres](caso:sobra-sitio) la deja puesta, y [con el montón lleno](caso:falta-sitio) la suelta. Con el hilo no hace ninguna cuenta. Si la foto no cuelga de nada mejor, lo corta.',
        ],
      },
      {
        titulo: 'Casi nunca repasa el montón entero',
        parrafos: [
          'La mayor parte de lo que se crea deja de usarse muy pronto, así que HotSpot tiene aparte los objetos que ya llevan un tiempo en la memoria y en casi todas sus recogidas mira solo los nuevos. Se nota con una foto vieja de la que no quede más que un hilo. En una prueba, la referencia débil seguía dando la suya después de veinte recogidas, y contestó `null` en cuanto hubo una que miró el montón completo.',
        ],
      },
    ],
  },

  fuerte: {
    apartados: [
      {
        parrafos: [
          'Es cualquier variable, cualquier campo de un objeto y cualquier casilla de un array. En Java todas las referencias son así mientras no se pida otra cosa, y por eso casi nunca hace falta decirlo.',
        ],
      },
      {
        titulo: 'Solo la suelta el programa',
        parrafos: [
          '[Con el cable puesto y el montón lleno](caso:llena-con-el-cable), [el recolector](recolector) no puede llevarse la foto por mucha falta que haga el sitio, y el programa acaba parándose con un `OutOfMemoryError`. Quitarle algo que todavía puede leer sería peor, porque seguiría en marcha con un agujero donde había una foto.',
          '[La goma](blanda) y [el hilo](debil) tampoco se sueltan. Mientras haya cable, borrarlos no dejaría libre ni un byte.',
        ],
      },
      {
        titulo: 'Tiene que venir de una variable',
        parrafos: [
          'Un cable que sale de un objeto al que ya no se llega no sostiene nada. Dos fotos que se guarden la una a la otra, y a las que no lleve nadie más, se van las dos en la misma recogida. A [la foto del álbum](caso:un-album) le ocurre algo parecido, porque su cable salía de algo que se ha caído.',
        ],
      },
      {
        titulo: 'Aguanta hasta el último uso',
        parrafos: [
          'Una variable del método sujeta la foto mientras se vaya a volver a leer, y puede soltarla bastante antes de la llave que lo cierra. Al compilarlo, Java sabe cuál es la última línea en la que se usa y a partir de ahí deja de guardarla.{shipilev «Observations»}',
        ],
      },
      {
        titulo: '`foto = null` corta uno solo',
        parrafos: [
          'Si hay otro cable, la foto se queda. Los que se olvidan suelen estar en una lista que nadie vacía, en un mapa o en [una función guardada](caso:la-accion-la-tiene), y mientras sigan ahí hay memoria ocupada por cosas que nadie va a usar. Eso es una fuga lógica, y el recolector no puede hacer nada con ella.',
        ],
      },
      {
        titulo: 'Otra referencia puede dar un cable nuevo',
        parrafos: [
          'Lo que devuelve `get()` es una referencia corriente. [Si el programa se la guarda](caso:todavia-la-da), la foto vuelve a colgar de un cable, y el recolector, que se la habría llevado al pasar, la deja donde está.',
        ],
      },
    ],
  },

  memoria: {
    apartados: [
      {
        parrafos: [
          'El montón de este programa puede crecer hasta 256 MiB. Está dibujado en ocho bloques de 32, y los que asoman son los que están ocupados. Al principio asoman dos, así que quedan libres 192, sitio para otras tantas fotos como esta.',
        ],
      },
      {
        titulo: 'Un segundo por cada mega libre',
        parrafos: [
          'Es lo que aguanta [una blanda](blanda) cuando nadie más sujeta la foto, si a la máquina de Java no se le ha dicho otra cosa.{hotspot cap. 10, «Soft References», PDF p. 59} Con 192 MiB libres son 192 segundos, algo más de tres minutos, y con 30 libres es medio minuto. Si no queda ninguno no le toca nada, y en todas las pruebas se había borrado ya cuando el programa se quedó sin memoria.',
        ],
      },
      {
        titulo: 'Con el cronómetro en la mano',
        parrafos: [
          'Ese segundo se puede bajar, y así no hay que esperar varios minutos en cada prueba. Con 20 milésimas por mega y 94 MiB libres le tocaban 1,9 segundos y duró 2,1, con 143 le tocaban 2,9 y duró 3,1, y con 233 eran 4,7 y fueron 4,9. Siempre dura un poco más de la cuenta, porque solo se puede borrar en el momento en que pasa el recolector.',
        ],
      },
      {
        titulo: 'Cuando se llena',
        parrafos: [
          'Todo depende de dónde cuelgue la foto. [Si cuelga de la goma](caso:falta-sitio), se suelta, y con ella y con lo demás que sobraba vuelve a haber sitio. [Si cuelga del cable](caso:llena-con-el-cable), no hay de dónde sacarlo y el programa se para.',
        ],
      },
      {
        titulo: 'También alarga la vida de los hilos',
        parrafos: [
          'La regla del segundo es para las blandas, pero la memoria libre se acaba notando en todas. Como el recolector pasa cuando falta sitio, en un montón grande y medio vacío puede tardar horas, y hasta entonces no se borra nada, ni siquiera [una débil](debil).',
        ],
      },
    ],
  },

  blanda: {
    apartados: [
      {
        parrafos: [
          '`new SoftReference<>(foto)` crea un objeto pequeño que lleva a la foto y que el recolector puede borrar, pero solo si le falta sitio.',
        ],
      },
      {
        titulo: 'Para lo que se puede volver a hacer',
        parrafos: [
          'Una foto reducida para la pantalla, o una página ya compuesta, cuestan un rato de trabajo, y si se pierden se hacen otra vez. Con gomas se pueden guardar todas y dejar que el montón decida hasta cuándo, que es para lo que las recomienda la documentación de Java.{ref «Reference Objects»}',
        ],
      },
      {
        titulo: 'Dos respuestas posibles',
        parrafos: [
          '[Mientras sobra sitio](caso:sobra-sitio) no se distingue de un cable. [Cuando falta](caso:falta-sitio) se suelta, la foto cae y `get()` contesta `null`, así que cada vez que el programa se la pide tiene que saber qué hará si no está.',
        ],
      },
      {
        titulo: 'La que se usa dura más',
        parrafos: [
          'Lleva apuntada una hora, y la pone al día cada vez que alguien le pide la foto. El recolector mira cuánto hace de eso y lo compara con [lo que toca según la memoria libre](memoria). En una prueba con dos iguales, la que se pedía a cada momento seguía ahí cuando la otra ya se había borrado.',
          'Esa hora son 8 bytes más, y por eso una blanda ocupa 40 y una débil 32.',
        ],
      },
      {
        titulo: 'Lo que cuelga del álbum también es suyo',
        parrafos: [
          'Una goma sujeta lo que tiene al otro lado y todo aquello a lo que se llegue desde ahí. [Si es un álbum](caso:un-album), sus fotos duran lo mismo que él.',
        ],
      },
      {
        titulo: 'Un montón lleno de gomas va despacio',
        parrafos: [
          'Como no se borran hasta que falta sitio, un programa que guarde así todo lo que hace vive con el montón lleno, y con el montón lleno el recolector pasa a cada rato. Con uno de los recolectores de Java y 64 MiB, una caché de páginas tardó 12,9 segundos con blandas y 4,0 con un mapa que guardaba 3000 como mucho. La segunda encontraba la página ya hecha el 50 % de las veces, y la primera, el 47 %.',
        ],
      },
      {
        titulo: 'Cuál de las dos era',
        parrafos: [
          'Blanda y débil suenan casi igual y se confunden. La blanda sostiene la foto y cede cuando hace falta sitio, mientras que la débil no la ha sostenido nunca.',
        ],
      },
    ],
  },

  debil: {
    apartados: [
      {
        parrafos: [
          '`new WeakReference<>(foto)` sabe cuál es la foto y no hace nada por conservarla. Cuando [el recolector](recolector) la mira y no ve [cable](fuerte) ni [goma](blanda), borra esta referencia y se lleva la foto, quede la memoria que quede.',
        ],
      },
      {
        titulo: 'Para apuntar cosas de otros',
        parrafos: [
          'Un visor quiere recordar dónde se hizo cada foto mientras la tenga abierta. Lo guarda en un `WeakHashMap`, un mapa cuyas claves son hilos como este, y cuando el visor cierra una foto y el recolector se la lleva, su entrada desaparece. Con referencias corrientes, en ese mapa estarían todas las fotos que se han abierto alguna vez.',
        ],
      },
      {
        titulo: 'Hasta que alguien pasa, la da',
        parrafos: [
          '[Si se pide a tiempo](caso:todavia-la-da), contesta con la foto entera, y quien la recibe la tiene ya sujeta con un cable. Desde entonces hay un camino mejor que el hilo, y el recolector tiene que dejarla donde está.',
        ],
      },
      {
        titulo: 'Preguntar dos veces falla',
        parrafos: [
          'Parece prudente escribir `if (debil.get() != null)` y usar `debil.get()` en la línea siguiente, pero [entre las dos puede pasar el recolector](caso:entre-dos-preguntas), y entonces la segunda devuelve el `null` que la primera había descartado. Se arregla pidiéndola una sola vez, guardando lo que conteste en una variable y mirando la variable.',
        ],
      },
      {
        titulo: 'Puede durar mucho',
        parrafos: [
          'Que no la sujete no quiere decir que se vaya enseguida. Si la foto lleva ya un tiempo en la memoria, las recogidas que miran solo los objetos nuevos no llegan hasta ella, y en la prueba seguía contestando después de veinte.',
        ],
      },
      {
        titulo: 'O irse demasiado pronto',
        parrafos: [
          'Una tienda avisa de los cambios de precio a quien se lo pide, y para no retener a nadie guarda con hilos las funciones a las que tiene que llamar. Esas funciones se crearon al apuntarse y nadie más las tiene, así que se pierden en la primera recogida y los avisos dejan de llegar.',
        ],
      },
    ],
  },

  fantasma: {
    apartados: [
      {
        parrafos: [
          'Contesta `null` desde el primer momento, con la foto recién colgada, de modo que con ella no se puede usar la foto. Lo que da es un aviso de que ya se ha ido.',
        ],
      },
      {
        titulo: 'Por qué no la enseña',
        parrafos: [
          'El método `finalize` recibe la foto que se va a tirar, y con ella en la mano puede [volver a guardarla](caso:vuelve). De una fantasma no se puede sacar nada, así que la foto se tira sin tener que esperar a que el programa termine de limpiar.',
        ],
      },
      {
        titulo: 'Lo que haga falta, apuntado antes',
        parrafos: [
          'Cuando llega el aviso no queda ni el nombre del archivo, porque estaba en la foto. Hay que haberlo guardado aparte, y el mejor sitio es la propia referencia. Se escribe una clase que la amplíe, con un campo para lo que se vaya a necesitar{ref «Notification»}, que suele ser [la acción que cierra el archivo](cleaner).',
        ],
      },
      {
        titulo: 'A ella también hay que guardarla',
        parrafos: [
          'Es un objeto más. Si el programa no la deja en ninguna variable, [se la llevan junto con la foto](caso:nadie-guarda-la-fantasma) y el aviso no llega nunca.{ref «Notification»} El programa no da ningún error, y solo se nota al cabo de un tiempo, cuando hay demasiados archivos abiertos.',
        ],
      },
      {
        titulo: 'Si la foto vuelve, sigue esperando',
        parrafos: [
          'Las otras se borran en cuanto el recolector encuentra la foto suelta. Esta aguanta hasta que se haya ejecutado el finalizador, si lo hay, y [si el finalizador la salva](caso:vuelve) no se mueve, porque la foto sigue existiendo. Irá a parar a [la cola](cola) cuando se suelte del todo.',
        ],
      },
      {
        titulo: 'Se puede dar de baja',
        parrafos: [
          '[Si el programa cierra el archivo por su cuenta](caso:cerrar-antes), el aviso ya no hace falta. Se borra la referencia a mano, y cuando la foto se vaya nadie se entera.',
        ],
      },
    ],
  },

  cola: {
    apartados: [
      {
        parrafos: [
          'El recolector no se para a cerrar archivos. Deja aquí las referencias que va borrando y sigue con lo suyo, y el programa las recoge cuando le viene bien.',
        ],
      },
      {
        titulo: 'Se elige al crear la referencia',
        parrafos: [
          'En `new PhantomReference<>(foto, cola)` queda dicho a qué cola tiene que ir. Una blanda o una débil también pueden llevar una, y entonces acaban en ella al borrarse. Una fantasma sin cola no avisaría a nadie.',
        ],
      },
      {
        titulo: 'Echar un vistazo o quedarse esperando',
        parrafos: [
          'Con `poll()` se mira si ha llegado alguna y se sigue adelante, la haya o no. `WeakHashMap` lo hace cada vez que alguien lo consulta, y de paso quita las entradas de las claves que se han ido.{ref «Notification»} Con `remove()`, el que pregunta se queda dormido hasta que llega una, y es lo que hace [el hilo de aquí al lado](cleaner).',
        ],
      },
      {
        titulo: 'Llegar aquí no cierra nada',
        parrafos: [
          'El trabajo del recolector acaba al dejarla. [Si quien tiene que atenderla está con otra cosa](caso:el-hilo-esta-con-otra), la fantasma espera su turno, y el archivo sigue abierto todo ese rato.',
        ],
      },
      {
        titulo: 'Vacía puede ser buena o mala señal',
        parrafos: [
          'A lo mejor no se ha ido nadie, y a lo mejor [el aviso se ha perdido por el camino](caso:nadie-guarda-la-fantasma). La cola no lleva la cuenta de las referencias que se crearon con ella, así que no puede echar de menos a ninguna.{ref «Notification»}',
        ],
      },
      {
        titulo: 'Un millón de preguntas',
        parrafos: [
          'Son las que habría que hacer sin ella en un programa con un millón de referencias, después de cada recogida, para saber cuáles se han borrado. Si se han ido mil, la cola trae esas mil.',
        ],
      },
    ],
  },

  cleaner: {
    apartados: [
      {
        parrafos: [
          '`Cleaner` es una clase de Java que junta las dos piezas anteriores con un hilo. Se le dan un objeto y una acción, y ejecuta la acción cuando el objeto ya no está.',
        ],
      },
      {
        titulo: 'Desde que se apunta hasta que se cierra',
        parrafos: [
          'Al registrar la foto crea [una fantasma](fantasma) con la acción dentro, y la mete en una lista suya para que no se pierda. Su hilo se queda dormido en [la cola](cola). Cuando la foto se va, el recolector deja ahí la fantasma, el hilo se despierta, la quita de la lista y hace lo que lleva apuntado. [En el recorrido completo](caso:de-mas-a-menos) son los dos últimos pasos.',
        ],
      },
      {
        titulo: 'Sin esperar a nadie',
        parrafos: [
          'Registrar la foto devuelve un objeto con un método `clean()`. [Si el programa lo llama](caso:cerrar-antes), la acción se ejecuta en ese momento y en el hilo que la ha pedido, y el encargo queda anulado, así que el archivo no se cierra dos veces.',
        ],
      },
      {
        titulo: 'La acción no puede tener la foto',
        parrafos: [
          'El `Cleaner` guarda la acción mientras no la ejecute. [Si la acción guarda la foto](caso:la-accion-la-tiene), aunque sea solo para leer su nombre, hay un camino de cables que no se corta nunca, y se queda esperando a que se vaya un objeto que ella misma está sujetando. El remedio es copiar el nombre antes y que la acción se lleve la copia.',
        ],
      },
      {
        titulo: 'Un hilo para todas',
        parrafos: [
          'Las acciones van de una en una. [Con una que tarda dos segundos](caso:el-hilo-esta-con-otra), en una prueba, el objeto siguiente sobraba ya cuando no había pasado ni uno, y no se hizo nada con él hasta los 2,1.',
        ],
      },
      {
        titulo: 'Un encargo no sale gratis',
        parrafos: [
          'Ocupa 48 bytes, además de lo que ocupe la acción. Y crear un objeto pequeño y apuntarlo llevó en una prueba 1067 nanosegundos, contando lo que después trabajan por él el recolector y el hilo, cuando crear uno corriente llevaba 53. Con unas cuantas fotos abiertas no importa, y con millones de objetos que duran un instante, sí.',
        ],
      },
      {
        titulo: 'No sirve para lo que corre prisa',
        parrafos: [
          'Nada de esto empieza hasta que el recolector se da cuenta de que la foto sobra, y él mira la memoria y no los archivos que queden por abrir. Quienes retiraron los finalizadores de Java piden no usar `Cleaner` si hay que soltar algo a tiempo.{jep421 «Alternative techniques»} Si el programa termina antes, el encargo se queda sin hacer.',
        ],
      },
      {
        titulo: 'Entonces, ¿cuándo se va la foto?',
        parrafos: [
          'Si se corta el cable y queda la goma, cuando falte sitio o pase demasiado tiempo sin que nadie la pida. Si queda el hilo, en la primera recogida que llegue a mirarla. Y con la fantasma, igual que si no quedara nada, salvo que alguien se entera de que se ha ido.',
        ],
      },
    ],
  },
};
