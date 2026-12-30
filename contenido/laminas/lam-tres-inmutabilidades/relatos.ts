/**
 * Lo que se lee de cada pieza, en el orden en que se explica. Se va de mesa en mesa, y cada una empieza en lo que le
 * faltaba a la anterior. Las notas son las de `mediana`, el primer programa del capítulo, y los bytes salen de los que
 * hay en `ejemplos/inmutabilidad`. La prueba de la lámina comprueba que sigan saliendo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  java: '09-2026-jls27',
  js: '05-2020-wirfsbrock-eich-hopl4-javascript-first-20-years',
  datos: '08-guide-2026-python-datamodel',
  tipos: '09-2026-python-library-stdtypes',
  okasaki: '09-1996-okasaki-purely-functional-data-structures-thesis',
  mit: 'mit-6851-lec1',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  nombre: {
    apartados: [
      {
        parrafos: [
          'La primera mesa es de Java. A una variable `final` se le puede dar valor una sola vez,{java §4.12.4, p. 103} y el que tiene `notas` es la dirección de [la lista](lista). En el dibujo es el taco de cobre, y la chincheta que lleva encima dice que esa dirección ya no se cambia. [Intenta darle la lista de junio](caso:otra-lista-para-el-nombre) y verás que el programa no llega ni a compilar.',
          'Después [ordena las notas en las tres mesas](caso:ordenar-en-las-tres). En esta, la chincheta sigue puesta y la flecha no se ha movido, y aun así Ana ha pasado de un 7 a un 4.',
        ],
      },
      {
        titulo: 'Lo que se ahorra quien lee',
        parrafos: [
          'En una función de cien líneas, cada vez que aparece una variable hay que acordarse de si por el camino le han dado otro valor. Si es `final`, se mira la línea en la que se declara y ya está, porque de las demás se encarga el compilador. La especificación dice que sirve para dejar constancia de que no va a cambiar, y que ayuda a evitar errores.{java §4.12.4, p. 104}',
          'También se puede declarar vacía y llenarla más abajo. El compilador sigue todos los caminos por los que puede ir el programa, y no lo da por bueno si en alguno se le dan dos valores o se lee antes de que tenga uno.{java §16, p. 745} Y hay un sitio en el que Java no deja elegir. Si una variable de una función se usa en otra función escrita dentro de ella, tiene que ser `final`, o portarse como si lo fuera.{java §15.27.2, p. 734}',
        ],
      },
      {
        titulo: 'Con un número protege más que con una lista',
        parrafos: [
          'Un 7 cabe en la propia variable, así que al sujetarla queda sujeto el 7. De una lista solo cabe la dirección, y la especificación avisa de que el objeto que hay al otro lado se puede cambiar igual, y los arrays también.{java §4.12.4, p. 103} Como en el programa se escribe lo mismo en los dos casos, es fácil esperar de más. En JavaScript pasa otro tanto con `const`, que fija el nombre{js p. 111} y deja ordenar el array.',
        ],
      },
      {
        titulo: 'De la chincheta no queda nada al ejecutar',
        parrafos: [
          'Todo el trabajo lo ha hecho el compilador. Un programa que ordena estas cinco notas, compilado con `final` y sin él, da dos archivos iguales byte a byte, y la máquina que lo ejecuta no puede saber cuál es cuál. Con los campos de un objeto es distinto, porque en ellos sí queda apuntado, y sirve para que otro hilo no los vea a medio rellenar.{java §17.5, p. 796}',
        ],
      },
    ],
  },

  lista: {
    apartados: [
      {
        parrafos: [
          'Al final de la flecha hay un `ArrayList`, una fila de sitios en los que se puede escribir. No lleva ninguna chincheta, así que cualquiera que tenga su dirección puede cambiar una nota, quitarla o ponerlas todas en otro orden. [A la variable](nombre) no le afecta, porque la lista sigue estando donde ella dice.',
        ],
      },
      {
        titulo: 'A la función le llega la misma',
        parrafos: [
          '[Deja que las ordene `mediana`](caso:la-funcion-ordena). Al llamarla se crea una variable para ella y se le da el valor del argumento,{java §8.4.1, p. 291} que en este caso es una dirección. Las notas no se copian. Durante un rato hay dos nombres para la misma lista, y lo que se hace por uno se ve por el otro.',
          'Cuando la función termina, su variable desaparece, pero la lista se queda como ella la dejó. Quien escribió `mediana` pensaba en encontrar el valor de en medio, y puede que ni se le ocurriera que la lista fuese de alguien.',
        ],
      },
      {
        titulo: 'Por qué se ordena sin hacer otra',
        parrafos: [
          'Si la lista es solo tuya, ordenarla en su sitio es lo mejor, ya que las notas se mueven dentro de ella y no hace falta otra igual de grande. Con la de Python la documentación da ese mismo motivo, y cuenta que `sort` no devuelve nada a propósito, para que quien lo use se acuerde de que ha cambiado la suya.{tipos «Lists»}',
          'Quien no lo tenga claro puede [ordenar una copia](caso:ordenar-una-copia). Con cinco notas da igual, y con cien mil son cien mil direcciones copiadas cada vez que alguien pida la mediana, también cuando a quien la pide ya no le importaba el orden.',
        ],
      },
      {
        titulo: 'Nadie sabe quién más la tiene',
        parrafos: [
          'A una lista le pueden llegar una flecha o trescientas, y en ella no se apunta de dónde vienen. Mirando una función no hay manera de saber si alguien va a cambiarle la lista entre una línea y la siguiente, y hay que leer todo lo que la usa. En la segunda mesa eso se arregla de otra forma, porque lo que hay en ella es [un objeto que no se deja cambiar](objeto), y entonces da lo mismo cuántos lo tengan.',
        ],
      },
    ],
  },

  clase: {
    apartados: [
      {
        parrafos: [
          'Aquí ya estamos en Python, donde a cualquier variable se le puede dar otro valor cuando se quiera. `clase` tiene la dirección de [una tupla](objeto), y su taco no lleva chincheta. Lo que no va a cambiar está al final de la flecha, justo al revés que en [la mesa de al lado](nombre).',
        ],
      },
      {
        titulo: 'La tupla que parece crecer',
        parrafos: [
          'Las tuplas no se pueden alargar, y sin embargo [`clase += (22,)`](caso:una-tupla-mas-larga), que le añade el número del aula, no da ningún error. Python hace otra tupla con tres huecos, copia en ella lo que había en la primera{tipos «Common Sequence Operations»} y le da su dirección a `clase`. La de dos sigue como estaba, y si no la tenía nadie más, se libera.',
          'Con una lista, esa misma línea alarga la que hay.{tipos «Mutable Sequence Types»} La diferencia se nota cuando otra variable tenía también la dirección, porque la lista la verán más larga las dos, y con la tupla, la otra se queda con la de dos huecos. Por eso un `+=` no se entiende del todo hasta que se mira qué hay al otro lado.',
        ],
      },
      {
        titulo: 'Con los números lo haces todos los días',
        parrafos: [
          'Si `x` vale 7 y se escribe `x += 1`, el 7 no se convierte en un 8. Los números de Python son objetos que no cambian, igual que los textos y las tuplas,{datos §3.1} y lo que ocurre es que `x` pasa a señalar a otro. A quien tuviera el 7 no le llega ninguna noticia, y tampoco le hace falta.',
        ],
      },
      {
        titulo: 'De uno en uno sale caro',
        parrafos: [
          'Cada tupla nueva copia las direcciones de la anterior. Hacer así una de cien mil huecos, añadiendo uno cada vez, son casi 5000 millones de copias, y para el doble de huecos, cuatro veces esa cantidad. La documentación aconseja ir llenando una lista,{tipos «Common Sequence Operations»} de la que luego se saca la tupla de una vez.',
        ],
      },
    ],
  },

  objeto: {
    apartados: [
      {
        parrafos: [
          'Una tupla es una fila de huecos que se llenan al crearla. Esta tiene dos, uno con el nombre de la clase y otro con la dirección de [las notas](dentro). Una vez hecha, Python no tiene ninguna orden que sirva para escribir en ellos, y por eso llevan los dos su chincheta.',
        ],
      },
      {
        titulo: 'Se queja al ejecutar, y puede ser tarde',
        parrafos: [
          'En la mesa de Java protestaba el compilador, antes de empezar. Aquí lo hace la propia tupla cuando alguien intenta escribir en ella, así que un fallo de estos puede pasarse meses en una línea por la que casi nunca se pasa. Y cuando llega el error, a veces ya se ha hecho una parte. [Escribe `clase[1] += [6]`](caso:sumar-desde-el-hueco) y verás un `TypeError` con el 6 ya puesto.',
        ],
      },
      {
        titulo: 'Se le puede dejar a cualquiera',
        parrafos: [
          'Si en los huecos solo hubiera números y textos, esta tupla se podría dar a cualquier función, o a otro hilo, sin pensarlo dos veces. Lo que reciben es su dirección, 8 bytes, y con ella no pueden estropearle nada a nadie. Las copias por si acaso, que eran [el remedio de la primera mesa](lista), dejan de hacer falta.',
        ],
      },
      {
        titulo: 'Tampoco cambia de tamaño',
        parrafos: [
          'Los huecos van pegados al resto del objeto, porque se sabe desde el principio cuántos son. En CPython una tupla de dos ocupa 64 bytes y una de tres, 72. Una lista tiene que poder crecer, así que guarda sus elementos en otro bloque de memoria, que se cambia por uno mayor cuando se llena.',
        ],
      },
      {
        titulo: 'Igual hoy y distinta mañana',
        parrafos: [
          'La referencia de Python avisa de que la palabra tiene trampa. Una tupla que lleva una lista se sigue llamando inmutable, porque contiene siempre los mismos objetos, aunque uno de ellos cambie y al imprimirla salga otra cosa.{datos §3.1} Dos tuplas que ahora son iguales pueden dejar de serlo dentro de un rato, sin que nadie haya escrito en ninguna.',
        ],
      },
    ],
  },

  dentro: {
    apartados: [
      {
        parrafos: [
          'Lo que hay al otro lado del segundo hueco es una lista corriente, y que la haya guardado [una tupla](objeto) no la cambia en nada. El sitio vacío del final es de verdad. Para estas cinco notas CPython ha reservado seis sitios, y la lista ocupa 104 bytes con cinco y con seis, hasta que con la séptima tiene que buscar un bloque mayor.',
        ],
      },
      {
        titulo: 'Una línea que hace dos cosas',
        parrafos: [
          'En [`clase[1] += [6]`](caso:sumar-desde-el-hueco) hay dos trabajos. Primero se alarga la lista, que lo admite, y después se guarda su dirección en el hueco, que no lo admite. Da igual que sea la misma dirección que ya había, porque la tupla no llega a mirar lo que le dan. Si se escribe `clase[1].append(6)` no hay nada que guardar, y el 6 entra sin una sola queja.',
        ],
      },
      {
        titulo: 'Hasta dónde llega una tupla',
        parrafos: [
          'Llega a sus huecos, y a partir de ahí cada objeto tiene sus propias reglas. Para que Ana conserve su 7 en esta mesa hay que [poner las notas en otra tupla](caso:notas-en-otra-tupla), y si alguna de ellas fuera también una lista, seguir sujetando hasta el fondo. Quien quiera la mediana tendrá que pedirle a `sorted` una lista nueva, ya ordenada.',
          '`tuple(notas)` copia cinco direcciones y ningún número. Si lo que le dan ya es una tupla, devuelve esa misma,{tipos «Tuples»} así que se puede usar siempre que haya una duda sin miedo a copiar dos veces.',
        ],
      },
      {
        titulo: 'La dirección que se quedó fuera',
        parrafos: [
          'Aunque nadie escriba nunca a través de la tupla, la lista se hizo antes que ella, y la variable con la que se hizo puede seguir teniendo su dirección. [Ordénala por ahí](caso:ordenarla-por-fuera) y le cambiarás las notas a la clase con una línea en la que la clase ni se nombra. La copia tiene que hacerse al crear la tupla, que es el único momento en el que se sabe seguro que las notas están bien.',
        ],
      },
      {
        titulo: 'Por su culpa la tupla no sirve de clave',
        parrafos: [
          'Las tuplas valen como claves de un diccionario, que decide dónde guardar cada una haciendo cuentas con lo que contiene. Una lista podría cambiar después y dejar la clave en un sitio que ya no es el suyo, así que Python se niega a hacer la cuenta y da un `TypeError`, con la lista sola y también con la tupla que la lleva dentro.{tipos «Immutable Sequence Types»}',
        ],
      },
    ],
  },

  'version-vieja': {
    apartados: [
      {
        parrafos: [
          'En la mesa grande las notas van en una lista enlazada. Cada nodo tiene una nota y la dirección del siguiente, y el último no señala a nadie. La variable `antes` guarda la dirección del primero, y con eso tiene la lista entera, porque a los demás se llega de uno en uno.',
          'Todos los nodos llevan chincheta. Por aquí se van a encontrar siempre las mismas cinco notas, haga lo que haga [la otra versión](version-nueva). Cuando [se ordenan](caso:ordenar-en-las-tres), Ana sigue teniendo aquí su 7.',
        ],
      },
      {
        titulo: 'Tener un antes no es lo normal',
        parrafos: [
          'Al cambiar una lista de las otras mesas, la que había se pierde, y quien la necesitara tenía que haberla copiado a tiempo. Okasaki llama efímeras a las estructuras que solo tienen una versión en cada momento, y persistentes a las que permiten usar varias.{okasaki p. 2} Esta es de las segundas, y no hay que hacer nada para que lo sea, aparte de no escribir nunca en un nodo.',
        ],
      },
      {
        titulo: 'Para volver atrás se cambia una dirección',
        parrafos: [
          '[Deshaz el cambio](caso:deshacer) y verás que no se rehace ninguna nota. Un programa de dibujo puede ir guardando la dirección de cada versión y volver a la que quiera, sin tener que saber cómo se deshace un borrado o un giro. También se puede seguir desde una versión antigua, y [sacar dos distintas de la misma lista](caso:dos-siguientes) sin que ninguna se entere de lo que hace la otra. Cuando una estructura deja hacer esto, se dice que su persistencia es total.{mit §2.2, p. 2}',
        ],
      },
      {
        titulo: 'Guardarla ocupa sitio',
        parrafos: [
          'Mientras un nombre llegue a esta versión, sus nodos no se pueden liberar. [Suelta `antes`](caso:soltar-la-de-antes) y se irán los que eran solo suyos. En un programa que guarde versiones y se olvide de soltarlas, la memoria va subiendo un poco con cada cambio, y como todos los datos son correctos, cuesta caer en la cuenta de por qué.',
        ],
      },
    ],
  },

  'version-nueva': {
    apartados: [
      {
        parrafos: [
          'Llega alguien a la clase con un 6, y hay que [añadir su nota](caso:una-nota-mas). Se hace un nodo que lleva el 6 y que señala al de Ana, y `ahora` pasa a guardar su dirección. Con eso ya hay una lista de seis notas, y en [la de cinco](version-vieja) no ha escrito nadie.',
        ],
      },
      {
        titulo: 'Lo que cuesta depende de dónde se toque',
        parrafos: [
          'Delante es siempre un nodo, haya cinco notas o cien mil. [Cambiar la de Eva](caso:corregir-la-tercera), que va la tercera, son tres, porque el 4 tiene la dirección del nodo viejo de Eva y hay que hacer otro 4, y lo mismo le ocurre después al 7. Con la última serían los cinco. En una lista de cien mil, tocar una nota de en medio serían 50 000 nodos, y entonces conviene cambiar de forma y usar un árbol, que es lo que viene después en el capítulo.',
          'Al [ordenarlas](caso:ordenar-en-las-tres) también se hacen cinco, y de los de antes no se aprovecha ninguno, porque ninguna nota tiene ya detrás lo que tenía.',
        ],
      },
      {
        titulo: 'Se hace aparte y se enseña acabada',
        parrafos: [
          'Los nodos nuevos se preparan sin que nadie los vea, y `ahora` se muda cuando están todos. Quien lea por ese nombre se encuentra la versión anterior completa o la nueva completa, y nunca una a medias. Si el programa falla cuando ya ha hecho el 10 y le faltan el 4 y el 7, no hay nada que arreglar, porque la dirección que todos usan es la de siempre.',
        ],
      },
      {
        titulo: 'Un solo nombre que se mueve',
        parrafos: [
          'Para que un programa avance, algo tiene que cambiar en él, y aquí ha quedado reducido a una dirección. No lleva chincheta, y por ahí pueden seguir entrando los problemas. Si [dos hilos parten de la misma versión](caso:dos-hilos-a-la-vez) y cada uno hace la suya, el segundo que guarde su dirección en `ahora` borra la del primero. Los nodos están todos bien, y aun así se ha perdido una nota.',
          'Para que no ocurra, el segundo tiene que [mirar `ahora` en la misma operación en la que guarda](caso:mirar-antes-de-guardar). Si ya no está donde lo leyó, tira su nodo y hace otro a partir de la versión nueva. Repetirlo no estropea nada, porque el nodo que tira no lo había visto nadie.',
        ],
      },
    ],
  },

  comun: {
    apartados: [
      {
        parrafos: [
          'Siguiendo `antes` se leen cinco notas, y siguiendo `ahora`, seis. Suman once, pero en la memoria hay seis nodos, porque los cinco de esta fila son de las dos versiones. [La nueva](version-nueva) ha puesto solamente lo que faltaba.',
        ],
      },
      {
        titulo: 'Sin chinchetas no se podría',
        parrafos: [
          'Quítale la suya al nodo de Ana y [escribe un 4](caso:escribir-en-un-nodo). Quien guardaba la versión de antes ha perdido el 7 por algo que se ha hecho en la otra, y se ha vuelto a [la lista de la primera mesa](lista), con dos nombres para lo mismo y nadie avisado. Para tener dos versiones de una lista en la que se puede escribir hay que copiarla entera.',
        ],
      },
      {
        titulo: 'Se comparte siempre el final',
        parrafos: [
          'Un nodo vale para las dos versiones si su nota y todo lo que tiene detrás son iguales en ambas. Al [cambiar la nota de Eva](caso:corregir-la-tercera) se quedan fuera el suyo y todos los que llegaban a él, y siguen valiendo el 5 y el 8. Las flechas van de lo nuevo a lo viejo, de modo que a un nodo no hay que avisarle cuando empieza a usarlo otra versión.',
          'De paso, se ve enseguida qué ha cambiado de una versión a la otra. Se van leyendo las dos a la vez, y al llegar al 5, que es el mismo nodo en ambas, se puede parar, porque de ahí en adelante no hay ninguna diferencia.',
        ],
      },
      {
        titulo: 'De qué están hechos estos nodos',
        parrafos: [
          'En el programa del capítulo, cada nodo es una tupla con dos huecos, la nota y la dirección del resto. Se parece a [la de la segunda mesa](objeto), salvo que aquí lo que hay en los huecos tampoco cambia, y se puede bajar así hasta el último nodo sin encontrar nada en lo que escribir.',
          'Tantos objetos sueltos se pagan. Las cinco notas ocupan 320 bytes puestas así, y en una lista corriente ocupaban 104. Para leer la quinta hay que pasar por las cuatro de delante, mientras que en la otra se va directamente a su sitio. Si solo hace falta la última versión y nadie más tiene la lista, una corriente sale mejor.',
        ],
      },
    ],
  },
};
