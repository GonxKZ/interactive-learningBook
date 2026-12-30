/**
 * Lo que se lee de cada pieza. Lo que lleva cada tubo es lo que escribe `caminos-y-flujos/agua`. Los números que salen de
 * probar todos los repartos, o de romper y ensanchar tubos, los vuelve a calcular `pruebas/laminas/lam-red-residual.prueba.ts`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  mit: 'mit-6046j-2015-lec13',
  dpv: 'dpv-2006-ch07',
  erickson: 'erickson-algorithms-2019',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  red: {
    apartados: [
      {
        parrafos: [
          'Una presa manda agua a una villa por ocho tubos que se juntan en cuatro nudos. En el cartel de cada tubo hay dos números. El segundo dice cuántos litros por segundo caben y no cambia, y el primero, cuántos pasan ahora, que es lo que se puede elegir.',
        ],
      },
      {
        titulo: 'Solo hay dos reglas',
        parrafos: [
          'Por un tubo no pasa más de lo que cabe, y de los nudos de en medio sale lo mismo que entra.{mit transparencia 6} A un reparto que cumple las dos se le llama flujo. Parece poco pedir, pero de las 96 000 maneras de poner litros enteros en estos tubos sin pasarse en ninguno, solo 59 cumplen también la segunda regla. En dos de ellas llegan a la villa 6 litros, y en ninguna llegan más.',
        ],
      },
      {
        titulo: 'De camino en camino',
        parrafos: [
          '[Con los tubos vacíos](caso:desde-cero) se busca por dónde llegar de la presa a la villa, se manda por ahí toda el agua que quepa y se vuelve a buscar. Son tres caminos, que traen 3 litros, 1 y 2. Para el último hay que mover agua que ya estaba puesta, y de eso se encargan [las flechas](residual) que hay encima de los tubos.',
        ],
      },
      {
        titulo: 'Por qué no se llenan todos',
        parrafos: [
          '[Con el de Arco a Dique lleno](caso:todos-llenos), a Arco le entran 4 litros y tendrían que salirle 7, y los otros 3 no están en ninguna parte. Un tubo a medias no es sitio desperdiciado. A menudo es lo que hace falta para que las cuentas salgan en sus dos extremos.',
        ],
      },
      {
        titulo: 'La otra manera de llegar a seis',
        parrafos: [
          'También [pueden bajar 3 por Canal](caso:otro-reparto) y ninguno de Arco a Dique. Mezclando los dos repartos salen más, con 2 litros y medio por Canal, por ejemplo, pero por buscar solo entre litros enteros no se pierde nada. Si en todos los tubos cabe un número entero, siempre hay un reparto máximo de números enteros.{erickson p. 334} En estos dos llevan agua 18 de los 26 caños. Con menos no se puede, porque de la presa a la villa hay por lo menos tres tubos y cada litro ocupa un caño en cada uno.',
        ],
      },
      {
        titulo: 'El tiempo no aparece',
        parrafos: [
          'Lo que se cuenta son litros por segundo, una velocidad.{mit transparencia 3} Una gota que sale ahora de la presa tarda un rato en llegar, pero si de cada nudo sale lo mismo que entra, dentro de una hora los ocho carteles seguirán igual. Por eso las mismas cuentas sirven para los trenes que pasan por una vía o para los datos que pasan por un cable.',
        ],
      },
    ],
  },

  'red/presa': {
    apartados: [
      {
        parrafos: [
          'Toda el agua sale de aquí, [4 litros hacia Arco](red/presa-arco) y 2 hacia Canal. Esos 6 son lo que vale el reparto.{mit transparencia 7}',
        ],
      },
      {
        titulo: 'Una regla que aquí no vale',
        parrafos: [
          'De la presa salen 6 litros y no entra ninguno, y en la villa es al revés. A esas dos no se les pide que salga lo mismo que entra,{erickson p. 328} porque entonces de la presa no podría salir nada y la única manera de cumplir las reglas sería dejar todos los tubos vacíos.',
        ],
      },
      {
        titulo: 'Lo que se sabe sin mirar más abajo',
        parrafos: [
          'Por sus dos tubos [caben 7 litros](caso:otros-cortes), así que a la villa no van a llegar 8, sea como sea el resto de la red. El séptimo podría salir por el de Canal, donde queda un caño vacío, y para saber si llegaría hay que seguirlo hasta el final.',
        ],
      },
      {
        titulo: 'Siguiendo las flechas',
        parrafos: [
          '[Con los 6 litros en marcha](caso:hasta-donde) se busca otro camino. Se empieza en la presa y se va pasando de nudo en nudo mientras haya una flecha que lleve a uno nuevo. Si se llega a la villa, por ahí se puede mandar más agua. Si no, los nudos por los que se ha pasado forman [un lado del corte](corte/presa).',
        ],
      },
      {
        titulo: 'Si el agua saliera de dos presas',
        parrafos: [
          'Se dibuja delante de las dos un nudo que no existe, con un tubo hacia cada una en el que quepa todo lo que esa presa pueda dar, y la red vuelve a tener un solo principio. Con varias villas se pone otro detrás de todas. Para repartir médicos entre hospitales se hacen las dos cosas, y cada médico colocado es un litro que llega al final.{erickson p. 355}',
        ],
      },
    ],
  },

  'red/arco': {
    apartados: [
      {
        parrafos: [
          'A Arco le llegan 4 litros y tiene dos salidas en las que juntas caben 7, así que aquí hay que elegir. Ahora van 3 hacia [Balsa](red/balsa) y 1 hacia Dique.',
        ],
      },
      {
        titulo: 'Cómo lo reparte se nota en la villa',
        parrafos: [
          'Si manda 3 a Dique, que es lo que hizo el primer camino, a la villa no pueden llegar más de 4 litros. Con 2 llegan 5, y con 1 o con ninguno, 6. Arco no tiene manera de saberlo, porque en los cuatro casos le sale lo mismo que le entra. Pero de Dique solo sale un tubo, y el sitio que ocupe ahí el agua de Arco no lo puede usar la de Canal.',
        ],
      },
      {
        titulo: 'Dos litros que ya iban a Dique',
        parrafos: [
          'Cuando [bajan 2 litros más por Canal](caso:dos-que-cambian-de-sitio), a Dique le entran 5 y no puede con ellos. Se le quitan 2 al tubo que viene de Arco, y entonces le sobran a Arco, que los manda hacia Balsa porque ahí cabían otros 2. Lo que sobra va pasando de un nudo al siguiente hasta que llega a la villa, y la villa sí puede quedárselo.',
        ],
      },
      {
        titulo: 'Que le llegue más no cambia nada',
        parrafos: [
          '[Con sitio para 6](caso:ensanchar-en-balde) en el tubo que viene de la presa, Arco podría recibir 2 litros más y no tendría dónde ponerlos. En el de Balsa no caben. En el de Dique sí, pero de allí no saldrían.',
        ],
      },
    ],
  },

  'red/canal': {
    apartados: [
      {
        parrafos: [
          'Canal tiene una entrada y una salida, las dos de 3 litros, y por las dos pasan 2. Aquí no hay nada que decidir.',
        ],
      },
      {
        titulo: 'Se podría borrar del plano',
        parrafos: [
          'Dos tubos seguidos, sin nada que entre o salga en medio, son como uno solo en el que quepa lo que cabe en el más estrecho. Con un tubo de 3 de la presa a Dique, la villa seguiría recibiendo 6 litros y la red tendría un nudo y un tubo menos.',
        ],
      },
      {
        titulo: 'Llegar hasta aquí no basta',
        parrafos: [
          'En la última búsqueda se llega a Canal y de ahí a Dique, porque en los dos tubos queda un caño vacío, y por eso está en [el lado de la presa](corte/presa), aunque por él ya no pueda pasar ni un litro más hacia la villa.',
        ],
      },
      {
        titulo: 'El agua que se queda sin salida',
        parrafos: [
          '[Si se rompe el tubo que va a Dique](caso:sin-canal), a Canal le puede seguir llegando agua de la presa, pero no tiene por dónde salir. Como de cada nudo tiene que salir lo que entra, no se le manda nada, y el otro tubo, que está entero, se queda también vacío.',
        ],
      },
    ],
  },

  'red/balsa': {
    apartados: [
      {
        parrafos: [
          'Por Balsa se llega a la villa sin pasar por Dique. Le entran 3 litros de Arco, y los 3 siguen hacia la villa.',
        ],
      },
      {
        titulo: 'Más salida que entrada',
        parrafos: [
          'En los dos tubos que salen de aquí caben 6 litros, y en el único que llega, 3. Por eso, todo lo que se ensanche de Balsa en adelante se queda vacío.',
        ],
      },
      {
        titulo: 'Pegada a Arco y en el otro grupo',
        parrafos: [
          'Arco y Balsa están uno al lado del otro en el dibujo, y [la cuerda](corte) pasa justo por en medio. Desde Arco no se puede cruzar, porque el tubo va lleno. Desde Dique se podría si el que los une llevara algo, porque entonces habría agua que quitarle, pero va vacío.',
        ],
      },
      {
        titulo: 'Le conviene mandarlo todo directo',
        parrafos: [
          'Por el otro tubo podría mandar 2 litros a Dique. Como de Dique a la villa ya no cabe ninguno, cada litro que se fuera por ahí [le quitaría el sitio a otro](red/balsa-dique).',
        ],
      },
    ],
  },

  'red/dique': {
    apartados: [
      {
        parrafos: [
          'A Dique llegan tres tubos y sale uno. Por los que llegan caben 9 litros, y por el que sale, 3, que es lo que pasa ahora.',
        ],
      },
      {
        titulo: 'De quién son los tres',
        parrafos: [
          'Uno viene de Arco y dos, de Canal. En [el otro reparto](caso:otro-reparto) son los tres de Canal, y para la villa es lo mismo. Lo que sale mal es que los tres sean de Arco, porque esos podían ir por Balsa y los de Canal no pueden ir por ningún otro sitio.',
        ],
      },
      {
        titulo: 'Aquí la búsqueda da la vuelta',
        parrafos: [
          'De Dique a la villa no cabe nada más, y parece que el camino se acaba. Pero de Arco baja 1 litro que [se podría quitar](residual/quitar), y por esa flecha se pasa a Arco. Allí tampoco queda sitio hacia Balsa, y solo entonces se puede decir que no hay más caminos.',
        ],
      },
      {
        titulo: 'Un caño más a la salida',
        parrafos: [
          '[Con sitio para 4](caso:ensanchar-el-que-toca) en el tubo que va a la villa, el camino que se paraba en Dique llega hasta el final, y son 7 litros. El que viene de más baja por Canal, donde quedaba un caño vacío en cada tubo.',
        ],
      },
      {
        titulo: 'Si el tope lo pusiera el nudo',
        parrafos: [
          'Imagina que en Dique hay una bomba que no puede con más de 2 litros por segundo. A la villa llegarían 5, y para calcularlo vale el mismo programa. Se parte el nudo en dos, uno al que llegan los tubos y otro del que salen, y entre los dos se pone un tubo de 2. La idea es de Ford y Fulkerson, de 1962.{erickson p. 354}',
        ],
      },
    ],
  },

  'red/villa': {
    apartados: [
      {
        parrafos: [
          'Aquí acaba el agua. Llegan [3 litros de Dique](red/dique-villa) y [3 de Balsa](red/balsa-villa), los mismos 6 que han salido de la presa.',
        ],
      },
      {
        titulo: 'Por qué no se pierde ninguno',
        parrafos: [
          'Rodea con el dedo los cuatro nudos de en medio. Dentro de ese círculo no se queda agua ni aparece, porque de cada nudo sale lo que entra, y por eso todo lo que entra en el círculo tiene que salir de él. Lo que entra es lo que manda la presa, y lo que sale, lo que recibe la villa.{mit transparencias 8 y 9}',
        ],
      },
      {
        titulo: 'Si alguien pide siete',
        parrafos: [
          'Si pides 7 litros y te dicen que no puede ser, pide también la prueba, que son dos tubos. [De Arco a Balsa pasan 3 litros](caso:por-que-basta) y de Dique a la villa otros 3. Los dos van llenos, y toda el agua de la villa pasa por uno de los dos. Para comprobarlo no hace falta saber cómo se ha encontrado el reparto.',
        ],
      },
      {
        titulo: 'Con un tubo roto no se queda seca',
        parrafos: [
          '[Si se rompe el de Dique](caso:dejarla-sin-agua) todavía llegan los 3 litros de Balsa, y rompiendo cualquier otro tampoco se queda a cero. Con dos hay cinco parejas que la dejan sin agua. La de los tubos que cruzan el corte suma 6 caños, y las otras cuatro, 7.',
        ],
      },
    ],
  },

  'red/presa-arco': {
    apartados: [
      {
        parrafos: ['Cuatro litros por cuatro caños. El primer camino puso 3, y el segundo, el que faltaba.'],
      },
      {
        titulo: 'Más ancho no trae más agua',
        parrafos: [
          'Al ver un tubo lleno dan ganas de poner otro mayor. [Con sitio para 6](caso:ensanchar-en-balde) a la villa siguen llegando 6 litros, y con un caño menos también. Que vaya lleno dice que por él no pasa ni un litro más, y de lo que ocurre más abajo no dice nada.',
        ],
      },
      {
        titulo: 'A Arco se llega por detrás',
        parrafos: [
          'Como no queda sitio, de la presa a Arco no va ninguna flecha. En la última búsqueda se llega a Arco igualmente, dando un rodeo por Canal y por Dique y entrando al revés por el tubo que baja de Arco.',
        ],
      },
      {
        titulo: 'Canal solo tapa una parte del hueco',
        parrafos: [
          'Con este roto se pierden 4 litros, y [el de Canal](red/presa-canal) pasa de llevar 2 a llevar 3, que es todo lo que le cabe. A la villa llega la mitad que antes.',
        ],
      },
    ],
  },

  'red/presa-canal': {
    apartados: [
      {
        parrafos: [
          'Lleva 2 litros y le queda un caño vacío. De los dos tubos de la presa, es el único por el que todavía podría salir algo.',
        ],
      },
      {
        titulo: 'El litro que no se manda',
        parrafos: [
          'Si se usara ese caño, a Dique le llegarían 4 litros para [un tubo de 3](red/dique-villa). Se le podría quitar a Arco el que todavía manda allí, pero Arco no tendría dónde ponerlo, porque el de Balsa va lleno, y habría que mandarle uno menos desde la presa. Lo que sale es [el otro reparto](caso:otro-reparto), con 3 litros por cada lado y los mismos 6 en la villa.',
        ],
      },
      {
        titulo: 'Hasta dónde se puede estrechar',
        parrafos: [
          'Con dos caños en lugar de tres todo sigue igual. Con uno llegan 5 litros, y sin ninguno, 4.',
        ],
      },
    ],
  },

  'red/arco-dique': {
    apartados: [
      {
        parrafos: [
          'Es el que más ha cambiado. El primer camino lo dejó con 3 litros, y el tercero le quitó 2.',
        ],
      },
      {
        titulo: 'Se podría tapar',
        parrafos: [
          'De los ocho tubos, este y [el de Balsa a Dique](red/balsa-dique) son los únicos que pueden romperse sin que la villa lo note. Arco recibiría 3 litros y los mandaría todos a Balsa, y el que falta bajaría por Canal.',
        ],
      },
      {
        titulo: 'Por qué el programa empezó por aquí',
        parrafos: [
          'Por Arco y Balsa también se llega a la villa en tres tubos, y al principio también cabían 3 litros, pero el programa coge lo primero que encuentra, y este tubo está apuntado antes que el de Arco a Balsa. He probado a apuntarlos al revés. Los caminos traen entonces 3, 1 y 2 litros sin que haya que quitarle nada a nadie, y los ocho carteles acaban igual.',
        ],
      },
      {
        titulo: 'Nunca irá lleno',
        parrafos: [
          'Caben 4 litros. Si los llevara, a Dique le entrarían por lo menos 4 y solo le pueden salir 3, así que el cuarto caño está de más, se reparta el agua como se reparta.',
        ],
      },
    ],
  },

  'red/arco-balsa': {
    apartados: [
      {
        parrafos: [
          'Por aquí pasa la mitad del agua que llega a la villa. Un caño se llenó con el segundo camino, y los otros dos, con el tercero.',
        ],
      },
      {
        titulo: 'Hasta cuándo se nota un caño más',
        parrafos: [
          'Con 4 llegarían a la villa 7 litros. Con 5 o con 100 seguirían siendo 7, porque de la presa no pueden salir más. Hacia el otro lado se nota desde el primero, y si se queda en 2 caños llegan 5 litros.',
        ],
      },
      {
        titulo: 'La flecha que hay va para el otro lado',
        parrafos: [
          'Encima de los tres caños llenos hay una flecha de Balsa a Arco, porque esos 3 litros se podrían quitar. Para encontrar otro camino haría falta [la contraria](residual/cabe), y esa solo existe cuando queda un caño vacío.',
        ],
      },
    ],
  },

  'red/canal-dique': {
    apartados: [
      {
        parrafos: ['Lleva lo mismo que le llega a Canal, 2 litros, porque de allí no sale ningún otro tubo.'],
      },
      {
        titulo: 'Quién decidió que fueran dos',
        parrafos: [
          'En este tubo cabían 3, y en el de la presa otros 3. El camino seguía quitándole agua al de Arco a Dique, que llevaba 3, y acababa en el de Balsa a la villa, donde también quedaba sitio para 3. Pero antes pasaba por el de Arco a Balsa, en el que ya solo cabían 2, y por un camino no se puede mandar más de lo que cabe en el peor de sus tubos.',
        ],
      },
      {
        titulo: 'Roto, y sin nadie que lo supla',
        parrafos: [
          '[Cuando se rompe](caso:sin-canal), la villa pierde los 2 litros de Canal y se queda con 4. Por Arco no pueden ir más, porque de la presa ya recibe todo lo que cabe. [El corte](corte) cambia de sitio, y el único tubo entero que lo cruza es el de Presa a Arco.',
        ],
      },
    ],
  },

  'red/balsa-dique': {
    apartados: [
      {
        parrafos: [
          'Es el único que va vacío. Lleva de Balsa a Dique, o sea, del lado de la villa al de la presa.',
        ],
      },
      {
        titulo: 'El litro que vuelve',
        parrafos: [
          '[Si lleva uno](caso:uno-que-vuelve) llegan 5 litros a la villa, y si lleva dos, 4. El que vuelve ya había cruzado el corte y tiene que cruzarlo otra vez, por un tubo en el que no quedaba sitio, así que se queda fuera uno de los que venían de Canal.',
        ],
      },
      {
        titulo: 'No entra en la cuenta',
        parrafos: [
          'La cuerda lo pisa, y aun así sus 2 litros no están en [la tablilla](corte), porque solo se suman los tubos que van hacia el lado de la villa.{erickson p. 329} Con ellos saldrían 8. Es verdad que no pueden llegar más de 8, pero sabiendo solo eso no se podría decir que 6 es el máximo.',
        ],
      },
      {
        titulo: 'Cuándo haría falta',
        parrafos: [
          'He ido rompiendo los demás para verlo, y hay que romper tres. Sin el de Arco a Dique, sin el de Balsa a la villa y sin uno de los dos de Canal, este es el único que lleva agua a Dique, y gracias a él llegan 2 litros en vez de ninguno.',
        ],
      },
    ],
  },

  'red/dique-villa': {
    apartados: [
      {
        parrafos: ['En su cartel pone 3 de 3 desde el primer camino, aunque el agua ya no sea la misma.'],
      },
      {
        titulo: 'El más estrecho de los tres',
        parrafos: [
          '[Al empezar](caso:desde-cero) todos los tubos están vacíos, y el primer camino pasa por tres. En los otros dos cabían 4 y en este 3, así que el camino trajo 3 litros y este fue el que se llenó.',
        ],
      },
      {
        titulo: 'Cuánto se gana con cada caño',
        parrafos: [
          '[Con uno más](caso:ensanchar-el-que-toca) llegan 7 litros. Con dos, los mismos 7, porque de la presa ya no puede salir ni uno más. Tampoco se llega a 8 ensanchando a la vez [el de Arco a Balsa](red/arco-balsa), que es el otro que cruza el corte.',
        ],
      },
    ],
  },

  'red/balsa-villa': {
    apartados: [
      {
        parrafos: ['Al lado de la villa queda un caño vacío, y no hay manera de llenarlo.'],
      },
      {
        titulo: 'Sobra sitio y falta agua',
        parrafos: [
          'A Balsa solo llega el tubo de Arco, en el que caben 3 litros, y por eso de aquí no pueden salir 4. Con un caño más en aquel, este iría lleno y la villa recibiría 7.',
        ],
      },
      {
        titulo: 'Una flecha a la que no se llega',
        parrafos: [
          'Encima del caño vacío hay una flecha, y quien la mire sola pensará que todavía cabe algo. Cabe, pero para usarla hay que estar en Balsa, y desde la presa no se llega a Balsa. Queda sitio en cinco de los ocho tubos, y a la villa no puede llegar ni un litro más.',
        ],
      },
      {
        titulo: 'Lo que pasa si se rompe',
        parrafos: [
          'Balsa podría mandar 2 de sus 3 litros a Dique y no serviría de nada, porque de allí a la villa no caben. Se pierden los 3.',
        ],
      },
    ],
  },

  residual: {
    apartados: [
      {
        parrafos: [
          'Encima de [los tubos](red) hay otra red, con los mismos nudos. Unas flechas van con el agua y dicen cuánta cabe todavía, y otras van al revés y dicen cuánta se podría quitar.{dpv p. 214}',
        ],
      },
      {
        titulo: 'Quien busca no las distingue',
        parrafos: [
          'Se va de nudo en nudo por donde haya flecha, sea de las que sea, igual que en cualquier grafo, y si se llega a la villa ya se sabe cómo mandar más agua. Después se recorre el mismo camino sumando en los tubos que se han cogido a favor y restando en los que se han cogido en contra.',
        ],
      },
      {
        titulo: 'Cuántas puede haber',
        parrafos: [
          'Dos por tubo como mucho, así que aquí no pasarían de dieciséis.{mit transparencia 14} Hay doce, porque a los tres tubos llenos les falta la que va con el agua, y al vacío, la contraria. Buscar en esta red cuesta, como mucho, el doble que en la de los tubos.',
        ],
      },
      {
        titulo: 'Después de cada camino',
        parrafos: [
          'Solo cambian las flechas por las que se ha pasado y sus contrarias. En el tercero fueron 2 litros de Arco a Balsa, donde había una flecha de 2 y otra de vuelta de 1. La primera se gastó entera y desapareció, y la segunda es ahora de 3.',
        ],
      },
      {
        titulo: 'En el programa no hay otra',
        parrafos: [
          'Cada tubo se guarda dos veces, una en cada sentido, con lo que queda por usar. Lo que pasa por él no está escrito en ningún sitio, pero es justo lo que queda en el del revés, así que con la red residual basta y el reparto se lee de ella.',
        ],
      },
      {
        titulo: 'Cuándo se acaba',
        parrafos: [
          'Con litros enteros, cada camino trae por lo menos uno. Como de la presa no pueden salir más de 7, no puede haber más de siete caminos,{erickson p. 334} y aquí han bastado tres.',
        ],
      },
    ],
  },

  'residual/cabe': {
    apartados: [
      {
        parrafos: [
          'Va en el sentido del agua, por encima de los caños vacíos, y es más gruesa cuantos más tiene debajo. De Arco a Dique caben 4 litros y pasa 1, así que esa vale 3.',
        ],
      },
      {
        titulo: 'Manda la más estrecha',
        parrafos: [
          'Por un camino se puede mandar lo que valga la menor de sus flechas.{mit transparencia 16} En el primero valían 4, 4 y 3, y se mandaron 3 litros. La que ha puesto el tope se gasta entera, y por ahí no se vuelve a pasar mientras no haya otro camino que quite agua de ese tubo.',
        ],
      },
      {
        titulo: 'Empezar por el camino más ancho',
        parrafos: [
          'Cuando hay varios se puede coger el que deje pasar más. Es una de las dos reglas que publicaron Jack Edmonds y Richard Karp a principios de los setenta, y la otra es coger el que tenga menos tubos.{erickson pp. 340 y 341} En esta red la primera no ayuda, porque al empezar caben 3 litros por cualquiera de los tres caminos más cortos.',
        ],
      },
    ],
  },

  'residual/quitar': {
    apartados: [
      {
        parrafos: [
          'Va en contra del agua, por encima de los caños llenos, y parece que mande subir un río. Lo que dice es cuánta se podría dejar de mandar por ahí.',
        ],
      },
      {
        titulo: 'Ningún tubo corre al revés',
        parrafos: [
          'El tercer camino pasa de Dique a Arco por una de estas flechas. De Arco a Dique bajaban 3 litros, y al acabar baja 1. Los otros 2 siguen saliendo de Arco, pero hacia Balsa, y en los ocho tubos el agua va siempre en el sentido en que se pusieron.',
        ],
      },
      {
        titulo: 'Sin poder quitar se queda en cuatro',
        parrafos: [
          '[Con las otras flechas solas](caso:solo-hacia-delante) se mandan los dos primeros caminos y ya está. De Canal se llega a Dique, pero de Dique no se sale, así que la villa se quedaría con 4 litros por haber elegido mal el primer camino.',
        ],
      },
      {
        titulo: 'Se quita como mucho lo que pasa',
        parrafos: [
          'De Arco a Dique baja ahora 1 litro, y la flecha vale 1. Si se quitara más, el tubo llevaría menos de cero, que es lo mismo que mandar agua por él en el sentido contrario. El único que no tiene ninguna de estas flechas es [el de Balsa a Dique](red/balsa-dique), que va vacío.',
        ],
      },
      {
        titulo: 'Acertar a la primera',
        parrafos: [
          'Siempre hay una lista de caminos con la que no hace falta quitar nada, y no tiene más caminos que tubos la red.{erickson p. 337} Lo malo es que para escribirla hay que conocer antes el resultado. Con estas flechas se puede empezar por cualquiera y se llega al mismo total, aunque unas veces cueste más que otras.',
        ],
      },
    ],
  },

  corte: {
    apartados: [
      {
        parrafos: [
          'La cuerda parte los nudos en dos grupos, con la presa en uno y la villa en el otro,{mit transparencia 10} y la tablilla dice cuánto cabe por los tubos que van del primero al segundo. Aquí son dos, y caben 3 y 3.',
        ],
      },
      {
        titulo: 'Todo lo que llega ha cruzado',
        parrafos: [
          'El agua empieza en un lado y acaba en el otro, así que en algún tubo tiene que cruzar. [De Arco a Balsa cruzan 3 litros](caso:por-que-basta) y de Dique a la villa otros 3. Se reparta como se reparta, y se ponga donde se ponga la cuerda, a la villa no puede llegar más de lo que cabe por los tubos que cruzan.{mit transparencia 13}',
        ],
      },
      {
        titulo: 'Dieciséis maneras de partir',
        parrafos: [
          'Cada uno de los cuatro nudos de en medio puede quedar a un lado o al otro, y salen 16 cuerdas. Por [la que deja sola a la presa](caso:otros-cortes) caben 7 litros, y por la que más deja pasar, 14. Solo hay una de 6, y con esa basta para saber que no van a llegar 7.',
        ],
      },
      {
        titulo: 'Sin probarlas todas',
        parrafos: [
          'Con treinta nudos en medio serían 1 073 741 824, y cada nudo más las dobla. No hace falta mirarlas. La última búsqueda, la que no encuentra camino, ya separa los nudos a los que ha llegado de los demás, y esa es [la partición que se buscaba](corte/presa).',
        ],
      },
      {
        titulo: 'Siempre sale el mismo número',
        parrafos: [
          'En cualquier red, lo máximo que puede llegar es lo mínimo que cabe por una cuerda. Lo demostraron Lester Ford y Delbert Fulkerson en 1954 y, por su cuenta, Peter Elias, Amiel Feinstein y Claude Shannon en 1956.{erickson p. 331}',
        ],
      },
      {
        titulo: 'Los trenes de la Unión Soviética',
        parrafos: [
          'A mediados de los cincuenta, Theodore Harris, investigador de la fuerza aérea de Estados Unidos, y Frank Ross, general retirado, escribieron un informe secreto sobre las vías que unían la Unión Soviética con los países de Europa del Este. Dibujaron 44 regiones y 105 enlaces, y en cada enlace apuntaron cuánta carga podía pasar. Querían saber cuánto se podía mover hacia Europa y también qué enlaces salía más barato destruir para impedirlo, y encontraron las dos cosas casi a fuerza de probar. Nadie de fuera pudo leerlo hasta 1999.{erickson p. 327}',
        ],
      },
    ],
  },

  'corte/presa': {
    apartados: [
      {
        parrafos: [
          'Presa, Canal, Dique y Arco. A estos [se llega](caso:hasta-donde) por las flechas de la red residual cuando ya están repartidos los 6 litros.{dpv p. 215}',
        ],
      },
      {
        titulo: 'Los tubos que salen van llenos',
        parrafos: [
          'Son [el de Arco a Balsa](red/arco-balsa) y el de Dique a la villa, y no es casualidad. Si en el primero quedara sitio habría una flecha hasta Balsa, se llegaría a Balsa, y Balsa estaría en este lado.',
        ],
      },
      {
        titulo: 'El que vuelve, vacío',
        parrafos: [
          'Si de Balsa a Dique bajara un litro se podría quitar, y esa flecha también llevaría a Balsa. Así que cruza todo lo que cabe y no vuelve nada. El reparto y el corte valen lo mismo, y por eso ni puede llegar más agua ni hay otra cuerda por la que quepa menos.{erickson pp. 330 y 331}',
        ],
      },
      {
        titulo: 'Cuando la presa se queda sola',
        parrafos: [
          '[Al ensanchar el de Dique a la villa](caso:ensanchar-el-que-toca) acaban llenos los dos tubos de la presa, y la búsqueda no pasa de ella. El corte se ha ido a la otra punta de la red. Con 5 caños en el de Dique, para que llegaran 8 litros bastaría uno más en el de Presa a Arco, el mismo que antes no servía de nada.',
        ],
      },
    ],
  },

  'corte/villa': {
    apartados: [
      {
        parrafos: [
          'Balsa y la villa, los dos nudos a los que ya no se llega.{dpv p. 215} Hacia el otro lado sí hay flechas, y son tres. Todas las que unen los dos grupos van en ese sentido.',
        ],
      },
      {
        titulo: 'Dónde hay que gastar',
        parrafos: [
          'Quien quiera más agua tiene que ensanchar uno de los dos tubos que cruzan. En los otros seis puede poner los caños que quiera sin que llegue una gota más. Si hubiera dos cuerdas de 6 litros, habría que ensanchar algo en las dos.',
        ],
      },
      {
        titulo: 'Dejarla sin agua con lo mínimo',
        parrafos: [
          '[Se rompe el de Dique a la villa](caso:dejarla-sin-agua) y después el de Arco a Balsa. Son 6 caños, y rompiendo menos siempre llega algo.{erickson p. 330} En la red de Harris y Ross se buscaba esto mismo, qué vías volar para que no pasara nada con el menor destrozo.',
        ],
      },
    ],
  },
};
