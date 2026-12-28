/**
 * Lo que se lee de cada pieza, en el orden en que se recorren los tres ordenadores. En los tres se quiere lo mismo, 100
 * bytes a partir del 5000, y las cuentas son las de esa lectura. El micronúcleo es el L4 de los apuntes del MIT, y el
 * exonúcleo, el del artículo de 1995.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  xv6: '03-libro-2025-xv6-riscv-rev5',
  mit: '03-guia_curso-2024-mit-61810-l-org',
  engler: '03-paper-1995-engler-exokernel-1995',
  sel4: '03-paper-2009-klein-sel4-2009',
  discos: '03-libro-2023-ostep-37-file-disks',
  archivos: '03-libro-2023-ostep-40-file-implementation',
  dma: 'linux-2026-dma-api-howto',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  monolitico: {
    apartados: [
      {
        parrafos: [
          'Los tres ordenadores de la lámina son el mismo, con la misma memoria, el mismo disco y un programa que quiere leer 100 bytes de un archivo. Cambia cuánto código corre con todos los permisos, y eso lo marca el suelo de oro. El código que está encima puede tocar toda la memoria y darle órdenes a cualquier aparato.',
          'En este primero está encima el sistema operativo entero, que es un solo programa.{xv6 §2.3, p. 23} Dentro hay cuatro servicios, los [archivos](mono-archivos), la [memoria](mono-memoria), la [red](mono-red) y el [controlador](mono-disco), que es el código que sabe hablar con el disco.',
        ],
      },
      {
        titulo: 'Qué es cada cosa del dibujo',
        parrafos: [
          'La bola que brilla es lo que ha pedido el programa, y está siempre donde se ocupan de ello, con oro debajo mientras lo atiende el núcleo. La bandera levantada es la del programa que tiene el procesador. Solo hay un procesador en cada ordenador, así que nunca verás dos arriba a la vez, aunque sí algún momento en el que no hay ninguna. Los cuadros oscuros son los huecos de la memoria de cada programa, y encima van sus páginas, que son los trozos de 4096 bytes en que se reparte.',
        ],
      },
      {
        titulo: 'Leer cuesta una sola entrada',
        parrafos: [
          'Para [traer esos 100 bytes](caso:leer-en-el-monolitico) hay que averiguar en qué bloque del disco están, mirar si ese bloque ya está en la memoria y, si no, pedírselo al disco. De cada cosa se ocupa un servicio distinto, pero como son partes del mismo programa se llaman unos a otros como dos funciones cualesquiera, y en vez de copiarse los datos se pasan la dirección.',
          'En 1995 se midió lo que se ahorra así, en una máquina de 25 MHz con Ultrix, que era un Unix. Llamar a una función y volver costaba 0,28 microsegundos, y entrar en el núcleo y volver sin haber hecho nada, 21,3, que son 76 veces más.{engler tablas 1 y 4, pp. 7-8}',
        ],
      },
      {
        titulo: 'Un error ahí dentro es de todos',
        parrafos: [
          'Entre los cuatro servicios no hay ninguna pared, y por eso [un puntero equivocado en los archivos](caso:se-estrella-el-de-los-archivos) puede escribir encima de lo que lleva apuntado el código de la memoria sin que el procesador proteste, porque desde el oro se puede escribir en cualquier sitio.',
          'Los controladores de Linux tampoco se libran. Muchos vienen en archivos aparte, los módulos, que se cargan con el ordenador en marcha, y es fácil creer que por eso corren aparte. En cuanto se cargan pasan a ser parte del mismo programa, con los mismos permisos que los demás.',
          'La lectura sale de [tu programa](mono-programa).',
        ],
      },
    ],
  },

  'mono-programa': {
    apartados: [
      {
        parrafos: [
          'Por su cuenta puede hacer muy poco. Suma, compara, salta de una instrucción a otra y usa su memoria, y en cuanto quiere algo de fuera, sea una letra en la pantalla o un byte del disco, se lo tiene que pedir al [núcleo](mono-nucleo).',
          'Este quiere 100 bytes a partir del 5000. En Linux eso es una llamada a `pread` con cuatro datos, que son qué archivo, en qué dirección de su memoria quiere los bytes, cuántos y desde cuál, y ahí acaba su parte. [El resto de la lectura](caso:leer-en-el-monolitico) ocurre sin él, y lo único que notará es que la función ha tardado un rato en volver.',
        ],
      },
      {
        titulo: 'Una página nueva se consigue tocándola',
        parrafos: [
          'Nadie llama al núcleo para guardar algo en una variable. El núcleo tiene escrito un mapa de cada programa, que es una lista con las direcciones que puede usar y la página en la que está cada una, y el procesador lo mira cada vez que el programa usa alguna. En muchas no hay todavía ninguna página, porque el núcleo espera a que hagan falta. Cuando el programa escribe en una de esas, [el procesador deja la instrucción a medias](caso:repartir-la-memoria) y entra en el núcleo, que pone la página y hace que la instrucción se repita. Desde el programa solo se ve que esa escritura ha tardado más que otras.',
        ],
      },
      {
        titulo: 'La dirección del disco no es ningún secreto',
        parrafos: [
          'Al disco se le habla escribiendo en unas direcciones de memoria. En la máquina para la que está escrito xv6 la primera es `0x10001000`,{xv6 figura 3.3, p. 34} y cualquiera puede poner ese número en un puntero. Otra cosa es usarlo, porque el procesador la busca en el mapa del programa y [no está](caso:tocar-el-disco). Entra en el núcleo igual que cuando faltaba una página, pero ahora el núcleo mira qué direcciones le había dado, y no es una de ellas.',
          'Si se la diera, los permisos de los archivos no servirían de nada, porque un programa que no pudiera abrir uno leería sus bloques directamente del disco.',
        ],
      },
      {
        titulo: 'Se estrella solo',
        parrafos: [
          'Con un puntero equivocado sin mala intención pasa lo mismo. El núcleo cierra el programa, se queda con sus páginas y sigue con el otro, que no ha notado nada porque entre los dos hay paredes. Dentro del [núcleo](mono-nucleo) no las hay.',
        ],
      },
    ],
  },

  'mono-nucleo': {
    apartados: [
      {
        parrafos: [
          'La mayor parte del tiempo este código está quieto. Se carga al encender el ordenador y se queda en la memoria hasta que se apaga, pero solo corre cuando se entra en él, porque mientras el procesador está con un programa no puede estar también con el núcleo.',
          'Un programa entra cuando pide algo, por ejemplo [leer un archivo](caso:leer-en-el-monolitico). También entra sin querer si tropieza, que es lo que le pasa al que [toca el disco sin permiso](caso:tocar-el-disco). Y a veces se entra sin que el programa haya hecho nada, porque avisa un aparato, como la tarjeta de red cuando [llega un paquete](caso:llega-un-paquete).',
        ],
      },
      {
        titulo: 'Las partes se prestan lo que tienen',
        parrafos: [
          'Los [archivos](mono-archivos) y la [memoria](mono-memoria) trabajan con la misma lista de bloques leídos hace poco.{xv6 §2.3, p. 23} Si fueran dos programas habría dos listas, con el mismo bloque guardado dos veces, o uno tendría que estar copiándole bloques al otro.',
        ],
      },
      {
        titulo: 'Un error que aparece lejos de donde está',
        parrafos: [
          'Pon que el código de los archivos escribe por error un 0 en la cuenta de las páginas libres, que la lleva el de la memoria. Si estuvieran en dos programas, el procesador lo habría parado en esa misma instrucción. Aquí el que escribe tiene todos los permisos, así que el 0 se queda ahí y no pasa nada hasta que alguien mira cuántas páginas quedan. Entonces [el que falla es el código de la memoria](caso:se-estrella-el-de-los-archivos), y quien busca el error empieza por uno que estaba bien.',
          'Hay algo peor que una avería, y es que alguien descubra cómo provocar uno de esos errores a propósito, porque puede acabar con todos los permisos del ordenador.{xv6 §2.3, pp. 23-24}',
        ],
      },
      {
        titulo: 'xv6 se para y Linux prueba a seguir',
        parrafos: [
          'Cuando se da cuenta de que algo va mal, xv6 escribe un mensaje y se para del todo.{xv6 §2.7, p. 29} Linux, si estaba atendiendo a un programa, cierra ese programa y sigue, aunque lo que hubiera a medio hacer se queda a medias. Si lo que estaba atendiendo era un aparato, se para también. Lo decide `oops_end`, en `arch/x86/kernel/dumpstack.c`.',
        ],
      },
      {
        titulo: 'Crece hasta que nadie lo conoce entero',
        parrafos: [
          'Cada aparato nuevo y cada idea nueva van dentro, y llega un día en que ninguna de las personas que lo escriben entiende cómo se relacionan todas las partes.{xv6 §2.3, p. 23} De las cuatro del dibujo, la lectura entra por los [archivos](mono-archivos).',
        ],
      },
    ],
  },

  'mono-archivos': {
    apartados: [
      {
        parrafos: [
          'El disco guarda bloques de 4096 bytes y los distingue por un número. Lo demás (el nombre del archivo, su dueño, dónde empieza y dónde acaba) lo lleva apuntado este código, que de cada archivo sabe qué bloques lo forman y en qué orden.',
        ],
      },
      {
        titulo: 'El byte 5000 está en el bloque 1',
        parrafos: [
          'El archivo de la lámina tiene 10 000 bytes y ocupa tres bloques, el 4, el 1 y el 6, con los dos primeros llenos y los 1808 que faltan en el último. [Le piden 100 bytes](caso:leer-en-el-monolitico) a partir del 5000, y como 5000 = 4096 + 904, el primero de los cien está en la posición 904 del segundo trozo, que es el bloque 1. Pedidos a partir del 8150 habría que leer dos bloques, porque en el 1 quedan 42 y los otros 58 están al principio del 6.',
          'También puede pasar que no haya tantos. Cien bytes a partir del 9950 son solo 50, porque detrás no hay más, y del 10 000 en adelante la respuesta es cero, que es como se le dice a un programa que ha llegado al final.{xv6 §1.2, p. 13}',
        ],
      },
      {
        titulo: 'El permiso se mira al abrir',
        parrafos: [
          '[Al que no puede leer el archivo](caso:tocar-el-disco) le contesta que no, y al disco ni se le pregunta. Es una comparación escrita en C, entre el dueño del archivo y el del programa que lo pide, y si a alguien se le olvidara escribirla el procesador no diría nada. Se hace al abrirlo, y en cada lectura solo se mira lo que quedó apuntado entonces.',
          'De ahí sale algo que sorprende la primera vez. Si le quitas todos los permisos a un archivo que un programa ya tiene abierto, ese programa lo sigue leyendo como si nada. Lo puedes probar con `chmod 000`.',
        ],
      },
      {
        titulo: 'La segunda vez no hace falta el disco',
        parrafos: [
          '[Leer lo mismo otra vez](caso:leer-otra-vez) es mucho más rápido, porque casi todo el tiempo se iba en esperar. La cuenta sí se repite, ya que entretanto alguien puede haber cambiado los bloques del archivo, pero antes de ir a por el 1 se mira en la [memoria](mono-memoria), y sigue allí.',
          'Si este código no existiera, para guardar una carta tendrías que elegir un bloque, acordarte de su número y confiar en que ningún otro programa eligiera el mismo. El [exonúcleo](exonucleo) empieza por ahí.',
        ],
      },
    ],
  },

  'mono-memoria': {
    apartados: [
      {
        parrafos: [
          'A este código casi nadie lo llama a propósito. Un programa [toca una página que no tiene](caso:repartir-la-memoria), el procesador entra en el núcleo, y entonces él coge una libre, la llena de ceros y la apunta en el mapa del programa. Los ceros hacen falta porque la página puede haber sido de otro, y lo que dejó (una contraseña, por ejemplo) sigue ahí hasta que alguien escriba encima.',
          'En el dibujo cada programa tiene tres, y queda una sin dueño.',
        ],
      },
      {
        titulo: 'A quién se la quita cuando no queda ninguna',
        parrafos: [
          'Elige una que parezca que no se usa, la guarda en el [disco](mono-aparato) si ha cambiado y se la da al que la necesita. Al dueño no se le pregunta, y tampoco se le dice.{engler §3.3, p. 6} Como el núcleo no sabe qué va a hacer cada programa a continuación, puede llevarse justo la que iba a usar, y entonces una instrucción que tardaba nanosegundos tardará unos 6 ms, que es lo que le cuesta a un disco de los que giran llegar a un bloque.{discos §37.4, pp. 7-8}',
        ],
      },
      {
        titulo: 'Los bloques leídos también ocupan sitio',
        parrafos: [
          '[Lo que se trae del disco se queda un tiempo](caso:leer-otra-vez) en páginas del núcleo, por si alguien lo vuelve a pedir. Se le llama caché de bloques, *buffer cache*.{xv6 §10.2, p. 91} Es memoria que les vendría bien a los programas, pero también la más fácil de recuperar, porque un bloque que no ha cambiado se puede borrar sin guardarlo. En el disco hay otro igual.',
        ],
      },
      {
        titulo: 'Escribe el mapa y no lo vigila',
        parrafos: [
          'Mientras corre un programa, el núcleo está parado y no puede mirar nada. Las direcciones las busca en el mapa el procesador, que solo entra en el núcleo cuando no encuentra alguna.',
          'Hasta aquí todo lo empieza un programa, pero a la [red](mono-red) le llegan cosas que no ha pedido nadie.',
        ],
      },
    ],
  },

  'mono-red': {
    apartados: [
      {
        parrafos: [
          'Por el cable llegan trozos de hasta unos 1500 bytes, los paquetes, mezclados los de un programa con los de otro, y la tarjeta que los recibe no sabe de quién es ninguno. Averiguarlo es el trabajo de este código.',
        ],
      },
      {
        titulo: 'Hay que abrirlo para saber de quién es',
        parrafos: [
          'Un programa que quiere escuchar elige un número, su puerto, y el tuyo ha elegido el 80. Cuando [llega un paquete](caso:llega-un-paquete), los primeros 14 bytes dicen de qué tarjeta a qué tarjeta va (son los de Ethernet) y los siguientes, que suelen ser 20, de qué ordenador a qué ordenador (los de IP). Detrás van los puertos, de dos bytes cada uno, primero el del que lo manda y después el del que lo recibe.',
          'Como 14 + 20 + 2 = 36, el que hace falta está en los bytes 36 y 37, contando desde cero. Ahí hay un 0 y un 80, que son 0 × 256 + 80 = 80, y el paquete es para ti.',
        ],
      },
      {
        titulo: 'El rato lo pierde otro',
        parrafos: [
          'La tarjeta interrumpe al programa que esté corriendo, que muchas veces es otro y se para por algo que no es suyo, mientras el tuyo no se entera de nada. Lo que ha llegado espera en una página del núcleo hasta que lo pidas. Si tardas mucho y siguen llegando, se acaba el sitio y los que no caben se tiran, y para no llegar a eso, en las conexiones corrientes cada respuesta le dice al otro ordenador cuánto queda.',
        ],
      },
      {
        titulo: 'Un paquete para nadie',
        parrafos: [
          'Si alguien manda algo al puerto 81 y no hay ningún programa escuchando, el paquete se tira y al ordenador que lo envió se le suele contestar que ahí no hay nadie. Así sabe que se ha equivocado de número y no se queda esperando.',
        ],
      },
      {
        titulo: 'xv6 funciona sin nada de esto',
        parrafos: [
          'Añadirle el controlador de una tarjeta de red es uno de los ejercicios de su libro.{xv6 §6.6, p. 61} Los otros tres servicios no la necesitan. La tarjeta es un aparato más, y a los aparatos les habla un [controlador](mono-disco).',
        ],
      },
    ],
  },

  'mono-disco': {
    apartados: [
      {
        parrafos: [
          'Este código vale para una clase de disco y para ninguna más. Sabe en qué dirección se escribe el número del bloque, en cuál la orden de leer y qué bit dice que ha acabado, y con otra clase cambia todo eso y hace falta otro controlador.',
          'A cambio, nadie más lo tiene que saber. Los [archivos](mono-archivos) piden «el bloque 1, aquí» [llamando a una función](caso:leer-en-el-monolitico), y les da igual qué haya detrás.',
        ],
      },
      {
        titulo: 'Da la orden y no se queda mirando',
        parrafos: [
          'A un disco de los que giran le cuesta unos 6 ms llegar a un bloque cualquiera,{discos §37.4, pp. 7-8} y en ese tiempo un procesador a 3 GHz da 18 millones de pulsos. Sería una pena gastarlos en esperar, así que el núcleo le da el procesador al otro programa, y cuando el disco acabe ya interrumpirá.',
        ],
      },
      {
        titulo: 'Donde se juntan los errores',
        parrafos: [
          'La mayoría de los errores de un núcleo están en sus controladores, según los apuntes del MIT,{mit «Why the interest in microkernels?»} y tiene su explicación. Hay muchos aparatos, cada uno hace muchas cosas y su manual suele explicarlas mal, y en muchos sistemas el código que los maneja ocupa más que el resto del núcleo.{xv6 §6.5, p. 60} Todo eso está encima del oro, de modo que un puntero equivocado en el controlador de una cámara puede hacer [el mismo daño](caso:se-estrella-el-de-los-archivos) que uno en los archivos.',
        ],
      },
      {
        titulo: 'Un disco lleno que no aparece',
        parrafos: [
          'Al instalar un sistema antiguo en un ordenador demasiado nuevo, a veces dice que no hay ningún disco. El disco está, con todo lo suyo dentro, y lo que falta es el código que sabe hablarle.',
          'Al otro lado de la orden está el [aparato](mono-aparato).',
        ],
      },
    ],
  },

  'mono-aparato': {
    apartados: [
      {
        parrafos: [
          'Dieciséis bloques numerados y dos órdenes, la de leer uno y la de escribirlo. En un disco de verdad lo que cambia es la cantidad, y uno de 1 TB tiene 244 140 625 bloques de 4096 bytes.',
        ],
      },
      {
        titulo: 'El bloque lo lleva él a la memoria',
        parrafos: [
          'En la orden va también la dirección donde se quiere, y [el disco lo escribe allí](caso:leer-en-el-monolitico) sin que el procesador mueva un byte. Se llama acceso directo a memoria, DMA,{xv6 §6.5, p. 60} y es lo que permite que el otro programa corra mientras tanto.',
        ],
      },
      {
        titulo: 'En qué se van los 6 ms',
        parrafos: [
          'En un disco rápido de los que giran, llevar el brazo hasta la pista cuesta unos 4 ms, y luego hay que esperar a que el bloque pase por debajo, que de media es media vuelta, otros 2. Leerlo, una vez ahí, son 0,03.{discos §37.4, pp. 7-8} Los que no giran no tienen ni brazo ni vueltas, y contestan mucho antes.',
        ],
      },
      {
        titulo: 'Lo que está escrito puede no estar guardado',
        parrafos: [
          'Cuando un programa escribe en un archivo, el núcleo suele contestarle que ya está con los datos todavía en la memoria, y los lleva al disco entre 5 y 30 segundos después.{archivos §40.7, p. 15} Se hace para trabajar menos, porque si en ese rato se escribe diez veces en el mismo bloque, al disco llega una. Si entretanto se va la luz no llega ninguna, y el programa ya había dicho que estaba guardado.',
        ],
      },
      {
        titulo: 'Aquí espera lo que no cabe en la memoria',
        parrafos: [
          '[Las páginas que se le quitan a un programa](caso:repartir-la-memoria) van a un trozo del disco apartado para eso, hasta que vuelvan a hacer falta.',
          'Órdenes solo recibe del [controlador](mono-disco), y [un programa que lo intente](caso:tocar-el-disco) no llega a tocarlo. En el [segundo ordenador](micronucleo) el disco es igual que este, pero el código que le habla ya no está encima del oro.',
        ],
      },
    ],
  },

  micronucleo: {
    apartados: [
      {
        parrafos: [
          'El oro se ha quedado en una isla pequeña. Dentro del núcleo hay tres cosas, que son pasar [mensajes](micro-mensajes), repartir [turnos](micro-hilos) y mantener [separada](micro-espacios) la memoria de cada programa. El código de los archivos, el que habla con el disco y el que reparte las páginas son programas corrientes, cada uno con sus paredes y ninguno con los permisos del núcleo.{xv6 §2.3, p. 24}',
        ],
      },
      {
        titulo: 'Un núcleo que se puede leer entero',
        parrafos: [
          'El dibujo se parece a L4, que tiene unas 13 000 líneas.{mit «L4»} A 50 por página sale un libro de 260, y cuanto menos código pueda pararlo todo, menos sitio hay para el error que lo pare. Los errores de los demás se quedan donde ocurren. [Si se equivoca el de los archivos](caso:se-estrella-el-de-los-archivos), se cierra ese programa y se arranca otro, sin apagar nada.',
        ],
      },
      {
        titulo: 'A los servicios hay que escribirles',
        parrafos: [
          'Cada uno está en su propia memoria, así que a ninguno se le puede llamar como a una función. [La misma lectura](caso:leer-en-el-micronucleo) son aquí cuatro mensajes y un aviso, los cinco sobres del dibujo, y ninguno llega sin pasar por el núcleo.',
        ],
      },
      {
        titulo: 'Puede que lleves uno en el bolsillo',
        parrafos: [
          'En los primeros, un mensaje costaba tanto que muchos dieron la idea por perdida.{mit «problem: IPC performance»} En los noventa se abarató mucho, hasta el punto de que se puso un Linux entero a correr encima de L4, como un programa más, y con el ordenador muy cargado iba solo un poco más lento que el de siempre.{mit «Whole-system benchmark: AIM»} Pero ir casi igual no es motivo para cambiar de sistema, y en los ordenadores corrientes se quedó lo que había. Donde sí se usan es dentro de otros aparatos, algunos teléfonos entre ellos, haciendo un trabajo del que su dueño no suele tener noticia.{mit «L4» y «What’s the current situation?»}',
          'La lectura vuelve a empezar en [tu programa](micro-programa).',
        ],
      },
    ],
  },

  'micro-programa': {
    apartados: [
      {
        parrafos: [
          'No sabe que ha cambiado de ordenador. Llama a la misma función que en Linux, y es la biblioteca de C la que, en vez de pedirle los 100 bytes al núcleo, le manda un [mensaje](mensaje-1) al servidor de archivos,{mit «how does L4/Linux fork() work?»} porque aquí el núcleo no tiene archivos que ofrecer.',
          '[Desde el primer mensaje hasta el cuarto](caso:leer-en-el-micronucleo) está parado, con la bandera abajo, y el procesador lo van teniendo los servicios que trabajan para él.',
        ],
      },
      {
        titulo: 'Lo que tarda de más',
        parrafos: [
          'Se midió con una petición que no hace casi nada, la de preguntar qué número de proceso tiene uno. En aquel Linux puesto encima de L4 tardaba algo más del doble que en uno corriente, porque donde había una entrada en el núcleo había dos.{mit «IPC microbenchmarks»} En una lectura que tiene que esperar al disco, la diferencia ni se ve. La cuenta está en el [último mensaje](mensaje-4).',
        ],
      },
      {
        titulo: 'Lo que no puede estropear',
        parrafos: [
          '[Si da vueltas sin parar](caso:turnos) molesta poco, porque se le van en eso sus turnos y a los demás les siguen llegando los suyos. [Si quiere escribir en la memoria del servidor](caso:tocar-la-memoria-del-otro), no llega a ocurrir y el programa acaba cerrado.',
        ],
      },
      {
        titulo: 'Un mensaje que no ha escrito él',
        parrafos: [
          'Cuando toca una página que no tiene, [el núcleo escribe en su nombre](caso:pagina-en-el-micronucleo) y contesta el [paginador](micro-paginador). El programa solo ha usado una dirección, igual que en el monolítico.',
        ],
      },
    ],
  },

  'mensaje-1': {
    apartados: [
      {
        parrafos: [
          'Son cuatro números: qué se quiere hacer, con qué archivo, desde qué byte y cuántos. A 8 bytes cada uno hacen 32, que caben en los registros del procesador, así que un mensaje como este [no llega a pasar por la memoria](caso:un-mensaje).{mit «L4’s fast IPC»}',
          'La función que hace falta existe, pero está en la memoria del servidor, y en el mapa de tu programa no hay ninguna dirección que lleve hasta ella. El único que llega a las dos memorias es el núcleo, y por eso tiene que llevarlo él.',
        ],
      },
      {
        titulo: 'El remite lo pone el núcleo',
        parrafos: [
          '[De cada mensaje mira a quién va](caso:leer-en-el-micronucleo), que se dice con un número,{mit «L4 services»} y al entregarlo añade el del que lo manda.{mit «Here’s a slow IPC design»} Si ese lo escribiera el programa, podría poner el de otro y leer sus archivos. Lo que dice el mensaje no lo lee. El que pide un archivo que no existe se entera por el servidor, que es el que sabe de archivos.',
        ],
      },
      {
        titulo: 'Tu programa hace cola',
        parrafos: [
          'El mensaje no se guarda en ningún sitio. El que lo manda se queda parado hasta que el otro pide el siguiente,{mit «L4’s fast IPC»} de modo que si hay tres delante pasarán antes los tres. Cuando le toca, lo recoge el [servidor de archivos](micro-archivos).',
        ],
      },
    ],
  },

  'micro-archivos': {
    apartados: [
      {
        parrafos: [
          'El código es el del monolítico, y hace la misma cuenta: 5000 = 4096 + 904, el segundo trozo, [el bloque 1](caso:leer-en-el-micronucleo). Para saber qué bloques forman un archivo y quién puede leerlo no hace falta mandar en el procesador, y por eso cabe en un programa corriente.{xv6 §2.3, p. 24} La diferencia está en lo que viene después, porque el controlador ya no está al lado y en vez de llamarlo hay que mandarle [otro mensaje](mensaje-2).',
        ],
      },
      {
        titulo: 'A veces basta con dos mensajes',
        parrafos: [
          'Si el que pide no puede leer el archivo, contesta que no y ahí se acaba la conversación. [Con un bloque que se ha leído hace poco](caso:leer-otra-vez) pasa algo parecido, porque lo tiene guardado en una de sus páginas y no le hace falta escribir al controlador.',
        ],
      },
      {
        titulo: 'De uno en uno se forma cola',
        parrafos: [
          'Mientras espera al disco por una petición no puede atender las demás, y a 6 ms cada una, si llegan diez a la vez, la última tendrá su respuesta a los 60. Se arregla haciendo que lleve varias a medias, con un hilo para cada una, que es lo que hacía el Linux que corría encima de L4. Tenía uno por programa.{mit «L4/Linux system calls via IPC»}',
        ],
      },
      {
        titulo: 'Para arrancarlo hace falta un archivo',
        parrafos: [
          '[Cuando se estrella](caso:se-estrella-el-de-los-archivos), el núcleo lo cierra, los demás siguen y alguien arranca otro, que lee del disco lo que necesita saber. Lo que tuviera en la memoria sin guardar se ha perdido. Pero su propio programa está en un archivo, y los archivos los servía él, así que el que vaya a arrancarlo tiene que haberse guardado antes una copia en la memoria.',
        ],
      },
      {
        titulo: 'La lista de permisos está a salvo',
        parrafos: [
          'Quién puede leer cada archivo lo tiene apuntado en su memoria, y [desde otro programa no hay manera de llegar](caso:tocar-la-memoria-del-otro), porque en el mapa de los demás no aparece.',
        ],
      },
    ],
  },

  'mensaje-2': {
    apartados: [
      {
        parrafos: [
          'Lleva un solo dato, el 1. El nombre del archivo se ha quedado en el [servidor](micro-archivos), porque al [controlador](micro-disco) no le serviría de nada. Tu programa ha pedido 100 bytes desde el 5000, el servidor lo ha convertido en un bloque, y el controlador lo convertirá en las órdenes que entiende su disco. En el monolítico [se hace igual](caso:leer-en-el-monolitico), con llamadas a función.',
        ],
      },
      {
        titulo: 'Repetirlo no estropea nada',
        parrafos: [
          '[Si el controlador se cierra](caso:falla-el-controlador) con la petición a medias, el que lo sustituye no sabe nada de ella y el servidor se la manda otra vez. Puede hacerlo porque leer dos veces un bloque da lo mismo que leerlo una. Con «añade 100 bytes al final» no se podría, porque la segunda vez habría 200.',
        ],
      },
      {
        titulo: 'El controlador solo hace caso al servidor',
        parrafos: [
          'Si tu programa pudiera escribirle directamente se saltaría los permisos, porque el controlador no entiende de archivos y lee el bloque que le digan. Lo salva el remite, que lo pone el núcleo y no se puede falsificar.',
        ],
      },
      {
        titulo: 'Dos programas parados',
        parrafos: [
          'El tuyo espera al servidor y el servidor espera al controlador. Si a este se le ocurriera ahora pedirle un archivo al servidor, se quedarían los dos esperándose para siempre. Cuando se escribe un sistema así hay que cuidar que nadie le pida nada al que le está pidiendo algo a él.',
        ],
      },
    ],
  },

  'micro-disco': {
    apartados: [
      {
        parrafos: [
          'A este programa lo distinguen del tuyo unas pocas direcciones. El núcleo le ha puesto en el mapa las que sirven para darle órdenes al disco,{mit «L4 services»} y con eso basta, porque hablarle a un aparato es escribir en una dirección, y el que la tiene en su mapa no necesita ningún otro permiso. Las de la tarjeta de red no se las ha dado, así que con ella no puede hacer nada.',
          '[Le llega el 1](caso:leer-en-el-micronucleo), le da la orden al disco y se queda parado hasta que el núcleo le diga que ha acabado.',
        ],
      },
      {
        titulo: 'El mismo código, donde hace menos daño',
        parrafos: [
          'Para sacarlo del núcleo no hace falta escribirlo de nuevo. El Linux que corría encima de L4 usaba sus controladores de siempre, sin cambiarlos.{mit «L4/Linux server uses Linux device drivers unchanged!»} Lo que cambia es lo que pasa [cuando uno se estrella](caso:falla-el-controlador), que se cierra él, se arranca otro y el servidor repite la petición. Tu programa solo notará que ha tardado más.',
        ],
      },
      {
        titulo: 'Todavía puede estropearlo todo',
        parrafos: [
          'En la orden va la dirección de la memoria donde el disco tiene que dejar el bloque, y el disco obedece sin mirar de quién es esa memoria. [Con una dirección equivocada](caso:el-disco-escribe-solo), este programa estropea por medio del disco lo que él no puede tocar. Cómo se evita se cuenta en el [disco](micro-aparato).',
          'Si la orden iba bien, lo siguiente que recibe es el [aviso](aviso).',
        ],
      },
    ],
  },

  aviso: {
    apartados: [
      {
        parrafos: [
          'De los cinco sobres de la lectura, este es el único que no escribe un programa. El disco ha acabado e interrumpe, el procesador entra en el núcleo, como con cualquier interrupción, y el núcleo, que no sabe qué es un disco, mira a quién le tocan las interrupciones de ese aparato y [se lo dice en un mensaje](caso:leer-en-el-micronucleo).{mit «L4 services»}',
        ],
      },
      {
        titulo: 'Por qué no se queda preguntando',
        parrafos: [
          'El controlador podría mirar el disco una y otra vez hasta que dijera que ha acabado, pero se le irían en preguntar [los mismos 18 millones de pulsos](mono-disco) que en el monolítico se aprovechan para otro programa. Con aparatos que contestan enseguida y sin parar sí sale a cuenta, porque atender una interrupción también cuesta, y hay controladores que cambian de una manera a la otra según lo ocupado que esté el aparato.{xv6 §6.5, p. 60}',
        ],
      },
      {
        titulo: 'No dice si ha ido bien',
        parrafos: [
          'El disco interrumpe cuando acaba, también si no ha podido leer el bloque. Eso lo comprueba el [controlador](micro-disco) en cuanto se despierta, y lo cuenta en el [mensaje siguiente](mensaje-3).',
        ],
      },
      {
        titulo: 'Si se pierde, se paran tres',
        parrafos: [
          'El controlador espera el aviso, el servidor espera al controlador y tu programa, al servidor. Por eso un controlador prudente pide que lo despierten también cuando pasa demasiado tiempo, y entonces mira él mismo cómo está el disco.',
        ],
      },
    ],
  },

  'mensaje-3': {
    apartados: [
      {
        parrafos: [
          'Un bloque de 4096 bytes no cabe en un mensaje. En los registros entran unas decenas de bytes, y copiarlo de una memoria a otra sería gastar lo que se había ahorrado, así que en L4 se manda la página donde está, y [el núcleo la pone en el mapa del servidor](caso:leer-en-el-micronucleo).{mit «L4’s fast IPC»} Los bytes siguen donde los dejó el disco, y ahora los ve también el servidor.',
          'De ahí saca los 100 que empiezan en el 904. Con el resto del bloque se queda, por si [se lo vuelven a pedir](caso:leer-otra-vez).',
        ],
      },
      {
        titulo: 'Un error es mejor que unos bytes inventados',
        parrafos: [
          'Los discos fallan, y entonces este mensaje trae un error y ninguna página. El [servidor](micro-archivos) no tiene otro sitio de donde sacar esos bytes, de modo que lo único que puede hacer es contárselo a tu programa en el [cuarto](mensaje-4). Si se los inventara, nadie sabría que son inventados.',
        ],
      },
      {
        titulo: 'Un bloque leído para nada',
        parrafos: [
          'Si el controlador se cerrara justo antes de mandar esto, el bloque estaría en la memoria y no lo sabría nadie. [Habría que volver a pedirlo](caso:falla-el-controlador), y el disco lo leería otra vez.',
        ],
      },
    ],
  },

  'mensaje-4': {
    apartados: [
      {
        parrafos: [
          'Despierta a [tu programa](micro-programa), que [estaba parado](caso:leer-en-el-micronucleo) desde que preguntó, y le trae los 100 bytes. En registros de 8 harían falta trece, que son demasiados, así que los copia el núcleo. Como sabe dónde los tiene uno y dónde los quiere el otro, le basta con una copia, directa de una memoria a la otra.{mit «L4’s fast IPC»}',
        ],
      },
      {
        titulo: 'En hablar se va menos de una milésima',
        parrafos: [
          'Pon que cada mensaje cuesta 1 µs. Los cuatro y el aviso son 5, y el disco ha tardado 6 ms, que son 6000, así que en una lectura como esta da casi igual lo que cueste un mensaje.',
          '[En la segunda lectura](caso:leer-otra-vez) al disco no se le pregunta nada. Quedan los 2 µs de dos mensajes y lo que tarde el servidor en encontrar el bloque, o sea que casi todo es hablar, y ahí sí importa [que un mensaje cueste poco](micro-mensajes).',
        ],
      },
      {
        titulo: 'Una respuesta que no llega',
        parrafos: [
          'Si el servidor [se cierra](caso:se-estrella-el-de-los-archivos) con una petición a medias, el trabajo puede estar hecho y aun así tu programa no volvería a correr, porque nadie le diría que siga. Alguien tiene que avisar a los que esperaban, aunque sea con un error.',
          'La memoria también se pide por mensaje, y la da el [paginador](micro-paginador).',
        ],
      },
    ],
  },

  'micro-paginador': {
    apartados: [
      {
        parrafos: [
          'Un programa sin ningún permiso especial que reparte la memoria de los demás. Puede hacerlo porque lo que da son páginas suyas.',
          'Tu programa [toca una que no tiene](caso:pagina-en-el-micronucleo) y el procesador entra en el núcleo, que no sabe cuál ponerle. Lo que hace es pararlo y escribirle al paginador quién ha fallado y en qué dirección. El paginador elige una de las suyas y contesta con ella, y aunque la respuesta va dirigida al programa, el núcleo la coge por el camino, apunta la página en su mapa y lo deja seguir.{mit «how do L4 external pagers work?»} En el monolítico ese fallo es entrar en el núcleo y salir. Aquí se entra y se sale dos veces.',
        ],
      },
      {
        titulo: 'Con los fallos hace lo que quiere',
        parrafos: [
          'Puede poner una página con un trozo de archivo dentro, y entonces leer el archivo es leer la memoria.{mit «what can you use an L4 pager for?»} O puede no poner ninguna, que es lo que pasa cuando [alguien toca lo que no es suyo](caso:tocar-la-memoria-del-otro). Cada programa tiene el suyo, y el de uno puede decidir de otra manera que el de otro.',
        ],
      },
      {
        titulo: 'Alguien tiene que ser el primero',
        parrafos: [
          'Nadie presta una página que no tenga, así que al arrancar hace falta uno que las tenga de antemano y se las vaya dando a los primeros programas. En L4 se llama `sigma0`.{mit «what can you use an L4 pager for?»}',
          'Un paginador también toca páginas que le faltan, y para eso tiene otro a su vez. Él mismo no puede serlo, porque se quedaría esperando una respuesta que tiene que dar él. Si el de tu programa no contestara, tu programa se quedaría parado en esa instrucción. El [núcleo](micro-nucleo) no tiene ninguna página que darle.',
        ],
      },
    ],
  },

  'micro-nucleo': {
    apartados: [
      {
        parrafos: [
          'Lo que se queda dentro se decide con una pregunta, si eso lo podría hacer un programa corriente. Saber qué bloques forman un archivo, sí. Quitarle el procesador al que no lo suelta, o cambiar el mapa de la memoria de otro, no. Con ese criterio quedan los [mensajes](micro-mensajes), los [turnos](micro-hilos) y la [separación](micro-espacios).{mit «L4 basic abstractions»}',
        ],
      },
      {
        titulo: 'Se entra muchas veces y se sale enseguida',
        parrafos: [
          'Se pasa por aquí con cada mensaje de [la lectura](caso:leer-en-el-micronucleo), con cada [página que falta](caso:pagina-en-el-micronucleo), cuando [suena el reloj](caso:turnos) y cuando un programa hace [lo que no puede](caso:tocar-la-memoria-del-otro). Se le pueden pedir unas pocas decenas de cosas, y a Linux más de 300.{mit «L4»} Ninguna de las de aquí tiene que ver con archivos ni con la red, y el programa que quiera eso se lo pide a otro o lo lleva en una biblioteca.{mit «L4 services»}',
        ],
      },
      {
        titulo: 'Con menos código no va más deprisa',
        parrafos: [
          'Cada vez que se entra se pierde parte de lo que el procesador tenía a mano en sus cachés, que son las memorias pequeñas que lleva dentro, y aquí se entra mucho más que en el monolítico.{mit «problem: IPC performance»} Por eso casi todo el esfuerzo se fue en abaratar los [mensajes](micro-mensajes).',
        ],
      },
      {
        titulo: 'Se ha demostrado que uno está bien hecho',
        parrafos: [
          'Un error aquí se lleva por delante el ordenador entero, igual que en el monolítico, aunque hay mucho menos sitio donde pueda estar. Y con tan poco código se puede hacer algo que en uno grande no se intenta. En 2009 se demostró que seL4, de la misma familia, hace lo que dice su descripción y nada más. Son 8700 líneas de C.{sel4 p. 1}',
        ],
      },
    ],
  },

  'micro-mensajes': {
    apartados: [
      {
        parrafos: [
          'Lo que cueste un mensaje decide si el sistema entero es rápido, porque aquí [todo se pide así](caso:leer-en-el-micronucleo). Y la primera manera de mandarlos que se le ocurre a cualquiera es cara.',
          'Consiste en tener una cola dentro del núcleo, donde uno deja el mensaje y se va, y el otro lo recoge cuando puede. [Una pregunta y su respuesta](caso:un-mensaje) son entonces cuatro peticiones, porque hay que dejar la pregunta, recogerla, dejar la respuesta y recogerla. En cada una se entra en el núcleo, se copia el mensaje y se sale, y al final son ocho cruces y cuatro copias.{mit «Here’s a slow IPC design»}',
        ],
      },
      {
        titulo: 'Sin cola no hay nada que copiar',
        parrafos: [
          'En 1993, Jochen Liedtke hizo que el que manda espere a que el otro esté escuchando, y entonces no hay nada que guardar. Si el mensaje es corto va en los registros y no lo copia nadie, porque el que escuchaba se despierta con ellos puestos.',
          'También juntó las peticiones que siempre van seguidas. Tu programa pregunta y se queda esperando la respuesta en la misma petición, y el servidor, en la suya, contesta a uno y espera al siguiente. De cuatro quedan dos, una por cada lado, y como en cada una se entra y se sale, los cruces son cuatro. Con eso y un código muy cuidado para que ocupe poco en las cachés, un mensaje pasó a costar veinte veces menos.{mit «L4’s fast IPC»}',
          'A cambio ya no se puede dejar un mensaje y seguir con lo tuyo. Con la cola podías mandar tres y marcharte, y así, si el otro no está escuchando, te quedas parado.',
        ],
      },
      {
        titulo: 'Cada tamaño va por un camino',
        parrafos: [
          'Los cuatro números del [primer mensaje](mensaje-1) viajan en los registros, los cien bytes del [cuarto](mensaje-4) se copian una vez, y del bloque del [tercero](mensaje-3) no se copia nada, porque basta con que el otro vea la página.',
        ],
      },
      {
        titulo: 'Entregar sin leer',
        parrafos: [
          'Para entender lo que llevan los mensajes, el núcleo tendría que saber qué es un archivo, un bloque y un paquete, y volvería a llenarse de código. Le basta con saber a quién van. A quién le toca correr después lo lleva la rueda de los [turnos](micro-hilos).',
        ],
      },
    ],
  },

  'micro-hilos': {
    apartados: [
      {
        parrafos: [
          '[Un programa que da vueltas sin parar](caso:turnos) no le pide nada a nadie, y por su voluntad no va a entrar nunca en el núcleo. Si entra es porque el núcleo, antes de soltarlo, ha puesto un reloj, y cuando suena el procesador viene aquí, esté el programa donde esté. Un programa que pudiera quitar ese reloj se quedaría con el procesador, y por eso esta parte no puede salir del núcleo.',
          'En el dibujo, la aguja señala al que corre. De los demás se guardan los registros, que es todo lo que el procesador sabe de un programa, y al devolvérselos siguen por la misma instrucción sin haber notado nada.',
        ],
      },
      {
        titulo: 'Los servicios también hacen cola',
        parrafos: [
          'El [servidor de archivos](micro-archivos) es uno más en la rueda. Con otros tres programas dando vueltas y turnos de 10 ms, un mensaje para él podría esperar 30 antes de que lo leyera, y al controlador le pasaría lo mismo con el suyo. L4 se lo ahorra haciendo que [el que manda le pase el procesador al que recibe](caso:un-mensaje), sin volver a echar las cuentas de los turnos.{mit «L4’s fast IPC»}',
        ],
      },
      {
        titulo: 'A veces no le toca a nadie',
        parrafos: [
          'Con el disco trabajando y los demás esperándose unos a otros, [las cuatro banderas están abajo](caso:leer-en-el-micronucleo). El núcleo duerme el procesador, que así gasta menos, y lo despertará la interrupción del [disco](micro-aparato).',
        ],
      },
    ],
  },

  'micro-espacios': {
    apartados: [
      {
        parrafos: [
          'En el dibujo hay dos memorias con una pared en medio, y en la de la izquierda está el mapa de tu programa, con sus tres páginas. Lo que hace de pared es que en ese mapa no hay nada más, porque el procesador busca en él cada dirección que usa el programa.',
          '[Si quisiera cambiar la lista de permisos](caso:tocar-la-memoria-del-otro) del servidor de archivos, podría probar con todos los números que se le ocurrieran. O caen en una de sus tres páginas o no están, y entonces el fallo le llega a su [paginador](micro-paginador), que no tiene nada que darle.',
        ],
      },
      {
        titulo: 'Sin paredes, los mensajes serían dinero tirado',
        parrafos: [
          'Un servidor de archivos que pudiera escribir en la memoria de los demás haría [el mismo destrozo que en el monolítico](caso:se-estrella-el-de-los-archivos), y encima habría que pagar por hablar con él.',
        ],
      },
      {
        titulo: 'Una página puede estar en dos mapas',
        parrafos: [
          'Así [presta memoria](caso:pagina-en-el-micronucleo) el paginador y así [pasa un bloque](mensaje-3) del controlador al servidor. Lo pide el que tiene la página y lo apunta el núcleo, que es el único que escribe en los mapas.',
        ],
      },
      {
        titulo: 'Cambiar de mapa sale caro',
        parrafos: [
          'El procesador tiene siempre a mano las últimas direcciones que ha buscado. Si no apunta al lado de cada una de qué programa es, al pasar a otro tiene que olvidarlas todas, y durante un rato va más despacio, hasta que vuelve a tener a mano las que usa el nuevo.{mit «problem: IPC performance»} En una lectura del micronúcleo se cambia de programa varias veces.',
          'El [disco](micro-aparato) también escribe en la memoria, y [lo hace sin pasar por el procesador](caso:el-disco-escribe-solo), así que a él este mapa no lo para.',
        ],
      },
    ],
  },

  'micro-aparato': {
    apartados: [
      {
        parrafos: [
          'El núcleo no sabe ni que esto tiene bloques. Le ha dado el disco al [controlador](micro-disco) poniéndole en el mapa las direcciones con las que se le habla, y con ellas puede leer y escribir los dieciséis, porque no hay manera de darle solo siete. Los demás programas se lo tienen que pedir todo a él. En el [tercer ordenador](exonucleo) se reparte bloque a bloque.',
        ],
      },
      {
        titulo: 'Escribe donde le digan',
        parrafos: [
          'En la orden va qué bloque se quiere y en qué dirección hay que dejarlo, y [el disco la usa tal como viene](caso:el-disco-escribe-solo). Si está equivocada, los 4096 bytes caen encima de lo que hubiera sin que salte ningún fallo, porque el mapa lo mira el procesador y esto no pasa por él.{dma «CPU and DMA addresses»}',
          'La pared que falta se llama IOMMU, y va entre el disco y la memoria, con un mapa propio que escribe el núcleo y con el que traduce las direcciones que usa el aparato.{dma «CPU and DMA addresses»} Si en ese mapa solo están las páginas del controlador, una dirección equivocada no lleva a ningún sitio. Sin ella, el controlador está encerrado en su caja y aun así puede estropear cualquier página, también las del núcleo.',
        ],
      },
      {
        titulo: 'Durante 6 ms trabaja él solo',
        parrafos: [
          'Hay un momento de la lectura en que [los cuatro programas están parados](caso:leer-en-el-micronucleo) y el procesador no tiene nada que hacer. Lo que lo vuelve a poner en marcha es el [aviso](aviso) de que el bloque ya está.',
        ],
      },
    ],
  },

  exonucleo: {
    apartados: [
      {
        parrafos: [
          'Este núcleo no tiene archivos, ni dentro ni en un servidor. Reparte bloques de disco, páginas de memoria y turnos del procesador, con sus números de verdad, y vigila que cada programa use solo los suyos. Convertirlos en archivos es cosa de cada uno.{engler §1, p. 1}',
        ],
      },
      {
        titulo: 'Por qué quitar los archivos',
        parrafos: [
          'Un archivo es una manera de usar el disco que alguien eligió para todos, y lo que le va bien a un programa le puede ir mal a otro. Cuando se escribió el artículo ya se había medido que uno que decide él mismo qué bloques se quedan en la memoria puede tardar hasta un 45 % menos.{engler §1 y §2, pp. 1-2} Si tardaba 100 segundos, 55.',
        ],
      },
      {
        titulo: 'Del archivo solo le llega un número de bloque',
        parrafos: [
          '[Los 100 bytes](caso:leer-en-el-exonucleo) los busca una [biblioteca](exo-biblioteca) que va dentro del programa, y cuando sabe que están en el bloque 1 se lo pide al núcleo. El núcleo mira si es del que lo pide, y lo lee. Como hace tan poco, entrar en él es barato: en la máquina en la que Ultrix necesitaba 21,3 µs para entrar y volver, a este le bastaban 1,6, trece veces menos.{engler tabla 4, p. 8}',
        ],
      },
      {
        titulo: 'En 1995 era un prototipo',
        parrafos: [
          'Cuando se publicó no tenía usuarios de verdad, y su sistema de archivos se estaba haciendo todavía.{engler §4, p. 6} El precio de la idea se ve en la lámina. Cada programa carga con decisiones que antes tomaba otro, y [si están mal tomadas](caso:se-estrella-el-de-los-archivos) lo paga él. Empieza por [el tuyo](exo-programa).',
        ],
      },
    ],
  },

  'exo-programa': {
    apartados: [
      {
        parrafos: [
          'En esta caja hay medio sistema operativo. Está lo que has escrito tú y, pegado a ello, lo que en los otros dos ordenadores estaba en el núcleo o en un servidor, todo en un mismo programa y sin paredes entre una parte y otra.',
        ],
      },
      {
        titulo: 'La segunda lectura no entra en el núcleo',
        parrafos: [
          '[Pedir los 100 bytes](caso:leer-en-el-exonucleo) es llamar a una función de su [biblioteca](exo-biblioteca), que cuesta lo que cualquier función, y hasta que no hace falta el disco no se entra en el núcleo. [Con el bloque ya en una de sus páginas](caso:leer-otra-vez) no se entra en ningún momento, cuando en el monolítico había que entrar una vez y en el micronúcleo eran dos mensajes.',
        ],
      },
      {
        titulo: 'Para cambiarla no hace falta permiso',
        parrafos: [
          'El programa de al lado puede llevar otra biblioteca, y cambiar la tuya es volver a enlazar el programa, que lo hace cualquiera. Los autores esperaban que casi todos usaran una de unas pocas ya hechas, y que la suya solo la escribiera quien tuviera un buen motivo.{engler pp. 1 y 3}',
        ],
      },
      {
        titulo: 'También le piden cosas a él',
        parrafos: [
          'En los otros dos, una página que falta la pone alguien sin que el programa se entere. Aquí [el núcleo le devuelve el fallo](caso:pagina-en-el-exonucleo) y lo tiene que arreglar su biblioteca, y cuando falta memoria le dice que [devuelva una página](caso:retirar-una-pagina), y hay que contestar.',
          '[Si la biblioteca se equivoca](caso:se-estrella-el-de-los-archivos), se estropea este programa y el otro sigue.',
        ],
      },
    ],
  },

  'exo-biblioteca': {
    apartados: [
      {
        parrafos: [
          'Se confunde con la biblioteca de C, porque las dos van dentro del programa. Pero a la de C le pides un archivo y ella se lo pide a su vez al núcleo, y esta no tiene a quién pedírselo. Lo que hay debajo solo entiende de bloques y de páginas, y los archivos los hace ella.{engler §1, p. 1}',
        ],
      },
      {
        titulo: 'Puede fiarse de los datos que le dan',
        parrafos: [
          'Un núcleo tiene que desconfiar de cada dirección que le pasan, porque un programa podría usarla para estropear a otro. Aquí solo hay un programa, y si le da un dato equivocado el perjudicado es él, así que la biblioteca se puede ahorrar la comprobación. Como está dentro, tampoco hay que entrar tantas veces en el núcleo.{engler p. 3}',
        ],
      },
      {
        titulo: 'Te la puedes saltar',
        parrafos: [
          'Para el núcleo es un trozo más del programa, y no se fía de ella más que de ti. Si le pides los bloques tú, te contestará lo mismo que a ella, que sí a los tuyos y [que no a los de otro](caso:pedir-un-bloque-ajeno).',
        ],
      },
      {
        titulo: 'Una copia para cien programas',
        parrafos: [
          'Si cada uno llevara la suya y ocupara 2 MiB, serían 200 MiB del mismo código. Como nadie escribe en él, se puede tener una vez en la memoria y que lo vean todos, que es lo que hace una biblioteca compartida. Los autores ya lo daban por imprescindible.{engler p. 3}',
          'Por dentro tiene dos partes, los [archivos](exo-archivos) y la [memoria](exo-memoria), que es la que arregla [las páginas que faltan](caso:pagina-en-el-exonucleo).',
        ],
      },
    ],
  },

  'exo-archivos': {
    apartados: [
      {
        parrafos: [
          '[La cuenta](caso:leer-en-el-exonucleo) es la de siempre, 5000 = 4096 + 904, el segundo trozo, el bloque 1, pero esta vez se hace dentro del programa y el núcleo no la ve. Le llega un 1 sin saber que es un trozo de un archivo.',
        ],
      },
      {
        titulo: 'El bloque de al lado cuesta doscientas veces menos',
        parrafos: [
          'El archivo ocupa el 4, el 1 y el 6, y ha crecido hasta los 13 000 bytes. Como en tres bloques caben 12 288, hace falta otro. [La biblioteca mira cuáles están libres](caso:elegir-el-bloque) y pide el 7, que está justo detrás del 6, porque en un disco que gira ir a un bloque cualquiera cuesta unos 6 ms y leer el que viene a continuación, 0,03.{discos §37.4, pp. 7-8} El núcleo le puede enseñar hasta dónde está el brazo del disco, para que elija mejor.{engler §3.1, p. 4}',
        ],
      },
      {
        titulo: 'Con permiso para leer no basta',
        parrafos: [
          '[El bloque 3 es del otro programa](caso:pedir-un-bloque-ajeno). Si te deja leerlo, lo que lees son 4096 bytes colocados como ha querido su biblioteca, y para entenderlos tienes que saber cómo los coloca, o llevar la misma. En los otros dos ordenadores de eso se ocupaba un servicio que usaban todos.',
          'Colocarlos a tu manera tiene también su lado bueno. A una base de datos le conviene tener juntos los registros que se leen juntos, y encima de un sistema de archivos hecho por otro eso cuesta mucho trabajo.{engler p. 2}',
        ],
      },
      {
        titulo: 'Los errores no salen de este programa',
        parrafos: [
          'Una biblioteca mal escrita [estropea los archivos del programa que la lleva](caso:se-estrella-el-de-los-archivos) y los de nadie más, porque por mucho que se equivoque de número los bloques del otro no los puede tocar. De eso se encarga la [comprobación](exo-comprobar) del núcleo.',
        ],
      },
    ],
  },

  'exo-memoria': {
    apartados: [
      {
        parrafos: [
          'Quitar la página que hace más tiempo que no se usa parece lo más sensato, y hay programas a los que les va fatal. Pon uno que recorre una tabla de cinco páginas, de la 1 a la 5, una y otra vez, y que solo tiene sitio para cuatro. Para meter la 5 se va la 1, que es la que toca a continuación, y para volver a meter la 1 se va la 2. Así falla siempre, cinco veces en cada vuelta.',
          'Esta biblioteca va dentro del programa y sabe que va a dar otra vuelta, así que puede quitar la última que ha usado. Para meter la 5 se va la 4, y en la vuelta siguiente están la 1, la 2, la 3 y la 5 y solo falla una. A 6 ms cada fallo, esa vuelta pasa de 30 ms a 6.{discos §37.4, pp. 7-8} Las bases de datos y los recolectores de basura suelen saber qué van a tocar después, y el núcleo de los otros dos ordenadores no tiene manera de enterarse.{engler p. 2}',
        ],
      },
      {
        titulo: 'También pone las que faltan',
        parrafos: [
          '[El programa toca una que no tiene](caso:pagina-en-el-exonucleo), el núcleo recibe el fallo y se lo devuelve, y ella mira cuáles hay libres, pide la 5 y la coloca. La pide por su número porque el número importa. Muchas cachés colocan los datos según su dirección, y dos páginas pueden caer en el mismo sitio y echarse la una a la otra.{engler §3.1, p. 4}',
        ],
      },
      {
        titulo: 'Cuando hay que devolver una, elige ella',
        parrafos: [
          'El núcleo le dice que [suelte la que quiera](caso:retirar-una-pagina), y por lo mismo de antes elegirá mejor que él. [Si no contesta a tiempo](caso:retirar-a-la-fuerza), se la [retira](exo-retirar) sin preguntar.',
        ],
      },
    ],
  },

  'exo-nucleo': {
    apartados: [
      {
        parrafos: [
          'De todo lo que hacía el monolítico han quedado tres cosas. Lleva la lista de [quién tiene qué](exo-duenos), la [comprueba](exo-comprobar) cuando alguien usa algo y [lo retira](exo-retirar) cuando hace falta para otro.{engler §3, p. 3} No las puede hacer un programa por los demás, porque tendrían que fiarse de él.',
        ],
      },
      {
        titulo: 'Sacar los archivos no era bastante',
        parrafos: [
          'En el [micronúcleo](micronucleo) también estaban fuera, y aun así había un solo servidor para todos, que ningún programa podía cambiar ni saltarse.{engler p. 2} Aquí cada uno lleva el suyo.',
        ],
      },
      {
        titulo: 'Los fallos los devuelve',
        parrafos: [
          '[Cuando falta una página](caso:pagina-en-el-exonucleo) el procesador entra aquí, porque siempre entra en el núcleo, y este no la busca. Le pasa el fallo al programa, con la dirección que ha tocado, para que lo arregle su biblioteca.{engler §5.3, p. 8} En la máquina de 25 MHz eso eran 1,5 µs, y a Ultrix avisar a un programa de uno de sus fallos le costaba 154.{engler tabla 5, p. 8}',
        ],
      },
      {
        titulo: 'El tiempo también se pide a trozos',
        parrafos: [
          'Cada trozo del procesador dura 15,625 ms, de modo que en un segundo hay 64. Un programa con mucho que calcular pide muchos seguidos, para que lo interrumpan menos, y uno que tiene que contestar pronto los pide repartidos.{engler §4 y §5.1.1, p. 7}',
          'Hay algo que no le puede dejar a nadie, y es elegir a quién se le da. Si dos programas quieren la última página, ninguna biblioteca puede decidirlo por las dos, así que lo decide él, y puede ponerle un tope a cada uno, como se ha hecho siempre.{engler §3.1, p. 4} Para eso lo primero es saber [de quién es cada cosa](exo-duenos).',
        ],
      },
    ],
  },

  'exo-duenos': {
    apartados: [
      {
        parrafos: [
          'Las casillas de papel son tuyas, las de cobre, del otro programa, y las oscuras, que están hundidas, de nadie. Las dos filas del fondo son los bloques del disco, y la de delante, las páginas de la memoria.',
          'Con 16 GiB hay 4 194 304 páginas de 4096 bytes, y si para cada una bastan 8, la lista ocupa 32 MiB, un 0,2 % de la memoria.',
        ],
      },
      {
        titulo: 'La puede leer cualquiera',
        parrafos: [
          '[La biblioteca la mira](caso:elegir-el-bloque), ve que el 7 está libre y pide ese.{engler §3.1, p. 4} Si no la pudiera ver tendría que ir probando de uno en uno, o quedarse con el que le tocara, quizá en la otra punta del disco. Escribir en ella es distinto, porque al primero que quisiera los dieciséis le bastaría con poner su nombre en todos.',
        ],
      },
      {
        titulo: 'El dueño puede dejar que lo use otro',
        parrafos: [
          'El 3 es del otro programa, y es él el que decide si [te da permiso](caso:pedir-un-bloque-ajeno) para leerlo. El núcleo lo apunta al lado de su nombre, y no opina.{engler §3.2, p. 5}',
        ],
      },
      {
        titulo: 'Nadie apunta qué hay dentro',
        parrafos: [
          'Que el 1 es el segundo trozo de un archivo de 10 000 bytes solo lo sabe tu [biblioteca](exo-biblioteca). Si ella pierde la cuenta, los siete bloques siguen siendo tuyos y nadie te puede decir en qué orden iban.',
          'La lista la usa la [barrera](exo-comprobar).',
        ],
      },
    ],
  },

  'exo-comprobar': {
    apartados: [
      {
        parrafos: [
          '[Llega un 1](caso:leer-en-el-exonucleo), el núcleo lo busca en la [lista](exo-duenos), ve que es del que lo pide y levanta la barrera. [Llega un 3](caso:pedir-un-bloque-ajeno), que es del otro programa, y la barrera no se mueve. No pregunta qué hay en el bloque ni para qué se quiere, y por eso le vale a cualquier biblioteca, también a las que no se han escrito todavía.',
        ],
      },
      {
        titulo: 'La parte difícil se hace una vez',
        parrafos: [
          'Decidir si alguien tiene derecho a algo puede llevar tiempo, así que se hace al repartir y queda apuntado. Después, en cada uso, solo se mira lo apuntado.{engler §3.2, p. 4} Con la memoria se llega al extremo. El núcleo comprueba una página al ponerla en el mapa del programa, y si luego el programa la usa un millón de veces, esas las comprueba el procesador sin que en el núcleo se vuelva a entrar.',
        ],
      },
      {
        titulo: 'Un paquete no trae escrito de quién es',
        parrafos: [
          'El dueño de un bloque se busca por su número, pero un paquete que llega por la red solo trae bytes, y para saber de quién es hay que entenderlos. Se lo explica cada programa, con una función pequeña que los mira y contesta si el paquete es suyo. La de uno que escucha en el puerto 80 compararía los bytes 36 y 37 con un 0 y un 80, y el núcleo la ejecutaría sin saber qué es un puerto.{engler §3.2, pp. 4-5}',
          'Claro que una de esas funciones puede mentir y contestar que son suyos todos. Los autores lo reconocen, y proponen que solo las pueda instalar un programa de confianza, o que se revise cada una antes de aceptarla.{engler §3.2, p. 5}',
          'La barrera sabe decir que no al que no es el dueño. Para quitarle algo al que sí lo es está el [gancho](exo-retirar).',
        ],
      },
    ],
  },

  'exo-retirar': {
    apartados: [
      {
        parrafos: [
          '[El otro programa necesita una página](caso:retirar-una-pagina) y no queda ninguna libre. En el monolítico [te la quitarían](caso:repartir-la-memoria) sin decirte nada, que es más rápido, porque no hay que hablar con nadie, pero entonces elige el que menos sabe de tu programa, y tú ni siquiera te enteras de que falta memoria.{engler §3.3, p. 6} Este núcleo te pide que devuelvas una, la que tú quieras.',
          'La [biblioteca](exo-memoria) escoge, guarda lo que tenga la página en un bloque suyo, la borra de su mapa y la suelta. Si ya tiene hecha la lista de las que puede soltar, tarda poco.{engler §3.3, p. 6}',
        ],
      },
      {
        titulo: 'Si no contesta, hay un plazo',
        parrafos: [
          '[Una biblioteca puede no contestar](caso:retirar-a-la-fuerza), porque está mal hecha o porque no quiere. Entonces el núcleo repite la petición, ahora con un tiempo para cumplirla, que en el ejemplo del artículo son 50 microsegundos, y si se pasa coge una página él. Deja escrito cuál, para que la biblioteca lo sepa, y lo que tenía dentro lo puede guardar si ella le había dicho de antemano en qué bloques.{engler §3.4, p. 6}',
          'Habría sido más fácil cerrar el programa. Los autores lo descartaron porque a casi nadie se le da bien asegurar que su código contestará a tiempo.{engler §3.4, p. 6}',
        ],
      },
      {
        titulo: 'Hay páginas que no se tocan',
        parrafos: [
          'En alguna está el código que contesta al núcleo, y si se la llevaran, la biblioteca no podría volver a contestar nunca. Por eso se le garantizan unas pocas, entre cinco y diez.{engler §3.4, p. 6}',
        ],
      },
      {
        titulo: 'El procesador también se devuelve',
        parrafos: [
          'Al acabar un turno se avisa al programa, y él guarda los registros que esté usando. Si no estaba haciendo cuentas con decimales, los de los decimales se los ahorra.{engler §3.3, p. 6}',
          'Queda por mirar lo que se ha repartido, el [disco](exo-aparato).',
        ],
      },
    ],
  },

  'exo-aparato': {
    apartados: [
      {
        parrafos: [
          'Siete bloques son tuyos, seis del otro programa y tres de nadie, y el disco no lo sabe. [Le llega un número](caso:leer-en-el-exonucleo), lee el bloque y lo deja en la memoria, igual que en los otros dos ordenadores, porque de quién es ya lo ha mirado el [núcleo](exo-comprobar).',
        ],
      },
      {
        titulo: 'Lo usan dos programas que no se fían el uno del otro',
        parrafos: [
          'En el [micronúcleo](micro-aparato) el disco entero era del controlador, y los demás se lo pedían todo a él. Aquí cada programa usa sus bloques con la biblioteca que haya elegido, y ni siquiera están juntos. Los tuyos son el 0, el 1, el 4, el 6, el 10, el 11 y el 14.',
          'Libres quedan el 7, el 9 y el 15, y [si pides el 7](caso:elegir-el-bloque), dos. Cuando no quede ninguno, el núcleo tendrá que decir que no o pedirle a alguien que devuelva, y cuántos puede tener cada uno es de lo poco que todavía decide él.{engler §3.1, p. 4}',
        ],
      },
      {
        titulo: 'Quién está encima del oro en cada ordenador',
        parrafos: [
          'Para leer un archivo hacen falta código que entienda de archivos, código que hable con el disco y alguien que se pueda negar. Mira seguidas las tres lecturas, [la del monolítico](caso:leer-en-el-monolitico), [la del micronúcleo](caso:leer-en-el-micronucleo) y [esta](caso:leer-en-el-exonucleo), y fíjate en cuáles de los tres están encima del oro.',
          'En el primero están todos. En el segundo no está ni el de los archivos ni el del disco, de modo que el que se niega a darte un archivo es un programa corriente, y el núcleo solo impide que uno toque la memoria de otro. En el tercero se han quedado el que habla con el disco y el que puede decir que no, y los archivos se han ido a tu programa. El bloque que sale del disco, el 1, es el mismo las tres veces.',
        ],
      },
    ],
  },
};
