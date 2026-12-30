/**
 * Lo que se lee de cada pieza. Las casillas de la tabla son las que llena `llena`, de
 * `ejemplos/repartir-carga-y-maquinas/maglev`, con los servidores 10.0.4.21 a 10.0.4.24, y las que cambian si falta el
 * primero. Las demás cuentas se pueden rehacer con lápiz.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  maglev: '16_pap_2016_eisenbud_maglev_software_load_balancer_nsdi',
  google: '16_lib_2016_google_sre_19_load_balancing_frontend',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  persona: {
    apartados: [
      {
        parrafos: [
          'Alguien ha escrito el nombre de una web en el navegador. El DNS le ha contestado 203.0.113.1, y a esa dirección manda todo, convencido de que al otro lado hay un ordenador.{maglev §2.1, p. 3}',
        ],
      },
      {
        titulo: 'Casi nada de esto se nota desde fuera',
        parrafos: [
          'Detrás de esa dirección puede haber cien máquinas, que se encienden y se apagan sin que el navegador se entere. Solo lo nota si [se apaga justo la suya](caso:se-cae-el-servidor), porque entonces la conexión se corta y hay que abrir otra.',
          'Con quién está hablando sí lo tiene claro. Si le llega algo de [una dirección a la que no ha escrito](caso:sin-sobre) lo tira, y por eso la respuesta tiene que venir firmada por la 203.0.113.1, la mande quien la mande.',
        ],
      },
    ],
  },

  paquete: {
    apartados: [
      {
        parrafos: [
          'Lo que se quiere mandar se parte en paquetes de 1500 bytes como mucho, contando los 20 de la cabecera que lleva cada uno delante con lo que necesita para llegar solo. En este va la petición de la página, que cabe entera y todavía sobra sitio.',
        ],
      },
      {
        titulo: 'Pequeños y a montones',
        parrafos: [
          'Casi todos los que entran son pequeños, y cuanto más pequeños, más caben por el mismo cable. Con 100 bytes de media, por uno de 10 Gb/s llegan más de nueve millones por segundo{maglev §3.2, p. 5}, así que hay unos 110 ns para decidir adónde va cada uno antes de que llegue el siguiente.',
        ],
      },
      {
        titulo: 'De la calle al servidor',
        parrafos: [
          '[Síguelo desde el principio](caso:de-ida). Entra por el [router](router), una máquina [Maglev](maglev) lo mete dentro de otro paquete, y el [servidor](servidor) lo saca. Al llegar tiene las mismas direcciones y el mismo contenido que cuando salió.',
        ],
      },
    ],
  },

  'paquete/remite': {
    apartados: [
      {
        parrafos: [
          'Aquí va la dirección del navegador, la 198.51.100.7, y detrás un puerto, un número con el que él distingue esta conexión de las demás que tiene abiertas.',
        ],
      },
      {
        titulo: 'El nombre de una conexión',
        parrafos: [
          'Una conexión no lleva ningún número propio. Se la reconoce por cinco datos que se repiten en todos sus paquetes, y son de dónde viene, adónde va, el puerto de cada lado y el protocolo. No hay dos conexiones abiertas que coincidan en los cinco, así que con ellos hacen sus cuentas el router y Maglev.{maglev §3.1, p. 5}',
          'Si abres la misma web con dos navegadores distintos, cada uno abre su conexión con su puerto, y aunque salgan del mismo ordenador pueden acabar en dos servidores.',
        ],
      },
      {
        titulo: 'La única pista para contestar',
        parrafos: [
          'El [servidor](servidor) no sabe de dónde ha venido el paquete, salvo por lo que pone aquí. Como nadie lo ha tocado, [contesta él mismo](caso:de-vuelta) y no necesita que Maglev le lleve la carta.',
        ],
      },
    ],
  },

  'paquete/destino': {
    apartados: [
      {
        parrafos: [
          'Se llama virtual porque ninguna máquina tiene puesta la 203.0.113.1 en su tarjeta de red.{google «Load Balancing at the Virtual IP Address»} Las Maglev le dicen al router que lleva a ellas, el router se lo dice a la red de fuera, y desde cualquier parte del mundo los paquetes acaban aquí.{maglev §2.1, p. 3}',
        ],
      },
      {
        titulo: 'Una dirección para siempre',
        parrafos: [
          'Si la gente escribiera a la dirección de un servidor, el día que lo apagaras tendrías que avisar a todos los que la tuvieran guardada. Con esta se cambia lo que hay detrás, entero si hace falta, y nadie tiene que hacer nada.',
        ],
      },
      {
        titulo: 'La tentación de borrarla',
        parrafos: [
          'Parece más fácil [tacharla y escribir la del servidor](caso:sin-sobre) que meter un paquete dentro de otro. Prueba y verás que llega bien, pero el servidor contesta con la dirección a la que le han escrito, y el navegador tira la respuesta.',
          'El router de tu casa también cambia direcciones, y a la vuelta lo deshace. Por eso tiene que pasar por él todo lo que vuelve, y sin tener apuntada la conexión no sabría de cuál de tus aparatos es. Maglev [también las apunta](maglev/conexiones), pero puede trabajar sin esa fila, porque si le falta vuelve a echar la cuenta.{google «Load Balancing at the Virtual IP Address»}',
        ],
      },
    ],
  },

  router: {
    apartados: [
      {
        parrafos: [
          'Por aquí entra todo lo que llega de fuera. Todas las máquinas [Maglev](maglev) le han dicho que por ellas se va a la 203.0.113.1, y como por cualquiera le cuesta lo mismo, las usa todas.{maglev §2.1, p. 3} No sabe qué hacen después con los paquetes.',
        ],
      },
      {
        titulo: 'Repartir sin acordarse de nada',
        parrafos: [
          'Hace una cuenta con las direcciones y los puertos del paquete, y el resultado dice a qué máquina va. En una conexión esos números no cambian, de modo que todos sus paquetes van a la misma, y el router no ha tenido que apuntar ninguna.',
        ],
      },
      {
        titulo: 'Una máquina menos',
        parrafos: [
          'Cada Maglev vigila su propio programa, y si deja de ir bien retira lo que había anunciado.{maglev §2.2, p. 4} Cuando [falta una](caso:falta-un-maglev), el router vuelve a echar la cuenta con las que quedan y le manda el paquete a otra, que de esta conexión no sabe nada.',
        ],
      },
    ],
  },

  maglev: {
    apartados: [
      {
        parrafos: [
          'Un ordenador corriente con un programa que mira de qué conexión es cada paquete, elige servidor y se lo manda. Hay varias máquinas iguales, y todas trabajan a la vez.',
        ],
      },
      {
        titulo: 'Sin tiempo para preguntar',
        parrafos: [
          'Un hilo tarda unos 350 ns en atender un paquete{maglev §3.2, p. 6}, y con el cable lleno llega uno cada 110. Hacen falta por lo menos cuatro hilos, y ninguno puede pararse a preguntarle algo a otra máquina{maglev §3.4, p. 6}, porque solo ir y volver por la red cuesta miles de nanosegundos. Todo lo que necesita lo tiene aquí, en dos tablas.',
        ],
      },
      {
        titulo: 'Por qué puede ser tan pequeña',
        parrafos: [
          'Todas las peticiones pasan por ella y [las páginas no](caso:vuelve-por-maglev). Como las páginas pesan mucho más, se queda con la parte ligera del trabajo.',
        ],
      },
      {
        titulo: 'Qué se pierde si se apaga',
        parrafos: [
          'Con ella se van las conexiones que tenía apuntadas. En [el caso que puedes provocar](caso:falta-un-maglev) no se corta ninguna, porque otra máquina echa la misma cuenta y le sale el mismo servidor. Más abajo en el capítulo hay un día en que sí se cortan.',
        ],
      },
    ],
  },

  'maglev/conexiones': {
    apartados: [
      {
        parrafos: [
          'Es lo primero que se mira. En cada fila hay una conexión y el servidor al que le tocó. Si [el paquete no es el primero de la suya](caso:ya-la-conocia), ya está apuntada, y va al mismo sin echar más cuentas.{maglev §3.3, p. 6}',
        ],
      },
      {
        titulo: 'Para el día que cambie la lista',
        parrafos: [
          'Mientras los servidores son los mismos, la [tabla de al lado](maglev/tabla) daría siempre el mismo resultado y apuntarlas sobraría. Pero si entra uno nuevo hay casillas que cambian de dueño, y las conexiones que estaban abiertas siguen con su servidor porque se mira aquí antes.',
        ],
      },
      {
        titulo: 'Apuntada a uno que ya no está',
        parrafos: [
          'Antes de hacerle caso a la fila comprueba que ese servidor sigue bien. [Si se ha apagado](caso:se-cae-el-servidor), elige otro y lo apunta en su lugar.{maglev §3.1, p. 5} Esta conexión se pierde de todas formas, porque el nuevo no sabe por qué byte iban.',
        ],
      },
      {
        titulo: 'No caben todas',
        parrafos: [
          'Tiene un tamaño fijo, y alguien que quiera hacer daño puede [llenarla de conexiones que no piensa usar](caso:se-llena). A las que no quepan hay que elegirles servidor en cada paquete.{maglev §3.3, p. 6} Sale el mismo, y solo se nota si justo entonces cambia la lista.',
        ],
      },
    ],
  },

  'maglev/tabla': {
    apartados: [
      {
        parrafos: [
          'Son 65 537 casillas{maglev §5.3, p. 12}, y en cada una hay escrito un servidor. Cuando la conexión es nueva se hace un número con sus cinco datos, se divide entre 65 537, y el resto dice en qué casilla hay que mirar. A esta le ha salido la 11, y en la 11 pone la 10.0.4.21.',
        ],
      },
      {
        titulo: 'La misma en todas las máquinas',
        parrafos: [
          'Cada Maglev la llena por su cuenta. Como todas conocen los mismos servidores y siguen la misma receta, les sale igual sin haber hablado entre ellas. Por eso, cuando [la conexión cae en otra máquina](caso:falta-un-maglev), en la casilla 11 vuelve a estar la 10.0.4.21.',
        ],
      },
      {
        titulo: 'Si falta un servidor',
        parrafos: [
          'Con cuatro, a cada uno le tocan unas 16 384 casillas. [Quita la 10.0.4.21](caso:se-cae-el-servidor) y mira el trozo dibujado: cambian tres, y las tres eran suyas. En la tabla entera, el programa de este capítulo cuenta sus 16 385 y otras 21 que no tenían nada que ver.',
          'Dividiendo entre el número de servidores habría sido un desastre. Prueba con los números del 0 al 11. El resto de dividir entre cuatro y el de dividir entre tres solo coinciden en el 0, el 1 y el 2, así que cambiarían de servidor tres de cada cuatro conexiones. La receta que lo evita se explica más abajo.',
        ],
      },
    ],
  },

  sobre: {
    apartados: [
      {
        parrafos: [
          'Ya se sabe a qué servidor va el paquete, pero lleva escrita la 203.0.113.1, y si se soltara así en la red volvería aquí. Maglev no borra nada. Lo mete entero dentro de otro paquete, y en ese escribe la dirección del servidor.{maglev §2.1, p. 3}',
        ],
      },
      {
        titulo: 'Lo que abulta',
        parrafos: [
          'Envolverlo añade 24 bytes, que en un paquete de 100 son casi una cuarta parte más. En uno de 1500 apenas se notarían, pero los cables suelen admitir hasta 1500 y este ya mide 1524, así que hay que partirlo, o preparar la red de dentro para que pasen más largos.{google «Load Balancing at the Virtual IP Address»}',
        ],
      },
      {
        titulo: 'Hasta otro continente',
        parrafos: [
          'Por fuera es un paquete como los demás, así que puede ir a cualquier sitio al que llegue la red. El servidor puede estar en el edificio de al lado o cruzando el mar.{google «Load Balancing at the Virtual IP Address»}',
        ],
      },
    ],
  },

  'sobre/ip': {
    apartados: [
      {
        parrafos: [
          'Veinte bytes, los de cualquier cabecera de IP. De remite va la máquina Maglev y de destino la 10.0.4.21, que esta vez sí es de una tarjeta de red.',
        ],
      },
      {
        titulo: 'Lo que ven los de en medio',
        parrafos: [
          'Los aparatos que hay entre Maglev y el servidor leen esta cabecera y ninguna más. Para ellos una máquina de dentro le manda algo a otra, como todo el día, y no hay que enseñarles nada nuevo.',
          'También es lo único que cambia cuando [a la conexión le toca otro servidor](caso:se-cae-el-servidor). El paquete de dentro sigue igual.',
        ],
      },
    ],
  },

  'sobre/gre': {
    apartados: [
      {
        parrafos: [
          'Cuatro bytes entre las dos cabeceras de IP, `00 00 08 00`. Los dos primeros no piden nada especial, y los otros dos dicen que lo que viene detrás es un paquete de IPv4. Maglev también lleva los de IPv6{maglev §2.1, p. 3}, y entonces ahí va otro número.',
        ],
      },
      {
        titulo: 'Una matrioska con etiqueta',
        parrafos: [
          'La cabecera de fuera solo puede decir una cosa de lo que lleva, y es de qué protocolo es. Pone un 47, que quiere decir GRE. El servidor ve el 47, lee estos cuatro bytes y sabe que lo siguiente es otra cabecera de IP. [Por el camino](caso:de-ida) nadie había tenido que saberlo.',
        ],
      },
    ],
  },

  'sobre/dentro': {
    apartados: [
      {
        parrafos: [
          'Lo que mandó el navegador, con sus dos direcciones y su contenido. El servidor va a usar las dos, porque la de remite le dice [a quién contestar](paquete/remite) y la de destino, [con qué nombre firmar](respuesta/remite).',
        ],
      },
      {
        titulo: 'Sin sobre no quedaría rastro',
        parrafos: [
          'Si Maglev [hubiera escrito encima](caso:sin-sobre) la dirección del servidor, la 203.0.113.1 no estaría en ninguna parte, y él no tendría manera de saber a quién creía estar escribiendo el navegador.',
        ],
      },
    ],
  },

  servidor: {
    apartados: [
      {
        parrafos: [
          'Le llega un paquete a su nombre, ve que dentro hay otro, quita los 24 bytes de delante y trata lo que queda como si acabara de llegarle de la calle.{google «Load Balancing at the Virtual IP Address»} Para eso tiene que dar por buena la 203.0.113.1, aunque ni él ni ninguno de los que hacen lo mismo pueda decir que es suya.',
        ],
      },
      {
        titulo: 'Lo que solo sabe él',
        parrafos: [
          'Nadie más tiene apuntado por qué byte va la conexión ni qué le han pedido, y por eso tienen que llegarle a él todos los paquetes. [Si se apaga](caso:se-cae-el-servidor), el siguiente le toca a otro, que no conoce la conexión y la corta.',
        ],
      },
      {
        titulo: 'Le preguntan si está bien',
        parrafos: [
          'Maglev solo manda paquetes a los servidores que pasan una prueba de salud, y la repite cada poco.{maglev §2.2, p. 4} Si no la pasa ninguno, no hay a quién mandárselo y el paquete se tira.{maglev §3.1, p. 5}',
        ],
      },
    ],
  },

  respuesta: {
    apartados: [
      {
        parrafos: [
          'La petición cabía en un paquete, y la página no. Si ocupa 73 000 bytes y en cada paquete caben 1460, que son los 1500 menos 20 de la cabecera de IP y otros 20 de la de TCP, hacen falta cincuenta. Salen del servidor hacia el router y [de ahí a la persona](caso:de-vuelta).{maglev §2.1, p. 4}',
        ],
      },
      {
        titulo: 'El camino que se ahorran',
        parrafos: [
          'Prueba a [hacerlos volver por Maglev](caso:vuelve-por-maglev). Con cada página pasarían por ella cincuenta paquetes de 1500 bytes, que son 75 000. Ahora solo pasa lo que manda el navegador, que es la petición y los avisos de que los paquetes le van llegando. Aunque avisara de todos, uno por uno, serían 51 paquetes pequeños. Con 100 bytes cada uno salen 5100, unas quince veces menos.',
          'Sale a cuenta porque se pide poco y se contesta mucho.{google «Load Balancing at the Virtual IP Address»} Cuando alguien sube un vídeo es al revés, y todo lo que pesa tiene que pasar por Maglev.',
        ],
      },
    ],
  },

  'respuesta/remite': {
    apartados: [
      {
        parrafos: [
          'El servidor firma con la 203.0.113.1, que no es la suya. La ha leído en [el paquete de dentro](sobre/dentro), donde era el destino, y la pone de remite.{maglev §2.1, p. 3}',
        ],
      },
      {
        titulo: 'Si firmara con su nombre',
        parrafos: [
          'El navegador abrió una conexión con la 203.0.113.1, y es la única que espera. [Un paquete de la 10.0.4.21](caso:sin-sobre) no encaja con ninguna de las que tiene, así que lo tira, por mucho que dentro venga la página que había pedido.',
        ],
      },
    ],
  },
};
