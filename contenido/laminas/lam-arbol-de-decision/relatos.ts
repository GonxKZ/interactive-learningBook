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
          'Siempre es la misma, porque al empezar no se sabe nada. Los tres números están en fila, `a`, `b` y `c`, y se comparan los dos primeros.',
        ],
      },
      {
        titulo: 'Qué es este árbol',
        parrafos: [
          'Cada cartón es una pregunta. `a<b` pregunta si `a` es menor que `b`, y hay una salida para el sí y otra para el no. Cada papel es una hoja. Ahí se acaba, con los tres en orden. Un programa que ordena tres números baja por uno de esos caminos.{dpv p. 63} [Con 47, 61 y 52](caso:tres-preguntas) pasa por tres preguntas.',
        ],
      },
      {
        titulo: 'Qué se hace con la respuesta',
        parrafos: [
          'Si es que sí, los dos están bien puestos y se quedan donde estaban. Si es que no, se cambian de sitio. En las demás preguntas se hace lo mismo, y siempre se comparan dos vecinos.',
        ],
      },
      {
        titulo: 'Lo que se sabe después',
        parrafos: [
          'Tres números pueden venir de seis maneras. El primero puede ser cualquiera de los tres, el segundo cualquiera de los otros dos, y el que falta va el último. 3 × 2 × 1 son 6. En la mitad `a` es menor que `b`, así que con cualquiera de las dos respuestas se descartan tres. Las que siguen siendo posibles son las hojas que cuelgan [del sí](si) o [del no](no).',
        ],
      },
      {
        titulo: 'Dónde está el árbol',
        parrafos: [
          'Solo en el dibujo. En la memoria hay tres números, y el programa son unas cuantas comparaciones con sus saltos. El árbol junta todo lo que puede ocurrir, y cada vez que se ejecuta ocurre uno de sus seis caminos.',
        ],
      },
      {
        titulo: 'Cuando empatan',
        parrafos: [
          '47 no es menor que 47, así que un empate se va por el no y [los dos se cambian de sitio para nada](caso:dos-iguales). Se arregla preguntándolo al revés, si el segundo es menor que el primero. El empate vuelve a dar que no, pero entonces es el no el que los deja quietos.',
        ],
      },
    ],
  },

  si: {
    apartados: [
      {
        parrafos: [
          'Se llega con `a` delante de `b`, los dos bien puestos. Falta colocar `c`, que puede ir [detrás de ellos](abc), [en medio](acb) o [delante](cab).',
        ],
      },
      {
        titulo: 'Por qué se compara con b',
        parrafos: [
          'Porque `b` es el mayor de los dos. Si `c` es mayor que él, también es mayor que `a`, y [se ha acabado](caso:ya-en-orden). Así trabaja la ordenación por inserción. Lo de la izquierda ya está en orden, y el número nuevo se compara primero con el último.',
        ],
      },
      {
        titulo: 'Si se empezara por a',
        parrafos: [
          'También saldría, con tres preguntas como mucho. Si `c` fuera menor que `a` se acabaría ahí, y si no, habría que preguntar también por `b`. Cambia a quién le toca la tercera pregunta. Empezando por el último se libran los que ya venían en orden, y listas casi en orden hay muchas.',
        ],
      },
      {
        titulo: 'Tres no se parten por la mitad',
        parrafos: [
          'Quedaban tres maneras. El sí deja una sola y no hay que preguntar más. El no deja dos, y hace falta [otra pregunta](si-no).',
        ],
      },
      {
        titulo: 'Con más números',
        parrafos: [
          'Si ya hay cien en orden, el nuevo puede ir en 101 sitios. La inserción pregunta por el último y, si es que no, solo se ha descartado un sitio. Por eso hace tantas. Con nueve números, en el peor caso, son 36 comparaciones, y hacen falta 19. Preguntando por el de en medio se descarta la mitad cada vez, y para los 101 sitios bastan siete. Lo que no se ahorra es moverlos para abrir el hueco.',
        ],
      },
    ],
  },

  no: {
    apartados: [
      {
        parrafos: [
          'Se llega después de cambiar los dos primeros. La fila es ahora `b`, `a`, `c`, y en medio está `a`, que es el mayor de los dos que se han comparado.',
        ],
      },
      {
        titulo: 'La misma línea del programa',
        parrafos: [
          'Al otro lado se comparan `b` y `c`, y aquí, `a` y `c`. En el programa es la misma comparación, `v[1] < v[2]`, la segunda casilla con la tercera. Las letras son los números, y los números se han movido.',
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
          'Nadie las apunta. Se notan en cómo han quedado los números y en la línea por la que va el programa, y con eso le basta para saber qué tiene que preguntar.',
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
          'Se sabe que `a` es menor que `b` y que `c` también. De ahí no sale cuál de los dos es menor. Aquí llegan 47, 61 y 52, con el menor en `a`, y también [52, 61 y 47](caso:el-ultimo-el-primero), con el menor en `c`.',
        ],
      },
      {
        titulo: 'Si no se hiciera',
        parrafos: [
          'Habría que elegir una hoja a ciegas. [Le vendría bien a un trío y mal al otro](caso:quedarse-en-dos).',
        ],
      },
      {
        titulo: 'Con otro programa',
        parrafos: [
          'Da igual qué se haya preguntado antes. Con dos preguntas se puede contestar sí y sí, sí y no, no y sí o no y no. Son cuatro finales, y los números pueden venir de seis maneras. A alguna le hace falta la tercera.{dpv p. 63}',
        ],
      },
    ],
  },

  'no-no': {
    apartados: [
      {
        parrafos: [
          '`a` ha ido hacia atrás y ya está el último. En las dos primeras casillas están `b` y `c`, que todavía no se habían comparado.',
        ],
      },
      {
        titulo: 'A cuántos les toca',
        parrafos: [
          'De las seis maneras, cuatro hacen una tercera pregunta, dos aquí y dos [al otro lado](si-no). Las otras dos acaban en la segunda. Si los números vienen al azar, son 16/6 de media, unas 2,67 preguntas.{sanders p. 107}',
        ],
      },
      {
        titulo: 'Si se puede bajar la media',
        parrafos: [
          'Con seis hojas, no. Aunque un trío pudiera acabar con una sola pregunta, las otras cinco hojas colgarían de la otra respuesta, y a dos de ellas se llegaría con cuatro. La media subiría a 3.',
        ],
      },
      {
        titulo: 'Lo que cuesta una pregunta',
        parrafos: [
          'Comparar es una instrucción. Lo caro es lo que viene detrás, porque el procesador no espera a la respuesta. Elige un camino, sigue por él y, si no era, tira lo que llevaba hecho. Cuando un programa separa los números en menores y mayores, y vienen al azar, se equivoca en la mitad.',
        ],
      },
    ],
  },

  abc: {
    apartados: [
      {
        parrafos: ['Dos síes. [Ya venían en orden](caso:ya-en-orden) y no se ha movido ninguno.'],
      },
      {
        titulo: 'La pregunta que no se hace',
        parrafos: [
          'Nadie ha comparado `a` con `c`. Si `a` va antes que `b` y `b` antes que `c`, `a` va antes que `c`, y no hace falta preguntarlo. Con un millón de números hay medio billón de parejas, y `std::sort` hace unos veinticinco millones de comparaciones. El resto lo deduce así.',
        ],
      },
      {
        titulo: 'Cuando no se puede deducir',
        parrafos: [
          'Hay comparaciones que se contradicen. En un reloj, di que una hora va antes que otra si de la primera a la segunda hay menos de seis. De las 10 a las 2 hay cuatro, de las 2 a las 6 otras cuatro, y de las 6 a las 10, también. Cada una va antes que la siguiente y [ninguna es la primera](caso:una-que-se-contradice). El programa no lo nota, y da un resultado u otro según cómo vengan.',
          'En C++, quien llama a `std::sort` tiene que darle una comparación que no haga eso.{norma §26.8.1, párr. 3 y 4}',
        ],
      },
      {
        titulo: 'Lo menos que se puede preguntar',
        parrafos: [
          'Dos que acaban juntos tienen que haberse comparado, porque entre ellos no hay ninguno que diga cuál va antes. Con tres números son dos parejas. Con un millón, 999 999, aunque ya vinieran en orden.',
        ],
      },
    ],
  },

  acb: {
    apartados: [
      {
        parrafos: [
          'Sí, no y sí. Se ha hecho un solo cambio, el de `b` por `c`. Aquí acaban [47, 61 y 52](caso:tres-preguntas).',
        ],
      },
      {
        titulo: 'Quién más acaba aquí',
        parrafos: [
          'Cualquier trío que conteste lo mismo, como 1, 900 y 30. El programa solo mira los números para compararlos. Si dos tríos dan las mismas respuestas, les hace los mismos cambios, uno por uno.',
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
          'Sí, no y no. `c` venía el último y era el menor. [Ha adelantado a los otros dos](caso:el-ultimo-el-primero), de uno en uno.',
        ],
      },
      {
        titulo: 'Cada «no» es un cambio',
        parrafos: [
          'Se pueden contar en el camino. Para llegar a [a, b, c](abc) no hay ninguno. Para [a, c, b](acb) y [b, a, c](bac) hay uno, para esta hoja y para [b, c, a](bca), dos, y para [c, b, a](cba), tres. Ese número son las parejas que venían del revés.',
        ],
      },
      {
        titulo: 'Con una lista larga',
        parrafos: [
          'Si el menor de mil viene el último, la inserción lo compara con los otros 999 y lo cambia 999 veces, aunque los demás ya estuvieran en orden.',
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
          'A esta hoja y a [a, b, c](abc) se llega con dos preguntas, y a las otras cuatro, con tres. Antes de preguntar no se sabe a cuál se va, así que lo que se puede prometer son tres. Es lo que se llama el peor caso, el camino más largo del árbol.{dpv p. 63}',
        ],
      },
      {
        titulo: 'Los que empatan',
        parrafos: [
          'También llegan aquí [47, 47 y 61](caso:dos-iguales). Salen en orden, y los dos 47 se han cambiado el uno por el otro. Si solo son números no se nota. Si son los minutos de dos corredores, el que estaba apuntado primero sale ahora el segundo.',
        ],
      },
    ],
  },

  bca: {
    apartados: [
      {
        parrafos: [
          'No, no y sí. `a` venía el primero y era el mayor. [Ha acabado el último](caso:el-primero-el-ultimo), con dos cambios.',
        ],
      },
      {
        titulo: 'Cuántas hojas caben',
        parrafos: [
          'Cada pregunta que se añade puede doblar los finales. Con una hay dos, con dos hay cuatro y con tres, ocho. Hacen falta seis, sobran dos, y por eso a dos hojas se llega una pregunta antes.',
        ],
      },
      {
        titulo: 'Con cuatro números',
        parrafos: [
          'Pueden venir de 24 maneras. Con cuatro preguntas hay 16 finales, y no llegan. Con cinco hay 32. No se puede escribir un programa que ordene siempre cuatro números con cuatro comparaciones.',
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
          'Tres noes. [Venían justo del revés](caso:al-reves), y se han comparado y cambiado las tres parejas que hay.',
        ],
      },
      {
        titulo: 'El peor caso de la inserción',
        parrafos: [
          'Con más números pasa igual. Si vienen del revés los compara todos con todos. Con cuatro son 6 comparaciones y con nueve, 36. Con tres no se nota, porque hacen falta tres de todas maneras.',
        ],
      },
      {
        titulo: 'Con menos preguntas',
        parrafos: [
          'Para cuatro números bastan 5. Se ordenan dos parejas, con una pregunta cada una, y se juntan con otras tres como mucho.{sanders p. 108} Al juntarlas se comparan los primeros de cada una y se aparta el menor. De los que van detrás ya se sabe que son mayores.',
        ],
      },
      {
        titulo: 'Un árbol para cada programa',
        parrafos: [
          'Ordenar por mezcla es otro árbol, con otras preguntas en otro orden. Las hojas tienen que ser, por lo menos, tantas como maneras de venir, y de ahí no se libra ninguno que compare.',
        ],
      },
    ],
  },
};
