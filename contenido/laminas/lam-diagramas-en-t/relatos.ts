/**
 * Lo que se lee de cada T. Lo que encaja y lo que no lo dice `ejemplos/compiladores-que-se-compilan/tes`, y lo que pasa
 * al comparar o al colarse un error se ha hecho con los compiladores de `ejemplos/compiladores-que-se-compilan/arroba`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  wheeler: '05-2009-wheeler-diverse-double-compiling',
  richards: '05-2023-richards-bcpl-cintsys-manual',
  gcc: '06-2026-gcc-internals-manual-gccint',
  wirth: '05-2005-wirth-good-ideas-through-the-looking-glass',
  cruzados: '06-2005-wirth-compiler-construction-part1',
  thompson: '05-1984-thompson-reflections-on-trusting-trust',
  ritchie: '05-1993-ritchie-hopl2-development-of-c-language-pdf',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  t: {
    apartados: [
      {
        parrafos: [
          'Un compilador lee un programa escrito en un lenguaje y escribe otro que hace lo mismo en un lenguaje distinto. Como él también es un programa, está escrito en alguno, así que son tres los lenguajes que hay en juego, y contándolo de palabra se mezclan enseguida. «El compilador de C de este ordenador» no dice en qué está hecho ni para qué máquina trabaja.',
          'Bratman los puso en 1961 en una T.{wheeler §4.1, p. 31} El que lee va en [el brazo izquierdo](t/de), el que escribe en [el derecho](t/a) y el suyo en [el pie](t/en). [Estos tres](caso:tres-que-existen) son compiladores de verdad, leídos así.',
        ],
      },
      {
        titulo: 'Dos T que se juntan',
        parrafos: [
          'Cuando un compilador compila a otro, la T del que se va a compilar apoya el pie en el brazo izquierdo de la que trabaja, y en los dos sitios tiene que poner lo mismo. Lo que sale tiene los brazos de la primera y, en el pie, lo que pone en el brazo derecho de la segunda. [Solo ha cambiado el pie](caso:cambia-el-pie).',
        ],
      },
      {
        titulo: 'Dos preguntas para revisar un plan',
        parrafos: [
          '¿Puede correr en esta máquina el que va a trabajar? Si su pie dice A y la máquina es la B, [no corre](caso:copiar-el-cruzado).',
          '¿Sabe leer lo que se le da? A un compilador de C no se le puede dar BCPL, y las dos fichas [no encajan](caso:con-un-compilador-de-c).',
          'Con esas dos se sabe si un plan para conseguir un compilador va a funcionar antes de escribir una línea. En las cuatro bandejas de al lado hay planes que funcionaron y otros que no.',
        ],
      },
      {
        titulo: 'Lo que el dibujo no cuenta',
        parrafos: [
          'Dos compiladores con las mismas tres letras pueden ser [archivos distintos](caso:demasiado-pronto), uno rápido y otro lento, o uno bien hecho y otro con una trampa. Además, cuando se encadenan muchas compilaciones las T se van a lo ancho y se enredan, y por eso David Wheeler, el de [los dos caminos](caminos), prefirió no usarlas en su tesis.{wheeler §4.1, pp. 31 y 32}',
        ],
      },
    ],
  },

  't/de': {
    apartados: [
      {
        parrafos: [
          'Un compilador con una C en este brazo no sabe nada de Pascal, aunque el programa que le den solo sume dos números. Aquí va el lenguaje de lo que entra.',
          'Si lo que le dan es otro compilador, le da igual para qué sirva. Lo que mira es en qué está escrito, y por eso en este brazo se apoya [un pie](t/en).',
        ],
      },
      {
        titulo: 'Traducir del ruso no obliga a ser ruso',
        parrafos: [
          'El primer compilador de arroba [lee arroba y está escrito en C](caso:tres-que-existen), y no tiene nada de raro. Lo raro es que los dos coincidan, porque entonces el compilador está escrito en el lenguaje que compila, y aparece el problema de [Pascal](pascal).',
        ],
      },
      {
        titulo: 'Puede leer solo una parte',
        parrafos: [
          'El primero de Pascal entendía un trozo bastante grande del lenguaje, y las versiones siguientes fueron entendiendo más.{wirth §5.5, p. 24} Lo que no puede faltar es lo que use su propia fuente, porque se la van a dar para compilar.',
        ],
      },
      {
        titulo: 'Con la fuente equivocada delante',
        parrafos: [
          '[Un programa en BCPL](caso:con-un-compilador-de-c) es, para un compilador de C, un texto mal escrito de principio a fin. Da un error detrás de otro y no escribe nada.',
        ],
      },
    ],
  },

  't/a': {
    apartados: [
      {
        parrafos: [
          'Lo más corriente es que en este brazo ponga el nombre de un procesador, el x86 de un portátil o el ARM de un teléfono, y que lo que sale se pueda ejecutar. También puede ser otro lenguaje de los que escriben las personas. El de arroba [escribe C](caso:tres-que-existen), y gcc hace el resto.',
        ],
      },
      {
        titulo: 'Para una máquina que no está aquí',
        parrafos: [
          'clang corre en este ordenador, que es un x86, y si se le pide escribe instrucciones de ARM, aunque para ejecutarlas haya que llevárselas a un ARM. En [la mudanza de BCPL](mudanza) hay uno así, y sin él no se podría hacer.',
        ],
      },
      {
        titulo: 'De este brazo sale el pie de los demás',
        parrafos: [
          'Todo lo que compile tendrá en el pie lo que pone aquí. Es fácil pensar que también les cambia el brazo derecho, y no lo toca, porque traducir un programa no cambia lo que hace. Un compilador que escribe x86, compilado por otro que escribe ARM, [corre en un ARM y sigue escribiendo x86](caso:cambia-el-pie).',
        ],
      },
    ],
  },

  't/en': {
    apartados: [
      {
        parrafos: [
          'De los tres lenguajes, este es el único que no se nota al usar el compilador, y es el que decide si se puede usar, porque solo corre si en el pie pone el de la máquina que hay delante.',
        ],
      },
      {
        titulo: 'Un compilador se guarda de dos maneras',
        parrafos: [
          'Recién escrito es un texto, con C, Pascal o BCPL en el pie, que se puede leer y corregir y no se puede ejecutar. Después de [pasar por otro compilador](caso:cambia-el-pie) es un archivo de instrucciones con el nombre de una máquina en el pie, y con ese pasa al revés.',
          'A lo primero se le llama la fuente y a lo segundo, el ejecutable, y hacen falta los dos, uno para añadirle cosas y el otro para usarlo. En las bandejas, las fichas de cartón son las que corren tal cual.',
        ],
      },
      {
        titulo: 'Escrito en el lenguaje que compila',
        parrafos: [
          'Cuando en el pie pone lo mismo que en el brazo izquierdo, para compilar la fuente hace falta justo lo que se quiere conseguir. En [Pascal](pascal) salieron del atasco traduciéndola a mano, y en [BCPL](mudanza), usando otra máquina en la que ya había un compilador.',
        ],
      },
    ],
  },

  mudanza: {
    apartados: [
      {
        parrafos: [
          'BCPL es un lenguaje de 1967.{richards p. vii} Su compilador está escrito en el propio BCPL, y Martin Richards quería que se pudiera llevar con facilidad de una máquina a otra.{richards §8, p. 181}',
          'Aquí las máquinas son dos. En la A funciona, y la B es nueva, tiene otras instrucciones y ningún compilador. El ejecutable de A no corre en ella, y la fuente, copiada tal cual, [tampoco sirve](caso:empezar-por-la-b), porque allí no hay quien la lea.',
        ],
      },
      {
        titulo: 'Todo se hace en la vieja',
        parrafos: [
          'En A se escribe [una fuente](mudanza/fuente) que genera instrucciones de B, [se compila dos veces](caso:mudarse) y [lo que sale de la segunda](mudanza/nuevo) se copia, de modo que a la B solo llega un archivo terminado. Quien se conforma con una vuelta [se lleva un compilador que allí no corre](caso:copiar-el-cruzado).',
        ],
      },
      {
        titulo: 'Diez máquinas y un solo lector',
        parrafos: [
          'El compilador está partido en dos. La primera mitad lee BCPL y escribe OCODE, que son órdenes para una máquina inventada. La segunda, el generador de código, pasa el OCODE a las instrucciones de la máquina de verdad, y es la única que depende de ella.{richards §8, p. 181}',
          'Sin ese corte, llevarlo a diez máquinas sería escribir diez compiladores enteros. Con él se escribe una primera mitad y diez generadores.',
        ],
      },
      {
        titulo: 'La versión siguiente',
        parrafos: [
          'En B ya hay un compilador de BCPL, así que [se hace allí](caso:un-ano-despues) y la A no vuelve a hacer falta.',
        ],
      },
    ],
  },

  'mudanza/viejo': {
    apartados: [
      {
        parrafos: [
          'Al empezar es el único que sabe leer BCPL y además puede correr. Es el ejecutable de siempre, escribe instrucciones de A y está hecho de ellas.',
        ],
      },
      {
        titulo: 'Trabaja una vez',
        parrafos: [
          'Le toca [la primera compilación](caso:mudarse), y la hace sin saber que lo que traduce es un compilador para otra máquina. [La fuente nueva](mudanza/fuente) es para él un programa de BCPL como los demás, así que escribe instrucciones de A, como hace siempre.',
        ],
      },
      {
        titulo: 'No vale cualquiera',
        parrafos: [
          '[Un compilador de C](caso:con-un-compilador-de-c) correría en A igual de bien y no entendería la fuente, porque lo que tiene que coincidir es el brazo de la izquierda.',
        ],
      },
      {
        titulo: 'Una fuente en un cajón',
        parrafos: [
          'Si este ejecutable se hubiera perdido, la fuente estaría escrita en un lenguaje que ya nadie traduce, y habría que hacer lo que hicieron [con Pascal](pascal/a-mano) o buscar otro compilador de BCPL.',
        ],
      },
    ],
  },

  'mudanza/fuente': {
    apartados: [
      {
        parrafos: [
          'Es el compilador de siempre con un generador de código distinto, uno que escribe instrucciones de B. Sigue siendo un texto en BCPL, y la mitad que lee el lenguaje no se ha tocado.{richards §8, p. 181}',
        ],
      },
      {
        titulo: 'La misma ficha, dos veces',
        parrafos: [
          'La primera vez [la compila el viejo](mudanza/viejo) y la segunda, [el cruzado](mudanza/cruzado). El texto no cambia en toda la historia. Cambia quien lo traduce, y por eso sale primero con el pie en A y después con el pie en B.',
        ],
      },
      {
        titulo: 'Copiarla a B no adelanta nada',
        parrafos: [
          'Una fuente se puede llevar a cualquier sitio, pero no hace nada hasta que alguien la compila, y [en B](caso:empezar-por-la-b) no hay nadie que sepa.',
        ],
      },
      {
        titulo: 'Los errores salen en la otra punta',
        parrafos: [
          'Lo único que se estrena es el generador, y se ha escrito para una máquina en la que todavía no corre nada. Si una de sus instrucciones está mal elegida el cruzado funciona, porque está hecho con instrucciones de A y esas las ha escrito el viejo. El que falla es [el siguiente](mudanza/nuevo), y falla en B, lejos de donde está el error.',
        ],
      },
    ],
  },

  'mudanza/cruzado': {
    apartados: [
      {
        parrafos: [
          'Corre en una máquina y escribe instrucciones para otra, y a los que hacen eso se les llama compiladores cruzados. Este sale de dar [la fuente nueva](mudanza/fuente) al [compilador viejo](mudanza/viejo).',
        ],
      },
      {
        titulo: 'De dónde sale cada letra',
        parrafos: [
          'La B del brazo derecho estaba en la fuente, y la A del pie la ha puesto el viejo, que no sabe escribir otra cosa. Como lo primero que se lee es la B, dan ganas de copiarlo ya a la máquina nueva, y [allí no corre](caso:copiar-el-cruzado).',
        ],
      },
      {
        titulo: 'A veces es lo que se quería',
        parrafos: [
          'El procesador que controla una máquina suele tener tan poca memoria que no le cabe un compilador, así que sus programas se hacen siempre en otro ordenador, con uno cruzado, y se le mandan por un cable.{cruzados p. 8} Ahí no hace falta la segunda vuelta.',
          'Dennis Ritchie hizo uno para el lenguaje B, el padre de C. Corría en un ordenador pequeño, con 4096 palabras de memoria para el programa, y escribía instrucciones para uno grande.{ritchie p. 5}',
        ],
      },
      {
        titulo: 'El paso que no se puede saltar',
        parrafos: [
          'Sin él no habría nada que escribiera instrucciones de B, y [el que se copia](mudanza/nuevo) no podría salir de ninguna parte.',
        ],
      },
    ],
  },

  'mudanza/nuevo': {
    apartados: [
      {
        parrafos: [
          'El que se quería desde el principio. Lee BCPL, escribe B y está hecho de instrucciones de B, porque lo ha compilado [el cruzado](mudanza/cruzado) y el cruzado escribe eso. Nace en A, donde no se puede ejecutar, así que hasta que no [se copia a la otra máquina](caso:mudarse) no hay manera de probarlo.',
        ],
      },
      {
        titulo: 'A partir de aquí se basta solo',
        parrafos: [
          'Cuando alguien añada algo a BCPL cambiará la fuente en B, y [la compilará este](caso:un-ano-despues). La máquina A se puede apagar.',
        ],
      },
      {
        titulo: 'Cómo se sabe que ha salido bien',
        parrafos: [
          'Se le da en B la misma fuente de la que ha salido él, y lo que escriba tendría que ser idéntico a sí mismo. El cruzado y él hacen lo mismo, porque vienen del mismo texto, y a los dos se les ha dado la misma entrada. Es la prueba que hace GCC con [sus dos últimas etapas](gcc/tres).',
        ],
      },
      {
        titulo: 'Lo que no ha viajado con él',
        parrafos: [
          'Los programas de BCPL usan unas bibliotecas, y también hay que tenerlas en B. En la lámina no están.',
        ],
      },
    ],
  },

  pascal: {
    apartados: [
      {
        parrafos: [
          'En 1969 Niklaus Wirth y su equipo hicieron el primer compilador de Pascal, y lo escribieron en Pascal.{wirth §5.5, p. 24} No había otro, así que lo de [la mudanza](mudanza) aquí no sirve. Falta la máquina vieja en la que ya funcione.',
        ],
      },
      {
        titulo: 'Con lo que había en aquel ordenador',
        parrafos: [
          'Para escribir programas tenían un ensamblador, un compilador de Fortran y uno de Algol, y del de Algol no se fiaban.{wirth §5.5, p. 24} Probaron primero [con Fortran](caso:primero-en-fortran) y salió mal.',
        ],
      },
      {
        titulo: 'Una persona haciendo de compilador',
        parrafos: [
          'Pasar un programa de un lenguaje a otro es un trabajo que se puede hacer a mano, despacio y una sola vez. [Uno del equipo lo hizo en dos semanas](caso:dos-semanas-en-casa), y con eso arrancó todo lo demás.',
        ],
      },
      {
        titulo: 'Otros empezaron de otra manera',
        parrafos: [
          'Ken Thompson escribió el primer compilador del lenguaje B con TMG, una herramienta para hacer compiladores, y cuando funcionó lo volvió a escribir en B.{ritchie p. 5} El de arroba, el lenguaje de este capítulo, se escribió antes en C. Cada uno salió como pudo, pero el problema era el mismo, porque la primera vez el lenguaje lo tiene que leer algo que no esté escrito en él.',
        ],
      },
    ],
  },

  'pascal/fuente': {
    apartados: [
      {
        parrafos: [
          'Aquí está el compilador entero, en Pascal. Se escribió sin haber probado ni un trozo, porque no había con qué compilarlo.',
        ],
      },
      {
        titulo: 'Un año de trabajo que se tiró',
        parrafos: [
          'Antes hubo [otro, escrito en Fortran](caso:primero-en-fortran), con la idea de acabarlo y pasarlo luego a Pascal. Llevó el trabajo de una persona durante un año, y no se pudo pasar.{wirth §5.5, p. 24}',
          'Fortran no tenía punteros ni registros, que es como en Pascal se juntan varios datos en uno, y tampoco dejaba que una función se llamara a sí misma. El programa estaba hecho de arriba abajo para apañarse sin eso, así que tuvieron que escribir otro.',
        ],
      },
      {
        titulo: 'Escribir sin poder probar',
        parrafos: [
          'A Wirth le pareció un ejercicio muy sano. Dice que los programas nunca llevan tan pocos errores como cuando no hay herramientas para buscarlos.{wirth §5.5, p. 24}',
        ],
      },
      {
        titulo: 'Un texto que espera a su lector',
        parrafos: [
          'No hace nada hasta que existe [la copia](pascal/a-mano). Ella la compila la primera vez, y desde entonces lo hace [el que haya salido la vez anterior](caso:dos-semanas-en-casa).',
        ],
      },
    ],
  },

  'pascal/a-mano': {
    apartados: [
      {
        parrafos: [
          'La hizo uno del equipo en su casa, en dos semanas de trabajo intenso. Es el mismo programa que [la fuente](pascal/fuente), pasado a un lenguaje más sencillo que sí tenía compilador. Wirth no dice cuál, solo que se parecía mucho al C que salió un año después.{wirth §5.5, p. 24}',
        ],
      },
      {
        titulo: 'Puede ser todo lo lenta que quiera',
        parrafos: [
          'Tiene que compilar [un solo programa y una sola vez](caso:dos-semanas-en-casa), así que si tarda una hora no pasa nada. Tampoco pega su lentitud a lo que escribe, porque las instrucciones que salen son las que manda la fuente, y esas las decidió quien la escribió.',
        ],
      },
      {
        titulo: 'Un 13 que no está en ninguna parte',
        parrafos: [
          'Los errores sí se pegan. [Si al copiar se cuela un número mal puesto](caso:un-error-en-la-copia), puede quedarse para siempre. Se ha probado con arroba, el lenguaje de este capítulo, en cuya fuente pone `@n` y cuánto vale `@n` lo sabe el que la compila. Si el primer compilador se equivoca y escribe 13 en vez de 10, el que sale de él también escribe 13, y el siguiente, y en la fuente no hay ningún 13 que corregir.',
        ],
      },
      {
        titulo: 'Dónde acabó',
        parrafos: [
          'En cuanto [el compilador se compiló a sí mismo](pascal/primero) tiraron la copia.{wirth §5.5, p. 24}',
        ],
      },
    ],
  },

  'pascal/primero': {
    apartados: [
      {
        parrafos: [
          'Es el primer compilador de Pascal que corre, y ha salido de darle [la fuente](pascal/fuente) a [la copia](pascal/a-mano). A los pocos días compilaba bien los primeros programas de prueba.{wirth §5.5, p. 24}',
        ],
      },
      {
        titulo: 'La copia ya no hace falta',
        parrafos: [
          'Este lee Pascal y la fuente está en Pascal, así que encajan. [Se tira la copia](caso:dos-semanas-en-casa), y desde entonces cada versión la compila la anterior. Así fueron saliendo compiladores que entendían más cosas de Pascal y escribían mejores instrucciones.{wirth §5.5, p. 24}',
        ],
      },
      {
        titulo: 'Primero aprender y después usarlo',
        parrafos: [
          'Lo nuevo se añade a la fuente sin usarlo en ella. Se compila, y solo entonces se puede escribir la fuente con esa novedad. Al revés no hay manera, porque la tiene que leer el compilador de ayer, que todavía no la conoce.',
        ],
      },
      {
        titulo: 'Cada versión necesita la de antes',
        parrafos: [
          'Si se perdieran todos los ejecutables la fuente no bastaría, y habría que mandar otra vez a alguien a su casa. Y si [la copia llevaba un error](caso:un-error-en-la-copia) de los que la fuente no aclara, sigue dentro.',
        ],
      },
    ],
  },

  gcc: {
    apartados: [
      {
        parrafos: [
          'GCC compila C, C++ y otros lenguajes. En su propio código hay clases de C++, así que para tenerlo hace falta un compilador de C++.{gcc §15.6, p. 347} Cuando se construye en un ordenador, la misma fuente se compila tres veces seguidas. La primera lo hace el compilador que hubiera, y las otras dos, lo que va saliendo.{gcc p. 69}',
        ],
      },
      {
        titulo: 'Por qué no se queda en una',
        parrafos: [
          'Con una ya hay un GCC que funciona, pero sus instrucciones las ha escrito otro, que puede ser viejo o torpe, y se arrastran mientras se use. [La segunda etapa](gcc/dos) arregla eso. [La tercera](gcc/tres) no mejora nada, y está para comprobar que las otras han salido bien.',
        ],
      },
      {
        titulo: 'Al final se comparan dos archivos',
        parrafos: [
          'Lo normal es que [las dos últimas etapas sean iguales](caso:tres-etapas). Si [no lo son](caso:no-salen-iguales) hay que averiguar por qué, y no siempre es por un error de traducción. También puede pasar que [sean iguales y estén mal](caso:iguales-y-mal), y de eso la comparación no avisa.',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Hay que compilar tres veces un programa enorme. La primera se acorta haciendo solo los lenguajes en los que está escrito el propio GCC.{gcc p. 70} Quien tenga prisa puede pedirle a `make`, que es el programa con el que se construye, que acabe en la segunda, y entonces no se compara nada.{gcc p. 69}',
        ],
      },
    ],
  },

  'gcc/el-de-antes': {
    apartados: [
      {
        parrafos: [
          'Antes de empezar, la máquina ya tiene un compilador, que puede ser un GCC más viejo o uno de otra gente. En el manual lo llaman a veces la etapa 0.{gcc p. 70}',
        ],
      },
      {
        titulo: 'Se le pide muy poco',
        parrafos: [
          'Basta con que corra aquí y entienda [la fuente](gcc/fuente). Da igual que escriba instrucciones lentas, porque lo que él hace es [la primera etapa](gcc/una), y la primera solo se usa para [sacar la segunda](caso:tres-etapas).',
        ],
      },
      {
        titulo: 'Cuando es demasiado viejo',
        parrafos: [
          'Si la fuente usa algo de C++ que él no conoce, no hay ni primera etapa. Se sale por escalones, compilando antes una versión de GCC de hace unos años que él sí entienda, y con esa la de hoy.',
        ],
      },
      {
        titulo: 'Y a él, quién lo hizo',
        parrafos: [
          'Otro compilador, y a ese, otro. Yendo hacia atrás se llega siempre a un primero que se escribió en un lenguaje distinto o que [tradujo una persona](pascal/a-mano). Si por el camino alguien metió algo que no debía, [puede seguir ahí](caminos).',
        ],
      },
    ],
  },

  'gcc/fuente': {
    apartados: [
      {
        parrafos: [
          'En el dibujo es una sola ficha que se cambia de sitio, porque [las tres veces](caso:tres-etapas) se compila la misma. Es el código de GCC, en C++, en la versión que se quiere tener.',
        ],
      },
      {
        titulo: 'Tocarla a medias lo estropea',
        parrafos: [
          'Si se cambiara una línea entre la segunda etapa y [la tercera](gcc/tres), saldrían distintas y no se sabría por qué. Por eso, cuando alguien cambia algo, se vuelve a empezar por la primera y el cambio va subiendo por las tres.{gcc p. 69}',
        ],
      },
      {
        titulo: 'Un error que las tres se tragan',
        parrafos: [
          'Lo que esté mal escrito aquí pasa a [las tres etapas](caso:iguales-y-mal), y la comparación no lo ve. Con arroba se ha probado. Si se le añade una letra, `@v`, que tendría que valer 11, y se escribe un 12, la segunda y la tercera salen iguales byte a byte, porque el compilador no usa `@v` en su propio código, y los programas que sí la usan se compilan mal.',
          'Para encontrar errores así hay que compilar otros programas y mirar si hacen lo que tienen que hacer.',
        ],
      },
    ],
  },

  'gcc/una': {
    apartados: [
      {
        parrafos: [
          'Esto ya es GCC, y se le puede dar cualquier programa. Ha salido de compilar [la fuente](gcc/fuente) con [el que había](gcc/el-de-antes).',
        ],
      },
      {
        titulo: 'Lento, y sin equivocarse',
        parrafos: [
          'Lo que hace un compilador lo decide su fuente, y lo rápido que va, quien lo ha compilado a él. Por eso esta etapa puede ir despacio y, aun así, lo que escribe es ya lo mismo que escribirá la última.',
        ],
      },
      {
        titulo: 'Compararla con la segunda no dice nada',
        parrafos: [
          'Las dos primeras etapas son [archivos distintos](caso:la-primera-con-la-segunda) y es lo que se espera, porque hacen lo mismo con instrucciones que han escrito dos compiladores diferentes. En arroba, empezando con clang, tampoco coinciden, y las dos funcionan.',
        ],
      },
      {
        titulo: 'De usar y tirar',
        parrafos: [
          'Cuando ya está [la segunda](gcc/dos) no la vuelve a necesitar nadie, y quien ande justo de disco puede pedir que cada etapa se borre en cuanto deje de hacer falta.{gcc p. 69}',
        ],
      },
    ],
  },

  'gcc/dos': {
    apartados: [
      {
        parrafos: [
          'Es el primer GCC con las instrucciones escritas por GCC. La fuente la ha compilado [la primera etapa](gcc/una), y de lo que escribió el compilador de antes aquí ya no queda nada.',
        ],
      },
      {
        titulo: 'Ya se podría usar',
        parrafos: [
          'A `make`, que es quien va encargando las compilaciones, se le puede pedir que pare en esta. Lo que no se sabe todavía es si ha salido bien, porque a la primera la hizo un compilador del que no se sabe mucho, y si la tradujo mal en algún sitio esta puede llevar el estropicio dentro.',
        ],
      },
      {
        titulo: 'Darle el trabajo del que ha salido',
        parrafos: [
          'Compila otra vez la misma fuente, y lo que escribe, [la tercera](gcc/tres), se compara con ella. Lo normal es [que coincidan](caso:tres-etapas). Si no coinciden, a veces es por algo tan tonto como que el compilador [deje escrita la hora](caso:no-salen-iguales).',
        ],
      },
      {
        titulo: 'Instrucciones de otro',
        parrafos: [
          'Sin ella habría que quedarse con la primera, y GCC correría siempre con lo que le escribió el compilador que hubiera ese día.',
        ],
      },
    ],
  },

  'gcc/tres': {
    apartados: [
      {
        parrafos: [
          'Para compilar no la necesita nadie. Es la misma fuente, compilada por [la segunda etapa](gcc/dos), y se hace para [ponerla al lado de la segunda](caso:tres-etapas) y ver si son el mismo archivo.',
        ],
      },
      {
        titulo: 'Por qué tienen que ser iguales',
        parrafos: [
          'A la segunda etapa la ha escrito la primera, y a la tercera, la segunda. La primera y la segunda vienen de la misma fuente, así que hacen lo mismo aunque una vaya más despacio, y a las dos se les ha dado a traducir el mismo texto. Por eso la segunda y la tercera, que son lo que han escrito, tienen que ser el mismo archivo. El manual lo dice de otra manera, y es que lo que escribe GCC no puede depender de cómo se haya compilado él.{gcc p. 70}',
        ],
      },
      {
        titulo: 'Dos sospechosos',
        parrafos: [
          'Si salen distintas, la segunda puede estar mal traducida, y entonces ya no hace lo mismo que la primera. O el compilador deja en lo que escribe algo que cambia cada vez, como [la hora](caso:no-salen-iguales). Con arroba se ha probado con un número distinto en cada ejecución, y basta para que las dos últimas no coincidan.',
        ],
      },
      {
        titulo: 'Iguales no quiere decir sin errores',
        parrafos: [
          'Que coincidan dice que GCC se compila bien a sí mismo, y de los demás programas no dice nada. [Un error en algo que él no usa](caso:iguales-y-mal) pasa las tres etapas sin que se note.',
        ],
      },
    ],
  },

  caminos: {
    apartados: [
      {
        parrafos: [
          'Un compilador puede llevar dentro algo que no está en su fuente, y Ken Thompson enseñó en 1984 cómo se hace. El suyo reconocía el programa de UNIX que pide la contraseña y hacía que aceptara también otra, que él conocía. Y reconocía el código del propio compilador, para volver a meterse dentro.{thompson pp. 762 y 763}',
          'Se quitan esas líneas de la fuente, se vuelve a compilar y siguen dentro. Quien lea la fuente no encontrará nada, porque allí no hay nada.',
        ],
      },
      {
        titulo: 'Llegar al mismo sitio por otro camino',
        parrafos: [
          'Se busca [otro compilador](caminos/otro) del mismo lenguaje, hecho por otra gente, y se le da la fuente. [Lo que sale la compila otra vez](caso:dos-caminos), y eso es lo que se compara con el dudoso.{wheeler §4.2, pp. 32 y 33}',
          'La idea la propuso Henry Spencer en 1998, en un mensaje muy corto, y David Wheeler la demostró en su tesis de 2009.{wheeler §4, p. 30}',
        ],
      },
      {
        titulo: 'Los atajos que no sirven',
        parrafos: [
          'Compilar la fuente [con el propio dudoso](caso:consigo-mismo) copia la trampa, y comparar [después de la primera compilación](caso:demasiado-pronto) da que son distintos aunque no la haya.',
        ],
      },
      {
        titulo: 'Qué puede salir',
        parrafos: [
          'Si [coinciden](caso:dos-caminos), el ejecutable viene de esa fuente. Si [no coinciden](caso:con-una-trampa), hay que buscar qué lleva de más. Y también pueden coincidir y estar mal los dos, si [el otro llevaba la misma trampa](caso:la-misma-trampa) o si [estaba escrita en la fuente](caso:escrita-en-la-fuente).',
        ],
      },
    ],
  },

  'caminos/dudoso': {
    apartados: [
      {
        parrafos: [
          'Te han dado un ejecutable. Dicen que es un compilador de C y que sale de [esta fuente](caminos/fuente). Funciona, y todo lo que has compilado con él parece ir bien.',
        ],
      },
      {
        titulo: 'Mirarlo no ayuda',
        parrafos: [
          'Dentro solo hay instrucciones, muchísimas, y comparar a mano las de un compilador entero con su fuente no es posible en la práctica.{wheeler §2.1, p. 5} El cubo que lleva encima [cuando tiene una trampa](caso:con-una-trampa) está dibujado para que se siga la historia. En la vida real no se ve.',
        ],
      },
      {
        titulo: 'Pedirle que se compile a sí mismo',
        parrafos: [
          'Es lo primero que se hace, y sirve para una cosa. Si le das la fuente y [sale otro idéntico](caso:consigo-mismo), tienes la fuente completa y las mismas opciones con las que se hizo. De la trampa no dice nada, porque un compilador con trampa pasa esta prueba igual que uno limpio.{wheeler §4.2, pp. 34 y 35}',
          'Si no sale idéntico, tampoco tiene por qué haber una trampa. A menudo al dudoso lo compiló [la versión anterior](caso:lo-hizo-el-de-antes), que no escribe las mismas instrucciones, y entonces hace falta también la fuente de esa versión, a la que Wheeler llama el padre. El de confianza compila la del padre, y lo que salga, la del dudoso.{wheeler §4.2, pp. 33 y 34}',
        ],
      },
      {
        titulo: 'Con quién se compara',
        parrafos: [
          'El dudoso se compara byte a byte con [la segunda compilación](caminos/comprobado) del otro camino, que es la primera que tiene que ser igual que él.',
        ],
      },
    ],
  },

  'caminos/fuente': {
    apartados: [
      {
        parrafos: [
          'De todo lo que hay en esta bandeja es lo único que puede leer una persona. Es el texto del que dicen que sale [el dudoso](caminos/dudoso).',
        ],
      },
      {
        titulo: 'Al dudoso no se le pregunta nada',
        parrafos: [
          'La fuente se compila dos veces, la primera con [el de confianza](caminos/otro) y la segunda con [lo que ha salido](caminos/aparte). Como el dudoso no interviene en ninguna, no puede meter nada en este camino.',
        ],
      },
      {
        titulo: 'Una trampa a la vista',
        parrafos: [
          'Si la trampa está escrita aquí, [los dos caminos la llevan y coinciden](caso:escrita-en-la-fuente). Lo que se comprueba es que ese ejecutable sale de este texto, y es verdad que sale. Leerlo queda para ti.{wheeler §4.3, p. 36} Algo se ha ganado, porque leer una fuente se puede y leer un ejecutable no.',
        ],
      },
      {
        titulo: 'La fuente de otra versión',
        parrafos: [
          'Si por error te dan la fuente de otra versión tampoco van a coincidir, y sin que haya ninguna trampa. Que salgan distintos dice que el ejecutable no viene de este texto, y el motivo hay que buscarlo.',
        ],
      },
    ],
  },

  'caminos/otro': {
    apartados: [
      {
        parrafos: [
          'Este compilador lee el mismo lenguaje y no tiene nada que ver con [el dudoso](caminos/dudoso), ni en su código ni en la gente que lo hizo. Compila [la fuente](caminos/fuente) y ahí acaba su trabajo.',
        ],
      },
      {
        titulo: 'De confianza no quiere decir bueno',
        parrafos: [
          'Puede ser lentísimo y escribir instrucciones malas. Puede incluso llevar una trampa, si no estropea esta prueba.{wheeler §4.2 y §4.3, pp. 35 y 36} Basta con que entienda la fuente y no lleve [la misma que el dudoso](caso:la-misma-trampa), y cuanto menos se parezcan los dos, más difícil es que alguien haya podido tocar ambos.',
        ],
      },
      {
        titulo: 'Y por qué no se usa siempre él',
        parrafos: [
          'Porque para el día a día suele ser peor. Va despacio, o le faltan cosas, o cuesta dinero. Además, si todo pasara por él bastaría con atacarlo a él, mientras que usándolo para comprobar, quien quiera engañarte tiene que tocar dos compiladores.{wheeler §4.6, pp. 40 y 41}',
        ],
      },
      {
        titulo: 'Un lenguaje con un solo compilador',
        parrafos: [
          'Si nadie más ha hecho uno, solo queda [compilar el dudoso consigo mismo](caso:consigo-mismo), y así la trampa pasa de uno a otro.',
        ],
      },
    ],
  },

  'caminos/aparte': {
    apartados: [
      {
        parrafos: [
          'Hace lo que dice la fuente, o sea, lo mismo que tendría que hacer [el dudoso](caminos/dudoso). Los bytes son otros, porque la ha compilado [el de confianza](caminos/otro).',
        ],
      },
      {
        titulo: 'Dos traductores buenos no escriben la misma frase',
        parrafos: [
          'Cada compilador elige a su manera las instrucciones, así que al comparar este con el dudoso [saldría distinto](caso:demasiado-pronto) aunque los dos estuvieran limpios. Con arroba se ha hecho, y no coinciden.',
        ],
      },
      {
        titulo: 'Para qué sirve entonces',
        parrafos: [
          'Sirve para compilar una vez más. Escribe lo que escribiría el dudoso si no llevara nada raro, así que se le da la fuente y sale [algo que sí se puede comparar](caminos/comprobado).',
        ],
      },
      {
        titulo: 'Por dónde podría entrar la trampa',
        parrafos: [
          'Este archivo se ha hecho con dos cosas, [la fuente](caso:escrita-en-la-fuente) y [el de confianza](caso:la-misma-trampa). Si no hay trampa en ninguna de las dos, [aquí tampoco](caso:con-una-trampa), y la del dudoso se ha quedado fuera de este camino.',
        ],
      },
    ],
  },

  'caminos/comprobado': {
    apartados: [
      {
        parrafos: [
          'Este es el archivo que se pone al lado [del dudoso](caminos/dudoso). Es la misma fuente otra vez, compilada por [lo que acaba de salir](caminos/aparte).',
        ],
      },
      {
        titulo: 'Por qué aquí sí',
        parrafos: [
          'Los dos son la misma fuente traducida por programas que hacen lo mismo. Es lo que pasa con [las dos últimas etapas de GCC](gcc/tres), con la diferencia de que uno de los dos ha llegado por fuera. Hace falta que el compilador escriba lo mismo cada vez que se le da lo mismo.{wheeler §4.3, p. 36}',
        ],
      },
      {
        titulo: 'Si coincide',
        parrafos: [
          '[El dudoso sale de esa fuente](caso:dos-caminos), y si en ella no hay trampa, en él tampoco, a no ser que [el otro llevara la misma](caso:la-misma-trampa).',
        ],
      },
      {
        titulo: 'Los dos fallos de tcc',
        parrafos: [
          'Cuando no coincide, [hay algo que no viene de la fuente](caso:con-una-trampa), y puede no ser una trampa. A Wheeler le pasó la primera vez que probó con tcc, un compilador de C pequeño, y le costó mucho encontrar por qué. Eran dos fallos de tcc que nadie había puesto a propósito.{wheeler §7.1.2, p. 102}',
        ],
      },
    ],
  },
};
