/**
 * Lo que se lee de cada pieza. Lo que hay en las casillas lo calcula `casos.ts` con las dos cuentas de
 * `consultas-de-intervalo/fenwick`. Lo que cuesta un año de minutos, en cuántas casillas está cada número y lo que lee otro
 * hilo a mitad de un cambio lo vuelve a contar `pruebas/laminas/lam-fenwick-por-bits.prueba.ts`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  tr88: 'fenwick-1993-bit-tr88',
  tr110: 'fenwick-1995-bit-tr110',
  cpalg: 'cpalg-2026-fenwick_tree_bit',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  numeros: {
    apartados: [
      {
        parrafos: [
          'Dieciséis números en fila. Aquí son las primeras cifras de pi, y en la tienda del capítulo serían lo vendido en dieciséis minutos. Se van a pedir a menudo dos cosas, sumar un tramo y cambiar un número.',
        ],
      },
      {
        titulo: 'O se cambia barato o se suma barato',
        parrafos: [
          'Si se guardan tal cual, cambiar uno es una escritura, y sumar [los trece primeros](caso:sumar-trece), trece lecturas. Si en cada sitio se apunta lo que suman todos hasta él, esa suma se lee de una vez, pero si cambia el quinto se corrigen doce totales, el suyo y los once de detrás. [Las casillas](casillas) que hay encima se quedan a medio camino. Con ellas son tres lecturas para esa suma y cuatro correcciones para ese cambio.',
        ],
      },
      {
        titulo: 'El programa no los tiene',
        parrafos: [
          'Están dibujados para poder seguir las cuentas, pero el árbol solo guarda las casillas. [Quien pida el octavo](caso:uno-suelto) tiene que sacarlo restando, 31 − 2 − 14 − 9, que son 6, con cuatro lecturas donde en la lista bastaba una. El octavo es de los malos, porque se lee una casilla y otra más por cada cero en que acabe la posición, y 01000 acaba en tres. Los impares salen con una sola, y la media no llega a dos.{tr88 p. 5}',
          'En el programa del capítulo, `cambia` pide lo que hay que sumarle a un número, y no su valor nuevo, porque no sabe cuánto valía. Quien quiera dejar el quinto en 8 y escriba `cambia(t, 5, 8)` se encuentra con un 13. Antes hay que sacar el 5 que había, y sumar solo los 3 que faltan.',
        ],
      },
      {
        titulo: 'A mitad de un cambio',
        parrafos: [
          '[Cuando el quinto pasa de 5 a 8](caso:cambiar-el-cinco) hay que sumarle 3 a cada casilla que lo lleva, una detrás de otra, y mientras tanto unas ya los tienen y otras no. Si en ese momento otro hilo pregunta por los que van del séptimo al decimotercero, donde el quinto ni siquiera está, puede llevarse 35 en vez de 38, porque en la 6 ya están los 3 de más y en la 8 todavía no. Con varios hilos hay que impedir que se pregunte mientras se cambia.',
        ],
      },
      {
        titulo: 'Guardar escalones',
        parrafos: [
          'En vez de las cantidades se puede guardar cuánto sube o baja cada una respecto a la anterior. [Para subir uno del quinto al décimo](caso:un-tramo-de-golpe) se apunta un 1 en el 5 y un −1 en el 11, y lo que vale un sitio es la suma de los escalones que hay hasta él.{cpalg «Range Update and Point Query»} Un tramo se cambia con dos apuntes, por largo que sea, aunque ahora hay que sumar para leer un solo valor.',
        ],
      },
    ],
  },

  casillas: {
    apartados: [
      {
        parrafos: [
          'Dieciséis casillas, una por número, así que no ocupan más que la lista. En cada una está la suma de un tramo que acaba en ella, y ese tramo es de 1, de 2, de 4, de 8 o de 16 números.{tr88 figura 1, p. 1} [La 12](casillas/de-cuatro), por ejemplo, lleva los cuatro que van del noveno al duodécimo.',
          'Esta manera de repartir las sumas la ideó Peter Fenwick en 1993 para un compresor de textos, que con cada letra que lee tiene que sumar un tramo y cambiar un número.{tr88 pp. 1 y 2}',
        ],
      },
      {
        titulo: 'Trece son ocho, cuatro y uno',
        parrafos: [
          'Cualquier número es una suma de potencias de dos distintas, y una suma larga se puede partir de la misma manera.{tr88 p. 1} Los trece primeros son un tramo de ocho, otro de cuatro y uno suelto, y [los tres están ya hechos](caso:sumar-trece). Con un millón de números no hacen falta nunca más de diecinueve tramos.',
        ],
      },
      {
        titulo: 'Para un tramo de en medio, dos sumas',
        parrafos: [
          'No hay ninguna casilla que empiece en el 4. [Del cuarto al decimotercero](caso:un-tramo) se suman los trece primeros, se suman aparte los tres de delante y se resta, 61 − 8, que son 53. Con el mínimo no vale. El menor de los trece es un 1 y el menor de los tres, otro 1, y con eso no se sabe cuál es el de los diez que quedan.{cpalg «Finding minimum»} Para eso está el árbol de segmentos, un poco más adelante en el capítulo.',
        ],
      },
      {
        titulo: 'Llenarlas de una pasada',
        parrafos: [
          'Metiendo los números de uno en uno, como si fueran dieciséis cambios, son 48 sumas. [Pasando una sola vez](caso:llenar) son 31, porque cuando le toca a una casilla ya le han llegado todos los de su tramo menos el último. Se lo suma y le da el total a la siguiente que los lleva.{cpalg «Linear construction»} Con los 525 600 minutos de un año son 1 051 196 sumas en vez de 5 512 560.',
        ],
      },
      {
        titulo: 'En cuántas está cada número',
        parrafos: [
          'Hasta el cuarto renglón, cada uno tiene la mitad de casillas que el de abajo y son el doble de largas, de modo que todos cubren la mitad de los números. El de arriba los cubre todos con una sola. Con cuatro renglones que tienen a la mitad de los números y uno que los tiene a todos, cada número está en tres casillas de media, y esas son las que se corrigen cuando cambia.',
        ],
      },
    ],
  },

  'casillas/impares': {
    apartados: [
      {
        parrafos: [
          'La 1, la 3, la 5 y así hasta la 15. Su tramo es de un solo número, de modo que en ellas está ese número tal cual. Son la mitad de las casillas.',
        ],
      },
      {
        titulo: 'La suma más larga empieza aquí',
        parrafos: [
          '[Para los quince primeros](caso:quince-y-dieciseis) se lee la 15, que lleva uno, la 14, que lleva dos, la 12, que lleva cuatro, y la 8, que lleva ocho. Ninguna otra posición necesita tantas lecturas. Con un número más se acaba antes, porque [la 16](casillas/dieciseis) los tiene todos.',
        ],
      },
      {
        titulo: 'El cambio que más casillas toca',
        parrafos: [
          '[Si cambia el primero](caso:el-que-mas-toca) hay que corregir la 1, la 2, la 4, la 8 y la 16, una en cada renglón. Los demás tocan menos, y con el decimosexto basta una.',
        ],
      },
      {
        titulo: 'Un error que tarda un paso en verse',
        parrafos: [
          'En una posición impar, quitar el último uno es lo mismo que restar 1, así que quien escriba siempre `k - 1` acierta la primera vez. De la 13 llega a la 12, que es la que toca. [Después llega a la 11](caso:de-uno-en-uno), que ya estaba dentro de la 12, y al final le salen 120 donde había 61, con el primer número contado cuatro veces.',
        ],
      },
    ],
  },

  'casillas/de-dos': {
    apartados: [
      {
        parrafos: [
          'La 2, la 6, la 10 y la 14 llevan dos números cada una. La 6 lleva el quinto y el sexto, que valen 5 y 9 y juntos son 14.',
        ],
      },
      {
        titulo: 'En la 6 no están los seis primeros',
        parrafos: [
          'De los seis primeros, cuatro ya están juntos en [la 4](casillas/de-cuatro), y si se repitieran en la 6 habría que corregir las dos cada vez que cambiara uno. Cuando hacen falta los seis, que suman 23, se juntan la 6 y la 4, 14 + 9.',
        ],
      },
      {
        titulo: 'Cómo se sabe que son dos',
        parrafos: [
          '6 es 00110, y [su último uno](posicion/ultimo-uno) vale 2. Ese 2 es el largo del tramo, que empieza por tanto en el 5. A la 2, que es 00010, a la 10 y a la 14 les pasa lo mismo, y por eso están las cuatro en el mismo renglón.',
        ],
      },
      {
        titulo: 'Cuando le llega un cambio',
        parrafos: [
          '[El quinto sube 3](caso:cambiar-el-cinco) y la primera que se corrige es la 5. Detrás va la 6, porque 5 más su último uno son 6, y después [la 8](casillas/ocho), porque 6 más el suyo son 8. A la 7 no se va. Está en medio, pero solo lleva el séptimo. De las otras tres se pasa a la 4, a la 12 y a la 16.',
        ],
      },
    ],
  },

  'casillas/de-cuatro': {
    apartados: [
      {
        parrafos: [
          'Aquí cada casilla lleva cuatro números. En la 4 están los cuatro primeros, que suman 9, y en la 12, los que van del noveno al duodécimo, que suman 21. Los doce primeros suman 52, y para tenerlos [hay que añadirle a la 12 lo de la 8](caso:sumar-doce).',
        ],
      },
      {
        titulo: 'Un tramo empieza donde acaba el otro',
        parrafos: [
          '12 es 01100, y sin su último uno se queda en 01000, que es 8. Ahí acaba lo que falta por sumar, y el tramo de la 12 empieza justo detrás. Con todas las casillas ocurre igual, y por eso al juntarlas no se repite ningún número ni se queda ninguno fuera.',
        ],
      },
      {
        titulo: 'Cada una entra en cuatro sumas',
        parrafos: [
          'A la 4 la leen las sumas que acaban entre el 4 y el 7, y a la 12, las que acaban entre el 12 y el 15. Para los once primeros la 12 no sirve, porque lleva también el duodécimo, y hay que ir a la 11, a la 10 y a [la 8](casillas/ocho).',
        ],
      },
      {
        titulo: 'Cuatro sitios descartados con una lectura',
        parrafos: [
          '[Se busca dónde se llega a 40](caso:buscar-la-mitad), que es la mitad de todo. En los ocho primeros van 31 y faltan 9. En la 12 hay 21, más de los que faltan, así que el sitio es uno de los cuatro que lleva. Los que van detrás, del decimotercero en adelante, ya no se miran.',
        ],
      },
    ],
  },

  'casillas/ocho': {
    apartados: [
      {
        parrafos: [
          'La mitad de la lista en un número. Lleva los ocho primeros, que suman 31, y la leen todas las sumas que acaban entre el 8 y el 15. En todas ellas es la última lectura.',
        ],
      },
      {
        titulo: 'Qué habría que leer si no estuviera',
        parrafos: [
          'Al [sumar trece](caso:sumar-trece) esta casilla pone ocho números de una vez. Sin ella habría que leer la 4, la 6 y la 7, y todavía faltaría el octavo, que solo está en [la 16](casillas/dieciseis), mezclado con los otros quince.',
        ],
      },
      {
        titulo: 'Detrás de ella va siempre la 16',
        parrafos: [
          'Cualquiera de los ocho primeros que cambie obliga a corregirla. Su último uno vale 8, y 8 + 8 son 16, así que el cambio acaba en la casilla de arriba, [venga de donde venga](caso:cambiar-el-cinco).',
        ],
      },
      {
        titulo: 'Avanzar solo si no se llega',
        parrafos: [
          'Si el noveno y el décimo valieran 0, hasta el 8, hasta el 9 y hasta el 10 se llevaría lo mismo, 31. [Se busca el 31](caso:con-dos-ceros), y el programa de 1993 avanza mientras no se pase, de modo que deja atrás el 8, deja atrás los dos ceros y contesta el décimo. Fenwick avisaba de que fallaba con los ceros y no le veía un arreglo eficiente.{tr88 p. 6} El arreglo lo publicó en 1995, y es avanzar solo si todavía no se llega. Entonces sale el octavo.{tr110 pp. 2 y 3}',
        ],
      },
    ],
  },

  'casillas/dieciseis': {
    apartados: [
      {
        parrafos: [
          'Todos los números en una casilla, 80 en total. Si se piden [los dieciséis](caso:quince-y-dieciseis) no hay que leer ninguna otra.',
        ],
      },
      {
        titulo: 'Siempre hay que corregirla',
        parrafos: [
          'Se cambie el que se cambie, esta casilla lo lleva. [Con el decimosexto](caso:el-que-mas-toca) es la única que se toca, y con los demás es la última. Cuando varios hilos cambian números a la vez, acaban todos escribiendo aquí, aunque cada uno cambie uno distinto, y se estorban.',
        ],
      },
      {
        titulo: 'La primera que se desborda',
        parrafos: [
          'La suma más grande es la que antes deja de caber, y el total del año de la tienda, en céntimos, ya no cabe en un entero de 32 bits. Con enteros sin signo el árbol aguanta, porque solo hace sumas y restas. Mientras quepa lo que se pide sale bien, aunque esta casilla haya dado la vuelta.',
        ],
      },
      {
        titulo: 'Cuando no está',
        parrafos: [
          '[Si solo hay doce números](caso:doce-casillas) no existe la casilla 16, y el total se saca de [la 12](casillas/de-cuatro) y la 8. El programa es el mismo. Al corregir, detrás de la 8 tocaría la 16, y como cae fuera, el bucle se acaba ahí. En el artículo de Fenwick las posiciones van de la 0 a la 15, y el 16 solo aparece en el dibujo de los cambios, como una raíz imaginaria de la que cuelgan todas menos la 0.{tr88 p. 4}',
        ],
      },
    ],
  },

  posicion: {
    apartados: [
      {
        parrafos: [
          'Debajo de cada columna está su número, y encima, ese mismo número en binario, escrito de abajo arriba. El renglón de abajo es el del 1, y hacia arriba van el del 2, el del 4, el del 8 y el del 16.',
        ],
      },
      {
        titulo: 'Leer una suma en el dibujo',
        parrafos: [
          'Coge la columna del 13, que tiene unos en los renglones del 1, del 4 y del 8. En cada uno de esos renglones, la primera casilla que se encuentra yendo hacia la izquierda es la que hace falta, y son [la 13, la 12 y la 8](caso:sumar-trece). Se leen tantas como unos tenga la posición, que de media son la mitad de los bits.{tr88 p. 3}',
        ],
      },
      {
        titulo: 'Sin un solo puntero',
        parrafos: [
          'En un árbol corriente, cada nodo guarda dónde están los que cuelgan de él. En este, el sitio siguiente se calcula con la posición, y en la memoria no hay más que sumas. Con enteros de 16 bits son 2 bytes por letra, y los otros tres programas con los que Fenwick comparó el suyo gastan 4, 6 y 8.{tr88 pp. 7 y 8}',
        ],
      },
      {
        titulo: 'Con un año de minutos',
        parrafos: [
          'Las posiciones llegan hasta 525 600, que son veinte bits. Para sumar se leen diecinueve casillas como mucho, y para cambiar un minuto se corrigen veinte, también como mucho. Con la lista habría que leer hasta 525 600 números, y con los totales, corregir otros tantos.',
        ],
      },
      {
        titulo: 'Cambiar el sitio 0 no se acaba nunca',
        parrafos: [
          'En la columna del 0 no hay ningún uno ni ninguna casilla. [Pedir los 0 primeros](caso:la-casilla-cero) es no leer nada, y da 0, que está bien. Si se manda cambiar ese sitio, para seguir hay que sumarle [su último uno](posicion/ultimo-uno), que no tiene, y 0 + 0 es otra vez 0. En los lenguajes en que las listas empiezan en el 0 se suma 1 a la posición antes de entrar. Fenwick guardaba la casilla 0 aparte.{tr88 p. 4}',
        ],
      },
    ],
  },

  'posicion/ultimo-uno': {
    apartados: [
      {
        parrafos: [
          'En cada número, el uno que está más a la derecha va en una ficha negra. Como aquí se escriben de abajo arriba, es el más bajo de su columna. Con los ceros que lleva detrás vale 1, 2, 4, 8 o 16, y esos son los números que suma [la casilla](casillas) que tiene encima.',
        ],
      },
      {
        titulo: 'También dice adónde ir',
        parrafos: [
          'Si se está sumando hay que quitarlo. De 13 se pasa así a 12, y [de 12 a 8](caso:sumar-doce), donde acaba lo que falta. Si se está cambiando hay que sumarlo, y [de 5 se pasa a 6, de 6 a 8 y de 8 a 16](caso:cambiar-el-cinco), que son las otras tres casillas que llevan el quinto.',
        ],
      },
      {
        titulo: 'Sacarlo sin mirar los bits uno a uno',
        parrafos: [
          'Se hace `k & -k`. Para escribir un número negativo se invierten todos los bits y se suma 1, así que con 12, que es 01100, queda primero 10011 y después 10100. El único sitio en el que los dos tienen un uno es el del 4, y al juntarlos con `&` sale 00100.{tr88 p. 3} Para quitarlo no hace falta ni sacarlo antes, porque `k & (k - 1)` lo borra directamente.',
        ],
      },
      {
        titulo: 'Por qué el bucle se acaba',
        parrafos: [
          'Se quite o se sume, en la posición nueva el último uno está más arriba que en la anterior. De 13 a 12 pasa del renglón del 1 al del 4, y de 5 a 6, del renglón del 1 al del 2. Como hay cinco renglones, no puede haber más de cinco pasos, y con un millón de números no pasarían de veinte.',
        ],
      },
    ],
  },

  cuenta: {
    apartados: [
      {
        parrafos: [
          'El recuadro dorado rodea la posición en la que está el programa, y en la tira de delante se lee lo que se le ha pedido y lo que lleva sumado. En el código son dos variables, `k` y `total`.',
        ],
      },
      {
        titulo: 'No se apunta por dónde se ha pasado',
        parrafos: [
          'En un árbol con punteros suele hacer falta recordar el camino para poder volver. Aquí cada posición [sale de la anterior](posicion/ultimo-uno), y cuando llega a 0 [se ha acabado](caso:sumar-trece). Con dieciséis números o con mil millones siguen siendo dos variables.',
        ],
      },
      {
        titulo: 'El procesador se adelanta',
        parrafos: [
          'Para saber que detrás de la 13 va la 12 no hay que esperar a que llegue lo que hay en la 13, así que el procesador puede pedir las tres casillas casi a la vez. No sabe cuántas van a ser. El 13 tiene tres unos, el 12 dos y el 16 uno, y al llegar al final del bucle se equivoca a menudo. En las medidas del capítulo, un solo fallo cuesta más que seis vueltas.',
        ],
      },
      {
        titulo: 'Buscar es ir al revés',
        parrafos: [
          '[Para encontrar dónde se llega a 40](caso:buscar-la-mitad) se empieza por una casilla larga y se va bajando de renglón, con una prueba en cada uno. Hasta que no se lee no se sabe cuál es la siguiente. Si con esa ya se llega, el sitio está dentro de su tramo, y si no, detrás.',
        ],
      },
      {
        titulo: 'Parar donde se juntan los dos caminos',
        parrafos: [
          'El decimotercero es la suma hasta el 13 menos la suma hasta el 12. Como de la 13 se pasa a la 12, desde ahí los dos caminos son el mismo y lo que queda se iría al restar, de modo que basta con leer una casilla.{tr88 pp. 4 y 5} Con [el octavo](caso:uno-suelto) no se juntan hasta el 0, y hay que leer cuatro.',
        ],
      },
    ],
  },
};
