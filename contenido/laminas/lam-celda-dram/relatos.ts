/**
 * Lo que se lee de cada pieza de las dos celdas. Empieza donde acaba la lámina del módulo de memoria, en la celda, y va
 * contestando a la pregunta de esta: quién hace el trabajo de los cinco transistores que se quitan.
 *
 * Las tensiones salen de los dos números de ejemplo de `casos.ts`, y se pueden rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  drepper: 'drepper-2007-memory',
  salp: 'kim-mutlu-2012-salp-dram',
  latencia: 'chang-mutlu-2016-dram-latency',
  rowhammer: 'kim-mutlu-2014-rowhammer',
  escala: 'mutlu-2013-memory-scaling',
  clase: 'mutlu-eth-2022-lec22-dram',
  cmu: 'cmu-15213-2015-11-memory-hierarchy',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  'celda-de-uno': {
    apartados: [
      {
        parrafos: [
          'En el fondo de un módulo de memoria está esto, repetido miles de millones de veces: un transistor y un condensador que guardan un bit entre los dos.{drepper §2.1.2 y figura 2.5, p. 5}',
          'A la derecha hay una [celda de una caché](celda-de-seis), que gasta seis transistores en guardar lo mismo. Los cinco de más hacen algo, y ese trabajo no desaparece al quitarlos. De una pieza a otra se irá viendo quién se queda con él.',
        ],
      },
      {
        titulo: 'Lo que se le pide a un bit guardado',
        parrafos: [
          'Tiene que aguantar hasta que alguien lo quiera y dejarse elegir entre los demás. Al leerlo tiene que salir con fuerza, porque va lejos, y después hace falta que siga donde estaba.',
          'Esta celda cumple con lo de dejarse elegir, gracias a su [transistor](transistor), y aguanta solo un rato, el que tarda en vaciarse su [condensador](condensador). Fuerza no tiene ninguna, y encima [al leerla](caso:leer) pierde lo que guardaba.',
        ],
      },
      {
        titulo: 'Quién pone lo que falta',
        parrafos: [
          'La celda cuelga, con otras 511, de un cable que acaba en un [amplificador](amplificador), y es él quien pone la fuerza y, de paso, le devuelve el bit. Como además se vacía sola, antes de que pasen 64 ms llega el [refresco](caso:vaciarse), que la lee sin que nadie lo haya pedido para que vuelva a llenarse.{rowhammer §2.4, p. 3}',
          'El ahorro sale de compartir.{salp §2.1 y §2.3, pp. 2-3} Con celdas de seis harían falta 512 × 6 = 3072 transistores para guardar 512 bits. Con estas bastan 516, contando los cuatro del amplificador, y 512 condensadores.',
        ],
      },
      {
        titulo: 'Unos nanosegundos a medias',
        parrafos: [
          'Para [leer un 1](caso:leer), para [leer un 0](caso:leer-un-cero) y para [escribir](caso:escribir) se empieza igual, dando tensión a un cable que abre la fila entera, y se acaba con la celda llena del todo o vacía del todo. Entre medias no está de ninguna de las dos maneras.',
        ],
      },
      {
        titulo: 'Si la memoria se hiciera con las de seis',
        parrafos: [
          'Cada bit costaría unas cien veces más, en números redondos.{cmu diapositiva 4} Por eso las de seis se quedan en las cachés, que miden unos megas, y los gigas se hacen con estas.',
        ],
      },
    ],
  },

  condensador: {
    apartados: [
      {
        parrafos: [
          'Aquí está el bit. Son electrones guardados en dos placas conductoras con un aislante muy fino en medio,{drepper §2.1.2, pp. 5-6} y en la lámina el depósito está abierto por delante para que se vea hasta dónde llegan.',
          'El nivel es la tensión, o sea, lo que empuja a la carga a salir. Vacío está a cero, y lleno del todo, a 1,50 V, que es con lo que se alimentan las memorias DDR3, la generación de la que salen los números de esta lámina.{drepper §2.2.4, p. 11} El letrero de al lado va diciendo cuánto hay.',
        ],
      },
      {
        titulo: 'Guarda una cantidad',
        parrafos: [
          'Puede estar a 1,50 V, a 1,00 o a 0,67, y en ninguno de esos niveles pone si es un 1. Lo decide el [amplificador](amplificador) al leer, que solo mira si pasaba de la mitad. Por eso una celda que ha perdido la tercera parte [todavía se lee bien](caso:vaciarse), y a 0,67 V, que son 0,08 menos que la mitad, [ya se lee un 0](caso:sin-refresco).',
        ],
      },
      {
        titulo: 'Cuántos electrones son',
        parrafos: [
          'Unas decenas de miles cuando está lleno.{drepper §2.1.2, p. 6} Si son 30 000, cada décima de voltio son 2000, y con que se vayan 15 000 el 1 deja de serlo.',
          'Por un cable que lleva un amperio pasan más de seis mil millones en cada nanosegundo. Con los que hay aquí no se puede mover nada, así que al leerlo tiene que empujar otro.',
        ],
      },
      {
        titulo: 'Por dónde se le van',
        parrafos: [
          '[Al leerlo](caso:leer), por la [línea de bit](linea-de-bit), y no llegan a faltar mucho rato, porque el amplificador se los devuelve por el mismo camino unos nanosegundos después.',
          'Mucho más despacio se escapan por el [transistor](transistor), que no cierra del todo, y eso ocurre aunque nadie toque la celda.{rowhammer §2.4, p. 3} Si se pierde un tercio cada 64 ms, que es lo que se ha puesto aquí, una celda llena llega a la mitad a los 109. Casi todas aguantan mucho más. En 32 GB hay unas mil filas que no llegarían a 256 ms.{escala §IV.A, p. 2}',
          'También pueden irse antes de su hora, si [alguien golpea la fila de al lado](caso:golpear).',
        ],
      },
      {
        titulo: 'Vacío también da trabajo',
        parrafos: [
          'A uno que está a cero no se le puede escapar nada. Quienes descubrieron lo de los golpes lo dicen así: una celda solo puede perder carga si la tenía.{rowhammer §6.4, p. 9} Pero un 0 tampoco sale gratis, porque [al leerlo](caso:leer-un-cero) entra carga de la línea y hay que volver a sacarla.',
        ],
      },
      {
        titulo: 'Si se va la luz',
        parrafos: [
          'Se suele pensar que esta memoria se borra en cuanto se apaga el ordenador. El condensador no estaba recibiendo corriente, así que no nota el corte y [se sigue vaciando al mismo paso](caso:sin-corriente) que antes. Lo que ya no llega es el refresco.',
        ],
      },
    ],
  },

  transistor: {
    apartados: [
      {
        parrafos: [
          'Entre el [condensador](condensador) y la [línea de bit](linea-de-bit) hay un trozo de silicio que unas veces conduce y otras no. Manda en él la [línea de palabra](linea-de-palabra), que le pasa por encima sin tocarlo.{drepper §2.1.2, p. 5} Cómo se consigue eso con silicio se cuenta en «Del interruptor a la puerta».',
        ],
      },
      {
        titulo: 'Si en su sitio hubiera un cable',
        parrafos: [
          'Los 512 condensadores de la columna estarían siempre unidos, como si fueran uno solo muy grande, y con tantos unos como ceros la mezcla se quedaría a 0,75 V. De ahí no se saca ningún bit. Con un interruptor en cada uno se junta con la línea el que se quiere, y los otros 511 se quedan aparte.',
        ],
      },
      {
        titulo: 'Deja pasar en los dos sentidos',
        parrafos: [
          'Al leer un 1 la carga sale, y al leer un 0 [entra](caso:leer-un-cero), porque entonces es la línea la que tiene más tensión, 0,75 V, y el condensador está a cero.{latencia §2.2, p. 3} El transistor no empuja. Une los dos sitios, y la carga va del que tiene más tensión al que tiene menos hasta que se igualan.',
          'Gracias a eso, por donde se ha vaciado la celda se puede volver a llenar. Basta con que siga abierto mientras empuja el [amplificador](amplificador).',
        ],
      },
      {
        titulo: 'Cuándo se puede cerrar',
        parrafos: [
          'A los 35 ns de abrirlo, que es cuando el condensador vuelve a estar entero,{salp figura 4, p. 3} aunque el bit se pueda usar desde los 15. [Si se cierra entonces](caso:cerrar-pronto), la lectura sale bien y la celda se queda a medio llenar, con menos carga para llegar al refresco.{latencia §6.1, p. 10}',
          'En la práctica sobra algo. Con unos cuantos módulos de los tres fabricantes principales se probó a cerrar a los 22,5 ns y esperar 64 ms, y no hubo ni un error.{latencia §6.2, pp. 10-11}',
        ],
      },
      {
        titulo: 'Cerrado, también pierde',
        parrafos: [
          'Al cortar, el camino sigue ahí, pero se vuelve tan malo que casi nada pasa por él.{rowhammer §2.4, p. 3} Drepper le calcula un par de teraohmios, dos billones de ohmios.{drepper §2.1.2, p. 6} Aun así, una celda que de 30 000 electrones pierde 10 000 en 64 ms está soltando uno cada 6,4 microsegundos, y por esa fuga tan pequeña hay que [repasar la memoria entera](caso:vaciarse) más de quince veces por segundo.',
        ],
      },
    ],
  },

  'linea-de-palabra': {
    apartados: [
      {
        parrafos: [
          'Abre y cierra de una vez los [transistores](transistor) de todas las celdas de una fila. En la lámina es el cable que viene hacia ti, y se ven dos, el de esta celda y [el de la fila de al lado](linea-vecina).',
        ],
      },
      {
        titulo: 'Para no tener un cable por celda',
        parrafos: [
          'Como cada celda está en el cruce de una fila y una columna, basta con un cable para cada fila y otro para cada columna. Un trozo de memoria de 512 filas y 8192 columnas tiene 512 × 8192 = 4 194 304 celdas, y le llegan 512 + 8192 = 8704 cables.{salp §2.3, p. 3}{latencia §2.2, p. 3}',
        ],
      },
      {
        titulo: 'Se abre la fila entera',
        parrafos: [
          'No hay manera de abrir una celda sola. Al subir este cable conducen los 8192 transistores de la fila, y sus 8192 condensadores se quedan a medias aunque solo se quiera leer uno. De ahí que [escribir un bit](caso:escribir) empiece por leerlos todos, porque los otros 8191 también se han descargado y alguien tiene que reponerlos.',
        ],
      },
      {
        titulo: 'Por qué sube tanto',
        parrafos: [
          'Para abrir la fila pasa de los 1,50 V de la alimentación,{salp figura 4, p. 3} y tiene que hacerlo, porque un transistor como este solo deja pasar tensiones algo más bajas que la de su mando. Con el umbral de 0,7 V de «Del interruptor a la puerta», un cable a 1,50 llenaría el condensador hasta 0,80 V y no pasaría de ahí. Los unos empezarían casi en la mitad. Para llenarlo hasta 1,50 hay que subir el cable, por lo menos, a 2,20.',
        ],
      },
      {
        titulo: 'Quién lo mueve, y cada cuánto',
        parrafos: [
          'Lo sube la orden de abrir y lo baja la de cerrar, y las dos vienen del controlador de memoria. Entre dos subidas en el mismo banco pasan unos 50 ns, de los que 35 son para que las celdas se llenen y 15 para [preparar las líneas de bit](precarga).{salp §2.2, p. 3}',
          'El [refresco](caso:vaciarse) también entra por aquí, así que una fila con este cable roto no se podría leer, y además se iría vaciando sin que nadie la rellenara.',
        ],
      },
    ],
  },

  'linea-de-bit': {
    apartados: [
      {
        parrafos: [
          'Cuando el [transistor](transistor) conduce, la carga va a parar a este cable, que comparten las 512 celdas de la columna, y por él vuelve.{salp §2.1 y §2.3, pp. 2-3} A la derecha acaba en el [amplificador](amplificador).',
          'La regla que tiene encima no existe en el chip. Está para ver a la misma altura la tensión del [condensador](condensador) y la de la línea, con una raya en la mitad.',
        ],
      },
      {
        titulo: 'También es un depósito',
        parrafos: [
          'A cualquier cable le cabe algo de carga, más cuanto más largo es, y este es larguísimo al lado de un condensador.{escala §IV.C, p. 2} Ninguna de las obras que se citan aquí dice cuánta. En la lámina se le han puesto cuatro veces más que al condensador, y con ese número se hacen todas las cuentas.',
        ],
      },
      {
        titulo: 'La cuenta, con lápiz',
        parrafos: [
          'Al conducir el transistor, los dos depósitos se quedan a la misma tensión, que es la media de las que tenían contando cuatro veces la del cable. Con un 1 son (1,50 + 4 × 0,75) / 5 = 0,90 V, y la línea [ha subido 0,15](caso:leer). Con un 0, (0 + 4 × 0,75) / 5 = 0,60 V, y [ha bajado lo mismo](caso:leer-un-cero).',
          'Si la celda se había quedado a 1,00 V salen (1,00 + 4 × 0,75) / 5 = 0,80 V, y de los 0,50 V que había perdido, en la línea solo se notan 0,10.',
        ],
      },
      {
        titulo: 'Por qué no se hace más corta',
        parrafos: [
          'Una más corta se movería más. Con 64 celdas en vez de 512 le cabría la mitad que al condensador, y un 1 la dejaría a (1,50 + 0,5 × 0,75) / 1,5 = 1,25 V. Pero cada trozo de cable necesita su amplificador, y harían falta ocho veces más.',
          'Hay memorias hechas así, que contestan antes y en las que cada bit sale más caro, porque los amplificadores ocupan mucho.{escala §IV.C, p. 2} En las corrientes se prefiere el cable largo, y se espera.',
        ],
      },
      {
        titulo: 'Se acuerda de la última lectura',
        parrafos: [
          'Como le cabe carga, conserva la tensión que tenía, y si la [precarga](precarga) no se la quita [se mezcla con la celda siguiente](caso:sin-precarga).',
        ],
      },
      {
        titulo: 'Una para cada celda no compensa',
        parrafos: [
          'Cada una llevaría pegado su amplificador. Serían cinco transistores y un condensador para un solo bit, y para eso es mejor la [de seis](celda-de-seis).',
        ],
      },
    ],
  },

  precarga: {
    apartados: [
      {
        parrafos: [
          'Este circuito le quita a la [línea de bit](linea-de-bit) lo que le quedaba de la última lectura y la deja a 0,75 V, la mitad de la alimentación.{salp §2.1, p. 3} Sigue unido a ella mientras no hay ninguna fila abierta, y al llegar la orden de abrir se separa y la deja sola.',
        ],
      },
      {
        titulo: 'Por qué justo la mitad',
        parrafos: [
          'Así un 1 y un 0 la mueven lo mismo, cada uno hacia un lado. Desde 0,75 V, el 1 la lleva a 0,90 y el 0 a 0,60.',
          'Si saliera de 0 V, un 1 la llevaría a 0,30 y un 0 la dejaría quieta, y de un cable que no se mueve no hay manera de saber si la celda estaba vacía o si todavía no ha contestado.',
        ],
      },
      {
        titulo: 'Un fallo que unas veces sale y otras no',
        parrafos: [
          'Sin precarga, la línea sigue a la tensión de la última lectura. [Si aquella fue un 0 y ahora se abre un 1](caso:sin-precarga), se quedan a (1,50 + 4 × 0) / 5 = 0,30 V, y el [amplificador](amplificador) lee un 0. Además lo escribe, y el 1 desaparece.{latencia §5.1, p. 9} En cambio, si lo último que se leyó fue otro 1, la línea está a 1,50 V y sale bien por casualidad.',
        ],
      },
      {
        titulo: 'Cuánto tarda, y cuánto se puede apurar',
        parrafos: [
          'Unos 15 ns, que se pagan en cada cambio de fila.{salp figura 4, p. 3} En 30 módulos de DDR3 probaron a darle menos tiempo. Con 10 ns no se equivocó ninguno, con 7,5 aparecieron los errores, y con 5 la mediana era de 43 bits mal de cada 100,{latencia §5.3, p. 10} cuando contestando al azar habrían sido 50.',
        ],
      },
      {
        titulo: 'El nombre engaña',
        parrafos: [
          'Precargar suena a llenar la celda antes de tiempo, pero mientras se hace la celda está cerrada y no se entera de nada. Lo que se prepara es el cable.',
        ],
      },
    ],
  },

  amplificador: {
    apartados: [
      {
        parrafos: [
          'Es el que lee. La [línea de bit](linea-de-bit), que salía de la mitad, se ha movido unas centésimas de voltio, y el amplificador nota hacia qué lado y la empuja por ahí hasta el final.{clase diapositivas 152 a 156}',
          'Por dentro son dos inversores, cuatro transistores en total. Un inversor saca lo contrario de lo que le entra, y aquí la salida de cada uno es la entrada del otro, así que se empujan en círculo. La celda de seis guarda su bit con [un circuito igual](anillo).',
        ],
      },
      {
        titulo: 'Cómo le basta con tan poco',
        parrafos: [
          'Al encenderlo, ninguno de sus dos lados puede con el otro, y cualquier diferencia rompe el empate. [Con 0,15 V](caso:leer) cae hacia el 1, y [con 0,05](caso:vaciarse) también. Desde ahí cada inversor empuja al otro, y la diferencia crece sola hasta que un lado está a 1,50 V y el otro a cero.',
        ],
      },
      {
        titulo: 'Contesta siempre',
        parrafos: [
          'No tiene manera de decir que no lo ve claro. Con la línea [0,02 V por debajo](caso:sin-refresco) de la mitad lee un 0, igual que si la celda hubiera estado vacía, y lo escribe con la misma fuerza. Por eso, cuando esta memoria se equivoca, nadie lo nota en ese momento. Se descubre más tarde, si alguien usa ese dato y tiene con qué compararlo.',
        ],
      },
      {
        titulo: 'Devuelve lo que se ha sacado',
        parrafos: [
          'El [condensador](condensador) sigue unido a la línea, así que al empujarla lo llena o lo vacía también a él. Va por detrás, porque la carga le llega a través del transistor, y cuando a los 15 ns la línea está a 1,35 V y el bit ya se puede mandar fuera, a él todavía le faltan otros 20 para estar entero.{salp figura 4, p. 3} [Cerrar entre un momento y otro](caso:cerrar-pronto) deja la celda a medias.',
        ],
      },
      {
        titulo: 'También escribe',
        parrafos: [
          'Cuando se quiere guardar otro valor, los circuitos de fuera pueden más que él y [lo obligan a cambiar de lado](caso:escribir). Después es él quien arrastra la línea y la celda, y hay que esperarlo otros 15 ns.{salp §2.2, p. 3}',
        ],
      },
      {
        titulo: 'A cuánto sale',
        parrafos: [
          'Ocupa bastante más que una celda, y por eso se comparte.{escala §IV.C, p. 2} Repartido entre 512, a cada bit le tocan 4 / 512 de transistor, menos de una centésima. En la [celda de al lado](celda-de-seis), a cada bit le tocan los cuatro enteros.',
        ],
      },
    ],
  },

  'linea-vecina': {
    apartados: [
      {
        parrafos: [
          'La línea de palabra de la fila de al lado no está unida a esta celda por ningún sitio, y aun así puede cambiarle el bit. Los 64 ms del refresco están pensados para una celda a la que nadie molesta.',
        ],
      },
      {
        titulo: 'Con un golpe no pasa nada',
        parrafos: [
          'Cada vez que el cable sube o baja, algunas celdas de las filas vecinas pierden un poco más de carga de la que perderían solas,{rowhammer §3, p. 3} tan poca que [con una vez](caso:golpear) no se nota. En la peor de las que se probaron hicieron falta 139 000 aperturas.{rowhammer §6.2, p. 7} Si de 30 000 electrones tienen que irse 15 000, sale a uno cada nueve golpes.',
        ],
      },
      {
        titulo: 'Da tiempo de sobra',
        parrafos: [
          'Abrir y cerrar una fila son unos 55 ns, así que 139 000 veces son 7,6 ms.{rowhammer §6.2, p. 7} Entre dos refrescos de la misma fila pasan 64, y caben más de ocho tandas como esa.',
        ],
      },
      {
        titulo: 'Leer mucho no basta',
        parrafos: [
          'Lo que hace daño es que el cable suba y baje. Un programa que [lee sin parar una sola dirección](caso:leer-sin-parar) no estropea nada, porque su fila se queda abierta y el cable no se mueve.{rowhammer §4, p. 4} Con dos direcciones en dos filas del mismo banco es otra cosa, porque cada lectura obliga a cerrar una y abrir la otra.',
          'A la fila que recibe los golpes no le pasa nada, ya que cada vez que se abre vuelve a llenarse.{rowhammer §6.3, p. 8}',
        ],
      },
      {
        titulo: 'Por dónde se va la carga',
        parrafos: [
          'No se sabe con seguridad, y quienes lo descubrieron dan tres explicaciones posibles.{rowhammer §3, p. 3} La primera es que el cable le pega algo de su tensión al de al lado, que está a cero, y el [transistor](transistor) de la celda se entreabre un instante.',
        ],
      },
      {
        titulo: 'Y el refresco, ¿no lo arregla?',
        parrafos: [
          'Llega tarde. La celda está a 0,70 V, el [amplificador](amplificador) lee un 0, que es lo que hay, y lo escribe entero. Cada parte ha hecho lo que tenía que hacer, y el bit ha cambiado.',
        ],
      },
    ],
  },

  'celda-de-seis': {
    apartados: [
      {
        parrafos: [
          'Cuatro de sus seis transistores forman el [anillo](anillo), que es donde está el bit, y los otros dos son [las puertas](accesos).{drepper §2.1.1 y figura 2.4, p. 5} A cambio de gastar tantos, no le hace falta precarga a la mitad, ni refresco, ni nadie que vuelva a escribir el bit después de leerlo.',
          'Con celdas así se hacen las cachés. Cómo se llega a una, desde un solo inversor, se cuenta en «Circuitos que recuerdan».',
        ],
      },
      {
        titulo: 'Se basta sola',
        parrafos: [
          'Mientras tenga corriente aguanta sin que nadie la repase. Se deja elegir por su línea de palabra, como la otra, pero al leerla empuja ella misma, y al cerrarla [sigue teniendo lo que tenía](caso:leer-las-dos).',
          'En una caché también hay amplificadores al final de las columnas.{clase diapositiva 123} Están para enterarse antes, sin esperar a que la línea baje del todo, y no tienen que devolver nada.',
        ],
      },
      {
        titulo: 'Lo que se ahorra al leer',
        parrafos: [
          'Como no hay que esperar a que se note una carga diminuta ni a que la celda vuelva a llenarse, se lee en una décima parte del tiempo, en números redondos.{cmu diapositiva 4}',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Sitio, sobre todo. En una caché de 32 KiB hay 262 144 bits, y solo para guardarlos hacen falta 1 572 864 transistores. Para 2 GiB serían más de cien mil millones.',
          'También corriente, porque los inversores están unidos a la alimentación todo el tiempo, se lean o no.{drepper §2.1.1, p. 5}',
        ],
      },
      {
        titulo: 'La S y la D',
        parrafos: [
          'La S de SRAM es de *static*, porque el bit se queda quieto y no hay que repasarlo. La D de DRAM es de *dynamic*, porque en la [celda de uno](celda-de-uno) se va yendo solo y alguien tiene que volver a ponerlo una y otra vez.',
          'Mucha gente entiende que la estática lo conserva al apagar, y resulta que de las dos es [la primera que lo pierde](caso:sin-corriente).',
        ],
      },
    ],
  },

  anillo: {
    apartados: [
      {
        parrafos: [
          'Dos inversores puestos en círculo, como los del [amplificador](amplificador), y entre los dos, el bit de la [celda de seis](celda-de-seis).{drepper §2.1.1, p. 5} Cada uno saca lo contrario de lo que dice el otro, así que si un lado está a 1,50 V el otro está a cero, y cada uno mantiene al de enfrente donde está.',
        ],
      },
      {
        titulo: 'Solo dos maneras de estar',
        parrafos: [
          'Con el 1 a la izquierda o con el 1 a la derecha. En medio no puede quedarse, porque la diferencia más pequeña lo lleva hacia uno de los dos lados. El [condensador](condensador), en cambio, puede estar a 1,50 V, a 1,00 o a 0,60, y necesita que alguien lo repase antes de que sea tarde.',
        ],
      },
      {
        titulo: 'Se corrige solo',
        parrafos: [
          'Supón que un poco de ruido baja un lado de 1,50 a 1,20 V. El inversor que lo tiene de entrada sigue viendo un 1 y mantiene su salida a cero, y como esa salida es la entrada del otro, el lado golpeado vuelve a subir hasta 1,50. [En el condensador](caso:un-empujon) ese mismo empujón ya no se va, y el siguiente se le suma.',
        ],
      },
      {
        titulo: 'De dónde saca la fuerza',
        parrafos: [
          'De la alimentación, a la que está unido todo el tiempo.{drepper §2.1.1, p. 5} De ahí sale lo que repone cada golpe, y también lo que mueve la línea al leer. [Si se corta](caso:sin-corriente), los dos lados caen a cero, y cuando vuelve salen los dos iguales y el anillo cae hacia uno cualquiera.',
        ],
      },
      {
        titulo: 'Cómo se le cambia el bit',
        parrafos: [
          'A la fuerza. Se ponen sus dos líneas con el valor nuevo, se abren [las puertas](accesos), y los circuitos de fuera pueden más que estos cuatro transistores.{drepper §2.1.1, p. 5} Al [amplificador](amplificador) de la otra columna le pasa lo mismo [cuando le llega un 0](caso:escribir), porque es el mismo circuito.',
        ],
      },
    ],
  },

  accesos: {
    apartados: [
      {
        parrafos: [
          'Los dos transistores que unen el [anillo](anillo) con el exterior. Obedecen a la misma línea de palabra, y cada uno da a una línea de bit distinta.{drepper §2.1.1, p. 5}',
        ],
      },
      {
        titulo: 'Por qué hay dos',
        parrafos: [
          'El anillo tiene dos lados que siempre dicen lo contrario, y se sacan los dos. Antes de leer, sus dos líneas se dejan a la misma tensión, que en la lámina es la de arriba. [Al abrir](caso:leer-las-dos), el lado que está a cero tira de la suya hacia abajo mientras la otra se queda como estaba, y con ver cuál de las dos baja ya se sabe el bit.{clase diapositiva 123}',
          'Como cada línea se compara con su pareja, no hace falta preparar una tensión intermedia, que es lo que se hace en la otra columna.',
        ],
      },
      {
        titulo: 'Al abrirse no se pierde nada',
        parrafos: [
          'Quien tira de la línea es el anillo, con la fuerza de la alimentación, y el bit no se mueve de su sitio. Se puede leer mil veces seguidas sin que nadie tenga que reponerlo.',
        ],
      },
      {
        titulo: 'Quién hace ahora lo de los otros cinco',
        parrafos: [
          'De que la celda de la izquierda se deje elegir se sigue ocupando un transistor, [el único que le queda](transistor). Aguantar le toca al [condensador](condensador), y como lo hace mal hay que [repasarlo](caso:vaciarse) cada 64 ms. La fuerza la pone el [amplificador](amplificador), y también es él quien vuelve a escribir lo que se acaba de leer.',
          'A cambio, cada bit cuesta cien veces menos y tarda diez veces más en llegar.{cmu diapositiva 4} Las cachés están para esconder esa espera, y en «Cachés de verdad» se mide cuánto se nota cuando no lo consiguen.',
        ],
      },
    ],
  },
};
