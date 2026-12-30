/**
 * Lo que se lee de cada pieza. El nivel es de este libro, y los números que salen de él los calculan `nivel.ts` e
 * `imagen.ts`; las cuentas están repetidas en la prueba de la lámina. Los del juego llevan su cita.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

export const OBRAS: Readonly<Record<string, string>> = {
  visible: '15_lib_1997_abrash_gpbb_ch64_quake_visible_surface_determination',
  tapado: '15_lib_1997_abrash_gpbb_ch66_quake_hidden_surface_removal',
  luces: '15_lib_1997_abrash_gpbb_ch68_quake_lighting_surface_caching',
  niveles: '15_lib_1997_abrash_gpbb_ch70_quake_pvs_and_bsps',
  juego: 'id-software-1997-quake',
  taller: 'id-software-1996-quake-tools',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  nivel: {
    apartados: [
      {
        parrafos: [
          'Seis salas vistas desde arriba, con las paredes levantadas y sin techo. Una unidad del plano son 16 téxeles, los puntos de los que está hecho el dibujo de una pared, y como en el mundo de Quake equivalen a dos pies,{luces § Decoupling Lighting from Rasterization} unos 60 centímetros, el nivel entero mide 14,6 metros por 17.',
          'El salón es el que tiene el pilar en medio. Debajo están la entrada, con un 9, y el almacén, con un 8. Encima, la sala del fondo, con un 3, y la capilla, con un 1. A la derecha, con un 2, hay un pasillo.',
        ],
      },
      {
        titulo: 'Once de cuarenta',
        parrafos: [
          'Desde donde está [el ojo](ojo) se ve algo de once polígonos, de cuarenta que hay. En un nivel del juego son unos diez mil,{visible § VSD: The Toughest 3-D Challenge of All} y a [la lista de aristas](aristas) de una imagen llegan quinientos como mucho.{niveles § Drawing the World} Los otros nueve mil quinientos hay que descartarlos a montones, porque cuantos más polígonos hay, más se tarda solo en preguntar por cada uno si se ve.{visible § Culling and Visible Surface Determination}',
          '[Sigue una imagen de principio a fin](caso:una-imagen) y verás por dónde se van los veintinueve que faltan. Doce están en sitios que no se ven desde esta parte del salón. Los cinco de la entrada quedan a la espalda y otros ocho miran hacia el otro lado. Quedan quince, y de esos, dos caen detrás del ojo y a otros dos los tapan los demás.',
        ],
      },
      {
        titulo: 'De bloques a paredes',
        parrafos: [
          'Quien hace el nivel no traza paredes. Coloca bloques macizos en un editor, unos pegados a otros, y un programa los junta, se queda con la piel y tira las caras que dan al exterior, porque el nivel está cerrado y nadie las va a ver nunca.{niveles § Preprocessing the World} Las que quedan miran todas hacia algún sitio por el que se puede andar, y el muro que separa dos salas son dos caras, una por cada lado.',
        ],
      },
      {
        titulo: 'Se mueve una pared',
        parrafos: [
          'Mientras se juega cambia el sitio desde el que se mira, pero las paredes siguen donde estaban. Todo lo que depende solo de ellas se calcula antes y se guarda con el nivel: [por dónde se corta](arbol), [qué se ve](listas) desde cada trozo y [cuánta luz](luz) recibe cada pared.',
          '[Abre un paso](caso:mover-una-pared) en el muro del salón. Por el hueco se ve la sala 2, que antes no se veía, y la luz del pasillo llega hasta la pared del fondo, así que las listas y la luz de antes ya no sirven. En un nivel de verdad, volver a hacerlas llevaba de diez minutos a media hora.{niveles § The Potentially Visible Set (PVS)}',
        ],
      },
      {
        titulo: 'Cerrado como una pecera',
        parrafos: [
          'Para saber si queda [una rendija](caso:una-rendija), el programa entra desde fuera y va pasando de un trozo a otro por donde no hay pared. Si llega hasta uno en el que han puesto algo, sea un monstruo, una lámpara o el sitio en el que empieza el jugador, es que el nivel está abierto. Entonces avisa, escribe en un archivo el camino que ha seguido y no prepara lo que se necesita para hacer las listas.{taller qutils/QBSP/OUTSIDE.C y QBSP.C, FillOutside}',
          'La orden `pointfile` del juego pinta ese camino con puntos, y siguiéndolos se da con el agujero.{juego WinQuake/r_part.c, R_ReadPointFile_f}',
        ],
      },
    ],
  },

  arbol: {
    apartados: [
      {
        parrafos: [
          'Una hoja es un trozo de nivel en el que ya no queda ninguna pared en medio, y por eso de las seis salas han salido nueve. El salón tiene un pilar en el centro y hay que dejarlo en cuatro, una por cada lado del pilar.',
        ],
      },
      {
        titulo: 'Lo que se gana con un trozo vacío',
        parrafos: [
          'Desde cualquier punto de una hoja se ve todo su borde, porque ninguna de las paredes que la rodean tapa a otra.{visible § The Structure of Quake Levels} Averiguar quién tapa a quién era un problema de cuarenta polígonos y pasa a ser de nueve hojas. Ese lo resuelve el orden en que se recorre el árbol, porque en cada corte se va primero al lado en el que está el ojo y las hojas van saliendo de cerca a lejos.',
        ],
      },
      {
        titulo: 'Por dónde se corta',
        parrafos: [
          'El programa alarga cada pared de lado a lado y cuenta cuántas de las otras partiría en dos. En este nivel salen once líneas distintas, y mientras la de x = 7 partiría cuatro paredes, hay seis que no partirían ninguna. Entre las que empatan se elige la que pasa más cerca del medio,{taller qutils/QBSP/SOLIDBSP.C, ChoosePlaneFromList} y por eso [el primer corte](caso:cortar-el-nivel) va por y = 8, que está a 6 del centro. La de y = 21 está a 7.',
          'Partir sale caro, porque cada trozo es un polígono más que recortar y proyectar en todas las imágenes. Aquí se ha podido hacer el árbol entero sin partir ninguna, pero un nivel real acababa con entre un 10 y un 15 % de polígonos de más.{niveles § Preprocessing the World}',
        ],
      },
      {
        titulo: 'En qué hoja está un punto',
        parrafos: [
          'Se baja desde arriba y en cada corte se mira de qué lado cae. El ojo está en (6, 9,5). La y pasa de 8, la x no llega a 14, la y no llega a 21, la x no llega a 7 pero sí pasa de 5, y la y no llega a 15. Ya es la hoja 6, con seis comparaciones y sin haber mirado ninguna pared.',
        ],
      },
      {
        titulo: 'Las paredes no bajan',
        parrafos: [
          'Cada una se queda en el corte que pasa por ella, y los que se hagan después ya no la parten. Al principio Quake las repartía entre las hojas,{visible § The Structure of Quake Levels} y al dejarlas arriba se ahorró tantos trozos que el juego entero fue un 10 % más rápido.{niveles § Preprocessing the World}',
        ],
      },
      {
        titulo: 'El décimo trozo',
        parrafos: [
          'Es el pilar, donde no puede haber nadie. Todo lo macizo de un nivel acaba en una misma hoja, la 0, que es la única que no tiene lista.{juego WinQuake/bspfile.h, dleaf_t} Si el ojo [se mete ahí](caso:andar), no hay nada apuntado sobre lo que se ve.',
        ],
      },
    ],
  },

  listas: {
    apartados: [
      {
        parrafos: [
          'En la fila de la 6 faltan la 2, la 5 y la 8. Cada fila es de una hoja y lleva los números de las que se pueden llegar a ver desde ella, así que antes de calcular nada de la imagen ya están descartados el pasillo, lo que hay detrás del pilar y el almacén.',
        ],
      },
      {
        titulo: 'Se busca una recta que quepa',
        parrafos: [
          'De una hoja a la de al lado se pasa por un hueco. Para saber si desde la 6 se ve la 1 se prueba si hay [alguna recta](caso:quien-ve-a-quien) que pase por todos los huecos que hay entre las dos. Con una basta, porque entonces hay algún punto de la 6 desde el que se ve algo de la 1.{taller qutils/VIS/FLOW.C, RecursiveLeafFlow}',
          'A la 2 no llega ninguna, porque habría que subir a la sala 3, pasar a la capilla y volver a bajar, y una recta no da la vuelta.',
        ],
      },
      {
        titulo: 'Igual del derecho y del revés',
        parrafos: [
          'Si desde la 6 se ve la 1, desde la 1 se ve la 6, porque la recta es la misma. De los 57 sitios llenos, nueve son cada hoja consigo misma y los otros 48 van por parejas. Quien diseña puede leer la tabla por columnas. La capilla, que es la 1, está en las nueve filas, y lo que se ponga en ella habrá que tenerlo en cuenta desde cualquier sitio del nivel, mientras que el almacén solo está en tres.',
        ],
      },
      {
        titulo: 'Le sobra, pero no le falta',
        parrafos: [
          'Una fila vale para toda la hoja, y desde cada punto se ve bastante menos de lo que pone. Con el ojo donde está, las seis hojas de la lista suman 28 polígonos y a la vista hay 11, así que sobra más de la mitad. En los niveles del juego eran dos o tres veces los que se veían,{niveles § The Potentially Visible Set (PVS)} y en algún sitio, cinco.{tapado § Leveling and Improving Performance}',
          'Mirar de más solo cuesta tiempo. Si faltara una hoja que se ve, en la pantalla saldría un agujero.',
        ],
      },
      {
        titulo: 'Mientras se está haciendo el nivel',
        parrafos: [
          'Seguir todas las rectas es muy lento, y para ir probando existe `vis -fast`, que saca unas listas aproximadas en poco tiempo.{taller qutils/README.TXT} Con [una rendija](caso:una-rendija) no se puede hacer ninguna. El juego arranca de todas formas, y como no encuentra la lista, da por visibles todas las hojas desde todas.{juego WinQuake/model.c, Mod_DecompressVis}',
        ],
      },
    ],
  },

  lamparas: {
    apartados: [
      {
        parrafos: [
          'De cada una se guarda dónde está y un número, 300 si nadie pone otro.{taller qutils/LIGHT/ENTITIES.H, DEFAULTLIGHTLEVEL} Es su fuerza y también hasta dónde llega, porque la luz pierde uno por cada téxel que recorre, y a los 300, que son unos once metros, se ha terminado.',
        ],
      },
      {
        titulo: 'Una lámpara y un punto de la pared',
        parrafos: [
          'La del oeste está a 10 unidades de la pared del fondo, que son 160 téxeles, así que llegan 300 − 160 = 140. Se apunta la mitad, 70, y así caben varias lámparas antes de llegar a 255, que es lo más que se puede guardar en un byte.{taller qutils/LIGHT/LTFACE.C, SingleLightFace y LightFace}',
          'Tres unidades más a la derecha la distancia es de 167 téxeles, y además la luz ya no llega de frente. De lado puede perder hasta la mitad, pero aquí se ladea poco y solo pierde un 2 %. Se apuntan (300 − 167) × 0,98 ÷ 2 = 65.',
        ],
      },
      {
        titulo: 'Dónde empieza la sombra',
        parrafos: [
          '[Con la del oeste sola](caso:medir-la-luz), las tres últimas medidas se quedan a cero, porque la recta que va de la lámpara a la pared choca antes con el pilar. Se puede sacar con una regla de tres. De la lámpara, en (2, 11), a la esquina del pilar, en (5, 17), se avanzan 3 a lo ancho y 6 a lo largo. De ahí a la pared quedan 4 a lo largo, que son 2 a lo ancho, y la sombra empieza en x = 7.',
          'Hay que hacerlo con cada medida y cada lámpara, y como en este nivel hay 1904 medidas y siete lámparas, son 13\u202F328 rectas que seguir hasta ver si chocan con algo.',
        ],
      },
      {
        titulo: 'En qué no se parece a una bombilla',
        parrafos: [
          'De una bombilla, al doble de distancia llega la cuarta parte, mientras que esta va bajando siempre al mismo paso. Tampoco rebota: lo que recibe una pared no vuelve a salir hacia las demás, y el rincón al que no llega ninguna recta se queda a oscuras. En Quake 2 se calcularon los rebotes, y preparar un nivel pasó a costar hasta una hora.{niveles § The Potentially Visible Set (PVS)}',
        ],
      },
      {
        titulo: 'Las que parpadean',
        parrafos: [
          'De una luz que tiembla no se sabe antes cuánto va a dar en cada momento, pero sí a qué sitios llega. Eso se mide aparte, en otro [mapa de luz](luz) de la misma pared. Puede haber hasta cuatro por pared,{juego WinQuake/bspfile.h, MAXLIGHTMAPS} y diez veces por segundo el juego cambia la fuerza con la que suma cada uno.{juego WinQuake/r_light.c, R_AnimateLight}',
        ],
      },
    ],
  },

  luz: {
    apartados: [
      {
        parrafos: [
          'Donde llega más luz, el escalón está más alto y es más claro. La pared mide 160 × 96 téxeles y hay una medida cada 16, así que contando los dos bordes salen once a lo ancho y siete a lo alto, setenta y siete en total.',
        ],
      },
      {
        titulo: 'De izquierda a derecha, a la altura de los ojos',
        parrafos: [
          'Pone 77, 80, 82, 119, 123, 126, 115, 116, 65, 75 y 72. A las tres primeras solo les da [la lámpara del oeste](lamparas), y un poco la de la entrada. El salto a 119 está donde empieza a verse la del este, que hasta ahí tenía el pilar delante, y la bajada a 65, donde el pilar tapa la del oeste.',
        ],
      },
      {
        titulo: 'Con las cuatro esquinas no basta',
        parrafos: [
          'Lo corriente era calcular la luz en las esquinas de cada polígono y repartirla por dentro.{niveles § Lighting} Las de esta pared tienen 64, 63, 77 y 72, y las repartas como las repartas no sale el 128 que hay en medio. Para que saliera habría que cortar la pared en trozos y tener así más esquinas, con lo que habría más polígonos en cada imagen, mientras que con las medidas aparte la pared sigue siendo uno solo por muchas sombras que tenga.',
        ],
      },
      {
        titulo: 'Ninguna sombra acaba en una raya',
        parrafos: [
          'Un téxel que está a mitad de camino entre el 82 y el 119 se ilumina con 100,5, que es la media. La sombra más dura que puede haber tarda 16 téxeles en aclararse, unos 60 centímetros.',
        ],
      },
      {
        titulo: 'Estalla algo',
        parrafos: [
          '[Una explosión](caso:una-explosion) alcanza 350 téxeles, pierde 300 por segundo y a la mitad de un segundo se apaga.{juego WinQuake/cl_tent.c, CL_ParseTEnt} Lo que da se suma a las medidas que ya había. Con esta, 55 de las 77 llegan a 255 y de ahí no pasan, y en medio de la pared desaparecen las sombras.',
          'Nadie mira si hay algo en medio, y la última del recorrido, que estalla en el pasillo, ilumina el salón a través del muro.{juego WinQuake/r_surf.c, R_AddDynamicLights} Según Abrash es muy inexacto, y casi nadie lo nota si no lo está buscando.{niveles § Dynamic Lighting}',
        ],
      },
    ],
  },

  ojo: {
    apartados: [
      {
        parrafos: [
          'Dos números dicen dónde está y otro, hacia dónde mira. En cuanto cambia uno de los tres hay que hacer la imagen entera, aunque solo se haya girado un grado.',
        ],
      },
      {
        titulo: 'Dónde cae el pilar en la pantalla',
        parrafos: [
          'La cara del pilar está 5,5 por delante, con un borde 1 a la izquierda y el otro 1 a la derecha. Con 90 grados de abertura, lo que está tan a un lado como hacia delante cae en el borde de la pantalla, a 160 columnas del centro, así que los dos del pilar caen a 160 × 1 ÷ 5,5 = 29 columnas, y la cara ocupa de la 131 a la 189.',
        ],
      },
      {
        titulo: 'Pegado al pilar',
        parrafos: [
          '[Al acercarse](caso:andar) hasta 0,6, la misma cuenta da 267 columnas a cada lado. Solo hay 160, y el pilar llena la pantalla. El programa no sabe que hay tan poco que ver y, como sigue en la hoja 6 con [la misma lista](listas), lleva diez polígonos hasta la pantalla para que se vea uno.',
        ],
      },
      {
        titulo: 'En un sitio donde no se puede estar',
        parrafos: [
          'Un truco o un fallo pueden dejar el ojo dentro de la piedra. Allí no hay lista que leer, y Quake da por visibles todas las hojas del nivel.{juego WinQuake/model.c, Mod_LeafPVS} Es lo más lento que podía hacer, y con cualquier otra respuesta se arriesgaba a dejar agujeros en la imagen.',
        ],
      },
      {
        titulo: 'Lo que se aprovecha al girar',
        parrafos: [
          '[Al volverse](caso:girar) sin moverse del sitio no se cambia de hoja, y valen las [marcas](marcas) que ya estaban puestas. Vale también casi todo lo que hay en [la caché](cache), porque una pared con su luz es la misma se mire desde donde se mire. Hay que recorrer el árbol, proyectar y repartir las líneas otra vez.',
        ],
      },
    ],
  },

  marcas: {
    apartados: [
      {
        parrafos: [
          'En las hojas del árbol pone 46, 45, 44 o 43. Cada número es una vez que el ojo cambió de hoja, y en esta imagen solo cuentan las que llevan el último.',
        ],
      },
      {
        titulo: 'Se olvidan las viejas sin tocarlas',
        parrafos: [
          'Al cambiar de lista habría que quitar las marcas de antes y poner las nuevas. Quake suma uno a un contador y escribe el resultado en las hojas de la lista, y como en las demás sigue el número que tuvieran, que ya no coincide, dejan de estar marcadas sin que nadie las toque.{niveles § Drawing the World} Aquí solo se ahorra borrar nueve, pero un nivel puede tener 8192 hojas.{juego WinQuake/bspfile.h, MAX_MAP_LEAFS}',
        ],
      },
      {
        titulo: 'De la hoja hacia arriba',
        parrafos: [
          'Desde cada hoja marcada se sube por [el árbol](arbol) escribiendo el mismo número en los cortes, hasta encontrar uno que ya lo tenga.{juego WinQuake/r_main.c, R_MarkLeaves} Ocho de los nueve cortes acaban con el 46. El que falta es y17, del que solo cuelgan la hoja 5 y el pilar, y al llegar a él se da la vuelta sin mirar lo que hay debajo.',
        ],
      },
      {
        titulo: 'Cuándo se vuelve a escribir',
        parrafos: [
          'Solo al cambiar de hoja. La función empieza comparando la de ahora con la de la imagen anterior y, si es la misma, termina ahí. [Andando por el salón](caso:andar), el primer paso no toca ninguna marca, el segundo escribe un 47 en siete hojas y el tercero, dentro del pilar, un 48 en las nueve.',
          'Si el nivel [no tiene listas](caso:una-rendija) también se marcan las nueve, y el árbol solo puede descartar por el lado hacia el que se mira.',
        ],
      },
      {
        titulo: '¿Y cuando se acabe el contador?',
        parrafos: [
          'Es un entero de 32 bits. Aunque se cambiara de hoja en todas las imágenes, a 60 por segundo tardaría 414 días en llegar al final.',
        ],
      },
    ],
  },

  piramide: {
    apartados: [
      {
        parrafos: [
          'Entre las dos rayas que salen del ojo está lo que puede salir en la imagen. Son dos de los cuatro planos de una pirámide que tiene la punta en el ojo, y cada uno pasa por un borde de la pantalla. Los de arriba y abajo no se distinguen en el plano.',
        ],
      },
      {
        titulo: 'Se pregunta por la caja',
        parrafos: [
          'Cada trozo del árbol va metido en una caja. [Mirando al este](caso:girar), la de la hoja 3 va de (0, 21) a (14, 28), y la esquina que más cerca está de entrar es (14, 21), que queda 8 por delante del ojo y 11,5 a su izquierda. Con 90 grados se ve lo que está más hacia delante que hacia un lado, y 8 es menos que 11,5. Si esa esquina no entra, no entra ninguna, y con esa cuenta se descartan las seis paredes de la sala.',
        ],
      },
      {
        titulo: 'Dos salas de una vez',
        parrafos: [
          'La caja de un corte envuelve todo lo que cuelga de él. Mirando al sur, la del corte que separa la capilla del pasillo queda fuera entera, y ya no se baja a ninguna de las dos. En un nivel grande casi todo está fuera de la pirámide, y así se quita en trozos enormes y casi gratis.{visible § Nodes Inside and Outside the View Frustum}',
        ],
      },
      {
        titulo: 'La hoja que se cuela',
        parrafos: [
          'También mirando al este, la 7 está entera a la espalda y aun así pasa la prueba. El plano de la izquierda quita lo que queda demasiado a la izquierda, y la esquina (5, 8), que está 1 por detrás y 1,5 a la derecha, no lo está. El de la derecha quita lo que queda demasiado a la derecha, y la (5, 21) tampoco lo está. A cada plano le vale una esquina distinta, y nadie comprueba que alguna valga para los dos.{juego WinQuake/r_bsp.c, R_RecursiveWorldNode} El error no se ve, porque al recortar sus paredes no queda ningún trozo, y lo único que se pierde es el tiempo de recortarlas.',
        ],
      },
      {
        titulo: 'Una pared a medias',
        parrafos: [
          'Mirando otra vez al norte, la pared del oeste del salón queda 6 a la izquierda, así que no entra en la pantalla hasta que está también 6 por delante, en y = 15,5. Se corta por ahí, y de las 13 unidades que mide quedan 5,5.',
        ],
      },
    ],
  },

  aristas: {
    apartados: [
      {
        parrafos: [
          'Trece polígonos proyectados y todavía nada pintado. De cada uno se apuntan los bordes. En el dibujo están apilados por turno, con el que ha salido antes del árbol encima.',
        ],
      },
      {
        titulo: 'Un borde es una suma por línea',
        parrafos: [
          'Se apunta en qué columna está y cuánto se corre de una línea a la siguiente, además de a quién pertenece.{juego WinQuake/r_shared.h, edge_s} El borde de arriba de la pared del oeste entra por la línea 20 en la columna 0 y avanza 2 columnas en cada línea. En la 21 va por la 2, en la 22 por la 4, y así hasta la 76. No hay que volver a proyectar nada.',
        ],
      },
      {
        titulo: 'De 56 lados a 32',
        parrafos: [
          'Catorce están tumbados y no se apuntan, porque ninguna línea los cruza. Otros diez ya los había apuntado la pared de al lado, que tiene la misma esquina. Aprovecharlos deja en casi la mitad el trabajo de recortar, ordenar y seguir los bordes.{tapado § Edges versus Spans}',
        ],
      },
      {
        titulo: 'Dos con el mismo turno',
        parrafos: [
          'El pilar lleva el 2, y los dos trozos de la pared del fondo llevan los dos el 8. Están en el mismo corte, uno a cada lado de la puerta, y ninguno puede tapar al otro. Donde sí se tapan dos, los turnos son siempre distintos, y para saber cuál se ve [se comparan dos enteros](tramos).',
        ],
      },
      {
        titulo: 'Si la lista se llena',
        parrafos: [
          'Si no se le pide más, Quake reserva sitio para 800 superficies y 2400 bordes,{juego WinQuake/r_shared.h, NUMSTACKSURFACES y NUMSTACKEDGES} y el polígono que llega cuando ya no cabe se queda fuera.{juego WinQuake/r_draw.c, R_RenderFace} [Con sitio para once](caso:no-caben) se pierden el techo y el suelo, que aquí son los dos últimos en salir del árbol. El juego lleva la cuenta de los que ha dejado fuera, pero no dice nada a menos que se le pida en la consola con `r_reportsurfout`.{juego WinQuake/r_main.c, R_RenderView_}',
          'Ampliarla no serviría de mucho, porque está pensada para los quinientos polígonos que puede haber en una imagen, y si llegaran cinco mil se iría todo el tiempo en ordenar bordes.{niveles § Drawing the World}',
        ],
      },
    ],
  },

  tramos: {
    apartados: [
      {
        parrafos: [
          'Aquí ya se sabe de quién es cada píxel. Las 200 líneas de la pantalla han quedado repartidas en 1184 trozos, que encajan uno detrás de otro. En el dibujo hay una franja por cada diez líneas, y en medio, levantada, está la que queda a la altura de los ojos.',
        ],
      },
      {
        titulo: 'Solo se decide en los bordes',
        parrafos: [
          'Entre un borde y el siguiente no empieza ni acaba nadie, y el que mandaba sigue mandando. [La línea de los ojos](caso:una-linea) tiene 320 píxeles y 22 bordes, así que basta con decidir 22 veces. En cada uno se mira, entre los que han empezado y no han acabado, cuál lleva el turno más bajo, y si ha cambiado se cierra un trozo y se abre otro.',
        ],
      },
      {
        titulo: 'Los que se quedan sin nada',
        parrafos: [
          'De los trece que estaban en la pantalla, dos no consiguen ni un píxel. Son la pared del oeste de la sala 3, que tiene delante la del fondo del salón, y la del este de la capilla. Tampoco se les hace sitio en [la caché](cache), y se nota, porque una pared se mezcla entera con su luz aunque solo asome un trozo.{luces § Surface Caching}',
          'Con [la puerta cerrada](caso:cerrar-la-puerta) son seis los que se quedan sin nada.',
        ],
      },
      {
        titulo: 'Lo que se habría pintado dos veces',
        parrafos: [
          'Si cada polígono se pintara entero serían 93\u202F656 píxeles en una pantalla de 64\u202F000, un 46 % de más. Quake lo hacía así al principio, de atrás hacia delante, y lo normal era que sobrara un 50 %.{tapado § Leveling and Improving Performance}',
        ],
      },
      {
        titulo: 'Se reparte por líneas y se pinta por paredes',
        parrafos: [
          'Primero van todos los trozos de una pared y después todos los de otra, aunque estén salteados por la pantalla. Mientras dura una pared se lee siempre la misma textura, y es más probable que el procesador la tenga a mano.{niveles § Drawing the World}',
        ],
      },
    ],
  },

  cache: {
    apartados: [
      {
        parrafos: [
          'La pared del oeste mide 208 téxeles por 96 y ocupa aquí 19\u202F968 bytes, uno por téxel. Sin la luz bastaría con guardar un trozo y repetirlo, pero con ella ya no hay dos iguales.',
        ],
      },
      {
        titulo: 'Se paga la primera vez',
        parrafos: [
          'Las nueve paredes que se ven suman 57\u202F984 téxeles, y como mezclar cada uno cuesta 2,25 ciclos, son unos 130\u202F000 en total. Pintar los 64\u202F000 píxeles de la pantalla, a 7,5 cada uno, son 480\u202F000.{luces § Size and Speed} Si hubiera que mezclar siempre, cada imagen costaría un 27 % más.',
          'Lo que se ve ahora se veía casi todo en la imagen anterior. [Gira diez grados](caso:se-llena-la-cache) y no habrá que mezclar ninguna.',
        ],
      },
      {
        titulo: 'La misma pared en dos tamaños',
        parrafos: [
          'La del fondo está a 11,5, y un téxel suyo mide en la pantalla 160 ÷ 11,5 ÷ 16 = 0,87 píxeles. Como no llega a uno, se guarda con la mitad de ancho y la mitad de alto, 80 × 48, que son 3840 bytes en lugar de 15\u202F360. [Al acercarse](caso:se-llena-la-cache) ya no basta y se hace a tamaño entero, aunque la pequeña siga en la memoria.',
        ],
      },
      {
        titulo: 'Una aguja que da vueltas',
        parrafos: [
          'Las paredes se van poniendo donde marca la aguja, una detrás de otra. Cuando la siguiente no cabe en lo que falta hasta el final, la aguja vuelve al principio y se quita lo que haya allí, sin mirar si se estaba usando.{juego WinQuake/d_surf.c, D_SCAlloc} Así no hay que llevar la cuenta de cuándo se usó cada una, y la que se va es casi siempre la más vieja.',
          'Con 600 KB, la más vieja es de hace muchas imágenes. Aquí hay siete veces y media menos, y a la cuarta imagen la aguja se lleva la pared del fondo, que está a la vista.',
        ],
      },
      {
        titulo: 'Cuando no da abasto',
        parrafos: [
          'Si en una sola imagen la aguja da la vuelta entera, empieza a quitar paredes recién hechas, y en la siguiente hay que volver a hacerlas. El juego lo detecta y enseña un icono, que se llama `ram`, en la parte de arriba de la pantalla.{juego WinQuake/screen.c, SCR_DrawRam}',
          'Con [una explosión](caso:una-explosion) cerca pasa algo parecido, porque la luz es distinta en cada imagen y ninguna de las paredes que alcanza se puede aprovechar. Cuando se apaga se hacen una vez más, ya que las guardadas llevan todavía su luz.{juego WinQuake/d_surf.c, D_CacheSurface}',
        ],
      },
    ],
  },

  imagen: {
    apartados: [
      {
        parrafos: [
          'Cada téxel del pilar sale casi dos veces, porque su cara tiene 32 de ancho y en la pantalla ocupa 58 columnas. Para pintarla hay que saber, píxel a píxel, cuál toca.',
        ],
      },
      {
        titulo: 'La mitad de la pared no está en la mitad',
        parrafos: [
          'Mira [en diagonal](caso:de-16-en-16) la pared del oeste. En la columna 0 está a 4,24 y le toca el téxel 24. En la 210 está a 12,34 y le toca el 207. En la 105, a medio camino, la media de los dos sería el 116, y ese queda demasiado lejos, porque la parte cercana de la pared ocupa más pantalla que la otra.',
          'Hay que promediar otra cosa. La media de 24 ÷ 4,24 y 207 ÷ 12,34 es 11,22, la de 1 ÷ 4,24 y 1 ÷ 12,34 es 0,1584, y al dividir la primera entre la segunda sale el 71, que es el bueno.',
        ],
      },
      {
        titulo: 'Quince divisiones en vez de 210',
        parrafos: [
          'Una división por píxel era demasiado. Quake divide en los extremos del tramo y cada 16 píxeles, y en medio avanza a pasos iguales.{niveles § Rasterization} En esta pared son quince, y la junta que peor queda se aparta 0,44 píxeles de su sitio. Con dos divisiones, una en cada punta, hay una junta que se va 55 píxeles.',
        ],
      },
      {
        titulo: 'Cuántas imágenes por segundo',
        parrafos: [
          'Sumando lo que cuesta mezclar y lo que cuesta pintar salen unos 10 ciclos por píxel. A 640 × 400 son 256\u202F000 píxeles, o sea 2,56 millones de ciclos, y un Pentium a 100 MHz tiene cien millones por segundo. Caben 39 imágenes, y Abrash lo redondea a 40.{luces § Size and Speed}',
        ],
      },
      {
        titulo: 'Un píxel sin dueño',
        parrafos: [
          'En un nivel cerrado se mire adonde se mire hay una pared, un techo o un suelo, y todos los píxeles tienen dueño. Si se pierde algún polígono, como [cuando la lista está llena](caso:no-caben), queda el color de fondo. Quake lo pone como una superficie más, detrás de todas las otras.{juego WinQuake/r_edge.c, R_BeginEdgeFrame}',
        ],
      },
    ],
  },

  profundidad: {
    apartados: [
      {
        parrafos: [
          'La misma imagen en relieve, donde cada píxel sube según lo cerca que está lo que se ve en él. El pilar, a 5,5, queda más del triple de alto que la pared del fondo de la sala 3, que está a 18,5.',
        ],
      },
      {
        titulo: 'Restar siempre lo mismo',
        parrafos: [
          'Lo que se guarda es uno dividido entre la distancia. En la pared del oeste vale 160/960 en la columna 0, 159/960 en la 1 y 158/960 en la 2, y hasta la 76 se quita 1/960 cada vez.{juego WinQuake/d_scan.c, D_DrawZSpans} Con la distancia no saldría tan bien: iría de 6 a 11,5 cada vez más deprisa, y habría que calcularla en todos los píxeles.',
        ],
      },
      {
        titulo: 'De lejos se confunde',
        parrafos: [
          'El número se multiplica por 32\u202F768 y se le quitan los decimales, para que quepa en dos bytes. Lo que está a 100 téxeles lleva un 327 y lo que está a 101, un 324, y se distinguen bien. A 1000 sale 32, y a 1020 sale otra vez 32. En esos veinte téxeles el búfer no sabe quién va delante, y en el empate se queda el último que llega.{juego WinQuake/d_polyse.c, D_PolysetDrawSpans8}',
        ],
      },
      {
        titulo: 'El arma hace trampa',
        parrafos: [
          'La que lleva el jugador en la mano se compara como si estuviera tres veces más cerca.{juego WinQuake/r_alias.c, R_AliasDrawModel} Si no, al pegarse a una pared el cañón se metería en ella y dejaría de verse. Con el triple, una pared solo lo tapa si está a menos de la tercera parte de su distancia.',
        ],
      },
      {
        titulo: 'Entre una imagen y la siguiente',
        parrafos: [
          'No se borra. [Los tramos](tramos) cubren la pantalla entera, y al apuntar lo cerca que están pisan todo lo que hubiera de la imagen anterior, también [el monstruo](monstruo), que se compara siempre con las paredes de ahora.',
        ],
      },
    ],
  },

  monstruo: {
    apartados: [
      {
        parrafos: [
          'Cada monstruo está hecho de entre trescientos y quinientos triángulos, y puede haber una docena a la vez.{niveles § Polygon Models and Z-Buffering} Con meter uno solo en [la lista de aristas](aristas) se juntarían en ella tantos polígonos como los del nivel que hay a la vista.',
        ],
      },
      {
        titulo: 'Un pie en cada hoja',
        parrafos: [
          'Al principio se cortaba con el árbol, como si fuera una pared, y cada trozo se pintaba al llegar a su hoja. Pero al andar cambia de hojas, y si coinciden dos monstruos en la misma, el árbol no dice nada de cuál va delante. Carmack lo arregló de una manera que a Abrash le sorprendió por lo simple, que es comparar la distancia en cada píxel.{tapado § Drawing Moving Objects}',
        ],
      },
      {
        titulo: 'Asoma por un lado',
        parrafos: [
          'Está a 8,5, y en todos sus píxeles lleva 1 ÷ 8,5 = 0,118. Donde está el pilar, en [el búfer](profundidad) pone 0,182, que es más, y no se pinta. Donde está la pared del fondo pone 0,087, y se pinta encima. [De sus 1139 píxeles](caso:detras-del-pilar) salen 864.',
          'Si se esconde del todo se comparan 762 para no pintar ninguno. Y si se mete justo detrás del pilar, en la hoja 5, ni se compara, porque a esa hoja no se ha llegado.',
        ],
      },
      {
        titulo: 'La luz del suelo que pisa',
        parrafos: [
          'Las lámparas no lo iluminan una a una. Se mira cuánta luz hay en el suelo debajo de él y se le da esa, siempre desde el mismo lado, esté donde esté la lámpara. Es muy poco exacto, y basta para que se pueda esconder en lo oscuro.{niveles § Polygon Models and Z-Buffering} Sombra en las paredes no deja ninguna, porque [las suyas](luz) se midieron cuando el nivel estaba vacío.',
        ],
      },
      {
        titulo: 'Los que están lejos',
        parrafos: [
          'Sus triángulos miden cuatro o cinco píxeles. En lugar de rellenarlos se pintan las esquinas y se va partiendo por la mitad cada lado que mida dos píxeles o más, hasta que no queda hueco. Con triángulos grandes sería lentísimo, pero con estos los modelos lejanos pasaron a dibujarse el triple de rápido. Se escribió en una tarde.{niveles § The Subdivision Rasterizer}',
        ],
      },
    ],
  },

  puerta: {
    apartados: [
      {
        parrafos: [
          'Se mueve como un monstruo y se dibuja como una pared. Tiene pocos bordes y tapa mucho, justo lo que le va bien a [la lista de aristas](aristas).',
        ],
      },
      {
        titulo: 'Qué turno le toca',
        parrafos: [
          'Como no está en el árbol, nadie le ha dado turno. Se corta con los planos del árbol hasta que cada trozo cae dentro de una sola hoja, y ese trozo se queda con el de su hoja.{niveles § BSP Models} Esta cae entera en la 4 y lleva el 7. El pilar y la pared del oeste, con el 2 y el 5, van delante de ella, y las paredes de la sala 3, del 10 al 12, van detrás.',
        ],
      },
      {
        titulo: 'Lo que ahorra al cerrarse',
        parrafos: [
          'Menos de lo que parece. [Ciérrala](caso:cerrar-la-puerta) y de once polígonos a la vista se pasa a ocho, pero a la pantalla han llegado catorce. Los seis que tapa se han recortado y proyectado igual, porque [las listas](listas) están hechas para cuando se abra.{niveles § BSP Models}',
        ],
      },
      {
        titulo: 'La luz la atraviesa',
        parrafos: [
          'El programa que mide [la luz](luz) solo carga las paredes que no se mueven, y para él ahí hay un hueco.{taller qutils/LIGHT/LIGHT.C, main} La lámpara de la sala 3 llega a poner 77 en la pared del este del salón, y con la puerta cerrada los sigue poniendo.',
        ],
      },
      {
        titulo: 'Dos en la misma hoja',
        parrafos: [
          'Tendrían el mismo turno, y entonces sí se mira cuál está más cerca. Se deja un margen del 1 %, para que con el redondeo no salga una vez una y otra vez la otra.{juego WinQuake/r_edge.c, R_LeadingEdge} Vale también para una puerta y una caja de munición, porque las cajas y los puentes que se mueven se dibujan igual.{niveles § BSP Models}',
        ],
      },
    ],
  },
};
