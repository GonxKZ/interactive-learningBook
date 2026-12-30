/**
 * Lo que se lee de cada pieza. El banco es el del capítulo, con mil filas por segundo y 576 millones en C₁, y de ahí
 * salen las cuentas: 2 304 000 hojas, diez filas nuevas para cada una y una vuelta de 6,4 horas.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  oneil: '16_pap_1996_oneil_cheng_gawlick_oneil_lsm_tree',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  memoria: {
    apartados: [
      {
        parrafos: [
          'Es la parte de atrás del dibujo, y todo lo que hay en ella se borra [si se va la luz](caso:se-va-la-luz). Al fondo está [C₀](memoria/c0), con las filas que han ido llegando y todavía no han pasado al disco. Más cerca, en la mesa, están las dos hojas que se juntan ahora, cada una al lado de su bloque.',
        ],
      },
      {
        titulo: 'Con medio megabyte se mezclan nueve gigabytes',
        parrafos: [
          'C₁ ocupa 9,2 GB, y para escribirlo entero otra vez no hace falta tener aquí más de dos bloques suyos, que son 512 KB. Basta con eso porque las filas están en orden. Si la [hoja que se lee](memoria/se-vacia/hoja) termina en la cuenta 50 283 059, las que vienen detrás son de esa cuenta o de otra mayor, y ninguna de sus filas tendrá que colarse entre las que ya se han escrito.',
          'Con las filas en desorden habría que mirar el disco entero solo para saber cuál va la primera.',
        ],
      },
      {
        titulo: 'Casi toda la memoria es para esperar',
        parrafos: [
          'Como el [cursor](cursor) pasa por cada cuenta una sola vez en cada vuelta, lo que esa cuenta pague mientras tanto tiene que guardarse en algún sitio, y por eso C₀ ocupa 184 MB y la mesa solo medio.',
        ],
      },
      {
        titulo: 'Un corte de luz no se lleva ningún pago',
        parrafos: [
          'Un pago que acaba de llegar está en dos sitios, en C₀ y en el [registro](disco/registro), que está en el disco. El corte borra el primero, y al volver se copia del segundo. Lo que sí se pierde es el trabajo de las hojas que estaban a medias, que hay que juntar otra vez.',
        ],
      },
    ],
  },

  'memoria/c0': {
    apartados: [
      {
        parrafos: [
          'Es un árbol que está entero en la memoria, ordenado por cuenta, y dentro de cada cuenta por hora. Cada fila que llega se mete en su sitio y se queda hasta que pasa el [cursor](cursor). Las bolitas del dibujo son esas filas, con las cuentas más bajas a la izquierda.',
        ],
      },
      {
        titulo: 'Dónde hay más filas esperando',
        parrafos: [
          'El cursor se lleva todo lo que encuentra, así que justo detrás de él no queda casi nada, y más a la izquierda, por donde pasó hace horas, vuelve a haber bastante. Donde más hay es a su derecha, porque por ahí hace una vuelta entera que no pasa. [Cuando llega al final](caso:fin-de-vuelta) se ve la cuesta completa, de un lado al otro.',
        ],
      },
      {
        titulo: 'Cuánta memoria hace falta',
        parrafos: [
          'Al llegar a una hoja de C₁, el cursor encuentra diez filas para ella, y al irse no deja ninguna. De media hay cinco por hoja, que en 2 304 000 hojas suman 11 520 000 filas, y a 16 bytes cada una son 184 MB. El artículo hace la cuenta como si hubiera las mismas por todas partes, y le sale más o menos el doble.{oneil §3.2, p. 13}',
        ],
      },
      {
        titulo: 'Cuánto espera una fila depende de su cuenta',
        parrafos: [
          'Parece que en C₀ tendría que estar lo último que ha llegado, y en C₁ lo demás. Pero mira lo que pasa cuando [Eva y Leo pagan a la vez](caso:dos-filas). La cuenta de Eva está un poco por delante del cursor, y su fila se va enseguida. La de Leo está un poco por detrás, y le toca esperar a que el cursor dé casi la vuelta entera. De media son 3,2 horas, la mitad de lo que dura una vuelta.',
        ],
      },
      {
        titulo: 'Para borrar también se mete algo',
        parrafos: [
          'Una [fila que ya está en el disco](caso:borrar) se borra sin ir a buscarla, metiendo en C₀ una marca con la misma clave, que espera al cursor como cualquier otra fila. Si alguien pregunta antes por la borrada se encuentra primero con la marca, porque las búsquedas empiezan siempre por C₀.{oneil §2.3, p. 8}',
        ],
      },
      {
        titulo: 'Qué cambia si es más pequeña',
        parrafos: [
          '[Con la quinta parte de memoria](caso:menos-memoria), C₀ se llena cinco veces antes, y el cursor tiene que dar cinco vueltas en el tiempo de una. Se ahorran 147 MB a cambio de cinco veces más viajes al disco, y con los precios de 1995 [compensaba](disco).',
        ],
      },
    ],
  },

  'memoria/c0/tramo': {
    apartados: [
      {
        parrafos: [
          'Son las filas de C₀ que caen entre la primera cuenta de la [hoja vieja](memoria/se-vacia/hoja) y la última. En cada ficha están las tres últimas cifras de la cuenta. La 020 sale dos veces, porque ha pagado dos veces desde que el cursor pasó por ella.',
        ],
      },
      {
        titulo: 'De dónde sale que sean diez',
        parrafos: [
          'En una hoja están los movimientos de unas 43 cuentas. El cursor tarda 6,4 horas en dar la vuelta, y en ese tiempo llegan 23 millones de filas para cien millones de cuentas, así que a cada una le tocan 0,23. A las 43 juntas les tocan diez. Es una media, y habrá hojas con siete y hojas con catorce.',
        ],
      },
      {
        titulo: 'Lo que paga cada una por el viaje',
        parrafos: [
          'Leer un bloque y escribir otro le lleva al disco 190 milisegundos,{oneil §3.1, p. 11} pero en ese viaje entran 640 filas nuevas, diez en cada una de las 64 hojas, y cada fila paga 0,3. En un árbol B va sola, y entre leer su página y escribir otra para hacerle sitio se gastan 32.',
          '[Con menos memoria](caso:menos-memoria) el viaje dura lo mismo y se reparte entre 128 filas, a 1,5 milisegundos cada una, que siguen siendo veinte veces menos que en el árbol B.',
        ],
      },
      {
        titulo: 'Salen de C₀ todas juntas',
        parrafos: [
          'Antes de empezar con una hoja se cierra este trozo de C₀, para que nadie lo lea ni meta nada en él hasta que esté copiado. Al acabar, [las diez se quitan de una vez](caso:un-paso), porque después de cada cambio hay que volver a equilibrar el árbol, y quitándolas una a una habría que hacerlo diez veces.{oneil §4.1, p. 24}',
        ],
      },
    ],
  },

  'memoria/se-vacia': {
    apartados: [
      {
        parrafos: [
          'Es un trozo de C₁ que se ha traído del disco de una vez, con 64 hojas seguidas. Ya se han gastado 25, otra está [en la mesa](memoria/se-vacia/hoja) y en el cajón quedan 38.',
        ],
      },
      {
        titulo: 'Un bloque dura poco más de medio segundo',
        parrafos: [
          'Con cada hoja se van diez filas de C₀, y como llegan mil por segundo hay que acabar una hoja cada diez milisegundos, de modo que las 64 duran 0,64 segundos. Traer el bloque siguiente cuesta 95 milisegundos, y escribir [el que se ha llenado](memoria/se-llena), otros tantos. Al disco le sobra tiempo.',
        ],
      },
      {
        titulo: 'Por qué no se traen bloques más grandes',
        parrafos: [
          'De esos 95 milisegundos, 80 se van en leer y el resto en colocar el brazo.{oneil §3.1, p. 11} Si cada bloque tuviera 128 hojas habría que colocarlo la mitad de veces, y aun así se ahorraría menos de un 8 %, porque lo que más tarda es leer, y eso no cambia. A cambio, cada viaje duraría casi el doble, y es lo que tendría que esperar [quien quisiera leer otra cosa](disco/por-mezclar) del mismo disco.',
        ],
      },
      {
        titulo: 'El original no se ha movido del disco',
        parrafos: [
          'Lo que hay en el cajón es una copia. El bloque sigue en su sitio, y tiene que seguir, porque si [se va la luz](caso:se-va-la-luz) habrá que leerlo otra vez. [En la vida de un bloque](caso:un-bloque) se ve cuándo deja de hacer falta.',
        ],
      },
    ],
  },

  'memoria/se-vacia/hoja': {
    apartados: [
      {
        parrafos: [
          'Tiene 250 filas de C₁ en orden, desde la cuenta acabada en 017 hasta la acabada en 059. Son los movimientos de los últimos veinte días, unos seis por cuenta, y están como los dejó el cursor en la vuelta anterior.',
        ],
      },
      {
        titulo: 'Cómo se juntan dos listas que ya están en orden',
        parrafos: [
          'Se compara la primera fila de esta hoja con la primera [de las que esperaban](memoria/c0/tramo), y la menor pasa a la [hoja nueva](memoria/se-llena/hoja). Se vuelve a comparar con la que venga detrás, y así hasta que no quede ninguna. Con 250 a un lado y diez al otro son 259 comparaciones como mucho.',
          'Cuando las dos son de la misma cuenta va antes la más antigua, y por eso en la hoja nueva los pagos recientes están detrás de los que ya había.',
        ],
      },
      {
        titulo: 'Por qué se cierra mientras se junta',
        parrafos: [
          'A mitad de camino, unas filas están ya en la hoja nueva y otras siguen solo en esta. Si alguien leyera una de las dos en ese momento le faltarían movimientos, y por eso [se cierran las dos](caso:buscar-en-la-hoja) y no se abren hasta que la vieja se ha gastado.{oneil §4.1, p. 23} Las otras 2 303 999 hojas de C₁ se pueden leer entre tanto.',
        ],
      },
      {
        titulo: 'La misma clave en los dos lados',
        parrafos: [
          'En la historia de un banco no hay dos filas con la misma clave, porque cada movimiento lleva su hora y nadie lo cambia. En una tabla de saldos sí puede haberlas. El saldo viejo de una cuenta estaría aquí y el nuevo en C₀, y a la hoja nueva pasaría solo el segundo. Si lo que hay en C₀ es una [marca de borrar](caso:borrar), no pasa ninguno de los dos.',
        ],
      },
    ],
  },

  'memoria/se-llena': {
    apartados: [
      {
        parrafos: [
          'Recibe las hojas nuevas según se van acabando. Ahora lleva 26, y cuando tenga 64 se escribirá en el disco de una vez.',
        ],
      },
      {
        titulo: 'De 25 hojas viejas han salido 26',
        parrafos: [
          'A cada hoja vieja se le añaden diez filas, y con las de 25 hojas se llena otra. Si no se quitara nada, C₁ crecería un 4 % en cada vuelta, pero el banco solo quiere los últimos veinte días, y la mezcla puede dejar fuera las filas más antiguas cuando pasa por ellas.{oneil §2.3, p. 8} En una vuelta llegan 23 millones y caducan otros tantos, así que C₁ se queda del mismo tamaño. En el dibujo no se ha quitado ninguna, y así se ve la hoja de más.',
        ],
      },
      {
        titulo: 'Qué se gana esperando a tener 64',
        parrafos: [
          'Si cada hoja se escribiera al acabarla serían cien viajes por segundo, y un disco de entonces daba para unos 40.{oneil ejemplo 1.1, p. 2} De 64 en 64 son tres cada dos segundos, y entre uno y otro el brazo puede atender a [quien pregunta](caso:buscar).',
        ],
      },
      {
        titulo: 'Lo que hay aquí no está a salvo',
        parrafos: [
          'Estas 26 hojas están solo en la memoria. Si [se va la luz](caso:se-va-la-luz) desaparecen, y para hacerlas de nuevo hacen falta las viejas, que siguen en el disco, y lo que se apuntó en el [registro](disco/registro). Cuando toca hacer [un punto de control](caso:guardar) no se espera a que el bloque se llene, y se escribe con las que lleve.',
        ],
      },
      {
        titulo: 'Una búsqueda también mira en la mesa',
        parrafos: [
          'Estas hojas no están todavía en el disco, y las que hay allí son las de antes. Por eso, cuando alguien busca una cuenta, primero se mira si su hoja está en la memoria, y si está [se lee de aquí](caso:buscar-en-la-hoja).{oneil §4.1, p. 22}',
        ],
      },
    ],
  },

  'memoria/se-llena/hoja': {
    apartados: [
      {
        parrafos: [
          'Es lo que sale de juntar la [hoja vieja](memoria/se-vacia/hoja) con [lo que esperaba en C₀](memoria/c0/tramo). Las casillas de cobre son las diez filas nuevas, cada una detrás de las que ya tenía su cuenta.',
        ],
      },
      {
        titulo: 'Las que no caben empiezan la hoja siguiente',
        parrafos: [
          'Había 260 filas y en una hoja entran 250. Las diez últimas, todas de la cuenta acabada en 059, abrirán la que viene. A la siguiente vieja le pasará lo mismo con veinte, y por eso las hojas nuevas no empiezan en las mismas cuentas que las viejas.',
        ],
      },
      {
        titulo: 'No se deja sitio para nadie',
        parrafos: [
          'En un árbol B cada página guarda un hueco para las filas que vendrán, y el artículo cuenta con que estén llenas al 70 %, con unas 180 cada una.{oneil ejemplo 3.3, p. 19} A esta hoja no le va a llegar ninguna, porque las que vengan esperarán en C₀, y cuando vuelva el cursor se hará otra hoja. Con 180 por hoja harían falta 3,2 millones, y con 250 son 2,3.',
        ],
      },
      {
        titulo: 'Para meter diez filas se copian 240',
        parrafos: [
          'Las otras 240 ya estaban bien donde estaban, pero en el disco no se puede abrir un hueco entre dos filas sin escribir la página entera, y además esta va a otro sitio. [Con la quinta parte de memoria](caso:menos-memoria) se copian 248 para meter dos. Es mucho copiar, y aun así sale barato, porque se escriben 64 hojas seguidas y el brazo se coloca una vez.',
        ],
      },
    ],
  },

  cursor: {
    apartados: [
      {
        parrafos: [
          'Es una clave, la última que ha pasado a una hoja nueva. En el dibujo lo cruza todo de atrás adelante, porque la mezcla va por la misma cuenta en C₀, en la mesa y en el disco.',
        ],
      },
      {
        titulo: 'Qué hay a cada lado',
        parrafos: [
          'A su izquierda C₁ está recién escrito, y en C₀ solo queda lo que ha llegado desde que pasó. A su derecha C₁ sigue como lo dejó la vuelta anterior, y lo que le falta está en C₀. Con los dos árboles se tienen siempre todas las filas, esté el cursor donde esté.',
          'En C₁ hay también unas páginas por encima de las hojas, que dicen dónde está cada una, y en ellas el cursor tiene su sitio igual que aquí.{oneil §2.1, p. 6}',
        ],
      },
      {
        titulo: 'Por qué no se mezcla todo de una vez',
        parrafos: [
          'Escribir C₁ de nuevo son 72 000 viajes de 95 milisegundos, casi dos horas de disco. Si se esperara a que C₀ estuviera llena para hacerlo de un tirón, en esas dos horas llegarían 6,8 millones de filas más y no habría dónde ponerlas. Yendo poco a poco, cada vez que llegan diez se van otras diez.',
        ],
      },
      {
        titulo: 'Avanza cuando llegan filas',
        parrafos: [
          'Se mueve porque C₀ ha llegado a su tope y hay que hacer sitio.{oneil §2, p. 4} Con mil filas por segundo recorre una hoja cada diez milisegundos, y las 2 304 000 en 6,4 horas. Si de madrugada no paga nadie se queda quieto, y las filas que estaban esperando pasan la noche en la memoria.',
        ],
      },
      {
        titulo: 'Después de la última cuenta viene la primera',
        parrafos: [
          '[Al llegar al final](caso:fin-de-vuelta) salta al principio y empieza otra vez. No hay ningún momento en que C₁ esté al día, porque cuando se escribe su última hoja la primera lleva 6,4 horas sin cambiar.',
        ],
      },
    ],
  },

  disco: {
    apartados: [
      {
        parrafos: [
          'Aquí está C₁, con las cuentas en orden de izquierda a derecha. En la fila de detrás está lo que escribió la vuelta anterior, y en la de delante, lo que lleva escrito esta. Hay sitio para 24 bloques, y el índice del banco tendría 36 000.',
        ],
      },
      {
        titulo: 'Al principio no hay nada',
        parrafos: [
          'C₁ nace cuando C₀ se llena por primera vez. Sus primeras filas se empaquetan en una hoja, las siguientes en otra, y al tener 64 se escribe el primer bloque. En esa primera vuelta no hay hojas viejas que leer.{oneil §2.1, p. 6}',
        ],
      },
      {
        titulo: 'La mezcla no llega a ocupar un disco',
        parrafos: [
          'Cada 0,64 segundos hay que leer un bloque y escribir otro, y se tarda 0,19. A un solo disco le quedaría libre el 70 % del tiempo. Con un árbol B, las mismas filas daban trabajo a cincuenta.',
        ],
      },
      {
        titulo: 'Los brazos venían con los discos',
        parrafos: [
          'Para guardar 9,2 GB hacían falta diez discos de los de 1995, y con ellos venían diez brazos. Como la mezcla no llega a ocupar uno y los demás están casi parados, conviene [poner menos memoria](caso:menos-memoria) y que trabajen más. En el artículo bajan C₀ hasta 20 MB, con los discos ocupados del todo, y el índice sale por 11 400 dólares, cuando con un árbol B costaba 56 400.{oneil ejemplo 3.3, pp. 19-20}',
        ],
      },
      {
        titulo: 'Lo que hay además de C₁',
        parrafos: [
          'Más cerca de ti están el [registro](disco/registro) y el último [punto de control](disco/punto-de-control). Un día normal no los lee nadie, y hacen falta [después de un corte](caso:se-va-la-luz).',
        ],
      },
    ],
  },

  'disco/recien-escritos': {
    apartados: [
      {
        parrafos: [
          'Son los bloques que se han escrito en esta vuelta. Llevan las filas que ya había en C₁ y las que esperaban en C₀, que son las rayas de cobre.',
        ],
      },
      {
        titulo: 'Cómo se encuentran si han cambiado de sitio',
        parrafos: [
          'Encima de las hojas hay otras páginas que dicen dónde está cada una. En una de ellas caben unas 200 direcciones,{oneil ejemplo 3.3, p. 19} así que para 2 304 000 hojas hacen falta 11 520 páginas, que son 47 MB y pueden estar en la memoria. Según se van haciendo las hojas nuevas se cambian ahí sus direcciones, y desde ese momento las búsquedas van a ellas.{oneil §2, p. 5}',
        ],
      },
      {
        titulo: 'No se tocan hasta la vuelta siguiente',
        parrafos: [
          'Cuando Leo paga, su cuenta ya está en uno de estos bloques, y el bloque se queda como está. [La fila de Leo espera en C₀](caso:dos-filas) a que el cursor vuelva a pasar, y entonces irá a un bloque nuevo, en otro sitio.',
        ],
      },
      {
        titulo: 'Qué se perdería al escribir encima de los viejos',
        parrafos: [
          'Escribir uno lleva 95 milisegundos, y la luz se puede ir en cualquiera de ellos. Supón que [se va a la mitad](caso:encima-de-lo-viejo), con 32 hojas nuevas escritas sobre 32 viejas. En las nuevas hay 8000 filas, pero 308 han venido de C₀, así que viejas solo hay 7692, y en ese sitio había 8000. Las 308 que faltan iban en la hoja siguiente, que no llegó a escribirse.',
          'Tampoco están ya en el registro, porque llevaban días en C₁ y sus apuntes se habían tirado. Cuando se escribe en otro sitio, el bloque que se queda a medias se da por perdido y se hace otra vez con el viejo, que sigue entero.',
        ],
      },
      {
        titulo: 'Los dos últimos no cuentan todavía',
        parrafos: [
          'El último [punto de control](disco/punto-de-control) se hizo cuando el cursor iba dos bloques más atrás, así que si la luz se fuera ahora se volvería a ese momento, y esos dos bloques [se harían de nuevo](caso:se-va-la-luz) aunque estén bien escritos.',
        ],
      },
    ],
  },

  'disco/por-mezclar': {
    apartados: [
      {
        parrafos: [
          'Son los bloques a los que el cursor no ha llegado. Los escribió la vuelta anterior, y al último le quedan todavía 3,2 horas de espera.',
        ],
      },
      {
        titulo: 'Les faltan los pagos de las últimas horas',
        parrafos: [
          'Aunque estas hojas son de la vuelta anterior siguen valiendo, porque todo lo que ha llegado después para ellas está en C₀. Cuando [Ada pide sus movimientos](caso:buscar) se mira en los dos sitios, y como los más recientes salen de la memoria y los demás de aquí, no falta ninguno.',
        ],
      },
      {
        titulo: 'La mezcla lee 64 hojas y Ada, una',
        parrafos: [
          'Los movimientos de Ada son media docena y están juntos, casi siempre en la misma hoja. Leerla sola son 16 milisegundos. Con el bloque entero serían 95, y habría que hacer sitio en la memoria a 63 hojas que nadie ha pedido.{oneil §2.1, p. 6}',
        ],
      },
      {
        titulo: 'Cuando coinciden en el mismo brazo',
        parrafos: [
          'Si Ada pregunta justo cuando la mezcla empieza a leer un bloque de ese disco, le toca esperar a que acabe. Son 95 milisegundos, que casi no se notan, y es una de las razones para que [los bloques no sean mucho más grandes](memoria/se-vacia).',
        ],
      },
    ],
  },

  'disco/viejos': {
    apartados: [
      {
        parrafos: [
          'Todo lo que tenían está ya en los bloques nuevos, y aun así no se tiran enseguida. En el dibujo quedan dos, y a su izquierda se ven los sitios que han dejado libres los otros diez.',
        ],
      },
      {
        titulo: 'Para qué se guardan un rato',
        parrafos: [
          'Después de [un corte de luz](caso:se-va-la-luz), la memoria vuelve a como estaba en el último [punto de control](disco/punto-de-control), con el cursor dos bloques más atrás, y lo primero que hay que leer desde ahí son estos dos. En cuanto [se hace otro punto](caso:guardar) ya no los necesita nadie.',
        ],
      },
      {
        titulo: 'No hace falta el doble de disco',
        parrafos: [
          'El dibujo tiene una fila para lo viejo y otra para lo nuevo, y así se ven las dos a la vez. En un disco, lo nuevo va cayendo en los huecos que lo viejo dejó unos minutos antes. Con un punto de control cada cinco minutos y un bloque cada 0,64 segundos, llegan a esperar 469, que son 123 MB en un índice de 9,2 GB. Cuáles están libres se apunta en una tabla de la memoria.{oneil §2.1, p. 7}',
        ],
      },
      {
        titulo: 'Una fila borrada sigue aquí un tiempo',
        parrafos: [
          '[Al borrar una fila](caso:borrar) deja de salir en las búsquedas mucho antes de desaparecer. En su bloque viejo está entera, y lo estará hasta que se escriba otro en ese sitio. El índice ya no la enseña, pero quien se llevara el disco podría leerla.',
        ],
      },
    ],
  },

  'disco/registro': {
    apartados: [
      {
        parrafos: [
          'Es un archivo al que solo se le añade por el final. Cada fila se apunta aquí antes de entrar en [C₀](memoria/c0), y van en el orden en que han llegado, sean de la cuenta que sean.',
        ],
      },
      {
        titulo: 'Lo tiene todo y no sirve para buscar',
        parrafos: [
          'Los movimientos de Ada están repartidos entre los de todo el mundo, y para dar con ellos habría que leerlo entero. A 50 bytes por fila,{oneil ejemplo 1.1, p. 2} el de veinte días ocupa 28,8 GB, y leerlo de corrido son casi tres horas. Con el índice, la hoja de Ada se lee en 16 milisegundos.',
        ],
      },
      {
        titulo: 'Dos filas que aquí están juntas y en los árboles no',
        parrafos: [
          'Las de [Eva y Leo](caso:dos-filas) llegan una detrás de otra. La de Eva está en C₁ al cabo de un segundo, y la de Leo pasa seis horas en la memoria. Si en ese tiempo [se va la luz](caso:se-va-la-luz), la de Leo se saca de aquí, o de la copia del [punto de control](disco/punto-de-control) si se ha hecho alguno entre medias.',
        ],
      },
      {
        titulo: 'Desde dónde se lee',
        parrafos: [
          'La señal que lo cruza está donde acababa cuando se hizo el último punto de control. Lo de su izquierda está ya en esa copia o en C₁, y se puede tirar. Lo de su derecha es lo que habría que leer después de un corte. Con un punto cada cinco minutos son 300 000 filas como mucho, 15 MB, que se leen en unos cinco segundos.',
        ],
      },
      {
        titulo: 'El mismo apunte vale para la tabla y para el índice',
        parrafos: [
          'El banco ya apuntaba cada movimiento para no perderlo, y en ese apunte están la cuenta y la hora, que es todo lo que hace falta para rehacer lo que había en C₀. Por eso el índice no tiene un registro suyo.{oneil §4.2, p. 24}',
        ],
      },
    ],
  },

  'disco/punto-de-control': {
    apartados: [
      {
        parrafos: [
          'Es una copia de [C₀](memoria/c0) tal como estaba en un momento, con una nota para poder seguir desde ahí. La del dibujo se hizo hace dos bloques, y por eso la raya que marca el cursor está un poco más a la izquierda que el de arriba.',
        ],
      },
      {
        titulo: 'Qué dice la nota',
        parrafos: [
          'Dice cuál era la última fila del [registro](disco/registro) que había entrado en C₀, por qué cuenta iba el [cursor](cursor), dónde estaba la raíz de C₁ y qué sitios del disco quedaban libres.{oneil §4.2, p. 24} De la raíz se baja a todas las hojas que había entonces, y ninguna se ha pisado, porque lo que se ha escrito después está en sitios que entonces estaban libres.',
        ],
      },
      {
        titulo: 'Mientras se copia no entra nadie',
        parrafos: [
          '[Se empieza](caso:guardar) cuando están acabadas las dos hojas de la mesa, y desde ese momento no entra ninguna fila en C₀, porque unas saldrían en la copia y otras no, y después no se sabría por qué apunte continuar. La copia son 703 bloques, que tardan 67 segundos en un disco, o siete si se reparten entre diez. Al terminar vuelven a entrar filas, y la mezcla sigue en cuanto se escriben los dos bloques de la mesa y la nota.',
        ],
      },
      {
        titulo: 'Cada cuánto conviene hacerlo',
        parrafos: [
          'Si se hace cada cinco minutos, copiar C₀ ocupa a un disco el 22 % del tiempo. Si se hace cada hora no llega al 2 %, pero después de [un corte](caso:se-va-la-luz) hay que repetir una hora de mezcla. Los autores contaban con hacerlos lo bastante a menudo como para que recuperarse fuera cosa de unos minutos.{oneil §4.2, p. 25}',
        ],
      },
      {
        titulo: 'No vale como copia de seguridad',
        parrafos: [
          'Tiene solo lo que estaba en la memoria, y sin C₁ no sirve de nada. Una copia de seguridad es para cuando se rompe el disco, y tiene que estar en otro.',
        ],
      },
    ],
  },
};
