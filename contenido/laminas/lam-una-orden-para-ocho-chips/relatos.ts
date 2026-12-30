/**
 * Lo que se lee de cada pieza. Los tiempos son los de DDR3-1600 de once ciclos, y las cuentas con la dirección y con la
 * línea se rehacen con los números que se ven. Los bits del noveno chip salen de `ejemplos/dram/ecc/ecc.c`.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  drepper: 'drepper-2007-memory',
  salp: 'kim-mutlu-2012-salp-dram',
  rowhammer: 'kim-mutlu-2014-rowhammer',
  latencia: 'chang-mutlu-2016-dram-latency',
  cs149: '17-2025-stanford-cs149-ai-datacenter-multi-gpu',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  controlador: {
    apartados: [
      {
        parrafos: [
          'Está dentro del procesador, justo detrás de la última caché, y se pasa la vida traduciendo. Las cachés le piden «la línea de esta [dirección](direccion)», y los [chips](chips) no saben lo que es una dirección. Lo que entienden son órdenes: abre, lee, escribe, cierra y refresca.{rowhammer §2.3 y tabla 1, pp. 2-3}',
        ],
      },
      {
        titulo: 'Un chip nunca dice «ya está»',
        parrafos: [
          'Una fila tarda en abrirse, y cuando por fin se ha abierto nadie lo anuncia. El controlador tiene apuntado lo que tarda cada cosa y va contando golpes de [reloj](reloj): once entre [abrir y leer](caso:pedir), y otros once hasta que sale el primer dato. Si leyera antes de tiempo se llevaría cualquier cosa, y tampoco de eso le avisaría nadie.',
          'Los números cambian de un módulo a otro, así que cada módulo lleva los suyos escritos en una memoria de 256 bytes, que el ordenador lee al arrancar.{salp §5.4, p. 8}',
        ],
      },
      {
        titulo: 'Once golpes dan para mucho',
        parrafos: [
          'Cada chip tiene ocho bancos que trabajan por separado, y mientras uno abre su fila se puede ir dando órdenes a los demás. El controlador cambia incluso de orden lo que tiene pendiente, y atiende antes a quien pide una fila que ya está abierta aunque haya llegado después.{cs149 diapositiva 63}',
          'Lo que no se puede saltar es el refresco, que repone las filas antes de que se borren. Si hay lecturas esperando lo deja para después, hasta 64 millonésimas de segundo, y luego tiene que mandar seguidos todos los que debe.{rowhammer §2.4 y §6.2, pp. 3 y 7}',
        ],
      },
      {
        titulo: 'Antes vivía en otro chip',
        parrafos: [
          'Hasta hace unos años estaba en la placa, a medio camino, y cada lectura tenía que pasar por él.{drepper §2, pp. 3-4} Se ha mudado más cerca, pero quitarlo del todo no se puede, porque ni las cachés entienden de filas ni los chips de direcciones y alguien tiene que ponerse en medio.',
        ],
      },
    ],
  },

  direccion: {
    apartados: [
      {
        parrafos: [
          'La H es el byte número 520\u202f052\u202f740 de la memoria, que en hexadecimal se escribe `0x1EFF6004` y en binario, con los dos ceros que lleva delante, son 31 cifras. El [controlador](controlador) las corta en cuatro trozos. Con las quince primeras tiene la fila, con las tres siguientes el banco, con otras diez la columna, y las tres que quedan son el número del byte.',
          'Se puede deshacer con lápiz: 7935 × 65\u202f536 + 3 × 8192 + 0 × 8 + 4 vuelve a dar 520\u202f052\u202f740.',
        ],
      },
      {
        titulo: 'El número del byte se queda en casa',
        parrafos: [
          'La fila y el banco viajan en la primera [orden](cables-de-ordenes), y la columna, en la segunda. El número del byte no va en ninguna, porque los ocho [chips](chips) responden siempre y no hay a quién elegir. Por eso [pedir solo la H](caso:un-solo-byte) no cambia nada en los cables.',
        ],
      },
      {
        titulo: 'Las letras seguidas caen en chips distintos',
        parrafos: [
          'Los tres bits del byte son los de más abajo, los que cambian al pasar de una letra a la siguiente, y gracias a eso una frase se reparte entre los ocho chips y a la nuestra le bastan dos viajes. Si esos tres bits eligieran la fila, la H y la «o» estarían en filas distintas y leer «Hola» costaría cuatro aperturas.',
          'Con los demás hay dónde elegir. Muchos controladores ponen el banco cerca de los bits bajos, para que cada [línea](linea) caiga en un banco distinto del de la anterior y mientras uno abre otro ya esté leyendo.{salp §8, p. 9}',
        ],
      },
    ],
  },

  'cables-de-ordenes': {
    apartados: [
      {
        parrafos: [
          'Salen del [controlador](controlador) y pasan por los ocho [chips](chips). Lo que se pone en ellos lo oyen todos a la vez, y así una sola orden vale para ocho.{salp §2, p. 2}',
        ],
      },
      {
        titulo: 'La dirección llega en dos mitades',
        parrafos: [
          'Va [primero la fila y luego la columna](caso:pedir), por los mismos cables, y así al chip le bastan quince patas para lo que habría necesitado veinticinco.{drepper §2.1.3, p. 7} Tiempo no se pierde, porque mientras la fila se abre, que son once golpes, la columna no le serviría de nada a nadie.',
        ],
      },
      {
        titulo: 'Diez golpes que se aprovechan',
        parrafos: [
          'Cada orden dura un golpe de [reloj](reloj), de modo que entre «abre» y «lee» quedan diez libres, y en ellos el controlador va hablando con los otros siete bancos.',
        ],
      },
      {
        titulo: 'Por aquí se habla y no se escucha',
        parrafos: [
          'El controlador no tiene manera de saber si una orden ha llegado. [Un chip estropeado](caso:falta-uno) la recibe igual que los demás, y solo se nota después, cuando le toca poner sus [datos](cables-de-datos) y no los pone.',
        ],
      },
    ],
  },

  reloj: {
    apartados: [
      {
        parrafos: [
          'Una señal que sube y baja 800 millones de veces por segundo. De una subida a la siguiente pasan 1,25 nanosegundos, y a eso lo llamamos golpe.',
          'Le llega a la vez al [controlador](controlador) y a los [chips](chips), y no tienen otra cosa en común para ponerse de acuerdo. Gracias a ella, «dentro de once golpes» quiere decir lo mismo en los dos lados.',
        ],
      },
      {
        titulo: 'De dónde salen los 13,75',
        parrafos: [
          'De once golpes, 11 × 1,25. Lo que tarda una fila en abrirse no tiene por qué ser un número redondo de golpes, pero la orden siguiente solo puede salir al empezar uno, así que se espera hasta el primero que valga. Hay módulos con este mismo reloj que se conforman con diez, y entonces son 12,5.',
        ],
      },
      {
        titulo: 'Dos datos por golpe',
        parrafos: [
          'Las órdenes van una por golpe y los [datos](cables-de-datos) dos, uno al subir y otro al bajar.{drepper §2.2.4, p. 10} De esa manera [los ocho viajes](caso:pedir) caben en cuatro golpes, que son 5 nanosegundos, y el segundo viaje llega en el golpe 22,5.',
        ],
      },
    ],
  },

  chips: {
    apartados: [
      {
        parrafos: [
          'Ocho pastillas iguales, cada una con ocho bancos dentro, que reciben la misma [orden](cables-de-ordenes) y hacen lo mismo en el mismo sitio a la vez. A un grupo así se le llama en inglés *rank*.{latencia §2.1, p. 3}',
        ],
      },
      {
        titulo: 'Ocho baratos en vez de uno caro',
        parrafos: [
          'Para llenar 64 [cables](cables-de-datos) con un solo chip haría falta que tuviera 64 patas de datos, y los de pocas patas salen más baratos.{latencia §2.1, p. 3} Con ocho de ocho se llenan los mismos. También se fabrican de cuatro patas y de dieciséis. De los de cuatro harían falta dieciséis, y de los de dieciséis bastarían cuatro. Como cada uno de esos pone dos bytes por viaje, la H y la «o» saldrían del mismo.',
        ],
      },
      {
        titulo: 'Cómo se la reparten',
        parrafos: [
          'Para saber en qué chip cae un byte de la [línea](linea) se divide su número entre ocho y se mira el resto. El 29, por ejemplo, da 3 y sobran 5, así que llega en el cuarto viaje y lo trae el sexto chip. En el dibujo está ahí, en la cuarta fila y la sexta columna, y es un `f0`.',
        ],
      },
      {
        titulo: 'Si falta uno, no sale ninguna línea',
        parrafos: [
          '[Aunque solo haga falta una letra](caso:un-solo-byte) contestan todos, porque en la orden no dice a quién va. Y como a cada uno le toca un trozo de todas las líneas, [cuando falta uno](caso:falta-uno) no sale entera ninguna.',
        ],
      },
    ],
  },

  'quinto-chip': {
    apartados: [
      {
        parrafos: [
          'Guarda el byte 4 de cada ocho, y de nuestra [línea](linea) le tocan la H, la «n» de «mundo» y otros seis de la tabla que va detrás. La H son ocho de las 8192 celdas de su fila 7935, en el banco 3. Que sean una letra él no lo sabe, ni le hace falta.',
        ],
      },
      {
        titulo: 'Un chip mudo no deja huecos',
        parrafos: [
          'Cuando [no contesta](caso:falta-uno), sus ocho cables siguen ahí, y quien los mira encuentra ceros o unos, los que sean, y los da por buenos. Si diera la casualidad de que fueran todos unos, en el sitio de la H habría un `ff`, que no es parte de ninguna letra, y muchos terminales pintarían ahí un rombo con una interrogación. Si fueran todos ceros sería peor, porque en C un byte a 0 acaba el texto y no saldría ni la primera letra.',
        ],
      },
      {
        titulo: 'De la H a la arroba hay un solo bit',
        parrafos: [
          'Más fácil que perder el chip entero es perder un bit. La H es `48` en hexadecimal, y si se vacía el vaso que vale 8 [queda `40`](caso:con-nueve), que es una arroba. El programa escribiría «@ola, mundo» tan contento, porque para darse cuenta hace falta [otro chip](noveno-chip).',
        ],
      },
    ],
  },

  'cables-de-datos': {
    apartados: [
      {
        parrafos: [
          'Son 64, ocho por [chip](chips), y como en cada viaje va un bit por cada uno, salen 8 bytes por viaje.',
          'Cambian de valor cada 0,625 nanosegundos, dos veces por golpe de [reloj](reloj), y eso son 1600 millones de viajes por segundo. Si fueran siempre llenos darían 12,8 GB cada segundo.',
        ],
      },
      {
        titulo: 'Casi nunca van llenos',
        parrafos: [
          'En esta lectura pasan 27,5 nanosegundos parados para trabajar 5. Aprovecharlos es cuestión de tener muchas peticiones en marcha, en bancos distintos, de forma que los datos de una salgan pegados a los de otra.',
          'Al pasar de escribir a leer hay que dejar además otro hueco, porque son los mismos cables en los dos sentidos.{salp §7, p. 9}',
        ],
      },
      {
        titulo: 'La H, por sus ocho cables',
        parrafos: [
          'Entra por los ocho a la vez, del 32 al 39, y no dura más que 0,625 nanosegundos. En ese rato, el cable del bit que vale 8 lleva un 1. Un instante después va por él el bit de la «n».',
          'Sin estos cables la fila seguiría abierta, con la letra ya leída dentro del chip y sin ningún sitio por donde sacarla.',
        ],
      },
    ],
  },

  linea: {
    apartados: [
      {
        parrafos: [
          'Los 64 bytes que se queda la caché, con [un viaje en cada fila](caso:pedir) del dibujo y un [chip](chips) en cada columna. La frase ocupa las dos primeras filas. Lo demás es una tabla que dejó el compilador para las excepciones, y viene porque está al lado.',
        ],
      },
      {
        titulo: 'Traer 64 cuesta casi lo mismo que traer 8',
        parrafos: [
          'Hasta que asoma el primer byte pasan 27,5 nanosegundos, y 5 después han llegado todos, así que una vez que se ha esperado lo primero casi no cuesta traer el resto. Y suele hacer falta, porque quien ha leído la H va a leer la «o», y ya la tiene en la caché. [De los 63 bytes que nadie había pedido](caso:un-solo-byte), once los va a usar `puts` en seguida.',
        ],
      },
      {
        titulo: 'Y por qué no traer más',
        parrafos: [
          'Las líneas de las primeras cachés tenían 32 bytes, y ahora casi todas son de 64.{drepper §3.2, p. 15} Con 128 serían dieciséis viajes, 10 nanosegundos en vez de 5, y quien solo quisiera una letra tendría los cables ocupados el doble de tiempo. En la caché, además, cabrían la mitad de líneas distintas.',
        ],
      },
    ],
  },

  'noveno-chip': {
    apartados: [
      {
        parrafos: [
          'En un ordenador de casa no hay ninguno. En los módulos de los servidores va un chip más por cada ocho, y en cada viaje llegan 72 bits en vez de 64.{drepper apéndice C, pp. 105-106} Los ocho de más no traen datos: los calculó el [controlador](controlador) con los otros 64 al escribirlos.',
        ],
      },
      {
        titulo: 'La cuenta dice qué bit ha cambiado',
        parrafos: [
          'Al leer se repite con lo que ha llegado y se compara con lo que trae el noveno. Si coincide, está bien. Cuando no, [la diferencia es el número del bit que falla](caso:con-nueve), aquí el 42, y con darle la vuelta queda arreglado.{drepper apéndice C, pp. 106-107} En el capítulo «DRAM por dentro» está hecha paso a paso.',
        ],
      },
      {
        titulo: 'Con dos avisa y con tres se equivoca',
        parrafos: [
          'Si en el mismo viaje [fallan dos](caso:dos-mal), sabe que algo va mal pero no qué, y solo puede avisar. Con tres le salen las cuentas de uno solo, y tres de cada cuatro veces estropea otro que estaba bien. [Un chip entero que no contesta](caso:falta-uno) son hasta ocho bits mal en cada viaje, y para eso hacen falta otros códigos.',
        ],
      },
      {
        titulo: 'Lo que cuesta tenerlo',
        parrafos: [
          'Un chip más que hay que pagar, y el rato que se va en comprobar cada lectura.{drepper apéndice C, p. 107} En un servidor compensa.',
        ],
      },
    ],
  },
};
