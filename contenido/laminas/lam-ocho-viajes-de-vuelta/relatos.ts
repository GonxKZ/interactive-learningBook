/**
 * Lo que se lee de cada pieza. Los tiempos salen de contar golpes de un reloj de 800 MHz, y los bytes, de volcar el programa
 * de la portada.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  drepper: 'drepper-2007-memory',
  salp: 'kim-mutlu-2012-salp-dram',
  rowhammer: 'kim-mutlu-2014-rowhammer',
  bits: 'cmu-15213-2015-02-bits-ints',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  'fila-abierta': {
    apartados: [
      {
        parrafos: [
          'Son los amplificadores de la lámina anterior, vistos todos juntos. Acaban de rellenar sus vasos y cada uno conserva lo que decidió. En este chip hay 8192, y contando los ocho chips son 65\u202f536 bits, que hacen 8192 bytes.{rowhammer §2.2, p. 2}',
        ],
      },
      {
        titulo: 'Los números de los bloques',
        parrafos: [
          'Una columna son ocho bits de cada chip, y una [línea](linea), ocho columnas. Cada bloque del dibujo es una línea y lleva escrito el número de la primera de las suyas: 0, 8, 16 y así hasta 1016. La de la H es la 0.',
        ],
      },
      {
        titulo: 'Lo caro ya está hecho',
        parrafos: [
          'Sacar [otra de las 128](caso:otra-linea) cuesta 13,75 nanosegundos hasta el primer dato, la mitad que la nuestra.{salp tabla 1, p. 3} A un programa que recorre la memoria en orden le ocurre casi siempre, y a uno que salta de un sitio a otro, casi nunca.',
        ],
      },
      {
        titulo: 'Hasta que alguien la cierre',
        parrafos: [
          'Lo hará quien pida otra fila de este banco, y también el refresco, que necesita los amplificadores para él. Entonces los bits se quedan solo en los vasos, y vuelta a empezar.',
        ],
      },
    ],
  },

  selector: {
    apartados: [
      {
        parrafos: [
          'De los 8192 bits de la fila van a salir 64. El selector son muchos interruptores, y [el número de columna](caso:ocho-viajes) dice cuáles se cierran. Como los bits salen ya de los amplificadores, los vasos ni se enteran, y aquí leer no estropea nada.',
        ],
      },
      {
        titulo: 'Por qué coge 64 y no ocho',
        parrafos: [
          'El chip, por dentro, es lento, y no le daría tiempo a ir a por ocho bits nuevos cada 0,625 nanosegundos. Lo que hace es coger de una vez ocho para cada [pata](patas) y ponerlos en cola, y mientras van saliendo puede preparar los siguientes.{drepper §2.2.4, p. 10} Los ocho viajes vienen de ahí.',
        ],
      },
      {
        titulo: 'Se empieza por donde se pida',
        parrafos: [
          'Con [la columna 6](caso:la-que-hace-falta), cada cola sale en otro orden y la palabra 6 va la primera. Lo que apenas ayuda es pedir menos, porque la norma deja parar a los cuatro viajes pero la lectura siguiente tiene que esperar lo mismo.',
        ],
      },
      {
        titulo: 'Diez ceros por casualidad',
        parrafos: [
          'Las columnas son 1024 y caben en 10 bits. En la dirección de la H los diez son ceros, y así ha resultado que su línea es la primera de la fila.',
        ],
      },
    ],
  },

  patas: {
    apartados: [
      {
        parrafos: [
          'Contactos de metal, lo único del chip que toca lo de fuera. Cada pata lleva un bit en cada viaje, y debajo de cada una está lo que ha ido poniendo, con el primer viaje arriba. La primera fila dice `0100 1000`, y es [la H](caso:ocho-viajes).',
        ],
      },
      {
        titulo: 'Con más patas, menos viajes',
        parrafos: [
          'Con el doble bastarían cuatro. Pero cada pata necesita su pista en la placa hasta el procesador, y las 64 tienen que medir casi lo mismo para que los bits lleguen a la vez, así que la placa sería más cara, y los chips, más grandes.',
        ],
      },
      {
        titulo: 'Una pata suelta falla siempre en el mismo bit',
        parrafos: [
          '[Si no hace contacto la del 8](caso:una-pata-suelta), la H es una arroba, la «n» de «mundo» es una «f» y el `39` del último viaje llega como un `31`. En los otros cinco ya había un 0 en ese sitio, y no se nota.',
          'A veces basta con sacar el módulo y volver a ponerlo. Un noveno chip como el de la primera lámina habría visto que algo no cuadraba.',
        ],
      },
    ],
  },

  flancos: {
    apartados: [
      {
        parrafos: [
          'Una señal que sube y baja 800 millones de veces por segundo. En las memorias de antes solo contaba la subida. En una DDR, de *double data rate*, cuentan las dos, y [en cada una sale un bit más](caso:ocho-viajes) por cada pata.{drepper §2.2.4, p. 10}',
        ],
      },
      {
        titulo: 'Por qué no un reloj el doble de rápido',
        parrafos: [
          'Los viajes serían los mismos y gastaría más. A un cable lo que le cuesta energía es cambiar de valor, y el del reloj cambia dos veces por golpe pase lo que pase, mientras que uno de datos cambia como mucho una vez por viaje. Aprovechando la subida y la bajada, ninguno de los dos tiene que ir más deprisa que el otro.',
        ],
      },
      {
        titulo: 'Lo que cuesta ir más deprisa',
        parrafos: [
          'En 0,625 nanosegundos la luz recorre 19 centímetros en el vacío, y la señal, por una pista de la placa, más o menos la mitad. Con unos centímetros de diferencia entre dos pistas, el bit de una se mezclaría con el siguiente de la otra.',
        ],
      },
      {
        titulo: 'La espera larga no depende de él',
        parrafos: [
          'Un reloj el doble de rápido dejaría los viajes en 2,5 nanosegundos, pero los 27,5 de antes seguirían ahí, porque se van en abrir la fila y en leer los [amplificadores](fila-abierta).',
        ],
      },
    ],
  },

  linea: {
    apartados: [
      {
        parrafos: [
          'Los 64 bytes que van de `0x1EFF6000` a `0x1EFF603F`. Cada fila del dibujo es un viaje y lleva delante el número de su columna. Debajo de cada chip está lo que ha puesto él, y lo del quinto empieza por la H.',
        ],
      },
      {
        titulo: 'Lo que viene de propina también ocupa',
        parrafos: [
          'De los 64 bytes, `puts` va a usar doce, la frase y el 0 que la acaba. Los otros 52 se quedan en la caché hasta que otra línea los eche. Cuando lo que usa un programa está muy repartido por la memoria, la caché se le llena de cosas que nadie va a mirar.',
        ],
      },
      {
        titulo: 'La palabra que corre prisa va delante',
        parrafos: [
          'El procesador dice cuál está esperando y el controlador [la pide primero](caso:la-que-hace-falta). En cuanto llega, el programa sigue, y las otras siete van entrando mientras tanto.{drepper §3.5.2, pp. 34-35}',
        ],
      },
      {
        titulo: 'No se mueve para que quepa lo tuyo',
        parrafos: [
          'Las líneas empiezan siempre en un múltiplo de 64, así que una frase que [caiga entre dos](caso:partida-en-dos) cuesta dos lecturas aunque sobre sitio en las dos. Quien escribe programas que tienen que correr mucho mira dónde empieza cada cosa.',
        ],
      },
    ],
  },

  caches: {
    apartados: [
      {
        parrafos: [
          'Tres memorias dentro del procesador. La L3 es la mayor y la más lenta, y la L1, la más pequeña y la que está más cerca de las cuentas. [La línea se queda copiada en ellas](caso:ocho-viajes), y quien vuelva a pedir uno de esos 64 bytes no tendrá que salir a buscarlo.{drepper §3.2, p. 16}',
        ],
      },
      {
        titulo: 'Doce bytes con una sola lectura',
        parrafos: [
          'El primero cuesta 27,5 nanosegundos, y los otros once los da la L1 en unos pocos ciclos. [Sin nadie que guardara la línea](caso:sin-guardarla) habría que ir doce veces a la memoria: 27,5 + 11 × 13,75 = 178,75.',
        ],
      },
      {
        titulo: 'Para que entre una, sale otra',
        parrafos: [
          'Las cachés están llenas casi siempre, y la línea nueva ocupa el sitio de una vieja. Si la vieja es igual que lo que hay en la memoria, se tira. Si el programa la había cambiado, antes hay que escribirla.{drepper §3.2, p. 16}',
        ],
      },
      {
        titulo: 'Cada fabricante lo hace a su manera',
        parrafos: [
          'Aquí se copia en las tres. En otros procesadores entra solo en la L1, y va bajando a la L2 y a la L3 según la echan.{drepper §3.2, p. 16} Cómo se decide a quién echar está en «El muro de memoria», el capítulo de la caché.',
        ],
      },
    ],
  },

  puts: {
    apartados: [
      {
        parrafos: [
          'Le han dado la dirección de la H y nada más. Como no sabe cuánto mide la frase, [va mirando letra por letra](caso:hasta-la-pantalla) hasta dar con un byte que valga 0.{bits pág. 62} Las fichas de papel son las que ya ha leído.',
        ],
      },
      {
        titulo: 'El 0 se lee y no se cuenta',
        parrafos: [
          'Marca dónde acaba el texto, y no forma parte de él. «Hola, mundo» son once letras, con la coma y el espacio, y en la memoria ocupa doce bytes.',
        ],
      },
      {
        titulo: 'Sin ese 0 no sabría parar',
        parrafos: [
          'Si alguien lo hubiera borrado, seguiría leyendo lo que hay detrás. Aquí encontraría otro 0 después de cinco bytes, y a la frase le saldría una cola con un punto y coma y un 4. Con peor suerte seguiría mucho más y enseñaría cosas que no eran para enseñar. Es uno de los errores más viejos de C.',
        ],
      },
      {
        titulo: 'Cuando se queda a medias',
        parrafos: [
          'Si la frase [sigue en otra línea](caso:partida-en-dos), `puts` se para hasta que llegue, porque no tiene forma de adelantarlo. El procesador sí la tiene. Muchos piden la línea siguiente por su cuenta en cuanto ven que alguien va leyendo en orden.',
        ],
      },
    ],
  },

  pantalla: {
    apartados: [
      {
        parrafos: [
          'Aquí acaban las once letras, después de pasar [de `puts` al núcleo y del núcleo al terminal](caso:hasta-la-pantalla). Van todas juntas, con un salto de línea detrás, porque cada petición al núcleo cuesta. En el capítulo «Cruzar al núcleo» se han medido 383 nanosegundos para la más sencilla, y pidiendo las doce de una en una se irían 4,6 millonésimas de segundo.',
        ],
      },
      {
        titulo: 'Quién las dibuja',
        parrafos: [
          'El terminal, que es otro programa. Con el 72 busca en el tipo de letra la forma de la H y la pinta en su ventana, y con el 10, que es el último de los doce, no pinta nada, porque quiere decir que lo siguiente va en otro renglón. Si se cambia el tipo de letra, los doce números siguen siendo los mismos.',
        ],
      },
      {
        titulo: 'La parte más lenta',
        parrafos: [
          'Una pantalla corriente cambia sesenta veces por segundo, cada 16,7 milésimas, y la línea ha tardado 32,5 milmillonésimas. Mientras la pantalla cambia una vez, cabrían medio millón de lecturas como esta.',
        ],
      },
      {
        titulo: 'Aquí se vería el fallo',
        parrafos: [
          'Y hasta aquí no lo vería nadie. Para el programa, [una arroba](caso:una-pata-suelta) es un 64 tan bueno como cualquier otro, porque no compara lo que escribe con lo que tendría que haber escrito.',
        ],
      },
    ],
  },
};
