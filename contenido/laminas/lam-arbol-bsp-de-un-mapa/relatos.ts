/**
 * Lo que se lee de cada pieza. El mapa es de este libro, y los números que salen de él son los de `casos.ts`. Las cuentas con
 * 1024 paredes son las del programa del capítulo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

export const OBRAS: Readonly<Record<string, string>> = {
  bsp: '15_lib_1997_abrash_gpbb_ch59_quake_bsp_trees',
  doom: 'id-software-1997-linuxdoom-1-10',
  fuchs: '15_pap_1980_fuchs_kedem_naylor_bsp_visible_surface',
  niveles: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  mapa: {
    apartados: [
      {
        parrafos: [
          'El plano de dos pilares visto desde arriba, como lo dibujaría un arquitecto. De cada pared se guardan las dos puntas, que son cuatro números. La altura no hace falta, porque todas van del suelo al techo y la que está más cerca tapa entera a la que tiene detrás.',
        ],
      },
      {
        titulo: 'Lo que ves tú y lo que tiene el programa',
        parrafos: [
          'Tú miras el plano y ves que D está delante de E. El programa tiene ocho paredes en una lista, y en la lista no pone cuál tapa a cuál, así que si las pinta [en el orden en que están escritas](caso:en-el-orden-de-la-lista), E y H acaban encima de D.',
          'Puede comparar cada una con las otras siete. Con ocho son 28 parejas (8 × 7 ÷ 2) y no pasa nada, pero con 1024 son 523 776, y en cuanto [el ojo](ojo) se mueve hay que volver a empezar.',
        ],
      },
      {
        titulo: 'El aeropuerto no se mueve',
        parrafos: [
          'A los simuladores de vuelo les pasaba lo mismo mucho antes que a los juegos. Un piloto aterriza muchas veces en el mismo aeropuerto, y en los miles de imágenes que hay que dibujar en cada aterrizaje lo único que cambia es desde dónde se mira.{fuchs p. 125}',
          'Entonces se puede trabajar una vez con lo que está quieto, antes de dibujar nada, y aprovecharlo siempre. De ese trabajo sale [un árbol](arbol), que se hace solo con las paredes y sin saber dónde va a estar el ojo.',
        ],
      },
    ],
  },

  ojo: {
    apartados: [
      {
        parrafos: [
          'Un punto del suelo y una dirección. Le salen dos rayas negras, separadas 60 grados, y lo que cae entre las dos es lo que llega a [la imagen](pantalla). En el papel está en la esquina, en (0, 0), y mira hacia el pilar cuadrado.',
        ],
      },
      {
        titulo: 'Girar no cambia el orden',
        parrafos: [
          'La imagen sí, y mucho. Al [volver la cabeza](caso:girar-la-cabeza) unas paredes entran en ella y otras salen, pero quién tapa a quién depende solo del sitio desde el que se mira,{fuchs p. 125} y el sitio es el mismo. [La fila de la derecha](salida) ni se entera.',
        ],
      },
      {
        titulo: 'El orden cambia al cruzar una recta',
        parrafos: [
          'Alargadas, las paredes dividen el suelo en trozos, y mientras no salgas del tuyo puedes andar lo que quieras sin que nada cambie de turno. [Pasa por encima de la de B](caso:cruzar-una-recta), de (0, 5) a (0, 7), y los dos trozos de arriba, que salían los últimos, saldrán justo después de A.',
        ],
      },
      {
        titulo: 'Un sitio en el que no se puede estar',
        parrafos: [
          'Al programa le da igual. [Dentro del pilar cuadrado](caso:dentro-del-pilar) las cuatro cuentas salen negativas, las cuatro paredes le dan la espalda y ninguna se pinta, y por eso se ve el rombo a través de la piedra. En un juego hecho así, quien se cuela por un fallo dentro de una pared ve lo que hay al otro lado.',
        ],
      },
    ],
  },

  pantalla: {
    apartados: [
      {
        parrafos: [
          'Tiene 320 columnas, y en cada una solo puede quedar una pared, la primera que se encuentra quien mira por ahí. Desde la esquina, A llena las 126 primeras, D sigue hasta la 258 y a H le quedan 62. Lo que está más cerca sale más alto, y por eso A y D tienen un lado más grande que el otro.',
        ],
      },
      {
        titulo: 'Puede salir mal sin que nadie avise',
        parrafos: [
          'Pintando [en el orden de la lista](caso:en-el-orden-de-la-lista) se llenan las 320 columnas igual, y el programa acaba sin un error. Que E y H estén tapando a D, cuando tendría que ser al revés, solo lo puede notar alguien que mire la imagen.',
        ],
      },
      {
        titulo: 'Del fondo hacia delante',
        parrafos: [
          'Es como pinta quien usa óleo. Primero pone lo que está lejos y encima lo que está cerca, que lo va tapando, y no tiene que acordarse de nada. [Hazlo así](caso:del-pintor) y el contador llegará a 380, que son 60 columnas de más. De esas, 29 son de H y 31 de los dos trozos de E, pintadas para que luego venga D y las tape.',
        ],
      },
      {
        titulo: 'De cerca a lejos',
        parrafos: [
          '[Cada columna se pinta una sola vez](caso:de-cerca-a-lejos), pero hay que apuntar cuáles están ya llenas y mirarlo antes de pintar. A cambio se puede parar cuando no queda ninguna libre. Aquí las últimas las llena H, y a las cinco paredes que faltaban por salir ya no hace falta ni mirarlas.',
        ],
      },
    ],
  },

  cuadrado: {
    apartados: [
      {
        parrafos: [
          'Mide 4 por 4 y es macizo, con A, B, C y D por fuera. Desde la esquina solo se le ven A y D, que entre las dos llenan 258 de las 320 columnas de [la imagen](pantalla).',
        ],
      },
      {
        titulo: 'Nunca se le ven tres caras',
        parrafos: [
          'Para ver A hay que estar a la izquierda de su recta, y para ver C, a la derecha de la suya, y no se puede estar en los dos sitios a la vez. Con B y D pasa lo mismo, una por arriba y la otra por abajo. Así que, te pongas donde te pongas, hay por lo menos dos que [dan la espalda](cara).',
        ],
      },
      {
        titulo: 'No se parte a sí mismo',
        parrafos: [
          'Sus cuatro rectas pasan por los bordes y ninguna entra en la piedra, de modo que al cortar por una las otras tres se quedan enteras. Eso vale para cualquier figura que no tenga esquinas hacia dentro. Un pilar en forma de L tiene una, y ahí la recta de una pared sí puede partir a otra.',
        ],
      },
      {
        titulo: 'Una pared que se corre',
        parrafos: [
          'El árbol se hizo con las cuatro en su sitio y cuenta con que siguen ahí. Si [A se va](caso:una-pared-que-se-mueve) seis unidades a la derecha, la sigue sacando la primera, y la pinta antes que a D cuando ahora es D la que está delante.',
          'Con cambiar un nodo no se arregla. La recta de A pasa por otro sitio y deja a cada lado paredes distintas, ahora tres y cuatro, y con eso cambia todo lo que cuelga de ella. Hay que hacer el árbol otra vez.',
        ],
      },
    ],
  },

  rombo: {
    apartados: [
      {
        parrafos: [
          'Por este pilar salen diez nodos de ocho paredes. Es otro cuadrado, puesto de pico, y sus lados miden 4,24, porque avanzan 3 a lo ancho y 3 a lo alto y la raíz de 9 + 9 es esa.',
        ],
      },
      {
        titulo: 'Lo atraviesa una recta que no es suya',
        parrafos: [
          'B está en el otro pilar, pero [su recta](corte) sigue hacia la derecha, entra en el rombo por (11, 6) y sale por (13, 6), y al pasar parte E y F. Si el rombo estuviera una unidad más abajo, su punta tocaría la recta sin llegar a cruzarla, y el árbol tendría ocho nodos.',
        ],
      },
      {
        titulo: 'Cuatro nodos en fila',
        parrafos: [
          'En [el árbol](caso:construir), E, F, G y H cuelgan una de otra, porque cada una tiene a las demás a la espalda y ninguna delante. Un pilar redondo hecho con cien paredes daría una fila de cien.',
          'Para pintar es lo mismo, porque de todas formas hay que pasar por los cien. Donde se nota es al [buscar en qué trozo de suelo está alguien](caso:buscar-el-sitio), que se hace bajando por una sola rama y ahí podría costar cien cuentas.',
        ],
      },
      {
        titulo: 'La primera pasa a ser la última',
        parrafos: [
          'Desde la esquina, E es la primera del rombo que sale y F, la última. [Desde (16, 5)](caso:desde-el-otro-lado) se cambian los papeles, con los mismos cuatro nodos en la misma fila. Lo que ha cambiado son los signos, y con ellos el lado por el que se empieza en cada uno.',
        ],
      },
    ],
  },

  cara: {
    apartados: [
      {
        parrafos: [
          'Cada pared se ve por un lado, el del palito de cobre que lleva hasta su letra. El otro da a la piedra, y desde ahí no va a mirar nadie.',
        ],
      },
      {
        titulo: 'Lo dice el orden de las puntas',
        parrafos: [
          'Yendo de la primera punta a la segunda, el lado que se ve queda a la izquierda, así que con las puntas ya está dicho. A está escrita de (2, 2) a (2, 6), o sea, hacia arriba, y por eso mira a la izquierda. Con las dos puntas cambiadas miraría hacia la piedra, y desde fuera al pilar le faltaría esa cara.',
        ],
      },
      {
        titulo: 'La mitad de las columnas',
        parrafos: [
          '[Pintando las diez](caso:dan-la-espalda) salen 760, y saltándose las que dan la espalda, 380. La imagen es la misma, porque a una pared solo se llega por detrás después de atravesar el pilar, y al entrar en él la mirada ya se ha encontrado con otra que sí le daba la cara.',
        ],
      },
      {
        titulo: 'Las que van entre paréntesis',
        parrafos: [
          'En [la fila](salida) están también las que dan la espalda. No se van a pintar, pero de su nodo cuelga otra parte del mapa y hay que pasar por él para llegar a ella.',
        ],
      },
      {
        titulo: 'Un tabique son dos',
        parrafos: [
          'Si una pared fina se tiene que ver por los dos lados, se ponen dos en el mismo sitio, con las puntas al revés una de la otra. Estés donde estés, una te da la cara y la otra, la espalda.',
        ],
      },
    ],
  },

  corte: {
    apartados: [
      {
        parrafos: [
          'Una pared se acaba en algún sitio, y por eso no sirve para separar. Su recta sí. Alargada por los dos extremos hasta donde llegue su trozo de suelo, deja cualquier otro punto a un lado o al otro, o justo en ella.',
        ],
      },
      {
        titulo: 'Lo de tu lado va antes',
        parrafos: [
          '[Sigue el rayo](caso:un-rayo) que sale hacia el rombo. A este lado de la recta de B se encuentra con D, a 4,1, y con C, a 6,9. A 12,2 la cruza, y al otro lado le esperan E, a 13,2, y F, a 13,9. No puede volver, porque dos rectas se cortan en un punto como mucho, así que todo lo que encuentre a partir de ahí está más lejos.',
          'Eso les pasa a todos los rayos que salen del ojo. Nada de lo que hay al otro lado puede tapar a lo que hay en el tuyo,{fuchs p. 125} y se puede sacar primero todo lo de tu lado sin haber medido ninguna distancia. Luego, dentro de cada lado, se hace lo mismo con otra pared.',
        ],
      },
      {
        titulo: 'Cada una corta lo que le dejan',
        parrafos: [
          'La de [A](raiz) es la primera y cruza el mapa entero. La de B corta solo lo que quedó detrás de A, y por eso empieza en x = 2 y no en el borde. Cuanto más abajo está un nodo, más pequeño es el trozo de suelo que le toca.',
        ],
      },
      {
        titulo: 'En Quake es un plano',
        parrafos: [
          'Allí las paredes se inclinan y hay suelos encima de otros suelos, y con rectas no basta. Lo que se alarga es un polígono, y su plano corta el espacio en dos.{niveles § Preprocessing the World} El resto funciona igual.',
        ],
      },
    ],
  },

  delante: {
    apartados: [
      {
        parrafos: [
          'El lado hacia el que mira la pared del nodo. En el suelo es el trozo claro y en el árbol, la rama clara. Delante de B solo están las puntas de E y F que asoman por encima de su recta.',
        ],
      },
      {
        titulo: 'Delante no quiere decir cerca',
        parrafos: [
          'Es fácil confundirlos. Delante y detrás los decide la pared, y siguen igual aunque el ojo se vaya a la otra punta del mapa, mientras que cerca y lejos dependen de dónde esté el ojo. Desde la esquina, la punta del rombo está delante de B y es lo último que sale.',
        ],
      },
      {
        titulo: 'Se baja siempre, antes o después',
        parrafos: [
          'El signo de [la cuenta](cuenta) dice cuándo. Si es positivo, el ojo está a este lado y esta rama va antes que la pared, y si es negativo, va después de ella. Cuando [la imagen ya está llena](caso:de-cerca-a-lejos) ya no se baja.',
        ],
      },
      {
        titulo: 'Un muro con una puerta',
        parrafos: [
          'Son dos paredes en la misma recta, una a cada lado del hueco. Al cortar por la primera, la segunda no queda ni delante ni detrás, y se la puede mandar a cualquiera de los dos lados,{fuchs p. 125} porque dos paredes en fila no se tapan nunca. Este programa las manda delante.',
        ],
      },
    ],
  },

  detras: {
    apartados: [
      {
        parrafos: [
          'Casi todo cae a este lado. Detrás de A quedan siete paredes y delante, ninguna, y detrás de B quedan seis trozos y delante, dos. Es por cómo miran. Las paredes de un pilar miran hacia fuera y cada una tiene a las otras tres a la espalda, y además A está en el borde del mapa y le da la espalda a todo lo demás.',
        ],
      },
      {
        titulo: 'Tres veces detrás, y se ve',
        parrafos: [
          'D cuelga detrás de A, de B y de C, y con tanto «detrás» parece que no se va a ver nunca. Desde la esquina es [la segunda en salir](caso:desde-la-esquina) y ocupa 132 columnas. El ojo también está detrás de B y de C, así que para él ese es el lado que va primero.',
        ],
      },
    ],
  },

  cuenta: {
    apartados: [
      {
        parrafos: [
          'En el papel pone 4 × (−6) − 0 × (−2) = −24. Es la cuenta de B con el ojo en la esquina, y de todo eso solo se mira el signo. Positivo es delante y negativo, detrás.',
        ],
      },
      {
        titulo: 'De dónde salen los cuatro números',
        parrafos: [
          'El 4 y el 0 son de B, que va de (2, 6) a (6, 6) y avanza 4 a lo ancho y 0 a lo alto. Los otros dos son el sitio del ojo visto desde la primera punta, que lo tiene 6 más abajo y 2 a la izquierda. Se multiplica en cruz, lo ancho de una por lo alto del otro, y se resta.',
        ],
      },
      {
        titulo: 'Qué quiere decir el 24',
        parrafos: [
          'La pared mide 4 y el ojo está a 6 de su recta, y 4 × 6 son 24. Siempre sale el largo de la pared por la distancia a la recta. Para quedarse con la distancia habría que dividir, pero como aquí basta con el signo, esa división no se hace nunca.',
        ],
      },
      {
        titulo: 'Sirve para hacer el árbol y para leerlo',
        parrafos: [
          'Al [hacerlo](caso:construir) se prueba con las dos puntas de cada pared, para saber en qué montón va. Al recorrerlo se prueba con el ojo, una vez en cada nodo, y con diez cuentas por imagen ya está todo ordenado.',
        ],
      },
      {
        titulo: 'Justo en la recta da 0',
        parrafos: [
          '[Anda por debajo del rombo](caso:justo-en-la-recta) mirando la cuenta de G, que pasa de −3 a 0 y a 3. En el 0 el ojo ve la pared de canto, sin ninguna anchura, y da lo mismo por qué lado se empiece. Este programa cuenta el 0 como detrás, y DOOM también en las paredes inclinadas.{doom r_main.c, R_PointOnSide}',
        ],
      },
      {
        titulo: 'Por qué no se mide la distancia',
        parrafos: [
          'Ordenarlas de la más cercana a la más lejana es lo primero que se nos ocurre a casi todos, pero una pared tiene un trozo cerca y otro lejos. Imagina un pasillo con una pared de 18 metros que empieza a tu lado, a 1 metro. Si mides hasta su centro son 9, y una caja que esté detrás de ella, a 3 metros de ti, saldría antes.',
          'Medir hasta el punto más cercano falla al revés. La pared está entonces a 1 metro, y una silla arrimada a ella cinco metros más adelante, que la tapa, saldría después.',
        ],
      },
    ],
  },

  'pared-e': {
    apartados: [
      {
        parrafos: [
          'Tiene una punta a cada lado de la recta de B. Con la de abajo, (9, 4), la cuenta da −8, y con la de arriba, (12, 7), da 4, así que no puede ir entera a ninguno de los dos montones.',
        ],
      },
      {
        titulo: 'Por dónde se parte',
        parrafos: [
          'Yendo de una punta a la otra, la cuenta sube de −8 a 4 siempre al mismo ritmo, y en algún punto tiene que valer 0. En total sube 12, y para llegar a 0 sube 8, que son dos tercios. E avanza 3 a lo ancho y 3 a lo alto, y dos tercios de 3 son 2, así que [se corta](caso:partir-la-e) en (9 + 2, 4 + 2), que es (11, 6).',
        ],
      },
      {
        titulo: 'Se podría dejar entera',
        parrafos: [
          'Casi siempre saldría bien, pero mira lo que pasa [desde (16, 7)](caso:sin-partirla). E y F están enteras detrás de B, el ojo está un poco por delante de su recta, y el árbol saca antes a B, que está a 12, que a F, que está a 3,7. En la imagen aparecen siete columnas de una pared que no se tendría que ver.',
          'En este mapa solo ocurre desde el rincón de arriba a la derecha, que es un 5 % del suelo. Un fallo así es fácil que se le pase a quien prueba el juego.',
        ],
      },
      {
        titulo: 'La junta no se ve',
        parrafos: [
          'Partir E y F cuesta dos nodos, que son dos cuentas más en todas las imágenes, pero en lo que se ve no cambia nada. Los dos trozos de E terminan en el mismo punto, y al [pintarlos](caso:del-pintor) uno llega hasta la columna 206 y el otro empieza en la 207.',
        ],
      },
      {
        titulo: 'Tres que se pisan en rueda',
        parrafos: [
          'Con polígonos puede que no haya otra salida. Pon tres tiras de papel de manera que la primera pise a la segunda, la segunda a la tercera y la tercera a la primera. No hay ningún orden en el que se puedan pintar, y hay que cortar alguna.{fuchs p. 132, fig. 6}',
        ],
      },
    ],
  },

  arbol: {
    apartados: [
      {
        parrafos: [
          'Diez nodos, y ninguno sabe dónde está el ojo. Cada uno guarda la pared por la que se corta y lo que ha quedado a cada lado, y eso es igual de cierto se mire desde donde se mire.',
        ],
      },
      {
        titulo: 'Entonces, ¿dónde está el orden?',
        parrafos: [
          'En ningún sitio. Lo que está guardado son las separaciones, y el orden sale al preguntar en cada una de qué lado está el ojo. [Con el ojo en (0, 0)](caso:desde-la-esquina) la primera que sale es A, y [con el ojo en (16, 5)](caso:desde-el-otro-lado) el mismo árbol la saca la última.',
        ],
      },
      {
        titulo: 'Se hace una vez y se guarda',
        parrafos: [
          '[Se coge una pared](caso:construir), su recta reparte las demás en dos montones y con cada montón se vuelve a hacer lo mismo. Con ocho paredes es un momento. Con un nivel grande, si se prueban muchas antes de cada corte, pueden ser minutos o incluso horas,{bsp § Limitations of BSP Trees} así que se hace al terminar el nivel y se guarda con él. DOOM lo carga ya hecho.{doom p_setup.c, P_LoadNodes}',
        ],
      },
      {
        titulo: 'Cómo se recorre',
        parrafos: [
          'En cada nodo se hace [la cuenta](cuenta), se recorre la rama en la que está el ojo, se saca la pared y se recorre la otra rama. Dos paredes que cuelgan de ramas distintas no se comparan nunca entre ellas, porque [la recta que las separa](corte) ya ha dicho cuál va antes.',
        ],
      },
      {
        titulo: 'Lo que ocupa un nodo',
        parrafos: [
          'En DOOM son 52 bytes. Hay 16 de la recta, 32 de dos cajas que encierran lo que cuelga a cada lado y 4 que dicen por dónde se sigue.{doom r_defs.h, node_t}',
        ],
      },
      {
        titulo: 'Se parece a un árbol de búsqueda',
        parrafos: [
          'En uno de esos se elige una rama y la otra se descarta, y por eso importa tanto que tenga pocos niveles. Para pintar hay que pasar por todos los nodos, y la cuenta solo dice cuál de las dos ramas va primero. Por una sola se baja para otra cosa, que es [averiguar dónde está el ojo](caso:buscar-el-sitio).',
        ],
      },
    ],
  },

  raiz: {
    apartados: [
      {
        parrafos: [
          'Está arriba porque era la primera de la lista, y por nada más. Como primer corte es de los malos, porque deja siete paredes a un lado y ninguna al otro, y con eso no ha separado nada.',
        ],
      },
      {
        titulo: 'Empezar por E sale mejor',
        parrafos: [
          '[Su recta](caso:empezar-por-e) pasa entre los dos pilares sin partir ninguna otra pared, y deja cuatro a un lado y tres al otro. Salen ocho nodos en cinco niveles, cuando con A eran diez en siete.',
          'Las paredes salen luego en otro orden (A, D, C, B, E, H, G y F), y la imagen no cambia ni en una columna. Vale cualquier orden en el que ninguna quede tapada por otra que sale después, y para el mismo ojo suele haber varios.',
        ],
      },
      {
        titulo: 'Se llega a ella la primera, y puede salir la última',
        parrafos: [
          'Desde la esquina, el ojo está delante de A, en ese lado no hay nada y A sale enseguida. [Desde (16, 5)](caso:desde-el-otro-lado) está detrás, y la raíz tiene que esperar a las otras nueve.',
        ],
      },
    ],
  },

  'nodo-b': {
    apartados: [
      {
        parrafos: [
          'Al [recorrer el árbol desde la esquina](caso:desde-la-esquina) es el que se queda sobresaliendo. Su cuenta da −24, así que el ojo está detrás, y B no puede salir hasta que salgan los seis trozos que tiene a ese lado.',
        ],
      },
      {
        titulo: 'Quién se acuerda de ella',
        parrafos: [
          'La función que recorre el árbol se llama a sí misma para ocuparse de la rama de detrás, y mientras tanto la primera llamada se queda parada a la mitad, con B sin sacar. Nadie tiene que llevar una lista de pendientes. Cuando se llega a H hay tres esperando así, B, F y G.',
        ],
      },
      {
        titulo: 'Al otro lado de su recta',
        parrafos: [
          '[Con el ojo en (0, 7)](caso:cruzar-una-recta) la cuenta sale positiva. B espera entonces solo a los dos trozos de arriba, y los seis de detrás van después de ella.',
        ],
      },
      {
        titulo: 'Un orden cabe en diez signos',
        parrafos: [
          'Cada nodo solo se puede recorrer de dos maneras. Desde la esquina, los signos de la A a la H son + − − + + − − +, y los de los dos trozos de arriba, + −. Con eso está dicho el orden entero, y si das un paso y no cambia ninguno, las paredes salen igual que antes.',
        ],
      },
    ],
  },

  vacio: {
    apartados: [
      {
        parrafos: [
          'Cada baldosa blanca es una rama de la que ya no cuelga nada, o sea, un trozo de suelo por el que no pasa ninguna recta. Hay once, una más que nodos, porque se empieza con el suelo entero y cada corte parte un trozo en dos.',
        ],
      },
      {
        titulo: 'En cuál está el ojo',
        parrafos: [
          '[Ponlo entre los dos pilares](caso:buscar-el-sitio), en (8, 4), y baja siempre por el lado en el que está, sin volver atrás. Con cuatro cuentas se llega a la baldosa que hay delante de E.',
          'En DOOM cada trozo de suelo tiene su altura, y esta es la pregunta que hace el juego cuando algo va a dar un paso, para saber a qué altura quedaría.{doom p_map.c, P_CheckPosition}',
        ],
      },
      {
        titulo: 'El turno de quien se mueve',
        parrafos: [
          'Un personaje no es ninguna pared y no tiene nodo, pero siempre está en alguna baldosa, y el recorrido pasa por todas. A uno que esté en (8, 4), mirando desde la esquina, le toca salir después de C y antes de E, que es cuando se llega a la suya. Con un pie en cada lado de una recta la cosa se complica, porque entonces le tocan dos turnos.',
        ],
      },
      {
        titulo: 'Tres son piedra',
        parrafos: [
          'La que hay detrás de D es el interior del pilar cuadrado, y la de detrás de H y la de detrás del trozo pequeño de F, el del rombo. Un punto que acaba en una de ellas está dentro de una pared, y así se puede saber también si algo ha chocado.{bsp § BSP Trees}',
        ],
      },
      {
        titulo: 'En DOOM las paredes van aquí',
        parrafos: [
          'Sus nodos solo tienen la recta, y cada trozo de suelo lleva apuntadas las paredes que lo rodean.{doom r_bsp.c, R_Subsector} Como ninguno tiene esquinas hacia dentro, las de un mismo trozo no se tapan entre ellas, y dentro de él se puede empezar por la que sea.',
        ],
      },
    ],
  },

  salida: {
    apartados: [
      {
        parrafos: [
          'Lo único que promete el árbol de estas diez paredes es que a ninguna la tapa otra que salga después. Con eso basta para pintar bien.',
        ],
      },
      {
        titulo: 'La más cercana no va siempre antes',
        parrafos: [
          'Desde la esquina, lo más cercano de B está a 6,3 y lo más cercano de G, a 12, y sale antes G. No es un fallo. Como ninguna de las dos tapa a la otra, se pueden pintar en el orden que sea.',
        ],
      },
      {
        titulo: 'Leída del final al principio',
        parrafos: [
          'Es [el orden del pintor](caso:del-pintor), lo más lejano primero. Para que salga directamente así basta con empezar en cada nodo por la rama en la que no está el ojo, y por eso quien se equivoca de signo al programarlo ve salir las paredes justo al revés.',
        ],
      },
      {
        titulo: 'Contra ordenar 1024 distancias',
        parrafos: [
          'Los buenos métodos necesitan unas diez mil comparaciones, 1024 × 10, porque 1024 se puede partir por la mitad diez veces. El programa de este capítulo saca 1613 nodos de sus 1024 paredes cuando corta siempre por la primera, y son 1613 cuentas, seis veces menos. Además, con las distancias [no siempre sale bien](cuenta).',
        ],
      },
    ],
  },
};
