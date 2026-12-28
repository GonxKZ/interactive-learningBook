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
          'Lo que alguien ha escrito. Aquí es una «ñ», pero vale igual para [una «A»](caso:una-a), un número, un espacio en blanco o [una cara](caso:una-cara).',
          'La memoria no guarda letras. Guarda bytes, y un byte es un número de 0 a 255. Para meter una letra en ella hay que ponerse de acuerdo en dos cosas. La primera es qué número le toca a cada letra, y eso es el [punto de código](punto). La segunda es con qué bytes se escribe ese número. De ahí en adelante, todo lo que hay en la mesa es para lo segundo, y a esa manera de hacerlo se la llama UTF-8.',
        ],
      },
      {
        titulo: 'Lo que no se guarda',
        parrafos: [
          'El dibujo. En el archivo no hay nada que diga que la «ñ» lleva una raya encima. El programa que la enseña lee su número y le pide el dibujo al tipo de letra que tengas puesto. Si ese tipo de letra no la trae, suele salir un cuadro vacío, y los bytes están bien.',
        ],
      },
      {
        titulo: 'Una letra puede ser dos',
        parrafos: [
          'La «é» se puede escribir [de dos maneras](caso:dos-es). Una es un solo punto de código. La otra son dos, una «e» corriente y detrás un acento que se dibuja encima de ella. En la pantalla no se distinguen. Un programa que las busque comparando bytes encontrará una y se dejará la otra.{rfc §10, p. 10}',
        ],
      },
      {
        titulo: 'Cuando los bytes no son de ninguna',
        parrafos: [
          'Pasa si [se ha perdido el final](caso:falta-el-ultimo) o si el archivo [estaba escrito de otra manera](caso:anio-en-latin-1). Donde no se ha podido leer se pone «�». Ese también es un carácter y tiene su número, U+FFFD, así que si guardas el archivo después de verlo se queda ahí para siempre, y lo que hubiera antes se pierde.',
        ],
      },
    ],
  },

  punto: {
    apartados: [
      {
        parrafos: [
          'El número que le toca a un [carácter](caracter) en la lista de Unicode. El de la «ñ» es el 241. Se escribe con `U+` delante y en hexadecimal, y por eso en el papel pone U+00F1.',
          'Antes había muchas listas, y casi todas empezaban igual, con ASCII. Son 128 números, del 0 al 127, para las letras del inglés, las cifras y los signos corrientes. La «ñ» no está. En un byte quedaba sitio del 128 al 255, y en cada país se llenó con lo que hacía falta allí. El 233 era una «é» en Latin-1, que es la lista de Europa occidental, una «й» en la que llevaba Windows para el ruso y una «ι» en la del griego. El archivo no decía con cuál se había escrito.',
          'Unicode conserva los 128 números de ASCII y a cada una de las demás letras le da uno que no repite ninguna. El 233 es una «é» en todas partes, y las otras dos tienen los suyos, el 1081 y el 953.',
        ],
      },
      {
        titulo: 'No dice cuánto ocupa',
        parrafos: [
          'El 65 de la «A» [cabe en un byte](caso:una-a) y el 128 512 de la cara [necesita cuatro](caso:una-cara). Eso se decide después, [mirando lo grande que es](tamano).',
          'Por eso es fácil equivocarse al buscarlo. Quien lee U+00F1 espera encontrar en el archivo los bytes `00 f1`, y en UTF-8 lo que hay es `c3 b1`. El `f1` no aparece por ningún lado, porque sus cifras se han repartido entre los dos.',
        ],
      },
      {
        titulo: 'Hasta dónde llega la lista',
        parrafos: [
          'Va de U+0000 a U+10FFFF, que son 1 114 112 números. La mayoría está sin repartir.',
          'En medio hay 2048 que nunca serán de nadie, de U+D800 a U+DFFF. UTF-16, que es otra manera de guardar la misma lista, los usa por parejas para escribir los números que no le caben en dos bytes. En UTF-8 [están prohibidos](caso:caben-y-no-valen), aunque sitio para ellos hay.{rfc §3, p. 5}',
        ],
      },
    ],
  },

  tamano: {
    apartados: [
      {
        parrafos: [
          'La regla que dice cuántos bytes le tocan a un [número](punto). Se lee de arriba abajo y vale la primera fila en la que quepa. El 241 pasa de U+007F, que es 127, y no llega a U+07FF, que es 2047, así que a la «ñ» [le tocan dos](caso:una-enie).{rfc §3, p. 4}',
          'Un byte llega hasta el 255, y aun así el 241 no cabe en uno. De los ocho bits de cada byte hay que gastar alguno en [una marca](marca-de-cuantos) que diga si va solo o con otros. El que va solo gasta uno. Le quedan siete para el número, y con siete bits se llega al 127. A esos bits que quedan libres los llamamos huecos. Un byte tiene siete, dos tienen once, tres tienen dieciséis y cuatro, veintiuno.',
        ],
      },
      {
        titulo: 'Por qué no cuatro para todos',
        parrafos: [
          'Sería más fácil. En cuatro bytes caben más de cuatro mil millones de números, y no habría que mirar ninguna regla. Pero un texto en inglés de 3000 letras, que en ASCII son 3000 bytes, ocuparía 12 000, y nueve mil de ellos serían ceros.',
          'Con la regla cada letra paga lo suyo. «El niño pequeño» son quince caracteres, contando los dos espacios. Trece van en un byte y las dos eñes en dos cada una. En total, 17 bytes.',
        ],
      },
      {
        titulo: 'Dónde cambia de fila',
        parrafos: [
          'En uno, en dos y en tres bytes, [el último que cabe](caso:el-ultimo-que-cabe) es el que tiene unos en todos los huecos. Siete huecos dan para 128 números, del 0 al 127. Once dan para 2048, dieciséis para 65 536 y veintiuno para 2 097 152. Unicode se queda en 1 114 112, así que en la última fila sobra casi la mitad.',
        ],
      },
      {
        titulo: 'Siempre la más corta',
        parrafos: [
          'El punto, «.», es el 46 y cabe en un byte. Con ceros delante también se podría meter en dos, y entonces habría dos maneras de escribir lo mismo. [La larga está prohibida](caso:demasiado-largo). Un programa que busca puntos busca el byte `2e`, y en la larga no está.{rfc §10, p. 10}',
          'La propuesta que había antes de UTF-8 lo evitaba de otra forma. En la fila de dos bytes, tener ceros en todos los huecos no era el 0. Era el 128, el primero que no cabía en uno, y así ningún número se podía escribir de dos maneras. Ken Thompson, que en 1992 pensó este reparto, prefirió que algunas formas estuvieran prohibidas antes que tener que sumar una cantidad distinta en cada fila.{pike archivo de Thompson del 2 de septiembre de 1992, notas del final, 1}',
        ],
      },
    ],
  },

  bits: {
    apartados: [
      {
        parrafos: [
          'El [número](punto) en binario, que es como lo tiene el ordenador. 241 son 128 + 64 + 32 + 16 + 1, y con ocho cifras se escribe `11110001`.',
          'La tira tiene tantos sitios como huecos hay en los bytes que [le han tocado](tamano), que para la «ñ» son once. Las cifras se ponen pegadas a la derecha y lo que falta por la izquierda se llena con [ceros](ceros-de-delante). Después se parte en trozos, y cada trozo va a un byte.',
        ],
      },
      {
        titulo: 'De dónde salen once',
        parrafos: [
          'Dos bytes son dieciséis bits, pero no todos son para el número. Tres del primero y dos del segundo se gastan en marcas, que dicen qué clase de byte es cada uno. Quedan 5 + 6. Con tres bytes quedan 4 + 6 + 6, que son 16, y con cuatro, 3 + 6 + 6 + 6, que son 21. En un byte solo hay una marca de un bit, y quedan 7.{rfc §3, p. 4}',
        ],
      },
      {
        titulo: 'Al leer se llena',
        parrafos: [
          'Quien lee [empieza con la tira vacía](caso:de-vuelta) y pone los bits según van llegando los bytes. Cada vez que añade seis cifras por la derecha, lo que ya tenía pasa a valer 64 veces más. En el «€» llegan primero `0010`, que son 2. Luego `000010`, que son otros 2, y 2 × 64 + 2 son 130. Luego `101100`, que son 44, y 130 × 64 + 44 son 8364, el número del euro.',
          'Si [el último byte no llega](caso:falta-el-ultimo), la tira se queda con diez cifras de dieciséis. Hay 64 números que empiezan por esas diez, y ninguna manera de saber cuál era.',
        ],
      },
    ],
  },

  'ceros-de-delante': {
    apartados: [
      {
        parrafos: [
          'Los ceros que se ponen a la izquierda hasta llenar la [tira](bits). La «ñ» tiene ocho cifras y once huecos, así que lleva tres.',
          'Un cero a la izquierda no cambia lo que vale un número. 007 es 7, y `00011110001` sigue siendo 241. A la derecha sí lo cambia. En binario, cada cero que se pone por ese lado lo dobla, y `11110001000` son 1928, que es una letra del alfabeto de las Maldivas.',
        ],
      },
      {
        titulo: 'Cuántos',
        parrafos: [
          'Los huecos menos las cifras. El «€» tiene catorce cifras y dieciséis huecos, y lleva dos. La cara tiene diecisiete y veintiuno, y [lleva cuatro](caso:una-cara). La «A» tiene siete y siete, y [no lleva ninguno](caso:una-a).',
        ],
      },
      {
        titulo: 'Si hay demasiados',
        parrafos: [
          'Entonces alguien ha usado más bytes de los que tocaban. El punto metido en dos bytes [lleva cinco](caso:demasiado-largo), y ocupan enteros los huecos del primero, que se queda sin nada del número.',
          'En dos bytes puede haber tres como mucho. Con cuatro, las cifras de verdad serían siete, y siete caben en un byte. Por eso `c0` y `c1` no salen nunca en un texto bien escrito. Son los dos bytes que tendría delante un carácter de dos que cabía en uno.{rfc §1, p. 3}',
        ],
      },
    ],
  },

  'grupo-de-seis': {
    apartados: [
      {
        parrafos: [
          'Seis bits seguidos, contados desde la derecha. En la «ñ» hay un grupo, `110001`, que vale 49 y llena un [byte de los de detrás](byte-que-sigue).',
          'Son seis porque esos bytes tienen ocho y gastan dos en [su marca](marca-de-seguir).',
        ],
      },
      {
        titulo: 'Por qué desde la derecha',
        parrafos: [
          'Al partir un número en trozos iguales puede quedar uno más corto, y con los números se deja a la izquierda. Es lo que haces con los miles. En 1 234 567 las cifras van de tres en tres y el 1 se queda solo delante. Aquí pasa igual, y [el trozo que sobra](los-de-arriba) va al primer byte, que es el que menos sitio tiene.',
        ],
      },
      {
        titulo: 'Cómo se separa',
        parrafos: [
          'Un programa lo hace con dos cuentas. `241 & 0x3f` conserva los bits que tienen un uno en `0x3f`. Como `0x3f` es `111111`, se queda con los seis de la derecha, que valen 49. `241 >> 6` los quita y deja lo demás, que es 3. Es lo mismo que dividir. 241 entre 64 son 3, y sobran 49.',
          'Con caracteres más largos se repite con lo que queda. En el «€» salen dos grupos, y en la cara, [tres](caso:una-cara).',
        ],
      },
    ],
  },

  'los-de-arriba': {
    apartados: [
      {
        parrafos: [
          'Lo que queda a la izquierda después de separar los [grupos de seis](grupo-de-seis). En la «ñ» son cinco bits, `00011`, y van al [primer byte](primer-byte). Tres son los [ceros que se han puesto](ceros-de-delante), y del número solo quedan los dos unos.',
          'Son los que más pesan. `00011` es 3, pero detrás lleva seis cifras, y eso lo multiplica por 64. 3 × 64 son 192, y con los 49 del otro grupo salen los 241.',
        ],
      },
      {
        titulo: 'Cuando no queda nada del número',
        parrafos: [
          'Pueden ser todo ceros. En la cara sobran tres bits y son `000`, así que [su primer byte](caso:una-cara), `f0`, solo dice que son cuatro. El número entero está en los otros tres.',
        ],
      },
      {
        titulo: 'Un mismo `c3`',
        parrafos: [
          'Hay 64 caracteres que empiezan por `00011`, del 192 al 255. Ahí están todas las letras con acento del español, la «ñ» y casi todas las del francés y el alemán. Todas llevan un `c3` delante.',
          'En Latin-1 el `c3` es una «Ã». Por eso, cuando un texto en español se abre [con la tabla equivocada](caso:enie-en-latin-1), sale lleno de «Ã».',
          'Si nadie lo guarda así, basta con abrirlo otra vez con la buena. Si alguien lo guarda, cada eñe pasa a ocupar cuatro bytes. Aun entonces se puede deshacer, porque los dos que había siguen ahí, uno en cada letra equivocada. Con «�» no hay manera. Vale lo mismo para todos los bytes que no se han podido leer, y ya no se sabe cuál había.',
        ],
      },
    ],
  },

  'primer-byte': {
    apartados: [
      {
        parrafos: [
          'El que va delante, y el único que dice cuántos son. El de la «ñ» es `c3`. Empieza por [su marca](marca-de-cuantos) y en lo que le sobra lleva [los bits de arriba](los-de-arriba).',
          'Hace falta porque en un archivo los bytes van [uno detrás de otro](caso:una-enie) y nada los separa. Quien lee mira este, sabe cuántos tiene que juntar y sabe también dónde empieza el carácter siguiente.',
        ],
      },
      {
        titulo: 'Lo que dice cada valor',
        parrafos: [
          'Por debajo de `80` el carácter acaba ahí y es uno de los de ASCII. De `c2` a `df` son dos bytes, de `e0` a `ef` son tres y de `f0` a `f4`, cuatro.{rfc §4, p. 5}',
          'De `80` a `bf` son los que van detrás, así que ahí no empieza nada. Quedan trece que no salen nunca, `c0`, `c1` y del `f5` al `ff`. Con los dos primeros solo se podría [alargar un carácter](caso:demasiado-largo) que cabe en un byte, y con los demás se pasaría [del último número](caso:caben-y-no-valen) de Unicode.{rfc §1, p. 3}',
        ],
      },
      {
        titulo: 'Si se pierde',
        parrafos: [
          'Los de detrás no sirven sin él. Les falta la parte que más pesa y no se sabe cuántos eran. Quien lee [pone «�» en el sitio de cada uno](caso:partida-en-dos) hasta que llega al siguiente principio. Lo que se pierde es ese carácter y ninguno más.',
        ],
      },
      {
        titulo: 'Si era otra cosa',
        parrafos: [
          'En Latin-1 la «ñ» es un solo byte, `f1`. Quien lee ese archivo como si fuera UTF-8 ve el [principio de un carácter de cuatro](caso:anio-en-latin-1) y espera tres bytes que nadie escribió.',
        ],
      },
    ],
  },

  'marca-de-cuantos': {
    apartados: [
      {
        parrafos: [
          'Los bits con los que empieza el [primer byte](primer-byte). Hay un uno por cada byte del carácter y un cero para terminar. La de la «ñ» es `110`, la del «€» es `1110` y la de la cara, `11110`.',
          'Quien guarda la pone según [la fila que haya tocado](tamano). Quien lee cuenta los unos [hasta el primer cero](caso:de-vuelta).',
        ],
      },
      {
        titulo: 'Para qué está el cero',
        parrafos: [
          'Para que se sepa dónde acaba la cuenta. Sin él, la marca de la «ñ» sería `11` y detrás iría el número. Si el número empezara por uno se leerían tres unos seguidos, y ese carácter parecería de tres bytes.',
        ],
      },
      {
        titulo: 'Uno solo no lleva unos',
        parrafos: [
          'Siguiendo la cuenta tendría que llevar `10`. Pero `10` es la marca de [los que van detrás](marca-de-seguir), y los que van solos se quedan con un `0`. Así los 128 caracteres de ASCII [ocupan el mismo byte que ya ocupaban](caso:una-a), y un archivo en ASCII ya está en UTF-8 sin haberlo convertido.{rfc §1, p. 2}',
        ],
      },
      {
        titulo: 'Cinco y seis',
        parrafos: [
          'Con cinco y con seis unos se llegaría a números de 26 y de 31 bits, y la primera versión los tenía.{pike correo de Ken Thompson del 8 de septiembre de 1992} En 2003 la norma se quedó en cuatro, porque la lista de Unicode acaba antes. Avisa también de lo que puede pasar con los de antes. Un programa que aparta sitio para cuatro bytes y recibe seis escribe los dos que sobran encima de otra cosa.{rfc §10, p. 10}',
        ],
      },
    ],
  },

  'hueco-de-arriba': {
    apartados: [
      {
        parrafos: [
          'Los bits del [primer byte](primer-byte) que quedan libres detrás de [la marca](marca-de-cuantos). En la «ñ» son cinco y ahí van [los de arriba](los-de-arriba), `00011`.',
        ],
      },
      {
        titulo: 'Cuántos quedan',
        parrafos: [
          'Los ocho del byte menos los de la marca, que crece con el carácter. Cuando va solo la marca es un `0` y quedan siete. En los de dos bytes quedan cinco, en los de tres quedan cuatro y en los de cuatro, tres.',
          'Se podían haber dejado vacíos, y que el número fuera entero en los de detrás. Con dos bytes cabrían entonces seis bits en lugar de once, y la «ñ», que necesita ocho, tendría que ocupar tres.',
        ],
      },
      {
        titulo: 'El orden se conserva',
        parrafos: [
          'Aquí van los bits que más pesan, y eso tiene una consecuencia que viene bien. Si se ordenan dos textos comparando sus bytes, quedan en el mismo orden que sus números. «ñ» es `c3 b1` y «€» es `e2 82 ac`. `c3` es menor que `e2`, y 241 es menor que 8364. Entre dos caracteres que ocupan distinto va detrás el largo, porque su marca tiene más unos.{rfc §1, p. 3}',
          'No es el orden del diccionario. La «z» es el 122, y la «ñ» le queda detrás.',
        ],
      },
    ],
  },

  'byte-que-sigue': {
    apartados: [
      {
        parrafos: [
          'Cada uno de los que van detrás del [primero](primer-byte). Lleva [una marca](marca-de-seguir) de dos bits y [seis bits del número](hueco-de-seis). La «ñ» tiene uno, `b1`.',
          'Están porque en el primero no cabe el número entero. La «A» se arregla sin ninguno, el «€» lleva dos y la cara, tres. Más de tres no hay nunca.',
        ],
      },
      {
        titulo: 'Si no llega',
        parrafos: [
          'Quien lee [se queda esperando](caso:falta-el-ultimo). Si el archivo se ha acabado, pone «�» en lugar de lo que tenía.',
          'Muchas veces no se ha perdido, es que todavía no ha llegado. Un programa que lee un archivo de 4096 en 4096 bytes no sabe por dónde corta, y puede [partir una «ñ»](caso:partida-en-dos), con el `c3` al final de un trozo y el `b1` al principio del siguiente. Tiene que guardar lo que sobra y juntarlo con lo que venga. Si no lo hace, de vez en cuando se rompe una letra, y solo en textos largos.',
        ],
      },
      {
        titulo: 'Si llega otra cosa',
        parrafos: [
          'Pasa al leer como UTF-8 [un «año» escrito en Latin-1](caso:anio-en-latin-1). Detrás de `f1`, que promete tres más, viene un `6f`, que es una «o» y no empieza por `10`. El carácter que estaba a medias se da por perdido. La «o» se lee bien, porque se vuelve a empezar en ella.',
        ],
      },
      {
        titulo: 'Si encaja uno que no era',
        parrafos: [
          'Se pueden perder varios bytes seguidos y que [los de los lados casen](caso:se-pierden-tres). Sale un carácter correcto que nadie ha escrito. En UTF-8 no hay nada con lo que darse cuenta. Para eso, quien envía el texto tiene que mandar también un número calculado con todos los bytes, y quien lo recibe hacer la misma cuenta y ver si le sale igual. A ese número se le llama suma de comprobación, y en «Sobrevivir a un apagón» hay una trabajando.',
        ],
      },
    ],
  },

  'marca-de-seguir': {
    apartados: [
      {
        parrafos: [
          'El `10` con el que empiezan todos los [bytes de detrás](byte-que-sigue). Ningún [primer byte](primer-byte) empieza así, de modo que con ver uno solo, sin haber leído nada antes, se sabe si es un principio o no.',
        ],
      },
      {
        titulo: 'Se puede empezar en cualquier sitio',
        parrafos: [
          '[Alguien salta a la mitad de un archivo](caso:caer-en-medio) y se encuentra un `98`. En binario es `10011000`, así que ha caído dentro de un carácter. Retrocede de uno en uno hasta dar con un byte que no empiece por `10`. Como mucho son tres pasos.',
          'En la propuesta anterior estos bytes llevaban un `1` y siete bits del número. Entrando a mitad de un texto se podían juntar el final de una letra y el principio de otra, y salía una tercera que nadie había escrito. Rob Pike pedía que se pudiera empezar por cualquier parte perdiendo menos de un carácter, y cuenta que por eso hicieron otra.{pike correo del 30 de abril de 2003}',
        ],
      },
      {
        titulo: 'Lo que cuesta',
        parrafos: [
          'Dos bits de cada ocho. En un carácter de tres bytes las marcas ocupan 4 + 2 + 2, que son ocho bits de veinticuatro. Los caracteres chinos corrientes son de tres bytes, así que un texto en chino gasta en marcas la tercera parte de lo que ocupa.',
        ],
      },
      {
        titulo: 'Ninguna barra escondida',
        parrafos: [
          'Los bytes de un carácter largo empiezan todos por `1`, y los de ASCII por `0`. Un programa que busca la barra de una ruta, `2f`, puede ir mirando bytes sin saber nada de UTF-8. La que encuentre será una barra y no un trozo de otra letra.{rfc §1, p. 3}',
        ],
      },
    ],
  },

  'hueco-de-seis': {
    apartados: [
      {
        parrafos: [
          'Los seis bits que le quedan a un [byte de detrás](byte-que-sigue) después de su [marca](marca-de-seguir). Aquí va un [grupo](grupo-de-seis) tal como estaba, sin darle la vuelta. En la «ñ» es `110001`. Con el `10` delante queda `10110001`, que en hexadecimal es `b1`.',
        ],
      },
      {
        titulo: 'Se llenan enteros',
        parrafos: [
          'A estos bytes no les suelen llegar [ceros de relleno](ceros-de-delante), porque los que hacen falta caen en el primero. Solo en los de cuatro bytes puede tocarles alguno. En la cara, el primer byte tiene tres huecos y hacen falta cuatro ceros, así que [el que no cabe](caso:una-cara) va delante en el segundo.',
        ],
      },
      {
        titulo: 'Para leerlos',
        parrafos: [
          'Se quita la marca y los seis bits [se ponen detrás](caso:de-vuelta) de los que ya había. En el último byte del «€» se tienen 130 y llegan 44. `130 << 6` les hace sitio y da 8320, y con los 44 son 8364.',
        ],
      },
      {
        titulo: 'No hay que decidir el orden',
        parrafos: [
          'Los bytes van como los grupos en la tira, primero el que más pesa. En UTF-16 los bytes van por parejas, y en cada pareja se puede empezar por cualquiera de los dos, así que hay que decir por cuál se ha empezado. Aquí [solo hay una manera](caso:una-enie), y `c3 b1` es una «ñ» en todos los ordenadores.',
        ],
      },
    ],
  },
};
