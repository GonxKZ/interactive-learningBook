/**
 * Lo que se lee de cada pieza. Todas cuentan la misma cuenta, `(1 + 2) * (3 - 4)`, que da −3. Los bytes son los que
 * imprime el programa del capítulo. Los pisos que aguanta la pila, las peticiones al dejar hecho el 1 + 2 y lo que sale
 * al leer un signo como si fuera un número están medidos aparte, con GCC 15 en x86-64.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  nystrom: '15_lib_2014_nystrom_gpp_bytecode',
  abi: '06-2026-itanium-cxx-abi',
  norma: '07-spec-2023-wg21-cpp23-n4950',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  objetos: {
    apartados: [
      {
        parrafos: [
          'La cuenta está partida en siete objetos, los cuatro números y los tres signos. Los paréntesis no salen por ningún lado, porque lo único que decían era qué va con qué, y eso ya se ve en quién señala a quién.',
          'Todos saben contestar a una pregunta, cuánto vales. [El de arriba se la hace a los dos de debajo](caso:de-llamada-en-llamada), que si son signos se la hacen a los suyos, y así se va bajando hasta los números, que ya no preguntan a nadie.',
        ],
      },
      {
        titulo: 'De dónde salen los 160 bytes',
        parrafos: [
          'Cuatro números de 16 son 64 y tres signos de 32 son 96. Como cada uno se pidió por su cuenta, hubo siete peticiones de memoria, y la única manera de llegar a uno es que otro tenga apuntada su dirección. Los hilos de cobre son esas direcciones.',
        ],
      },
      {
        titulo: 'Cambiar un trozo',
        parrafos: [
          'El 1 + 2 da siempre 3, así que se puede dejar hecho. [Se pide un objeto nuevo y se cambia una dirección](caso:la-suma-ya-hecha), la que tenía la multiplicación, y los demás ni se enteran. Habría costado lo mismo en una cuenta de siete mil.',
        ],
      },
      {
        titulo: 'No se pueden guardar tal cual',
        parrafos: [
          'Las direcciones de hoy [no valen en la ejecución de mañana](caso:leido-otro-dia), y estos objetos están llenos de ellas. Al abrir el archivo hay que volver a crearlos uno a uno y unirlos otra vez, que es lo primero que Nystrom le reprocha a esta manera de hacerlo.{nystrom «The Interpreter pattern»}',
        ],
      },
    ],
  },

  'objetos/signo': {
    apartados: [
      {
        parrafos: [
          'Son cuatro bloques de 8 bytes. El dorado es la dirección de [su tabla](objetos/tabla), y los dos de cobre dicen dónde están sus lados. Entre uno y otros va el signo, que es una sola letra y aun así gasta un bloque entero, porque lo que viene detrás son direcciones y tienen que empezar en un múltiplo de 8.',
        ],
      },
      {
        titulo: 'Una respuesta a medias',
        parrafos: [
          'Cuando le preguntan cuánto vale [no lo sabe, y pregunta él](caso:de-llamada-en-llamada). El primer número que le llega lo tiene que guardar mientras espera el segundo, y es lo que pone en los letreros, un «1 + ?» a medio hacer.',
        ],
      },
      {
        titulo: 'Por qué lado empieza',
        parrafos: [
          'En el dibujo, por la izquierda, aunque C++ no lo dice{norma §7.6.1.3, párr. 7} y en el programa del capítulo GCC pregunta antes a la derecha. Con sumas y restas da igual. Pero si un día uno de los lados cambia una variable que el otro lee, la misma regla dará un resultado u otro según con qué compilador se haya hecho el juego.',
        ],
      },
      {
        titulo: 'Cuántos pueden estar esperando',
        parrafos: [
          'En `(1 + 2) * (3 - 4)` no pasan de dos. [En `1 + 2 + 3 + 4` esperan los tres signos a la vez](caso:todo-sumas), porque cada uno tiene a su izquierda todo lo de antes. Uno que espera ocupa 48 bytes de la pila, y como en los 8 MiB que da Linux caben unos 174 000, una suma con medio millón de signos hace que el sistema pare el programa.',
        ],
      },
      {
        titulo: 'Si le falta un lado',
        parrafos: [
          'Alguien escribe `(1 + 2) *` y se va a cenar. Eso hay que verlo al leer la regla, porque si se crea el signo con una dirección a 0 no pasa nada hasta que se calcula, y entonces el programa se para muy lejos de donde estaba el error.',
        ],
      },
    ],
  },

  'objetos/numero': {
    apartados: [
      {
        parrafos: [
          'Aquí se deja de bajar. Son dos bloques, la dirección de su tabla y el número, y [cuando le preguntan contesta lo que tiene](caso:de-llamada-en-llamada) sin llamar a nadie.',
        ],
      },
      {
        titulo: 'La mitad no es el número',
        parrafos: [
          'Quien pregunta tiene una dirección y no sabe si al otro lado va a encontrar un número o un signo. Se lo dicen los 8 primeros bytes de lo que haya, y por eso tienen que llevarlos los dos, aunque en el número ocupen tanto como el número.',
        ],
      },
      {
        titulo: 'Cambiar el 4 por un 5',
        parrafos: [
          '[Se escribe encima](caso:otro-numero) y no hay que avisar a nadie. Tampoco se entera nadie. La resta y la multiplicación no guardaron lo que les salió la otra vez, así que para saber cuánto vale ahora la cuenta hay que volver a preguntar a los siete.',
        ],
      },
      {
        titulo: 'Si en vez de un 4 pone la vida del monstruo',
        parrafos: [
          'Es otra clase, que también mide 16 bytes. En lugar de un número guarda cuál de las variables es, por ejemplo la segunda, y cuando le preguntan va a mirar cuánto vale en ese momento. De ese modo una sola regla sirve para todos los monstruos, aunque a cada uno le quede una vida distinta.',
        ],
      },
    ],
  },

  'objetos/tabla': {
    apartados: [
      {
        parrafos: [
          'Es de los signos, y la señalan los tres. La hace el compilador y va dentro del programa. Delante de `evalua` hay otras dos casillas para el destructor, que no se han dibujado porque al calcular no se miran.{abi §2.5.2}',
        ],
      },
      {
        titulo: 'Cómo sabe la multiplicación a quién llamar',
        parrafos: [
          '[Tiene dos direcciones y no sabe de qué son](caso:de-llamada-en-llamada). Va a la primera, lee los 8 bytes del principio, llega aquí y salta a lo que ponga. Si hubiera encontrado un número, esos 8 bytes la habrían llevado a otra tabla, donde `evalua` es una función que contesta lo que tiene y no pregunta a nadie más.',
        ],
      },
      {
        titulo: 'La división que nadie ha escrito todavía',
        parrafos: [
          'Con una lista de `if` también se podría calcular, pero estaría metida en cada signo y habría que abrirla con cada clase nueva. Pasando por la tabla, la multiplicación que se compiló hoy sirve para la división que alguien escriba el año que viene.',
        ],
      },
      {
        titulo: 'Cada día está en un sitio',
        parrafos: [
          'Dos ejecuciones seguidas del mismo programa la ponen en direcciones distintas. El sistema lo hace adrede, para que quien quiera atacarlo no sepa dónde está nada, y de paso inutiliza [los objetos que se guardaron ayer en un archivo](caso:leido-otro-dia), que traen la dirección de la tabla de ayer.',
        ],
      },
    ],
  },

  variante: {
    apartados: [
      {
        parrafos: [
          'El mismo árbol [de antes](objetos), y ya no hay tablas. En el tipo pone que un nodo es un número, una variable o una operación, y ninguna otra cosa. Cuál de las tres es en cada momento lo dice [un byte](variante/marca).',
        ],
      },
      {
        titulo: 'Por qué ocupa más si no hay tablas',
        parrafos: [
          'Los siete miden lo que el mayor, 32 bytes, y son 224. La marca, con lo que se pierde detrás de ella, gasta los mismos 8 que gastaba la dirección de la tabla, así que en los signos no se gana ni se pierde nada. Los 64 de más salen [de los cuatro números](variante/hueco), a 16 cada uno.',
        ],
      },
      {
        titulo: 'La lista está cerrada',
        parrafos: [
          'Es lo que se compra con esos bytes. Como el compilador sabe todo lo que puede haber en un nodo, si alguien añade una cuarta cosa y se olvida de ella en una función, el programa no compila. Con objetos la habría podido añadir cualquiera, pero nadie tenía la lista.',
        ],
      },
      {
        titulo: 'Sigue bajando de llamada en llamada',
        parrafos: [
          'Cada piso gasta aquí 128 bytes de pila y caben unos 65 000, bastantes menos que los 174 000 de [los objetos](objetos/signo). La suma con medio millón de signos tampoco sale.',
        ],
      },
    ],
  },

  'variante/nodo': {
    apartados: [
      {
        parrafos: [
          'Siempre 32 bytes, y lo que hay en ellos depende de qué le toque ser. En un signo, los 8 primeros son su letra, los 16 siguientes las direcciones de sus lados y los 8 últimos la marca, con lo que sobra detrás. En un número, los 8 primeros son el número y los de en medio no son nada.',
        ],
      },
      {
        titulo: 'Puede pasar de una cosa a otra',
        parrafos: [
          'Para eso tiene que caber la mayor. [La suma se convierte en un 3](caso:la-suma-ya-hecha) sin moverse del sitio, así que no se pide memoria y la multiplicación no tiene que cambiar su dirección. El 1 y el 2 se destruyen solos, porque quien los tenía eran las dos direcciones que acaban de desaparecer.',
        ],
      },
      {
        titulo: 'Por qué los lados no van dentro',
        parrafos: [
          'Dos nodos de 32 bytes no caben en uno de 32. Si cada nodo llevara dentro otros dos, y esos otros dos, no habría número que dijera cuánto mide, mientras que una dirección son 8 bytes señale a lo que señale.',
        ],
      },
      {
        titulo: 'Leer uno como lo que no es',
        parrafos: [
          'Los 8 primeros bytes de la suma son la letra `+`, que es un 43, y siete de relleno, que en la prueba estaban a cero. [Leídos como un número](caso:sin-mirar-la-marca) dan 2.1e-322, y la multiplicación lo da por bueno y contesta otra cosa que también es casi 0. Con `std::get` no puede pasar, porque antes mira la marca y, si no es la que se le ha pedido, lanza una excepción.',
        ],
      },
    ],
  },

  'variante/marca': {
    apartados: [
      {
        parrafos: [
          'Un byte. Un 0 quiere decir número, un 1 variable y un 2 operación, en el orden en que están escritas en el tipo.',
        ],
      },
      {
        titulo: 'Quién la mira',
        parrafos: [
          '`std::visit`, que recibe una función para cada cosa y llama a la que toque. En la suma dice que hay un signo, y entonces los 16 bytes de en medio son dos direcciones. [En el 1 dice que hay un número](caso:sin-mirar-la-marca), y esos mismos 16 [no significan nada](variante/hueco).',
        ],
      },
      {
        titulo: 'Un byte que cuesta ocho',
        parrafos: [
          'Va al final del nodo, y lo que queda detrás se pierde hasta el siguiente múltiplo de 8. En los signos había sitio libre junto a la letra, pero `std::variant` no lo aprovecha. Rust sí, y sus nodos se quedan en 24.',
        ],
      },
      {
        titulo: 'Cuando se hacía a mano',
        parrafos: [
          'En C la marca es un campo como otro cualquiera, y si a quien escribe el programa se le olvida mirarla en un sitio, compila igual. Tomar un número por un signo suele parar el programa, así que se descubre pronto. Al revés es peor, porque sale una cuenta mal hecha y el juego sigue adelante con ella.',
        ],
      },
      {
        titulo: 'Puede que no haya ninguna de las tres',
        parrafos: [
          'Pasa cuando se está cambiando una cosa por otra y salta una excepción a mitad.{norma §22.6.3.6, párr. 2} Lo de antes ya se ha destruido y lo nuevo no ha llegado a hacerse. La marca lo apunta, y quien llame después a `std::visit` recibe otra excepción en vez de un resultado.{norma §22.6.7, párr. 7}',
        ],
      },
    ],
  },

  'variante/hueco': {
    apartados: [
      {
        parrafos: [
          'El número gasta 8 bytes y [la marca](variante/marca), 1. Los otros 23 están por si el nodo fuera un signo, y entre los cuatro números suman 92 bytes, casi el triple de lo que ocupan los números de verdad.',
        ],
      },
      {
        titulo: 'Quién decide lo que mide un nodo',
        parrafos: [
          'La mayor de las tres cosas, que es el signo con sus dos direcciones, 24 bytes. Con la marca son 25, y se redondea al siguiente múltiplo de 8, que es 32.',
        ],
      },
      {
        titulo: 'Aparece y desaparece',
        parrafos: [
          '[Al dejar hecho el 1 + 2](caso:la-suma-ya-hecha) sale uno nuevo donde estaban las dos direcciones. Si más tarde alguien vuelve a poner ahí una cuenta, cabe sin mover nada.',
        ],
      },
      {
        titulo: 'Si una de las tres fuera enorme',
        parrafos: [
          'Bastaría con que uno solo de los casos llevara un texto de 200 bytes para que todos los nodos pasaran de 200, también los números. Lo que se hace es guardar el texto aparte y dejar en el nodo su dirección.',
        ],
      },
      {
        titulo: 'No está a cero',
        parrafos: [
          'Tiene lo que hubiera antes en esa memoria, y [si alguien lo toma por dos direcciones](caso:sin-mirar-la-marca), van a cualquier parte. Tampoco vale para comparar. Dos nodos con el mismo 3 pueden tener estos bytes distintos, y mirarlos byte a byte dice que no son iguales cuando sí lo son.',
        ],
      },
    ],
  },

  array: {
    apartados: [
      {
        parrafos: [
          'Los mismos siete seguidos, en 112 bytes que se piden de una vez. Se ha puesto una condición, que los dos lados de un signo vayan antes que él, y gracias a eso [basta con ir del primero al último](caso:de-izquierda-a-derecha), porque cuando le toca a un signo sus dos números ya están.',
        ],
      },
      {
        titulo: 'Al revés que en la casa',
        parrafos: [
          'En la casa del capítulo anterior, el padre iba antes que sus hijos. Allí lo que se pasaba era una posición, que baja de la casa a la ventana, y aquí es un resultado, que sube de los números al signo. El orden se elige mirando hacia dónde van los datos.',
        ],
      },
      {
        titulo: 'Con medio millón de signos',
        parrafos: [
          'Es un bucle, y no hay unas llamadas esperando dentro de otras. [Por larga que sea la suma](caso:todo-sumas), solo hay una cuenta a medias, así que la que paraba el programa con [los objetos](objetos/signo) y con [`std::variant`](variante) da aquí 500 001.',
        ],
      },
      {
        titulo: 'Quitar dos nodos',
        parrafos: [
          '[Los de detrás se corren](caso:la-suma-ya-hecha), y los signos que se han movido tienen que decir otros números. Con siete se hace en un momento, pero en una regla de mil nodos que alguien está escribiendo habría que repetirlo con cada letra.',
        ],
      },
      {
        titulo: 'Se guarda tal como está',
        parrafos: [
          'No lleva ninguna dirección, y por eso [al leerlo otro día funciona](caso:leido-otro-dia). Si el archivo no es tuyo, repásalo antes de calcular nada, porque un signo que diga que su lado está en el sitio 9000 haría leer muy lejos de aquí.',
        ],
      },
    ],
  },

  'array/numero': {
    apartados: [
      {
        parrafos: [
          'Dos bloques. En el primer byte pone una `n`, que quiere decir que es un número, y los 7 siguientes no se usan. En el bloque de abajo está el 1.',
        ],
      },
      {
        titulo: 'Copiar lo que ya estaba escrito',
        parrafos: [
          '[Cuando le toca, escribe su 1 en los resultados](caso:de-izquierda-a-derecha), y parece trabajo de más, porque el número ya estaba aquí. Se hace por los signos, que así buscan siempre sus dos lados en [el mismo array](array/resultados) y no tienen que mirar si eran números o cuentas.',
        ],
      },
      {
        titulo: 'Un signo no puede estar en este sitio',
        parrafos: [
          'Necesita dos nodos delante. En el 0 y en el 1 hay siempre un número o una variable, y el primer signo puede aparecer en el 2.',
        ],
      },
      {
        titulo: 'Los 16 bytes son los mismos para todos',
        parrafos: [
          'A un número le sobra el sitio de la izquierda y a un signo le sobra el valor. Se podría hacer cada nodo a su medida, pero entonces, para saber dónde empieza el del sitio 5, habría que pasar por los cinco de antes. Midiendo todos 16, empieza en el byte 80.',
        ],
      },
      {
        titulo: 'Si cambia',
        parrafos: [
          'Se vuelve a calcular desde el que ha cambiado hasta el final. [Con el 4](caso:otro-numero) son tres. Con este 1 son los siete, aunque de él solo dependan la suma y la multiplicación.',
        ],
      },
    ],
  },

  'array/signo': {
    apartados: [
      {
        parrafos: [
          'La suma, en el sitio 2. En la tarjeta pone «←0», que es lo que hay en el trozo de cobre, el sitio de su lado izquierdo. Donde con objetos había dos direcciones de 8 bytes hay aquí un número de 4.',
          '[Cuando le toca](caso:de-izquierda-a-derecha) lee los resultados 0 y 1, que son un 1 y un 2, y escribe un 3 en el suyo.',
        ],
      },
      {
        titulo: 'La derecha no la dice',
        parrafos: [
          'Es siempre el de justo antes, porque el lado derecho se escribe entero y acto seguido va el signo, de modo que lo último de ese lado cae pegado a él.',
        ],
      },
      {
        titulo: 'Un sitio antes de lo debido',
        parrafos: [
          'Su lado derecho [pasa a ser lo que haya delante](caso:el-signo-antes-de-tiempo), que es el 1, y hace 1 + 1. Nadie lo nota, y la cuenta da −2. Lo tiene que cuidar quien llena el array, y le basta con no poner nunca un signo sin haber puesto antes sus dos lados.',
        ],
      },
      {
        titulo: 'Cuándo hay que corregir el número',
        parrafos: [
          'Si se muda el array entero, nunca, porque [el sitio 0 es el primero esté donde esté](caso:leido-otro-dia). Si se quita algo de en medio, en todos los signos de detrás que señalaban más allá del hueco. [Al dejar hecho el 1 + 2](caso:la-suma-ya-hecha), la resta pasa de decir 3 a decir 1.',
        ],
      },
    ],
  },

  'array/raiz': {
    apartados: [
      {
        parrafos: [
          'La multiplicación. [Lee el 3 del sitio 2 y el −1 del 5](caso:de-izquierda-a-derecha), y el −3 que escribe es lo que vale la expresión entera.',
        ],
      },
      {
        titulo: 'Por qué es siempre el último',
        parrafos: [
          'Todos los demás son de alguno de sus lados, y los lados van antes. No hace falta guardar en ninguna parte cuál es el de arriba, como había que hacer con [los objetos](objetos), donde perder su dirección era perder el árbol.',
        ],
      },
      {
        titulo: 'Una regla de un solo número',
        parrafos: [
          'Un 5 y nada más. Hay un nodo, el último es él, y sale 5. Si no hay ninguno, el programa del capítulo lee el último resultado de un array vacío y se para, así que hay que decidir antes qué se hace con una regla en blanco.',
        ],
      },
      {
        titulo: 'Se fía de los de antes',
        parrafos: [
          '[Si la suma ha dejado un 2 donde iba un 3](caso:el-signo-antes-de-tiempo), multiplica el 2, porque no tiene con qué compararlo. En el capítulo lo descubre una prueba que hace la misma cuenta de cinco maneras y mira si coinciden.',
        ],
      },
    ],
  },

  'array/resultados': {
    apartados: [
      {
        parrafos: [
          'Otro array, con 8 bytes por nodo. [Cada uno escribe el suyo](caso:de-izquierda-a-derecha), y los signos leen los de sus lados. Son 56 bytes que se piden una vez y sirven para todas las cuentas que vengan después.',
        ],
      },
      {
        titulo: 'Con objetos esto estaba en la pila',
        parrafos: [
          'Allí [cada signo](objetos/signo) guardaba la primera respuesta mientras esperaba la segunda. Aquí no espera nadie, y las respuestas tienen que quedar en alguna parte.',
        ],
      },
      {
        titulo: 'Queda escrito lo de antes',
        parrafos: [
          '[Si el 4 pasa a ser un 5](caso:otro-numero), los resultados del 0 al 3 siguen valiendo, porque un signo solo lee sitios anteriores al suyo y ninguno de esos dependía del 4. Bastaría con empezar por ahí. El programa del capítulo no lo aprovecha, y hace los siete.',
        ],
      },
      {
        titulo: 'Casi todos sobran enseguida',
        parrafos: [
          'Después de la suma, el 1 y el 2 no los vuelve a leer nadie. Si se cuentan los que todavía hacen falta en cada momento, nunca hay más de tres, y guardándolos en una pila de tres huecos los signos no tendrían que decir ni dónde está su izquierda. Es lo que se hace en el apartado que viene.',
        ],
      },
    ],
  },
};
