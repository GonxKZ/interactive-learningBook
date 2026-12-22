import type { Recorrido } from '#dominio/anatomia/anatomia.ts';

export const recorridos: readonly Recorrido[] = [
  {
    id: 'una-suma',
    titulo: 'Una suma, de principio a fin',
    pasos: [
      {
        pieza: 'siguiente-direccion',
        texto:
          'El programa va a hacer `add rax, rbx`. Primero hay que saber en qué dirección está escrita esa instrucción.',
      },
      {
        pieza: 'l1i',
        texto:
          'De esa dirección salen 32 bytes de programa. La suma ocupa tres y está mezclada con sus vecinas.',
      },
      { pieza: 'cola-de-bytes', texto: 'Los bytes esperan aquí hasta que el decodificador los pide.' },
      {
        pieza: 'decodificador',
        texto:
          'Encuentra dónde empieza y acaba cada instrucción. La suma se convierte en una macrooperación.',
      },
      { pieza: 'cola-de-operaciones', texto: 'Se pone en la fila con las demás.' },
      {
        pieza: 'despacho',
        texto:
          'Sale hacia la unidad de enteros con otras cinco como mucho, todavía en el orden del programa.',
      },
      {
        pieza: 'cola-de-retiro',
        texto: 'A la vez se apunta aquí su puesto. Pase lo que pase después, no lo perderá.',
      },
      {
        pieza: 'renombrado-entero',
        texto:
          'Busca qué registros físicos tienen ahora `rax` y `rbx`, y reserva otro libre para el resultado. Desde ese momento, `rax` es el nuevo.',
      },
      {
        pieza: 'planificador',
        texto:
          'La suma espera a que sus dos datos existan. Si otra que venía detrás los tiene antes, pasa delante.',
      },
      { pieza: 'registros-enteros', texto: 'Cuando están los dos, se leen.' },
      {
        pieza: 'alu',
        texto: 'Se suman en un ciclo, y el resultado vuelve al registro que se había reservado.',
      },
      {
        pieza: 'salida',
        texto:
          'Cuando se han retirado todas las anteriores, le toca a ella. El programa ya ha hecho la suma.',
      },
    ],
  },
  {
    id: 'bucle',
    titulo: 'La segunda vuelta de un bucle',
    pasos: [
      {
        pieza: 'decodificador',
        texto: 'En la primera vuelta, el cuerpo del bucle se decodifica a cuatro instrucciones por ciclo.',
      },
      { pieza: 'cache-de-operaciones', texto: 'Lo que sale se guarda también aquí, ya decodificado.' },
      {
        pieza: 'btb-l1',
        texto:
          'El salto que vuelve al principio queda apuntado, así que la segunda vuelta empieza sin perder un ciclo.',
      },
      { pieza: 'siguiente-direccion', texto: 'La dirección del principio del bucle se busca otra vez.' },
      {
        pieza: 'entrada-de-operaciones',
        texto: 'Ahora está aquí. Salen hasta 9 macrooperaciones de golpe, y el decodificador descansa.',
      },
      { pieza: 'cola-de-operaciones', texto: 'Llegan más deprisa de lo que se van.' },
      { pieza: 'despacho', texto: 'El límite pasa a ser este: seis por ciclo.' },
    ],
  },
  {
    id: 'salto',
    titulo: 'Un salto mal predicho',
    pasos: [
      {
        pieza: 'direccion-condicional',
        texto:
          'Llega un `if` y hay que elegir camino. Por lo que hicieron los saltos anteriores, dice que se toma.',
      },
      { pieza: 'ventanas', texto: 'La apuesta queda apuntada para poder comprobarla.' },
      { pieza: 'siguiente-direccion', texto: 'La búsqueda sigue por el camino elegido sin esperar a nadie.' },
      {
        pieza: 'cola-de-retiro',
        texto: 'Ciclo a ciclo entran instrucciones de ese camino. Se ejecutan, pero ninguna se retira.',
      },
      { pieza: 'banderas', texto: 'Por fin acaba la comparación de la que dependía el `if`.' },
      {
        pieza: 'bru',
        texto:
          'El salto se ejecuta y resulta que no se tomaba. Lo que entró detrás no tenía que haber empezado.',
      },
      {
        pieza: 'cola-de-retiro',
        texto: 'Se tira todo lo que hay detrás del salto. Lo de delante sigue como si nada.',
      },
      {
        pieza: 'siguiente-direccion',
        texto: 'Se vuelve a buscar desde el camino bueno. Han sido unos 13 ciclos perdidos.',
      },
      { pieza: 'direccion-condicional', texto: 'La tabla se corrige con lo que ha pasado.' },
    ],
  },
  {
    id: 'carga',
    titulo: 'Una carga que falla mientras el resto avanza',
    pasos: [
      { pieza: 'agu', texto: 'Hay que ejecutar `mov rax, [rbx + 8]`. Aquí se suma `rbx + 8`.' },
      {
        pieza: 'cola-de-cargas',
        texto: 'La carga tenía reservada su entrada desde el despacho. Ahora ya tiene dirección.',
      },
      {
        pieza: 'cola-de-almacenamientos',
        texto:
          '¿Hay algún almacenamiento anterior que escriba en esos bytes? Si lo hubiera, el dato saldría de aquí. No lo hay.',
      },
      {
        pieza: 'dtlb-l1',
        texto: 'La página está entre las 72 que se recuerdan: ya se sabe la dirección física.',
      },
      { pieza: 'l1d', texto: 'La línea no está.' },
      {
        pieza: 'fallos-en-curso',
        texto: 'Se apunta que falta y se pide. La L1 sigue atendiendo a otras cargas.',
      },
      {
        pieza: 'alu',
        texto: 'Mientras tanto, las cuentas que no necesitan ese dato siguen saliendo de los planificadores.',
      },
      {
        pieza: 'l2',
        texto: 'La L2 tenía la línea. Tarda 14 ciclos o más, y la manda en dos tandas de 32 bytes.',
      },
      {
        pieza: 'registros-enteros',
        texto: 'El dato llega a su registro físico, y lo que lo esperaba puede salir.',
      },
      {
        pieza: 'salida',
        texto: 'La carga se retira. Detrás salen, de ocho en ocho, las que habían acabado antes que ella.',
      },
    ],
  },
  {
    id: 'almacenamiento',
    titulo: 'Un almacenamiento, y la carga que lo lee',
    pasos: [
      {
        pieza: 'cola-de-almacenamientos',
        texto: '`mov [rbx], rax` tiene su dirección y su dato, pero todavía no puede escribir. Espera aquí.',
      },
      {
        pieza: 'cola-de-cargas',
        texto: 'Una carga de detrás pide esos mismos bytes. En la caché encontraría el valor viejo.',
      },
      {
        pieza: 'cola-de-almacenamientos',
        texto: 'El dato nuevo se lo da esta cola, sin pasar por la caché.',
      },
      {
        pieza: 'salida',
        texto: 'Al almacenamiento le llega el turno y se retira. Ya es seguro que tenía que ocurrir.',
      },
      {
        pieza: 'l1d',
        texto: 'Ahora sí se escribe en la L1. A partir de aquí lo pueden ver los demás núcleos.',
      },
    ],
  },
];
