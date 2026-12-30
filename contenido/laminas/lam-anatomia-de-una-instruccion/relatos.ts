/**
 * Lo que se lee de cada pieza de la lámina. Las cuentas están comprobadas en
 * `pruebas/editorial/anatomia-de-una-instruccion.prueba.ts`, y lo que hace cada instrucción que se nombra, además, con LLVM 21.
 * Las de x86-64 se han ejecutado.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  intel: 'intel-2025-sdm-vol2a',
  vol1: 'intel-2026-sdm-vol1',
  psabi: 'system-v-2025-amd64-psabi',
  zen4: 'amd-2023-sog-zen4-57647',
  riscv: 'riscv-2026-isa-spec',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  x86: {
    apartados: [
      {
        parrafos: [
          'En estos cuatro bytes no pone en ningún sitio que sean cuatro. El procesador los lee de izquierda a derecha, y cada uno le dice qué tiene que esperar del siguiente. El primero es [un aviso](rex) y el segundo, [la orden](codigo), que es sumar. Los otros dos cuentan [qué se suma](modrm) y [en qué dirección está](sib).',
          'Entre todos dicen «suma a `rax` los ocho bytes que hay en la dirección `rdi` más ocho veces `rcx`». En C sería `s += v[i]`, con la suma en `rax`, el principio de la lista en `rdi` y la `i` en `rcx`. [Se puede seguir byte a byte](caso:leer) hasta que el 12 de `rax` se convierte en un 21.',
        ],
      },
      {
        titulo: 'Las hay de un byte y las hay de quince',
        parrafos: [
          'Volver de una función se escribe con un solo byte, `c3`, y el tope está en quince.{intel §2.3.11, p. 2-20} Si todas tuvieran que medir lo mismo que la más larga, a esta le sobrarían once. A cambio, para saber dónde empieza la décima instrucción de un programa hay que haber pasado por las nueve de delante, y en esta no se sabe que hay un cuarto byte [hasta que se lee el tercero](caso:cuanto-mide).',
        ],
      },
      {
        titulo: 'Si se empieza por el segundo',
        parrafos: [
          'No salta ninguna alarma. [Los tres bytes que quedan](caso:un-byte-tarde) también son una suma, de cuatro bytes en vez de ocho. Por eso un programa que salta a donde no debe puede no fallar allí mismo. Sigue con otras instrucciones que nadie escribió, y cuando por fin muere lo hace en otra parte.',
        ],
      },
      {
        titulo: 'El destino, delante o detrás',
        parrafos: [
          'El manual de Intel escribe esta misma instrucción `add rax, [rdi+rcx*8]`, con el destino delante.{intel ADD, p. 3-14} En las herramientas de Linux va detrás y los registros llevan un `%`, que es como se lee en este libro. Los bytes son los mismos de las dos maneras.',
        ],
      },
    ],
  },

  rex: {
    apartados: [
      {
        parrafos: [
          'Por sí solo no hace nada. `48` va delante de [la orden](codigo) y cambia lo que va a decir. Con él, el `03` suma números de 64 bits, y sin él los sumaría de 32. A los bytes que van así, por delante de la orden, se les llama prefijos.',
          'Este se añadió cuando los x86 pasaron de 32 bits a 64 y de ocho registros a dieciséis.{vol1 §3.1.1, p. 3-2} En los bytes que ya había, cada registro tiene [tres bits](reg), que dan para ocho, y ensancharlos habría cambiado todas las instrucciones que existían. Lo que faltaba se puso en un byte aparte, que solo llevan las que piden algo de lo nuevo.',
        ],
      },
      {
        titulo: 'Cuatro bits para reconocerlo y cuatro para pedir',
        parrafos: [
          'Los cuatro primeros bits son [la marca](marca) por la que se reconoce que esto es un REX. Los otros cuatro van cada uno por su lado. [W](w) pide los 64 bits, y [R](r), [X](x) y [B](b) son el cuarto bit de los tres registros que caben en una instrucción.{intel tabla 2-4, p. 2-9} Aquí valen 0 porque `rax`, `rcx` y `rdi` son de los ocho primeros.',
        ],
      },
      {
        titulo: 'Cuando se puede pasar sin él',
        parrafos: [
          'Cada REX es un byte más, y los compiladores lo evitan si pueden. Para poner a cero `rax` escriben `xorl %eax, %eax`, que son dos bytes, y no `xorq %rax, %rax`, que son tres. El registro se queda igual de vacío, porque una cuenta de 32 bits [borra también la mitad de arriba](w).',
        ],
      },
      {
        titulo: 'Un prefijo en medio lo estropea',
        parrafos: [
          'Si entre REX y la orden se mete otro prefijo, el procesador hace como si REX no estuviera.{intel §2.2.1, p. 2-8} El `66`, por ejemplo, pide cuentas de 16 bits. En `66 48 03 04 cf` manda la W y se suman ocho bytes. En `48 66 03 04 cf`, que solo tiene cambiados de sitio los dos primeros, se suman dos, y un `rax` que valiera 65 530 acaba en 3 en vez de en 65 539.',
        ],
      },
    ],
  },

  marca: {
    apartados: [
      {
        parrafos: [
          'Estos bits ya querían decir otra cosa. En los x86 de 32 bits, los bytes que empiezan por `0100` son [órdenes completas](codigo). Del `40` al `47` le suman 1 a cada uno de los ocho registros, y del `48` al `4f` se lo restan.{intel INC, p. 3-450, y DEC, p. 3-262} Entre unas y otras llenan los dieciséis valores.',
          'En el modo de 64 bits se les quitó ese sitio para dárselo a [REX](rex).{intel §2.2.1.2, p. 2-8} Con los cuatro primeros bits fijos quedan otros cuatro para decir cosas, y el procesador que ve un `0100` al empezar ya sabe que la orden viene detrás.',
        ],
      },
      {
        titulo: 'Dos instrucciones donde había una',
        parrafos: [
          'El mismo procesador puede ejecutar también programas de 32 bits. En uno de ellos, el `48` le resta 1 a `eax`, y `03 04 cf` le suma después cuatro bytes de la memoria. En qué modo se está lo decide el sistema operativo,{vol1 §3.1.1, p. 3-2} y mirando los bytes no hay forma de saberlo.',
        ],
      },
      {
        titulo: 'Lo que ha engordado el `i++`',
        parrafos: [
          'Sumar 1 a un registro ya no cabe en un byte. Con 32 bits son dos, `ff c0`, y con 64 son tres, `48 ff c0`. No se le quitó el sitio a algo que nadie usara, porque es la instrucción que hace avanzar la `i` en [un bucle como este](caso:el-bucle).',
        ],
      },
    ],
  },

  w: {
    apartados: [
      {
        parrafos: [
          'En un programa de 64 bits, lo normal es que las cuentas sean de 32. Las direcciones sí miden 64, pero una suma lee cuatro bytes mientras no se pida otra cosa.{vol1 §3.1.1, p. 3-2} Aquí se pide, con un 1. La suma pasa a leer ocho y en el texto le sale una `q` al nombre, `addq`. Con un 0 sería `addl`.',
          'De esa manera, quien cuenta con `int`, que en C mide 32 bits, no tiene que gastar [un byte](rex) en decirlo cada vez.',
        ],
      },
      {
        titulo: 'Un número leído a medias',
        parrafos: [
          'En la lista puede haber un 4 294 967 305, que es 2³² + 9. [Si se apaga la W](caso:sin-w) solo se leen sus cuatro primeros bytes, que valen 9, y la suma da 21 sin ningún aviso. En C pasa con `s += v[i]` cuando la lista es de `long` y `s` es un `int`. Como en `s` no van a caber más que 32 bits, el compilador ni pide los otros.',
        ],
      },
      {
        titulo: 'Los 32 bits de arriba se ponen a cero',
        parrafos: [
          'Una cuenta de 32 bits no respeta lo que hubiera en la otra mitad de `rax`. Si antes de sumar el 9 había 2³² + 12, después hay 21, y el 2³² se ha perdido.{vol1 §3.4.1.1, p. 3-13}',
          'Con las de 8 y 16 bits es al contrario, y lo demás se queda como estaba. Al sumarle 9 a un 506, que es 256 + 250, con una cuenta de un solo byte, el 250 da la vuelta y se queda en 3, y el 256 no se toca. Salen 259. Las de un byte tienen su propio [código](codigo), y la W no les hace nada.',
        ],
      },
    ],
  },

  r: {
    apartados: [
      {
        parrafos: [
          'El registro 0 y el 8 se escriben igual en [el campo de en medio](reg) del tercer byte, `000`, y lo que los distingue está aquí, dos bytes antes. R es el cuarto bit de ese número, el que vale 8. Con un 0, el destino es `rax`. Con un 1 sería `r8`, y la instrucción empezaría por `4c` sin que cambiaran los otros tres bytes.',
        ],
      },
      {
        titulo: 'Unos tienen nombre y otros número',
        parrafos: [
          'Los viejos se llaman por el oficio que tenía cada uno. La «a» de `rax` es de acumular, la «c» de `rcx`, de contar, y `rsp` lleva la pila.{vol1 §3.4.1, p. 3-12} A los ocho nuevos se les dejó el número, de `r8` a `r15`.',
          'Con un bucle dentro de otro ya suelen hacer falta. Para sumar una tabla de números, Clang guarda la dirección de cada fila en `r8` con `movq (%rdi,%rcx,8), %r8`, que son los bytes `4c 8b 04 cf`. Y a una función que recibe cinco argumentos le llega el último en `r8`,{psabi §3.2.3, p. 26} así que alguna de sus instrucciones llevará un REX aunque solo maneje `int`.',
        ],
      },
      {
        titulo: 'Cuando no hay registro que ampliar',
        parrafos: [
          'A veces los tres bits de en medio [acaban de decir la orden](reg) en vez de nombrar un registro, como en `incq %rax`. Entonces el procesador no mira la R,{intel §2.2.1.2, p. 2-8} y `48 ff c0` y `4c ff c0` le suman 1 a `rax` las dos.',
        ],
      },
    ],
  },

  x: {
    apartados: [
      {
        parrafos: [
          'X completa el número del [índice](indice), que es el registro donde está la `i`. Con un 1, `001` pasaría de ser `rcx` a ser `r9`, y el primer byte, de `48` a `4a`.',
          'Donde más se ve es en un bucle metido en otro, que tiene dos contadores. En el que suma [la tabla](r), Clang pone el de dentro en `r9`, y la suma le queda en `addq (%r8,%r9,8), %rax`. Sus bytes son `4b 03 04 c8`, y en el primero están a 1 este bit y [el B](b).',
        ],
      },
      {
        titulo: 'El 4 no puede ser índice y el 12 sí',
        parrafos: [
          'Con `100` en el índice y un 0 aquí se está diciendo que no hay ninguno.{intel tabla 2-3, p. 2-7} Ese es el número de `rsp`, de modo que la `i` puede ir en cualquiera de los dieciséis registros menos en él. El 12 acaba en los mismos tres bits, `1100`, pero lleva el 1 de la X, y eso basta para distinguirlo.{intel tabla 2-5, p. 2-10}',
        ],
      },
      {
        titulo: 'Sin índice no tiene nada que hacer',
        parrafos: [
          'El índice va en el cuarto byte. Si la instrucción [suma dos registros](caso:dos-registros), ese byte no está, y entonces da lo mismo que la X valga 0 o 1.',
        ],
      },
    ],
  },

  b: {
    apartados: [
      {
        parrafos: [
          'Este bit sirve para tres sitios, y con uno basta porque nunca hacen falta dos a la vez. Amplía [la base](base) cuando hay un cuarto byte, como aquí, y [el último campo del tercero](rm) cuando no lo hay. En las instrucciones que no llevan ninguno de esos dos bytes amplía el registro que va dentro del propio [código](codigo), como en `pushq %r12`, que es `41 54`.{intel tabla 2-4, p. 2-9}',
          '[Con un 1](caso:quince), el primer byte es `49` y el número de la base, `1111`, que son 8 + 7. La dirección deja de salir de `rdi` y sale de `r15`. Los otros tres bytes son los de antes.',
        ],
      },
      {
        titulo: 'Un byte de más para `r12` y para `r13`',
        parrafos: [
          'Leer por `rsp` [cuesta un SIB](caso:mas-largas), y leer por `rbp`, un desplazamiento, porque los números 4 y 5 están ocupados con otra cosa. El 12 y el 13 acaban en los mismos tres bits, y al mirar esas dos excepciones el procesador no se fija en el cuarto, así que les pasa lo mismo.{intel tabla 2-5, pp. 2-10 y 2-11}',
          'Una suma que lee donde apunta `r15` ocupa tres bytes, `49 03 07`. Por `r12` son cuatro, `49 03 04 24`, y por `r13` también, `49 03 45 00`.',
        ],
      },
      {
        titulo: 'Para no confundir las tres letras',
        parrafos: [
          'Los campos se llaman en inglés *reg*, *index* y *base*. La R es la primera letra de uno, la B, la primera de otro, y la X es la última del que queda.',
        ],
      },
    ],
  },

  codigo: {
    apartados: [
      {
        parrafos: [
          'Este es el byte que manda sumar. `03` quiere decir «suma y deja el resultado en un registro». El registro en el que lo deja y lo que le suma van en [el byte siguiente](modrm), que se llama ModR/M. El procesador cuenta con que venga, porque a una suma de estas siempre la sigue uno. A `c3`, que es volver de una función, no la sigue nada.',
        ],
      },
      {
        titulo: 'Nueve sumas distintas',
        parrafos: [
          'El manual da nueve códigos para `ADD`.{intel ADD, p. 3-14} Con el `01` [el resultado se queda en la memoria](caso:otra-operacion). Con el `83`, el número que se suma va escrito en la propia instrucción, y es lo que sale al compilar `x += 9`. El `05` no lleva ni ModR/M, porque su destino es siempre `rax`.',
          'Los que van del `00` al `03` son la misma suma con dos preguntas contestadas. El último bit dice si es de un byte o de más, y el de su izquierda, hacia dónde va el resultado.',
        ],
      },
      {
        titulo: 'De ocho en ocho',
        parrafos: [
          'Si a `03` se le va sumando 8 se pasa por `0b`, `13`, `1b`, `23`, `2b`, `33` y `3b`. Son la «o» bit a bit, la suma y la resta con acarreo, la «y», la resta, la «o» exclusiva y la comparación, y todas dicen los operandos de la misma manera. Por eso [para restar en vez de sumar](caso:otra-operacion) solo hay que cambiar un byte.',
        ],
      },
      {
        titulo: 'Cuando se acaban los 256',
        parrafos: [
          'Hay más instrucciones que valores caben en un byte. El `0f` no ordena nada, y avisa de que el código es el siguiente. Detrás de algunos todavía hay un tercero.{intel §2.1.2, p. 2-3}',
        ],
      },
      {
        titulo: 'Cualquier byte puede acabar aquí',
        parrafos: [
          'Un código no lleva nada que lo distinga de los demás bytes. Si el procesador [empieza a leer en el tercero](caso:un-byte-tarde), toma por orden el `04`, que es otra de las nueve sumas, y el `cf` por el número que hay que sumar.',
        ],
      },
    ],
  },

  modrm: {
    apartados: [
      {
        parrafos: [
          'Para sumar hacen falta dos números y un sitio donde dejar el resultado, y las tres cosas están en este byte. Los tres bits de en medio nombran [un registro](reg), que es a la vez un sumando y el destino. Los otros cinco, que son [mod](mod) y [r/m](rm), dicen juntos dónde está el otro sumando. Aquí quieren decir que está en la memoria, y que la dirección [la cuenta el byte que viene](sib).',
        ],
      },
      {
        titulo: 'Salen justos los 256',
        parrafos: [
          'Con cinco bits hay 32 maneras de decir dónde está el otro número. Ocho son los ocho registros, y las 24 que quedan, formas de calcular una dirección.{intel §2.1.3, p. 2-3} Cada una se puede juntar con cualquiera de los ocho valores de en medio, y 32 × 8 son 256. No queda ni un valor del byte sin usar.',
        ],
      },
      {
        titulo: 'Solo uno puede estar en la memoria',
        parrafos: [
          'El campo de en medio no sabe hablar de direcciones, y por eso ninguna suma de x86-64 lee en un sitio de la memoria y deja el resultado en otro. Al compilar `v[i] += w[i]` salen dos instrucciones. La primera trae `w[i]` a un registro, y la segunda, que lleva [el código `01`](caso:otra-operacion), se lo suma a `v[i]` y lo deja allí, sin gastar otro registro.',
        ],
      },
      {
        titulo: 'Si cada pareja tuviera su código',
        parrafos: [
          'Solo para sumar un registro con otro harían falta 8 × 8, que son 64 códigos, la cuarta parte de [los que hay](codigo), y todavía quedarían la resta, la copia y todas las direcciones. Con los operandos en un byte aparte, el mismo vale para todas.',
        ],
      },
    ],
  },

  mod: {
    apartados: [
      {
        parrafos: [
          'Lo primero que hay que saber del otro sumando es si está en un registro o en la memoria. Con `11` [está en un registro](caso:dos-registros). Los otros tres valores hablan de una dirección, y se diferencian en el número que llevan escrito detrás, que puede no estar, como aquí, ocupar un byte u ocupar cuatro.{intel tabla 2-2, p. 2-6}',
        ],
      },
      {
        titulo: 'Leer un poco más allá',
        parrafos: [
          'El número que va detrás se llama desplazamiento y se suma a la dirección. Con un 8 se lee [el elemento siguiente](caso:con-desplazamiento), el de `v[i + 1]`, sin haber tocado la `i`. Sirve también para llegar a un campo de una estructura, que está siempre a la misma distancia del principio.',
          'Lleva signo, y en un byte va de −128 a 127. Para ir más lejos hacen falta los cuatro, y la instrucción pasa de cinco bytes a ocho, así que el ensamblador pone el corto siempre que cabe.',
        ],
      },
      {
        titulo: 'La casilla que le quitaron a `rbp`',
        parrafos: [
          'Con `00` y un `101` en [el último campo](rm) tocaría leer donde apunta `rbp`, y no es eso lo que pasa. Detrás vienen cuatro bytes que se suman a la dirección de la instrucción siguiente.{intel §2.2.1.6, p. 2-11} De ese modo se llega a las variables globales, que quedan a una distancia fija del código. A quien quiera leer por `rbp` [le toca usar el `01`](caso:mas-largas) y sumar un 0.',
        ],
      },
    ],
  },

  reg: {
    apartados: [
      {
        parrafos: [
          'En ningún byte pone `rax`. Pone `000`, que es su número. El registro que lo tiene es [uno de los dos sumandos](registros) y también el sitio donde se deja el resultado, y así con nombrarlo una vez basta para las dos cosas. En la suma de [AArch64](aarch64), `add x8, x9, x8`, el destino y los dos sumandos se nombran por separado, aunque el registro se repita.',
        ],
      },
      {
        titulo: 'Los números de los registros',
        parrafos: [
          'Del 0 al 7 son `rax`, `rcx`, `rdx`, `rbx`, `rsp`, `rbp`, `rsi` y `rdi`.{intel tabla 2-2, p. 2-6} No van por orden alfabético, y al leer bytes a mano es fácil tomar el `001` por `rbx`, que es el `011`. Para nombrar a los otros ocho hace falta [la R](r).',
        ],
      },
      {
        titulo: 'De destino a origen',
        parrafos: [
          'El campo dice qué registro es, y para qué se usa lo dice [el código de operación](codigo). Con `03`, `rax` recibe la suma. [Con `01`](caso:otra-operacion) es él quien se suma a lo que hay en la memoria, y entonces conserva su 12.',
        ],
      },
      {
        titulo: 'Cuando sobra un operando',
        parrafos: [
          'Sumarle 1 a `rax` es `48 ff c0`, y restárselo, `48 ff c8`. El código es el mismo, `ff`, y lo que cambia está aquí, `000` para sumar y `001` para restar. Esas instrucciones no necesitan un segundo registro, y el hueco se aprovecha para acabar de decir la orden.{intel §2.1.3, p. 2-3}',
        ],
      },
    ],
  },

  rm: {
    apartados: [
      {
        parrafos: [
          'Estos tres bits nombran el otro registro. Cuando [el modo](mod) es `11`, el sumando está en él, y con los demás modos lo que hay en él es la dirección. Con un `111`, por ejemplo, se leería donde apunta `rdi`, y no haría falta nada más.',
          'El 4 es `rsp`, y sin embargo este `100` no habla de él. La dirección de `v[i]` sale de dos registros y una escala, que en tres bits no caben, y de los ocho valores se apartó ese para avisar de que [el resto está en el byte siguiente](sib), el SIB.{intel tabla 2-2, p. 2-6}',
        ],
      },
      {
        titulo: 'Leer de la pila sale más largo',
        parrafos: [
          'Con su número ocupado, `rsp` solo puede dar la dirección [desde el SIB](caso:mas-largas), y hay que ponerlo aunque no haya índice. Por eso `movq 8(%rsp), %rax` son cinco bytes, y la misma con `rdi`, cuatro. Y no es algo raro, porque a la pila va todo lo que a una función no le cabe en los registros.',
        ],
      },
      {
        titulo: 'Entre dos registros no hay excepción',
        parrafos: [
          'Cuando [el modo](mod) es `11` no se habla de direcciones, y `100` vuelve a ser `rsp`. `48 03 c4` se lo suma a `rax`. Si el registro es de los nuevos, el cuarto bit lo pone [B](b).',
        ],
      },
      {
        titulo: 'Lo que falta por saber después',
        parrafos: [
          'Con este campo y el modo, el procesador ya puede decir [cuántos bytes le quedan](caso:cuanto-mide), salvo en un caso. Si el modo es `00` y en el SIB la base es `101`, detrás vienen [cuatro más](base), y eso no lo sabe hasta que lo lee.',
        ],
      },
    ],
  },

  sib: {
    apartados: [
      {
        parrafos: [
          'Cada vez que un programa lee `v[i]` hay que hacer una cuenta, porque el número está donde empieza `v` más ocho bytes por cada uno de los que tiene delante. Este byte se la encarga a la misma instrucción que lee. Dice [de qué registro se parte](base), [cuál lleva la `i`](indice) y [por cuánto se multiplica](escala). Aquí, 1000 + 2 × 8 son 1016.',
          'Las letras son las de *scale*, *index* y *base*. Sin este byte, el programa tendría que copiar la `i`, multiplicarla y sumarle la base antes de poder leer, y eso en cada vuelta.',
        ],
      },
      {
        titulo: 'La cuenta sin la lectura',
        parrafos: [
          'Con [el código `8d`](caso:otra-operacion) se calcula la dirección y no se va a ella. Los compiladores lo aprovechan para multiplicar. En `leaq (%rdi,%rdi,2), %rax`, `rdi` hace de base y de índice, y `rdi` más dos veces `rdi` son tres veces `rdi`. Con un 8 en la escala sale por nueve.',
        ],
      },
      {
        titulo: 'Un ciclo más',
        parrafos: [
          'La cuenta no gasta otra instrucción, pero algo tarda. En Zen 4, traer un número de la caché más cercana son cuatro ciclos, y cinco si la dirección lleva una escala o suma tres cosas.{zen4 §2.12, p. 40}',
        ],
      },
      {
        titulo: 'Tres bytes en vez de cuatro',
        parrafos: [
          'Que haya SIB o no lo decide [el campo anterior](rm). Si la dirección está ya hecha en un registro no hay nada que calcular, y [la suma termina ahí](caso:mas-largas).',
        ],
      },
    ],
  },

  escala: {
    apartados: [
      {
        parrafos: [
          'Hay que decir «por 8», y con dos bits solo se cuenta hasta 3. Lo que se guarda entonces es cuántas veces hay que doblar. Con `00`, ninguna. Con `11`, tres, y doblar tres veces es multiplicar por ocho.{intel tabla 2-3, p. 2-7} En binario se dobla poniendo un cero detrás, así que el 2 [del índice](indice), que es `10`, acaba en `10000`, que es 16.',
        ],
      },
      {
        titulo: 'La elige el compilador',
        parrafos: [
          'Hay cuatro escalas, por 1, por 2, por 4 y por 8, que es lo que miden un `char`, un `short`, un `int` y un `long` en este ordenador. Al compilar `v[i]` se pone la del tipo de `v`. El procesador no sabe qué hay en la lista, y [con una escala que no es la suya](caso:otra-escala) lee otro número, o un trozo de dos, y no da ningún error.',
        ],
      },
      {
        titulo: 'Cuando el elemento mide otra cosa',
        parrafos: [
          'Un `struct` con tres `long` ocupa 24 bytes, y no hay escala de 24. El compilador multiplica antes la `i` por 3, con [una cuenta de dirección que no lee](sib), y el 8 lo pone aquí.',
        ],
      },
      {
        titulo: 'Contar en bytes',
        parrafos: [
          'Un bucle que le sumara 8 a `rcx` en vez de 1 no necesitaría escala, y en Zen 4 cada lectura tardaría un ciclo menos.{zen4 §2.12, p. 40} Se escribe `addq (%rdi,%rcx), %rax`, sin ningún número al final, y aquí lleva un `00`. Lo que se pierde es la `i`, que ya no está en `rcx`, y si el programa la quiere para otra cosa tiene que llevarla aparte.',
        ],
      },
    ],
  },

  indice: {
    apartados: [
      {
        parrafos: [
          'Estos bits dicen `001` en todas las vueltas del bucle. Lo que cambia es [lo que hay en `rcx`](registros), que es el registro 1 y lleva la `i`. [Con un 0](caso:el-bucle) se lee el primer número de la lista y con un 3, el cuarto, y el programa pasa por todos sin que la instrucción cambie ni en un bit.',
        ],
      },
      {
        titulo: 'Si la `i` es negativa',
        parrafos: [
          'El índice lleva signo, y con un −1 en `rcx` la dirección es 1000 − 8, que son 992. En C se escribe `v[-1]`, y si `v` apunta a la mitad de un array es el número de antes. Aquí apunta al principio, y en 992 todavía no ha empezado la lista. Es un error [de los que nadie avisa](direccion).',
        ],
      },
      {
        titulo: 'Ensanchar la `i`',
        parrafos: [
          'Un `int` tiene 32 bits, y la cuenta de la dirección se hace con 64. Al compilar una función que recibe la `i` como `int`, lo primero que sale es un `movslq`, que la ensancha y llena la parte nueva con su signo. Son tres bytes más y otra instrucción, y con una `i` de tipo `long` no hacen falta.',
        ],
      },
    ],
  },

  base: {
    apartados: [
      {
        parrafos: [
          'La dirección de la lista no está en la instrucción. Está en `rdi`, que es el registro 7, y aquí solo pone `111`. [La cuenta](sib) parte del 1000 que hay en él.',
          'Al compilar no se sabe en qué parte de la memoria va a caer la lista, y además la misma función tiene que servir para otras. En Linux, el primer argumento de una función llega en `rdi`,{psabi §3.2.3, p. 26} así que quien la llama deja ahí la dirección de la suya, y estos cuatro bytes valen para cualquiera.',
        ],
      },
      {
        titulo: 'No da igual cuál es cuál',
        parrafos: [
          'La base y el índice son dos registros que se suman, y parece que se podrían cambiar el uno por el otro. Con la escala a 1 se puede. Con un 8, `rcx` de base y `rdi` de índice darían 2 + 1000 × 8, que son 8002, y ahí no hay ninguna lista.',
        ],
      },
      {
        titulo: 'Cuando la dirección ya se sabe',
        parrafos: [
          'Una lista que está siempre en el mismo sitio no necesita registro. Con `101` aquí y [el modo](mod) `00`, detrás van cuatro bytes con su dirección, y a eso se le suma el índice.{intel tabla 2-3, p. 2-7} La instrucción pasa a medir ocho bytes, el doble.',
        ],
      },
    ],
  },

  registros: {
    apartados: [
      {
        parrafos: [
          'El 1000, el 2 y el 12 no aparecen en los bits de la instrucción. Están aquí, en los registros, que son los pocos números que el procesador tiene a mano mientras trabaja. Lo que hay en la instrucción son tres números de registro. [El 7](base) guarda la dirección de la lista, [el 1](indice), la `i`, y [el 0](reg), lo que se lleva sumado.',
        ],
      },
      {
        titulo: 'La orden se queda como está',
        parrafos: [
          'En «La máquina que guarda sus propias instrucciones» la dirección iba dentro de la orden, y para pasar de una celda a la siguiente el programa tenía que reescribirla en cada vuelta. Aquí [lo que cambia es un registro](caso:el-bucle), y al programa no hay que tocarlo.',
        ],
      },
      {
        titulo: 'Qué queda después',
        parrafos: [
          '`rdi` y `rcx` solo se leen, y acaban igual que estaban. En `rax`, el 21 se escribe encima del 12, y si el programa fuera a necesitar el 12 más tarde tendría que haberlo copiado antes.',
        ],
      },
      {
        titulo: 'Un 2 que también es una dirección',
        parrafos: [
          'Un registro no recuerda qué clase de número guarda. El 2 de `rcx` es una `i` porque esta instrucción lo multiplica y lo suma. [Con otro modo](caso:dos-registros), ese 2 es el sitio en el que hay que leer, y como ahí el programa no tiene nada, muere.',
        ],
      },
    ],
  },

  memoria: {
    apartados: [
      {
        parrafos: [
          'Un 9 de ocho bytes se guarda como `09` y siete ceros, con el byte que menos pesa delante. La lista son cuatro números así, del byte 1000 al 1031, y nada separa uno del siguiente. Que cada ocho bytes empiece otro lo sabe el programa. La memoria, no.',
        ],
      },
      {
        titulo: 'Media lectura que parece entera',
        parrafos: [
          'Como el byte que menos pesa va delante, quien lee solo los cuatro primeros de un 9 también encuentra un 9. Por eso un programa que [lee la mitad de cada número](caso:sin-w) acierta mientras todos quepan en ella, y puede pasar mucho tiempo antes de que alguien lo note. Con los bytes en el otro orden, esos cuatro serían ceros y el fallo se vería con el primer número.',
        ],
      },
      {
        titulo: 'Leer entre dos números',
        parrafos: [
          'Si se pide [desde el 1004](caso:otra-escala), llegan los cuatro últimos bytes del 5, que son ceros, y los cuatro primeros del 7. Juntos se leen como 7 × 2³², que son 30 064 771 072. x86-64 lo permite, aunque para juntarlos el procesador puede tener que ir dos veces.{vol1 §4.1.1, p. 4-2}',
        ],
      },
      {
        titulo: 'El viaje largo',
        parrafos: [
          'De los dos sumandos, el 12 ya está dentro del procesador y al 9 hay que ir a buscarlo. Es lo que más tarda de toda la instrucción, y en «El muro de memoria» se ve cuánto puede llegar a tardar.',
        ],
      },
      {
        titulo: 'También se puede escribir',
        parrafos: [
          'Con [el código `01`](caso:otra-operacion), el 21 se queda aquí encima del 9. El procesador tiene que leer los ocho bytes, sumarles lo que hay en `rax` y volver a escribirlos, y lo pide todo una sola instrucción. Al compilar lo mismo para [AArch64](aarch64) o para [RISC-V](riscv) salen tres, una para cada cosa.',
        ],
      },
    ],
  },

  direccion: {
    apartados: [
      {
        parrafos: [
          'Este 1016 no está guardado en ninguna parte. Se calcula con [lo que hay en los registros](registros), se usa para pedir los ocho bytes y se olvida, y en la vuelta siguiente se vuelve a calcular. La memoria es una fila de bytes numerados y no entiende de listas. Lo único que se le puede decir es desde qué número y cuántos.',
        ],
      },
      {
        titulo: 'Quedarse con ella',
        parrafos: [
          'Con [el código `8d`](caso:otra-operacion), lo que acaba en `rax` es el 1016 y no lo que hay en él. Es lo que sale al compilar `&v[i]`.',
        ],
      },
      {
        titulo: 'Nadie mira si está en la lista',
        parrafos: [
          'Con `i <= n` en vez de `i < n`, el bucle da [una vuelta de más](caso:el-bucle) y lee en 1032, justo detrás del último número. El procesador solo se queja cuando en esa dirección el programa no tiene memoria, como [en la 2](caso:dos-registros). Por eso un programa que se sale de una lista puede seguir un buen rato antes de morir, o no morir y dar un resultado equivocado.',
        ],
      },
      {
        titulo: 'De dónde sale en cada una',
        parrafos: [
          'x86-64 la saca de [dos registros y una escala](sib). En AArch64 [ya viene hecha](a-rn), y en RISC-V es [un registro](r-rs1) más un número pequeño escrito en la instrucción. En las tres hay un registro [que ha rellenado otra parte del programa](caso:mismo-papel) con el principio de la lista.',
        ],
      },
    ],
  },

  aarch64: {
    apartados: [
      {
        parrafos: [
          'Esta instrucción cambia dos registros. Trae a [`x9`](a-rd) los ocho bytes que hay donde apunta [`x0`](a-rn), y después le suma [un 8](a-inmediato) a `x0`, que se queda apuntando al número siguiente. [Repetida cuatro veces](caso:avanzar) recorre la lista entera, y la `i` no aparece por ningún lado.',
          'Lo que no hace es sumar lo que trae. Para eso lleva detrás otra instrucción, `add x8, x9, x8`, con otros cuatro bytes.',
        ],
      },
      {
        titulo: 'Treinta y dos bits para todo',
        parrafos: [
          'En x86-64, si algo no cabe, se añade un byte. Aquí no se puede. Van 2 bits para [el tamaño](a-tamano), 7 para [el código](a-codigo), 2 para [cargar o escribir](a-opc), 9 para el número, 2 para [el modo](a-modo) y 5 para cada registro, y suman 32 justos. Un salto más largo del puntero tiene que ir en otra instrucción.',
        ],
      },
      {
        titulo: 'Repartir sin leer',
        parrafos: [
          'Como [todas miden lo mismo](caso:cuanto-mide), un procesador que quiera leer cuatro a la vez corta dieciséis bytes en cuatro trozos y ya las tiene. Con las de x86-64 hay que mirar dentro de cada una para saber dónde acaba.',
        ],
      },
      {
        titulo: 'Al derecho y al revés',
        parrafos: [
          'Se escribe `f8408409`, con lo que más pesa a la izquierda, como cualquier número. En la memoria, los bytes van en el otro orden, `09 84 40 f8`, y el registro de destino, que en el papel queda al final, llega en el primero.',
        ],
      },
    ],
  },

  'a-tamano': {
    apartados: [
      {
        parrafos: [
          '`ldr x9`, `ldr w9`, `ldrh w9` y `ldrb w9` parecen cuatro instrucciones, y son la misma con otros dos bits delante. Con `11` [se traen ocho bytes](caso:tamanos), con `10`, cuatro, con `01`, dos, y con `00`, uno solo. Como en [la escala](escala) de x86-64, lo que se guarda es cuántas veces hay que doblar.',
        ],
      },
      {
        titulo: 'El resto del registro',
        parrafos: [
          'Un byte llena la octava parte de `x9`, y lo demás se pone a cero. De un 66 051, que en la memoria empieza por un `03`, llega un 3 limpio, sin nada de lo que hubiera antes. En x86-64, una cuenta de un byte [deja el resto como estaba](w).',
        ],
      },
      {
        titulo: 'El avance va por otro lado',
        parrafos: [
          'Estos bits no tocan lo que se le suma a `x0`. Para recorrer una lista de `int` hace falta un `10` aquí y además un 4 en [el inmediato](a-inmediato), y el compilador pone las dos cosas, `ldr w9, [x0], #4`. Si se dejara el 8, se leería un número sí y otro no.',
        ],
      },
      {
        titulo: 'Guardar apretado',
        parrafos: [
          'Un millón de edades ocupa ocho megabytes si cada una lleva ocho bytes, y uno si lleva un solo byte, que para una edad sobra. En la memoria conviene tenerlas así y ensancharlas al traerlas, porque las sumas entre estos registros son siempre de 32 o de 64 bits.',
        ],
      },
    ],
  },

  'a-codigo': {
    apartados: [
      {
        parrafos: [
          'En AArch64, el código de operación está partido. Son seis bits seguidos, `111000`, y uno suelto más a la derecha, el 21. Dicen que la instrucción va a la memoria y que lleva dentro un número de nueve bits para [mover el puntero](a-modo). Hasta que no se sabe eso, los 25 que quedan no quieren decir nada, porque en una suma están repartidos de otra forma.',
        ],
      },
      {
        titulo: 'No ocupa un byte suyo',
        parrafos: [
          'En x86-64, [el código](codigo) es un byte entero que se puede señalar con el dedo. Aquí, los siete bits caen en dos bytes distintos, mezclados con [el tamaño](a-tamano) en uno y con [el inmediato](a-inmediato) en el otro. En hexadecimal no se ve, y para leer una a mano hay que pasarla antes a bits.',
        ],
      },
      {
        titulo: 'Dos usos para los mismos nueve bits',
        parrafos: [
          'Con el bit suelto a 1, los nueve del número se leen de otra manera. Cinco nombran un segundo registro, y los otros cuatro dicen si se ensancha y si se multiplica. `f8617809` es `ldr x9, [x0, x1, lsl #3]`, que lee en `x0` más ocho veces `x1`, y eso es lo que hace [el SIB](sib).',
        ],
      },
      {
        titulo: 'Un bit más allá, otra carga',
        parrafos: [
          'Con el 26 a 1, `fc408409`, el dato va a los registros de los números con coma. Con el 24, el puntero deja de moverse y el desplazamiento pasa a tener doce bits que cuentan de 8 en 8. Lo más lejos que llega esa es `f97ffc09`, que lee 32 760 bytes más allá de `x0`.',
        ],
      },
    ],
  },

  'a-opc': {
    apartados: [
      {
        parrafos: [
          'Cargar y escribir son el mismo viaje, y aquí se elige el sentido. Con `01`, los ocho bytes vienen a `x9`. [Con `00`](caso:escribir) salen de `x9` hacia la memoria, y el registro que llamábamos [destino](a-rd) es ahora el origen. Lo demás de la instrucción no cambia, y el puntero avanza lo mismo.',
        ],
      },
      {
        titulo: 'Copiar una lista',
        parrafos: [
          'Hacen falta una de cada y dos punteros. `ldr x9, [x0], #8` trae un número, `str x9, [x1], #8` lo deja en la otra lista, y `x0` y `x1` quedan listos para el siguiente.',
        ],
      },
      {
        titulo: 'Un −1 que llega como 255',
        parrafos: [
          'Un −1 que ocupa un solo byte se guarda como `ff`. Al traerlo con `01`, el resto del registro se llena de ceros y lo que queda es un 255. Con `10` se llena copiando el signo, y queda −1. Las dos cargas se llaman `ldrb` y `ldrsb`, y el compilador pone una u otra según el dato sea `unsigned char` o `signed char`.',
          'Con ocho bytes no queda nada que llenar, y por eso `ldr x9` no tiene hermana con signo.',
        ],
      },
    ],
  },

  'a-inmediato': {
    apartados: [
      {
        parrafos: [
          'Un inmediato es un número que va escrito en la instrucción, y para usarlo no hay que leer ningún registro. Este dice cuántos bytes avanza [el puntero](a-rn). Son ocho porque es lo que ocupa cada número de la lista. En C se escribe `p++`, que parece que suma uno, y la multiplicación la hace el compilador.',
        ],
      },
      {
        titulo: 'Nueve bits con signo',
        parrafos: [
          'El −8 es `111111000`, que sin signo serían 504, y 504 − 512 da −8. Con él, la lista [se recorre desde el final](caso:hacia-atras).',
          'Se puede ir de −256 a 255, y un 256 no lo acepta ni el ensamblador. Una lista de estructuras de 256 bytes, por ejemplo, ya no se recorre con una sola instrucción por vuelta. Hay que cargar por un lado y sumarle los 256 al puntero por otro.',
        ],
      },
      {
        titulo: 'Lo que ahorra y lo que ocupa',
        parrafos: [
          'Sin él haría falta otra instrucción en cada vuelta para mover el puntero, y es lo que tiene que hacer [RISC-V](riscv). A cambio se lleva nueve de los 32 bits, más que ningún otro campo.',
        ],
      },
    ],
  },

  'a-modo': {
    apartados: [
      {
        parrafos: [
          'El 8 se puede sumar antes de leer o después, y no llega el mismo número. [Con `x0` en 1008](caso:antes-o-despues) y un `01` se lee el 7 que hay ahí, y luego el puntero pasa a 1016. Con `11` se mueve primero, y lo que llega es el 9. Al terminar, `x0` está en el mismo sitio de las dos maneras.',
          'En C son `*p++` y `*++p`. En el texto del ensamblador, `[x0], #8` y `[x0, #8]!`, con una exclamación que quiere decir que `x0` se queda cambiado.',
        ],
      },
      {
        titulo: 'Antes para guardar, después para recoger',
        parrafos: [
          'La pila necesita los dos modos. Al guardar algo, el puntero de pila baja antes de escribir, y al recogerlo sube después de haber leído. Con `str x30, [sp, #-16]!` y `ldr x30, [sp], #16`, una función guarda la dirección a la que tiene que volver y la recupera al acabar.',
        ],
      },
      {
        titulo: 'Leer más allá sin moverse',
        parrafos: [
          'Con `00` se lee en `x0` más 8, y `x0` se queda quieto. Es `ldur`, y sirve para las distancias a las que no llega [la carga de doce bits](a-codigo), que son las negativas y las que no son múltiplo de 8.',
        ],
      },
    ],
  },

  'a-rn': {
    apartados: [
      {
        parrafos: [
          'Aquí no hay ninguna cuenta que hacer. La dirección está entera en `x0`, y estos cinco bits, `00000`, solo dicen qué registro es. En x86-64 [son tres y uno más en otro byte](caso:mismo-papel), y dan para dieciséis registros. Con cinco seguidos se llega a 32.',
        ],
      },
      {
        titulo: 'No existe `x31`',
        parrafos: [
          'Un `11111` en este campo es `sp`, el puntero de pila, y en [el de destino](a-rd) es un registro que siempre vale cero. El número es el mismo, y cuál de los dos quiere decir depende de dónde esté escrito.',
        ],
      },
      {
        titulo: 'Por qué no puede ser también el destino',
        parrafos: [
          'Con `ldr x0, [x0], #8`, `x0` tendría que quedarse a la vez con el dato y con la dirección más 8. El ensamblador de LLVM no la acepta y dice que es *unpredictable*, o sea, que no hay manera de saber qué haría el procesador.',
        ],
      },
      {
        titulo: 'Al acabar la lista',
        parrafos: [
          '[Después de cuatro vueltas](caso:avanzar), `x0` vale 1032 y ya no queda en ningún sitio dónde empezaba. Si el programa quiere pasar otra vez por la lista, tiene que haberse guardado el 1000 en otro registro.',
        ],
      },
    ],
  },

  'a-rd': {
    apartados: [
      {
        parrafos: [
          '`01001` es `x9`, y ahí espera el dato hasta que otra instrucción lo sume. Que el registro sea el 9 y el número que llega también es casualidad. En [la segunda vuelta](caso:avanzar) llega un 7 y estos bits son los mismos.',
        ],
      },
      {
        titulo: 'Un registro que siempre vale cero',
        parrafos: [
          'Con `11111` el destino es `xzr`, y lo que se escribe en él se pierde. La instrucción va a la memoria, mueve el puntero y no guarda nada.',
          'Es más útil al escribir. `str xzr, [x0], #8` pone a cero un número de la lista y pasa al siguiente, sin tener que ocupar un registro con un 0. Es lo que saca Clang de un bucle que borra una lista si se le pide que ocupe lo menos posible, con `-Oz`. Con `-O2` prefiere llamar a `memset`, la función de la biblioteca de C que llena de una vez un trozo de memoria.',
        ],
      },
      {
        titulo: '`w9` es la mitad de `x9`',
        parrafos: [
          'Cuando se cargan [cuatro bytes o menos](a-tamano), en el texto pone `w9`. Es el mismo registro, y la «w» dice que solo se usan los 32 bits de abajo. Quien guarde algo en `x9` y luego cargue en `w9` se queda sin lo primero.',
        ],
      },
    ],
  },

  riscv: {
    apartados: [
      {
        parrafos: [
          'La misma orden se puede escribir de dos maneras. `00053683` ocupa cuatro bytes y `6114`, dos, y [las dos traen a `a3`](caso:corta-y-larga) los ocho bytes que hay donde apunta `a0`. La corta cabe en la mitad porque da cosas por supuestas. Los registros tienen que ser de los ocho más usados, y [lo que se le suma al puntero](r-inmediato), pequeño.{riscv §7.1, p. 156} Cuando algo no se cumple, queda la larga.',
        ],
      },
      {
        titulo: 'Lo que encoge un programa',
        parrafos: [
          'Entre la mitad y el 60 % de las instrucciones se pueden acortar, y el código queda entre un 25 y un 30 % más pequeño.{riscv cap. 7, p. 156} Las dos cifras casan, porque si la mitad de las instrucciones se queda en la mitad, se ahorra la cuarta parte.',
        ],
      },
      {
        titulo: 'Nadie tiene que pedirlas',
        parrafos: [
          'Las cortas y las largas se mezclan como se quiera, y el compilador no tiene por qué saber que existen. Como cada corta hace lo mismo que una larga, el cambio lo puede hacer el ensamblador.{riscv §7.1, p. 157}',
        ],
      },
      {
        titulo: 'Lo que ocupa una vuelta',
        parrafos: [
          'Esta trae el número, y para acabar la vuelta faltan otras tres. Avanzar el puntero y sumar son también cortas, `0521` y `9636`, y saltar al principio es de las largas, `feb51de3`. Entre todas ocupan diez bytes. En [x86-64](x86) y en [AArch64](aarch64) también salen cuatro, y ocupan doce y dieciséis.',
        ],
      },
    ],
  },

  'r-funct3': {
    apartados: [
      {
        parrafos: [
          'Estos tres bits dicen qué hay que hacer, pero no del todo. La otra parte está en [los dos bits del final](r-opcode), en la punta contraria. De los cuatro valores que esos pueden tener, uno es de las instrucciones largas, y con los otros tres y los ocho de aquí salen 3 × 8, que son 24 combinaciones para todas las cortas.',
        ],
      },
      {
        titulo: 'El primer bit da la vuelta al dato',
        parrafos: [
          'Con `011` se traen ocho bytes, y [con `111` se llevan](caso:tres-bits) a la memoria. Para cuatro son `010` y `110`. En las dos parejas cambia solo el bit de la izquierda, el que en AArch64 [va en otro campo](a-opc).',
        ],
      },
      {
        titulo: 'La pila deja sitio libre',
        parrafos: [
          'Con `10` al final, el mismo `011` trae ocho bytes de la pila. Como ahí el puntero es siempre `sp`, no hay que decir cuál es, y el sitio que sobra se le da al destino, que pasa a tener cinco bits y ya no tiene que ser uno de los ocho.{riscv §7.1.2.1, p. 159} `6682` es `ld a3, 0(sp)`.',
        ],
      },
      {
        titulo: 'De dónde sale el nombre',
        parrafos: [
          'Se llama así por *function* y por sus tres bits. Las instrucciones largas tienen además un funct7.',
        ],
      },
    ],
  },

  'r-inmediato': {
    apartados: [
      {
        parrafos: [
          'Este número es lo que se le suma [al puntero](r-rs1), y está partido en dos. Tres bits van a la izquierda de `a0` y dos a la derecha, y [el que vale 64](caso:inmediato-partido) cae en el segundo trozo, lejos del que vale 32. A quien lo lee a mano le cuesta. Al procesador, casi nada, porque llevar un bit a otro sitio es llevar un cable por otro lado.',
        ],
      },
      {
        titulo: 'Por qué no van en orden',
        parrafos: [
          'Unas instrucciones cortas llevan un número grande y otras, uno pequeño. Los bits se colocaron de manera que, en todas las que se pudiera, el que vale lo mismo esté en el mismo sitio, y así hacen falta menos piezas para elegir de dónde se coge cada uno.{riscv §7.1.1, p. 158}',
        ],
      },
      {
        titulo: 'Con cinco bits se llega a 248',
        parrafos: [
          'Se cuenta de 8 en 8,{riscv §7.1.2, p. 159} porque los números de ocho bytes suelen empezar en un múltiplo de ocho, y 31 × 8 son 248. Un 4 no se puede pedir, ni un −8, que aquí no hay signo, ni un 256. Para esos está la larga, que tiene doce bits y va de −2048 a 2047.',
        ],
      },
      {
        titulo: 'Para qué sirve cuando no es 0',
        parrafos: [
          'Un puntero a una estructura apunta a su principio, y para leer su segundo `long` hay que sumarle 8. En la instrucción corta es un solo bit, el último de los tres primeros, y [`6514` lee ahí](caso:inmediato-partido).',
        ],
      },
    ],
  },

  'r-rs1': {
    apartados: [
      {
        parrafos: [
          '`010` es un 2, y el registro es el 10. Con tres bits no se puede nombrar a los 32 que hay, y no falta [otro bit en otra parte](b), como en x86-64. Lo que se hace es empezar a contar en el 8. El 8 más 2 es `x10`, que en el ensamblador se llama `a0`.{riscv §7.1.1, tabla 33, p. 159}',
        ],
      },
      {
        titulo: 'Los ocho que caben',
        parrafos: [
          'Los registros que se pueden nombrar van de `x8` a `x15`, que son `s0`, `s1` y de `a0` a `a5`. No están ahí por suerte. Se cambió qué registro sirve para cada cosa hasta que los más usados cayeron en esos números.{riscv §7.1.1, p. 158} Entre ellos están los seis primeros argumentos de una función, que es donde llega un puntero cuando se le pasa a otra.',
        ],
      },
      {
        titulo: 'Los 24 que se quedan fuera',
        parrafos: [
          '`t0`, por ejemplo, es `x5` y no llega al 8. Si el puntero está ahí [hay que usar la de cuatro bytes](caso:corta-y-larga), en la que los registros llevan los cinco bits.',
        ],
      },
      {
        titulo: 'Ir a por ellos antes de entender',
        parrafos: [
          'En todas las cortas, los registros de los que se lee están en el mismo sitio,{riscv §7.1.1, p. 158} y el procesador puede ir a buscarlos antes de haber averiguado qué instrucción es.',
        ],
      },
    ],
  },

  'r-rd': {
    apartados: [
      {
        parrafos: [
          'El dato va al [registro](registros) 13, `a3`, y aquí pone `101`, que es 5. Se cuenta desde el 8, igual que con [el puntero](r-rs1), y 8 + 5 son 13.',
        ],
      },
      {
        titulo: 'Este sí cambia de sitio',
        parrafos: [
          'En una carga va en los bits 4 a 2, y en una resta corta, en los 9 a 7, que aquí son del puntero.{riscv tabla 32, p. 159} Se le puede mover porque no corre prisa. A los registros que se leen hay que ir a buscarlos cuanto antes, y en este no se escribe hasta que el dato ha llegado de la memoria.',
        ],
      },
      {
        titulo: 'Al escribir, es de donde sale',
        parrafos: [
          'Con [un `111` delante](caso:tres-bits) la instrucción es `sd a3, 0(a0)`, y estos tres bits dicen qué registro se lleva a la memoria. En el manual ese campo se llama entonces `rs2′`, y está en el mismo sitio.',
        ],
      },
      {
        titulo: 'Escoger bien ahorra bytes',
        parrafos: [
          'Cargar en `t0` [ocupa el doble](caso:corta-y-larga) que cargar en `a3`. Qué registro le toca a cada cosa lo decide el compilador, y si conoce las cortas deja en esos ocho lo que más se usa, y el programa encoge un poco más.{riscv §7.1, p. 157}',
        ],
      },
    ],
  },

  'r-opcode': {
    apartados: [
      {
        parrafos: [
          'Estos dos bits se escriben los últimos y llegan los primeros, porque en la memoria va delante el byte que menos pesa. Si son `11`, la instrucción mide cuatro bytes, y [con cualquier otra cosa](caso:cuanto-mide), dos.{riscv §1.5, pp. 23 y 24} El procesador ya sabe dónde empieza la siguiente, y todavía no tiene ni idea de lo que hace esta.',
        ],
      },
      {
        titulo: 'Treinta bits, o catorce',
        parrafos: [
          'Una instrucción larga tiene dos de sus 32 bits ocupados en decir `11`, y se arregla con 30. Las cortas se quedan con tres de los cuatro valores, y aun así van justas. Quitados estos dos les quedan catorce bits, y en esta carga son 3 de [funct3](r-funct3), 5 del inmediato y 3 de cada registro.',
        ],
      },
      {
        titulo: 'También dicen de qué familia es',
        parrafos: [
          'En las cuatro instrucciones de una vuelta del bucle salen los cuatro finales que puede haber. `6114` acaba en `00`, `0521`, en `01`, `9636`, en `10`, y `feb51de3`, que es el salto y mide cuatro bytes, en `11`. Con `00` van las cargas y las escrituras que usan un puntero de los ocho, como esta.',
        ],
      },
      {
        titulo: 'Los ceros no son una instrucción',
        parrafos: [
          'Dos bytes a cero podrían haber querido decir algo, y se dejaron prohibidos a propósito. Un programa que salta por error a un trozo de memoria vacío se para enseguida.{riscv §1.5, p. 23} En x86-64, `00 00` es otra suma, y el procesador la haría.',
        ],
      },
    ],
  },
};
