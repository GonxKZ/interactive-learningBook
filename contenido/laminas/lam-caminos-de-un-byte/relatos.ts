/**
 * Lo que se lee de cada pieza de la placa. El hilo es la pregunta de la lámina: quién lleva el byte en cada camino,
 * cuántas veces pasa por la memoria y quién se queda esperando mientras tanto.
 *
 * Los tiempos y los caudales son los del capítulo. Las demás cuentas se pueden rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  drepper: 'drepper-2007-memory',
  zen4: 'amd-2023-sog-zen4-57647',
  perf: '02-bakhvalov-2024-perf-book-2ed',
  nodos: '03-especificacion-2025-kdoc-mm_numa',
  ostep: '03-libro-2023-ostep-36-file-devices',
  ldd3: 'corbet-rubini-kroah-hartman-2005-ldd3',
  guia: 'linux-2026-dma-api-howto',
  cuda: '17-2026-nvidia-cuda-best-practices-13-5',
  harris: '17-2012-harris-optimize-data-transfers',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  procesador: {
    apartados: [
      {
        parrafos: [
          'Un byte no se mueve solo, así que para cambiarlo de sitio alguien tiene que leerlo en uno y escribirlo en otro. En esta placa hay varios que pueden hacerlo, y de una pieza a otra se irá viendo quién lo lleva en cada camino, cuántas veces pasa por la memoria y quién se queda esperando mientras tanto.',
          'Este es el chip en el que empiezan casi todos los caminos. Dentro tiene los [núcleos](nucleo), una [caché que comparten](cache-compartida), el [controlador de la memoria](controlador-de-memoria) y la [salida hacia las tarjetas](salida-pcie), unidos por una [red](red-del-chip).',
        ],
      },
      {
        titulo: 'Antes había otro chip en medio',
        parrafos: [
          'Los procesadores de una placa compartían un bus que iba a ese chip, el puente norte, y por él pasaba lo que uno le mandaba a otro, lo que pedían a la memoria y lo que hablaban con los dispositivos.{drepper §2, p. 3} Para acabar con esa cola, AMD metió el controlador de la memoria dentro del procesador con los Opteron, y más tarde Intel hizo lo mismo con los Nehalem.{drepper §2, p. 4} Desde entonces cada procesador tiene [su memoria](memoria), y [la del otro](memoria-lejana) le queda más lejos.',
        ],
      },
      {
        titulo: 'Uno copia y siete siguen a lo suyo',
        parrafos: [
          'El procesador del libro tiene ocho núcleos. En la lámina hay cuatro, y el grande está abierto para que se vea lo que lleva dentro. Cuando alguien dice que «el procesador está ocupado copiando», suele ser uno solo el que copia, y los demás continúan con sus programas. Lo que sí es de todos es el camino a la memoria, por el que entran también [las tarjetas](caso:esperar-turno), y si uno pide mucho los otros esperan más.',
        ],
      },
      {
        titulo: 'El camino más corto',
        parrafos: [
          'Un núcleo escribe un dato y [el de al lado lo lee](caso:de-un-nucleo-a-otro). No hay ninguna instrucción para mandárselo. El segundo pide la dirección, la red averigua que la línea está en las cachés del primero, y la línea cruza el chip en unos 24 nanosegundos sin que la memoria se entere.',
          'Una línea son 64 bytes seguidos, y entre las cachés y la memoria no se mueve menos que eso aunque el programa pida uno solo.',
        ],
      },
    ],
  },

  nucleo: {
    apartados: [
      {
        parrafos: [
          'Ejecuta las instrucciones del programa. Para llevar un byte a otro sitio solo sabe leerlo a un registro, que es una casilla que tiene dentro, y escribirlo desde ahí en otra dirección. En las casillas más anchas que se usan en el capítulo caben 32 bytes.',
        ],
      },
      {
        titulo: 'Medio gigabyte a mano',
        parrafos: [
          'De 32 en 32 son 536 870 912 / 32 = 16 777 216 lecturas y otras tantas escrituras, todas iguales. `memcpy` tarda 85,5 ms en llevar tantos bytes en el ordenador del libro, y durante 85,46 el núcleo figura como ocupado.',
          'Casi todo ese tiempo se le va en esperar. A 1,4 GHz, que es como iban los núcleos ese día, son 120 millones de ciclos, y a cada línea le tocan 14, cuando leer y escribir 64 bytes que ya estén en la caché cabe en dos.{zen4 §2.6.2, p. 17} El sistema operativo los cuenta todos como trabajo, porque el programa sigue puesto en ese núcleo y su instrucción no ha terminado.',
        ],
      },
      {
        titulo: 'Pocos bytes, o para usarlos ya',
        parrafos: [
          'Si el núcleo va a usar los datos enseguida conviene que los copie él, porque [al copiarlos](caso:copiar-con-el-nucleo) se quedan en sus [cachés](caches-propias). Si son pocos, también. Encargárselo a otro obliga a escribir una ficha, avisar y atender la respuesta, y eso cuesta igual para 64 bytes que para un millón, mientras que copiar 64 bytes son dos lecturas y dos escrituras.',
        ],
      },
      {
        titulo: 'Cuando lo lleva otro',
        parrafos: [
          'En los caminos en los que el byte se lo lleva una tarjeta, el núcleo sale al principio y al final. Escribe dónde están los datos, [avisa](caso:mandar-un-paquete) y más tarde recoge. En medio puede [hacer otra cosa](caso:desde-memoria-fijada).',
          'También es el que puede equivocarse, porque la tarjeta hace lo que ponga en la ficha. Si pone [una dirección vieja](caso:direccion-equivocada), va a ella con la misma prisa.',
        ],
      },
      {
        titulo: 'Primero, lo que tiene cerca',
        parrafos: [
          'Cada dato se busca en las dos cachés del núcleo y después en la [que comparten todos](cache-compartida). Solo si no está en ninguna hay que salir del chip a por él.',
        ],
      },
    ],
  },

  'caches-propias': {
    apartados: [
      {
        parrafos: [
          'Dos memorias pequeñas que solo usa este núcleo. En la L1 caben 32 KiB de datos y en la L2, 1 MiB, y guardan las líneas que ha tocado hace poco. Cómo eligen cuáles se cuenta en «Cachés de verdad». Aquí se ve lo que le hacen a un byte que va de paso.',
        ],
      },
      {
        titulo: 'Traer para pisar',
        parrafos: [
          'Un núcleo escribe en su caché, y para eso la línea tiene que estar en ella. Si falta la trae, aunque la vaya a cambiar entera, porque al escribir los primeros 32 bytes no sabe si vendrán los otros.{drepper §6.1, p. 47}',
          'De ahí salen los [tres viajes](caso:copiar-con-el-nucleo) de una copia. Vienen la línea del origen y la del destino, y más tarde la del destino vuelve cambiada. El segundo se ahorra [escribiendo sin pasar por aquí](caso:copiar-sin-cache).',
        ],
      },
      {
        titulo: 'Lo nuevo puede estar solo aquí',
        parrafos: [
          'Después de escribir, la línea buena es la de la caché, y la de la memoria se queda atrás hasta que hace falta el sitio. Los demás núcleos no lo notan, porque [antes de ir a la memoria se pregunta en las cachés](caso:de-un-nucleo-a-otro). En un PC las tarjetas entran por el mismo sitio que los núcleos y también preguntan, pero en muchos chips pequeños van directas a la memoria y [se llevan el valor viejo](caso:dato-solo-en-la-cache).{ldd3 cap. 15, p. 445}',
        ],
      },
      {
        titulo: 'O solo en la memoria',
        parrafos: [
          'En esos mismos chips pasa también lo contrario. Aquí queda una copia de un búfer, una tarjeta deja otro paquete en la memoria, y el programa [sigue leyendo el anterior](caso:copia-vieja).',
          'Para que la tarjeta no se lleve algo viejo hay que bajar la línea a la memoria antes de darle el encargo, y para que no lo lea el programa, tirar la copia antes de leer.{ldd3 cap. 15, p. 445} Quien confunde las dos cosas pierde justo lo que quería salvar.',
        ],
      },
      {
        titulo: 'Una línea para dos',
        parrafos: [
          'Tanto bajar como tirar se hacen con la línea entera. Si un búfer acaba a mitad de una y en lo que sobra hay una variable, [no hay arreglo bueno](caso:linea-compartida), porque al bajarla se pisa lo que ha traído la tarjeta y al tirarla se pierde la variable.{guia «What memory is DMA’able?»}',
        ],
      },
      {
        titulo: 'Lo que una copia se lleva por delante',
        parrafos: [
          'Para que entre una línea tiene que salir otra. Copiar 512 KiB trae 512 del origen y 512 del destino, que juntos son todo lo que cabe en la L2, y cuando el programa vuelve a lo suyo encuentra sus cachés llenas de algo que casi nunca va a volver a mirar.',
        ],
      },
    ],
  },

  'cache-compartida': {
    apartados: [
      {
        parrafos: [
          'La última parada antes de salir del chip, y es de todos los núcleos. En el ordenador del libro guarda 16 MiB, que son 262 144 líneas, y lo que se encuentra aquí no hace el viaje a la memoria.',
        ],
      },
      {
        titulo: 'Donde se cruzan los que se pasan datos',
        parrafos: [
          'Si un núcleo lee lo que acaba de escribir otro, [la línea va por dentro del chip](caso:de-un-nucleo-a-otro). Cómo se sabe cuál de las copias es la buena se cuenta en «Varios núcleos, una memoria».',
        ],
      },
      {
        titulo: 'Una copia grande la vacía',
        parrafos: [
          'Al copiar 8 MiB pasan por aquí los 8 del origen y los 8 del destino, y ya está llena. Casi todo lo que guardaban los otros siete núcleos se ha ido, así que sus programas irán más despacio un rato por algo que ha hecho otro.',
          '`memcpy` lo tiene en cuenta. En este ordenador, a partir de 12 MiB, que son las tres cuartas partes de esta caché, escribe [sin pasar por ninguna](caso:copiar-sin-cache).',
        ],
      },
      {
        titulo: 'Cuando conviene que se quede',
        parrafos: [
          'La cabecera de un paquete la mira el sistema operativo nada más llegar, para saber qué hacer con él, y si está en la memoria tiene que ir a buscarla. Por eso Intel añadió a sus procesadores una manera de que la tarjeta de red la dejara también en una caché.{drepper §6.3.5, p. 65} El resto del paquete puede esperar.',
        ],
      },
      {
        titulo: 'Ocho viajes para traer lo mismo',
        parrafos: [
          'Sin esta caché, un dato que usan los ocho núcleos tendría que venir de la memoria para cada uno, y volver a venir cada vez que no les bastara con [las dos suyas](caches-propias). Todo lo que entra y sale de aquí va por la [red del chip](red-del-chip).',
        ],
      },
    ],
  },

  'red-del-chip': {
    apartados: [
      {
        parrafos: [
          'Los núcleos, la caché que comparten y lo que da al exterior tienen que hablarse, y para eso están estos cables. En la lámina son la franja que rodea a la [caché compartida](cache-compartida), con los núcleos detrás, el [controlador de la memoria](controlador-de-memoria) delante y la [salida hacia las tarjetas](salida-pcie) a la derecha.',
        ],
      },
      {
        titulo: 'Por qué se comparten',
        parrafos: [
          'Con ocho núcleos, un cable entre cada dos serían 28. En un anillo bastan ocho, aunque entonces lo que se manda va pasando de parada en parada. Los fabricantes usan sobre todo anillos y mallas.{perf §3.5.1, p. 50}',
        ],
      },
      {
        titulo: 'Cómo se sabe adónde va cada cosa',
        parrafos: [
          'Una dirección es un número, y con él basta para saber por dónde ir. Unos números son de la [memoria de este procesador](memoria) y otros, [de la del otro](caso:leer-lejos), y hay algunos que no son de ninguna memoria, porque se les han dado a los [registros](registros-de-red) de una tarjeta.{ostep §36.6, p. 8} El programa usa siempre la misma instrucción, y es el hardware el que decide por qué lado sale.',
        ],
      },
      {
        titulo: 'Avisos que no llevan datos',
        parrafos: [
          'Antes de ir a la memoria hay que saber si alguna caché tiene esa línea más nueva, y [si la tiene el núcleo de al lado](caso:de-un-nucleo-a-otro) la lectura acaba en él. Cuando un núcleo cambia una línea que tienen otros, hay que decirles que su copia ya no vale. Todo eso también viaja por aquí.',
        ],
      },
      {
        titulo: 'Esperar por culpa de otro',
        parrafos: [
          'Un núcleo que lee y una tarjeta que está dejando un paquete [acaban en el mismo camino](caso:esperar-turno), y uno de los dos llega segundo. De ahí que un programa pueda ir más despacio cuando trabaja otro con el que no comparte ningún dato.',
        ],
      },
      {
        titulo: 'Lo que no se ve desde fuera',
        parrafos: [
          'Cuántos cables hay y dónde está cada parada no siempre lo publica el fabricante. El anillo de la lámina sirve para seguir los caminos, pero la red del ordenador del libro puede tener otra forma.',
        ],
      },
    ],
  },

  'controlador-de-memoria': {
    apartados: [
      {
        parrafos: [
          'Todo lo que va a la [memoria](memoria) o viene de ella pasa por aquí, lo pida un núcleo o una tarjeta. Recibe una dirección y la convierte en las órdenes que entienden los chips, que son abrir una fila, leer, escribir y cerrar. Qué hacen ellos con esas órdenes se cuenta en «DRAM por dentro».',
        ],
      },
      {
        titulo: 'Contar viajes',
        parrafos: [
          'Un viaje es una línea que cruza entre este bloque y la memoria, en un sentido o en el otro. El programa no los ve, pero son los que mandan en lo que tarda una copia grande, y un letrero los va contando.',
          '[Copiar una línea](caso:copiar-con-el-nucleo) son tres. Medio gigabyte tiene 8 388 608 líneas, así que serían 25 165 824 viajes, que hacen 1,5 GiB. [Escribiendo sin caché](caso:copiar-sin-cache) son dos por línea, y se queda en 1 GiB.',
        ],
      },
      {
        titulo: 'Hasta dónde llega',
        parrafos: [
          'Con todos los canales ocupados da 89,6 GB/s en el ordenador del libro, y a ese paso 1,5 GiB tardarían 18 ms. Un núcleo solo no alcanza a pedir tanto. Leyendo seguido se queda en 33,7.',
        ],
      },
      {
        titulo: 'Los que llegan a la vez',
        parrafos: [
          'Para él no hay núcleos ni tarjetas, solo direcciones. [Si llegan dos peticiones juntas](caso:esperar-turno) una espera, y puede ser la del programa que estaba calculando.{drepper §2.3, p. 13}',
          'Cuánto estorba una tarjeta se puede calcular a ojo. Una de red de 10 Gbit/s trae como mucho 1,25 GB/s, poco más de la centésima parte de lo que cabe, mientras que la gráfica, a 13,3 GB/s, se lleva una séptima.',
        ],
      },
      {
        titulo: 'Uno para todos',
        parrafos: [
          'Si se añaden núcleos y el controlador es el mismo, la cola crece. Se le pueden poner más canales, o poner en la placa [otro procesador](otro-procesador), que trae el suyo.',
        ],
      },
    ],
  },

  memoria: {
    apartados: [
      {
        parrafos: [
          'Un núcleo no le puede dar un byte a una tarjeta en la mano, así que lo deja aquí y ella lo recoge. Con lo que traen las tarjetas pasa lo mismo. Por dentro son las filas de condensadores de «DRAM por dentro», que no hacen nada si nadie se lo pide.',
        ],
      },
      {
        titulo: 'Lo que hay dibujado encima',
        parrafos: [
          'El [búfer](bufer), el [anillo de fichas](anillo) y la página que hay entre los dos son trozos de esta misma memoria, y solo se distinguen por quién los usa y para qué. Se han dibujado enormes. En un módulo de 16 GiB, un búfer de 512 bytes es una parte de 33 554 432.',
        ],
      },
      {
        titulo: 'Para qué sirve un sitio en medio',
        parrafos: [
          'El que manda y el que recibe casi nunca están listos a la vez, porque un paquete llega cuando quiere y el núcleo está con otra cosa. Si se lo tuvieran que pasar directamente, uno de los dos esperaría siempre al otro. Con la memoria en medio, [cada uno viene cuando puede](caso:recibir-un-paquete).',
        ],
      },
      {
        titulo: 'Guarda lo que le llegue',
        parrafos: [
          'No sabe quién escribe ni de quién es cada página. Que un programa no pise a otro se decide antes de llegar aquí, y de eso se ocupan las tablas de páginas con los núcleos y el [IOMMU](iommu) con las tarjetas. [Cuando no mira nadie](caso:sin-iommu), un paquete puede caer encima de la página de otro programa, y la memoria lo guarda sin protestar.',
        ],
      },
      {
        titulo: 'No siempre tiene lo último',
        parrafos: [
          'Lo que acaba de escribir un núcleo puede seguir en sus cachés, o en uno de los [huecos](bufer-de-escritura) en los que junta bytes. [Un programa copia 40 bytes](caso:hueco-a-medias) y da la copia por hecha cuando aquí todavía no ha llegado ninguno.',
        ],
      },
      {
        titulo: 'La que tiene cada procesador',
        parrafos: [
          'La memoria del dibujo cuelga del procesador del centro, y a la izquierda de la placa hay [otro](otro-procesador) con la suya. Los dos pueden usar las dos.',
        ],
      },
    ],
  },

  'bufer-de-escritura': {
    apartados: [
      {
        parrafos: [
          'Las escrituras que no van a pasar por las [cachés](caches-propias) se juntan en estos huecos de 64 bytes, porque el programa escribe de 32 en 32 y la memoria, por líneas.{zen4 §2.13.4, p. 43} En la lámina son los ocho vasos del fondo del núcleo, y detrás del chip se ve, de ocho en ocho bytes, lo que lleva el que se está usando.',
        ],
      },
      {
        titulo: 'El viaje que se ahorra',
        parrafos: [
          'Una línea completa no tiene que conservar nada de lo que hubiera antes, así que [nadie va a leerla](caso:copiar-sin-cache). La copia se queda en dos viajes por línea, y en el capítulo pasa de 5,5 a 10,5 GB/s.',
        ],
      },
      {
        titulo: 'Lo pide el programa',
        parrafos: [
          'Hay unas instrucciones de escritura aparte, que se llaman no temporales. El núcleo no las usa por su cuenta porque no sabe si alguien va a leer pronto lo que se está escribiendo. Si lo leen enseguida hay que ir a la memoria a buscarlo, y el viaje que se había ahorrado se gasta ahí.',
        ],
      },
      {
        titulo: 'Cuándo sale una línea',
        parrafos: [
          'Un hueco lleno se va solo a la memoria. Si hace falta otro y no queda ninguno libre, se va el más antiguo aunque esté a medias, y las interrupciones y una instrucción, `sfence`, los vacían todos.{zen4 tabla 3, pp. 43-44}',
          '[El que se queda a medias](caso:hueco-a-medias) puede tardar mucho en cerrarse, y hasta que sale no lo ve ningún otro núcleo.{zen4 §2.13.4, p. 43} De ahí la costumbre de acabar estas copias con `sfence`, y la de empezarlas en una dirección múltiplo de 64.',
        ],
      },
      {
        titulo: 'Escribir en doce sitios a la vez',
        parrafos: [
          'Un hilo puede tener abiertos hasta siete huecos.{zen4 §2.13.5, p. 44} Si un programa reparte lo que escribe entre doce listas, cada escritura cae en una línea distinta y echa a otra que estaba sin acabar, con lo que la memoria recibe trozos de 16 bytes en vez de líneas y se pierde lo que se iba a ganar.',
        ],
      },
    ],
  },

  'otro-procesador': {
    apartados: [
      {
        parrafos: [
          'Otro chip igual, con sus núcleos, su caché compartida, su controlador y sus módulos. El ordenador del libro no lo tiene. Está en la lámina porque muchos servidores son así, y porque con él deja de ser verdad algo que hasta aquí se daba por hecho, que toda la memoria está igual de cerca.',
        ],
      },
      {
        titulo: 'Para qué se pone el segundo',
        parrafos: [
          'Con un solo controlador, dieciséis núcleos hacen cola donde la hacían ocho. Con dos hay el doble de canales, y entre los dos lados pueden mover el doble de bytes si casi todo lo que pide cada uno está en su memoria.{nodos «What is NUMA?»}',
        ],
      },
      {
        titulo: 'Sigue siendo un solo ordenador',
        parrafos: [
          'Las direcciones son las mismas para los dos. Un núcleo de aquí puede [leer la memoria de allí](caso:leer-lejos) con una instrucción corriente, y le llega el valor bueno aunque estuviera en una caché del otro lado. A esta manera de repartir la memoria se la llama NUMA, acceso no uniforme a la memoria, y Linux llama nodo a cada procesador con los módulos que cuelgan de él.{nodos «What is NUMA?»}',
        ],
      },
      {
        titulo: 'Cuando le pasan un hilo',
        parrafos: [
          'El sistema operativo puede llevarse un hilo de un núcleo a otro para repartir el trabajo. Mientras no salga de su procesador solo pierde lo que tenía en las dos cachés de aquel núcleo, pero si [lo traen a este](caso:el-hilo-se-muda) deja además su memoria al otro lado. Drepper aconseja a los sistemas que no lo hagan mientras puedan evitarlo.{drepper §5.2, p. 44}',
        ],
      },
      {
        titulo: 'Dieciséis núcleos y dos veces ocho',
        parrafos: [
          'Un programa que va bien con dieciséis núcleos en un solo chip puede ir peor con dos chips de ocho, porque entonces importa en qué lado está cada dato. El resultado no lo dice. Solo se nota en lo que tarda, y lo que tarda de más se lo lleva la [conexión](conexion-entre-zocalos) que los une.',
        ],
      },
    ],
  },

  'conexion-entre-zocalos': {
    apartados: [
      {
        parrafos: [
          'Un procesador habla con el otro por estos cables. Lo que pide un núcleo de este lado y está en la memoria del otro [va y vuelve por aquí](caso:leer-lejos).',
        ],
      },
      {
        titulo: 'Lo que se paga por cruzar',
        parrafos: [
          'Drepper recoge las cifras que dio AMD para un ordenador con cuatro procesadores. Si leer de la memoria propia cuesta 100, con un cruce cuesta 109 y con dos, 130.{drepper §5.4, p. 46} Allí no estaban unidos todos con todos, y al más lejano se llegaba pasando por otro.',
          'Leyendo seguido, él midió más, un 20 % con un solo cruce. Son máquinas de 2007, y los números de una de hoy serán otros.',
        ],
      },
      {
        titulo: 'Cruza más de lo que parece',
        parrafos: [
          'En cada lectura se pregunta de paso si alguna caché de allí tiene algo más nuevo. Y si dos hilos, uno en cada procesador, escriben a la vez en la misma línea, la línea va y viene entera por aquí aunque cada uno cambie su byte y no mire el del otro.',
        ],
      },
      {
        titulo: 'También se llena',
        parrafos: [
          'Por la conexión cabe menos que por los canales de la propia memoria,{nodos «What is NUMA?»} y es la misma para los ocho núcleos de cada lado. Si un programa tiene todos sus datos en uno y los hilos repartidos entre los dos, la llena de lecturas mientras los canales del otro lado están parados.',
        ],
      },
      {
        titulo: 'Si se cortara',
        parrafos: [
          'Quedarían dos ordenadores en la misma caja. La [memoria del otro lado](memoria-lejana) seguiría ahí, pero desde aquí no habría instrucción que llegara a ella.',
        ],
      },
    ],
  },

  'memoria-lejana': {
    apartados: [
      {
        parrafos: [
          'Los módulos del otro procesador son iguales que [los de este lado](memoria) y contestan igual de deprisa. Lo único que cambia es el camino.',
        ],
      },
      {
        titulo: 'Lejos de quién',
        parrafos: [
          'Para los núcleos de allí, esta es la de cerca. Que una memoria esté lejos depende de [dónde corra el hilo](caso:el-hilo-se-muda) que la pide, y puede cambiar a mitad del programa sin que se haya movido ni un byte.',
        ],
      },
      {
        titulo: 'La primera escritura elige el lado',
        parrafos: [
          'Linux intenta dar cada página del nodo del núcleo que la pide,{nodos «What is NUMA?»} pero no la entrega hasta que alguien la toca, así que acaba en el lado de quien escribe primero en ella. Si un hilo llena de ceros un array, el array entero se queda a su lado, y los demás lo leerán desde donde estén.',
        ],
      },
      {
        titulo: 'No da ningún error',
        parrafos: [
          'Los resultados son los mismos con los datos cerca que lejos. Un programa que se pasara el tiempo leyendo tardaría 109 segundos en vez de 100, y parecería que el ordenador tiene un mal día. En Linux se puede mirar en qué nodo está cada trozo de su memoria, en `/proc/PID/numa_maps`.{drepper figura 5.2, p. 46}',
        ],
      },
      {
        titulo: 'Mudar una página',
        parrafos: [
          'Una página se puede copiar al otro lado y cambiar la tabla que dice dónde está, y el programa sigue usando la misma dirección. Pero hay que pararlo un momento para que no escriba mientras tanto, y pueden ser muchísimos bytes. Drepper lo deja para cuando no haya otro remedio.{drepper §5.2, p. 44}',
        ],
      },
      {
        titulo: 'Hasta aquí, siempre un núcleo',
        parrafos: [
          'En todos los caminos que hemos visto, el byte lo ha llevado un núcleo que mientras lo esperaba no ha hecho otra cosa. Para ir a una tarjeta hay que salir por un [enlace](enlace), y en ese camino lo lleva otro.',
        ],
      },
    ],
  },

  'salida-pcie': {
    apartados: [
      {
        parrafos: [
          'La puerta del procesador hacia las tarjetas. Dentro del chip se habla de direcciones y de líneas, y por un [enlace](enlace) van paquetes, con los datos y una cabecera que dice qué son y adónde van. Aquí se pasa de una cosa a la otra.',
        ],
      },
      {
        titulo: 'Lo que sale',
        parrafos: [
          'Hacia las tarjetas van sobre todo órdenes. Cuando un núcleo escribe en una dirección que es de un [registro](registros-de-red) de una tarjeta, la escritura no va a la memoria y [sale por aquí](caso:recibir-un-paquete).{ostep §36.6, p. 8} En la lámina pasa por fuera del arco del [IOMMU](iommu), que solo mira lo que piden las tarjetas.',
        ],
      },
      {
        titulo: 'Lo que entra',
        parrafos: [
          'Las tarjetas piden leer y escribir en la memoria igual que lo pediría un núcleo. Un paquete que llega entra línea a línea, pasa por debajo del arco y sigue por la [red del chip](red-del-chip) hasta el controlador. [Si coincide con un núcleo](caso:esperar-turno), uno de los dos espera.',
        ],
      },
      {
        titulo: 'Por el mismo camino que los núcleos',
        parrafos: [
          'En un PC las tarjetas entran por la red del chip, así que las cachés se enteran de lo que escriben y nadie tiene que avisarlas. En muchos chips de móviles y de aparatos pequeños llegan a la memoria por otro lado, y es un programa el que tiene que [tirar las copias viejas](caso:copia-vieja).',
        ],
      },
      {
        titulo: 'Preguntar cuesta más que mandar',
        parrafos: [
          'Si un núcleo escribe en una tarjeta, la escritura sale y él sigue. Si lee de ella, tiene que esperar a que la petición vaya y la respuesta vuelva. Por eso, cuando llega un paquete, el núcleo no le pregunta nada a la tarjeta, y lo que quiere saber se lo deja ella escrito en la memoria.',
        ],
      },
    ],
  },

  enlace: {
    apartados: [
      {
        parrafos: [
          'Cada tarjeta se une al procesador con uno de estos, y no lo comparte con ninguna otra. En la lámina hay dos, el de la gráfica, con ocho [carriles](carril), y el de la red, con uno.',
        ],
      },
      {
        titulo: 'Antes los cables eran de todas',
        parrafos: [
          'En el bus PCI las tarjetas iban colgadas de los mismos cables, y mientras hablaba una las demás callaban. Un enlace une a dos,{ostep §36.1, pp. 2-3} y además tiene cables para ir y cables para volver, así que mandar datos a la gráfica no le quita sitio a lo que viene de ella.',
        ],
      },
      {
        titulo: 'Cuánto cabe',
        parrafos: [
          '[El de la gráfica](caso:a-que-ritmo-va) va a 16 GT/s, que aquí son 16 000 millones de bits por segundo en cada carril. Con ocho carriles salen 128 000 millones de bits, que son 16 GB, y una parte la gasta el propio enlace en entenderse con el otro lado. Quedan 15,75 GB/s en cada sentido.',
          'Al lado de lo que tiene en las puntas es estrecho. La memoria del ordenador da 89,6 GB/s, casi seis veces lo que cabe por aquí, y [la de la gráfica](memoria-de-gpu) da todavía más.',
        ],
      },
      {
        titulo: 'Cruzarlo pocas veces',
        parrafos: [
          'Cada envío tiene un gasto fijo, y por eso juntar muchos pequeños en uno grande suele salir a cuenta aunque para juntarlos haya que copiarlos.{cuda §10.1, p. 31}',
        ],
      },
      {
        titulo: 'Parado va más despacio',
        parrafos: [
          'Cuando nadie lo usa baja a 2,5 GT/s para gastar menos, y sube en cuanto hay algo que llevar. Quien lo mire con la gráfica parada pensará que está mal puesta.',
        ],
      },
      {
        titulo: 'Quién lo llena',
        parrafos: [
          'Un núcleo podría mandar los bytes por aquí, escribiéndolos uno detrás de otro en la tarjeta, pero casi nunca se hace así. Los lleva un circuito que está en la otra punta, y donde más falta hace es en la [tarjeta de red](tarjeta-de-red).',
        ],
      },
    ],
  },

  carril: {
    apartados: [
      {
        parrafos: [
          'Un par de cables para ir y otro para volver. En la lámina cada par es una tira de cobre. Por cada uno pasa un bit detrás de otro, y lo que cabe por un [enlace](enlace) es lo que cabe por uno de estos, multiplicado por los que haya.',
        ],
      },
      {
        titulo: 'Pocos cables y muy deprisa',
        parrafos: [
          'Parece más lógico poner 32 cables y mandar 32 bits de golpe, y así era el bus PCI. Pero a 16 000 millones de bits por segundo cada bit dura 62,5 billonésimas de segundo, y en ese rato la señal, que va por la placa más o menos a la mitad de la velocidad de la luz, avanza un centímetro. Si un cable fuera un centímetro más largo que los demás, sus bits llegarían con uno de retraso.',
          'Por eso cada carril va por su cuenta, y es el que recibe quien vuelve a poner los bytes en orden.',
        ],
      },
      {
        titulo: 'Cómo se reparten los bytes',
        parrafos: [
          'De uno en uno y por turno. El primero va por el primer carril, el segundo por el segundo, y el noveno vuelve a empezar. De [una línea de 64 bytes](caso:a-que-ritmo-va) tocan a ocho por carril, que son 64 bits y tardan 4 nanosegundos.',
        ],
      },
      {
        titulo: 'Con menos también funciona',
        parrafos: [
          'El procesador y la tarjeta acuerdan al arrancar cuántos usar. Una gráfica hecha para dieciséis se conforma con ocho o con cuatro, y entonces cabe la mitad o la cuarta parte. No hay ningún aviso, y solo se nota al medir.',
        ],
      },
    ],
  },

  'tarjeta-de-red': {
    apartados: [
      {
        parrafos: [
          'Convierte lo que llega por el cable en bytes en la memoria, y al revés. Hasta aquí los datos se movían porque un programa lo pedía, pero a esta tarjeta le llegan cuando otro ordenador quiere, y tiene que haber sitio preparado.',
        ],
      },
      {
        titulo: 'Lo que tarda en llegar un paquete',
        parrafos: [
          'Los de una red corriente llevan hasta 1500 bytes. Por un cable de 1 Gbit/s, uno así tarda 12 microsegundos, porque son 12 000 bits y pasan mil millones por segundo. Para un núcleo es mucho tiempo, y sería una pena que lo pasara mirando cómo llega.',
        ],
      },
      {
        titulo: 'Por qué no los recoge un núcleo',
        parrafos: [
          'Podría leerlos de la tarjeta de 8 en 8 bytes, pero para 1500 son 188 lecturas, y cada una tiene que cruzar el [enlace](enlace) y volver. En los primeros PC era así, y todo lo que iba a un dispositivo pasaba por el procesador.{drepper §2, p. 3} Ahora la tarjeta lleva dentro un [motor](dma-de-red) que los deja directamente en la memoria.',
        ],
      },
      {
        titulo: 'En los dos sentidos',
        parrafos: [
          '[Cuando llega un paquete](caso:recibir-un-paquete) escribe en la memoria, y [cuando hay que mandarlo](caso:mandar-un-paquete) la lee. El núcleo hace casi lo mismo las dos veces. Prepara una ficha, toca el [timbre](registros-de-red) y espera el [aviso](aviso). Al mandar, además, llena él el búfer.',
        ],
      },
      {
        titulo: 'Si nadie los recoge',
        parrafos: [
          'Tiene un poco de memoria suya en la que caben unos cuantos.{ldd3 cap. 17, p. 526} Cuando [no queda ningún hueco preparado](caso:sin-fichas) se llena, y el que venga después se pierde, porque no se puede parar lo que ya viene por el cable. Quien lo mandó se dará cuenta más tarde, al ver que nadie le contesta.',
        ],
      },
      {
        titulo: 'Un controlador que es un programa',
        parrafos: [
          'La parte del sistema operativo que sabe tratar con una tarjeta se llama controlador, en inglés *driver*, y no tiene nada que ver con el [controlador de memoria](controlador-de-memoria), que es un trozo del chip. El de esta tarjeta le deja los huecos apuntados en un [anillo](anillo).',
        ],
      },
    ],
  },

  'registros-de-red': {
    apartados: [
      {
        parrafos: [
          'Unas pocas casillas dentro de la tarjeta a las que se les han dado direcciones, como si fueran memoria. El núcleo escribe en ellas con la instrucción de siempre, y la escritura [sale hacia la tarjeta](salida-pcie).{ostep §36.6, p. 8} Se cuenta despacio en «Hablar con el hardware».',
        ],
      },
      {
        titulo: 'El timbre',
        parrafos: [
          'Una de ellas sirve para decir que hay trabajo. El núcleo escribe [el número de la última ficha buena](caso:recibir-un-paquete), y la tarjeta ya sabe hasta dónde puede llegar. Vale igual para anunciar una que cincuenta.',
        ],
      },
      {
        titulo: 'Por qué las fichas no están aquí',
        parrafos: [
          'Para escribir cada dato habría que cruzar el [enlace](enlace). En la memoria las tienen a mano los dos, y por aquí solo pasa el aviso, de manera que con ocho fichas nuevas el núcleo cruza una sola vez.',
        ],
      },
      {
        titulo: 'Escribir aquí no es guardar',
        parrafos: [
          'En la memoria, escribir dos veces el mismo número es lo mismo que escribirlo una. Aquí puede ser dar la orden dos veces. Estas direcciones se dejan fuera de las cachés,{ldd3 cap. 15, p. 425} porque una escritura que se quedara esperando en una no llegaría a la tarjeta.',
        ],
      },
      {
        titulo: 'Si nadie lo toca',
        parrafos: [
          'Las fichas están bien, los búferes vacíos y la tarjeta quieta, porque ella no sabe que alguien ha escrito algo en la memoria.',
        ],
      },
    ],
  },

  anillo: {
    apartados: [
      {
        parrafos: [
          'Una tabla en la memoria en la que el núcleo y la tarjeta se dejan recados. Cada renglón es una ficha, y dice dónde hay un [búfer](bufer), cuánto cabe en él y si ya se puede usar. Como los paquetes llegan sin avisar, los huecos tienen que estar apuntados de antemano.{ldd3 cap. 15, p. 441}',
        ],
      },
      {
        titulo: 'Por qué en círculo',
        parrafos: [
          'En la memoria las fichas están en fila, y cuando se llega a la última se vuelve a la primera. Así la misma tabla sirve siempre. La tarjeta va delante gastando fichas, y el núcleo va detrás, recogiendo paquetes y dejando cada ficha otra vez lista.',
        ],
      },
      {
        titulo: 'Cuántas hacen falta',
        parrafos: [
          'Las que se gasten mientras el núcleo está con otra cosa. A 1 Gbit/s llega un paquete cada 12 microsegundos, así que ocho fichas duran 96, y si el núcleo tarda más en volver, [el noveno no tiene dónde caer](caso:sin-fichas). Con 256 tendría tres milisegundos.',
        ],
      },
      {
        titulo: 'Con la primera en la mano',
        parrafos: [
          'Cuando no llega ningún paquete, todas las fichas están libres y la tarjeta espera con la primera ya leída, a veces durante horas. En el anillo que se usa para mandar es al revés, y si no hay ninguna ficha lista es que no hay nada que mandar.',
        ],
      },
      {
        titulo: 'La marca, la última',
        parrafos: [
          'La tarjeta puede leer una ficha en cualquier momento, también a medio escribir, y para eso está la marca de lista, que se pone al final. Pero un núcleo puede cambiar el orden en que salen sus escrituras, y entonces [la marca se ve antes que la dirección](caso:la-marca-se-adelanta).',
          'Entre las dos se pone una barrera, una instrucción que no deja que lo de después adelante a lo de antes.{guia «Types of DMA mappings»} Por qué un núcleo hace esas cosas se cuenta en «El orden que nadie prometió».',
        ],
      },
      {
        titulo: 'Escriben los dos',
        parrafos: [
          'El núcleo pone la marca de lista y la tarjeta la de usada, en el mismo sitio y sin parar. Esta memoria se pide de una clase aparte, la coherente, en la que cada uno ve lo que escribe el otro sin tener que hacer nada más.{guia «Types of DMA mappings»}',
        ],
      },
    ],
  },

  bufer: {
    apartados: [
      {
        parrafos: [
          'Los bytes que se van a mandar, o el hueco para los que van a llegar. En la lámina son ocho líneas, 512 bytes. Es memoria como cualquier otra, y lo que tiene de especial son las reglas, porque la usan dos que no se ven.',
        ],
      },
      {
        titulo: 'De quién es',
        parrafos: [
          'Del programa hasta que la [ficha](anillo) queda marcada, y de la tarjeta desde entonces hasta que avisa.{ldd3 cap. 15, p. 449} Nada impide mirarlo antes, pero [quien lo hace](caso:leer-antes) se lleva trozos del paquete nuevo pegados a los del anterior, y no salta ningún error.',
          'Al mandar es igual. [Hasta que llega el aviso](caso:mandar-un-paquete) el programa no puede escribir otra cosa en él, porque a lo mejor la tarjeta lo está leyendo.',
        ],
      },
      {
        titulo: 'Un sitio con tres números',
        parrafos: [
          'El programa lo conoce por su puntero, que es una dirección virtual, y el controlador de la memoria usa la física. En la ficha va otra, la de bus, que es la que entiende la tarjeta.{guia «CPU and DMA addresses»} En [el paquete que llega](caso:recibir-un-paquete), la de bus cae en la página 7 y la física en la 49, y el puntero del programa estaría en otra cualquiera.',
        ],
      },
      {
        titulo: 'No se puede mover',
        parrafos: [
          'El sistema operativo puede llevarse una página al disco y darle su sitio a otro. A los núcleos no les afecta, porque cambia también la tabla con la que traducen, pero la tarjeta no mira esa tabla y seguiría escribiendo en el sitio de antes. Fijar una página es pedirle al sistema que la deje donde está.',
          'La memoria que da `malloc` no está fijada, y [para mandarla a la gráfica](caso:llevar-a-la-gpu) hay que pasarla antes por otra que sí.',
        ],
      },
      {
        titulo: 'Solo líneas enteras',
        parrafos: [
          'Conviene que empiece y acabe en múltiplos de 64, para no compartir ninguna línea con nadie. En una placa en la que las tarjetas no preguntan a las cachés, [compartir una](caso:linea-compartida) acaba perdiendo lo de uno de los dos.',
        ],
      },
      {
        titulo: 'Que no quede apuntado en ningún sitio',
        parrafos: [
          'Al devolver un búfer hay que borrar su dirección de todas partes, porque [una ficha olvidada](caso:direccion-equivocada) sigue mandando a la tarjeta hasta aquí cuando la página ya es de otro. Que eso acabe bien depende del [IOMMU](iommu).',
        ],
      },
    ],
  },

  'dma-de-red': {
    apartados: [
      {
        parrafos: [
          'El circuito de la tarjeta que lee y escribe en la memoria del ordenador. DMA es *direct memory access*, acceso directo a la memoria, y directo quiere decir que los bytes no pasan por ningún núcleo.{ostep §36.5, pp. 6-7} Por lo demás sí pasan, por el [enlace](enlace), el [IOMMU](iommu), la [red del chip](red-del-chip) y el [controlador de la memoria](controlador-de-memoria).',
        ],
      },
      {
        titulo: 'Lo que hace con cada paquete',
        parrafos: [
          'Lee la siguiente [ficha](anillo), que también está en la memoria, y con la dirección que encuentra [va dejando el paquete](caso:recibir-un-paquete) línea a línea. Después marca la ficha y avisa. Para 512 bytes son ocho líneas, y además leer la ficha y escribir la marca.',
        ],
      },
      {
        titulo: 'Lo que le queda al núcleo',
        parrafos: [
          'Un núcleo sigue teniendo que reservar el búfer, conseguir su dirección, escribir la ficha, tocar el timbre y atender el aviso, y todo eso cuesta lo mismo para 64 bytes que para 64 000. El DMA se lleva la parte que crece con el tamaño.',
        ],
      },
      {
        titulo: 'Obedece',
        parrafos: [
          'No sabe qué es un programa ni de quién es cada página. Si la ficha lleva a un sitio escribe en él, [aunque ya sea de otro](caso:sin-iommu), y evitarlo es trabajo del IOMMU.',
        ],
      },
      {
        titulo: 'Cuando la dirección no le cabe',
        parrafos: [
          'Algunas tarjetas escriben las direcciones con 32 bits, y no pasan de los 4 GiB. Si el búfer está más arriba, el sistema les da otro más abajo y [un núcleo lo copia después](caso:no-le-llega). Se llama búfer de rebote,{ldd3 cap. 15, p. 445} y con él todo funciona, aunque se pierde lo que se iba a ganar.',
        ],
      },
    ],
  },

  iommu: {
    apartados: [
      {
        parrafos: [
          'Las tarjetas escriben en la memoria sin que las vea ningún núcleo. Esta pieza sí las ve, porque está entre ellas y la memoria y mira cada dirección antes de dejarla pasar. En la lámina es el arco, y al lado tiene su tabla.',
        ],
      },
      {
        titulo: 'De un número a otro',
        parrafos: [
          'Va por páginas de 4096 bytes, igual que las tablas de los programas. [La tarjeta pide la página 7](caso:recibir-un-paquete), en la tabla pone que es la 49, y la escritura sigue hacia la 49 sin que cambie el sitio dentro de la página. El byte 100 de la 7 es la dirección 7 × 4096 + 100 = 28 772, y sale como 49 × 4096 + 100 = 200 804.',
        ],
      },
      {
        titulo: 'Lo que no deja pasar',
        parrafos: [
          'Si la tarjeta pide una página que no está en la tabla, [la escritura se queda delante del arco](caso:direccion-equivocada) y el sistema apunta qué tarjeta ha sido y qué pedía. En la página que iba a pisar no ha cambiado nada.',
        ],
      },
      {
        titulo: 'El mismo error sin él',
        parrafos: [
          'Si nadie traduce, el número que escribe la tarjeta es el de la memoria de verdad, y [el paquete cae donde diga](caso:sin-iommu). Lo paga otro programa, y seguramente mucho después. Para llegar ahí basta una dirección que nadie borró, o una tarjeta hecha con mala idea.',
        ],
      },
      {
        titulo: 'Otras cosas que permite',
        parrafos: [
          'Un búfer grande suele estar repartido en páginas sueltas, y la tabla puede enseñárselas a la tarjeta como si fueran seguidas.{ldd3 cap. 15, p. 413} A la tarjeta [que no sabe escribir direcciones altas](caso:no-le-llega) puede darle una baja que acabe arriba.',
        ],
      },
      {
        titulo: 'Quitar un permiso cuesta',
        parrafos: [
          'Para traducir deprisa guarda copias de las filas que más usa. Cuando se borra una fila hay que hacerle olvidar su copia, y eso lleva tiempo, así que en los PC Linux suele juntar varias y olvidarlas todas a la vez. Es lo que quiere decir el `DMA-FQ` que sale en el capítulo. Va más deprisa, pero durante un rato la tarjeta todavía puede escribir en un búfer que ya se ha devuelto.',
        ],
      },
      {
        titulo: 'Solo mira adónde',
        parrafos: [
          'Si la página está concedida deja pasar lo que sea, también un paquete que el programa [va a leer antes de tiempo](caso:leer-antes). Cada tarjeta tiene su propia tabla, y la página 7 de la de red no es la 7 de la [gráfica](gpu).',
        ],
      },
    ],
  },

  aviso: {
    apartados: [
      {
        parrafos: [
          'Cuando la tarjeta acaba tiene que decirlo, y lo hace con una señal que obliga a un núcleo a dejar lo que tenga entre manos y atenderla. Se llama interrupción, y lo que hace el núcleo al recibirla se cuenta en «Que el hardware te avise». Aquí quiere decir que el [búfer](bufer) vuelve a ser del programa.',
        ],
      },
      {
        titulo: 'La memoria no dice nada',
        parrafos: [
          'Los bytes llegan a ella sin hacer ruido, y un programa que [mira antes](caso:leer-antes) no puede distinguir un paquete entero de uno a medias.',
        ],
      },
      {
        titulo: 'Preguntar todo el rato',
        parrafos: [
          'Un núcleo podría leer la ficha una y otra vez hasta verla marcada. Con un paquete cada 12 microsegundos, a 1,4 GHz cada espera serían casi 17 000 ciclos mirando lo mismo, mientras que con la interrupción los gasta en otra cosa.{ostep §36.4, pp. 5-6}',
        ],
      },
      {
        titulo: 'Que no avise tanto',
        parrafos: [
          'Atender un aviso obliga a guardar lo que se estaba haciendo y a recuperarlo después. [Con uno por paquete](caso:un-aviso-para-ocho) pueden ser unos 80 000 por segundo, y llega un momento en que el ordenador solo atiende avisos y no le queda tiempo para los paquetes.{ostep §36.4, p. 6}',
          'Hay tarjetas que esperan un poco y avisan de varios de una vez. Linux tiene otra salida, y cuando hay mucho tráfico le pide a la tarjeta que se calle y mira él el anillo de vez en cuando.{ldd3 cap. 17, p. 525}',
        ],
      },
      {
        titulo: 'Después del último byte',
        parrafos: [
          'El aviso no puede llegar antes que los datos. Si los adelantara, el núcleo leería un búfer a medio llenar convencido de que está entero.',
        ],
      },
    ],
  },

  gpu: {
    apartados: [
      {
        parrafos: [
          'Otro procesador, hecho para repetir la misma cuenta muchas veces a la vez. Tiene sus [unidades de cálculo](calculo-de-gpu), [su memoria](memoria-de-gpu) y un [motor](dma-de-gpu) que lleva y trae los datos. Para el resto de la placa es una tarjeta más, con su enlace y su tabla en el [IOMMU](iommu), y lee la memoria sin pasar por un núcleo.',
        ],
      },
      {
        titulo: 'El mismo cable, 102 ms o 40',
        parrafos: [
          '[Desde memoria corriente](caso:llevar-a-la-gpu), medio gigabyte tarda 102 ms, y un núcleo trabaja 92. [Desde memoria fijada](caso:desde-memoria-fijada) tarda 40, y el núcleo trabaja una décima de milisegundo. Los bytes son los mismos, pero en el primer caso hay que copiarlos antes a un sitio que no se mueva.',
        ],
      },
      {
        titulo: '¿Y si los leyera de donde están?',
        parrafos: [
          'Puede hacerlo, a través del [enlace](enlace), aunque entonces le llegan como mucho a 15,75 GB/s, y una como la V100 lee [su memoria](memoria-de-gpu) cincuenta y siete veces más deprisa.{cuda §10.1, p. 31} Con miles de unidades pidiendo, casi siempre sale a cuenta traerlos primero.',
        ],
      },
      {
        titulo: 'Cuándo no merece la pena el viaje',
        parrafos: [
          'Llevar medio gigabyte y devolverlo son unos 80 ms, antes de haber hecho nada. En el capítulo se prueba con 32 millones de números. Con una multiplicación y una suma por cada uno acaba antes un núcleo, en 15 ms contra 22, pero con 256 de cada él tarda 682 y la tarjeta, 25.',
        ],
      },
    ],
  },

  'dma-de-gpu': {
    apartados: [
      {
        parrafos: [
          'Entre la memoria del ordenador y la de la gráfica, los datos los lleva este circuito. Hace lo mismo que el [motor de la tarjeta de red](dma-de-red), y va aparte de las [unidades de cálculo](calculo-de-gpu) para que puedan trabajar los dos a la vez.',
        ],
      },
      {
        titulo: 'Solo lee lo que está quieto',
        parrafos: [
          'La memoria que da `malloc` puede cambiar de sitio en cualquier momento, y [no le vale](caso:llevar-a-la-gpu). El controlador de la gráfica, que es un programa, tiene un búfer fijado. Un núcleo va copiando ahí los datos por trozos, y el motor se los lleva de ese búfer.{harris «Pinned Host Memory»}',
        ],
      },
      {
        titulo: 'Quién marca el paso',
        parrafos: [
          'Por el enlace caben 15,75 GB/s. [Si el programa pidió la memoria fijada](caso:desde-memoria-fijada), el motor llega a 13,3. Si no, se queda en 5,3, porque va detrás de un núcleo que copia a ese ritmo y más de la mitad del tiempo lo pasa esperándolo.',
        ],
      },
      {
        titulo: 'Traer el siguiente mientras se calcula',
        parrafos: [
          '[Con tres lotes](caso:solapar) son cuatro turnos en vez de seis, y con cien serían 101 en vez de 200. Se acerca a la mitad y no baja de ahí, y eso si traer un lote cuesta lo mismo que calcularlo. Con diez lotes que se traen en un turno y se calculan en diez, se pasa de 110 a 101.',
          'Para que los dos trabajen a la vez hacen falta memoria fijada y dos colas de órdenes, porque dentro de una cola van en fila.{cuda §10.1.2, pp. 32-33}',
        ],
      },
    ],
  },

  'memoria-de-gpu': {
    apartados: [
      {
        parrafos: [
          'Chips de memoria soldados al lado de la [gráfica](gpu), para ella sola. Aquí acaba el camino de los datos que se le mandan, y empieza el de los resultados que vuelven.',
        ],
      },
      {
        titulo: 'Por qué no le basta la del ordenador',
        parrafos: [
          'Una gráfica pide mucho más de lo que el ordenador puede darle. La memoria de una V100 da 898 GB/s,{cuda §10.1, p. 31} y a ese ritmo medio gigabyte se lee en 0,6 ms, mientras que a los 15,75 GB/s del [enlace](enlace) serían 34. Si hay que repasar los mismos datos muchas veces, el viaje se paga una sola.',
        ],
      },
      {
        titulo: 'Lo que no sale de aquí',
        parrafos: [
          'Un resultado que solo sirve para la cuenta siguiente no tiene por qué volver. NVIDIA recomienda crearlo aquí, usarlo aquí y borrarlo aquí.{cuda §10.1, p. 31}',
        ],
      },
      {
        titulo: 'Más datos que memoria',
        parrafos: [
          'Lo que no cabe de una vez se trae [por lotes](caso:solapar), y mientras se calcula con uno viene otro. El conjunto va entonces al paso del más lento de los dos trabajos.',
        ],
      },
      {
        titulo: 'Quién ha llevado cada byte',
        parrafos: [
          'Ya se puede contestar a la pregunta de la lámina. [Al núcleo de al lado](caso:de-un-nucleo-a-otro) lo llevan las cachés cuando el otro lo lee, y no pasa por la memoria. [De la memoria del otro procesador](caso:leer-lejos) lo trae el núcleo que lo pide, que espera el viaje entero. [A la red](caso:mandar-un-paquete) y [a la gráfica](caso:desde-memoria-fijada) se lo llevan las propias tarjetas, que lo leen de la memoria, y el núcleo solo ha escrito un encargo.',
          'Pero si el dato está en memoria corriente, antes de que la gráfica pueda leerlo [lo copia un núcleo](caso:llevar-a-la-gpu), y ese es el momento que el capítulo pedía buscar.',
        ],
      },
    ],
  },

  'calculo-de-gpu': {
    apartados: [
      {
        parrafos: [
          'Aquí se hacen las cuentas. En la lámina hay 96 cuadraditos, y en una gráfica de verdad son miles. Leen de la [memoria](memoria-de-gpu) que tienen al lado, y ahí dejan los resultados.',
        ],
      },
      {
        titulo: 'Esperar a que haya algo',
        parrafos: [
          'Mientras [los datos vienen de camino](caso:llevar-a-la-gpu) están paradas. En el programa del capítulo, con una multiplicación y una suma por número, la tarjeta tarda 22 ms, y con 256 de cada, 25. Los tres que se han añadido son cálculo, y casi todo lo demás es viaje.',
        ],
      },
      {
        titulo: 'Tenerlas ocupadas',
        parrafos: [
          'Con [un lote en las unidades y otro de camino](caso:solapar), solo esperan en el primer turno.',
        ],
      },
      {
        titulo: 'Que sean muchas no ensancha el cable',
        parrafos: [
          'Si lo que falta son datos, con el doble de unidades habría el doble esperando. Donde sirven de verdad es en los programas que le hacen mucho trabajo a cada byte.',
        ],
      },
    ],
  },
};
