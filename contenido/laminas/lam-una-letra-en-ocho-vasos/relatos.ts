/**
 * Lo que se lee de cada pieza. Las cuentas se rehacen con los ocho valores que se ven, y las del refresco, con 8192 órdenes
 * en 64 milésimas de segundo y 32 768 filas por banco.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  drepper: 'drepper-2007-memory',
  salp: 'kim-mutlu-2012-salp-dram',
  rowhammer: 'kim-mutlu-2014-rowhammer',
  escalar: 'mutlu-2013-memory-scaling',
  bits: 'cmu-15213-2015-02-bits-ints',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  vasos: {
    apartados: [
      {
        parrafos: [
          'Un condensador es un sitio en el que se deja carga y se vuelve a por ella. Dentro del chip es un pozo muy hondo y muy estrecho, que aquí se dibuja como un vaso. Con cada uno va un transistor que lo abre y lo cierra, y entre los dos hacen una celda.{rowhammer §2.1, p. 2}',
        ],
      },
      {
        titulo: 'Con uno más hay el doble de combinaciones',
        parrafos: [
          'Un vaso solo sabe decir dos cosas, lleno o vacío. Con dos ya son cuatro, porque pueden estar los dos vacíos, los dos llenos, lleno solo el primero o lleno solo el segundo, y de ahí en adelante cada vaso que se añade dobla las que había. Con ocho hay 256, sitio de sobra para el alfabeto, las cifras y los signos.',
        ],
      },
      {
        titulo: 'Ellos no saben que son una letra',
        parrafos: [
          'Los mismos ocho, con lo mismo dentro, podrían ser el número 72, un trozo de una foto o parte de una dirección. Son una H porque el programa los ha pedido para escribir texto.',
        ],
      },
      {
        titulo: 'Y al apagar',
        parrafos: [
          'Se vacían, cada uno a su ritmo. En un corte de luz muy corto se perderían unos pocos y los demás seguirían bien, sin que nada dijera cuáles.',
        ],
      },
    ],
  },

  'vaso-lleno': {
    apartados: [
      {
        parrafos: [
          'El del 64 y el del 8. Llenos están a 1,5 voltios, y la diferencia con uno vacío son unas decenas de miles de electrones.{drepper §2.1.2, p. 6} Parecen muchos hasta que se piensa que por el cable de un cargador de los pequeños, de un amperio, pasan más de seis trillones cada segundo.',
        ],
      },
      {
        titulo: 'Lo que le puede pasar',
        parrafos: [
          'Que lo vacíen, y entonces [la letra cambia](caso:escribir-otra). Que lo lean, y se queda a medias hasta que alguien lo rellena. O que nadie le haga nada, y también [se va vaciando](caso:nadie-rellena), solo que despacio.',
        ],
      },
      {
        titulo: 'Con pasar de la mitad basta',
        parrafos: [
          'Entre [la raya](nivel), que está en 0,75 voltios, y los 1,5 de cuando está lleno, todo se lee como un 1. Ese margen es el que deja tiempo para volver a llenarlo. Si tuviera que estar lleno del todo, dejaría de valer con el primer electrón que se le escapara.',
        ],
      },
    ],
  },

  'vaso-vacio': {
    apartados: [
      {
        parrafos: [
          'Son seis de los ocho, y no sobra ninguno: si se llenara uno cualquiera la suma sería otra, y [la letra también](caso:escribir-otra). El del 128 no se llena nunca con ASCII, que solo llega hasta el 127.',
        ],
      },
      {
        titulo: 'Un vacío no se estropea',
        parrafos: [
          'No tiene carga que perder, así que un 0 aguanta sin que nadie lo cuide. Cuando a una memoria [no le llega el refresco](caso:nadie-rellena), los unos se convierten en ceros y no al contrario.',
        ],
      },
      {
        titulo: 'Menos donde es al revés',
        parrafos: [
          'En algunas filas el fabricante apunta el 0 como lleno, y [allí son los ceros los que se pierden](caso:al-reves). En uno de los módulos que se estudiaron se van turnando, 512 filas de una clase y 512 de la otra.{rowhammer §6.4, p. 9}',
        ],
      },
    ],
  },

  nivel: {
    apartados: [
      {
        parrafos: [
          'Está en 0,75 voltios, la mitad de 1,5, que es donde el chip deja los cables antes de abrir una fila. Un vaso que quede por encima empuja su cable hacia arriba, y uno que quede por debajo, hacia abajo.{salp §2.1 y figura 4, p. 3}',
        ],
      },
      {
        titulo: 'Con una raya no hace falta medir',
        parrafos: [
          'Dos vasos nunca están iguales, y para leer el nivel exacto de cada uno habría que ser muy fino. Para saber si pasa de la mitad basta con mirar hacia qué lado tira.',
          'De paso se borran los errores pequeños, porque un vaso que ha bajado a 1,2 voltios [se lee como un 1](caso:a-tiempo) y se vuelve a escribir a 1,5, como si no hubiera perdido nada.',
        ],
      },
      {
        titulo: 'Por poco es lo mismo que por mucho',
        parrafos: [
          'Quien baja de la raya, aunque sea unas centésimas, pasa al otro lado del todo. [Se lee un 0 y se escribe un 0](caso:nadie-rellena), y a partir de ahí no se distingue de uno que siempre estuvo vacío.',
        ],
      },
    ],
  },

  fuga: {
    apartados: [
      {
        parrafos: [
          'Los electrones se van aunque no haya nadie leyendo. Unos pasan por el transistor, que cerrado tampoco cierra del todo, y otros, por los aislantes que lo rodean.{rowhammer §2.4, p. 3}',
        ],
      },
      {
        titulo: 'Unos vasos aguantan mucho más que otros',
        parrafos: [
          'La norma de DDR3 pide que hasta el peor dure 64 milésimas de segundo.{rowhammer §2.4, p. 3} La mayoría dura mucho más, tanto que en una memoria de 32 GB solo unas mil filas necesitan que se las repase antes de 256.{escalar §IV.A, p. 2}',
          '[Los dos de esta lámina](caso:nadie-rellena) son de los malos, y como el del 8 se rinde antes que el del 64, la H pasa por ser una arroba antes de desaparecer.',
        ],
      },
      {
        titulo: 'Con vasos mayores cabrían menos',
        parrafos: [
          'Uno más grande aguantaría más, pero también ocuparía más, y se ha preferido un vaso pequeño que pierde y alguien que [lo rellene](refresco). Además, el mismo vaso no se porta siempre igual, porque lo que aguanta depende también de lo que tengan los de al lado.{escalar §IV.A, p. 2}',
        ],
      },
    ],
  },

  cifras: {
    apartados: [
      {
        parrafos: [
          'Lo que se sabe de cada vaso después de leerlo: un 1 si pasaba de [la raya](nivel) y un 0 si no. Lo lleno que estaba no lo cuenta nadie.',
        ],
      },
      {
        titulo: 'De ocho en ocho',
        parrafos: [
          'A una cifra de estas se la llama bit, y a ocho juntas, byte. El [orden importa](caso:sumar), porque `0100 1000` es una H y las mismas cifras al revés, `0001 0010`, son un 18, que no es ninguna letra.',
        ],
      },
      {
        titulo: 'La H es `48`, para abreviar',
        parrafos: [
          'Ocho ceros y unos seguidos cuestan de leer, así que se parten en dos grupos de cuatro y cada grupo se resume en una sola cifra. `0100` es un 4 y `1000`, un 8. Juntas son `48`, en hexadecimal, que es lo que salía en el quinto chip.',
        ],
      },
      {
        titulo: 'Un 0 no dice si antes fue un 1',
        parrafos: [
          'La cifra cuenta lo que hay en el vaso cuando se lee, que puede no ser lo que se guardó. [Si ha perdido demasiado](caso:nadie-rellena) sale un 0, y no trae nada que avise.',
        ],
      },
    ],
  },

  pesos: {
    apartados: [
      {
        parrafos: [
          'En 72, el 7 vale siete decenas porque está en el segundo sitio. Como hay diez cifras, cada sitio vale diez veces el de su derecha. Aquí solo hay dos, y cada sitio [vale el doble](caso:sumar) que el de su derecha: 1, 2, 4, 8, 16, 32, 64 y 128.{bits pág. 16}',
        ],
      },
      {
        titulo: 'De dónde a dónde llegan',
        parrafos: [
          'Con todos vacíos sale 0, y [con todos llenos](caso:escribir-otra), 128 + 64 + 32 + 16 + 8 + 4 + 2 + 1 = 255. Entre los dos están los demás, 256 números en total, y cada uno se escribe de una sola manera.{bits pág. 20}',
        ],
      },
      {
        titulo: 'Un mismo fallo, más o menos grave',
        parrafos: [
          'Perder el vaso del 1 cambia el número en uno, y una I pasa a ser una H. Perder el del 64 lo cambia en 64. Si el byte fuera el color de un punto de una foto, el primer error no se vería y el segundo saltaría a la vista.',
        ],
      },
    ],
  },

  letra: {
    apartados: [
      {
        parrafos: [
          '[64 + 8 = 72](caso:sumar), y hasta aquí ha sido física y una suma. Que el 72 sea una H no sale de ninguna de las dos. Lo decidió un comité al hacer una tabla, ASCII, y desde entonces los programas la siguen.{bits pág. 62}',
        ],
      },
      {
        titulo: 'De mayúscula a minúscula hay un solo vaso',
        parrafos: [
          'Las mayúsculas van seguidas, de la A, que es el 65, a la Z, que es el 90. Las minúsculas empiezan en el 97, 32 más allá, y como 32 es justo lo que vale uno de los vasos, [llenarlo convierte una mayúscula en su minúscula](caso:escribir-otra).',
        ],
      },
      {
        titulo: 'El 0 no es el «0»',
        parrafos: [
          'La cifra que se escribe en pantalla es el 48. Un byte con los ocho vasos vacíos es otra cosa, y en C se usa para decir que el texto se ha acabado,{bits pág. 62} de modo que si [la H se vacía entera](caso:nadie-rellena) el programa cree que no hay nada que escribir.',
        ],
      },
      {
        titulo: 'La eñe no cupo',
        parrafos: [
          'ASCII solo tiene 128 números, y para ella no quedó ninguno. Hoy se escribe con dos bytes, y en «El orden de los bytes y el texto» está cómo.',
        ],
      },
    ],
  },

  refresco: {
    apartados: [
      {
        parrafos: [
          'Esperar a que un vaso falle sería esperar demasiado. Antes de que pasen 64 milésimas de segundo la fila se abre y se cierra sin que ningún programa la haya pedido, y al abrirla [se vuelve a escribir](caso:a-tiempo). La bola marca en qué momento estamos, y cada poste es una de esas veces.{rowhammer §2.4, p. 3}',
        ],
      },
      {
        titulo: 'Cuatro filas con cada orden',
        parrafos: [
          'El controlador manda 8192 órdenes en esas 64 milésimas, una cada 7,8 millonésimas de segundo. Un banco tiene 32\u202f768 filas, y 32\u202f768 / 8192 = 4, así que con cada orden los ocho bancos repasan cuatro filas cada uno.',
        ],
      },
      {
        titulo: 'Mientras refresca, el chip no contesta',
        parrafos: [
          'Cuantas más filas tiene, más trabajo hay en cada orden. En los chips de 4 gigabits se iba en eso el 8 % del tiempo.{escalar §IV.A, p. 2} Y no se puede ahorrar repasando solo las filas que se usan mucho, porque los vasos de las demás se vacían igual y alguien puede volver a por ellos.',
        ],
      },
      {
        titulo: 'Si llega tarde, escribe el error',
        parrafos: [
          'Un vaso que ya ha bajado de [la raya](nivel) se lee como un 0, y [el refresco lo deja escrito](caso:nadie-rellena) con todas las de la ley.',
        ],
      },
    ],
  },
};
