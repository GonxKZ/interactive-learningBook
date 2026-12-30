/**
 * Lo que se lee de cada pieza. Las cuentas de los casos las hace `casos.ts`. Las que solo se dicen aquí (transponer en su
 * sitio, empezar a mitad de una línea, copiar antes la tesela) las saca `pruebas/transponer-por-teselas.prueba.ts` con el
 * motor de caché del laboratorio.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  mit: 'mit-6172-2018-lec14',
  drepper: 'drepper-2007-memory',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  leida: {
    apartados: [
      {
        parrafos: [
          'Dieciséis filas de dieciséis números, una detrás de otra en la memoria. En una línea de caché caben cuatro, así que cada fila son [cuatro líneas](leida/linea) y la matriz entera, 64. El tono de cada una dice a cuál de los cuatro conjuntos de [la caché](cache) le toca ir.',
        ],
      },
      {
        titulo: 'Una fila aquí es una columna allí',
        parrafos: [
          'El número de la fila 2, columna 5, tiene que acabar [en la fila 5, columna 2](caso:adonde-va) de [la otra matriz](escrita). Cuando se ha leído la fila 2 entera está escrita la columna 2, de modo que no hay manera de ir por filas en las dos a la vez. Una se recorre siguiendo sus líneas y la otra, cruzándolas.',
        ],
      },
      {
        titulo: 'Leyendo por columnas salen los mismos viajes',
        parrafos: [
          '[Si se baja por la primera columna](caso:por-columnas), la que se cruza es esta, y en la otra se avanza por filas. Son 256 viajes a la memoria para leer y 64 para escribir, los mismos 320 que yendo fila a fila. Algo se gana, porque una línea que solo se ha leído se puede tirar, mientras que una en la que se ha escrito hay que llevarla de vuelta, y de esas ahora hay 64 en vez de 256.',
        ],
      },
      {
        titulo: 'Con una sola matriz',
        parrafos: [
          'Cuando la original ya no hace falta, se puede transponer en su sitio. Se cambia el de la fila 2, columna 5, por el de la fila 5, columna 2, y así con los 120 pares que hay a los dos lados de la diagonal. Las líneas son la mitad y se estorban menos. Por filas se hacen 147 viajes, y con teselas de cuatro, 64, uno por línea.',
        ],
      },
    ],
  },

  'leida/linea': {
    apartados: [
      {
        parrafos: [
          'Los cuatro primeros números de la fila 0. Una caché no guarda líneas a medias,{drepper §3.2, p. 16} así que al pedir el primero [llegan los cuatro](caso:un-viaje), y los otros tres se leen sin volver a la memoria.',
        ],
      },
      {
        titulo: 'Un viaje repartido entre cuatro',
        parrafos: [
          'En la máquina que pone de ejemplo el curso 6.172 del MIT, ir a la memoria cuesta 50 nanosegundos y mirar en la caché más cercana, 2.{mit p. 3} Con cuatro números por línea, el primero cuesta 50 y los demás 2, y cada uno sale a 14 de media. En esa máquina las líneas son de 64 bytes, donde caben dieciséis `float`, y la media se queda en 5.',
        ],
      },
      {
        titulo: 'Las cuatro de una fila no se estorban',
        parrafos: [
          'Detrás de una línea que va al conjunto 0 viene una que va al 1, después una del 2 y después una del 3. Leyendo por filas se usan los cuatro por igual, sin hacer nada para conseguirlo. Las que chocan son [las de una columna](escrita/columna), que son la primera de cada fila.',
        ],
      },
      {
        titulo: 'Que la matriz empiece donde empieza una línea',
        parrafos: [
          'Aquí el primer número de la matriz es también el primero de su línea. Si estuviera todo corrido un sitio, fila a fila casi no se notaría, porque serían 321 viajes en vez de 320. Con [teselas](tesela) se pasaría de 176 a 287, ya que cada fila de la tesela quedaría a caballo entre dos líneas. El programa del capítulo pide la memoria con `aligned_alloc`, que la da empezando justo en una línea.',
        ],
      },
    ],
  },

  escrita: {
    apartados: [
      {
        parrafos: [
          'Los números que se leen seguidos van aquí cada uno a una fila, de manera que mientras en [la otra matriz](leida) se avanza, en esta [se baja por una columna](escrita/columna). Se dibujan redondos para reconocerlos cuando están mezclados con los otros en [la caché](cache).',
        ],
      },
      {
        titulo: 'Para escribir también hay que traerla',
        parrafos: [
          'Una instrucción cambia un número y la línea lleva cuatro, así que antes de escribirlo tienen que estar en la caché los otros tres.{drepper §3.2, p. 16} De los 320 viajes de [ir fila a fila](caso:fila-a-fila), 256 son para esta matriz, uno por cada número que se escribe.',
        ],
      },
      {
        titulo: 'Y llevarla de vuelta',
        parrafos: [
          '[El número nuevo se queda en la caché](caso:hay-que-devolverla), y en la memoria sigue el viejo hasta que la línea sale.{drepper §3.3.3, p. 25} Yendo fila a fila, cada una sale cuando solo le han cambiado un número y vuelve a entrar para que le cambien otro, y eso son 256 viajes de vuelta además de los de ida. Con teselas y relleno sale una vez, con los cuatro puestos, y se quedan en 64.',
        ],
      },
      {
        titulo: 'Escribir sin traer',
        parrafos: [
          'Si se van a cambiar los cuatro números de una línea, los que había no le sirven a nadie. Los procesadores tienen instrucciones que escriben directamente en la memoria, y cuando con ellas se llena una línea entera no hay que leer nada.{drepper §6.1, p. 47} Bajando por una columna no ayudan, porque en cada línea se escribe un número y se pasa a la siguiente. [Por teselas](tesela), al acabar una, sus cuatro líneas están llenas.',
        ],
      },
    ],
  },

  'escrita/columna': {
    apartados: [
      {
        parrafos: [
          'La primera línea de cada fila, dieciséis en total. Con la fila 0 de la que se lee se escribe un número en cada una, y con la fila 1 se vuelve a todas para escribir el de al lado.',
        ],
      },
      {
        titulo: 'Cuatro visitas y cuatro viajes',
        parrafos: [
          'Hasta que no se han leído cuatro filas de la otra matriz, ninguna de las dieciséis está llena. Si aguantaran en la caché de una fila a la siguiente, las cuatro visitas costarían un solo viaje. [No aguanta ninguna](caso:fila-a-fila), y en cada visita hay que ir a por ellas.',
        ],
      },
      {
        titulo: 'Veinte líneas entre una visita y la siguiente',
        parrafos: [
          'Desde que se escribe en una de estas hasta que se vuelve a ella se tocan las otras quince, y además cuatro o cinco de [la que se lee](leida). En dieciséis huecos no caben. [Harían falta 21](caso:sin-conjuntos), y que cada línea pudiera ir a cualquiera de ellos.',
        ],
      },
      {
        titulo: 'De cuatro en cuatro',
        parrafos: [
          'Esta matriz va en la memoria detrás de la otra, que ocupa las líneas 0 a 63. Como cada fila son cuatro líneas, las de esta columna son la 64, la 68, la 72 y así hasta la 124, y al dividir cualquiera de ellas entre los cuatro conjuntos sobra 0. Por eso tienen todas el mismo tono y van todas [al mismo sitio](cache/conjunto). En la matriz del principio del capítulo se salta de 256 en 256 en una L2 de 2048 conjuntos, y las 4096 líneas de una columna se reparten entre ocho.',
        ],
      },
    ],
  },

  cache: {
    apartados: [
      {
        parrafos: [
          'Dieciséis huecos, por los que tienen que pasar las 128 líneas de las dos matrices. Cada columna del dibujo es un conjunto de cuatro huecos. En el cartel se cuentan los viajes a la memoria, primero los de [la que se lee](leida) y después los de [la que se escribe](escrita).',
        ],
      },
      {
        titulo: 'En qué columna cae cada línea',
        parrafos: [
          'Las líneas de la memoria van numeradas. Se divide el número entre cuatro, y lo que sobra es el conjunto, de manera que para saber si una línea está basta con mirar en cuatro huecos.{mit p. 6} Si pudiera estar en cualquiera habría que compararla con todos a la vez, y eso solo se hace en cachés de unas pocas docenas de entradas.{drepper §3.3.1, p. 18}',
        ],
      },
      {
        titulo: 'La primera vez se paga siempre',
        parrafos: [
          '[Al empezar la caché está vacía](caso:una-vez-cada-una), y traer las 128 una vez no se puede evitar. Fila a fila son 320, así que 192 viajes son a por líneas que ya habían estado aquí. Sin caché serían 512, uno por cada número que se lee y otro por cada uno que se escribe.',
        ],
      },
      {
        titulo: 'Sin conjuntos también son 320',
        parrafos: [
          '[Con los dieciséis huecos abiertos a cualquier línea](caso:sin-conjuntos) se llenan todos y no se ahorra ni un viaje. Como falta sitio, cada línea que entra echa a la que lleva más tiempo sin usarse, y como se va siempre en el mismo orden, esa es justo la que antes se va a volver a pedir. Con cinco huecos más se baja de golpe a 128. Los 192 de ir fila a fila son por tanto fallos de capacidad, y lo que los quita es [cambiar el orden](tesela).',
        ],
      },
    ],
  },

  'cache/conjunto': {
    apartados: [
      {
        parrafos: [
          'El conjunto 0, con sus cuatro huecos. Aquí vienen las dieciséis líneas de [la columna que se escribe](escrita/columna) y, de la matriz que se lee, la primera de cada fila.',
        ],
      },
      {
        titulo: 'La cuarta echa a la primera',
        parrafos: [
          '[Con la línea que se está leyendo y las tres primeras que se escriben](caso:la-cuarta-echa) ya está lleno. La de la fila 3 echa a la de la fila 0, la de la 4 echa a la de la 1, y así hasta abajo. Cuando se vuelve a la fila 0 para escribir el segundo número, su línea hace mucho que ha salido, y al traerla se echa otra que también iba a hacer falta.',
        ],
      },
      {
        titulo: 'Nueve huecos vacíos y no hay sitio',
        parrafos: [
          'Al acabar la primera fila van veinte viajes, y en cada uno de los otros tres conjuntos solo ha entrado una línea. A los fallos que hay con buena parte de la caché sin usar se les llama de conflicto,{drepper §6.2.1, p. 54} y se reconocen porque desaparecen al contar otra vez sin conjuntos. De los que les sobran a [las teselas](tesela) desaparecen todos, los 48, mientras que de los 192 de ir fila a fila [no desaparece ninguno](caso:sin-conjuntos).',
        ],
      },
      {
        titulo: 'Con el doble de sitio, los mismos',
        parrafos: [
          'Para que una línea aguante hasta la siguiente visita hacen falta 21 huecos, y [con ocho en cada conjunto](caso:con-el-doble) hay 32. Siguen siendo 320 viajes, porque las dieciséis líneas de la columna vienen todas a este y la mitad no cabe. Aquí los que sobran sí son todos de conflicto, y [una línea de más en cada fila](relleno) los quita sin cambiar el orden. Es lo que le pasaba en la L2 a la matriz del principio del capítulo, porque en ella caben 16 384 líneas y una columna solo son 4096.',
        ],
      },
    ],
  },

  tesela: {
    apartados: [
      {
        parrafos: [
          'Un cuadrado de [la matriz que se lee](leida) y el que le corresponde en [la que se escribe](escrita). En el papel están rodeadas las filas 0 a 3 con las columnas 4 a 7, que al otro lado son las filas 4 a 7 con las columnas 0 a 3.',
        ],
      },
      {
        titulo: 'Acabar con una línea antes de dejarla',
        parrafos: [
          'En vez de seguir hasta el final de la fila, se leen cuatro números y se baja a la de debajo. Cuando se han hecho cuatro filas, [las cuatro líneas escritas](escrita/columna) están llenas y no hay que volver a por ellas. Mientras tanto solo tienen que caber ocho, cuatro de cada matriz. [Con las dieciséis teselas](caso:dos-remedios) son 176 viajes en vez de 320.',
        ],
      },
      {
        titulo: 'En la diagonal no caben',
        parrafos: [
          '[En cuatro de las dieciséis teselas](caso:la-diagonal) las filas y las columnas son las mismas. Las ocho líneas van entonces a un solo conjunto, que tiene cuatro huecos, y cada una de esas teselas cuesta 20 viajes. En las otras doce, lo que se lee va a un conjunto y lo que se escribe a otro, y cuestan 8.',
        ],
      },
      {
        titulo: 'La de dos se queda corta y la de ocho se pasa',
        parrafos: [
          '[Con teselas de dos por dos](caso:tesela-de-dos) se escribe media línea y hay que volver a por la otra media, y al acabar son 200 viajes. [Con ocho por ocho](caso:tesela-de-ocho) se escribe en ocho líneas del mismo conjunto, que se echan unas a otras como si no hubiera teselas, y son 320. La de cuatro llena la línea y cabe.',
        ],
      },
      {
        titulo: 'Un lado que no divide al de la matriz',
        parrafos: [
          'Con 18 filas y 18 columnas quedarían dos sueltas al final, y en las últimas teselas los bucles tendrían que pararse en el borde. El programa del capítulo no lo tiene en cuenta. Si el lado no divide a 4096, acaba sin hacer nada.',
        ],
      },
      {
        titulo: 'Copiarla antes',
        parrafos: [
          'Para las teselas que chocan consigo mismas, el curso del MIT da dos salidas.{mit p. 8} Una es copiar la tesela a una matriz pequeña, con sus líneas seguidas, y de ahí llevarla a su sitio llenando una línea detrás de otra. En esta caché harían falta 137 viajes, y cada número se copiaría dos veces. La otra es [añadir algo al final de cada fila](relleno), y no hay que copiar nada.',
        ],
      },
    ],
  },

  relleno: {
    apartados: [
      {
        parrafos: [
          'Cuatro números que nadie lee ni escribe, al final de cada fila. Con ellos la fila ocupa cinco líneas, y como los conjuntos son cuatro, [cada una empieza un conjunto más allá](caso:una-linea-mas) que la de encima. Las dieciséis líneas de [una columna](escrita/columna), que iban todas al 0, van ahora cuatro a cada uno.',
        ],
      },
      {
        titulo: 'Por sí solo ahorra 27 viajes',
        parrafos: [
          'Yendo fila a fila se pasa de 320 viajes a 293. Ya no queda ningún hueco vacío, pero en cada vuelta a cada conjunto le tocan cinco líneas y caben cuatro. [Con teselas](tesela) hacen falta ocho a la vez, dos por conjunto, y [con las dos cosas](caso:dos-remedios) no se trae ninguna dos veces. Son 128.',
        ],
      },
      {
        titulo: 'Una línea sirve y dos no',
        parrafos: [
          '[Con dos líneas de más](caso:otros-rellenos) la fila ocupa seis, así que de una a la siguiente se saltan dos conjuntos. La columna usa la mitad de la caché y vuelven a salir 320. Con tres se usan los cuatro y son 311. Con cuatro la fila ocupa ocho, y van todas otra vez al mismo. Para que se repartan por todos, el ancho de la fila en líneas y el número de conjuntos no se tienen que poder dividir por un mismo número. Los conjuntos suelen ser una potencia de dos, y entonces basta con que la fila ocupe un número impar de líneas.',
        ],
      },
      {
        titulo: 'En cuál de las dos matrices',
        parrafos: [
          '[Rellenando solo la que se lee](caso:rellenar-una) se empeora, y de 176 viajes se pasa a 212. En todas las teselas hay entonces una línea leída que cae en el conjunto de las cuatro que se escriben, cuando antes solo chocaban las de la diagonal. Rellenando solo la que se escribe bastan 128.',
        ],
      },
      {
        titulo: 'La cuenta que hay que cambiar en el programa',
        parrafos: [
          'Para llegar a un número se multiplica el de su fila por lo que ocupa una fila, que ahora son 20 sitios, y se le suma el de su columna. [Quien siga multiplicando por 16](caso:con-la-cuenta-vieja) escribe el de la fila 5, columna 2, en el 82, que es de la fila 4. No salta ningún error, y la matriz sale mal. En el programa del capítulo hay dos números para esto, `N`, que son los que se copian, y `fila`, que son los que se saltan.',
        ],
      },
      {
        titulo: 'Lo que ocupa',
        parrafos: [
          'Una línea de más donde había cuatro es un 25 % más de memoria. En la matriz del principio del capítulo son dieciséis números por cada 4096, un 0,4 %, y con eso se pasa de 17,8 millones de fallos a 2,1.',
        ],
      },
    ],
  },
};
