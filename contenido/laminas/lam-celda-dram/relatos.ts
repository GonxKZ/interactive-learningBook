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
          'Un transistor y un condensador que guardan un bit entre los dos.{drepper §2.1.2 y figura 2.5, p. 5} Es lo que hay en el fondo de un módulo de memoria, repetido miles de millones de veces.',
          'A la derecha está la [celda de una caché](celda-de-seis), que guarda lo mismo con seis transistores. Se han puesto juntas para compararlas. Al pasar de seis a uno queda trabajo sin hacer, y en esta lámina se ve quién lo hace.',
        ],
      },
      {
        titulo: 'Lo que se le pide a un bit guardado',
        parrafos: [
          'Que aguante hasta que alguien lo quiera. Que se le pueda elegir entre los demás. Que al leerlo salga con fuerza, porque tiene que llegar lejos. Y que después siga donde estaba.',
          'Esta celda cumple con lo segundo, gracias a su [transistor](transistor). Con lo primero cumple un rato, el que tarda en vaciarse su [condensador](condensador). Fuerza no tiene ninguna, y [al leerla](caso:leer) pierde lo que guardaba.',
        ],
      },
      {
        titulo: 'Quién pone lo que falta',
        parrafos: [
          'Esta celda cuelga, con otras 511, de un mismo cable, y al final de ese cable hay un [amplificador](amplificador). Tiene la fuerza que le falta a la celda, y de paso le devuelve el bit. Además, antes de que pasen 64 ms llega el [refresco](caso:vaciarse), que la lee sin que nadie lo haya pedido, solo para que vuelva a llenarse.{rowhammer §2.4, p. 3}',
          'El amplificador es uno para las 512, y de ahí sale el ahorro.{salp §2.1 y §2.3, pp. 2-3} Con celdas de seis serían 512 × 6 = 3072 transistores. Con estas son 512, más los cuatro del amplificador, y 512 condensadores.',
        ],
      },
      {
        titulo: 'Qué se hace con ella',
        parrafos: [
          '[Leer un 1](caso:leer), [leer un 0](caso:leer-un-cero) y [escribir](caso:escribir). Las tres empiezan dando tensión a un cable que abre la fila entera, y acaban con la celda llena del todo o vacía del todo. Entre medias hay unos nanosegundos en los que no está de ninguna de las dos maneras.',
        ],
      },
      {
        titulo: 'Si la memoria se hiciera con las de seis',
        parrafos: [
          'Costaría unas cien veces más por cada bit, en números redondos.{cmu diapositiva 4} Por eso las de seis se quedan en las cachés, que miden unos megas, y los gigas se hacen con estas.',
        ],
      },
    ],
  },

  condensador: {
    apartados: [
      {
        parrafos: [
          'El depósito de la celda. Son dos placas conductoras con un aislante muy fino en medio, y lo que se guarda en ellas son electrones.{drepper §2.1.2, pp. 5-6} En la lámina está abierto por delante, para ver hasta dónde está lleno.',
          'El nivel es la tensión, que es lo que empuja a salir a la carga que hay dentro. Lleno del todo son 1,50 V, los que alimentan a las memorias DDR3, la generación de la que salen estos números.{drepper §2.2.4, p. 11} Vacío, cero. El letrero de al lado dice en cada momento cuánto hay.',
        ],
      },
      {
        titulo: 'Guarda una cantidad',
        parrafos: [
          'Puede estar a 1,50 V, a 1,00 o a 0,67, y él no sabe cuál de esos niveles es un 1. Eso lo decide el [amplificador](amplificador) al leer, y solo mira si el nivel pasaba de la mitad.',
          'De ahí sale su margen. Una celda que ha perdido la tercera parte [todavía se lee bien](caso:vaciarse). A 0,67 V, que son 0,08 menos que la mitad, [ya se lee un 0](caso:sin-refresco).',
        ],
      },
      {
        titulo: 'Cuántos electrones son',
        parrafos: [
          'Unas decenas de miles cuando está lleno.{drepper §2.1.2, p. 6} Si son 30 000, cada décima de voltio son 2000, y con que se vayan 15 000 el 1 deja de serlo.',
          'Por un cable que lleva un amperio pasan más de seis mil millones en cada nanosegundo. Con lo que tiene el condensador no se puede mover nada, y al leerlo hace falta que empuje otro.',
        ],
      },
      {
        titulo: 'Por dónde se le van',
        parrafos: [
          'En nanosegundos, [al leerlo](caso:leer). Los reparte con la [línea de bit](linea-de-bit), y el amplificador se los devuelve por el mismo camino.',
          'En milisegundos, aunque nadie lo toque. Se le van por el [transistor](transistor), que no cierra del todo.{rowhammer §2.4, p. 3} Si pierde un tercio cada 64 ms, como aquí, una celda llena llega a la mitad a los 109. Casi todas aguantan mucho más. En 32 GB hay unas mil filas que no llegarían a 256 ms.{escala §IV.A, p. 2}',
          'Y antes de su hora, si [alguien golpea la fila de al lado](caso:golpear).',
        ],
      },
      {
        titulo: 'El que está vacío',
        parrafos: [
          'No tiene nada que perder. Quienes descubrieron ese último fallo lo dicen así: una celda solo puede perder carga si la tenía.{rowhammer §6.4, p. 9}',
          'Pero un 0 tampoco sale gratis. [Al leerlo](caso:leer-un-cero) entra carga de la línea en la celda, y hay que volver a vaciarla.',
        ],
      },
      {
        titulo: 'Si se va la luz',
        parrafos: [
          'Se suele pensar que esta memoria se borra en cuanto se apaga el ordenador. El condensador no estaba recibiendo corriente, así que no nota el corte y [se sigue vaciando al mismo paso](caso:sin-corriente). Lo que ya no llega es el refresco.',
        ],
      },
    ],
  },

  transistor: {
    apartados: [
      {
        parrafos: [
          'El interruptor de la celda. A un lado tiene el [condensador](condensador) y al otro la [línea de bit](linea-de-bit). Entre los dos hay un trozo de silicio que unas veces conduce y otras no, y quien manda en él es la [línea de palabra](linea-de-palabra), que le pasa por encima sin tocarlo.{drepper §2.1.2, p. 5}',
          'Cómo se consigue eso con silicio se cuenta en «Del interruptor a la puerta».',
        ],
      },
      {
        titulo: 'Si en su sitio hubiera un cable',
        parrafos: [
          'Los 512 condensadores de la columna estarían siempre unidos y serían como uno solo, muy grande. Con tantos unos como ceros, la mezcla quedaría a 0,75 V, y de ahí no se saca ningún bit. Con un interruptor en cada uno se junta con la línea el que se quiere, y los otros 511 se quedan aparte.',
        ],
      },
      {
        titulo: 'Deja pasar en los dos sentidos',
        parrafos: [
          'Al leer un 1, la carga sale. Al leer un 0 [entra](caso:leer-un-cero), porque la línea está a 0,75 V y el condensador a cero.{latencia §2.2, p. 3} El transistor no empuja. Une los dos sitios, y la carga va del que tiene más tensión al que tiene menos, hasta que se igualan.',
          'Por la puerta por la que se ha vaciado la celda se puede volver a llenar. Basta con que siga abierta mientras empuja el [amplificador](amplificador).',
        ],
      },
      {
        titulo: 'Cuándo se puede cerrar',
        parrafos: [
          'A los 35 ns de abrirlo, que es cuando el condensador vuelve a estar entero.{salp figura 4, p. 3} El bit se puede usar desde los 15. [Si se cierra entonces](caso:cerrar-pronto), la lectura sale bien y la celda se queda a medio llenar, con menos carga para llegar al refresco.{latencia §6.1, p. 10}',
          'En la práctica sobra algo. Con unos cuantos módulos de los tres fabricantes principales se probó a cerrar a los 22,5 ns y esperar 64 ms, y no hubo ni un error.{latencia §6.2, pp. 10-11}',
        ],
      },
      {
        titulo: 'Cerrado, también pierde',
        parrafos: [
          'Cuando corta, el camino no desaparece. Se vuelve muy malo.{rowhammer §2.4, p. 3} Drepper calcula que la carga se va por una resistencia de un par de teraohmios, dos billones de ohmios.{drepper §2.1.2, p. 6} Por ahí no pasa casi nada. Si de 30 000 electrones se escapan 10 000 en 64 ms, sale uno cada 6,4 microsegundos.',
          'Con eso basta para que haya que [repasar la memoria entera](caso:vaciarse) más de quince veces por segundo.',
        ],
      },
    ],
  },

  'linea-de-palabra': {
    apartados: [
      {
        parrafos: [
          'El cable que abre y cierra los [transistores](transistor) de todas las celdas de una fila, los de todas a la vez. En la lámina viene hacia ti. Se ven dos, el de esta celda y [el de la fila de al lado](linea-vecina).',
        ],
      },
      {
        titulo: 'Para no tener un cable por celda',
        parrafos: [
          'Cada celda está en el cruce de una fila y una columna, y basta con un cable para cada una. Un trozo de memoria de 512 filas y 8192 columnas tiene 512 × 8192 = 4 194 304 celdas, y le llegan 512 + 8192 = 8704 cables.{salp §2.3, p. 3}{latencia §2.2, p. 3}',
        ],
      },
      {
        titulo: 'Se abre la fila entera',
        parrafos: [
          'Al subir este cable conducen los 8192 transistores de la fila, y sus 8192 condensadores se quedan a medias aunque solo se quiera leer uno. No hay manera de abrir una celda sola.',
          'Por eso [escribir un bit](caso:escribir) empieza leyéndolos todos. Los otros 8191 también se han descargado, y alguien tiene que reponerlos.',
        ],
      },
      {
        titulo: 'Por qué sube tanto',
        parrafos: [
          'Para abrir la fila pasa de los 1,50 V de la alimentación.{salp figura 4, p. 3} Un transistor como este solo deja pasar tensiones algo más bajas que la de su mando. Con el umbral de 0,7 V de «Del interruptor a la puerta», un cable a 1,50 llenaría el condensador hasta 0,80 V y no pasaría de ahí. Los unos empezarían casi en la mitad. Para llenarlo hasta 1,50 hay que subir el cable, por lo menos, a 2,20.',
        ],
      },
      {
        titulo: 'Quién lo mueve, y cada cuánto',
        parrafos: [
          'Lo sube la orden de abrir y lo baja la de cerrar, que llegan del controlador de memoria. Entre dos subidas en el mismo banco pasan unos 50 ns: 35 para que las celdas se llenen y 15 para [preparar las líneas de bit](precarga).{salp §2.2, p. 3}',
          'El [refresco](caso:vaciarse) también entra por aquí. Una fila con este cable roto no se podría leer, y además se iría vaciando sin que nadie la rellenara.',
        ],
      },
    ],
  },

  'linea-de-bit': {
    apartados: [
      {
        parrafos: [
          'Adonde va a parar la carga cuando el [transistor](transistor) conduce. Es un cable que comparten las 512 celdas de la columna, y por él sale la carga y por él vuelve.{salp §2.1 y §2.3, pp. 2-3} A la derecha acaba en el [amplificador](amplificador).',
          'La regla que tiene encima no existe en el chip. Está para ver a la misma altura las dos tensiones, la del [condensador](condensador) y la de la línea, con una raya en la mitad.',
        ],
      },
      {
        titulo: 'También es un depósito',
        parrafos: [
          'A cualquier cable le cabe algo de carga, y más cuanto más largo es. Este es larguísimo al lado de un condensador.{escala §IV.C, p. 2} Ninguna de las obras que se citan aquí dice cuánta le cabe. En la lámina se le han puesto cuatro veces más que al condensador, y con ese número se hacen todas las cuentas.',
        ],
      },
      {
        titulo: 'La cuenta, con lápiz',
        parrafos: [
          'Cuando el transistor conduce, los dos depósitos se quedan a la misma tensión. Es la media de las que tenían, contando cuatro veces la del cable. Con un 1 son (1,50 + 4 × 0,75) / 5 = 0,90 V, y la línea [ha subido 0,15](caso:leer). Con un 0 son (0 + 4 × 0,75) / 5 = 0,60 V, y [ha bajado lo mismo](caso:leer-un-cero).',
          'Con una celda que se ha quedado a 1,00 V salen (1,00 + 4 × 0,75) / 5 = 0,80 V. De los 0,50 V que ha perdido la celda, en la línea solo se notan 0,10.',
        ],
      },
      {
        titulo: 'Por qué no se hace más corta',
        parrafos: [
          'Se movería más. Con 64 celdas en vez de 512 le cabría la mitad que al condensador, y un 1 la dejaría a (1,50 + 0,5 × 0,75) / 1,5 = 1,25 V. Pero cada trozo de cable necesita su amplificador, y harían falta ocho veces más.',
          'Hay memorias hechas así. Contestan antes, y cada bit sale más caro, porque los amplificadores ocupan mucho.{escala §IV.C, p. 2} En las corrientes se prefiere el cable largo, y se espera.',
        ],
      },
      {
        titulo: 'Lo que se le queda de antes',
        parrafos: [
          'Como le cabe carga, conserva la tensión de la última lectura. Si no se la quita la [precarga](precarga), [se mezcla con la celda siguiente](caso:sin-precarga).',
        ],
      },
      {
        titulo: 'Si no hubiera línea',
        parrafos: [
          'Cada celda necesitaría un amplificador pegado a ella. Serían cinco transistores y un condensador para un solo bit, y para eso es mejor la [de seis](celda-de-seis).',
        ],
      },
    ],
  },

  precarga: {
    apartados: [
      {
        parrafos: [
          'La [línea de bit](linea-de-bit) se queda con la tensión de la última lectura. Este circuito se la quita y la deja a 0,75 V, la mitad de la alimentación.{salp §2.1, p. 3}',
          'Está unido a ella mientras no hay ninguna fila abierta. Al llegar la orden de abrir se separa, y la línea se queda sola.',
        ],
      },
      {
        titulo: 'Por qué justo la mitad',
        parrafos: [
          'Porque así un 1 y un 0 la mueven lo mismo, cada uno hacia un lado. Desde 0,75 V, el 1 la lleva a 0,90 y el 0 a 0,60.',
          'Si saliera de 0 V, un 1 la llevaría a 0,30 y un 0 la dejaría quieta. Y de un cable que no se mueve no se puede saber si la celda estaba vacía o si todavía no ha contestado.',
        ],
      },
      {
        titulo: 'Si no se hace',
        parrafos: [
          'La línea sigue a la tensión de la última lectura. [Si aquella fue un 0 y ahora se abre un 1](caso:sin-precarga), se quedan a (1,50 + 4 × 0) / 5 = 0,30 V, y el [amplificador](amplificador) lee un 0. Además lo escribe, y el 1 desaparece.{latencia §5.1, p. 9}',
          'Si lo último que se leyó fue otro 1, la línea está a 1,50 V y sale bien por casualidad. Es un fallo que unas veces aparece y otras no, según lo que se hubiera leído antes.',
        ],
      },
      {
        titulo: 'Cuánto tarda, y cuánto se puede apurar',
        parrafos: [
          'Unos 15 ns, que se pagan en cada cambio de fila.{salp figura 4, p. 3} En 30 módulos de DDR3 probaron a darle menos tiempo. Con 10 ns no se equivocó ninguno. Con 7,5 aparecieron los errores, y con 5 la mediana era de 43 bits mal de cada 100.{latencia §5.3, p. 10} Contestando al azar habrían sido 50.',
        ],
      },
      {
        titulo: 'El nombre engaña',
        parrafos: [
          'Precargar suena a llenar la celda antes de tiempo. La celda está cerrada mientras se hace, y no se entera de nada. Lo que se prepara es el cable.',
        ],
      },
    ],
  },

  amplificador: {
    apartados: [
      {
        parrafos: [
          'El circuito que lee. La [línea de bit](linea-de-bit) salía de la mitad y se ha movido unas centésimas de voltio. Él nota hacia qué lado y la empuja por ahí hasta el final.{clase diapositivas 152 a 156}',
          'Por dentro son dos inversores, cuatro transistores en total. Un inversor saca lo contrario de lo que le entra. Aquí la salida de cada uno es la entrada del otro, y los dos se empujan en círculo. La celda de seis guarda su bit con [un circuito igual](anillo).',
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
          'No tiene manera de decir que no lo ve claro. Con la línea [0,02 V por debajo](caso:sin-refresco) de la mitad lee un 0, igual que si la celda hubiera estado vacía, y lo escribe con la misma fuerza.',
          'Por eso un error de esta memoria no se nota cuando ocurre. Aparece más tarde, si alguien usa ese dato y tiene con qué compararlo.',
        ],
      },
      {
        titulo: 'Devuelve lo que se ha sacado',
        parrafos: [
          'El [condensador](condensador) sigue unido a la línea, así que al empujarla lo llena o lo vacía también a él. Va por detrás, porque la carga le llega a través del transistor. A los 15 ns la línea está a 1,35 V y el bit ya se puede mandar fuera. Hasta los 35, el condensador no está entero.{salp figura 4, p. 3} [Cerrar entre un momento y otro](caso:cerrar-pronto) deja la celda a medias.',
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
          'Ocupa bastante más que una celda, y por eso se comparte.{escala §IV.C, p. 2} Entre 512, a cada bit le tocan 4 / 512 de transistor, menos de una centésima. En la [celda de al lado](celda-de-seis), a cada bit le tocan los cuatro enteros.',
        ],
      },
    ],
  },

  'linea-vecina': {
    apartados: [
      {
        parrafos: [
          'La línea de palabra de la fila de al lado. No está unida a esta celda por ningún sitio, y aun así puede cambiarle el bit. Los 64 ms del refresco están pensados para una celda a la que nadie molesta.',
        ],
      },
      {
        titulo: 'Con un golpe no pasa nada',
        parrafos: [
          'Cada vez que el cable sube o baja, algunas celdas de las filas vecinas pierden un poco más de carga de la que perderían solas.{rowhammer §3, p. 3} [Con una vez](caso:golpear) no se nota. En la peor de las que se probaron hicieron falta 139 000 aperturas.{rowhammer §6.2, p. 7}',
          'Si de 30 000 electrones tienen que irse 15 000, en 139 000 golpes sale a uno cada nueve.',
        ],
      },
      {
        titulo: 'Da tiempo de sobra',
        parrafos: [
          'Abrir y cerrar una fila son unos 55 ns, así que 139 000 veces son 7,6 ms.{rowhammer §6.2, p. 7} Entre dos refrescos de la misma fila pasan 64, y caben más de ocho tandas como esa.',
        ],
      },
      {
        titulo: 'Leer mucho no basta',
        parrafos: [
          'Lo que hace daño es que el cable suba y baje. Un programa que [lee sin parar una sola dirección](caso:leer-sin-parar) no estropea nada, porque su fila se queda abierta y el cable no se mueve.{rowhammer §4, p. 4} Con dos direcciones en dos filas del mismo banco, cada lectura obliga a cerrar una y abrir la otra.',
          'La fila golpeada no sufre. Cada vez que se abre, vuelve a llenarse.{rowhammer §6.3, p. 8}',
        ],
      },
      {
        titulo: 'Por dónde se va la carga',
        parrafos: [
          'No se sabe con seguridad. Quienes lo descubrieron dan tres explicaciones posibles.{rowhammer §3, p. 3} La primera es que el cable le pega algo de su tensión al de al lado, que está a cero, y el [transistor](transistor) de la celda se entreabre un instante.',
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
          'Seis transistores para guardar un bit, sin precarga a la mitad, sin refresco y sin nadie que lo vuelva a escribir. Cuatro forman el [anillo](anillo), que es donde está, y los otros dos son [las puertas](accesos).{drepper §2.1.1 y figura 2.4, p. 5} Con celdas así se hacen las cachés. Cómo se llega a ella, desde un solo inversor, se cuenta en «Circuitos que recuerdan».',
        ],
      },
      {
        titulo: 'Se basta sola',
        parrafos: [
          'Aguanta mientras tenga corriente, sin que nadie la repase. Se deja elegir por su línea de palabra, como la otra. Al leerla empuja ella misma, y al cerrarla [sigue teniendo lo que tenía](caso:leer-las-dos).',
          'En una caché también hay amplificadores al final de las columnas.{clase diapositiva 123} Están para enterarse antes, sin esperar a que la línea baje del todo. No tienen que devolver nada.',
        ],
      },
      {
        titulo: 'Lo que se ahorra al leer',
        parrafos: [
          'Aquí no hay que esperar a que se note una carga diminuta ni a que la celda vuelva a llenarse. En números redondos, se lee en una décima parte del tiempo.{cmu diapositiva 4}',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Sitio, sobre todo. Una caché de 32 KiB son 262 144 bits, y 1 572 864 transistores solo para guardarlos. Para 2 GiB harían falta más de cien mil millones.',
          'Y corriente. Los inversores están unidos a la alimentación todo el tiempo, se lean o no.{drepper §2.1.1, p. 5}',
        ],
      },
      {
        titulo: 'La S y la D',
        parrafos: [
          'La S de SRAM es de *static*, porque el bit se queda quieto y no hay que repasarlo. La D de DRAM es de *dynamic*. En la [celda de uno](celda-de-uno) el bit se va yendo solo, y alguien tiene que volver a ponerlo una y otra vez.',
          'Mucha gente entiende que la estática lo conserva al apagar. De las dos, es [la primera que lo pierde](caso:sin-corriente).',
        ],
      },
    ],
  },

  anillo: {
    apartados: [
      {
        parrafos: [
          'Donde está el bit en la [celda de seis](celda-de-seis). Son dos inversores puestos en círculo, como los del [amplificador](amplificador).{drepper §2.1.1, p. 5} Cada uno saca lo contrario de lo que dice el otro. Si un lado está a 1,50 V, el otro está a cero, y cada uno mantiene al de enfrente donde está.',
        ],
      },
      {
        titulo: 'Solo dos maneras de estar',
        parrafos: [
          'Con el 1 a la izquierda o con el 1 a la derecha. En medio no puede quedarse, porque la diferencia más pequeña lo lleva hacia uno de los dos lados. El [condensador](condensador) puede estar a 1,50 V, a 1,00 o a 0,60, y necesita que alguien lo repase antes de que sea tarde.',
        ],
      },
      {
        titulo: 'Se corrige solo',
        parrafos: [
          'Supón que un poco de ruido baja un lado de 1,50 a 1,20 V. El inversor que lo tiene de entrada sigue viendo un 1 y mantiene su salida a cero. Esa salida es la entrada del otro, que por eso vuelve a subir el lado golpeado hasta 1,50. [En el condensador](caso:un-empujon) ese mismo empujón ya no se va, y el siguiente se le suma.',
        ],
      },
      {
        titulo: 'De dónde saca la fuerza',
        parrafos: [
          'De la alimentación, a la que está unido todo el tiempo.{drepper §2.1.1, p. 5} De ahí sale lo que repone cada golpe, y también lo que mueve la línea al leer. [Si se corta](caso:sin-corriente), los dos lados caen a cero. Cuando vuelve salen los dos iguales, y el anillo cae hacia uno cualquiera.',
        ],
      },
      {
        titulo: 'Cómo se le cambia el bit',
        parrafos: [
          'A la fuerza. Se ponen sus dos líneas con el valor nuevo, se abren [las puertas](accesos), y los circuitos de fuera pueden más que estos cuatro transistores.{drepper §2.1.1, p. 5} Es lo que le pasa al [amplificador](amplificador) de la otra columna [cuando le llega un 0](caso:escribir). Se comportan igual porque son el mismo circuito.',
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
          'El anillo tiene dos lados que siempre dicen lo contrario, y se sacan los dos. Antes de leer, sus dos líneas se dejan a la misma tensión, que en la lámina es la de arriba. [Al abrir](caso:leer-las-dos), el lado que está a cero tira de la suya hacia abajo, y la otra se queda como estaba.',
          'Con ver cuál de las dos baja ya se sabe el bit.{clase diapositiva 123} Cada línea se compara con su pareja, y no hace falta preparar una tensión intermedia, como en la otra columna.',
        ],
      },
      {
        titulo: 'Al abrirse no se pierde nada',
        parrafos: [
          'Quien tira de la línea es el anillo, con la fuerza de la alimentación, y el bit no se mueve de su sitio. Se puede leer mil veces seguidas sin que nadie tenga que reponerlo.',
        ],
      },
      {
        titulo: 'La cuenta final',
        parrafos: [
          'Ya se puede contestar a la pregunta de la lámina. Al quitar cinco transistores, dejarse elegir lo sigue haciendo el [transistor](transistor) que queda. Aguantar lo hace el [condensador](condensador), y como lo hace mal, hay que [repasarlo](caso:vaciarse) cada 64 ms. La fuerza la pone el [amplificador](amplificador), y es también él quien vuelve a escribir lo que se acaba de leer.',
          'A cambio, cada bit cuesta cien veces menos y tarda diez veces más en llegar.{cmu diapositiva 4} Las cachés existen para esconder esa espera, y en «Cachés de verdad» se mide cuánto se nota cuando no la esconden.',
        ],
      },
    ],
  },
};
