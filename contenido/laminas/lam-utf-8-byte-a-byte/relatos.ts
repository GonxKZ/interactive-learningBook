/**
 * Lo que se lee de cada pieza de la lámina. Los números se pueden rehacer con lápiz y papel, y los que salen de un
 * programa están comprobados en `pruebas/editorial/utf-8-byte-a-byte.prueba.ts`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  rfc: 'yergeau-2003-rfc3629-utf8',
  pike: 'pike-2003-utf8-history',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  caracter: {
    apartados: [
      {
        parrafos: [
          'En la mesa hay una «ñ», pero podría haber [una «A»](caso:una-a), una cifra, un espacio en blanco o [una cara](caso:una-cara), porque para un texto todo eso son caracteres, las cosas sueltas que alguien ha ido escribiendo.',
          'La memoria no sabe guardar letras. Guarda bytes, que son números de 0 a 255, así que para meter una letra en ella hay que haberse puesto de acuerdo antes en dos cosas. Una es qué número le toca a cada letra, y eso es el [punto de código](punto). La otra es con qué bytes se escribe ese número cuando no cabe en uno, y de eso va todo lo demás que hay en la mesa. A la manera de hacerlo que se ve aquí se la llama UTF-8.',
        ],
      },
      {
        titulo: 'El dibujo no se guarda',
        parrafos: [
          'En el archivo no hay nada que diga que la «ñ» lleva una raya encima. El programa que te la enseña lee su número y le pide el dibujo al tipo de letra que tengas puesto, y si ese tipo de letra no lo trae suele salir un cuadro vacío, aunque los bytes estén perfectamente.',
        ],
      },
      {
        titulo: 'Dos «é» que se ven iguales',
        parrafos: [
          'Una «é» [se puede escribir de dos maneras](caso:dos-es), con un solo punto de código o con dos, que son una «e» corriente y detrás un acento que se dibuja encima de ella. En la pantalla no hay forma de distinguirlas, pero un programa que busque una comparando bytes se dejará la otra.{rfc §10, p. 10}',
        ],
      },
      {
        titulo: 'Cuando los bytes no son de ninguna letra',
        parrafos: [
          'Puede ser que [se haya perdido el final](caso:falta-el-ultimo) de un carácter, o que el archivo [estuviera escrito de otra manera](caso:anio-en-latin-1) y quien lo abre no lo sepa. En el sitio que no se ha podido leer se pone «�». Ese signo también es un carácter y tiene su número, U+FFFD, de modo que si guardas el archivo después de verlo se queda ahí para siempre y lo que hubiera antes se pierde.',
        ],
      },
    ],
  },

  punto: {
    apartados: [
      {
        parrafos: [
          'Unicode es una lista de [caracteres](caracter) numerados, y el punto de código es el número que le ha tocado a cada uno. El de la «ñ» es el 241. Se escribe con `U+` delante y en hexadecimal, y por eso en el papel pone U+00F1.',
          'Antes había muchas listas. Casi todas empezaban igual, con ASCII, que son 128 números para las letras del inglés, las cifras y los signos corrientes. La «ñ» no está entre ellos. Como en un byte quedaba sitio del 128 al 255, en cada país se llenó esa parte con lo que hacía falta allí, y el mismo 233 era una «é» en Latin-1, que es la lista de Europa occidental, una «й» en la que llevaba Windows para el ruso y una «ι» en la del griego. El archivo no decía con cuál se había escrito.',
          'Unicode conserva los 128 números de ASCII y a cada una de las demás letras le da uno que no repite ninguna, así que el 233 es una «é» en todas partes y las otras dos tienen los suyos, el 1081 y el 953.',
        ],
      },
      {
        titulo: 'No dice cuánto ocupa',
        parrafos: [
          'El 65 de la «A» [cabe en un byte](caso:una-a) y el 128 512 de la cara [necesita cuatro](caso:una-cara), pero eso se decide después, [mirando lo grande que es](tamano).',
          'Quien lee U+00F1 y se va al archivo a buscar los bytes `00 f1` no los encuentra, porque en UTF-8 lo que hay es `c3 b1`. El `f1` no aparece por ningún lado, porque sus cifras se han repartido entre los dos.',
        ],
      },
      {
        titulo: 'Hasta dónde llega la lista',
        parrafos: [
          'Va de U+0000 a U+10FFFF, que son 1 114 112 números, la mayoría sin repartir todavía.',
          'En medio hay 2048 que nunca serán de nadie, de U+D800 a U+DFFF, porque UTF-16, que es otra manera de guardar la misma lista, los usa por parejas para escribir los números que no le caben en dos bytes. En UTF-8 habría sitio para ellos, y aun así [están prohibidos](caso:caben-y-no-valen).{rfc §3, p. 5}',
        ],
      },
    ],
  },

  tamano: {
    apartados: [
      {
        parrafos: [
          'Con el [número](punto) en la mano, esta tabla dice cuántos bytes le tocan. Se lee de arriba abajo y vale la primera fila en la que quepa. El 241 pasa de U+007F, que es 127, y no llega a U+07FF, que es 2047, así que a la «ñ» [le tocan dos](caso:una-enie).{rfc §3, p. 4}',
          'Un byte llega hasta el 255, y aun así el 241 no cabe en uno, porque de los ocho bits hay que gastar alguno en [una marca](marca-de-cuantos) que diga si va solo o con otros. El que va solo gasta uno y le quedan siete para el número, que llegan hasta el 127. A esos bits que quedan libres los llamamos huecos. Un byte tiene siete, dos tienen once, tres tienen dieciséis y cuatro, veintiuno.',
        ],
      },
      {
        titulo: 'Por qué no cuatro para todos',
        parrafos: [
          'Sería más fácil, porque en cuatro bytes caben más de cuatro mil millones de números y no habría que mirar ninguna tabla. Pero un texto en inglés de 3000 letras, que en ASCII son 3000 bytes, pasaría a ocupar 12 000, y nueve mil de ellos serían ceros.',
          'Con la tabla cada letra ocupa según su número. En «El niño pequeño», que son quince caracteres contando los dos espacios, trece van en un byte y las dos eñes en dos cada una, y salen 17.',
        ],
      },
      {
        titulo: 'Dónde se cambia de fila',
        parrafos: [
          '[El último que cabe](caso:el-ultimo-que-cabe) en uno, en dos y en tres bytes es el que tiene unos en todos los huecos. Con siete huecos salen 128 números, del 0 al 127. Con once son 2048, con dieciséis son 65 536 y con veintiuno, 2 097 152. Como Unicode se queda en 1 114 112, a la última fila le sobra casi la mitad.',
        ],
      },
      {
        titulo: 'Siempre la más corta',
        parrafos: [
          'El punto, «.», es el 46 y cabe en un byte, pero poniéndole ceros delante también se podría meter en dos. Habría entonces dos maneras de escribir lo mismo, y un programa que buscara puntos mirando si hay un `2e` se dejaría la larga, en la que ese byte no está. Por eso [está prohibida](caso:demasiado-largo).{rfc §10, p. 10}',
          'La propuesta que había antes de UTF-8 lo evitaba de otra forma. En la fila de dos bytes, tener ceros en todos los huecos quería decir 128, que es el primero que no cabía en uno, y así ningún número se podía escribir de dos maneras. Ken Thompson, que pensó este reparto en 1992, prefirió prohibir algunas formas antes que tener que sumar una cantidad distinta en cada fila.{pike archivo de Thompson del 2 de septiembre de 1992, notas del final, 1}',
        ],
      },
    ],
  },

  bits: {
    apartados: [
      {
        parrafos: [
          'Para repartir el [número](punto) entre varios bytes hay que verlo en binario, que además es como lo tiene el ordenador. 241 son 128 + 64 + 32 + 16 + 1, y con ocho cifras se escribe `11110001`.',
          'La tira tiene tantos sitios como huecos hay en los bytes que [le han tocado](tamano), que para la «ñ» son once. Las cifras se ponen pegadas a la derecha, lo que falta por la izquierda se llena con [ceros](ceros-de-delante), y después se parte en trozos para que cada byte se lleve el suyo.',
        ],
      },
      {
        titulo: 'De dónde salen once',
        parrafos: [
          'Dos bytes son dieciséis bits, pero tres del primero y dos del segundo se gastan en marcas que dicen qué clase de byte es cada uno, y para el número quedan 5 + 6. Haciendo la misma cuenta, con tres bytes quedan 4 + 6 + 6, que son 16, y con cuatro, 3 + 6 + 6 + 6, que son 21. El que va solo tiene una marca de un bit, y le quedan 7.{rfc §3, p. 4}',
        ],
      },
      {
        titulo: 'Al leer se va llenando',
        parrafos: [
          'Quien lee [empieza con la tira vacía](caso:de-vuelta) y pone los bits según van llegando los bytes. Cada vez que añade seis cifras por la derecha, lo que ya tenía pasa a valer 64 veces más. En el «€» llegan primero `0010`, que son 2. Luego llegan `000010`, que son otros 2, y 2 × 64 + 2 son 130. Con los últimos, `101100`, que son 44, sale 130 × 64 + 44, y eso es 8364, el número del euro.',
          'Si [el último byte no llega](caso:falta-el-ultimo), la tira se queda con diez cifras de dieciséis, y como hay 64 números que empiezan por esas diez, no hay manera de saber cuál era.',
        ],
      },
    ],
  },

  'ceros-de-delante': {
    apartados: [
      {
        parrafos: [
          'La «ñ» tiene ocho cifras en binario y en sus dos bytes hay once huecos, así que sobran tres. En los que sobran se ponen ceros, y van a la izquierda de la [tira](bits) porque ahí no cambian lo que vale el número. 007 es 7, y `00011110001` sigue siendo 241.',
          'A la derecha sí lo cambiarían. En binario, cada cero que se pone por ese lado dobla el número, y `11110001000` son 1928, que es una letra del alfabeto de las Maldivas.',
        ],
      },
      {
        titulo: 'Unas veces hacen falta y otras no',
        parrafos: [
          'La cuenta son los huecos menos las cifras. El «€» lleva dos, porque tiene catorce cifras y dieciséis huecos, y la cara, con diecisiete y veintiuno, [lleva cuatro](caso:una-cara). A la «A» le salen siete y siete, y [no lleva ninguno](caso:una-a).',
        ],
      },
      {
        titulo: 'Con cinco, el carácter es demasiado largo',
        parrafos: [
          'Cinco son los que lleva [el punto metido en dos bytes](caso:demasiado-largo), y ocupan enteros los huecos del primero, que se queda sin nada del número.',
          'En dos bytes puede haber tres como mucho, porque con cuatro las cifras de verdad serían siete, y siete caben en un byte. Por eso `c0` y `c1`, que son los que tendría delante un carácter de dos bytes que cabía en uno, no salen nunca en un texto bien escrito.{rfc §1, p. 3}',
        ],
      },
    ],
  },

  'grupo-de-seis': {
    apartados: [
      {
        parrafos: [
          'Los bytes que van detrás del primero tienen ocho bits y gastan dos en [su marca](marca-de-seguir), así que el número se corta en trozos de seis, que es lo que le cabe a [cada uno](byte-que-sigue). En la «ñ» solo sale un trozo, `110001`, que vale 49.',
        ],
      },
      {
        titulo: 'Por qué se cuenta desde la derecha',
        parrafos: [
          'Al partir un número en trozos iguales puede quedar uno más corto, y ese se deja a la izquierda. Es lo que haces con los miles, que en 1 234 567 las cifras van de tres en tres y el 1 se queda solo delante. Aquí [el trozo que sobra](los-de-arriba) va al primer byte, que es el que menos sitio tiene.',
        ],
      },
      {
        titulo: 'Las dos cuentas que lo separan',
        parrafos: [
          'Un programa escribe `241 & 0x3f` para quedarse con los bits que tienen un uno en `0x3f`, y como `0x3f` es `111111`, le salen los seis de la derecha, que valen 49. Con `241 >> 6` quita esos seis y deja lo demás, que es 3. Viene a ser una división, porque 241 entre 64 son 3 y sobran 49.',
          'Con caracteres más largos se repite con lo que queda. En el «€» salen dos grupos y en la cara, [tres](caso:una-cara).',
        ],
      },
    ],
  },

  'los-de-arriba': {
    apartados: [
      {
        parrafos: [
          'Al separar los [grupos de seis](grupo-de-seis) queda algo a la izquierda, y eso es lo que va al [primer byte](primer-byte). En la «ñ» son cinco bits, `00011`, pero tres son los [ceros que se han puesto](ceros-de-delante), y del número solo vienen los dos unos.',
          'Son pocos y son los que más pesan. `00011` es 3, y como detrás lleva seis cifras hay que multiplicarlo por 64. Salen 192, que con los 49 del otro grupo son los 241.',
        ],
      },
      {
        titulo: 'Un primer byte sin nada del número',
        parrafos: [
          'A la cara le sobran tres bits y son `000`, así que [su primer byte](caso:una-cara), `f0`, solo dice que son cuatro. El número entero está en los otros tres.',
        ],
      },
      {
        titulo: 'De dónde sale tanta «Ã»',
        parrafos: [
          'Hay 64 caracteres que empiezan por `00011`, del 192 al 255. Entre ellos están todas las letras con acento del español, la «ñ» y casi todas las del francés y el alemán, y todas llevan un `c3` delante. Como en Latin-1 el `c3` es una «Ã», un texto en español que se abre [con la tabla equivocada](caso:enie-en-latin-1) sale lleno de ellas.',
          'Si nadie lo guarda así, basta con abrirlo otra vez con la buena. Si alguien lo guarda, cada eñe pasa a ocupar cuatro bytes, y aun entonces se puede deshacer, porque los dos que había siguen ahí, uno en cada letra equivocada. Con «�» no hay manera, porque se pone el mismo signo por todos los bytes que no se han podido leer y ya no se sabe cuál había.',
        ],
      },
    ],
  },

  'primer-byte': {
    apartados: [
      {
        parrafos: [
          'En un archivo los bytes van [uno detrás de otro](caso:una-enie) y nada los separa, así que alguno tiene que decir cuántos son de la misma letra. Lo dice el que va delante. El de la «ñ» es `c3`, que empieza por [su marca](marca-de-cuantos) y en lo que le sobra lleva [los bits de arriba](los-de-arriba). Quien lee lo mira, sabe cuántos tiene que juntar y sabe también dónde empieza el carácter siguiente.',
        ],
      },
      {
        titulo: 'Lo que dice cada valor',
        parrafos: [
          'Por debajo de `80` el carácter acaba ahí y es uno de los de ASCII. De `c2` a `df` son dos bytes, de `e0` a `ef` son tres y de `f0` a `f4`, cuatro.{rfc §4, p. 5} De `80` a `bf` están los que van detrás, y ahí no empieza nada.',
          'Quedan trece que no salen nunca, `c0`, `c1` y del `f5` al `ff`, porque con los dos primeros solo se podría [alargar un carácter](caso:demasiado-largo) que cabe en un byte, y con los demás se pasaría [del último número](caso:caben-y-no-valen) de Unicode.{rfc §1, p. 3}',
        ],
      },
      {
        titulo: 'Si se pierde, se va un carácter y ninguno más',
        parrafos: [
          'Los de detrás no sirven solos, porque les falta la parte que más pesa y no se sabe cuántos eran. Quien lee [pone «�» en el sitio de cada uno](caso:partida-en-dos) hasta que llega al siguiente principio, y de ahí en adelante todo se lee bien.',
        ],
      },
      {
        titulo: 'Uno que promete tres bytes y no los trae',
        parrafos: [
          'En Latin-1 la «ñ» es un solo byte, `f1`. Quien lee ese archivo como si fuera UTF-8 ve el [principio de un carácter de cuatro](caso:anio-en-latin-1) y se queda esperando tres bytes que nadie escribió.',
        ],
      },
    ],
  },

  'marca-de-cuantos': {
    apartados: [
      {
        parrafos: [
          'El [primer byte](primer-byte) empieza con un uno por cada byte del carácter y un cero para terminar. La marca de la «ñ» es `110`, la del «€» es `1110` y la de la cara, `11110`. Quien guarda la pone según [la fila que haya tocado](tamano), y quien lee cuenta los unos [hasta el primer cero](caso:de-vuelta).',
        ],
      },
      {
        titulo: 'Para qué está el cero',
        parrafos: [
          'Sin él no se sabría dónde acaba la cuenta. La marca de la «ñ» sería `11` y detrás iría el número, y si el número empezara por uno se leerían tres unos seguidos y ese carácter parecería de tres bytes.',
        ],
      },
      {
        titulo: 'El que va solo se salta la regla',
        parrafos: [
          'Siguiendo la cuenta tendría que llevar `10`, pero esa es la marca de [los que van detrás](marca-de-seguir), así que a los que van solos les quedó un `0`. Con eso los 128 caracteres de ASCII [ocupan el mismo byte que ya ocupaban](caso:una-a), y un archivo en ASCII ya está en UTF-8 sin que nadie lo haya convertido.{rfc §1, p. 2}',
        ],
      },
      {
        titulo: 'Hubo marcas de cinco y de seis',
        parrafos: [
          'Con ellas se llegaba a números de 26 y de 31 bits, y la primera versión las tenía.{pike correo de Ken Thompson del 8 de septiembre de 1992} En 2003 la norma se quedó en cuatro, porque la lista de Unicode acaba antes. Avisa también de lo que puede pasar con los caracteres de antes, y es que un programa que ha apartado sitio para cuatro bytes y recibe seis escribe los dos que sobran encima de otra cosa.{rfc §10, p. 10}',
        ],
      },
    ],
  },

  'hueco-de-arriba': {
    apartados: [
      {
        parrafos: [
          'Detrás de [la marca](marca-de-cuantos), al [primer byte](primer-byte) de la «ñ» le quedan cinco bits libres, y ahí van [los de arriba](los-de-arriba), `00011`. Cuanto más largo es el carácter, más crece la marca y menos sitio queda. Son cuatro bits en los de tres bytes y tres en los de cuatro. El que va solo gasta uno en la marca y se queda con siete.',
        ],
      },
      {
        titulo: 'Dejarlo vacío habría salido caro',
        parrafos: [
          'Se podía haber puesto el número entero en los de detrás y usar este byte solo para contar. Pero entonces en dos bytes cabrían seis bits en lugar de once, y la «ñ», que necesita ocho, tendría que ocupar tres.',
        ],
      },
      {
        titulo: 'Ordenar los bytes es ordenar los números',
        parrafos: [
          'Como aquí van los bits que más pesan, al comparar dos textos byte a byte quedan en el mismo orden que sus números. «ñ» es `c3 b1` y «€» es `e2 82 ac`, y `c3` es menor que `e2` igual que 241 es menor que 8364. Entre dos caracteres que ocupan distinto va detrás el largo, porque su marca tiene más unos.{rfc §1, p. 3}',
          'Eso sí, no es el orden del diccionario. La «z» es el 122, y la «ñ» le queda detrás.',
        ],
      },
    ],
  },

  'byte-que-sigue': {
    apartados: [
      {
        parrafos: [
          'Lo que no cabe en el [primero](primer-byte) va en los de detrás, y cada uno lleva [una marca](marca-de-seguir) de dos bits y [seis bits del número](hueco-de-seis). La «ñ» tiene uno, `b1`. La «A» se arregla sin ninguno, el «€» lleva dos y la cara, tres, que es lo más que puede haber.',
        ],
      },
      {
        titulo: 'Una letra partida entre dos lecturas',
        parrafos: [
          'Cuando falta uno, quien lee [se queda esperando](caso:falta-el-ultimo), y si el archivo se ha acabado pone «�» en lugar de lo que tenía.',
          'Muchas veces no se ha perdido nada, y es que todavía no ha llegado. Un programa que lee un archivo de 4096 en 4096 bytes no sabe por dónde corta, y puede [partir una «ñ»](caso:partida-en-dos), con el `c3` al final de un trozo y el `b1` al principio del siguiente. Tiene que guardar lo que le sobra y juntarlo con lo que venga. Si no lo hace se rompe una letra de vez en cuando, y como solo pasa en textos largos, es fácil no verlo al probarlo con uno corto.',
        ],
      },
      {
        titulo: 'Una «o» donde tocaba otra cosa',
        parrafos: [
          'Al leer como UTF-8 [un «año» escrito en Latin-1](caso:anio-en-latin-1), detrás de `f1`, que promete tres bytes más, viene un `6f`, que es una «o» y no empieza por `10`. El carácter que estaba a medias se da por perdido, pero la «o» se lee bien, porque se vuelve a empezar en ella.',
        ],
      },
      {
        titulo: 'Un carácter correcto que nadie ha escrito',
        parrafos: [
          'Se pueden perder varios bytes seguidos y que [los de los lados casen](caso:se-pierden-tres), y en UTF-8 no hay nada con lo que darse cuenta. Para eso, quien envía el texto tiene que mandar también un número calculado con todos los bytes, y quien lo recibe hace la misma cuenta y mira si le sale igual. A ese número se le llama suma de comprobación, y en «Sobrevivir a un apagón» hay una trabajando.',
        ],
      },
    ],
  },

  'marca-de-seguir': {
    apartados: [
      {
        parrafos: [
          'Todos los [bytes de detrás](byte-que-sigue) empiezan por `10` y ningún [primer byte](primer-byte) empieza así, de modo que con ver uno solo, sin haber leído nada antes, ya se sabe si es un principio o no.',
        ],
      },
      {
        titulo: 'Se puede entrar por cualquier sitio',
        parrafos: [
          '[Alguien salta a la mitad de un archivo](caso:caer-en-medio) y se encuentra un `98`. En binario es `10011000`, así que ha caído dentro de un carácter, y retrocede de uno en uno hasta dar con un byte que no empiece por `10`. Como mucho son tres pasos.',
          'En la propuesta anterior estos bytes llevaban un `1` y siete bits del número, y entrando a mitad de un texto se podían juntar el final de una letra y el principio de otra y salir una tercera que nadie había escrito. Rob Pike pedía que se pudiera empezar por cualquier parte perdiendo menos de un carácter, y cuenta que por eso hicieron otra.{pike correo del 30 de abril de 2003}',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Son dos bits de cada ocho. En un carácter de tres bytes las marcas ocupan 4 + 2 + 2, que son ocho bits de veinticuatro, y como los caracteres chinos corrientes son de tres bytes, un texto en chino gasta en marcas la tercera parte de lo que ocupa.',
        ],
      },
      {
        titulo: 'Ninguna barra escondida',
        parrafos: [
          'Los bytes de un carácter largo empiezan todos por `1`, y los de ASCII, por `0`. Por eso un programa que busca la barra de una ruta, `2f`, puede ir mirando bytes sin saber nada de UTF-8. La que encuentre será una barra y no un trozo de otra letra.{rfc §1, p. 3}',
        ],
      },
    ],
  },

  'hueco-de-seis': {
    apartados: [
      {
        parrafos: [
          'Quitada su [marca](marca-de-seguir), a un [byte de detrás](byte-que-sigue) le quedan seis bits, y en ellos va un [grupo](grupo-de-seis) tal como estaba, sin darle la vuelta. En la «ñ» es `110001`, que con el `10` delante queda `10110001`. En hexadecimal, `b1`.',
        ],
      },
      {
        titulo: 'Casi nunca les tocan ceros',
        parrafos: [
          'Los [ceros que se ponen para rellenar](ceros-de-delante) suelen caber todos en el primer byte. Solo en los caracteres de cuatro puede llegar alguno hasta aquí, y es lo que le pasa a la cara, que necesita cuatro y en el primer byte tiene tres huecos, así que [el que no cabe](caso:una-cara) va delante en el segundo.',
        ],
      },
      {
        titulo: 'Para leerlos',
        parrafos: [
          'Se quita la marca y los seis bits [se ponen detrás](caso:de-vuelta) de los que ya había. Cuando llega el último byte del «€», la tira va por 130 y él trae 44. `130 << 6` les hace sitio y da 8320, y con los 44 son 8364.',
        ],
      },
      {
        titulo: 'No hay que decidir el orden',
        parrafos: [
          'Los bytes van como los grupos en la tira, primero el que más pesa. En UTF-16 van por parejas, y como en cada pareja se puede empezar por cualquiera de los dos, hay que decir por cuál se ha empezado. Aquí [solo hay una manera](caso:una-enie), y `c3 b1` es una «ñ» en todos los ordenadores.',
        ],
      },
    ],
  },
};
