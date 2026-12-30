/**
 * Lo que se lee de cada pieza. Los tiempos están medidos en este portátil y son los de los ejemplos del capítulo; lo que
 * se calcula con ellos se puede rehacer con lápiz: 256 MiB son 268 435 456 bytes y 65 536 páginas.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  harris: '17-2012-harris-optimize-data-transfers',
  guia: '17-2026-nvidia-cuda-programming-guide-13-5',
  manual: '17-2026-nvidia-cuda-runtime-api-13-5',
  practicas: '17-2026-nvidia-cuda-best-practices-13-5',
  pcie: 'sigcomm-2018-neugebauer-understanding-pcie',
  linux: '03-especificacion-2025-kdoc-admin_sysctl_vm',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  cpu: {
    apartados: [
      {
        parrafos: [
          'Es la RAM del ordenador, con el procesador en medio. Está repartida en trozos de 4 KiB, las páginas, y el hueco en el que cabe cada una se llama marco de página. En el [búfer de malloc](cpu/paginable) se ven quince, ocho con páginas nuestras, tres con las de otros programas y cuatro que no usa nadie, que son los que enseñan su número.',
        ],
      },
      {
        titulo: 'Los datos nacen en el lado que no es',
        parrafos: [
          'Lo que se lee de un archivo o llega por la red acaba aquí, porque es la memoria con la que trabaja el sistema operativo, pero la [tarjeta](gpu) tiene la suya al otro lado del [bus](bus), y antes de calcular nada alguien se lo tiene que llevar.',
        ],
      },
      {
        titulo: 'Los tres búferes son la misma RAM',
        parrafos: [
          'Están en los mismos chips y se leen igual de deprisa, y lo único que cambia de uno a otro es lo que ha prometido el sistema operativo. Con el [de malloc](cpu/paginable), nada. Con el [de cudaMallocHost](cpu/fijada), que no va a mover ni una página, y con el [intermedio](cpu/intermedio) ha prometido lo mismo, pero al controlador de la GPU.',
          'Por eso una copia [da un rodeo](caso:con-rodeo) y la otra [va derecha](caso:sin-rodeo).',
        ],
      },
      {
        titulo: 'Con una sola memoria no habría que copiar',
        parrafos: [
          'Hay GPU que van dentro del procesador y usan esta RAM. Se ahorran el viaje, pero la de este portátil da 89,6 GB/s como mucho y habría que repartirlos entre los dos, mientras que la de la tarjeta da unos [250](gpu/memoria) y es para ella sola.',
        ],
      },
    ],
  },

  'cpu/paginable': {
    apartados: [
      {
        parrafos: [
          'Lo que devuelve `malloc`. El programa lo ve como un bloque seguido, de la A a la H, y en la [RAM](cpu) son páginas sueltas que cayeron en los marcos que había libres.{guia §2.6.3} Están torcidas y sin clavo porque nadie ha prometido dejarlas donde están.',
        ],
      },
      {
        titulo: 'El sistema las cambia de sitio sin avisar',
        parrafos: [
          'A veces le falta RAM y saca unas cuantas al disco, y a veces quiere juntar marcos libres y las lleva a otros. El programa sigue como si nada, porque cada vez que lee pasa por [la tabla](cpu/tabla), y la tabla ya está corregida. Pero a una GPU que hubiera empezado a leer por su cuenta [se le cambiaría una página a mitad de copia](caso:se-muda), porque ella no mira esa tabla, y no se daría cuenta nadie.',
        ],
      },
      {
        titulo: 'Así que copiar desde aquí son dos copias',
        parrafos: [
          'Primero la [CPU](cpu/procesador) pasa los datos a [un búfer que no se mueve](cpu/intermedio), y de ahí los coge la GPU.{harris §Pinned Host Memory} Una mitad [detrás de la otra](caso:con-rodeo), 256 MiB son 65 milisegundos, pero `cudaMemcpy` anda por los 42, y eso solo se explica si el controlador las va haciendo [las dos a la vez](caso:a-la-vez).',
          'A la vuelta pasa lo mismo al revés, y es peor, porque la segunda mitad no puede empezar hasta que los datos existen, y el programa [se queda parado hasta el final](caso:traer).',
        ],
      },
      {
        titulo: 'Lo que se guarda por el camino',
        parrafos: [
          'El rodeo tiene una ventaja que nadie suele echar en falta hasta que la pierde. Cuando la llamada vuelve, los datos ya están guardados en otro sitio, y [cambiarlos aquí](caso:un-dos-malloc) no estropea la copia.',
        ],
      },
      {
        titulo: 'Con `mlock` tampoco vale',
        parrafos: [
          'Esa llamada de Linux promete que unas páginas no salen de la RAM, pero no que se queden en el mismo marco, y si nadie ha cambiado la configuración el sistema puede mover también esas cuando junta memoria.{linux compact_unevictable_allowed}',
        ],
      },
    ],
  },

  'cpu/tabla': {
    apartados: [
      {
        parrafos: [
          'Dice en qué marco está cada página de cada programa. Aquí se ve un renglón, el de la página G de [nuestro búfer](cpu/paginable), que está en el marco 10. Para los 256 MiB hacen falta 65\u202f536 renglones como este.',
        ],
      },
      {
        titulo: 'La CPU la mira en cada lectura',
        parrafos: [
          'Lo hace el propio procesador, sin que el programa lo pida, y por eso el sistema puede llevarse una página a otra parte con el programa en marcha. Copia sus 4096 bytes, corrige el renglón, y la siguiente lectura [ya va al sitio nuevo](caso:se-muda).',
        ],
      },
      {
        titulo: 'Solo vale para quien la mira',
        parrafos: [
          'La [GPU](gpu) no la usa. En un ordenador como este cada procesador tiene la suya,{guia §4.1.1.2, pág. 193} y corregir esta no corrige [la otra](gpu/tabla). Si a la GPU se le hubiera dicho que la G estaba en el 10, seguiría yendo al 10 aunque aquí ya pusiera 14.',
        ],
      },
      {
        titulo: 'Cuando nadie puede tocar un renglón',
        parrafos: [
          'Es lo que se consigue [fijando una página](cpu/fijada). Mientras siga fijada se queda donde está, su renglón no cambia, y lo que tenga apuntado la GPU sigue siendo verdad.',
        ],
      },
    ],
  },

  'cpu/procesador': {
    apartados: [
      {
        parrafos: [
          'En una copia desde [malloc](cpu/paginable) hace la primera mitad del trabajo. Lee los datos, pasando por [su tabla](cpu/tabla) como en cualquier otra lectura, y los escribe en el [búfer intermedio](cpu/intermedio).',
          'Los 256 MiB [le llevan 44 milisegundos](caso:con-rodeo), y eso son 6 GB/s, menos de la mitad de lo que da el [bus](bus), así que en este portátil la que frena es ella.',
        ],
      },
      {
        titulo: 'Copia el hilo que ha llamado',
        parrafos: [
          'No hay otro hilo que lo haga por detrás, así que si el programa pide 64 MiB con la GPU ocupada en un kernel de 20 milisegundos, la llamada tarda 29 en volver aunque su nombre acabe en `Async`. Y para [traer un resultado](caso:traer) espera siempre, por pequeño que sea.',
        ],
      },
      {
        titulo: 'Con memoria fijada le basta con dar la orden',
        parrafos: [
          'Con [tres datos](orden) la GPU ya sabe lo que tiene que hacer, y a los 24 microsegundos la CPU [está con otra cosa](caso:sin-rodeo). Le quedan libres los 20 milisegundos del kernel y todos los de la copia, y en ese rato puede ir preparando los datos siguientes. Eso sí, en otro búfer, porque si escribe [en el mismo](caso:un-dos-fijada) los cambia antes de que se los lleven.',
        ],
      },
      {
        titulo: 'Con otra CPU saldrían otras cuentas',
        parrafos: [
          'En 2012 Mark Harris midió lo mismo en dos ordenadores. En su portátil, fijar la memoria subía la copia de 2,3 a 5,8 GB/s, y en el de mesa, con una CPU bastante mejor, de 5,4 a 6,2.{harris §Pinned Host Memory} Cuanto más se acerca la CPU a lo que da el bus, menos se nota el rodeo.',
        ],
      },
    ],
  },

  'cpu/intermedio': {
    apartados: [
      {
        parrafos: [
          'Un trozo de RAM con todas las páginas clavadas, que el controlador de la GPU se guarda para él. La [CPU](cpu/procesador) lo va llenando con lo que lee del [búfer de malloc](cpu/paginable), y la GPU lo va vaciando por el [bus](bus).{harris §Pinned Host Memory}',
        ],
      },
      {
        titulo: 'Si solo hay uno, siempre espera alguien',
        parrafos: [
          'Mientras la CPU escribe en él no se puede leer, y mientras la GPU lo lee no se puede escribir, así que [yendo por turnos](caso:por-turnos) se suman las dos mitades, que son 44,4 y 20,9 milisegundos. Con trozos de 1 MiB hemos medido 63,9.',
          'Partido en dos, cada una [trabaja en su parte](caso:a-la-vez), y el total se queda en lo que tarde la más lenta. Con dos trozos de 1 MiB salen 44,3. `cudaMemcpy` hace los mismos 256 MiB en 41,7, y de ahí sacamos que el controlador reparte el suyo de una manera parecida.',
        ],
      },
      {
        titulo: 'Cuánto cabe',
        parrafos: [
          'NVIDIA no lo dice, y solo podemos contar lo que se ve desde fuera. Con la GPU ocupada se pueden dejar pedidas 63 copias de 64 KiB, casi 4 MiB entre todas, y en la siguiente el programa se para hasta que se vacíe algo, pero otra versión del controlador puede hacerlo de otra manera.',
        ],
      },
      {
        titulo: 'Una foto de lo que había',
        parrafos: [
          'Lo que entra aquí se queda como estaba, aunque el programa siga escribiendo en su búfer. Por eso, desde `malloc`, a la GPU le llega [lo que había al pedir la copia](caso:un-dos-malloc).',
        ],
      },
      {
        titulo: 'Al volver también se pasa por aquí',
        parrafos: [
          'Un resultado que vaya a memoria de `malloc` cruza el bus hasta este búfer, y [la CPU lo lleva a su sitio](caso:traer).',
        ],
      },
    ],
  },

  'cpu/fijada': {
    apartados: [
      {
        parrafos: [
          'Memoria de `cudaMallocHost`. Cada página lleva un clavo, que es la promesa del sistema operativo de dejarla en su marco hasta que se suelte. Con eso, lo que se le diga a la GPU sobre dónde están los datos vale para toda la copia, y puede [leerlos ella sola](caso:sin-rodeo).{guia §2.6.3}',
        ],
      },
      {
        titulo: 'Se tarda menos y, sobre todo, no se espera',
        parrafos: [
          'Sin la mitad de la [CPU](cpu/procesador), 256 MiB pasan en unos 20 milisegundos, cuando desde `malloc` son 42 o 45. Pero lo que más se nota es que el programa no se para. Con la GPU ocupada, pedir una copia de 64 MiB cuesta 24 microsegundos desde aquí y 29 milisegundos desde `malloc`, que son mil doscientas veces más.',
        ],
      },
      {
        titulo: 'Fijar no es gratis',
        parrafos: [
          'También se puede fijar un búfer que ya existía, y entonces [las páginas se quedan donde estuvieran](caso:clavar). Hay que ir de una en una, a 1,4 microsegundos cada una, y para 256 MiB son 92 milisegundos, así que compensa si el búfer se va a usar muchas veces y se pierde si se fija y se suelta en cada copia.',
          'Tampoco conviene fijarlo todo, porque es RAM que el sistema ya no puede sacar al disco cuando le falte a otro.{practicas §10.1.1}',
        ],
      },
      {
        titulo: 'Sigue siendo RAM',
        parrafos: [
          'Fijarla no acerca los datos a la tarjeta. Un kernel la puede leer [sin que nadie la copie](caso:sin-copia), pero cada lectura cruza el bus.',
        ],
      },
      {
        titulo: 'Hasta cuándo no se puede tocar',
        parrafos: [
          'Hasta saber que la copia ha terminado, con un evento o esperando a que acabe el stream. Que la llamada haya vuelto solo quiere decir que la [orden](orden) está dada, y si se escribe antes, a la GPU [le llega lo nuevo](caso:un-dos-fijada).',
        ],
      },
    ],
  },

  orden: {
    apartados: [
      {
        parrafos: [
          'Lo que recibe la GPU cuando el programa llama a `cudaMemcpyAsync`. Dice de qué dirección hay que copiar, a cuál y cuántos bytes, y con eso cabe lo mismo para 4 bytes que para 256 MiB.',
        ],
      },
      {
        titulo: 'No lleva los datos',
        parrafos: [
          'Lleva la dirección en la que están, y el [motor](gpu/motor) va a buscarlos cuando le toca y se lleva lo que haya entonces, que puede no ser [lo que había al dar la orden](caso:un-dos-fijada).',
        ],
      },
      {
        titulo: 'Espera su turno',
        parrafos: [
          'Dentro de un stream todo se hace en el orden en que se ha pedido. Si delante hay un kernel de 20 milisegundos, la orden pasa 20 milisegundos en la tarjeta sin que ocurra nada, y la [CPU](cpu/procesador) no se entera, porque [ya está con otra cosa](caso:sin-rodeo).',
        ],
      },
      {
        titulo: 'En una copia pequeña es lo que más cuesta',
        parrafos: [
          '[Traer un solo número](caso:cuatro-bytes) son 8 microsegundos, y 4,7 se van en dar la orden. En ese tiempo habrían cruzado 63\u202f000 bytes. Con 1024 copias de 4 KiB, que son 1024 órdenes, se tardan 8,5 milisegundos, y si antes se juntan los datos para dar una sola, 1,1.',
        ],
      },
      {
        titulo: 'El nombre engaña',
        parrafos: [
          'Que la función acabe en `Async` no asegura que el programa siga enseguida. El propio manual dice que el sufijo está mal puesto, porque depende de lo que se le pase.{manual pág. 3} Desde memoria [fijada](cpu/fijada), sí. [Desde `malloc`](caso:con-rodeo) no, porque la orden no se puede dar hasta que los datos estén en el búfer del controlador, y es el programa quien los tiene que llevar.',
        ],
      },
    ],
  },

  bus: {
    apartados: [
      {
        parrafos: [
          'Los cables que unen la placa del ordenador con la [tarjeta](gpu). Son ocho carriles, y cada uno tiene unos cables para ir, que aquí son los de cobre, y otros para volver. Por cada carril pasa un bit detrás de otro, 16\u202f000 millones por segundo en cada sentido.',
        ],
      },
      {
        titulo: 'De 16 GB/s llegan 13,4',
        parrafos: [
          'Ocho carriles son 128\u202f000 millones de bits, 16\u202f000 millones de bytes. De cada 130 bits, 2 son del propio enlace, y quedan 15,75. Además, por los mismos cables los dos extremos se van diciendo qué ha llegado y cuánto sitio les queda, y como en eso se va otro 8 %, quedan 14,49.{pcie §3, pág. 330}',
          'Por último, los datos van en paquetes de 256 bytes, y cada uno lleva 20 más de cabecera. De cada 276 bytes que pasan sirven 256, y 14,49 × 256 / 276 son 13,44. Hemos medido 13,40.',
        ],
      },
      {
        titulo: 'El tramo más lento de una copia derecha',
        parrafos: [
          'Con memoria fijada, [256 MiB cruzan en 20 milisegundos](caso:sin-rodeo). Una vez en la [memoria de la tarjeta](gpu/memoria), un kernel los lee en uno.',
        ],
      },
      {
        titulo: 'Ir no estorba a volver',
        parrafos: [
          'Como cada sentido tiene sus cables, [subir 128 MiB y bajar otros 128](caso:ida-y-vuelta) cuesta unos 12 milisegundos, poco más que hacer una de las dos cosas, mientras que dos subidas de 128 van por los mismos cables y son 20.',
        ],
      },
      {
        titulo: 'Cuanto más pequeño el paquete, más pesa el envoltorio',
        parrafos: [
          'Si un kernel lee [sectores sueltos de 32 bytes](caso:sin-copia) y cada uno viaja en su paquete, de cada 52 bytes que pasan sirven 32. Quedan 14,49 × 32 / 52 = 8,9 GB/s, aunque el enlace vaya igual de lleno.',
        ],
      },
    ],
  },

  gpu: {
    apartados: [
      {
        parrafos: [
          'La tarjeta, al otro lado del [bus](bus). Lleva su propia [memoria](gpu/memoria), los [núcleos](gpu/nucleos) que calculan y dos [motores](gpu/motor) que solo copian. Quien copia es ella, y a la CPU le toca decirle de dónde a dónde.{practicas §10.1.2, pág. 34}',
        ],
      },
      {
        titulo: 'Lee la RAM sin preguntar a nadie',
        parrafos: [
          'Eso le permite copiar mientras el procesador está con otra cosa, pero obliga a que no se mueva nada hasta que acabe, porque si una página [cambiara de marco a media copia](caso:se-muda) la tarjeta seguiría leyendo el sitio de antes.',
        ],
      },
      {
        titulo: 'Tres cosas al mismo tiempo',
        parrafos: [
          'Puede [subir unos datos, bajar otros y calcular con unos terceros](caso:ida-y-vuelta). De una en una son 28 milisegundos, y a la vez, 12,3. Para eso cada una tiene que ir en su stream, porque dentro de uno solo se harían en fila.',
        ],
      },
      {
        titulo: 'Cuando descansa, el enlace también',
        parrafos: [
          'Con la tarjeta parada, el [bus](bus) de este portátil baja de la cuarta generación a la segunda, y vuelve a subir en cuanto hay trabajo. Si algún programa te dice que tu tarjeta va a menos de lo que debería, mira si estaba haciendo algo.',
        ],
      },
    ],
  },

  'gpu/tabla': {
    apartados: [
      {
        parrafos: [
          'La GPU también tiene la suya, y en ella está apuntado en qué marcos de la RAM se encuentran las páginas que puede leer por el [bus](bus).{guia §4.1.1.2, pág. 193} El renglón que se ve es el de la página G del [búfer de malloc](cpu/paginable), y dice que no está, porque nadie se lo ha contado.',
        ],
      },
      {
        titulo: 'Se escribe al fijar la memoria',
        parrafos: [
          'Con `cudaMallocHost` viene hecho. Con `cudaHostRegister` se ve pasar, y [a la vez que se clava cada página](caso:clavar) se apunta aquí su marco.{manual pág. 445} Entre las dos cosas son 1,4 microsegundos por página, 92 milisegundos para las 65\u202f536 que hay en 256 MiB.',
        ],
      },
      {
        titulo: 'Qué pasaría con una página sin clavar',
        parrafos: [
          'Se podría apuntar igual, y la copia saldría bien casi siempre. Pero si el sistema la moviera corregiría [la tabla de la CPU](cpu/tabla) y esta no, y la GPU [leería el marco de antes](caso:se-muda), que ya podría ser de otro programa. Un fallo así no da ningún error, y solo aparece el día que coinciden una mudanza y una copia.',
        ],
      },
      {
        titulo: 'Hay ordenadores con una sola',
        parrafos: [
          'En los que juntan una CPU y una GPU de NVIDIA, como Grace Hopper, las dos usan la misma, y la GPU encuentra una página con lo que apuntó la CPU.{guia §4.1.1.2, pág. 193} Allí la memoria de `malloc` no necesita rodeo.',
        ],
      },
    ],
  },

  'gpu/motor': {
    apartados: [
      {
        parrafos: [
          'Una parte de la GPU que solo sabe copiar. Lee la RAM por el [bus](bus) y escribe en la [memoria de la tarjeta](gpu/memoria), o al revés. Esta tiene dos.',
        ],
      },
      {
        titulo: 'Es él quien pide los datos',
        parrafos: [
          'Mira [la orden](orden), busca los marcos en [la tabla](gpu/tabla) y va pidiendo la memoria a trozos. Cada petición son 24 bytes y suele pedir 512.{pcie §3, pág. 330} La CPU no interviene, y por eso [la copia avanza igual](caso:sin-rodeo) si el programa está calculando, esperando o a punto de acabar.',
        ],
      },
      {
        titulo: 'Lo que hacen los núcleos mientras tanto',
        parrafos: [
          'Lo que quieran. Una GPU con un motor puede copiar y ejecutar un kernel a la vez, y con dos puede además [subir y bajar al mismo tiempo](caso:ida-y-vuelta).{practicas §10.1.2, pág. 34} El segundo no sirve para subir más deprisa. Dos subidas de 128 MiB tardan 20 milisegundos, lo mismo que una detrás de otra, porque comparten los cables.',
        ],
      },
      {
        titulo: 'Copia lo que encuentra',
        parrafos: [
          'Si han cambiado los números [después de dar la orden](caso:un-dos-fijada), se lleva los nuevos. Si en el marco hay algo de otro programa, [se lo lleva también](caso:se-muda). No tiene manera de saber si es lo que esperabas.',
        ],
      },
      {
        titulo: 'En una GPU que no tuviera ninguno',
        parrafos: [
          'Los datos los tendría que mover un kernel, y mientras lo hiciera no se podría calcular otra cosa en esos [núcleos](gpu/nucleos).',
        ],
      },
    ],
  },

  'gpu/memoria': {
    apartados: [
      {
        parrafos: [
          'Los chips que van soldados en la tarjeta, al lado de la GPU. Lo que devuelve `cudaMalloc` está aquí. Un kernel la lee a unos 250 GB/s, así que recorrer 256 MiB le cuesta un milisegundo, cuando traerlos por el [bus](bus) han sido [20](caso:sin-rodeo).',
        ],
      },
      {
        titulo: 'Lo caro es entrar y salir',
        parrafos: [
          'Diez kernels seguidos sobre los mismos datos tardan 496 milisegundos si se llevan y se traen en cada paso, y 71 si se quedan aquí hasta el final. Los cálculos son los mismos en los dos casos, así que toda la diferencia son los nueve viajes de ida y vuelta que se ahorran.',
        ],
      },
      {
        titulo: 'Un kernel espera a que estén todos',
        parrafos: [
          'Si se lanza detrás de la copia en el mismo stream, no empieza hasta que ha llegado el último byte. `cudaMemcpy` puede volver un poco antes, con los datos todavía en el [búfer del controlador](cpu/intermedio), y no pasa nada por eso mismo.{manual pág. 3}',
        ],
      },
      {
        titulo: 'Lo que se lee de lejos no se queda',
        parrafos: [
          'Cuando un kernel lee la RAM [por su cuenta](caso:sin-copia), los datos van a los [núcleos](gpu/nucleos) y aquí no se guarda nada. A la segunda vez vuelven a cruzar.{practicas §10.1.3, pág. 34}',
        ],
      },
      {
        titulo: 'Y al acabar hay que volver',
        parrafos: [
          'Los resultados están aquí, y la CPU no puede leerlos. [Otra copia los trae](caso:traer), con el mismo rodeo si van a memoria de `malloc`.',
        ],
      },
    ],
  },

  'gpu/nucleos': {
    apartados: [
      {
        parrafos: [
          'Lo que ejecuta los kernels, y lo que justifica el viaje. Casi siempre leen de la [memoria de la tarjeta](gpu/memoria), y no intervienen en las copias, que son cosa de los [motores](gpu/motor).',
        ],
      },
      {
        titulo: 'Trabajan mientras se copia otra cosa',
        parrafos: [
          'Un kernel de 8 milisegundos [no alarga nada](caso:ida-y-vuelta) si en ese rato los motores están llevando y trayendo otros datos. Con los mismos datos no se puede, porque para usarlos hay que esperar a que lleguen todos.',
        ],
      },
      {
        titulo: 'También saben ir a la RAM',
        parrafos: [
          'Si la memoria está [fijada](cpu/fijada), un hilo puede leerla con el mismo puntero que usa la CPU, [sin pedir ninguna copia](caso:sin-copia).{guia §2.6.3.1} Cada lectura le cuesta 1,4 microsegundos, casi cinco veces más que en la memoria de la tarjeta.',
          'Con uno solo no se aprovecharía el [bus](bus), porque recibiría cuatro bytes cada 1,4 microsegundos, y eso son 3 MB/s. Para llenarlo tienen que estar pedidos a la vez 19\u202f000 bytes, casi 600 sectores, y para eso hacen falta cientos de hilos leyendo.',
        ],
      },
      {
        titulo: 'Cuándo sale mejor que copiar',
        parrafos: [
          'Cuando se va a leer poco. Si de 256 MiB solo hace falta uno de cada 64 números, ir a buscarlos son 5 milisegundos, y copiarlo todo para leer eso, 20. Con dos pasadas por el búfer entero ya se pierde, porque cruza dos veces.',
        ],
      },
      {
        titulo: 'Con poco que calcular, sobran',
        parrafos: [
          'Un kernel que suma ocho términos de una serie con cada número tarda 2,6 milisegundos, y como llevar y traer los datos son 40, el programa apenas notaría que los núcleos fueran cien veces más rápidos.',
        ],
      },
    ],
  },

  reloj: {
    apartados: [
      {
        parrafos: [
          'El tiempo que ha pasado desde que el programa pide la copia. Está medido en este portátil, que tiene una RTX 4070, y cada número es el menor de varios intentos.',
        ],
      },
      {
        titulo: 'Los mismos 256 MiB, por cuatro caminos',
        parrafos: [
          'Pasando antes todo por la CPU son [65 milisegundos](caso:con-rodeo). Yendo [por turnos](caso:por-turnos) se tarda lo mismo. Con [dos mitades a la vez](caso:a-la-vez) son 55, y con trozos más pequeños se llega a 44. Desde memoria fijada, [21](caso:sin-rodeo).',
          'Se pueden rehacer con dos velocidades. La [CPU](cpu/procesador) copia a unos 6 GB/s y el [bus](bus) da 13, y 268 millones de bytes entre cada una son 44 y 21 milisegundos.',
        ],
      },
      {
        titulo: 'Una parte que se paga siempre',
        parrafos: [
          '[Traer cuatro bytes](caso:cuatro-bytes) son 8 microsegundos, y 4096 bytes, 9. Casi todo ese tiempo se va en dar la [orden](orden) y en enterarse de que se ha cumplido, y hacen falta más de 100\u202f000 bytes para que llevar los datos cueste tanto como lo demás.',
        ],
      },
      {
        titulo: 'Lo que se queda fuera de la cuenta',
        parrafos: [
          'Preparar la memoria. Los 21 milisegundos de la copia derecha empiezan con el búfer ya fijado, y fijarlo [cuesta otros 92](caso:clavar), que casi no pesan si se hace una vez al principio del programa.',
        ],
      },
    ],
  },
};
