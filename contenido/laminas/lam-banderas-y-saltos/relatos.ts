/**
 * Lo que se lee de cada pieza de la lámina. Las cuentas están comprobadas en
 * `pruebas/editorial/banderas-y-saltos.prueba.ts`. Lo que se dice de GCC es de la versión 15, y lo de Clang, de la 21.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  intel: 'intel-2025-sdm-vol2a',
  vol1: 'intel-2026-sdm-vol1',
  riscv: 'riscv-2026-isa-spec',
  zen4: 'amd-2023-sog-zen4-57647',
  tablas: 'agner-fog-2025-instruction-tables',
  psabi: 'system-v-2025-amd64-psabi',
  aapcs: 'arm-2026-aapcs64',
  cortex: 'arm-2010-cortex-m4-dgug',
  asm: 'agner-2025-optimizing-asm',
  cpp: 'agner-2026-optimizing-cpp',
  c23: '04-especificacion-2024-wg14-c23-n3220',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  programa: {
    apartados: [
      {
        parrafos: [
          'Es una función que contesta si un número es mayor que otro. Los dos son de un byte y le llegan en `dil` y en `sil`, y la respuesta, un 1 o un 0, se queda en `eax`. En C sería `return a > b;`.',
          'La comparación la hace `cmpb`, y `jg`, que es quien decide, no nombra ninguno de los dos números. De una instrucción a la otra pasan solo [cuatro bits](banderas). [Un −1 y un 1](caso:con-signo) son buenos para empezar, porque la respuesta cambia si se leen [sin signo](caso:sin-signo).',
        ],
      },
      {
        titulo: 'Los números de la izquierda',
        parrafos: [
          'Delante de cada instrucción está la dirección del byte en el que empieza. No van de una en una porque `cmpb` ocupa tres bytes, `jg` ocupa dos, `ret` uno solo y cada `movl` cinco. Las líneas que acaban en dos puntos no ocupan ninguno, ya que son nombres para quien lee y a la memoria no llega nada de ellas.',
        ],
      },
      {
        titulo: 'Un 0 puesto a destiempo',
        parrafos: [
          'Entre la comparación y el salto cabe otra instrucción, siempre que no toque las banderas. [`movl $0, %eax` y `xorl %eax, %eax`](caso:una-en-medio) dejan el mismo 0, pero la segunda lo saca de una cuenta, y al hacerla borra lo que esperaba el salto. Los compiladores prefieren el `xorl`, que ocupa dos bytes y no cinco, y tienen que andarse con ojo al colocarlo.',
        ],
      },
      {
        titulo: 'Un compilador no saltaría',
        parrafos: [
          'Este programa está escrito a mano para que haya un salto que mirar. De `return a > b;`, GCC y Clang sacan la misma comparación y un `setg`, que mira lo mismo que `jg` y en vez de saltar escribe un 1 o un 0 en un byte. Saltar hace falta cuando los dos caminos hacen cosas distintas, como llamar a una función o no llamarla.',
        ],
      },
    ],
  },

  dil: {
    apartados: [
      {
        parrafos: [
          'A una función le llega en `rdi` su primer argumento,{psabi §3.2.3, p. 26} y `dil` es el final de ese registro, los ocho bits de menos peso de los 64, que se pueden leer y escribir por separado. Si el argumento mide un byte, basta con mirar aquí.',
          'En el dibujo hay ocho unos, que con signo son un −1 y sin él, un 255. El letrero de al lado pone las dos cosas porque el registro no guarda en ningún sitio cuál de ellas es. Lo decide [el salto](saltos), cuando la resta ya está hecha.',
        ],
      },
      {
        titulo: 'Se lee empezando por el final',
        parrafos: [
          '`cmpb %sil, %dil` pregunta cómo es `dil` comparado con `sil`. El que va detrás es del que se resta, y también por el que preguntan `jg` y `ja`. Un 5 en `dil` y un 3 en `sil` dan 2, y se salta. Si alguien los escribe cambiados no protesta nadie, pero [sale un −2 y no se salta](caso:prestado), porque la pregunta ha pasado a ser si 3 es mayor que 5.',
        ],
      },
      {
        titulo: 'Sigue ahí después de comparar',
        parrafos: [
          'A `cmpb` le basta con leerlo. [Si en su lugar hay un `subb`](caso:con-sub), la resta se guarda aquí y el 5 se pierde. Las banderas salen iguales de las dos maneras, y lo que se elige es si el número va a volver a hacer falta.',
        ],
      },
      {
        titulo: 'Un byte que depende del ordenador',
        parrafos: [
          'La norma de C no dice si un `char` lleva signo. En Linux lo lleva con los procesadores x86-64{psabi figura 3.1, p. 17} y no lo lleva con los de Arm,{aapcs §10.1.1, p. 49} de modo que [el primer byte de una «é»](caso:el-char) es un −61 en los primeros y un 195 en los segundos. Si un programa pregunta si va detrás de la «z», en unos sale que no y en los otros, que sí.',
        ],
      },
    ],
  },

  sil: {
    apartados: [
      {
        parrafos: [
          'Es lo que se quita. Llega como segundo argumento de la función, en los ocho bits de menos peso de `rsi`, y toda la comparación consiste en ver si al restárselo a [`dil`](dil) queda algo o falta. Ni `cmpb` ni `subb` lo cambian.',
        ],
      },
      {
        titulo: 'Cuando el número va en la instrucción',
        parrafos: [
          'En `cmpb $4, %dil` no hay segundo registro. El 4 es el último de los cuatro bytes de la instrucción, `40 80 ff 04`, y se resta igual que si viniera de uno, aunque en el dibujo la fila pase a llamarse como el número. [El programa de los índices](caso:indice) compara así, porque lo larga que es la lista ya se sabía al escribirlo.',
        ],
      },
      {
        titulo: 'Uno en la memoria, pero no los dos',
        parrafos: [
          'Donde pone `%sil` podría ir una dirección, como en `cmpb (%rsi), %dil`, y donde pone `%dil`, también. Las dos cosas a la vez no, porque ninguna de las formas que tiene `CMP` lo admite,{intel CMP, p. 3-161} y quien lo use para comparar las letras de dos textos tiene que traer antes una de las dos a un registro.',
        ],
      },
      {
        titulo: 'Si es un 0',
        parrafos: [
          'Restar 0 deja el número como estaba, y entonces las banderas hablan de él. ZF dice si es 0, y SF, si es negativo. En vez de `cmpb $0, %dil`, los compiladores escriben [`testb %dil, %dil`](caso:con-cero), que hace la «y» de cada bit consigo mismo, deja las cuatro banderas igual y ocupa un byte menos.',
        ],
      },
    ],
  },

  alu: {
    apartados: [
      {
        parrafos: [
          'Comparar no tiene un circuito propio. Los dos números se restan y [se mira cómo ha salido la cuenta](banderas), y para eso vale la ALU, la parte del procesador que suma y resta. En Zen 4 tarda un ciclo, lo mismo que una resta que se vaya a guardar.{tablas Zen 4, p. 126}',
          'Se va de derecha a izquierda, como en un cuaderno. Cuando a una columna no le llega, le pide uno a la siguiente, que aquí vale por dos, y en la fila «debe» queda apuntado. [En 3 − 5](caso:prestado) nadie pide hasta la tercera, y desde ahí piden todas.',
        ],
      },
      {
        titulo: 'Las dos cuentas de al lado',
        parrafos: [
          'El letrero de la derecha hace la misma resta con los números de verdad, una vez con signo y otra sin él, y sirve para ver si la respuesta cabía. [A −128 − 1](caso:desborde) le tocaba un −129, y en los ocho bits pone 127. Sin signo la resta es 128 − 1, que sí da 127, y ahí no se ha torcido nada.',
        ],
      },
      {
        titulo: 'El circuito, en realidad, suma',
        parrafos: [
          'Dentro no hay columnas que pidan prestado. Para hacer 5 − 3 se le da la vuelta a cada bit del 3, que se convierte en un 252, y se suman 5, 252 y 1. De los 258 que salen, en ocho bits se queda un 2, y los otros 256 se caen por la izquierda, que es la señal de que no se debía nada. [Arm guarda esa señal tal cual](caso:en-arm),{cortex p. 3-19} mientras que x86-64 le da la vuelta para que un 1 quiera decir que se debe.',
        ],
      },
    ],
  },

  resultado: {
    apartados: [
      {
        parrafos: [
          'Estos ocho bits no llegan a ningún registro. `cmp` los calcula, mira qué vale el de la izquierda y si hay algún 1, y los tira.{intel CMP, p. 3-161} De lo que ha visto salen [SF](sf) y [ZF](zf), y las otras dos banderas se enteran de [lo que se ha ido pidiendo por el camino](alu).',
        ],
      },
      {
        titulo: 'Quedárselos no cuesta más',
        parrafos: [
          '`sub` hace la misma resta, pone las mismas banderas y [guarda el resultado](caso:con-sub), así que un programa que necesite las dos cosas puede pedirlas de una vez. Cuando una función guarda `a - b` y contesta `a > b`, Clang 21 resta y pregunta, y GCC 15 resta y después compara los mismos números otra vez.',
        ],
      },
      {
        titulo: 'El bucle que no compara',
        parrafos: [
          'Para dar tres vueltas se puede contar desde 0 y mirar en cada una si ya se ha llegado a 3, o empezar en 3, [quitar 1 en cada vuelta](caso:cuenta-atras) y parar en el 0. La resta que lleva la cuenta es entonces la que avisa de que se ha acabado, y sobra el `cmp`.{asm ejemplo 12.3, p. 89}',
        ],
      },
      {
        titulo: 'Cuando no es la diferencia',
        parrafos: [
          'De −56 a 100 hay 156, y lo que queda en estos bits [se lee −100](caso:las-dos-arriba), porque el 156 no cabe con signo. A quien solo quiera saber cuál de los dos es mayor le da lo mismo, porque [una bandera](of) avisa de lo que ha pasado. A quien quiera la distancia le basta con leer los mismos bits sin signo, siempre que sepa que el 100 es el mayor. En la resta al revés, −56 − 100, lo que queda es un 100.',
        ],
      },
    ],
  },

  banderas: {
    apartados: [
      {
        parrafos: [
          'Todo lo que el salto va a saber de los dos números cabe en estos cuatro bits, que están en un registro aparte y dicen cómo ha salido la última cuenta. Los que valen 1 están izados.',
          '[CF](cf) dice si se ha quedado algo a deber; [OF](of), si con signo no cabía; [SF](sf), si el resultado empieza por un 1, y [ZF](zf), si no tiene ninguno. Para saber cuál de los dos números es mayor hay que juntar dos, o tres si llevan signo.',
        ],
      },
      {
        titulo: 'Una resta que vale para todos',
        parrafos: [
          'La comparación no sabe si los números llevan signo, y tampoco lo pregunta. Apunta lo que hará falta [si lo llevan](caso:con-signo) y lo que hará falta [si no](caso:sin-signo), y que elija el salto.{vol1 §3.4.3.1, p. 3-17} Gracias a eso hay un `cmp` y no dos.',
        ],
      },
      {
        titulo: 'Solo se acuerdan de la última cuenta',
        parrafos: [
          'Cada cuenta pone las suyas encima de las que había. Después de llamar a una función ya no se puede contar con ellas, porque ninguna está obligada a devolverlas como las encontró.{psabi §3.2.1, p. 22}',
        ],
      },
      {
        titulo: 'No se dejan leer con un `mov`',
        parrafos: [
          'El registro se llama `rflags`, y no hay ninguna instrucción que lo copie entero en otro. Hay que mandarlo a la pila con `pushfq` y recogerlo de allí.{vol1 §3.4.3, p. 3-15} Estas cuatro son los bits 0, 6, 7 y 11,{vol1 figura 3-8, p. 3-16} y entre ellas hay otras que aquí no hacen falta.',
        ],
      },
      {
        titulo: 'Un juego para cada cuenta',
        parrafos: [
          'Un procesador que lleva varias cuentas a la vez no puede escribirlas todas en el mismo sitio, porque unas taparían a las otras. Zen 4 le da a cada una el suyo, y para repartir tiene unos 108.{zen4 §2.10.3, p. 34} El programa no se entera, y ve siempre las de la última.',
        ],
      },
    ],
  },

  sf: {
    apartados: [
      {
        parrafos: [
          'Un hilo va del bit de la izquierda [del resultado](resultado) a la bandera, y no hay más que contar de cómo se calcula. Si el número lleva signo, ese bit es el que dice que es negativo.{vol1 §3.4.3.1, p. 3-16} [−1 − 1](caso:con-signo) da −2, y SF se iza.',
        ],
      },
      {
        titulo: 'Casi bastaba con ella',
        parrafos: [
          'Si a un número se le quita otro mayor, lo que queda es negativo, y para eso hay un salto, `js`, que mira solo esta bandera. Parece que no hiciera falta ninguna otra, y acierta mientras la resta quepa. [En −128 − 1](caso:solo-el-signo) ese bit sale a 0, y quien se fíe de él dirá que −128 no es menor que 1. Con dos bytes se pueden hacer 65 536 parejas, y falla en 16 384, una de cada cuatro.',
        ],
      },
      {
        titulo: 'Donde se la usa sola',
        parrafos: [
          'Para saber si un número es negativo no hay que compararlo con nada. GCC y Clang traducen `if (x < 0)` por `testl %edi, %edi` y un salto que solo mira SF, `js` o su contrario, `jns`. [La «y» de un número consigo mismo](caso:con-cero) es el propio número, SF copia su signo, y como no se ha restado, no puede salir cambiado.',
        ],
      },
      {
        titulo: 'Sin signo también se iza',
        parrafos: [
          'Un 251 empieza por un 1 y no tiene nada de negativo. Es lo que queda [al quitarle 4 a un 255](caso:indice). La bandera sube como siempre, y `ja` salta sin haberla mirado.',
        ],
      },
    ],
  },

  of: {
    apartados: [
      {
        parrafos: [
          'Con signo, en ocho bits caben los números del −128 al 127, y OF se iza cuando lo que tendría que haber salido de la resta se queda fuera. A [−128 − 1](caso:desborde) le tocaba un −129, y los bits ponen 127, que es positivo. El signo ha salido al revés, y sin esta bandera nadie se enteraría.',
        ],
      },
      {
        titulo: 'Las dos últimas casillas',
        parrafos: [
          'Para saberlo no hace falta repetir la cuenta con más bits. En [la fila «debe»](alu) está apuntado lo que cada columna le pide a la de su izquierda, y basta con comparar lo que ya debía la última con lo que se queda a deber ella, que es [CF](cf). En −128 − 1 la octava debía uno y ha podido pagarlo, de modo que las casillas dicen 1 y 0, no coinciden, y OF sube. [En 3 − 5](caso:prestado) debía uno y se queda a deber otro, y no sube.',
        ],
      },
      {
        titulo: 'Dos del mismo signo caben siempre',
        parrafos: [
          'Entre dos números positivos de un byte no hay más de 127 de distancia, y entre dos negativos, tampoco. El peligro está en restar uno de cada. De −56 a 100 [van 156](caso:las-dos-arriba).',
        ],
      },
      {
        titulo: 'Lo que falla al ordenar restando',
        parrafos: [
          '`qsort`, la función de C que ordena, pide otra que diga cuál de dos números va delante. Si es el primero, tiene que devolver algo negativo, y `return a - b;` parece hecho a propósito. Casi siempre acierta. Pero 1 menos −2 147 483 648 son 2 147 483 649, que no cabe en un `int`. La norma de C no dice qué tiene que salir entonces.{c23 §6.5.1, p. 72} En la práctica sale un negativo, y el 1 acaba delante del número más bajo que hay.',
          'En C nadie mira OF por su cuenta. Desde C23 se le puede pedir con `ckd_sub`,{c23 §7.20.1, p. 313} y GCC y Clang lo traducen por un `subl` y un `seto`, que copia esta bandera en un byte. Para ordenar basta con comparar en vez de restar.',
        ],
      },
    ],
  },

  cf: {
    apartados: [
      {
        parrafos: [
          'Al restar columna a columna, la que no llega le pide uno a la de su izquierda. Cuando pide la última, ahí ya no hay nadie, y esa deuda se queda aquí. Sin signo no existen los números por debajo de 0, de modo que deber algo solo puede querer decir que se ha quitado más de lo que había. [En 3 − 5](caso:prestado) se debe uno, y CF vale 1.',
        ],
      },
      {
        titulo: 'El nombre le viene de la suma',
        parrafos: [
          '*Carry* es llevarse una. Al sumar, este bit recoge lo que se sale por la izquierda. 200 y 100 son 300, en un byte queda un 44, y CF vale 1 por los 256 que faltan.',
        ],
      },
      {
        titulo: 'Los que no caben en un registro',
        parrafos: [
          'Un número de 128 bits ocupa dos. Primero se suman las mitades de abajo con `addq`, que deja en CF lo que se lleva, y después las de arriba con `adcq`, que lo añade.{vol1 §3.4.3.1, p. 3-17} `sbbq` hace lo mismo con lo que se debe en una resta. En [RISC-V](blt), que no tiene dónde dejarlo, esa suma son cuatro instrucciones.',
        ],
      },
      {
        titulo: 'En Arm sube cuando aquí baja',
        parrafos: [
          'AArch64 tiene una bandera C que se iza [si no se debe nada](caso:en-arm), y su salto cuenta con ello. `b.hi`, que hace allí lo que aquí `ja`, la pide a 1. Las respuestas son las mismas, y la diferencia solo se nota si alguien lee la bandera a mano.',
        ],
      },
      {
        titulo: 'No es la que avisa del signo',
        parrafos: [
          '−128 − 1 no cabe con signo y deja CF a 0, porque a 128 sí se le puede quitar 1. En 3 − 5 pasa lo contrario. El −2 cabe de sobra, y CF vale 1. Son dos maneras de leer los mismos bits, y para la otra está [OF](of).',
        ],
      },
    ],
  },

  zf: {
    apartados: [
      {
        parrafos: [
          'Toca los ocho bits [del resultado](resultado) a la vez, y se iza si en ninguno hay un 1. [De un 5 menos otro 5](caso:iguales) no queda nada, y así se sabe que eran iguales. Es la única de las cuatro que sirve lo mismo con signo que sin él, porque el 0 se escribe igual de las dos maneras.{vol1 §3.4.3.1, p. 3-17}',
        ],
      },
      {
        titulo: 'Un 1 que quiere decir cero',
        parrafos: [
          'Es fácil leerla del revés. ZF vale 1 cuando el resultado es 0, y 0 cuando es cualquier otra cosa. `je`, que es saltar si son iguales, y `jz`, saltar si ha dado cero, piden lo mismo, y son la misma instrucción con dos nombres.{vol1 tabla B-1, p. B-1} `objdump` enseña siempre `je`, aunque no se haya comparado nada.',
        ],
      },
      {
        titulo: 'El empate',
        parrafos: [
          '`jg` y `ja` la piden a 0, y por eso ninguno salta con dos números iguales. `jge` y `jae` preguntan «mayor o igual», y para eso les basta con no mirarla.',
        ],
      },
      {
        titulo: 'Preguntar por un solo bit',
        parrafos: [
          '`testb $1, %dil` hace la «y» de un número con un 1, y de los ocho bits solo puede sobrevivir el último. Si ZF se iza es que ahí había un 0 y que el número es par. Con un 2, un 4 o un 8 en vez del 1 se pregunta por los tres de al lado.',
        ],
      },
    ],
  },

  saltos: {
    apartados: [
      {
        parrafos: [
          'Cada renglón es una instrucción que puede saltar o no. Lo que pide está debajo de [la bandera](banderas) a la que se lo pide, y se enciende si se cumple. Cuando se enciende todo el renglón, salta.',
          '`jg` y `ja` miran la misma resta. Para un −1 y un 1, el primero [contesta que no](caso:con-signo) y el segundo [contesta que sí](caso:sin-signo), y aciertan los dos, porque a uno se le pregunta por números con signo y al otro, por números que no lo llevan.',
        ],
      },
      {
        titulo: 'El tipo acaba en una letra',
        parrafos: [
          'En C se escribe `a > b` en los dos casos. El compilador mira si las variables llevan signo y pone la «g» o la «a». En un registro, un `signed char` y un `unsigned char` son los mismos ocho bits, y al desensamblar un programa, esa letra es una de las pocas pistas que quedan de cuál de los dos era.',
        ],
      },
      {
        titulo: 'Dos instrucciones que se hacen como una',
        parrafos: [
          'Si la comparación y el salto van seguidos, Zen 4 los junta al leerlos y los trata como una sola instrucción.{zen4 §2.9.3, p. 28} Con un `mov` entre los dos ya no puede. En «El contrato entre software y hardware» está medido, y el programa que los lleva separados tarda un tercio más.',
        ],
      },
      {
        titulo: 'Se apuesta antes de saber',
        parrafos: [
          'El procesador lee el salto varios ciclos antes de tener las banderas. En vez de esperarlas, apuesta por uno de los dos caminos y sigue por él. Si se equivoca, tira lo que llevaba hecho. AMD dice que en un Zen 4 eso suele costar 13 ciclos,{zen4 §2.8, p. 21} y al medirlo en «Adivinar el camino» salen cerca de veinte. Son más de los que tarda una docena de restas en fila, cada una con el resultado de la anterior.',
        ],
      },
    ],
  },

  jg: {
    apartados: [
      {
        parrafos: [
          'La «g» es de *greater*, mayor, y en estas instrucciones esa palabra se guarda para los números con signo.{intel Jcc, p. 3-494} Pide dos cosas. Que [ZF](zf) valga 0, para que no haya empate, y que [SF](sf) y [OF](of) valgan lo mismo.{intel Jcc, p. 3-491}',
        ],
      },
      {
        titulo: 'Por qué SF y OF tienen que coincidir',
        parrafos: [
          'Si OF está abajo, el signo del resultado es de fiar, y se salta con SF a 0, como [en 5 y 3](caso:con-sub), y no se salta con SF a 1, como [en −1 y 1](caso:con-signo).',
          'Si OF está izada, el signo ha salido al revés y hay que creer lo contrario. [En 100 y −56](caso:las-dos-arriba) las dos valen 1, y salta. [En −128 y 1](caso:desborde) SF vale 0, y no salta.',
        ],
      },
      {
        titulo: 'El contrario no es «menor»',
        parrafos: [
          'Cuando dos números son iguales no salta `jg`, y tampoco `jl`, que es *less*. El contrario de `jg` es `jle`, menor o igual. Los compiladores lo usan a menudo, porque para no hacer lo que hay dentro de un `if (a > b)` hay que saltar cuando no se cumple.',
        ],
      },
    ],
  },

  ja: {
    apartados: [
      {
        parrafos: [
          'La «a» es de *above*, por encima, la palabra que usa Intel con los números sin signo.{intel Jcc, p. 3-494} Pide dos ceros, uno en [CF](cf), para que no se deba nada, y otro en [ZF](zf), para que no haya empate.{intel Jcc, p. 3-491}',
        ],
      },
      {
        titulo: 'Dos preguntas en una',
        parrafos: [
          'Antes de leer `v[i]` en una lista de cinco hay que saber que `i` no es negativo y que no pasa de 4. [Con `ja` se hacen las dos a la vez](caso:indice).{cpp ejemplo 15.4b, p. 150} Un −1 leído sin signo es un 255, y ese ya es mayor que 4. Para `i < 0 || i >= 5`, a GCC y a Clang les basta con una comparación y un salto sin signo.',
        ],
      },
      {
        titulo: 'Direcciones y tamaños',
        parrafos: [
          'Una dirección no lleva signo. Tampoco un `size_t`, el tipo con el que C cuenta los bytes que ocupa algo. Al comparar dos direcciones o dos tamaños, el salto será `ja`, `jb` o el contrario de uno de los dos. Si se usara `jg`, las direcciones que empiezan por un 1 pasarían por negativas y quedarían por delante de todas las demás.',
        ],
      },
      {
        titulo: 'El mismo salto en Arm',
        parrafos: [
          'En AArch64 es `b.hi`, de *higher*, y [con los mismos números](caso:en-arm) salta o no salta igual que este. RISC-V no tiene banderas que mirar, y para los números sin signo usa `bltu`, [un salto que los compara él mismo](blt).',
        ],
      },
    ],
  },

  rip: {
    apartados: [
      {
        parrafos: [
          'Saltar es cambiar este número. `rip` guarda la dirección de la instrucción que toca, y mientras nadie lo cambie va pasando de una a la de detrás. [Cuando `jg` no salta](caso:con-signo) se queda en 1005, que es lo que viene después, y [cuando `ja` salta](caso:sin-signo) se le suman 6 y pasa a 1011.',
        ],
      },
      {
        titulo: 'Se suma menos de lo que parece',
        parrafos: [
          'De la dirección de `jg`, que es la 1003, a la [del destino](destino) hay 8. Se suman 6 porque la distancia se cuenta desde el final del salto,{intel Jcc, p. 3-494} que ocupa dos bytes. En AArch64 y en RISC-V se cuenta desde el principio. [En el programa de Arm](caso:en-arm) el salto está en la 1004 y el destino en la 1016, y se suman los 12.',
        ],
      },
      {
        titulo: 'Volver atrás es sumar un negativo',
        parrafos: [
          'El salto que cierra [un bucle](caso:cuenta-atras) lleva un −6, y de 1006 se vuelve a 1000. Para el procesador no es una instrucción distinta de la que se usa en un `if`. Repetir y saltarse algo se hacen con lo mismo, y solo cambia el signo de la distancia.',
        ],
      },
      {
        titulo: 'No hay una sola en marcha',
        parrafos: [
          'En el dibujo las instrucciones van de una en una. Un Zen 4 puede tener a medias hasta 320 operaciones,{zen4 §2.10.3, p. 33} y las hace en el orden que más le conviene. `rip` dice por dónde iría el programa si se hicieran en fila.',
        ],
      },
    ],
  },

  destino: {
    apartados: [
      {
        parrafos: [
          'Este nombre no llega al procesador. El ensamblador lo cambia por una distancia, y de `jg destino` quedan dos bytes, `7f 06`, el de la orden y el de [lo que hay que sumarle a `rip`](rip). Si se quita o se pone una instrucción por el camino, la distancia es otra, y en [el programa del `movl` en medio](caso:una-en-medio) es un 1.',
        ],
      },
      {
        titulo: 'Cuando la distancia no cabe en un byte',
        parrafos: [
          'Con uno solo se llega a 127 bytes hacia delante o a 128 hacia atrás.{intel Jcc, p. 3-494} Más allá, la distancia ocupa cuatro bytes, y la orden, dos, `0f 8f`.{intel Jcc, p. 3-492} Quien escribe el programa pone siempre `jg destino`, y es el ensamblador el que mira si le vale la forma corta.',
        ],
      },
      {
        titulo: 'Un salto que se queda corto',
        parrafos: [
          'En RISC-V la distancia comparte cuatro bytes con los dos registros, y no pasa de 4 KiB hacia cada lado.{riscv §2.1.5.2, p. 35} Cuando el destino está más allá, el ensamblador escribe dos instrucciones. La primera es el salto contrario, y pasa por encima de la segunda, que salta siempre y llega más lejos.',
        ],
      },
      {
        titulo: 'El camino que no hay que señalar',
        parrafos: [
          'Si no se salta, se sigue por lo que haya detrás, sin que nadie lo diga. De los dos caminos, uno sale gratis y el otro hay que ir a buscarlo. El manual de RISC-V recomienda poner seguido el que más se repita.{riscv §2.1.5.2, p. 35}',
        ],
      },
    ],
  },

  blt: {
    apartados: [
      {
        parrafos: [
          'RISC-V hace en una instrucción lo que en x86-64 son dos. `blt` lleva dentro los dos registros, los compara y salta si el primero es menor, y no deja nada apuntado para nadie. [El mismo programa](caso:sin-banderas) se queda en cinco instrucciones, y allí eran seis.',
        ],
      },
      {
        titulo: 'Para «mayor» no hay ninguno',
        parrafos: [
          'Decir que 5 es mayor que 3 es lo mismo que decir que 3 es menor que 5. `blt a1, a0` pregunta lo segundo, y así se ahorra una instrucción. Quien prefiera escribir `bgt a0, a1` puede hacerlo, y el ensamblador le da la vuelta.{riscv §2.1.5.2, p. 35}',
        ],
      },
      {
        titulo: 'Por qué no quisieron banderas',
        parrafos: [
          'Lo cuentan en su propio manual. Un salto que compara no necesita que se guarde nada entre dos instrucciones, y el procesador lo ve antes, de modo que puede empezar antes a adivinar por dónde irá.{riscv §2.1.5.2, p. 35} De paso, no hay [instrucción puesta en medio](caso:una-en-medio) que se lo estropee.',
        ],
      },
      {
        titulo: 'Lo que se echa de menos',
        parrafos: [
          'Unas banderas valen para varios saltos, y con un solo `cmp` se puede preguntar si dos números son iguales y, si no lo son, cuál es menor. Aquí hay que comparar otra vez. El manual lo reconoce, y dice que hace falta pocas veces.{riscv §2.1.5.2, p. 36}',
        ],
      },
      {
        titulo: 'Compara el registro entero',
        parrafos: [
          'No hay un `blt` que mire solo ocho bits. Los registros de este programa tienen 64, y [un −1 leído sin signo](caso:sin-banderas) ya no es el 255 de antes. Vale 18 446 744 073 709 551 615.',
        ],
      },
    ],
  },
};
