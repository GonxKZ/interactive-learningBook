import type { Recorrido } from '#dominio/anatomia/anatomia.ts';

export const recorridos: readonly Recorrido[] = [
  {
    id: 'una-suma',
    titulo: 'Una suma de principio a fin',
    pasos: [
      {
        pieza: 'predictor',
        texto: 'El bucle ya ha dado muchas vueltas. El predictor dice que se vuelve a la primera línea.',
      },
      {
        pieza: 'cache-de-operaciones',
        texto:
          'Las sumas del bucle están aquí, traducidas desde la primera vuelta. El decodificador no trabaja.',
      },
      {
        pieza: 'despacho',
        texto: '`add rax, rsi` sale en un grupo de seis macro ops como mucho.',
      },
      {
        pieza: 'bufer',
        texto: 'Recibe una entrada, detrás de la suma anterior y delante de la siguiente.',
      },
      {
        pieza: 'renombrado',
        texto: '`rax` y `rsi` se cambian por dos registros físicos, y se da uno nuevo para el resultado.',
      },
      {
        pieza: 'planificadores',
        texto:
          'Espera en una cola. Le falta el valor de `rax`, y tiene delante otras sumas de la misma cadena, que también esperan.',
      },
      {
        pieza: 'alu-2-y-3',
        texto: 'Llega el dato, hay una ALU libre y la suma se hace en un ciclo.',
      },
      {
        pieza: 'registros',
        texto: 'El resultado va a su registro físico. Quien lo esperaba puede empezar.',
      },
      {
        pieza: 'retiro',
        texto:
          'La entrada llega al principio de la lista y sale, con otras siete como mucho. La suma es definitiva.',
      },
    ],
  },
  {
    id: 'una-lectura-que-falla',
    titulo: 'Una lectura lenta mientras lo demás avanza',
    pasos: [
      {
        pieza: 'direcciones',
        texto: 'La lectura calcula su dirección en cuanto tiene el registro.',
      },
      {
        pieza: 'memoria',
        texto: 'Se busca entre las escrituras pendientes. Ninguna va a ese sitio.',
      },
      {
        pieza: 'cache-de-datos',
        texto:
          'El dato no está. Hay que pedirlo a las cachés siguientes y, al final, a la memoria principal.',
      },
      {
        pieza: 'planificadores',
        texto: 'Mientras tanto salen de las colas las operaciones que no lo necesitan.',
      },
      {
        pieza: 'bufer',
        texto:
          'Terminan, y se quedan en la lista. La lectura está delante de todas y no se puede retirar ninguna.',
      },
      {
        pieza: 'despacho',
        texto:
          'Con las 320 entradas ocupadas ya no cabe nada, y el núcleo se para hasta que llegue el dato. Si casi todas escribieran un registro, se habrían acabado antes los registros.',
      },
    ],
  },
  {
    id: 'un-salto-mal-predicho',
    titulo: 'Un salto que no iba por ahí',
    pasos: [
      {
        pieza: 'predictor',
        texto: 'Dice que el `if` se cumple, y se empieza a leer por esa rama.',
      },
      {
        pieza: 'bufer',
        texto: 'Detrás del salto entran decenas de operaciones de esa rama. Algunas ya han terminado.',
      },
      {
        pieza: 'saltos',
        texto: 'La comparación acaba y resulta que no se cumplía.',
      },
      {
        pieza: 'renombrado',
        texto: 'La tabla vuelve a decir lo que decía al pasar por el salto. Los registros no han cambiado.',
      },
      {
        pieza: 'cache-de-instrucciones',
        texto: 'Se pide el código de la otra rama, y hay que volver a llenar el camino entero.',
      },
    ],
  },
  {
    id: 'un-bucle',
    titulo: 'Un bucle, desde su primera vuelta',
    pasos: [
      {
        pieza: 'decodificador',
        texto: 'En la primera vuelta, el cuerpo del bucle se traduce a cuatro instrucciones por ciclo.',
      },
      { pieza: 'cache-de-operaciones', texto: 'Lo que sale se guarda también aquí, ya traducido.' },
      {
        pieza: 'btb-l1',
        texto:
          'El salto que vuelve al principio falla, porque nadie lo había visto saltar, y se pierden unos 13 ciclos. Queda apuntado, y en las vueltas siguientes no costará ninguno.',
      },
      { pieza: 'siguiente-direccion', texto: 'La dirección del principio del bucle se busca otra vez.' },
      {
        pieza: 'entrada-de-operaciones',
        texto: 'Ahora está aquí. Salen hasta 9 macro ops de golpe, y el decodificador descansa.',
      },
      { pieza: 'cola-de-operaciones', texto: 'Llegan más deprisa de lo que se van.' },
      { pieza: 'despacho', texto: 'El límite pasa a ser este, seis por ciclo.' },
    ],
  },
  {
    id: 'una-lectura-de-la-l2',
    titulo: 'Una lectura que tiene que ir a la L2',
    pasos: [
      { pieza: 'direcciones', texto: 'Hay que ejecutar `mov rax, [rbx + 8]`. Aquí se suma `rbx + 8`.' },
      {
        pieza: 'cola-de-lecturas',
        texto: 'La lectura tenía reservada su entrada desde el despacho. Ahora ya tiene dirección.',
      },
      {
        pieza: 'cola-de-escrituras',
        texto:
          '¿Hay alguna escritura anterior que vaya a esos bytes? Si la hubiera, el dato saldría de aquí. No la hay.',
      },
      {
        pieza: 'dtlb-l1',
        texto: 'La página está entre las 72 que se recuerdan, y con eso se sabe la dirección física.',
      },
      { pieza: 'cache-de-datos', texto: 'La línea no está.' },
      {
        pieza: 'fallos-en-curso',
        texto: 'Se apunta que falta y se pide. La caché sigue atendiendo a otras lecturas.',
      },
      {
        pieza: 'l2',
        texto: 'La L2 tenía la línea. Tarda 14 ciclos o más, y la manda en dos tandas de 32 bytes.',
      },
      {
        pieza: 'registros',
        texto: 'El dato llega a su registro físico, y lo que lo esperaba puede salir.',
      },
      {
        pieza: 'retiro',
        texto: 'La lectura se retira. Detrás salen, de ocho en ocho, las que habían acabado antes que ella.',
      },
    ],
  },
  {
    id: 'una-escritura',
    titulo: 'Una escritura, y la lectura que la necesita',
    pasos: [
      {
        pieza: 'cola-de-escrituras',
        texto: '`mov [rbx], rax` tiene su dirección y su dato, pero todavía no puede escribir. Espera aquí.',
      },
      {
        pieza: 'cola-de-lecturas',
        texto: 'Una lectura de detrás pide esos mismos bytes. En la caché encontraría el valor viejo.',
      },
      {
        pieza: 'cola-de-escrituras',
        texto: 'El dato nuevo se lo da esta cola, sin pasar por la caché.',
      },
      {
        pieza: 'retiro',
        texto: 'A la escritura le llega el turno y se retira. Ya es seguro que tenía que ocurrir.',
      },
      {
        pieza: 'cache-de-datos',
        texto: 'Ahora sí se escribe en la caché. A partir de aquí lo pueden ver los demás núcleos.',
      },
    ],
  },
];
