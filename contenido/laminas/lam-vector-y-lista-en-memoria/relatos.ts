/**
 * Lo que se lee de cada pieza. Los tamaños salen de `arrays-vectores-y-listas/por-dentro` y las capacidades, de
 * `arrays-vectores-y-listas/capacidades`; el orden de los pasos, del código de libstdc++ 15. Las demás cuentas se rehacen
 * con los nueve números del dibujo.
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
          'Esto es lo que hay en la variable `v`: tres direcciones de 8 bytes, 24 en total. Los números no están aquí. Están en otro sitio de la memoria, en el [trozo](trozo), y estas tres direcciones dicen dónde [empieza](vector/inicio), hasta dónde [se ha usado](vector/fin) y dónde [acaba](vector/tope).',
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
          '[Recién creado](caso:desde-cero) no tiene trozo, y las tres direcciones valen 0. Con sitio, que es lo normal, [meter un número al final](caso:meter-uno-al-final) es escribirlo y correr una dirección. Lleno, [el siguiente no cabe](caso:el-noveno-no-cabe) y hay que mudarse a un trozo mayor.',
        ],
      },
      {
        titulo: 'Copiarlo es copiarlo todo',
        parrafos: [
          '`auto w = v;` pide otro trozo y copia los nueve números. Si copiara solo las tres direcciones, los dos vectores usarían el mismo trozo, y el primero que se destruyera se lo quitaría al otro. `std::move(v)` sí le da a `w` las tres direcciones, y por eso cuesta lo mismo con nueve números que con nueve millones.',
        ],
      },
      {
        titulo: 'Si faltara',
        parrafos: [
          'El trozo son solo bytes. Sin estas tres direcciones, el programa no sabría dónde está ni cuántos números hay en él.',
        ],
      },
    ],
  },

  'vector/inicio': {
    apartados: [
      {
        parrafos: [
          'La dirección del primer número. Con ella se llega a cualquiera, porque el de la posición `i` está `8 · i` bytes más allá. [El cuarto](caso:el-cuarto-en-cada-una), que es el de la posición 3, está 24 bytes detrás del primero, y la cuenta es la misma con nueve números o con nueve millones.',
          'Por eso se empieza a contar en 0. La posición dice cuántos números hay que saltarse, y para llegar al primero no hay que saltarse ninguno.',
        ],
      },
      {
        titulo: 'Lo que la cuenta no mira',
        parrafos: [
          'Si esa posición existe. [Con `v[12]`](caso:leer-una-casilla-libre) y nueve números dentro sale la dirección de [una casilla](trozo/libres) que nadie ha escrito. La norma pide que la posición sea menor que `size()`.{norma §23.2.4, párr. 122} Una biblioteca de las llamadas endurecidas tiene que comprobarlo y parar el programa. En las demás, el comportamiento queda sin definir.{norma §16.3.2.4, párr. 3.5}',
          'Lo he probado con GCC 15. Sin más, `v[12]` da un número cualquiera y el programa sigue. Compilando con `-D_GLIBCXX_ASSERTIONS`, se para ahí.',
          '`v.at(12)` compara antes de leer y lanza `std::out_of_range`.{norma §23.2.4, párr. 127}',
        ],
      },
      {
        titulo: 'Cuándo cambia',
        parrafos: [
          'Solo en una mudanza. Y entonces, quien la hubiera guardado por su cuenta [se queda con la antigua](caso:el-noveno-no-cabe).',
        ],
      },
    ],
  },

  'vector/fin': {
    apartados: [
      {
        parrafos: [
          'La dirección que va justo detrás del último número, que es la de la primera [casilla libre](trozo/libres). Es lo que devuelve `end()`. Aquí está 9 · 8 = 72 bytes detrás del [principio](vector/inicio).',
          'El objeto no guarda en ningún sitio cuántos números hay. Cuando el programa pide `size()`, se resta el principio de esta dirección, salen 72 bytes, y entre 8 son 9.',
        ],
      },
      {
        titulo: 'Quién la mueve',
        parrafos: [
          '[`push_back`](caso:meter-uno-al-final) escribe donde ella dice y la adelanta 8 bytes. `pop_back` la atrasa otros 8 y no borra nada: el número sigue escrito en su casilla, que ha vuelto a ser libre.',
        ],
      },
      {
        titulo: 'Por qué señala un sitio en el que no hay nada',
        parrafos: [
          'Porque así es fácil saber cuándo parar. El recorrido suma 8 cada vez y [acaba cuando llega a esta dirección](caso:recorrer-el-vector), sin llevar la cuenta de por cuántos va. Si el vector está vacío, el principio y el fin son la misma dirección, y el bucle no da ni una vuelta.',
          'Se puede comparar con ella. Leer lo que hay ahí es otra cosa, y es el error de quien escribe `<=` donde iba `<`.',
        ],
      },
    ],
  },

  'vector/tope': {
    apartados: [
      {
        parrafos: [
          'La dirección en la que acaba lo reservado. Desde el [fin de lo usado](vector/fin) hasta aquí están las [casillas libres](trozo/libres). Si se le resta el [principio](vector/inicio) salen 128 bytes, que entre 8 son 16, y eso es `capacity()`.',
        ],
      },
      {
        titulo: 'Para qué se mira',
        parrafos: [
          'Cada `push_back` empieza comparando las dos últimas direcciones del objeto. [Si son distintas](caso:meter-uno-al-final), queda sitio. [Si son la misma](caso:el-noveno-no-cabe), no cabe ni uno más.',
          'Sin ella no habría forma de saberlo, y el número se escribiría fuera del [trozo](trozo), encima de lo que hubiera detrás.',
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
          'Pegado a su último byte puede haber memoria de otro. Cuando se llena no queda más remedio que [pedir uno mayor en otra parte](caso:el-noveno-no-cabe), copiar los números y liberar este.',
          'Fíjate en que el nuevo entra el primero, antes de copiar a nadie. Es por `v.push_back(v[0])`. El número que se mete es uno de los de dentro, y si el trozo viejo se vaciara antes, ya no estaría.',
        ],
      },
      {
        titulo: 'Cuánto mayor',
        parrafos: [
          'El de libstdc++, el doble. [Para llegar a nueve números](caso:desde-cero) ha habido trozos de 1, 2, 4, 8 y 16 casillas, y se han copiado 15 números en total, menos de dos por cada uno. Pidiendo cada vez una sola casilla más habrían sido 1 + 2 + 3 + … + 8, que son 36. Con mil números la diferencia es de 1023 copias a casi medio millón.',
        ],
      },
      {
        titulo: 'Lo que se rompe con una mudanza',
        parrafos: [
          'Las direcciones que alguien tuviera apuntadas. `p` decía dónde estaba el 3, y el 3 ya no está ahí. Leer con `p` es usar memoria liberada, y lo malo es que a veces todavía sale un 3 y el error no se nota. La norma da por perdidos todos los punteros, las referencias y los iteradores.{norma §23.3.13.5, párr. 2}',
        ],
      },
      {
        titulo: 'Meter en medio',
        parrafos: [
          'Como no puede quedar un hueco, [se corren todos los de detrás](caso:meter-en-medio-del-vector). Para poner un 7 en la posición 2 se mueven siete números. En la [lista](lista) no se mueve ninguno.',
        ],
      },
    ],
  },

  'trozo/linea': {
    apartados: [
      {
        parrafos: [
          'La memoria no manda números sueltos. Manda líneas de 64 bytes, y la caché guarda la línea entera aunque el programa haya pedido un solo byte.{zen4 §2.6.2, p. 17} Aquí caben ocho números de 8.',
        ],
      },
      {
        titulo: 'Los que vienen de regalo',
        parrafos: [
          '[Al sumar el vector](caso:recorrer-el-vector) se pide el 3 y llegan los ocho. Los otros siete no esperan. Los nueve números son dos líneas, y los nueve [nodos](nodo) de la lista, cinco.',
        ],
      },
      {
        titulo: 'La siguiente ya viene de camino',
        parrafos: [
          'El procesador se da cuenta de que las líneas se piden en fila y va trayendo las próximas antes de que hagan falta.{zen4 §2.12.1, p. 41} Es lo que se llama prebúsqueda, *prefetching*. En un vector grande, el bucle llega a un número y lo normal es que ya esté ahí.',
        ],
      },
      {
        titulo: 'Dónde empieza de verdad',
        parrafos: [
          'El dibujo la hace empezar en el primer número. En la memoria puede caer corrida unas casillas, porque quien reparte los trozos no mira dónde empiezan las líneas. Los nueve números seguirían siendo dos.',
        ],
      },
    ],
  },

  'trozo/numero': {
    apartados: [
      {
        parrafos: [
          'Un `long` de 8 bytes, con otro pegado delante y otro pegado detrás. De los 72 bytes que ocupan los nueve, los 72 son números. En la lista, los mismos 8 bytes [gastan 32](nodo/numero).',
        ],
      },
      {
        titulo: 'Pedir muchos a la vez',
        parrafos: [
          'Su dirección sale de [una cuenta](vector/inicio), y para hacerla no hay que haber leído a los de antes. El procesador puede calcular las de muchos números y pedirlos todos sin que haya llegado el primero. Con un [nodo](nodo/siguiente) eso no se puede hacer.',
        ],
      },
      {
        titulo: 'Qué le pasa cuando entra otro',
        parrafos: [
          'Si entra [al final](caso:meter-uno-al-final) y hay sitio, nada. Si entra [por delante de él](caso:meter-en-medio-del-vector), se corre una casilla, y la suya se la queda el vecino.',
          'Eso engaña a quien tuviera su dirección. Donde estaba el 15 ahora está el 7, y donde estaba el 92 está el 15. No se ha liberado nada, así que las herramientas que buscan errores de memoria no dicen ni una palabra.',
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
          'Para que meter otro número sea [una sola escritura](caso:meter-uno-al-final). Sin ellas habría una mudanza con cada número nuevo.',
          'Es memoria que se paga por adelantado. Doblando, [un vector recién mudado](caso:desde-cero) tiene vacías casi la mitad de sus casillas, y con millones de números eso son muchos megas.',
        ],
      },
      {
        titulo: 'Qué hay dentro',
        parrafos: [
          'Lo que hubiera antes en esa memoria. Son del vector, y por eso [leer una](caso:leer-una-casilla-libre) no hace saltar nada. Lo he probado también con AddressSanitizer, que vigila cada lectura, y se calla: el trozo está pedido, y qué parte de él está en uso solo lo sabe [el vector](vector/fin).',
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
        titulo: 'Qué arregla',
        parrafos: [
          'Los dos problemas del [trozo](trozo). Un vector que crece tiene que mudarse, y meter algo en medio empuja a todos los de detrás. Aquí nadie se muda, y [meter un 7 detrás del 14](caso:meter-en-medio-de-la-lista) son cuatro direcciones escritas, haya nueve números o nueve millones.{norma §23.3.11.4, párr. 1}',
        ],
      },
      {
        titulo: 'Un nodo sin número',
        parrafos: [
          'El primer nodo no tiene a nadie delante y el último no tiene a nadie detrás. Para no preguntar en cada operación si se está en un extremo, hay un nodo más que va delante del primero y detrás del último. Se le llama centinela y no lleva número. En libstdc++ está metido en el propio objeto: sus dos vecinos son el primero y el último.',
          '[Con la lista vacía](caso:lista-vacia) se tiene a sí mismo por vecino en los dos lados, y el primero que entra se mete igual que cualquier otro.',
        ],
      },
      {
        titulo: 'La confusión de siempre',
        parrafos: [
          'Que en una lista se inserta en un tiempo constante es verdad si ya se sabe junto a qué nodo. Si lo que se tiene es una posición, primero hay que [llegar a ella](caso:el-cuarto-en-cada-una), leyendo un nodo detrás de otro.',
        ],
      },
    ],
  },

  'lista/primero': {
    apartados: [
      {
        parrafos: [
          'La dirección del nodo con el que empieza la lista. Por delante no hay otra entrada: al segundo se llega [desde este](nodo/siguiente), al tercero desde el segundo, y así todos.',
        ],
      },
      {
        titulo: 'Con la lista vacía',
        parrafos: [
          'Lleva al propio objeto, que hace de [centinela](lista). Un recorrido se para al llegar al centinela, así que [en este caso](caso:lista-vacia) acaba antes de empezar, sin haberlo preguntado aparte.',
        ],
      },
      {
        titulo: 'Meter por delante',
        parrafos: [
          'Cuesta lo mismo que en medio, porque los vecinos del que entra son el centinela y el que era primero. En un vector sería lo más caro de todo: habría que correr los nueve.',
        ],
      },
    ],
  },

  'lista/ultimo': {
    apartados: [
      {
        parrafos: [
          'La dirección del último nodo. Aquí es uno de los cinco que no están dibujados, el del 32. Con ella se mete y se saca por el final sin pasar por los demás. Una lista que solo supiera cuál es el primero tendría que dar ocho saltos para llegar hasta él.',
          '[Si solo hay un nodo](caso:lista-vacia), es el mismo que [el primero](lista/primero).',
        ],
      },
      {
        titulo: 'Recorrerla al revés',
        parrafos: [
          'Se empieza por aquí y se siguen las direcciones del [anterior](nodo/anterior). Cuesta lo mismo que en el otro sentido.',
        ],
      },
    ],
  },

  'lista/cuantos': {
    apartados: [
      {
        parrafos: [
          'Cuántos nodos hay. Sube uno cuando [entra un número](caso:meter-en-medio-de-la-lista) y baja uno cuando [sale](caso:quitar-el-14).',
          'El [vector](vector/fin) no lleva esta cuenta porque la saca restando dos direcciones. Los nodos no están en fila, y restar las suyas no dice cuántos hay entre ellos.',
        ],
      },
      {
        titulo: 'Por qué se guarda',
        parrafos: [
          'Porque la norma pide que `size()` cueste siempre lo mismo.{norma §23.2.2.2, párr. 54} Sin este número habría que contar los nodos de uno en uno cada vez que alguien preguntara.',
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
        titulo: 'Lo que se gana',
        parrafos: [
          '[Meter uno](caso:meter-en-medio-de-la-lista) es pedir un nodo y escribir cuatro direcciones. [Quitarlo](caso:quitar-el-14) es escribir dos y liberarlo. Los demás ni se enteran, y quien tuviera guardada la dirección de otro la puede seguir usando.{norma §23.3.11.4, párr. 2 y 3}',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'De un nodo al siguiente hay 32 bytes, porque delante de cada uno va [una cabecera](cabecera). En una línea de caché caben dos, y del vector [cabían ocho números](trozo/linea). Además, cada número que entra es una llamada a `malloc`, y cada uno que sale, una a `free`.',
        ],
      },
      {
        titulo: 'Dónde acaban',
        parrafos: [
          'Aquí están seguidos, como quedan si la lista se crea de un tirón. Es el mejor caso. Si se ordena, o después de un rato metiendo y quitando, cada nodo está en una punta de la memoria. En el programa con el que empieza el capítulo, sumar una lista recién hecha costaba unos cinco ciclos por número, y sumarla después de ordenarla, más de trescientos.',
        ],
      },
    ],
  },

  'nodo/siguiente': {
    apartados: [
      {
        parrafos: [
          'La dirección del nodo que va detrás. Nadie más sabe dónde está el próximo número. En el último nodo lleva al [centinela](lista), y así se sabe que la lista se ha acabado.',
        ],
      },
      {
        titulo: 'Por qué frena',
        parrafos: [
          '[Al recorrer la lista](caso:recorrer-la-lista) no se puede pedir un nodo hasta tener el anterior, porque su dirección viene dentro. Mientras llega la línea, el procesador puede tener cientos de instrucciones empezadas, y todas esperan lo mismo. Eso es la persecución de punteros, *pointer chasing*.',
          'En el [vector](trozo/numero) las direcciones salen de una suma, y se pueden pedir muchas a la vez.',
        ],
      },
      {
        titulo: 'Cuando lleva a un sitio que ya no es',
        parrafos: [
          'Si se libera un nodo sin haber arreglado al de delante, esta dirección sigue llevando a él. El recorrido lee memoria liberada, toma lo que haya por otra dirección y se va a cualquier parte. Por eso [para quitar uno](caso:quitar-el-14) se corrigen primero los vecinos y se libera después.',
        ],
      },
    ],
  },

  'nodo/anterior': {
    apartados: [
      {
        parrafos: [
          'La dirección del nodo que va delante. Permite recorrer la lista hacia atrás, y sobre todo hace falta para [quitar un nodo](caso:quitar-el-14). A quien hay que corregir es al de delante, y sin esta dirección habría que buscarlo desde el [principio](lista/primero).',
        ],
      },
      {
        titulo: 'Lo que cuesta tenerla',
        parrafos: [
          'Son 8 bytes más por nodo, y al meter uno se escriben cuatro direcciones en vez de dos: [las dos suyas y una de cada vecino](caso:meter-en-medio-de-la-lista).',
          'Quien nunca va hacia atrás puede ahorrársela. La `std::forward_list` es la misma idea con solo el [siguiente](nodo/siguiente), y está pensada para no gastar más que una lista simple escrita a mano en C.{norma §23.3.7.1, párr. 1}',
        ],
      },
    ],
  },

  'nodo/numero': {
    apartados: [
      {
        parrafos: [
          'Los 8 bytes que el programa quería guardar. Cada nodo gasta 32, así que es la cuarta parte. Lo demás son las direcciones del [siguiente](nodo/siguiente) y del [anterior](nodo/anterior) y [la cabecera](cabecera).',
        ],
      },
      {
        titulo: 'Con algo más grande cambia la cuenta',
        parrafos: [
          'Si en lugar de un número hubiera una ficha de 1000 bytes, los 24 que se añaden serían 24 de cada 1024. Y mover fichas de 1000 bytes en un vector sí se nota, mientras que aquí [se cambian direcciones](caso:meter-en-medio-de-la-lista) y la ficha se queda donde estaba.',
          'Con números sueltos, casi siempre compensa el [vector](trozo/numero).',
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
          'El [trozo](trozo) del vector lleva una para todos sus números, y otra nueva [en cada mudanza](caso:desde-cero). La lista lleva una por [nodo](nodo). Con nueve números son 8 bytes contra 72.',
        ],
      },
      {
        titulo: 'Si alguien escribe encima',
        parrafos: [
          'Justo detrás de un nodo está la cabecera del siguiente. Un programa que escriba un número de más, pasado el final de su trozo, la pisa, y en ese momento no ocurre nada. Al probarlo, el programa se paró más tarde, al liberar el trozo de al lado, con «munmap_chunk(): invalid pointer». El mensaje señala a uno que no había hecho nada malo.',
        ],
      },
    ],
  },
};
