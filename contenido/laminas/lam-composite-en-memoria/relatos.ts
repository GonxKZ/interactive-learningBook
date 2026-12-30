/**
 * Lo que se lee de cada pieza. Todas cuentan la misma casa, la de `siete.cpp`, en 100, 50 y con dos ventanas. Las
 * peticiones, los bytes, los niveles que aguanta la pila, las vueltas que da la casa metida en su ventana y las líneas
 * que se tocan están contados con GCC 15 en x86-64.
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
          'Lo que hay que averiguar es en qué punto de la pantalla se pinta cada dibujo, y ninguno lo sabe por su cuenta. El cristal sabe que está en el 0, 0 de su ventana, la ventana, que está en el 0, 10 de la casa, y la única que tiene un sitio en la pantalla es la casa, el 100, 50. Así que [se empieza por ella y se va sumando](caso:de-puntero-en-puntero).',
          'Aquí cada cosa es un objeto, y cada grupo tiene un array con las direcciones de los suyos. Como se pidieron uno a uno y cada cual cayó donde había hueco, para ir del primero al siguiente no queda más que seguir los hilos.',
        ],
      },
      {
        titulo: 'Cuando había que preguntar qué era cada cosa',
        parrafos: [
          'Si es un dibujo, píntalo, y si es una ventana, mira lo que tiene dentro. Una función así hay que volver a abrirla cada vez que alguien inventa otra clase de pieza, para añadirle su pregunta. Aquí todas tienen un `coloca`, y la que lleva algo dentro se lo pide a lo de dentro. El artículo lo cuenta visto desde fuera: un Composite trata como un solo objeto a muchos metidos unos en otros.{gamma §3.3, p. 7}',
        ],
      },
      {
        titulo: 'De dónde salen los 256 bytes',
        parrafos: [
          'Tres grupos de 40 bytes y cuatro dibujos de 16 son 184, y lo que falta son los arrays. Cada vector pidió sitio para una dirección, 8 bytes, y al llegar la segunda tuvo que pedir otro para dos, que son 16. Eso da 24 por grupo y 72 entre los tres, y con ellos se llega a los 256 en 13 peticiones.',
          'Avisándole de que van a ser dos, con `hijos.reserve(2)`, cada vector pide una sola vez, y todo se queda en 232 bytes y 10 peticiones.',
        ],
      },
      {
        titulo: 'Cuándo viene bien',
        parrafos: [
          'Cuando la escena cambia mucho, porque [una maceta más](caso:una-maceta) o [una ventana menos](caso:se-quita-una-ventana) solo tocan lo que tienen al lado, mientras que [en el array](array) hay que correr piezas y corregir números. Se paga al colocarlo todo, que obliga a pasar [por diez sitios distintos de la memoria](caso:cuantas-lineas).',
        ],
      },
    ],
  },

  'objetos/casa': {
    apartados: [
      {
        parrafos: [
          'Son 40 bytes, y en ellos no hay ninguna ventana. En el primer renglón está la dirección de una tabla que dice qué función usa cada clase de objeto. La de los grupos no se ha dibujado, pero es como [la de los dibujos](objetos/tabla), que sí se ve. En el segundo va su sitio, y los otros tres son el vector, que por dentro son tres direcciones: dónde empieza [el array de los hijos](objetos/hijos), hasta dónde está usado y hasta dónde llega lo que se pidió.',
        ],
      },
      {
        titulo: 'Lo que le dicen al llamarla',
        parrafos: [
          'El punto en el que está quien la contiene, y como a ella no la contiene nadie [le llega un 0, 0](caso:de-puntero-en-puntero). Le suma su 100, 50 y llama a cada hijo con lo que sale, sin pintar nada.',
          'Una calle sería otro grupo, con cincuenta casas dentro. A esta podría llegarle entonces un 300, 0, y se iría a 400, 50 con todo lo suyo.',
        ],
      },
      {
        titulo: 'Cuando alguien la arrastra',
        parrafos: [
          '[Se cambia un número](caso:se-mueve-la-casa), el 100, y a las ventanas no hay que decirles nada. Su 0, 10 y su 20, 10 están contados desde la casa, así que siguen siendo verdad esté donde esté.',
        ],
      },
      {
        titulo: 'Recién creada',
        parrafos: [
          'Su vector todavía no ha pedido ningún array. El bucle no da ninguna vuelta, no se pinta nada, y no ha hecho falta comprobar aparte si estaba vacía.',
        ],
      },
      {
        titulo: 'La casa dentro de su ventana',
        parrafos: [
          '[Se puede hacer](caso:dentro-de-si-misma), y el compilador no avisa. Al colocarla, la casa llama a la ventana y la ventana vuelve a llamar a la casa, cada vez con 100, 60 más. Como ninguna termina, las que esperan se van amontonando en la pila, que es la memoria que tiene el programa para eso, hasta que no cabe otra. En la prueba dieron unas 65 000 vueltas, y para entonces la casa estaba en la columna 6 543 000.',
          'Por eso un editor en el que se arrastran grupos tiene que mirar, antes de soltar uno encima de otro, que no lo esté metiendo dentro de sí mismo.',
        ],
      },
      {
        titulo: 'Un coche no es un Composite',
        parrafos: [
          'Lleva ruedas dentro, pero a nadie se le ocurre usar una rueda como si fuera un coche. Aquí a un grupo y a un dibujo se les pide lo mismo, y quien lo pide no los distingue.',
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
          'Un objeto mide siempre lo mismo, y cuando se compila no se sabe si la casa va a tener dos ventanas o veinte. Por eso ella solo guarda dónde está el array, que es lo que crece.',
        ],
      },
      {
        titulo: 'Por qué direcciones y no las ventanas',
        parrafos: [
          'En un array todas las casillas miden igual, así que no se pueden mezclar una ventana, que son 40 bytes, y un dibujo, que son 16. Una dirección mide 8 señale a lo que señale, y gracias a eso [un ojo de buey cabe donde había una ventana](caso:otro-hijo).',
        ],
      },
      {
        titulo: 'Cuando no cabe otra',
        parrafos: [
          'Se pide un array mayor, se copian en él las direcciones que había y se devuelve el viejo. [La ventana a la que se le pone una maceta](caso:una-maceta) tenía sitio para dos y pasa a tenerlo para cuatro, porque la biblioteca de GCC pide el doble cada vez, y así queda una casilla libre para lo siguiente. Los dibujos no se han movido de donde estaban.',
        ],
      },
      {
        titulo: 'Al quitar una',
        parrafos: [
          '[La de detrás ocupa su sitio](caso:se-quita-una-ventana), y la ventana que se ha ido se destruye con todo lo suyo. De eso se encarga `unique_ptr`, que es lo que hay de verdad en cada casilla: una dirección que, al desaparecer, destruye lo que señalaba.',
        ],
      },
      {
        titulo: 'Un 0 en una casilla',
        parrafos: [
          'La casa la llama igual, porque el bucle no lo comprueba. El procesador va a leer a la dirección 0, donde no hay nada, y el sistema para el programa. Sale mejor no dejar que entre ninguna que mirarlas todas en cada fotograma.',
        ],
      },
    ],
  },

  'objetos/ventana': {
    apartados: [
      {
        parrafos: [
          'La primera dirección lleva a otro grupo, de la misma clase que [la casa](objetos/casa), con sus 40 bytes, su tabla, su sitio y su vector. El 0, 10 está contado desde la esquina de la casa, así que con él solo no se sabe en qué punto de la pantalla cae.',
        ],
      },
      {
        titulo: 'Suma lo suyo y reparte',
        parrafos: [
          '[Le llega 100, 50](caso:de-puntero-en-puntero), le suma su 0, 10 y llama a los que tiene dentro con 100, 60, en el orden en que los guarda. Si la escena se pinta conforme se recorre, lo último tapa a lo de antes, y por eso la cortina va detrás del cristal.',
        ],
      },
      {
        titulo: 'La casa no sabe que aquí hay algo dentro',
        parrafos: [
          'Ha hecho una llamada y ha esperado a que volviera. Que por el camino se colocaran dos dibujos o dos mil es cosa de la ventana, y se la puede cambiar por [un dibujo suelto](caso:otro-hijo) sin tocar una línea de la casa.',
        ],
      },
      {
        titulo: 'Cuántos grupos caben unos dentro de otros',
        parrafos: [
          'Mientras espera a los de dentro, cada grupo deja apuntado en la pila por dónde iba. Son 64 bytes, y como la pila de Linux suele ser de 8 MiB, caben 131 072 niveles. En la prueba, con 130 000 el programa funciona y con 150 000 se para.',
          'Ninguna casa llega ahí, pero sí [un grupo metido en sí mismo](caso:dentro-de-si-misma) o un archivo hecho para que falle, y quien abra escenas de otros tiene que poner un tope.',
        ],
      },
      {
        titulo: 'No sabe de quién es hija',
        parrafos: [
          'De la casa a la ventana lleva una dirección, y de la ventana a la casa no hay ninguna. Quien quiera borrar lo que se ha pulsado con el ratón necesita llegar al padre, así que tendrá que guardar también esa y cambiarla cada vez que algo pase de un grupo a otro.',
        ],
      },
    ],
  },

  'objetos/dibujo': {
    apartados: [
      {
        parrafos: [
          'Aquí ya no hay nadie más a quien llamar. De los 16 bytes, la mitad es la dirección de [su tabla](objetos/tabla) y la otra mitad, su sitio.',
          '[Al cristal le llega 100, 60](caso:de-puntero-en-puntero), le suma su 0, 0 y se pinta ahí. A la cortina le llega lo mismo, y con su 2, 2 se pinta en 102, 62.',
        ],
      },
      {
        titulo: 'Por qué no es un grupo sin hijos',
        parrafos: [
          'Con una sola clase también saldría, pero cada cristal llevaría un vector vacío y mediría 40 bytes en vez de 16. Y dibujos hay muchos, porque en cuanto cada grupo tiene al menos dos hijos son más que los grupos, aquí cuatro contra tres. En un millón de dibujos se irían 24 MB en no guardar nada.',
        ],
      },
      {
        titulo: 'A un cristal no se le puede meter nada',
        parrafos: [
          'La lista de hijos la tiene solo el grupo. Si estuviera en la clase de la que salen los dos, tampoco habría que distinguirlos al añadir, pero entonces cualquiera podría pedirle a un cristal que guarde una cortina, y habría que decidir si eso falla o no hace nada. Así lo impide el compilador, a cambio de que para añadir algo haya que saber que lo que se tiene delante es un grupo.',
        ],
      },
      {
        titulo: 'El mismo cristal en dos ventanas',
        parrafos: [
          'Cada dibujo tiene un dueño que lo destruye cuando se va, y con dos dueños lo destruirían dos veces. Si el cristal llevara una imagen de un mega, lo que se comparte es la imagen, y cada cristal guarda su sitio. Es lo que se hace en el apartado siguiente con los terrenos del mapa.',
        ],
      },
      {
        titulo: 'Poner uno nuevo',
        parrafos: [
          '[La maceta](caso:una-maceta) cuesta dos peticiones, los 16 bytes suyos y un array mayor para la ventana, porque el que había estaba lleno. Hasta que su dirección no entra en ese array, el objeto existe y no se pinta.',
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
          '[La ventana no lo pregunta](caso:de-puntero-en-puntero). Lee los 8 primeros bytes de su hijo, va a la tabla que digan, coge la tercera casilla y salta adonde ponga. Desde esta tabla se llega a la función que suma y pinta, y desde la de los grupos, a la que reparte. Como en las dos está en la tercera casilla, a la ventana le vale el mismo código para cualquier hijo.',
        ],
      },
      {
        titulo: 'Las dos primeras casillas',
        parrafos: [
          'Son del destructor. Una destruye el objeto y la otra, además, devuelve su memoria.{abi §2.5.2} Esta segunda es la que se usa [al quitar una ventana](caso:se-quita-una-ventana), una vez para ella y otra para cada cosa que tenía dentro.',
        ],
      },
      {
        titulo: 'Un `virtual` que se olvida',
        parrafos: [
          'Si no lo lleva el destructor, esas dos casillas no están. La casa ve a sus hijos como `Nodo` a secas, así que al borrar la ventana destruiría un `Nodo`, que no tiene nada dentro. En la prueba se devuelve la ventana y se quedan sin devolver su array y sus dos dibujos, y el compilador no dice nada ni siquiera con los avisos puestos. Según la norma, un programa así puede hacer cualquier cosa.{norma §7.6.2.9, párr. 3}',
        ],
      },
      {
        titulo: 'Lo que se paga',
        parrafos: [
          'Antes de cada salto hay dos lecturas, una en el hijo y otra aquí. La tabla es la misma para todos y casi siempre está ya en [la caché](linea), pero el hijo muchas veces no, y es a él a quien se espera.',
        ],
      },
    ],
  },

  array: {
    apartados: [
      {
        parrafos: [
          'El mismo árbol sin una sola dirección. Las siete piezas van una detrás de otra, 16 bytes cada una, y en lugar de tener apuntados a sus hijos cada una dice [quién es su padre](array/padre). Son 112 bytes y se piden de una vez.',
        ],
      },
      {
        titulo: 'Con una pasada basta',
        parrafos: [
          '[Se empieza por el sitio 0 y se acaba en el 6](caso:de-principio-a-fin). Cada pieza mira dónde ha caído su padre, le suma lo suyo y lo escribe [en la otra tira](array/pantalla). Como no hay una llamada dentro de otra, da igual que haya dos niveles o doscientos mil.',
        ],
      },
      {
        titulo: 'La regla que nadie comprueba',
        parrafos: [
          'Cada padre tiene que ir antes que sus hijos. [Con una ventana detrás de su cristal](caso:hijo-antes-que-padre), él lee una posición que todavía no se ha calculado, y el programa sigue como si nada.',
        ],
      },
      {
        titulo: 'Cuesta cambiarlo',
        parrafos: [
          'Para [quitar una ventana](caso:se-quita-una-ventana) hay que correr a todas las de detrás y corregir los números que se han quedado viejos. Con siete no es nada, pero con un millón, borrar la primera son 16 MB que mover.',
          'Tampoco puede haber piezas de distinto tamaño, así que si una lámpara necesita guardar su color, o crecen todas o el color va a otro array.',
        ],
      },
      {
        titulo: 'Sigue siendo un árbol',
        parrafos: [
          'Los arcos que hay encima son los mismos seis hilos que [en los objetos](objetos) van de los grupos a sus hijos, vistos desde el hijo. [Cambia una ventana por un ojo de buey](caso:otro-hijo) y saldrán los mismos dibujos en los mismos sitios con las dos maneras.',
        ],
      },
    ],
  },

  'array/casa': {
    apartados: [
      {
        parrafos: [
          'En la columna del sitio 0 está todo lo que se sabe de la casa: su padre, su 100, su 50 y un byte que dice si es un dibujo. En ella dice que no.',
        ],
      },
      {
        titulo: 'Por qué son 16 bytes y no 13',
        parrafos: [
          'Tres números de 4 y un byte suman 13. Pero un número de 4 bytes se guarda en un múltiplo de 4, y si la ventana empezara en el 13 su padre no caería bien, así que se dejan tres bytes sin usar y empieza en el 16. En la fila «dibujo» son los tres más oscuros que siguen al suyo.',
        ],
      },
      {
        titulo: 'El −1',
        parrafos: [
          'Quiere decir que no tiene padre, y vale para eso porque los sitios se numeran desde 0 y ninguno se llama así. [Antes de ir a buscar al padre](caso:de-principio-a-fin), el bucle mira que el número no sea negativo. Aquí lo es, y la casa se queda en su 100, 50.',
          'Si alguien cambia el `int` por un `unsigned`, el −1 se guarda como 4 294 967 295, que ya no es negativo, y el programa va a leer a 34 GB de aquí.',
        ],
      },
      {
        titulo: 'Con un 1 en su lugar',
        parrafos: [
          'Es [meter la casa en su ventana](caso:dentro-de-si-misma), y aquí el programa no se para, porque el bucle da siete vueltas pase lo que pase. Lo que hace la casa es leer dónde cayó [la ventana](array/ventana) en el fotograma anterior y colocarse a partir de ahí, de modo que en cada uno se va 100 columnas a la derecha. A sesenta fotogramas por segundo, en medio segundo está a tres mil.',
        ],
      },
      {
        titulo: 'Mover las siete con un número',
        parrafos: [
          '[El 100 pasa a 106](caso:se-mueve-la-casa) y no hay que avisar a nadie, porque las otras seis leerán el sitio nuevo cuando les toque.',
        ],
      },
      {
        titulo: 'La casa de al lado',
        parrafos: [
          'Tendría también un −1, y en esta calle estaría en el sitio 7, delante de lo suyo. La regla pide que el padre vaya antes que sus hijos, y no que las casas vayan todas al principio.',
        ],
      },
    ],
  },

  'array/ventana': {
    apartados: [
      {
        parrafos: [
          'Hay dos, en los sitios 1 y 4, y cada una mide lo mismo que [la casa](array/casa) y que [un cristal](array/dibujo), con los mismos cuatro datos. Que son grupos se sabe solo porque su byte dice que no son dibujos.',
        ],
      },
      {
        titulo: 'Sin llamar a nadie',
        parrafos: [
          '[El padre de la primera es el 0](caso:de-principio-a-fin), que se acaba de colocar en 100, 50. Le suma su 0, 10, escribe 100, 60 y ahí termina, porque no sabe quiénes son los suyos.',
        ],
      },
      {
        titulo: 'Encontrar a sus hijos',
        parrafos: [
          'Los de la primera son los que tienen un 1, y para saber cuáles hay que recorrer el array. Para colocarlos no hace falta, y para borrarla sí, aunque es rápido si van todos detrás de ella, con el cristal en el 2 y la cortina en el 3. En el 4 empieza ya la otra ventana.',
        ],
      },
      {
        titulo: 'Qué números cambian al borrarla',
        parrafos: [
          '[Se van los sitios 1, 2 y 3](caso:se-quita-una-ventana) y las de detrás se corren tres, así que a cada número de padre que sea mayor que 3 hay que restarle 3. La otra ventana dice 0 y se queda igual, mientras que sus dos dibujos decían 4 y ahora tienen que decir 1.',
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
          'Son cuatro, un cristal y una cortina en cada ventana. El primer cristal está en el sitio 2, su padre es el 1, y tiene levantado el byte que dice que se pinta.',
          '[Cuando le toca](caso:de-principio-a-fin), la ventana ya está en 100, 60, y con su 0, 0 escribe otra vez 100, 60. La cortina, que va detrás, suma su 2, 2 y escribe 102, 62. Es lo mismo que salía con objetos.',
        ],
      },
      {
        titulo: 'Ahora sí se pregunta qué es',
        parrafos: [
          'Lo hace un `if` que mira ese byte, y con él sobra [la tabla](objetos/tabla), que eran 8 bytes en cada dibujo y dos lecturas. Con dos clases de pieza va muy bien. Con veinte habría ahí una lista de veinte casos que abrir cada vez que se inventa otra, y para no tenerla se hicieron los objetos.',
        ],
      },
      {
        titulo: 'Un fotograma por detrás',
        parrafos: [
          'Le pasa si está antes que su ventana. [En el primer fotograma](caso:hijo-antes-que-padre) lee un 0, 0 y se pinta en la esquina de la pantalla. En el segundo lee lo que quedó escrito en el primero, cae en su sitio y parece que se ha arreglado solo, hasta que la casa se mueve y él se queda atrás.',
        ],
      },
      {
        titulo: 'Uno que llega más tarde',
        parrafos: [
          '[La maceta](caso:una-maceta) se pone al final, en el sitio 7, con un 1 en su padre, y como la ventana está antes la regla se cumple. Lo que se ha perdido es que estuvieran juntos, y para borrar esa ventana ya no basta con quitar tres sitios seguidos.',
        ],
      },
    ],
  },

  'array/padre': {
    apartados: [
      {
        parrafos: [
          'Son 4 bytes con un número de sitio. En el cristal y en la cortina pone 1, y en el sitio 1 está su ventana. Los arcos del dibujo van de cada pieza al sitio que dice ese número.',
        ],
      },
      {
        titulo: 'Del número a la posición',
        parrafos: [
          'En [la otra tira](array/pantalla) cada posición son 8 bytes, así que la del sitio 1 empieza a 8 del principio y la del 4, a 32. Con una multiplicación y una suma [ya se puede leer](caso:de-principio-a-fin).',
        ],
      },
      {
        titulo: 'Sigue valiendo si el array se muda',
        parrafos: [
          '[Al añadir la maceta](caso:una-maceta) no cabían ocho piezas, de modo que el vector pidió sitio para catorce, copió las siete que había y devolvió el de antes. A quien tuviera guardada la dirección de una ya no le sirve,{norma §24.3.11.5, párr. 2} mientras que el 1 sigue siendo el 1. Por lo mismo se puede escribir en un archivo y abrirlo otro día.',
        ],
      },
      {
        titulo: 'Deja de valer si las piezas se corren',
        parrafos: [
          'El número dice un sitio, y no quién está en él. [Al quitar la primera ventana](caso:se-quita-una-ventana), dos dibujos siguen diciendo 4 cuando ya solo quedan cuatro piezas, de la 0 a la 3. El programa lee lo que haya detrás de la tira, lo suma y continúa, y la cortina sale en cualquier parte.',
        ],
      },
      {
        titulo: 'La mitad que una dirección, y al revés',
        parrafos: [
          'Con 4 bytes se llega al sitio 2 147 483 647, y como un array así de largo mediría 34 GB, hay de sobra.',
          'Los hilos de los objetos iban del padre a sus hijos, y este número, del hijo a su padre. Para colocar una pieza lo único que hace falta es saber dónde ha caído el suyo, y eso es lo que lleva apuntado.',
        ],
      },
    ],
  },

  'array/pantalla': {
    apartados: [
      {
        parrafos: [
          'Un punto por pieza, en el mismo orden que ellas, así que lo que hay en el 2 es del cristal. Son 56 bytes, y se vuelven a escribir enteros en cada fotograma.',
        ],
      },
      {
        titulo: 'Se lee mientras se escribe',
        parrafos: [
          '[La ventana deja aquí su 100, 60](caso:de-principio-a-fin), y el cristal y la cortina, que van detrás, lo cogen. En [los objetos](objetos/casa) ese punto lo llevaba la llamada, y como aquí no hay llamadas tiene que quedar escrito en algún sitio.',
        ],
      },
      {
        titulo: 'Por qué no se escribe encima del x y el y',
        parrafos: [
          '[El primer fotograma sale bien](caso:escribir-encima), aunque a la ventana se le haya cambiado su 0, 10 por 100, 60. En el siguiente se le vuelve a sumar lo de la casa y pasa a 200, 110, y el cristal se va a 300, 170. Tampoco se puede volver atrás, porque el 0, 10 no está ya en ninguna parte.',
        ],
      },
      {
        titulo: 'Un número que cambia y siete puntos que escribir',
        parrafos: [
          '[Al mover la casa](caso:se-mueve-la-casa) hay que volver a colocarlas todas, y si no se mueve nada, también. Se podría apuntar cuáles han cambiado y saltarse las demás, pero Fabian recuerda unas diapositivas de Tony Albrecht en las que no salía a cuenta. Hacer el cálculo eran 12 ciclos, y si el procesador adivinaba mal si tocaba hacerlo perdía 23 o 24.{fabian «Lazy evaluation for the masses»}',
        ],
      },
      {
        titulo: 'El fallo que no se ve con la casa quieta',
        parrafos: [
          'Un hijo que va antes que su padre [lee lo del fotograma anterior](caso:hijo-antes-que-padre), y mientras nada se mueva los dos fotogramas dicen lo mismo. Para cazarlo, mientras se prueba, se puede llenar la tira de −9999 antes de cada pasada, y lo que se coloque mal saldrá volando de la pantalla.',
        ],
      },
    ],
  },

  linea: {
    apartados: [
      {
        parrafos: [
          'La memoria no da los bytes de uno en uno. Cuando el procesador pide el padre de la casa le traen los 64 bytes en los que está, y se queda con ellos por si luego pide los de al lado. Eso es una línea, y como en el array caben cuatro piezas en cada una, [al pedir la casa han venido también la ventana, el cristal y la cortina](caso:de-principio-a-fin).',
        ],
      },
      {
        titulo: 'Las que hay que traer',
        parrafos: [
          '[Para el array, dos](caso:cuantas-lineas), y otra para la tira de la pantalla.',
          'Con objetos son diez trozos que, recién creados, caen cerca y están en siete líneas. En la prueba se pidieron antes doscientas mil cosas de otros tamaños y se devolvió la mitad, y entonces la misma casa queda repartida en once o doce. Son más que trozos porque uno de 40 bytes puede empezar en una línea y acabar en la siguiente.',
        ],
      },
      {
        titulo: 'Esperar de una en una',
        parrafos: [
          'En un Pentium M, lo que está en la caché más cercana tarda 3 ciclos y lo que hay que traer de la memoria, 240.{drepper §3.2, p. 16} Con [objetos](objetos/ventana), además, no se puede adelantar nada, porque hasta que no llega la ventana no se sabe dónde está su array, y hasta que no llega el array no se sabe dónde están sus dibujos. En el array la siguiente está al lado, y el procesador la va pidiendo por su cuenta.',
        ],
      },
      {
        titulo: 'Con siete piezas da igual',
        parrafos: [
          'Esta casa cabe de sobra en la caché de cualquier procesador, y después del primer fotograma está todo dentro, sea con objetos o en un array. Se nota cuando la escena es tan grande que no cabe y en cada fotograma hay que traerla otra vez.',
        ],
      },
    ],
  },
};
