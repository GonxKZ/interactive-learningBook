/**
 * Lo que se lee de cada pieza. Los tamaños salen de `arrays-vectores-y-listas/por-dentro` y las capacidades, de
 * `arrays-vectores-y-listas/capacidades`; el orden de los pasos, del código de libstdc++ 15. Lo que hace `v[12]` está probado
 * con GCC 15.2, y lo que hace `free` con una cabecera pisada, con glibc 2.43 y sin optimizar. Las demás cuentas se rehacen con
 * los nueve números del dibujo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  norma: '07-spec-2026-wg21-cpp26-n5050',
  zen4: 'amd-2023-sog-zen4-57647',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  vector: {
    apartados: [
      {
        parrafos: [
          'Esto es lo que hay en la variable `v`: tres direcciones de 8 bytes, 24 en total. Los números están en otro sitio de la memoria, en el [trozo](trozo), y estas tres direcciones dicen dónde [empieza](vector/inicio), hasta dónde [se ha usado](vector/fin) y dónde [acaba](vector/tope).',
        ],
      },
      {
        titulo: 'Por qué los números van fuera',
        parrafos: [
          'El compilador tiene que saber cuánto mide una variable antes de que el programa empiece, y entonces nadie sabe cuántos números habrá. Así que el objeto mide siempre 24 bytes, con tres números o con tres millones, y lo que crece está en otra parte.',
        ],
      },
      {
        titulo: 'Cómo te lo puedes encontrar',
        parrafos: [
          '[Recién creado](caso:desde-cero) no tiene trozo, y las tres direcciones valen 0. Lo normal es que tenga sitio, y entonces [meter un número al final](caso:meter-uno-al-final) es escribirlo y correr una dirección, pero si está lleno [el siguiente no cabe](caso:el-noveno-no-cabe) y hay que mudarse a un trozo mayor.',
        ],
      },
      {
        titulo: 'Copiarlo es copiarlo todo',
        parrafos: [
          '`auto w = v;` pide otro trozo y copia los nueve números, porque si copiara solo las tres direcciones los dos vectores usarían el mismo trozo, y el primero que se destruyera se lo quitaría al otro. `std::move(v)` sí le da a `w` las tres direcciones, y por eso cuesta lo mismo con nueve números que con nueve millones.',
        ],
      },
      {
        titulo: 'Un trozo sin nadie que diga dónde está',
        parrafos: [
          'El trozo son solo bytes. Sin estas tres direcciones, el programa no sabría dónde encontrarlo ni cuántos números hay en él, y tampoco podría liberarlo.',
        ],
      },
    ],
  },

  'vector/inicio': {
    apartados: [
      {
        parrafos: [
          'Con la dirección del primer número se llega a cualquiera, porque el de la posición `i` está `8 · i` bytes más allá. [El cuarto](caso:el-cuarto-en-cada-una), que es el de la posición 3, está 24 bytes detrás del primero, y la cuenta es la misma con nueve números o con nueve millones.',
          'Por eso se empieza a contar en 0. La posición dice cuántos números hay que saltarse, y para llegar al primero no hay que saltarse ninguno.',
        ],
      },
      {
        titulo: 'Pedir una posición que no existe',
        parrafos: [
          '[Con `v[12]`](caso:leer-una-casilla-libre) y nueve números dentro sale la dirección de [una casilla](trozo/libres) que nadie ha escrito. La norma pide que la posición sea menor que `size()`.{norma §23.2.4, párr. 122} Una biblioteca de las llamadas endurecidas tiene que comprobarlo y parar el programa, y en las demás el comportamiento queda sin definir.{norma §16.3.2.4, párr. 3.5}',
          'Lo he probado con GCC 15.2. Si no se le pide que optimice, su biblioteca lo comprueba y el programa se para ahí mismo. Con `-O2` ya no lo mira, así que `v[12]` da lo que hubiera en la casilla y el programa sigue, a no ser que se compile también con `-D_GLIBCXX_ASSERTIONS`. `v.at(12)` compara siempre antes de leer, y lanza `std::out_of_range`.{norma §23.2.4, párr. 127}',
        ],
      },
      {
        titulo: 'Solo cambia en una mudanza',
        parrafos: [
          'Meter y sacar números no cambia esta dirección mientras quepan. Una mudanza sí, y quien la hubiera guardado por su cuenta [se queda con la antigua](caso:el-noveno-no-cabe), que lleva a un trozo ya liberado.',
        ],
      },
    ],
  },

  'vector/fin': {
    apartados: [
      {
        parrafos: [
          'Justo detrás del último número está la primera [casilla libre](trozo/libres), y esta es su dirección, la que devuelve `end()`. Con nueve números queda 9 · 8 = 72 bytes detrás del [principio](vector/inicio).',
          'El objeto no guarda en ningún sitio cuántos números hay. Cuando el programa pide `size()`, se resta el principio de esta dirección, salen 72 bytes, y entre 8 son 9.',
        ],
      },
      {
        titulo: 'Quién la mueve',
        parrafos: [
          '[`push_back`](caso:meter-uno-al-final) escribe donde ella dice y la adelanta 8 bytes. `pop_back` la atrasa otros 8 y no borra nada, así que el número sigue escrito en su casilla, que ha vuelto a ser libre.',
        ],
      },
      {
        titulo: 'Por qué señala un sitio en el que no hay nada',
        parrafos: [
          'Señalando al sitio de detrás es fácil saber cuándo parar. El recorrido suma 8 cada vez y [acaba cuando llega a esta dirección](caso:recorrer-el-vector), sin llevar la cuenta de por cuántos va. Si el vector está vacío, el principio y el fin son la misma y el bucle no da ni una vuelta.',
          'Se puede comparar con ella, pero leer lo que hay ahí es el error de quien escribe `<=` donde iba `<`.',
        ],
      },
    ],
  },

  'vector/tope': {
    apartados: [
      {
        parrafos: [
          'Aquí acaba lo reservado, y desde el [fin de lo usado](vector/fin) hasta esta dirección están las [casillas libres](trozo/libres). Si se le resta el [principio](vector/inicio) salen 128 bytes, que entre 8 son 16, y eso es `capacity()`.',
        ],
      },
      {
        titulo: 'Para qué se mira',
        parrafos: [
          'Cada `push_back` empieza comparando las dos últimas direcciones del objeto. [Si son distintas](caso:meter-uno-al-final) queda sitio, y [si son la misma](caso:el-noveno-no-cabe) no cabe ni uno más. Sin esta dirección no habría con qué comparar, y el número se escribiría fuera del [trozo](trozo), encima de lo que hubiera detrás.',
        ],
      },
      {
        titulo: 'Moverla a propósito',
        parrafos: [
          'Quien sabe que va a meter dos mil números puede llamar antes a `reserve(2000)`. El sitio se pide de una vez, y mientras no se pase de ahí no habrá ninguna mudanza.{norma §23.3.13.3, párr. 7}',
          'Hacia abajo no se mueve sola. El programa del capítulo mete mil números, saca 990 y le siguen quedando 1024 casillas para 10.',
        ],
      },
    ],
  },

  trozo: {
    apartados: [
      {
        parrafos: [
          'Un array corriente, con los números pegados unos a otros. La norma lo exige,{norma §23.3.13.1, párr. 2} y gracias a eso basta con [la dirección del primero](vector/inicio) para calcular la de los demás.',
        ],
      },
      {
        titulo: 'Por qué no se estira',
        parrafos: [
          'Pegado a su último byte puede haber memoria de otro, así que cuando se llena no queda más remedio que [pedir uno mayor en otra parte](caso:el-noveno-no-cabe), copiar los números y liberar este.',
          'Fíjate en que el nuevo entra el primero, antes de copiar a nadie. Es por `v.push_back(v[0])`, donde el número que se mete es uno de los de dentro, y si el trozo viejo se vaciara antes ya no estaría.',
        ],
      },
      {
        titulo: 'Cada vez el doble',
        parrafos: [
          'Cuando se queda sin sitio, libstdc++ pide el doble del que tenía. [Para llegar a nueve números](caso:desde-cero) ha habido trozos de 1, 2, 4, 8 y 16 casillas, y se han copiado 15 números en total, menos de dos por cada uno. Pidiendo cada vez una sola casilla más habrían sido 1 + 2 + 3 + … + 8, que son 36, y con mil números la diferencia es de 1023 copias a casi medio millón.',
        ],
      },
      {
        titulo: 'Las direcciones apuntadas dejan de valer',
        parrafos: [
          'Antes de la mudanza, `p` decía dónde estaba el 3, y el 3 ya no está ahí. Leer con `p` es usar memoria liberada, y lo malo es que a veces todavía sale un 3 y el error no se nota. La norma da por perdidos todos los punteros, las referencias y los iteradores.{norma §23.3.13.5, párr. 2}',
        ],
      },
      {
        titulo: 'Meter en medio',
        parrafos: [
          'Como no puede quedar un hueco, [se corren todos los de detrás](caso:meter-en-medio-del-vector). Para poner un 7 en la posición 2 se mueven siete números, y en la [lista](lista), ninguno.',
        ],
      },
    ],
  },

  'trozo/linea': {
    apartados: [
      {
        parrafos: [
          'La memoria manda líneas de 64 bytes, y la caché guarda la línea entera aunque el programa haya pedido un solo byte.{zen4 §2.2, figura 2, p. 13} Aquí caben ocho números de 8.',
        ],
      },
      {
        titulo: 'Los que vienen de regalo',
        parrafos: [
          '[Al sumar el vector](caso:recorrer-el-vector) se pide el 3 y llegan los ocho, así que los otros siete no esperan. Los nueve números son dos líneas, y los nueve [nodos](nodo) de la lista, cinco.',
        ],
      },
      {
        titulo: 'La siguiente ya viene de camino',
        parrafos: [
          'El procesador se da cuenta de que las líneas se piden en fila y va trayendo las próximas antes de que hagan falta.{zen4 §2.12.1, p. 41} Es lo que se llama prebúsqueda, *prefetching*, y en un vector grande hace que el bucle, cuando llega a un número, casi siempre lo encuentre ya ahí.',
        ],
      },
      {
        titulo: 'Dónde empieza de verdad',
        parrafos: [
          'En el dibujo, la primera línea empieza en el primer número. En la memoria puede caer corrida unas casillas, porque quien reparte los trozos no mira dónde empiezan las líneas, aunque los nueve números seguirían siendo dos.',
        ],
      },
    ],
  },

  'trozo/numero': {
    apartados: [
      {
        parrafos: [
          'Un `long` de 8 bytes, con otro pegado delante y otro pegado detrás. De los 72 bytes que ocupan los nueve, los 72 son números, mientras que en la lista los mismos 8 bytes [gastan 32](nodo/numero).',
        ],
      },
      {
        titulo: 'Pedir muchos a la vez',
        parrafos: [
          'Su dirección sale de [una cuenta](vector/inicio), y para hacerla no hay que haber leído a los de antes, de modo que el procesador puede calcular las de muchos números y pedirlos todos sin que haya llegado el primero. Con un [nodo](nodo/siguiente) eso no se puede hacer.',
        ],
      },
      {
        titulo: 'Qué le pasa cuando entra otro',
        parrafos: [
          'Si entra [al final](caso:meter-uno-al-final) y hay sitio, nada. Si entra [por delante de él](caso:meter-en-medio-del-vector) se corre una casilla, y la suya se la queda el vecino.',
          'Eso engaña a quien tuviera su dirección, porque donde estaba el 15 ahora está el 7, y donde estaba el 92 está el 15. No se ha liberado nada, así que las herramientas que buscan errores de memoria no dicen ni una palabra.',
        ],
      },
    ],
  },

  'trozo/libres': {
    apartados: [
      {
        parrafos: [
          'Sitio pedido y todavía sin usar. Quedan siete casillas, de la 9 a la 15, entre `size()` y `capacity()`.',
        ],
      },
      {
        titulo: 'Para qué tener casillas vacías',
        parrafos: [
          'Mientras quede una libre, meter otro número es [una sola escritura](caso:meter-uno-al-final). Sin ninguna habría una mudanza con cada número nuevo.',
          'Es memoria que se paga por adelantado. Doblando, [un vector recién mudado](caso:desde-cero) tiene vacías casi la mitad de sus casillas, y con millones de números eso son muchos megas.',
        ],
      },
      {
        titulo: 'Qué hay dentro',
        parrafos: [
          'En una casilla libre está lo que hubiera antes en esa memoria, y al [leer una](caso:leer-una-casilla-libre) no salta nada, porque la memoria es del vector. Lo he probado también con AddressSanitizer, que vigila cada lectura, compilando con `-O1`, y se calla. Para él el trozo está pedido, y qué parte de él está en uso solo lo sabe [el vector](vector/fin).',
        ],
      },
    ],
  },

  lista: {
    apartados: [
      {
        parrafos: [
          'Otro objeto de 24 bytes, con tres datos distintos: la dirección del [primer nodo](lista/primero), la del [último](lista/ultimo) y [cuántos hay](lista/cuantos). Cada número está en un [nodo](nodo) para él solo, donde haya caído.',
        ],
      },
      {
        titulo: 'Aquí no se muda nadie',
        parrafos: [
          'Un vector que crece tiene que mudarse, y meter algo en medio empuja a todos los que hay detrás en el [trozo](trozo). En la lista, [meter un 7 detrás del 14](caso:meter-en-medio-de-la-lista) son cuatro direcciones escritas, haya nueve números o nueve millones.{norma §23.3.11.4, párr. 1}',
        ],
      },
      {
        titulo: 'Un nodo sin número',
        parrafos: [
          'El primer nodo no tiene a nadie delante y el último no tiene a nadie detrás, y habría que preguntar en cada operación si se está en un extremo. Para no hacerlo hay un nodo más, sin número, que va delante del primero y detrás del último. Se le llama centinela, y en libstdc++ está metido en el propio objeto, con el primero y el último por vecinos.',
          '[Con la lista vacía](caso:lista-vacia) se tiene a sí mismo por vecino en los dos lados, y el primero que entra se mete igual que cualquier otro.',
        ],
      },
      {
        titulo: 'Tiempo constante, si ya se está allí',
        parrafos: [
          'De una lista se suele decir que se inserta en un tiempo constante, y es verdad si ya se sabe junto a qué nodo. Si lo que se tiene es una posición, primero hay que [llegar a ella](caso:el-cuarto-en-cada-una), leyendo un nodo detrás de otro.',
        ],
      },
    ],
  },

  'lista/primero': {
    apartados: [
      {
        parrafos: [
          'Por aquí se entra en la lista. En el objeto solo está la dirección del primer nodo. La del segundo está [en el primero](nodo/siguiente), la del tercero en el segundo, y así todas.',
        ],
      },
      {
        titulo: 'Con la lista vacía',
        parrafos: [
          'Si no hay ningún nodo, esta dirección [lleva al propio objeto](caso:lista-vacia), que hace de [centinela](lista). Como un recorrido se para al llegar al centinela, este acaba antes de empezar, sin haberlo preguntado aparte.',
        ],
      },
      {
        titulo: 'Meter por delante',
        parrafos: [
          'Un número que entra el primero cuesta lo mismo que uno que entra en medio, porque también tiene dos vecinos, el centinela y el que era primero. En un vector sería lo más caro de todo, ya que habría que correr los nueve.',
        ],
      },
    ],
  },

  'lista/ultimo': {
    apartados: [
      {
        parrafos: [
          'El último nodo es aquí uno de los cinco que no están dibujados, el del 32. Con su dirección se mete y se saca por el final sin pasar por los demás, mientras que una lista que solo supiera cuál es el primero tendría que dar ocho saltos para llegar hasta él.',
          '[Si solo hay un nodo](caso:lista-vacia), es el mismo que [el primero](lista/primero).',
        ],
      },
      {
        titulo: 'Recorrerla al revés',
        parrafos: [
          'Se empieza por aquí y se siguen las direcciones del [anterior](nodo/anterior), y cuesta lo mismo que en el otro sentido.',
        ],
      },
    ],
  },

  'lista/cuantos': {
    apartados: [
      {
        parrafos: [
          'Cuántos nodos hay. Sube uno cuando [entra un número](caso:meter-en-medio-de-la-lista) y baja uno cuando [sale](caso:quitar-el-14).',
          'El [vector](vector/fin) no lleva esta cuenta porque la saca restando dos direcciones. Como los nodos no están en fila, restar las suyas no dice cuántos hay entre ellos.',
        ],
      },
      {
        titulo: 'Por qué se guarda',
        parrafos: [
          'La norma pide que `size()` cueste siempre lo mismo,{norma §23.2.2.2, párr. 54} y sin este número habría que contar los nodos de uno en uno cada vez que alguien preguntara.',
          'La `std::forward_list`, que solo guarda el nodo siguiente, no lo lleva, y tampoco tiene `size()`.{norma §23.3.7.1, párr. 2}',
        ],
      },
    ],
  },

  nodo: {
    apartados: [
      {
        parrafos: [
          'Un trozo de 24 bytes para un solo número, con las direcciones de sus dos vecinos. Como a cada nodo se llega por su dirección, puede estar en cualquier parte de la memoria y en cualquier orden.',
        ],
      },
      {
        titulo: 'Los demás ni se enteran',
        parrafos: [
          '[Meter uno](caso:meter-en-medio-de-la-lista) es pedir un nodo y escribir cuatro direcciones, y [quitarlo](caso:quitar-el-14), escribir dos y liberarlo. Ninguno de los otros se mueve, así que quien tuviera guardada la dirección de uno la puede seguir usando.{norma §23.3.11.4, párr. 2 y 3}',
        ],
      },
      {
        titulo: 'Treinta y dos bytes para guardar ocho',
        parrafos: [
          'Un nodo mide 24 bytes, pero de uno al siguiente hay 32, porque delante de cada uno va [una cabecera](cabecera). En una línea de caché caben dos, y del vector [cabían ocho números](trozo/linea). Además, cada número que entra es una llamada a `malloc`, y cada uno que sale, una a `free`.',
        ],
      },
      {
        titulo: 'Dónde acaban',
        parrafos: [
          'Aquí están seguidos, como quedan si la lista se crea de un tirón, que es el mejor caso. Si se ordena, o después de un rato metiendo y quitando, cada nodo está en una punta de la memoria. En el programa con el que empieza el capítulo, sumar una lista recién hecha costaba unos cinco ciclos por número, y sumarla después de ordenarla, más de trescientos.',
        ],
      },
    ],
  },

  'nodo/siguiente': {
    apartados: [
      {
        parrafos: [
          'Dónde está el próximo número se lee aquí, porque cada nodo guarda la dirección del que va detrás. En el último lleva al [centinela](lista), y así se sabe que la lista se ha acabado.',
        ],
      },
      {
        titulo: 'Por qué frena',
        parrafos: [
          '[Al recorrer la lista](caso:recorrer-la-lista) no se puede pedir un nodo hasta tener el anterior, porque su dirección viene dentro, y mientras llega la línea el procesador puede tener cientos de instrucciones empezadas que esperan todas lo mismo. Eso es la persecución de punteros, *pointer chasing*. En el [vector](trozo/numero) las direcciones salen de una suma, y se pueden pedir muchas a la vez.',
        ],
      },
      {
        titulo: 'Cuando lleva a un sitio que ya no es',
        parrafos: [
          'Si se libera un nodo sin haber arreglado al de delante, esta dirección sigue llevando a él, y el recorrido lee memoria liberada, toma lo que haya por otra dirección y se va a cualquier parte. Por eso [para quitar uno](caso:quitar-el-14) se corrigen primero los vecinos y se libera después.',
        ],
      },
    ],
  },

  'nodo/anterior': {
    apartados: [
      {
        parrafos: [
          'La dirección del nodo que va delante. Permite recorrer la lista hacia atrás, y sobre todo hace falta para [quitar un nodo](caso:quitar-el-14), porque a quien hay que corregir es al de delante, y sin esta dirección habría que buscarlo desde el [principio](lista/primero).',
        ],
      },
      {
        titulo: 'Se paga cada vez que entra uno',
        parrafos: [
          'Al meter un nodo hay que escribir cuatro direcciones en vez de dos, [las suyas y una de cada vecino](caso:meter-en-medio-de-la-lista). Quien nunca va hacia atrás puede ahorrárselas con `std::forward_list`, que es la misma idea con solo el [siguiente](nodo/siguiente) y está pensada para no gastar más que una lista simple escrita a mano en C.{norma §23.3.7.1, párr. 1}',
          'Con números de 8 bytes no se gana memoria. Un nodo sin esta dirección mediría 16 bytes, y glibc aparta para él los mismos 32.',
        ],
      },
    ],
  },

  'nodo/numero': {
    apartados: [
      {
        parrafos: [
          'Los 8 bytes que el programa quería guardar, la cuarta parte de los 32 que gasta cada nodo. Lo demás son las direcciones del [siguiente](nodo/siguiente) y del [anterior](nodo/anterior) y [la cabecera](cabecera).',
        ],
      },
      {
        titulo: 'Con algo más grande cambia la cuenta',
        parrafos: [
          'Si en lugar de un número hubiera una ficha de 1000 bytes, los 24 que se añaden serían 24 de cada 1024. Y mover fichas de 1000 bytes en un vector sí se nota, mientras que aquí [se cambian direcciones](caso:meter-en-medio-de-la-lista) y la ficha se queda donde estaba. Con números sueltos, casi siempre compensa el [vector](trozo/numero).',
        ],
      },
    ],
  },

  cabecera: {
    apartados: [
      {
        parrafos: [
          'Ocho bytes que pone glibc delante de cada trozo que entrega, con lo que mide. A `free` solo se le da una dirección, y mirando justo delante sabe cuánto tiene que liberar. El programa no los pide ni los ve.',
        ],
      },
      {
        titulo: 'Cuántas hacen falta',
        parrafos: [
          'El [trozo](trozo) del vector lleva una para todos sus números, y otra nueva [en cada mudanza](caso:desde-cero), y la lista lleva una por [nodo](nodo). Con nueve números son 8 bytes contra 72.',
        ],
      },
      {
        titulo: 'Quien la pisa no se entera',
        parrafos: [
          'Justo detrás de un nodo está la cabecera del siguiente. Un programa que escriba un número de más, pasado el final de su trozo, la pisa, y en ese momento no ocurre nada. Si se nota, es más tarde, al liberar el trozo de al lado, y depende de qué número fuera.',
          'Lo he probado. Con un 14, `free` lee que el trozo mide 8 bytes, que son menos de los que puede medir, y para el programa con «free(): invalid size», aunque el que se estaba liberando no había hecho nada malo. Con un 65 lee que mide 64, lo da por bueno y no se queja nadie, pero al próximo que pida 56 bytes le entrega este trozo, en el que solo caben 24.',
        ],
      },
    ],
  },
};
