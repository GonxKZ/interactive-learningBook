/**
 * Lo que se lee de cada pieza. Los caminos son los que sigue `bajada`, del montaje, con esos números. Las comparaciones de
 * la inserción con cuatro y con nueve números son las que cuenta `ordenar/cota`, y los saltos mal adivinados, los de
 * `ordenar/sin-saltos`. Lo demás se puede rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  dpv: 'dpv-2006-ch02',
  sanders: 'mehlhorn-sanders-2007-toolbox',
  norma: '08-spec-2026-eel-alg-sorting',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  primera: {
    apartados: [
      {
        parrafos: [
          'Siempre es la misma, porque al empezar no se sabe nada y todos los tríos son iguales para el programa. Los números llegan en fila, `a`, `b` y `c`, y se comparan los dos primeros.',
        ],
      },
      {
        titulo: 'Un camino para cada trío',
        parrafos: [
          'Cada cartón es una pregunta, y `a<b` quiere decir si `a` es menor que `b`. De él salen dos caminos, uno para el sí y otro para el no, y todos acaban en un papel, una hoja, con los tres ya en orden.{dpv p. 63} [47, 61 y 52](caso:tres-preguntas) pasan por tres preguntas antes de llegar a la suya.',
        ],
      },
      {
        titulo: 'Con cada respuesta se mueve algo, o nada',
        parrafos: [
          'Si es que sí, los dos están bien puestos y se quedan donde estaban, y si es que no, se cambian de sitio. En las demás preguntas se hace lo mismo, siempre con dos vecinos, así que al llegar a una hoja los números ya están en el orden que pone en ella.',
        ],
      },
      {
        titulo: 'Se descarta la mitad',
        parrafos: [
          'Tres números pueden venir de seis maneras, porque el primero puede ser cualquiera de los tres, el segundo cualquiera de los otros dos, y el que falta va el último. En tres de las seis `a` es menor que `b`, y en las otras tres no. Las que siguen siendo posibles después de contestar son las hojas que cuelgan [del sí](si) o [del no](no).',
        ],
      },
      {
        titulo: 'Dónde está el árbol',
        parrafos: [
          'Solo en el dibujo. En la memoria hay tres números, y el programa son unas cuantas comparaciones con sus saltos que, cada vez que se ejecuta, recorre uno de los seis caminos. Se dibujan todos juntos para poder contarlos, porque contándolos se sabe lo que no va a poder hacer ningún programa.',
        ],
      },
      {
        titulo: 'Cuando dos son iguales',
        parrafos: [
          '47 no es menor que 47, así que un empate se va por el no y [los dos se cambian de sitio](caso:dos-iguales) aunque estuvieran bien. Se arregla preguntándolo al revés, si el segundo es menor que el primero. El empate vuelve a dar que no, pero entonces es el no el que los deja quietos.',
        ],
      },
    ],
  },

  si: {
    apartados: [
      {
        parrafos: [
          'Se llega con `a` delante de `b`, y los dos bien puestos. Falta colocar `c`, que puede ir [detrás de ellos](abc), [en medio](acb) o [delante](cab).',
        ],
      },
      {
        titulo: 'Por qué se compara con b',
        parrafos: [
          '`b` es el mayor de los dos, y si `c` es mayor que él también es mayor que `a`, sin tener que preguntarlo. Entonces [se ha acabado](caso:ya-en-orden). Así trabaja la ordenación por inserción, que tiene lo de la izquierda ya en orden y compara el número nuevo primero con el último.',
        ],
      },
      {
        titulo: 'Si se empezara por a',
        parrafos: [
          'También saldría, y con tres preguntas como mucho, pero le tocarían a otros. Se acabaría en la segunda cuando `c` fuera el menor de los tres, y habría que hacer la tercera cuando ya vinieran en orden. Interesa lo contrario, porque listas que vienen casi en orden hay muchas.',
        ],
      },
      {
        titulo: 'Tres no se parten por la mitad',
        parrafos: [
          'El sí deja una sola manera y no hay más que preguntar. El no deja dos, y hace falta [otra pregunta](si-no).',
        ],
      },
      {
        titulo: 'Con cien ya en orden',
        parrafos: [
          'El nuevo puede ir en 101 sitios. La inserción pregunta por el último, y como con un no solo ha descartado uno de los 101, puede acabar preguntando por los cien. Con nueve números, en el peor caso, hace 36 comparaciones, cuando lo menos que hace falta son 19. Quien pregunta por el de en medio descarta la mitad cada vez, y para los 101 sitios le bastan siete preguntas, aunque luego tenga que mover los mismos números para abrirle hueco al nuevo.',
        ],
      },
    ],
  },

  no: {
    apartados: [
      {
        parrafos: [
          'Los dos primeros se han cambiado y la fila es ahora `b`, `a`, `c`. En medio está `a`, el mayor de los dos que se han comparado.',
        ],
      },
      {
        titulo: 'Es la misma línea del programa',
        parrafos: [
          'Al otro lado del árbol se comparan `b` y `c`, y aquí, `a` y `c`, pero en el programa es una sola comparación, `v[1] < v[2]`, la segunda casilla con la tercera. Cada letra va con su número cuando se mueve, y cuál de ellos está en la segunda casilla depende de lo que se haya contestado antes.',
        ],
      },
      {
        titulo: 'Lo que falta por saber',
        parrafos: [
          'Quedan otras tres maneras. Con un sí, `c` es el mayor de todos y [se acaba aquí](caso:dos-preguntas). Con un no, el mayor es `a`, que pasa al final, y todavía hay que comparar [los otros dos](no-no).',
        ],
      },
      {
        titulo: 'Quién se acuerda de las respuestas',
        parrafos: [
          'El programa no las apunta en ninguna parte. Han quedado en cómo están puestos los números y en la línea por la que va, y con esas dos cosas le basta para saber qué tiene que preguntar ahora.',
        ],
      },
    ],
  },

  'si-no': {
    apartados: [
      {
        parrafos: [
          '`b` es el mayor de los tres y ya está al final de la fila. Quedan dos maneras, y para elegir entre dos basta una pregunta.',
        ],
      },
      {
        titulo: 'Por qué no se sabe ya',
        parrafos: [
          'Se sabe que `a` es menor que `b` y que `c` también lo es, y de ahí no sale cuál de los dos es menor. Aquí llegan 47, 61 y 52, que tienen el menor en `a`, y llegan también [52, 61 y 47](caso:el-ultimo-el-primero), que lo tienen en `c`.',
        ],
      },
      {
        titulo: 'Si se quita del dibujo',
        parrafos: [
          'En su lugar hay que poner una de las dos hojas, [a, c, b](acb) o [c, a, b](cab), y [a un trío le viene bien y al otro mal](caso:quedarse-en-dos).',
        ],
      },
      {
        titulo: 'Preguntando otra cosa tampoco',
        parrafos: [
          'A dos preguntas, sean las que sean, se les puede contestar sí y sí, sí y no, no y sí o no y no. Son cuatro finales, y como los números pueden venir de seis maneras, a alguna le hace falta una pregunta más.{dpv p. 63}',
        ],
      },
    ],
  },

  'no-no': {
    apartados: [
      {
        parrafos: [
          '`a` ha ido hacia atrás y ya está el último. En las dos primeras casillas han quedado `b` y `c`, que todavía no se habían comparado entre ellos.',
        ],
      },
      {
        titulo: 'A cuántos les toca',
        parrafos: [
          'De las seis maneras de venir, dos pasan por esta pregunta, [la que llega justo del revés](caso:al-reves) y [la que trae delante al mayor y detrás a los otros dos ya en orden](caso:el-primero-el-ultimo). Otras dos pasan por la tercera [del otro lado](si-no), y las dos que faltan acaban en la segunda. Si los números vienen al azar salen 16/6 de media, unas 2,67 preguntas por trío.{sanders p. 107}',
        ],
      },
      {
        titulo: 'La media no se puede bajar',
        parrafos: [
          'Si un trío pudiera acabar con una sola pregunta, las otras cinco hojas tendrían que colgar todas de la otra respuesta, y como allí tampoco cabrían cerca, a dos de ellas se llegaría con cuatro. La media subiría a 3.',
        ],
      },
      {
        titulo: 'Comparar es barato y equivocarse no',
        parrafos: [
          'La comparación es una sola instrucción. Lo caro viene detrás, porque el procesador no espera a la respuesta. Elige un camino, sigue por él y, si no era, tira lo que llevaba hecho. Cuando un programa separa los números en menores y mayores, y vienen al azar, se equivoca en la mitad.',
        ],
      },
    ],
  },

  abc: {
    apartados: [
      {
        parrafos: [
          'Dos síes, uno [en la primera pregunta](primera) y otro [en la segunda](si). [Ya venían en orden](caso:ya-en-orden) y no se ha movido ninguno.',
        ],
      },
      {
        titulo: 'Nadie ha comparado a con c',
        parrafos: [
          'Si `a` va antes que `b` y `b` antes que `c`, `a` va antes que `c`, y no hace falta preguntarlo. Con un millón de números hay medio billón de parejas, y `std::sort` ordena la lista con unos veintisiete millones de comparaciones, porque lo que dirían todas las demás lo deduce así.',
        ],
      },
      {
        titulo: 'Horas que se contradicen',
        parrafos: [
          'En un reloj, di que una hora va antes que otra si de la primera a la segunda hay menos de seis. De las 10 a las 2 hay cuatro, de las 2 a las 6 otras cuatro, y de las 6 a las 10 también, así que cada una va antes que la siguiente y [ninguna es la primera](caso:una-que-se-contradice). El programa no lo nota, y da un resultado u otro según cómo vengan.',
          'En C++, quien llama a `std::sort` tiene que darle una comparación que no haga eso.{norma §26.8.1, párr. 3 y 4}',
        ],
      },
      {
        titulo: 'Con menos de dos no se puede',
        parrafos: [
          'Dos números que acaban juntos tienen que haberse comparado, porque entre ellos no hay ningún otro que diga cuál va antes. Con tres números son dos parejas. Con un millón, 999 999, aunque ya vinieran en orden.',
        ],
      },
    ],
  },

  acb: {
    apartados: [
      {
        parrafos: [
          'Sí, no y sí. Se ha hecho un solo cambio, el de `b` por `c`, [en la segunda pregunta](si). Aquí acaban [47, 61 y 52](caso:tres-preguntas).',
        ],
      },
      {
        titulo: 'Quién más acaba aquí',
        parrafos: [
          'Cualquier trío que conteste lo mismo, como 1, 900 y 30. El programa solo mira los números para compararlos, así que a dos tríos que dan las mismas respuestas les hace los mismos cambios, uno por uno, aunque sus números no se parezcan en nada.',
        ],
      },
      {
        titulo: 'Una hoja para cada manera',
        parrafos: [
          'Cada una de las seis maneras de venir necesita sus propios cambios. Si dos acabaran en la misma hoja se les harían los mismos, y [una de las dos quedaría mal](caso:quedarse-en-dos).{sanders p. 107}',
        ],
      },
    ],
  },

  cab: {
    apartados: [
      {
        parrafos: [
          'Sí, no y no. `c` venía el último y era el menor, y [ha adelantado a los otros dos](caso:el-ultimo-el-primero) de uno en uno.',
        ],
      },
      {
        titulo: 'Cada «no» es un cambio',
        parrafos: [
          'Se pueden contar en el camino. Para llegar a [a, b, c](abc) no hay ninguno, para [a, c, b](acb) y [b, a, c](bac) hay uno, para esta hoja y para [b, c, a](bca), dos, y para [c, b, a](cba), tres. Son las parejas que venían del revés, y la inserción las arregla de una en una.',
        ],
      },
      {
        titulo: 'El último de mil',
        parrafos: [
          'Si el menor de mil números viene el último, la inserción lo compara con los otros 999 y lo cambia de sitio 999 veces, aunque todos los demás ya estuvieran en orden.',
        ],
      },
    ],
  },

  bac: {
    apartados: [
      {
        parrafos: [
          'No y sí. Se han cambiado los dos primeros, y `c` ya estaba en su sitio porque era el mayor. Aquí acaban [52, 47 y 61](caso:dos-preguntas).',
        ],
      },
      {
        titulo: 'Cuánto cuesta ordenar tres',
        parrafos: [
          'A esta hoja y a [a, b, c](abc) se llega con dos preguntas, y a las otras cuatro, con tres. Como antes de preguntar no se sabe a cuál se va, lo que se puede prometer son tres. Es el peor caso, el camino más largo del árbol.{dpv p. 63}',
        ],
      },
      {
        titulo: 'Los que empatan',
        parrafos: [
          'También llegan aquí [47, 47 y 61](caso:dos-iguales). Salen en orden, pero los dos 47 se han cambiado el uno por el otro. Mientras sean números sueltos no se nota. Si son los minutos de dos corredores, el que estaba apuntado primero sale ahora el segundo.',
        ],
      },
    ],
  },

  bca: {
    apartados: [
      {
        parrafos: [
          'No, no y sí. `a` venía el primero y era el mayor, y [ha acabado el último](caso:el-primero-el-ultimo) con dos cambios.',
        ],
      },
      {
        titulo: 'Cuántas hojas caben',
        parrafos: [
          'Cada pregunta que se añade puede doblar los finales, así que con una hay dos, con dos hay cuatro y con tres, ocho. Hacen falta seis y sobran dos, y por eso a dos hojas, [a, b, c](abc) y [b, a, c](bac), se llega una pregunta antes que a las demás.',
        ],
      },
      {
        titulo: 'Cuatro números no caben en cuatro preguntas',
        parrafos: [
          'Pueden venir de 24 maneras, y con cuatro preguntas solo hay 16 finales. Con cinco hay 32. Nadie va a escribir un programa que ordene siempre cuatro números con cuatro comparaciones, por mucho que lo piense.',
        ],
      },
      {
        titulo: 'De dónde sale el logaritmo',
        parrafos: [
          'Las preguntas que hacen falta son las veces que hay que doblar para llegar al número de maneras, que con n números es 1 × 2 × 3 × … × n. Contar cuántas veces se dobla es sacar un logaritmo en base dos.{dpv p. 63}',
        ],
      },
    ],
  },

  cba: {
    apartados: [
      {
        parrafos: [
          'Tres noes. [Venían justo del revés](caso:al-reves), y se han comparado y cambiado las tres parejas que hay, la última [en la tercera pregunta](no-no).',
        ],
      },
      {
        titulo: 'El peor caso de la inserción',
        parrafos: [
          'Con más números pasa igual, y si vienen del revés los compara todos con todos. Son 6 comparaciones con cuatro números y 36 con nueve. Con tres no se nota, porque hacen falta tres de todas maneras.',
        ],
      },
      {
        titulo: 'Cuatro se ordenan con cinco',
        parrafos: [
          'Se ordenan dos parejas, con una pregunta cada una, y se juntan con otras tres como mucho.{sanders p. 108} Al juntarlas se comparan los primeros de cada pareja y se aparta el menor, y de los que van detrás ya se sabe que son mayores que él sin haberlos comparado.',
        ],
      },
      {
        titulo: 'Otro programa, otro árbol',
        parrafos: [
          'Ordenar por mezcla es un árbol distinto, con las preguntas en otro orden. Las hojas, en cambio, tienen que ser por lo menos tantas como maneras de venir, y por eso ningún programa que compare se libra de ese mínimo.',
        ],
      },
    ],
  },
};
