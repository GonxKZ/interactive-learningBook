/**
 * Lo que se lee de cada pieza. Todas cuentan la misma casa, la de `siete.cpp`, en 100, 50 y con dos ventanas. Las
 * peticiones, los bytes, los niveles que aguanta la pila y las líneas que se tocan están contados con GCC 15 en x86-64.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  gamma: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop',
  fabian: '15_lib_2018_fabian_dodbook_08_optimisations',
  drepper: 'drepper-2007-memory',
  abi: '06-2026-itanium-cxx-abi',
  norma: '07-spec-2023-wg21-cpp23-n4950',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  objetos: {
    apartados: [
      {
        parrafos: [
          'Lo que hay que averiguar es en qué punto de la pantalla se pinta cada dibujo. El cristal solo sabe que está en el 0, 0 de su ventana. La ventana, que está en el 0, 10 de la casa, y la casa, que está en 100, 50. [Se empieza por la casa y se va sumando](caso:de-puntero-en-puntero).',
          'Aquí cada cosa es un objeto y cada grupo tiene un array con las direcciones de los suyos. Se han pedido uno a uno y están donde había hueco, así que para ir del primero al siguiente no queda más que seguir los hilos.',
        ],
      },
      {
        titulo: 'Antes había que preguntar qué era cada cosa',
        parrafos: [
          'Si es un dibujo, píntalo. Si es una ventana, mira lo que tiene dentro. Con cada clase nueva se volvía a abrir esa función para añadir otra pregunta. Ahora todas tienen un `coloca`, y la que lleva algo dentro se lo pide a lo de dentro. El artículo lo cuenta así, un Composite trata como un solo objeto a muchos metidos unos en otros.{gamma §3.3, p. 7}',
        ],
      },
      {
        titulo: 'De dónde salen los 256 bytes',
        parrafos: [
          'Tres grupos de 40 y cuatro dibujos de 16 son 184. Faltan los arrays. Cada vector pidió sitio para una dirección, 8 bytes, y al llegar la segunda pidió otro para dos, 16. Son 24 por grupo y 72 entre los tres. En total, 256 bytes en 13 peticiones.',
          'Si se le avisa de que van a ser dos, con `hijos.reserve(2)`, pide una vez y se queda en 232 bytes y 10 peticiones.',
        ],
      },
      {
        titulo: 'Cuándo viene bien',
        parrafos: [
          'Cuando la escena cambia mucho. [Una maceta más](caso:una-maceta) o [una ventana menos](caso:se-quita-una-ventana) solo tocan lo que tienen al lado. [En el array](array) hay que correr piezas y corregir números. A cambio, para colocarlo todo hay que pasar [por diez sitios distintos de la memoria](caso:cuantas-lineas).',
        ],
      },
    ],
  },

  'objetos/casa': {
    apartados: [
      {
        parrafos: [
          'Por aquí se empieza. Son 40 bytes. En el primer renglón está la dirección de su tabla, la de los grupos, que no se ha dibujado. En el segundo, su sitio. Los otros tres son el vector, que por dentro son tres direcciones: dónde empieza [el array de los hijos](objetos/hijos), hasta dónde está usado y hasta dónde llega lo que se pidió.',
        ],
      },
      {
        titulo: 'Qué hace cuando la llaman',
        parrafos: [
          'Recibe el punto en el que está quien la contiene. [A la casa le llega 0, 0](caso:de-puntero-en-puntero), porque no la contiene nadie. Le suma su 100, 50 y llama a cada hijo con lo que sale. Ella no pinta nada.',
          'Una calle sería otro grupo, con cincuenta casas dentro. A esta podría llegarle entonces un 300, 0, y se iría a 400, 50 con todo lo suyo.',
        ],
      },
      {
        titulo: 'Cuando alguien la arrastra',
        parrafos: [
          '[Se cambia un número](caso:se-mueve-la-casa), el 100. A las ventanas no hay que decirles nada. Su 0, 10 y su 20, 10 están contados desde la casa y siguen siendo verdad.',
        ],
      },
      {
        titulo: 'Un grupo vacío',
        parrafos: [
          'Es lo que hay justo después de crearlo en el editor. Su vector todavía no ha pedido ningún array, el bucle no da ninguna vuelta y no se pinta nada. No hace falta comprobarlo.',
        ],
      },
      {
        titulo: 'La casa dentro de su ventana',
        parrafos: [
          'Se puede hacer, y el compilador no avisa. Al colocarla, la casa llama a la ventana, la ventana llama a la casa, y siguen así hasta que se acaba la pila y el sistema para el programa. Un editor en el que se arrastran grupos tiene que mirarlo antes de soltar uno encima de otro.',
        ],
      },
      {
        titulo: 'Llevar cosas dentro no basta',
        parrafos: [
          'Un coche lleva ruedas y no es un Composite, porque a nadie se le ocurre usar una rueda como si fuera un coche. Aquí a un grupo y a un dibujo se les pide lo mismo, y quien lo pide no los distingue.',
        ],
      },
    ],
  },

  'objetos/hijos': {
    apartados: [
      {
        parrafos: [
          'Dos direcciones, una por ventana, en 16 bytes que se pidieron aparte. [La casa](objetos/casa) las coge en orden y [llama a la que haya en cada una](caso:de-puntero-en-puntero).',
        ],
      },
      {
        titulo: 'Por qué no están dentro de la casa',
        parrafos: [
          'Un objeto mide siempre lo mismo, y al compilar no se sabe si la casa va a tener dos ventanas o veinte. Así que ella guarda dónde está el array, y lo que crece es el array.',
        ],
      },
      {
        titulo: 'Por qué direcciones y no las ventanas',
        parrafos: [
          'En un array todas las casillas miden igual. Una ventana son 40 bytes y un dibujo, 16, y no se pueden poner mezclados. Una dirección mide 8 señale a lo que señale. Por eso [un ojo de buey cabe donde había una ventana](caso:otro-hijo).',
        ],
      },
      {
        titulo: 'Cuando no cabe otra',
        parrafos: [
          'Se pide un array mayor, se copian las direcciones que había y se devuelve el viejo. La biblioteca de GCC pide el doble cada vez. [La ventana a la que se le pone una maceta](caso:una-maceta) tenía sitio para dos y pasa a tenerlo para cuatro. Queda una casilla libre para lo siguiente. Los dibujos no se han movido.',
        ],
      },
      {
        titulo: 'Al quitar una',
        parrafos: [
          '[La de detrás ocupa su sitio](caso:se-quita-una-ventana), y la ventana que se ha ido se destruye con todo lo suyo. De eso se encarga `unique_ptr`, que es lo que hay de verdad en cada casilla.',
        ],
      },
      {
        titulo: 'Si en una hay un 0',
        parrafos: [
          'La casa la llama igual. El procesador va a leer a la dirección 0, donde no hay nada, y el sistema para el programa. El bucle no lo comprueba. Es mejor no dejar que entre ninguna que mirarlas todas en cada fotograma.',
        ],
      },
    ],
  },

  'objetos/ventana': {
    apartados: [
      {
        parrafos: [
          'La primera dirección lleva a otro grupo, de la misma clase que [la casa](objetos/casa). También son 40 bytes con su tabla, su sitio y su vector. El 0, 10 está contado desde la esquina de la casa, así que solo con él no se sabe en qué punto de la pantalla cae.',
        ],
      },
      {
        titulo: 'Cuando le toca',
        parrafos: [
          '[Le llega 100, 50](caso:de-puntero-en-puntero), le suma su 0, 10 y llama a los suyos con 100, 60, en el orden en que los tiene. Si la escena se pinta conforme se recorre, lo último tapa a lo de antes. Por eso la cortina va detrás del cristal.',
        ],
      },
      {
        titulo: 'La casa no sabe que aquí hay algo dentro',
        parrafos: [
          'Ha hecho una llamada y ha esperado a que volviera. Que por el camino se colocaran dos dibujos o dos mil es cosa de la ventana. Se la puede cambiar por [un dibujo suelto](caso:otro-hijo) sin tocar una línea de la casa.',
        ],
      },
      {
        titulo: 'Cuántos grupos caben unos dentro de otros',
        parrafos: [
          'Mientras espera a los de dentro, cada grupo deja apuntado en la pila por dónde iba. Son 64 bytes. La pila de Linux suele ser de 8 MiB, y 8 MiB entre 64 son 131 072 niveles. Con 130 000 el programa funciona y con 150 000 se para. Ninguna casa llega ahí. Un archivo hecho para que falle sí, y quien abra escenas de otros tiene que poner un tope.',
        ],
      },
      {
        titulo: 'No sabe de quién es hija',
        parrafos: [
          'De la casa a la ventana lleva una dirección. De la ventana a la casa no hay ninguna. Para borrar lo que se ha pulsado con el ratón hace falta llegar al padre, y entonces se guarda también esa, y hay que cambiarla cada vez que algo pasa de un grupo a otro.',
        ],
      },
    ],
  },

  'objetos/dibujo': {
    apartados: [
      {
        parrafos: [
          'Aquí ya no hay nadie más a quien llamar. Son 16 bytes, 8 con la dirección de [su tabla](objetos/tabla) y 8 con su sitio.',
          '[Al cristal le llega 100, 60](caso:de-puntero-en-puntero). Suma su 0, 0 y se pinta ahí. A la cortina le llega lo mismo, y con su 2, 2 se pinta en 102, 62.',
        ],
      },
      {
        titulo: 'Por qué no es un grupo sin hijos',
        parrafos: [
          'Con una sola clase también saldría. Pero cada cristal llevaría un vector vacío y mediría 40 bytes en vez de 16. Si cada grupo tiene al menos dos hijos hay más dibujos que grupos, y aquí son cuatro y tres. Con un millón de dibujos serían 24 MB que no guardan nada.',
        ],
      },
      {
        titulo: 'A un cristal no se le puede meter nada',
        parrafos: [
          'La lista de hijos la tiene solo el grupo. Se podría haber puesto en la clase de la que salen los dos, para no tener que distinguirlos tampoco al añadir. Entonces cualquiera podría pedirle a un cristal que guarde una cortina, y habría que decidir si eso falla o no hace nada. Así lo impide el compilador. A cambio, para añadir algo hay que saber que lo que se tiene delante es un grupo.',
        ],
      },
      {
        titulo: 'El mismo cristal en dos ventanas',
        parrafos: [
          'Tampoco se puede. Cada dibujo tiene un dueño, que lo destruye cuando se va, y con dos lo destruirían dos veces. Si el cristal llevara una imagen de un mega, se comparte la imagen y cada uno guarda su sitio. Es lo que se hace en el apartado siguiente con los terrenos del mapa.',
        ],
      },
      {
        titulo: 'Poner uno nuevo',
        parrafos: [
          '[La maceta](caso:una-maceta) son dos peticiones, los 16 bytes suyos y un array mayor para la ventana, que tenía lleno el que había. Hasta que su dirección no está en ese array, el objeto existe y no se pinta.',
        ],
      },
    ],
  },

  'objetos/tabla': {
    apartados: [
      {
        parrafos: [
          'Las direcciones de las funciones de los dibujos, en un array que el compilador deja escrito en el programa. Hay uno para todos, y por eso los cuatro hilos acaban aquí. Los grupos tienen otro con las suyas.',
        ],
      },
      {
        titulo: 'Así se sabe que era un dibujo',
        parrafos: [
          '[La ventana no lo pregunta](caso:de-puntero-en-puntero). Lee los 8 primeros bytes de su hijo, va a la tabla que digan, coge la tercera casilla y salta adonde ponga. Desde esta tabla se llega a la función que suma y pinta. Desde la de los grupos, a la que reparte. En las dos está en la tercera casilla, y a la ventana le vale el mismo código para cualquier hijo.',
        ],
      },
      {
        titulo: 'Las dos primeras casillas',
        parrafos: [
          'Son del destructor. Una destruye el objeto y la otra, además, devuelve su memoria.{abi §2.5.2} La segunda se usa [al quitar una ventana](caso:se-quita-una-ventana), una vez para ella y otra para cada cosa que tenía dentro.',
        ],
      },
      {
        titulo: 'Si el destructor no es virtual',
        parrafos: [
          'Faltarían esas dos casillas. La casa ve a sus hijos como `Nodo` a secas, y al borrar la ventana destruiría un `Nodo`. En la prueba se devuelve la ventana, y se quedan sin devolver su array y sus dos dibujos. El compilador no dice nada, ni siquiera con los avisos puestos. Según la norma, un programa así puede hacer cualquier cosa.{norma §7.6.2.9, párr. 3}',
        ],
      },
      {
        titulo: 'Lo que se paga',
        parrafos: [
          'Dos lecturas antes de cada salto, una en el hijo y otra aquí. La tabla es la misma para todos y casi siempre está ya en [la caché](linea). El hijo muchas veces no, y es a él a quien se espera.',
        ],
      },
    ],
  },

  array: {
    apartados: [
      {
        parrafos: [
          'El mismo árbol sin una sola dirección. Las siete piezas van una detrás de otra, 16 bytes cada una, y en vez de tener a sus hijos cada una dice [quién es su padre](array/padre). Son 112 bytes y se piden de una vez.',
        ],
      },
      {
        titulo: 'Con una pasada basta',
        parrafos: [
          '[Se empieza por el sitio 0 y se acaba en el 6](caso:de-principio-a-fin). Cada pieza mira dónde ha caído su padre, le suma lo suyo y lo escribe [en la otra tira](array/pantalla). No hay una llamada dentro de otra, así que da igual que haya dos niveles o doscientos mil.',
        ],
      },
      {
        titulo: 'Hay que cumplir una regla',
        parrafos: [
          'Cada padre va antes que sus hijos. Nadie lo comprueba. [Si una ventana está detrás de su cristal](caso:hijo-antes-que-padre), el cristal lee una posición que todavía no se ha calculado, y el programa sigue como si nada.',
        ],
      },
      {
        titulo: 'Cuesta cambiarlo',
        parrafos: [
          'Para [quitar una ventana](caso:se-quita-una-ventana) hay que correr a todas las de detrás y corregir los números que se han quedado viejos. Con siete no es nada. Con un millón, borrar la primera son 16 MB que mover.',
          'Tampoco puede haber piezas de distinto tamaño. Si una lámpara necesita guardar su color, o crecen todas o el color va a otro array.',
        ],
      },
      {
        titulo: 'Sigue siendo un árbol',
        parrafos: [
          'Los arcos que hay encima son los mismos seis hilos que [en los objetos](objetos) van de los grupos a sus hijos, vistos desde el hijo. Al [cambiar una ventana por un ojo de buey](caso:otro-hijo) salen los mismos dibujos en los mismos sitios con las dos maneras.',
        ],
      },
    ],
  },

  'array/casa': {
    apartados: [
      {
        parrafos: [
          'El sitio 0. En la columna está todo lo que se sabe de la casa: su padre, su 100, su 50 y un byte que dice si es un dibujo. En ella dice que no.',
        ],
      },
      {
        titulo: 'Por qué son 16 bytes y no 13',
        parrafos: [
          'Tres números de 4 y un byte suman 13. Pero un número de 4 bytes se guarda en un múltiplo de 4, y si la ventana empezara en el 13, su padre no caería bien. Se dejan tres bytes sin usar y empieza en el 16. Son los tres más oscuros de la fila «dibujo».',
        ],
      },
      {
        titulo: 'El −1',
        parrafos: [
          'Quiere decir que no tiene padre. Los sitios se numeran desde 0, y ninguno se llama así. [Antes de ir a buscar al padre](caso:de-principio-a-fin), el bucle mira que el número no sea negativo. Aquí lo es, y la casa se queda en su 100, 50.',
          'Si alguien cambia el `int` por un `unsigned`, el −1 se guarda como 4 294 967 295. Ya no es negativo, y el programa va a leer a 34 GB de aquí.',
        ],
      },
      {
        titulo: 'Si se mueve',
        parrafos: [
          '[El 100 pasa a 106](caso:se-mueve-la-casa) y no hay que avisar a nadie. Las otras seis leerán el sitio nuevo cuando les toque.',
        ],
      },
      {
        titulo: 'Con más de una casa',
        parrafos: [
          'Cada una tiene su −1 y va delante de lo suyo. En una calle, la segunda estaría en el sitio 7. La regla pide que el padre vaya antes que sus hijos, y no que las casas vayan todas al principio.',
        ],
      },
    ],
  },

  'array/ventana': {
    apartados: [
      {
        parrafos: [
          'El sitio 1. Mide lo mismo que [la casa](array/casa) y que [un cristal](array/dibujo), y tiene los mismos cuatro datos. Que es un grupo se sabe porque su byte dice que no es un dibujo.',
        ],
      },
      {
        titulo: 'Cuando le toca',
        parrafos: [
          '[Su padre es el 0](caso:de-principio-a-fin), que se acaba de colocar en 100, 50. Le suma su 0, 10 y escribe 100, 60. No llama a nadie, porque no sabe quiénes son los suyos.',
        ],
      },
      {
        titulo: 'Encontrar a sus hijos',
        parrafos: [
          'Hay que recorrer el array y ver cuáles tienen un 1. Para colocarlos no hace falta. Para borrarla sí, y es rápido si van todos detrás de ella, el cristal en el 2 y la cortina en el 3. En el 4 empieza ya la otra ventana.',
        ],
      },
      {
        titulo: 'Si se borra',
        parrafos: [
          '[Se van los sitios 1, 2 y 3](caso:se-quita-una-ventana) y las de detrás se corren tres. A cada número de padre que sea mayor que 3 hay que restarle 3. La otra ventana dice 0 y se queda igual. Sus dos dibujos decían 4 y ahora tienen que decir 1.',
        ],
      },
      {
        titulo: 'Una sin nada dentro',
        parrafos: [
          'Ocupa sus 16 bytes y se coloca en cada fotograma, aunque no pinte nada. Con [objetos](objetos/ventana) pasaba lo mismo, y ocupaba 40.',
        ],
      },
    ],
  },

  'array/dibujo': {
    apartados: [
      {
        parrafos: [
          'El cristal, en el sitio 2. Su padre es el 1 y tiene levantado el byte que dice que se pinta.',
          '[Cuando le toca](caso:de-principio-a-fin), la ventana ya está en 100, 60. Suma su 0, 0 y escribe 100, 60. La cortina va detrás, suma su 2, 2 y escribe 102, 62. Es lo mismo que salía con objetos.',
        ],
      },
      {
        titulo: 'Ahora sí se pregunta qué es',
        parrafos: [
          'Lo hace un `if` que mira ese byte. Sustituye a [la tabla](objetos/tabla), que eran 8 bytes en cada dibujo y dos lecturas. Con dos clases de pieza va muy bien. Con veinte, ahí habría una lista de veinte casos que abrir cada vez que se inventa otra, y para no tenerla se hicieron los objetos.',
        ],
      },
      {
        titulo: 'Si está antes que su ventana',
        parrafos: [
          '[En el primer fotograma](caso:hijo-antes-que-padre) lee un 0, 0 y se pinta en la esquina de la pantalla. En el segundo lee lo que quedó escrito en el primero y cae en su sitio. Parece que se ha arreglado solo. Pero va siempre un fotograma por detrás, y en cuanto la casa se mueve se queda atrás.',
        ],
      },
      {
        titulo: 'Uno que llega más tarde',
        parrafos: [
          '[La maceta](caso:una-maceta) se pone al final, en el sitio 7, con un 1 en su padre. La ventana está antes y la regla se cumple. Lo que se ha perdido es que estuvieran juntos. Para borrar esa ventana ya no basta con quitar tres sitios seguidos.',
        ],
      },
    ],
  },

  'array/padre': {
    apartados: [
      {
        parrafos: [
          '4 bytes con un número de sitio. En el cristal y en la cortina pone 1, y en el sitio 1 está su ventana. Los arcos van de cada pieza al sitio que dice ese número.',
        ],
      },
      {
        titulo: 'Del número a la posición',
        parrafos: [
          'En [la otra tira](array/pantalla) cada posición son 8 bytes. La del sitio 1 empieza a 8 del principio y la del 4, a 32. Una multiplicación, una suma y [ya se puede leer](caso:de-principio-a-fin).',
        ],
      },
      {
        titulo: 'Sigue valiendo si el array se muda',
        parrafos: [
          '[Al añadir la maceta](caso:una-maceta) no cabían ocho piezas. El vector pidió sitio para catorce, copió las siete que había y devolvió el de antes. Si alguien tenía guardada la dirección de una, ya no le sirve.{norma §24.3.11.5, párr. 2} El 1 sigue siendo el 1. Por lo mismo se puede escribir en un archivo y abrirlo otro día.',
        ],
      },
      {
        titulo: 'Deja de valer si las piezas se corren',
        parrafos: [
          'El número dice un sitio, y no quién está en él. [Al quitar la primera ventana](caso:se-quita-una-ventana), dos dibujos siguen diciendo 4. Solo quedan cuatro piezas, de la 0 a la 3. El programa lee lo que haya detrás de la tira, lo suma y continúa, y la cortina sale en cualquier parte.',
        ],
      },
      {
        titulo: 'Ocupa la mitad que una dirección',
        parrafos: [
          'Con 4 bytes se llega al sitio 2 147 483 647. Un array así de largo mediría 34 GB, así que hay de sobra.',
          'Lleva en sentido contrario que los hilos de los objetos. Allí se iba del padre a sus hijos, y aquí del hijo a su padre. Para colocar es justo lo que hace falta.',
        ],
      },
    ],
  },

  'array/pantalla': {
    apartados: [
      {
        parrafos: [
          'Otro array, con un punto por pieza y en el mismo orden. Lo que hay en el 2 es del cristal. Son 56 bytes, y se vuelven a escribir enteros en cada fotograma.',
        ],
      },
      {
        titulo: 'Se lee mientras se escribe',
        parrafos: [
          '[La ventana deja aquí su 100, 60](caso:de-principio-a-fin), y el cristal y la cortina, que van detrás, lo cogen. En [los objetos](objetos/casa) ese punto lo llevaba la llamada. Aquí no hay llamadas y tiene que quedar escrito en algún sitio.',
        ],
      },
      {
        titulo: 'Por qué no se escribe encima del x y el y',
        parrafos: [
          '[El primer fotograma sale bien](caso:escribir-encima). A la ventana se le cambia su 0, 10 por 100, 60. En el siguiente se le vuelve a sumar lo de la casa y pasa a 200, 110, y el cristal se va a 300, 170. El 0, 10 no está ya en ninguna parte.',
        ],
      },
      {
        titulo: 'Un número que cambia y siete puntos que escribir',
        parrafos: [
          '[Al mover la casa](caso:se-mueve-la-casa) hay que volver a colocarlas todas. Y si no se mueve nada, también. Se podría apuntar cuáles han cambiado y saltarse las demás. Fabian recuerda unas diapositivas de Tony Albrecht en las que no salía a cuenta. Hacer el cálculo eran 12 ciclos, y si el procesador adivinaba mal si tocaba hacerlo perdía 23 o 24.{fabian «Lazy evaluation for the masses»}',
        ],
      },
      {
        titulo: 'El fallo que no se ve con la casa quieta',
        parrafos: [
          'Si un hijo va antes que su padre, [lo que lee es del fotograma anterior](caso:hijo-antes-que-padre). Con la casa quieta, los dos dicen lo mismo. Para cazarlo, mientras se prueba, se puede llenar la tira de −9999 antes de cada pasada. Lo que se coloque mal saldrá volando de la pantalla.',
        ],
      },
    ],
  },

  linea: {
    apartados: [
      {
        parrafos: [
          'La memoria no da los bytes de uno en uno. Cuando el procesador pide el padre de la casa le traen los 64 bytes en los que está, y se queda con ellos por si luego pide los de al lado. Eso es una línea. En el array caben cuatro piezas en cada una, y [al pedir la casa han venido también la ventana, el cristal y la cortina](caso:de-principio-a-fin).',
        ],
      },
      {
        titulo: 'Las que hay que traer',
        parrafos: [
          '[Para el array, dos](caso:cuantas-lineas). Hay otra para la tira de la pantalla.',
          'Con objetos son diez trozos. Recién creados caen cerca y están en siete líneas. En la prueba se pidieron antes doscientas mil cosas de otros tamaños y se devolvió la mitad, y entonces la misma casa queda repartida en once o doce. Son más que trozos porque uno de 40 bytes puede empezar en una línea y acabar en la siguiente.',
        ],
      },
      {
        titulo: 'Esperar de una en una',
        parrafos: [
          'En un Pentium M, lo que está en la caché más cercana tarda 3 ciclos y lo que hay que traer de la memoria, 240.{drepper §3.2, p. 16} Con [objetos](objetos/ventana), además, no se puede adelantar nada. Hasta que no llega la ventana no se sabe dónde está su array, y hasta que no llega el array no se sabe dónde están sus dibujos. En el array la siguiente está al lado, y el procesador la va pidiendo por su cuenta.',
        ],
      },
      {
        titulo: 'Con siete piezas da igual',
        parrafos: [
          'Esta casa cabe de sobra en la caché de cualquier procesador. Después del primer fotograma está todo dentro, sea con objetos o en un array. Se nota cuando la escena es tan grande que no cabe, y en cada fotograma hay que traerla otra vez.',
        ],
      },
    ],
  },
};
