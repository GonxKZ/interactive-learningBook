/**
 * Lo que se lee de cada pieza. Los registros son los de la figura 7 del artículo, y lo que contesta cada uno en cada caso
 * es lo que contesta el servidor de `ejemplos/raft/servidor`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  raft: '16_pap_2014_ongaro_ousterhout_raft_consensus',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  lider: {
    apartados: [
      {
        parrafos: [
          'Un registro es la lista de lo que han pedido los clientes, en el orden en que hay que hacerlo, y este es el de la máquina que manda. De cada entrada se ve solo el mandato en el que se apuntó, y el bloque es tan alto como ese número.',
          'La última, la 11, es suya. La ha puesto al ganar el mandato 8, hace un momento.',
        ],
      },
      {
        titulo: 'Los demás van a quedar como este',
        parrafos: [
          'El líder no junta lo de uno con lo de otro ni pregunta quién tiene razón. Donde haya una diferencia se queda lo suyo, y el otro borra.{raft §5.3, p. 7} Puede hacerlo porque para ganar le han tenido que votar más de la mitad, y nadie vota a quien vaya por detrás.',
        ],
      },
      {
        titulo: 'Solo añade por el final',
        parrafos: [
          'De lo que ya tiene no borra ni cambia nada.{raft §5.3, p. 8} Si le faltara una orden que tuvo otro, esa orden se pierde.',
        ],
      },
      {
        titulo: 'Un día normal',
        parrafos: [
          'Cuando los registros ya son iguales, [una orden nueva](caso:la-siguiente-orden) se copia a la primera en los tres. El grupo de la figura es de siete y aquí se ven cuatro, que son más de la mitad, así que en cuanto la tienen estas cuatro el líder puede contestar al cliente que está hecha.',
        ],
      },
    ],
  },

  'lider/previa': {
    apartados: [
      {
        parrafos: [
          'El líder no puede mirar los otros registros como los miras tú, así que pregunta por una posición. Con las entradas nuevas manda la posición y el mandato de la que va justo delante, y el tope dorado dice por cuál está preguntando. Ahora es la 10.',
        ],
      },
      {
        titulo: 'Lo que hace quien recibe la pregunta',
        parrafos: [
          'Busca en esa posición. Si tiene una entrada de ese mismo mandato, contesta que sí y apunta lo nuevo detrás, y si no la tiene, contesta que no y se queda como estaba.{raft §5.3, p. 7}',
        ],
      },
      {
        titulo: 'Con mirar una basta',
        parrafos: [
          'En la 4 el líder y [b](corto) tienen un 4 los dos, y con eso ya se sabe que también son iguales la 1, la 2 y la 3. Quien apuntó la 4 había comprobado la 3, y para apuntar la 3 había comprobado la 2. Con un millón de entradas delante valdría lo mismo.',
        ],
      },
      {
        titulo: 'Tres que dicen que sí, y dos están mal',
        parrafos: [
          '[Quita esta pregunta](caso:sin-comprobar) y el líder mandará la 11 sin más, y cada uno la pondrá en su sitio. Uno se queda con un hueco, otro con siete entradas que no son las del líder y el tercero, bien. A los tres les parece que han hecho lo que se les pedía.',
        ],
      },
    ],
  },

  'lider/siguiente': {
    apartados: [
      {
        parrafos: [
          'El líder lleva un número para cada una de las otras máquinas, el de la primera entrada que le va a mandar, y [la posición por la que pregunta](lider/previa) es siempre la de antes. Aquí todas tienen un 11, y pregunta por la 10.',
        ],
      },
      {
        titulo: 'Empieza por el final',
        parrafos: [
          'Al ganar no sabe qué tiene nadie, así que supone que están todos al día, y si se equivoca ya se lo dirán.{raft §5.3, p. 7} Con [d](de-mas) acierta a la primera.',
        ],
      },
      {
        titulo: 'Baja una con cada no',
        parrafos: [
          'Con [b son seis](caso:el-atrasado), y con [f, siete](caso:el-de-otra-historia). Cada uno es un viaje de ida y vuelta, y si el viaje dura medio milisegundo, siete no se notan. Con un millón de entradas de diferencia serían 500 segundos, más de ocho minutos.',
        ],
      },
      {
        titulo: 'Bajar más deprisa',
        parrafos: [
          'Quien dice que no puede añadir qué mandato tiene ahí y en qué posición empieza. Con eso el líder [se salta el mandato entero](caso:saltar-mandatos), y lo de f se queda en dos. Los autores lo proponen y dudan de que haga falta, porque es raro que haya tantas entradas distintas.{raft §5.3, p. 8}',
        ],
      },
      {
        titulo: 'No se guarda en el disco',
        parrafos: [
          'Cuando el líder se apaga estos números se pierden, y quien gane después empieza otra vez por el final.{raft figura 2, p. 4} Cuesta unos cuantos viajes, y a cambio no hay que escribir nada cada vez que uno cambia.',
        ],
      },
    ],
  },

  corto: {
    apartados: [
      {
        parrafos: [
          'La máquina b tiene cuatro entradas, que son las cuatro primeras del líder, y le falta todo lo que ha pasado después. Mirando su registro no se sabe si estuvo apagada o si se quedó sin red. A ella tampoco le dice nadie que va atrasada, hasta que le preguntan por la 10 y no tiene nada ahí.',
        ],
      },
      {
        titulo: 'Una que falla no retrasa a nadie',
        parrafos: [
          'Si b se apaga, el líder [le sigue mandando lo mismo](caso:se-apaga-b) y atiende a los demás, porque el grupo trabaja mientras estén más de la mitad.{raft §5.3, p. 8} Al volver, b encuentra sus cuatro entradas en el disco y sigue por ahí.',
        ],
      },
      {
        titulo: 'Un mensaje que ya no hacía falta',
        parrafos: [
          'La red puede entregarlo tarde. [Trae siete entradas que b ya tiene](caso:llega-tarde), así que contesta que sí y no cambia nada, porque solo se borra cuando en una posición hay dos mandatos distintos.{raft figura 2, p. 4}',
          'Es fácil programarlo mal. Si se corta el registro por donde acaba el mensaje, b tira la 12. Se la había confirmado al líder, y el líder puede haberle dicho ya a un cliente que está hecha.',
        ],
      },
    ],
  },

  'corto/hueco': {
    apartados: [
      {
        parrafos: [
          'De la 5 a la 11, b no tiene nada. Hemos puesto un cajón con siete sitios para que se vea lo que falta, pero en su disco el registro acaba en la 4 y no hay ningún sitio guardado.',
        ],
      },
      {
        titulo: 'No puede quedar vacío en medio',
        parrafos: [
          'Las órdenes se hacen una detrás de otra. [Con la 11 y sin las seis de antes](caso:sin-comprobar), b tendría que pararse en la 5, o saltárselas y acabar con unos datos distintos de los de los demás. En Raft un registro no puede tener huecos, y se decidió así para que hubiera menos casos en los que pensar.{raft §4, p. 3}',
        ],
      },
      {
        titulo: 'Se llena de una vez',
        parrafos: [
          'Encontrar el sitio ha costado siete mensajes, y en el séptimo, que es el que b acepta, [van ya las siete entradas juntas](caso:el-atrasado). No hay una manera especial de ponerse al día, y es la misma con la que se copia una orden nueva.',
        ],
      },
    ],
  },

  'otra-historia': {
    apartados: [
      {
        parrafos: [
          'La máquina f tiene once entradas, tantas como el líder. Contándolas parece que está al día, y solo coinciden las tres primeras.',
        ],
      },
      {
        titulo: 'Cómo se llega a esto',
        parrafos: [
          'f mandó en el 2, apuntó tres órdenes y se apagó antes de que se copiaran. Volvió enseguida, ganó el 3, apuntó otras cinco y se apagó otra vez. Mientras estaba apagada pasaron varios mandatos, y los demás siguieron sin ella.{raft figura 7, p. 7}',
        ],
      },
      {
        titulo: 'Dos órdenes en la misma posición',
        parrafos: [
          'En la 5, f tiene un 2 y el líder un 4, y son dos cosas distintas que pidieron clientes distintos. Basta con el mandato para saberlo, porque en cada mandato hay un solo líder y pone una sola entrada en cada posición.{raft §5.3, p. 7} Así no hace falta mandar la orden entera para compararla.',
        ],
      },
      {
        titulo: 'No pueden coincidir más arriba',
        parrafos: [
          'Dos registros que se separan no se vuelven a juntar. Si en la 9 tuvieran el mismo mandato, sería igual todo lo de delante, y por eso el líder puede [ir bajando](caso:el-de-otra-historia) y pararse en la primera que coincida.',
        ],
      },
    ],
  },

  'otra-historia/borra': {
    apartados: [
      {
        parrafos: [
          'De la 4 a la 11 hay tres entradas del mandato 2 y cinco del 3. Solo las tiene f, y las va a perder.',
        ],
      },
      {
        titulo: 'Estaban en el disco y se borran',
        parrafos: [
          'Que una máquina haya guardado algo no quiere decir que esté hecho. Lo está cuando lo tienen más de la mitad, y solo entonces se le contesta al cliente. Estas nunca llegaron a tantas, así que quien las pidió se quedó sin respuesta.',
        ],
      },
      {
        titulo: 'La primera que choca se lleva a las demás',
        parrafos: [
          'El líder manda las suyas [desde la 4](caso:el-de-otra-historia). Ahí llega un 4 donde había un 2, y f quita esa y todas las que van detrás.{raft figura 2, p. 4} Después pone las ocho que le mandan.',
        ],
      },
      {
        titulo: 'Lo que pasaría si las conservara',
        parrafos: [
          'f haría ocho órdenes que nadie más ha hecho, y dos clientes que preguntaran por lo mismo, uno a f y otro al líder, recibirían respuestas distintas.',
        ],
      },
    ],
  },

  'de-mas': {
    apartados: [
      {
        parrafos: [
          'La máquina d tiene doce entradas, una más que el líder. Las diez primeras son iguales, y las dos últimas las apuntó cuando mandaba en el 7 y se apagó antes de copiarlas.',
        ],
      },
      {
        titulo: 'Contesta que sí a la primera',
        parrafos: [
          'El líder pregunta por la 10, y como ahí tienen los dos un 6, [no hace falta bajar](caso:el-mas-largo). Que d tenga más de la cuenta no se ve hasta que llega la 11.',
        ],
      },
      {
        titulo: 'Creer que se manda',
        parrafos: [
          'En lugar de apagarse, d podría haberse quedado [al otro lado de un corte](caso:se-queda-sin-red). Desde dentro no se nota. Sigue creyendo que manda y apunta lo que le piden, pero no reúne a cuatro y no puede dar nada por hecho.',
          'Al volver la red hay dos líderes, uno con un 7 y otro con un 8, y dura poco, porque quien ve un número mayor que el suyo deja de mandar en ese momento.{raft §5.1, p. 5}',
        ],
      },
    ],
  },

  'de-mas/ultima': {
    apartados: [
      {
        parrafos: [
          'En la posición 11, d tiene un 7 y el líder un 8. Son dos órdenes para el mismo sitio, y se queda la del líder.',
        ],
      },
      {
        titulo: 'Llega una y se van dos',
        parrafos: [
          'El mensaje trae solo la 11. Al ver que choca, d quita la suya y [también la 12](caso:el-mas-largo), aunque de la 12 no le han dicho nada.{raft figura 2, p. 4} Si la dejara tendría un 7 detrás de un 8, y diría que tiene una entrada que el líder no ha puesto.',
        ],
      },
      {
        titulo: 'Podían haberse quedado',
        parrafos: [
          'Si la elección la hubiera ganado d, estos dos 7 se habrían copiado a todos. Las dos cosas valen, porque a los clientes que las pidieron nadie les ha contestado y no saben si se han hecho. Para eso está lo de repetir la petición sin que se haga dos veces, que se cuenta en este mismo capítulo.',
        ],
      },
    ],
  },
};
