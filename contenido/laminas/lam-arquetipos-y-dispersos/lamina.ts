import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lamina: Lamina = {
  id: 'lam-arquetipos-y-dispersos',
  titulo: 'Seis cosas, guardadas de dos maneras',
  pregunta: '¿Qué se mueve al ponerle velocidad al barril?',
  omite: [
    'Las seis entidades y los órdenes son los que escribe el programa de esta página. En un juego hay miles, y las columnas son largas.',
    'Los huecos libres que un vector guarda al final para crecer no se dibujan.',
    'Las cosas aparecen con todos sus componentes puestos. Si se los ponen de uno en uno, cada vez se mudan de tabla.',
  ],
  fuentes: [
    {
      recurso: '15_gui_2019_caini_ecs_back_and_forth_part2_sparse_sets',
      lugar: '«Archetypes» e «Independent sparse sets»',
    },
    { recurso: '15_esp_2026_flecs_queries', lugar: '«Caching: what is it?»' },
    {
      recurso: '15_esp_2026_entt_entity_registry_docs',
      lugar: '«Storage» y «Pointer stability»',
    },
  ],
  piezas: [
    {
      id: 'tablas',
      padre: null,
      nombre: 'Una tabla por combinación',
      categoria: 'ilustracion',
      queEs: 'Cuatro tablas, una para cada grupo de componentes que lleva alguien.',
      porQue: 'Las que tienen lo mismo van juntas, y dentro de una tabla no hay nada que preguntar.',
      sinElla: 'Habría que mirar entidad por entidad qué tiene cada una.',
      termino: 'arquetipo',
    },
    {
      id: 'tablas/duendes',
      padre: 'tablas',
      nombre: 'La de posición, velocidad, vida y dibujo',
      categoria: 'ilustracion',
      queEs: 'Empieza con dos filas, los duendes 1 y 3.',
      porQue: 'Son las que se mueven y pueden morir. El barril empujado tiene esas mismas cuatro cosas.',
      sinElla: 'La habría creado el barril al llegar.',
      cifras: [{ nombre: 'Lo que ocupa una fila', valor: '36 bytes', categoria: 'abi' }],
    },
    {
      id: 'tablas/duendes/nueva',
      padre: 'tablas/duendes',
      nombre: 'La fila del barril, al llegar',
      categoria: 'ilustracion',
      queEs:
        'La tercera fila. Trae 28 bytes de su tabla de antes, y su velocidad se escribe por primera vez.',
      porQue: 'Se añade al final, que es donde no estorba a nadie.',
      sinElla: 'El barril no podría rodar, porque en su tabla no hay velocidades.',
      cifras: [{ nombre: 'Lo que se copia de la fila vieja', valor: '28 bytes', categoria: 'observacion' }],
    },
    {
      id: 'tablas/barriles',
      padre: 'tablas',
      nombre: 'La de posición, vida y dibujo',
      categoria: 'ilustracion',
      queEs: 'Empieza con dos filas, el barril y el tonel.',
      porQue: 'Se pueden romper y no se mueven.',
      sinElla: 'Los dos tendrían una velocidad que no usa nadie.',
      cifras: [{ nombre: 'Lo que ocupa una fila', valor: '28 bytes', categoria: 'abi' }],
    },
    {
      id: 'tablas/barriles/hueco',
      padre: 'tablas/barriles',
      nombre: 'La fila que deja el barril',
      categoria: 'ilustracion',
      queEs: 'La primera de su tabla. Se queda libre cuando él se va.',
      porQue: 'Las columnas se recorren seguidas, así que no puede haber filas vacías en medio.',
      sinElla: 'Si el barril hubiera sido el último, no habría nada que tapar.',
    },
    {
      id: 'tablas/barriles/tonel',
      padre: 'tablas/barriles',
      nombre: 'El tonel, que era el último',
      categoria: 'ilustracion',
      queEs: 'La última fila, que pasa entera al hueco.',
      porQue: 'Llevar una sola cuesta lo mismo con dos filas que con dos mil.',
      sinElla: 'Habría que correr un lugar a todas las de detrás.',
      cifras: [{ nombre: 'Lo que se copia', valor: '28 bytes', categoria: 'observacion' }],
    },
    {
      id: 'tablas/arboles',
      padre: 'tablas',
      nombre: 'La de posición y dibujo',
      categoria: 'ilustracion',
      queEs: 'Una fila, la del árbol.',
      porQue: 'Ni se mueve ni se rompe.',
      sinElla: 'El sistema que dibuja no vería el árbol.',
    },
    {
      id: 'tablas/flechas',
      padre: 'tablas',
      nombre: 'La de posición, velocidad y dibujo',
      categoria: 'ilustracion',
      queEs: 'Una fila, la de la flecha.',
      porQue: 'Se mueve y no tiene vida que perder.',
      sinElla: 'La flecha tendría unos puntos de vida que nadie mira.',
    },
    {
      id: 'sitio',
      padre: null,
      nombre: 'Dónde está cada una',
      categoria: 'ilustracion',
      queEs: 'Un array con la tabla y la fila de cada entidad.',
      porQue: 'De una entidad solo se guarda su número. Por aquí se llega a sus datos.',
      sinElla: 'Para encontrar al barril habría que buscarlo en todas las tablas.',
      cifras: [{ nombre: 'Lo que cambia con la patada', valor: '2 casillas', categoria: 'observacion' }],
      termino: 'entidad',
    },
    {
      id: 'almacenes',
      padre: null,
      nombre: 'Un almacén por componente',
      categoria: 'ilustracion',
      queEs: 'Cuatro almacenes que no saben nada unos de otros.',
      porQue: 'Poner o quitar un componente toca solo el suyo.',
      sinElla: 'Los cambios de uno moverían los datos de los demás.',
      termino: 'conjunto-disperso',
    },
    {
      id: 'almacenes/velocidad',
      padre: 'almacenes',
      nombre: 'El de las velocidades',
      categoria: 'ilustracion',
      queEs: 'Los valores de 1, 3 y 5, seguidos, y al lado de quién es cada uno.',
      porQue: 'Van por orden de llegada, sin sitio para las que no se mueven.',
      sinElla: 'No se podría mover nada.',
    },
    {
      id: 'almacenes/velocidad/nueva',
      padre: 'almacenes/velocidad',
      nombre: 'La velocidad del barril',
      categoria: 'ilustracion',
      queEs: 'Se escribe al final, detrás de la de la flecha.',
      porQue: 'Es el único sitio en el que no hay que mover a nadie.',
      sinElla: 'El barril seguiría quieto.',
      cifras: [{ nombre: 'Lo que se copia', valor: '0 bytes', categoria: 'observacion' }],
    },
    {
      id: 'almacenes/lugar',
      padre: 'almacenes',
      nombre: 'En qué lugar está cada una',
      categoria: 'ilustracion',
      queEs:
        'El array disperso de las velocidades. Va por número de entidad, y en la casilla 2 pasa a poner un 3.',
      porQue: 'Contesta de una vez si alguien tiene velocidad y dónde está.',
      sinElla: 'Habría que recorrer las velocidades hasta dar con la suya.',
    },
    {
      id: 'almacenes/posicion',
      padre: 'almacenes',
      nombre: 'El de las posiciones',
      categoria: 'ilustracion',
      queEs: 'Las seis, de la 0 a la 5. La patada no lo toca.',
      porQue: 'Todas tienen posición, y las recibieron en el orden en que nacieron.',
      sinElla: 'No se sabría dónde están las cosas.',
    },
  ],
  relaciones: [
    {
      tipo: 'copia',
      desde: 'tablas/barriles/hueco',
      hacia: 'tablas/duendes/nueva',
      explicacion: 'El barril se lleva su posición, su vida y su dibujo.',
    },
    {
      tipo: 'copia',
      desde: 'tablas/barriles/tonel',
      hacia: 'tablas/barriles/hueco',
      explicacion: 'El último tapa el sitio que ha quedado libre.',
    },
    {
      tipo: 'apunta',
      desde: 'sitio',
      hacia: 'tablas/duendes/nueva',
      explicacion: 'La casilla del barril dice ahora esta tabla y la fila 2.',
    },
    {
      tipo: 'apunta',
      desde: 'sitio',
      hacia: 'tablas/barriles/tonel',
      explicacion: 'La del tonel también cambia, porque ha pasado de la fila 1 a la 0.',
    },
    {
      tipo: 'equivale',
      desde: 'almacenes/velocidad/nueva',
      hacia: 'tablas/duendes/nueva',
      explicacion: 'La misma velocidad. En la tabla va acompañada de todo lo demás del barril.',
    },
    {
      tipo: 'apunta',
      desde: 'almacenes/lugar',
      hacia: 'almacenes/velocidad/nueva',
      explicacion: 'La casilla del barril dice en qué lugar está su velocidad.',
    },
    {
      tipo: 'necesita',
      desde: 'almacenes/velocidad',
      hacia: 'almacenes/posicion',
      explicacion:
        'Para mover hacen falta las dos. Las velocidades van en el orden 1, 3, 5, 2, y las posiciones no, así que hay que saltar.',
    },
    {
      tipo: 'equivale',
      desde: 'tablas/flechas',
      hacia: 'almacenes/velocidad',
      explicacion: 'La velocidad de la flecha está aquí al lado de las de los duendes, y allí en otra tabla.',
    },
    {
      tipo: 'equivale',
      desde: 'tablas/arboles',
      hacia: 'almacenes/posicion',
      explicacion: 'La posición del árbol es la misma en los dos sitios.',
    },
  ],
  recorridos: [
    {
      id: 'la-patada',
      titulo: 'Una patada al barril',
      pasos: [
        {
          pieza: 'tablas/barriles',
          texto: 'El barril está con el tonel, en la tabla de los que no se mueven.',
        },
        {
          pieza: 'tablas/duendes/nueva',
          texto:
            'Con velocidad tiene lo mismo que un duende. Su fila se copia a la tabla de los duendes, y son 8, 4 y 16 bytes. La velocidad es nueva.',
        },
        { pieza: 'tablas/barriles/hueco', texto: 'En la suya ha quedado un hueco.' },
        { pieza: 'tablas/barriles/tonel', texto: 'Lo tapa el tonel, que era el último, con otros 28 bytes.' },
        { pieza: 'sitio', texto: 'Hay que corregir dos casillas, la del barril y la del tonel.' },
        {
          pieza: 'almacenes/velocidad/nueva',
          texto: 'En los almacenes, la velocidad se escribe al final y nadie se mueve.',
        },
        { pieza: 'almacenes/lugar', texto: 'Se apunta dónde ha quedado.' },
        {
          pieza: 'almacenes/posicion',
          texto: 'Al recorrer las velocidades, las posiciones están en otro orden.',
        },
      ],
    },
    {
      id: 'la-patada-al-tonel',
      titulo: 'La misma patada, al tonel',
      pasos: [
        {
          pieza: 'tablas/barriles/tonel',
          texto: 'Esta vez le dan al tonel, que es el último de su tabla.',
        },
        {
          pieza: 'tablas/barriles/tonel',
          texto:
            'Se va con los duendes y se lleva sus 28 bytes. Detrás de él no había nadie, así que no deja ningún hueco.',
        },
        {
          pieza: 'sitio',
          texto:
            'Solo hay una casilla que corregir, la suya. Se han copiado 28 bytes, la mitad que con el barril.',
        },
        {
          pieza: 'almacenes/velocidad',
          texto:
            'En los almacenes da igual a quién le hayan dado. Su velocidad va al final y no se copia nada.',
        },
      ],
    },
    {
      id: 'se-para',
      titulo: 'El barril se para',
      pasos: [
        {
          pieza: 'tablas/duendes/nueva',
          texto: 'El barril rueda hasta una pared y se queda quieto. La velocidad ya no le hace falta.',
        },
        {
          pieza: 'tablas/barriles',
          texto:
            'Vuelve a la B con sus 28 bytes, y los 8 de la velocidad se tiran. Su fila de antes ya no está libre, así que se pone detrás del tonel.',
        },
        {
          pieza: 'sitio',
          texto: 'En la A era el último y no ha dejado hueco. Se corrige su casilla.',
        },
        {
          pieza: 'almacenes/velocidad/nueva',
          texto:
            'En los almacenes se borra la última velocidad, y en la casilla del barril se apunta que no tiene.',
        },
      ],
    },
    {
      id: 'se-duerme-un-duende',
      titulo: 'Se duerme el duende 1',
      pasos: [
        {
          pieza: 'tablas/duendes',
          texto:
            'Un duende dormido no se mueve, y se le quita la velocidad. Se muda a la B con sus otros 28 bytes, y arriba del todo de la A queda un hueco.',
        },
        {
          pieza: 'tablas/duendes/nueva',
          texto:
            'Lo tapa el último, que es el barril, con sus cuatro columnas. Son 36 bytes, y con los del duende, 64.',
        },
        {
          pieza: 'sitio',
          texto: 'Se corrigen dos casillas. Al barril no lo ha tocado nadie y ha pasado de A 2 a A 0.',
        },
        {
          pieza: 'almacenes/velocidad/nueva',
          texto:
            'Al borrar la velocidad del 1 también queda un hueco, y también lo tapa la última, la del barril. Son 8 bytes.',
        },
        {
          pieza: 'almacenes/lugar',
          texto:
            'Se corrigen dos casillas. La del duende se queda con una raya, y la del barril pasa de 3 a 0.',
        },
      ],
    },
    {
      id: 'avanzar',
      titulo: 'Lo que se mueve avanza un fotograma',
      pasos: [
        {
          pieza: 'tablas',
          texto:
            'Para mover hacen falta la posición y la velocidad. Las tienen la A y la C, y las otras dos tablas no se abren.',
        },
        {
          pieza: 'tablas/duendes',
          texto:
            'Se baja por la A. La posición y la velocidad de cada uno están en la misma fila, y no hay que preguntar nada.',
        },
        { pieza: 'tablas/flechas', texto: 'Al acabarla se salta a la C, que tiene una sola fila.' },
        {
          pieza: 'almacenes/velocidad',
          texto: 'En los almacenes se recorren las velocidades, que son cuatro y van seguidas.',
        },
        {
          pieza: 'almacenes/posicion',
          texto:
            'Cada una dice de quién es, y con eso se busca su posición. Se va a la 1, a la 3 y a la 5, y luego hacia atrás, a la 2.',
        },
      ],
    },
    {
      id: 'buscar',
      titulo: 'Del barril solo se sabe que es el 2',
      pasos: [
        { pieza: 'sitio', texto: 'Un misil persigue al 2. En la casilla 2 pone A 2.' },
        {
          pieza: 'tablas/duendes/nueva',
          texto: 'Es la tabla A, y dentro de ella la fila 2. Ahí está todo lo suyo.',
        },
        {
          pieza: 'almacenes/lugar',
          texto:
            'En los almacenes hay que preguntar por cada componente. El de las velocidades dice que la suya está en el lugar 3.',
        },
        {
          pieza: 'almacenes/velocidad/nueva',
          texto:
            'Ahí está. Para dar con su posición hay que mirar en la lista de las posiciones, que es otra.',
        },
        {
          pieza: 'almacenes/lugar',
          texto: 'Si se pregunta por el árbol, en su casilla hay una raya. No tiene velocidad.',
        },
      ],
    },
    {
      id: 'una-flecha-nueva',
      titulo: 'Alguien dispara la primera flecha',
      pasos: [
        { pieza: 'tablas', texto: 'Antes del disparo hay cinco cosas y tres tablas.' },
        {
          pieza: 'tablas/flechas',
          texto:
            'La flecha tiene posición, velocidad y dibujo. Nadie tenía eso y nada más, así que se crea una tabla y ella es la primera fila.',
        },
        { pieza: 'sitio', texto: 'Le toca el número 5, y se apunta que está en la C 0.' },
        {
          pieza: 'almacenes',
          texto: 'En los almacenes no se crea nada. Cada uno de sus tres datos va al final del suyo.',
        },
      ],
    },
    {
      id: 'se-rompe-el-barril',
      titulo: 'El barril se rompe',
      pasos: [
        {
          pieza: 'tablas/barriles/hueco',
          texto:
            'Antes de que ruede, alguien rompe el barril. No va a ninguna tabla, y en la suya queda el mismo hueco.',
        },
        { pieza: 'tablas/barriles/tonel', texto: 'Lo tapa el tonel, con 28 bytes.' },
        {
          pieza: 'almacenes',
          texto:
            'En los almacenes estaba en tres sitios. En cada uno queda un hueco y lo tapa el último, y son 8, 4 y 16 bytes. También suman 28.',
        },
        {
          pieza: 'sitio',
          texto: 'Su casilla queda libre para lo próximo que nazca, y la del tonel dice B 0.',
        },
        {
          pieza: 'tablas/barriles',
          texto:
            'Si después rompen el tonel, la B se queda sin filas. Sigue en la lista, y quien la recorra dará cero vueltas.',
        },
      ],
    },
    {
      id: 'sin-corregir',
      titulo: 'A la mudanza se le olvida una casilla',
      pasos: [
        {
          pieza: 'sitio',
          texto:
            'Con la patada, el programa ha corregido la casilla del barril y se ha dejado la del tonel. Ahí sigue poniendo B 1, donde solo quedan datos viejos.',
        },
        {
          pieza: 'tablas/barriles',
          texto:
            'Le dan al tonel un golpe de 3 puntos. Por su casilla se llega a la fila 1, y es ahí donde el 7 pasa a ser un 4. En la fila del tonel siguen los 7.',
        },
        {
          pieza: 'tablas/barriles',
          texto:
            'El barril se para, vuelve a la B y se pone detrás del último. Ahora hay dos casillas en las que pone B 1.',
        },
        {
          pieza: 'tablas/barriles',
          texto:
            'Le dan otro golpe al tonel, y los 3 puntos los pierde el barril. Esa fila existe y tiene dueño, así que el programa no se queja.',
        },
      ],
    },
    {
      id: 'dibujar',
      titulo: 'Para dibujar valen todas las tablas',
      pasos: [
        {
          pieza: 'tablas',
          texto:
            'Hacen falta la posición y el dibujo, y las cuatro tablas tienen las dos columnas. Lo que lleven además no estorba.',
        },
        {
          pieza: 'almacenes/posicion',
          texto:
            'En los almacenes, los dibujos van en el mismo orden que las posiciones, porque las seis nacieron con las dos cosas. Esta vez los hilos salen rectos.',
        },
      ],
    },
    {
      id: 'con-un-grupo',
      titulo: 'Las posiciones, en el orden de las velocidades',
      pasos: [
        {
          pieza: 'almacenes/posicion',
          texto:
            'Se puede pedir que las que se mueven vayan las primeras en los dos almacenes y en el mismo orden. Antes de la patada son la 1, la 3 y la 5.',
        },
        {
          pieza: 'almacenes/velocidad/nueva',
          texto:
            'La velocidad del barril cae en el cuarto lugar. Su posición está en el último, y en el cuarto está la del árbol.',
        },
        {
          pieza: 'almacenes/posicion',
          texto:
            'Se cambian una por otra, que son 16 bytes. Sin el grupo no se movía ninguno, pero ahora quien mueve las cosas baja por los dos a la vez.',
        },
      ],
    },
  ],
};

export default lamina;
