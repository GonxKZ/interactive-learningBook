/**
 * Lo que se lee de cada pieza. Los números del círculo son los del ejemplo `repartir-datos/chord`, y los caminos, los que
 * da su `busca` con cada clave, con un nodo de menos o con uno más.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  chord: '16_pap_2001_stoica_morris_karger_chord_sigcomm',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  circulo: {
    apartados: [
      {
        parrafos: [
          'Son dieciséis números puestos en redondo, del 0 al 15, y después del 15 otra vez el 0. Las seis torres son los nodos, que es como se llama aquí a cada máquina. Los peldaños que suben hasta una torre son las claves que guarda, además de la de su mismo número.',
          'El número de un nodo sale de pasar su dirección por una función hash, y el de una clave, de pasar la clave por la misma función.{chord §4.2, p. 3} Por eso cada uno cae donde le toca, y no están a la misma distancia unos de otros.',
        ],
      },
      {
        titulo: 'De quién es cada clave',
        parrafos: [
          'Una clave es del primer nodo que se encuentra andando hacia delante desde ella, y si hay uno en su mismo número, de ese.{chord §4.2, p. 3} La 12 es del 14, y la 14 también. Con los números en fila, la 15 se quedaría sin dueño, porque el último nodo es el 14, pero en redondo se sigue andando y el primero que aparece es [el 0](circulo/n0).',
        ],
      },
      {
        titulo: 'Entra uno y se mueven dos claves',
        parrafos: [
          'Si [el nuevo cae en el 13](caso:entra-el-13), se queda con la 12 y la 13, que eran del 14, y las otras catorce siguen donde estaban. Cuando se vaya, lo suyo pasará otra vez al siguiente y lo de los demás tampoco se tocará.{chord §4.2, p. 3}',
          'Lo primero que se le ocurre a cualquiera es dividir la clave entre el número de nodos y quedarse con el resto. Con esa cuenta, al pasar de seis nodos a siete solo se quedarían en su sitio de la 0 a la 5, y habría que mover las otras diez.',
        ],
      },
      {
        titulo: 'Dieciséis son muy pocos',
        parrafos: [
          'Dos nodos podrían sacar el mismo número, y para que eso casi no pueda pasar se usan números mucho más largos.{chord §4.2, p. 3} Los del programa de este capítulo son de 32 bits, así que su círculo tiene más de cuatro mil millones de sitios.',
        ],
      },
    ],
  },

  'circulo/n3': {
    apartados: [
      {
        parrafos: [
          'Guarda la 1, la 2 y la 3, y es quien hace las preguntas en casi todo lo que vas a ver.',
          'En las cuatro filas de [su tabla](dedos) tiene apuntado cuál es el nodo siguiente y quién hay a dos, a cuatro y a ocho posiciones. Como las dos primeras llevan al mismo, solo salen tres de los otros cinco nodos. Faltan el 14 y el 0.',
        ],
      },
      {
        titulo: 'Por qué no los apunta a todos',
        parrafos: [
          'Siendo seis los podría apuntar a todos. Si fueran un millón tendría que guardar un millón de direcciones, y enterarse cada vez que alguien enciende o apaga su ordenador, y de eso es de lo que se libra Chord.{chord §4, p. 3} Cuando uno se va, se enteran los pocos que lo tenían apuntado.',
        ],
      },
      {
        titulo: 'Una vuelta entera para acabar en casa',
        parrafos: [
          'Le piden [la 2](caso:busca-la-2), que la tiene él, y aun así pregunta por todo el círculo, porque lo único que mira es si la clave cae entre él y el siguiente, y la 2 le queda a la espalda.',
          'Se arregla con un número más. Cada nodo sabe también cuál es el anterior{chord §4.4, p. 5}, que para el 3 es el 0, y como todo lo que haya desde el 1 hasta el 3 es suyo, basta mirarlo antes de preguntar a nadie.',
        ],
      },
    ],
  },

  'circulo/n5': {
    apartados: [
      {
        parrafos: ['Guarda la 4 y la 5. Es el siguiente al 3, el primero que aparece andando hacia delante.'],
      },
      {
        titulo: 'Con los siguientes ya se llega',
        parrafos: [
          'Aunque cada nodo conociera solo al siguiente, [se encontraría cualquier clave](caso:sin-dedos). El 3 pregunta al 5, el 5 lleva [al 8](circulo/n8), y así de uno en uno hasta dejar la clave atrás. Para la 15 son cinco saltos.',
          'Lo malo es el tamaño. Puede hacer falta pasar por todos los nodos{chord §4.3, p. 4}, y de media se pasa por la mitad, porque la clave puede caer en cualquier sitio. En un círculo de 4096 serían unas dos mil preguntas, y si cada una tarda 50 ms en ir y volver, encontrar un archivo llevaría más de minuto y medio.',
        ],
      },
      {
        titulo: 'El 3 se queda sin siguiente',
        parrafos: [
          '[Si el 5 se apaga](caso:se-apaga-el-5), la primera fila del 3 ya no lleva a ningún sitio. Para eso cada nodo apunta aparte a unos cuantos de los que le siguen, por orden, y cuando el primero no contesta usa el segundo.{chord §5.2, p. 8} Después del 5 viene el 8, así que desde ese momento la 4 y la 5 son suyas.',
        ],
      },
      {
        titulo: 'El 8 es el dueño, y quizá no las tenga',
        parrafos: [
          'Chord solo dice de quién es una clave{chord §1, p. 1}, y de que no se pierda lo que había dentro se encarga el programa que lo usa. Lo normal es que guarde copias de cada cosa en los nodos que siguen al dueño{chord §5.2, p. 8}, porque si el dueño falta le toca al primero de ellos.',
        ],
      },
    ],
  },

  'circulo/n8': {
    apartados: [
      {
        parrafos: ['Guarda la 6, la 7 y la 8. El 3 llega a él con [el dedo de cuatro](dedos/cuatro).'],
      },
      {
        titulo: 'Un rodeo que hace falta',
        parrafos: [
          'Cuando [el 3 busca la 10](caso:busca-la-10), que es del 11, le pregunta al 8, y eso que al 11 lo tiene apuntado. Lo que no sabe el 3 es si entre el 8 y el 11 hay alguien, porque con un nodo en el 10 la clave sería de ese otro.',
          'El 8 sí lo sabe. Su siguiente es el 11, así que en el 9 y en el 10 no hay nadie, y la 10 es del 11.',
        ],
      },
      {
        titulo: 'Todas las búsquedas acaban igual',
        parrafos: [
          'La última pregunta se la lleva el último nodo que hay antes de la clave. Como sabe cuál es su siguiente, puede asegurar que la clave cae entre los dos y que ese es el dueño{chord §4.3, p. 4}, así que el último salto se da siempre con [la primera fila](dedos/uno) de una tabla.',
        ],
      },
    ],
  },

  'circulo/n11': {
    apartados: [
      {
        parrafos: [
          'Guarda la 9, la 10 y la 11. Está enfrente del 3, a ocho posiciones, y es lo más lejos que llega el 3 de un salto.',
        ],
      },
      {
        titulo: 'Tiene su propia tabla',
        parrafos: [
          'Es la que se mira cuando la pregunta llega a él. Pide el 12, el 13, el 15 y el 3, y le salen [el 14](circulo/n14), otra vez el 14, [el 0](circulo/n0) y el 3. Aquí sí están los dos que faltaban en la del 3.',
          'Por eso sirve de algo preguntar. Todos conocen mejor lo que tienen cerca que lo que tienen lejos{chord §4.3, p. 4}, y cada nodo al que se llega está más cerca de la clave que el de antes.',
        ],
      },
      {
        titulo: 'El 3 pierde su mejor dedo',
        parrafos: [
          'Con [el 11 apagado](caso:se-apaga-el-11), el 3 espera un rato, da la respuesta por perdida y prueba con uno más corto, el que lleva al 8.{chord §5.2, p. 8} En ese salto avanza menos, y desde el 8 se llega igual. La 9, la 10 y la 11 pasan al siguiente, que es el 14.',
          'Lo que cuesta es la espera. Uno que funciona contesta enseguida, y para dar a otro por apagado hay que dejar pasar bastante más tiempo, no sea que solo vaya lento.',
        ],
      },
    ],
  },

  'circulo/n14': {
    apartados: [
      {
        parrafos: [
          'Guarda la 12, la 13 y la 14. Es el último antes de dar la vuelta, y como su siguiente es el 0, es quien sabe de quién es [la 15](clave).',
        ],
      },
      {
        titulo: 'Alguien se mete en medio',
        parrafos: [
          'Cuando [entra el 13](caso:entra-el-13), lo único que trae es la dirección de uno cualquiera de los que ya están, y le pide que busque el 13 como si fuera una clave. Le contestan que es del 14, así que ese va a ser su siguiente, y se presenta a él.',
          'Falta que lo sepa el 11, y a ese no le avisa nadie. Se entera porque cada nodo le pregunta cada poco a su siguiente quién va antes que él{chord §5.1, p. 7}, y cuando el 14 le contesta que el 13, lo pone en [su primera fila](dedos/uno).',
        ],
      },
      {
        titulo: 'Mientras el 11 no lo sabe',
        parrafos: [
          'Quien busque la 12 llega al 11, y el 11 lo manda al 14, que ya se la ha pasado al 13. La búsqueda sale mal, pero el programa ve que ahí no está y puede volver a preguntar un momento después, porque el siguiente de cada uno es lo primero que se arregla.{chord §5.1, p. 7}',
        ],
      },
    ],
  },

  'circulo/n0': {
    apartados: [
      {
        parrafos: [
          'Guarda la 15 y la 0, una a cada lado del sitio en el que se acaban los números. En él termina [la búsqueda de la 15](caso:busca-la-15), y quien lleva hasta él es [el 14](circulo/n14).',
        ],
      },
      {
        titulo: 'No hay ningún 19',
        parrafos: [
          'El dedo más largo del 11 pide 11 + 8 = 19. Se le quita una vuelta, 19 − 16, y queda el 3.',
          'Una máquina que use cuatro bits no tiene que restar nada, porque el 19 en binario es 10011, el primer bit no le cabe, y lo que queda es 0011, que es el 3. En el programa del capítulo eso lo hace el `% 2 ** bits`.',
        ],
      },
      {
        titulo: 'Donde se equivoca el que lo programa',
        parrafos: [
          'Para saber si la 15 cae entre el 14 y el 0, lo primero que sale es comprobar que 14 < 15 y que 15 ≤ 0. Lo segundo es falso, y aun así la 15 está en medio.',
          'Cuando el final del tramo es menor que el principio, el tramo pasa por el cero, y ahí vale con una de las dos cosas, que la clave sea mayor que el 14 o que no pase del 0. Si se olvida, todo va bien hasta que alguien busca justo en ese trozo del círculo.',
        ],
      },
    ],
  },

  dedos: {
    apartados: [
      {
        parrafos: [
          'Aquí está lo que tiene apuntado [el 3](circulo/n3). Cada fila es un dedo, y dice primero lo lejos que señala, después el número al que cae y al final el primer nodo que hay desde ahí. El abanico del centro del círculo es la misma tabla, con el trozo que cubre cada dedo.',
        ],
      },
      {
        titulo: 'Por qué va doblando',
        parrafos: [
          'Con un dedo para cada distancia harían falta quince filas, y eso es conocer el círculo entero. Doblando salen cuatro para 16 números y doce para 4096, porque cada vez que el círculo se hace el doble de grande, la tabla crece una fila.',
          'Y aun así se llega pronto. El dedo más largo que no se pase de la clave recorre más de la mitad de lo que falta hasta el último nodo que hay antes de ella.{chord §4.3, p. 5} [Para la 15](caso:busca-la-15) ese nodo es el 14, y está a once posiciones. Con un salto quedan tres, y con otro ya se ha llegado.',
        ],
      },
      {
        titulo: 'Una tabla vieja también vale',
        parrafos: [
          'Cada nodo repasa su tabla de vez en cuando, una fila cualquiera cada vez.{chord §5.1 y figura 7, p. 7} Mientras no le toca, una fila puede llevar a uno que ya no es el primero de su trozo. La búsqueda avanza igual, porque ese nodo tiene su propia tabla y continúa con ella, aunque se tarde algo más.{chord §5.1, p. 7}',
        ],
      },
      {
        titulo: 'No dice dónde está nada',
        parrafos: [
          'Puedes leer las cuatro filas y no vas a encontrar de quién es la 15. Lo que sale es a quién preguntar para quedarse más cerca.',
        ],
      },
    ],
  },

  'dedos/uno': {
    apartados: [
      {
        parrafos: [
          'Pide el 4, y el primero que hay desde ahí es [el 5](circulo/n5). Es el nodo siguiente, y su trozo del abanico es de una sola posición.',
        ],
      },
      {
        titulo: 'La única que tiene que estar bien',
        parrafos: [
          'Con las otras tres mal se llega igual, de uno en uno. Si está mal esta, la búsqueda puede acabar en uno que no es el dueño.{chord §5.1, p. 7} Le pasa al 11 cuando [entra el 13 y él no se ha enterado](caso:entra-el-13).',
        ],
      },
      {
        titulo: 'Y la que lleva repuestos',
        parrafos: [
          'Si [el 5 se apaga](caso:se-apaga-el-5), el 3 necesita saber quién va después, y como de las otras filas no lo puede sacar, guarda aparte los tres que le siguen, que ahora son el 5, el 8 y el 11.{chord §5.2, p. 8} Para quedarse sin salida tendrían que apagarse los tres antes de que le diera tiempo a buscar otros.',
        ],
      },
    ],
  },

  'dedos/dos': {
    apartados: [
      {
        parrafos: ['Pide el 5. En el 5 hay un nodo, así que sale el mismo que en [la primera](dedos/uno).'],
      },
      {
        titulo: 'Parece que sobra',
        parrafos: [
          'Con los seis nodos que hay, esta fila no añade nada a la primera. Pero si entrara uno en el 4, la primera fila pasaría a llevar al 4 y esta seguiría llevando al 5, porque son dos preguntas distintas que hoy tienen la misma respuesta.',
          'En otro nodo puede ser la que haga falta. Cuando el 11 recibe [la pregunta por la 15](caso:busca-la-15), salta con la suya de dos, que pide el 13 y lleva al 14.',
        ],
      },
      {
        titulo: 'En un círculo grande sobran más',
        parrafos: [
          'En el que se monta más abajo hay 4096 nodos repartidos entre 4 294 967 296 números, y entre uno y el siguiente queda de media un hueco de más de un millón. Los dedos de 1, de 2, de 4 y así hasta el de medio millón caen casi siempre dentro de ese hueco, y llevan todos al siguiente. Son unas veinte filas de las 32.',
        ],
      },
    ],
  },

  'dedos/cuatro': {
    apartados: [
      {
        parrafos: [
          'Pide el 7. Como ahí no hay nadie, vale el primero que haya después, que es [el 8](circulo/n8). El dedo es de cuatro y el salto acaba siendo de cinco.',
        ],
      },
      {
        titulo: 'Le toca cuando el de ocho se pasa',
        parrafos: [
          'Para [la 10](caso:busca-la-10), ir al 11 dejaría la clave atrás, y para volver a ella habría que dar la vuelta entera. También se usa cuando [el 11 no contesta](caso:se-apaga-el-11).',
        ],
      },
      {
        titulo: 'En el 6 podría haber alguien',
        parrafos: [
          'Si hubiera un nodo en el 6, el 3 no lo sabría. Esta fila ha preguntado desde el 7, y la de antes desde el 5, donde encontró uno y ya no siguió, así que un nodo en el 6 no sale en ninguna. Para llegar a él habría que preguntarle al 5, que lo tendría en su primera fila.',
        ],
      },
    ],
  },

  'dedos/ocho': {
    apartados: [
      {
        parrafos: [
          'Pide el 11, justo enfrente, y [ahí hay un nodo](circulo/n11). Si no lo hubiera, valdría el siguiente, que está aún más lejos, de modo que con este dedo se avanza siempre ocho o más.',
        ],
      },
      {
        titulo: 'Medio círculo para él solo',
        parrafos: [
          'Su trozo va de la 11 a la 2, que son ocho posiciones, mientras que los otros tres se reparten siete, de la 4 a la 10. Si se piden claves al azar, la mitad de las búsquedas del 3 empiezan por aquí. Así empieza [la de la 15](caso:busca-la-15), y también [la de la 2](caso:busca-la-2), que cae en la otra punta de su trozo.',
        ],
      },
      {
        titulo: 'Por qué no hay otro más largo',
        parrafos: [
          'El que vendría después sería de dieciséis, que es una vuelta entera, y volvería a llevar al 3.',
        ],
      },
    ],
  },

  clave: {
    apartados: [
      {
        parrafos: [
          'Lo que se busca tiene un nombre, que puede ser el de un archivo o el de una página. Se pasa por la función hash y sale un número, que aquí ha sido el 15. Con eso se sabe por dónde cae en el círculo, y falta saber cuál es el primer nodo que hay desde ahí. Es lo único que contesta Chord.{chord §1, p. 1}',
        ],
      },
      {
        titulo: 'Cada vez más cerca',
        parrafos: [
          'En oro va lo que falta, contado en el centro y marcado por el borde. [El 3 empieza a doce posiciones](caso:busca-la-15), con un salto se queda a cuatro y con el siguiente a una. Desde ahí, [el 14](circulo/n14) ya sabe la respuesta.',
        ],
      },
      {
        titulo: 'Hacia atrás estaba más cerca',
        parrafos: [
          'Andando hacia atrás, del 3 a la 15 hay cuatro posiciones, y su dueño es el nodo anterior al 3. Aun así se dan tres cuartos de vuelta, porque los dedos solo señalan hacia delante.',
          'Que el 3 conozca al 0 tampoco le ahorra el viaje. Le faltaría saber quién va antes que el 0, porque si hubiera un nodo en el 15 la clave sería de ese.',
        ],
      },
    ],
  },
};
