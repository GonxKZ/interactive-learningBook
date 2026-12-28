/**
 * Lo que se lee de cada pieza, en el orden en que se recorre la lámina: del programa a la pared y de la pared al núcleo.
 * Lo que hace el procesador sale del manual de Intel. Lo que decide el sistema es de Linux 7.0, y dice en qué archivo.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  intel: 'intel-2026-sdm-vol3a',
  intel1: 'intel-2026-sdm-vol1',
  intel2: 'intel-2025-sdm-vol2a',
  ostep: '03-libro-2023-ostep-06-cpu-mechanisms',
  ostep2: '03-libro-2023-ostep-02-intro',
  xv6: '03-libro-2018-xv6-x86-rev11',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  'nivel-3': {
    apartados: [
      {
        parrafos: [
          'Aquí corren los programas, el tuyo y todos los demás. El 3 es el permiso con el que trabaja el procesador mientras los ejecuta, y es el que menos deja hacer.',
          'La bola que brilla es lo que está haciendo ahora, y está encima de una instrucción. Cuando la acabe pasará a la siguiente. El núcleo, que es la parte del sistema que reparte el ordenador entre los programas, no se entera de ninguna de las dos. Mientras el procesador ejecuta un programa, no está ejecutando el núcleo.{ostep p. 7}',
        ],
      },
      {
        titulo: 'Dónde está apuntado por dónde va',
        parrafos: [
          'En los registros, unas pocas casillas de 8 bytes que hay dentro del propio procesador. En la fila de abajo están los que cuentan para salir de aquí y para volver. `rip` guarda la dirección de la instrucción que toca, y `rsp`, hasta dónde llega la pila, que es donde cada función deja lo suyo. `rflags` son bits sueltos que dicen sí o no. `cs` y `ss` dicen con qué permiso se usan el código y la pila. `rcx` y `r11` son dos registros corrientes.',
          'Quien le quite el procesador a este programa y quiera devolvérselo después tiene que acordarse de lo que hay ahí. A veces basta con [apuntarlo en otros dos registros](caso:pedir), y a veces se apunta [en una pila](caso:tropezar) que el programa no puede tocar.',
        ],
      },
      {
        titulo: 'Lo que desde aquí no se puede hacer',
        parrafos: [
          'El otro permiso es el 0, el del núcleo, y casi todas las instrucciones funcionan igual en los dos. Hay unas veinte que en este no se ejecutan, como la que duerme el procesador, la que cambia el mapa de la memoria o la que mueve la tabla de las puertas.{intel §6.9, págs. 6-23 y 6-24} Tampoco se puede leer la memoria del núcleo.',
        ],
      },
      {
        titulo: 'Las maneras de salir',
        parrafos: [
          'Las tarjetas son una instrucción para cada una. Con `syscall` el programa [pide algo](caso:pedir). Con `hlt` intenta [lo que no le dejan](caso:tropezar), y con `jmp`, [colarse](caso:colarse). Y `add` solo suma, pero también a una suma le puede tocar que [avise un aparato](caso:interrumpir).',
          'Hay una quinta que nadie escribe a propósito: leer una variable cuyo dato [está todavía en el disco](caso:arreglar).',
          'Lo normal es [pedir](pide).',
        ],
      },
    ],
  },

  pide: {
    apartados: [
      {
        parrafos: [
          'Un programa no puede leer el disco ni escribir en la pantalla por su cuenta. Se lo tiene que pedir al núcleo, y para eso está `syscall`. Antes de ejecutarla deja en `rax`, un registro corriente que no está dibujado, el número de lo que quiere. En Linux es 0 para leer y 1 para escribir. Los datos van en otros registros.',
          'La instrucción no lleva ninguna dirección. Quien llama a una función dice a cuál. Quien ejecuta `syscall` no puede decir en qué línea del núcleo quiere entrar, porque no hay dónde ponerlo.',
        ],
      },
      {
        titulo: 'Qué hace de una sola vez',
        parrafos: [
          '[Cuatro cosas](caso:pedir). Copia en `rcx` la dirección de la instrucción siguiente y en `r11` las banderas. Pone el [nivel](cpl) a 0. Salta a la dirección que hay en [`IA32_LSTAR`](lstar). Y apaga las banderas que diga [`IA32_FMASK`](fmask).{intel §6.8.8, págs. 6-22 y 6-23}',
          'El programa pierde lo que tuviera en `rcx` y en `r11`. Si escribes en C no lo notas, porque son dos registros que cualquier función puede estropear y el compilador no deja en ellos nada que vaya a hacer falta después de una llamada.',
        ],
      },
      {
        titulo: 'Lo que deja sin hacer',
        parrafos: [
          'No escribe en la memoria ni cambia de pila. El núcleo empieza con `rsp` apuntando todavía a la pila del programa, y ponerse otra es lo primero que hace la [entrada](entrada). Lo puedes comprobar con un programa que ponga un 0 en `rsp` y pregunte después qué número de proceso tiene: le contestan igual, porque esa pila no la ha usado nadie.',
        ],
      },
      {
        titulo: 'Cómo se pedía antes',
        parrafos: [
          'Con `int`, que busca su puerta en la [tabla](idt), igual que un fallo, y apunta cinco valores en la [pila](pila). xv6, un núcleo pequeño escrito para estudiarlo, usa la puerta 64 en su versión para x86.{xv6 cap. 3, p. 42} Linux conserva la 128 para los programas de 32 bits. `syscall` se ahorra los dos viajes a la memoria: la dirección de ida la lee en un registro y la de vuelta la deja en otro.',
        ],
      },
      {
        titulo: 'Y después',
        parrafos: [
          'Con la petición hecha, [el núcleo repone lo que tocó y vuelve](caso:volver) a la instrucción que hay detrás de `syscall`. El programa tiene lo que quería.',
          'Si lo que ha pedido tarda, como leer del disco, el núcleo no se queda esperando con él. Lo deja parado y le da el procesador a otro.{xv6 cap. 5, p. 61} Cuando el disco [avise](aparatos) de que ha acabado, le tocará volver.',
          'Hay otras maneras de acabar dentro del núcleo en las que el programa no gana nada, y la primera es [tropezar](tropieza).',
        ],
      },
    ],
  },

  tropieza: {
    apartados: [
      {
        parrafos: [
          '`hlt` duerme el procesador hasta que llegue un aviso.{intel2 «HLT», pág. 3-432} Es para cuando ningún programa tiene nada que hacer. Si la ejecuta uno, el procesador mira el [nivel](cpl-3), encuentra un 3 y [no la hace](caso:tropezar).',
          'Eso es un fallo, y un fallo también es una manera de entrar en el núcleo. Se pasa por la [puerta 13](puerta-13) y decide la rutina que haya detrás. Linux cierra el programa.',
        ],
      },
      {
        titulo: 'Qué pasaría si se la dejara ejecutar',
        parrafos: [
          'El procesador se dormiría, y con él todos los programas que lo comparten. Al poco avisaría el [reloj](aparatos) y despertaría. Pero si el programa hubiera apagado antes las interrupciones no lo despertaría ni el reloj, y habría que reiniciar.',
        ],
      },
      {
        titulo: 'Las otras de la lista',
        parrafos: [
          'Casi todas cambian algo que usan todos los programas, también los que no han hecho nada. `lidt` cambiaría [dónde está la tabla](idtr). `wrmsr` cambiaría [adónde salta `syscall`](lstar). Una copia a `cr3` cambiaría el mapa de la memoria.{intel §6.9, pág. 6-24}',
        ],
      },
      {
        titulo: 'La que no protesta',
        parrafos: [
          'Que no haya fallo no quiere decir que haya funcionado. El bit que admite las interrupciones es una bandera, y `popfq` carga las banderas todas de golpe. Ejecutada por un programa cambia las que puede, deja esa como estaba y no avisa.{intel §2.3, pág. 2-10} Quien no lo compruebe creerá que las ha apagado.',
          'Una instrucción prohibida se ve venir, porque está en una lista. Más difícil de ver es un [salto](salta) corriente a una dirección que no toca.',
        ],
      },
    ],
  },

  salta: {
    apartados: [
      {
        parrafos: [
          'El código que sabe leer archivos está cargado en esta misma memoria. ¿Y si el programa salta a él con un `jmp`, como a cualquier función suya?',
          'Se puede escribir, y compila. [Al ejecutarlo](caso:colarse), el salto cambia `rip` y nada más. El [nivel](cpl-3) sigue siendo 3. El procesador va a buscar la instrucción a esa dirección, mira de quién es esa memoria, ve que es del núcleo y no la lee. Es un fallo de los de la [puerta 14](puerta-14).',
        ],
      },
      {
        titulo: 'Qué busca quien lo intenta',
        parrafos: [
          'Una función que empieza comprobando permisos y acaba copiando datos. Si se entra por la primera línea, la comprobación hace su trabajo. Si se pudiera entrar por la última, daría igual lo bien escrita que estuviera.{ostep nota 1, p. 4}',
        ],
      },
      {
        titulo: 'Acertar no sirve de nada',
        parrafos: [
          'Linux contesta lo mismo si en esa dirección hay código suyo que si no hay nada. Lo hace para que nadie pueda ir probando direcciones hasta averiguar dónde tiene cada cosa, y está escrito en un comentario de `arch/x86/mm/fault.c`.',
        ],
      },
      {
        titulo: 'La misma puerta con otro final',
        parrafos: [
          'Por la 14 llegan también los programas que leen [un dato que está en el disco](caso:arreglar), y a esos no los cierra nadie. El núcleo los distingue por la dirección. Si es del programa, trae lo que falta. Si es del núcleo o no es de nadie, manda `SIGSEGV`.',
          'Pedir, tropezar y saltar son cosas que hace el programa. Falta lo que ocurre [fuera](aparatos).',
        ],
      },
    ],
  },

  aparatos: {
    apartados: [
      {
        parrafos: [
          'El reloj, el disco y la red trabajan por su cuenta y avisan cuando les pasa algo. En ese momento puede estar corriendo cualquiera, y puede estar [haciendo una suma](caso:interrumpir).',
          'El procesador termina la instrucción que tiene entre manos y atiende el aviso antes de empezar la siguiente.{intel §7.6, pág. 7-5} A la cuenta del programa no le falta ni le sobra nada. Cuando vuelva, seguirá por la instrucción que tocaba.',
        ],
      },
      {
        titulo: 'Cómo sabe el procesador quién avisa',
        parrafos: [
          'Entre los aparatos y él hay un circuito, el APIC, que recoge los avisos y entrega cada uno con un número del 32 al 255.{intel §7.2 y §7.3, págs. 7-1 y 7-3} El número dice [por qué puerta](puertas-de-aparatos) se entra.',
        ],
      },
      {
        titulo: 'Para qué hace falta el reloj',
        parrafos: [
          'Un programa puede quedarse dando vueltas en un bucle vacío. No pide nada y no se equivoca, así que por las otras puertas no saldría nunca. Antes de soltarlo, el núcleo programa el reloj para que avise al cabo de unos milisegundos, y con ese aviso recupera el procesador.{ostep p. 8} El Linux de las pruebas de este capítulo recibe mil por segundo.',
        ],
      },
      {
        titulo: 'Si avisa en mal momento',
        parrafos: [
          'El núcleo apaga a ratos las interrupciones, con una bandera que se llama `IF`. [El aviso se queda esperando](caso:esperar) y entra en cuanto se vuelven a encender.',
          'Lo que espera es un bit, uno por cada número. Si el reloj avisa tres veces mientras están apagadas, al encenderlas entra una sola.{intel §13.8.4, pág. 13-31} Por eso la rutina del reloj no puede fiarse de contar avisos para saber la hora.',
          'Pida, falle o lo interrumpan, el programa acaba en la misma pared. Lo que ocurre ahí lo deciden [cuatro registros](registros).',
        ],
      },
    ],
  },

  registros: {
    apartados: [
      {
        parrafos: [
          'La franja que hay al pie de la pared es del procesador. Ahí tiene apuntado con qué permiso está trabajando y por dónde se entra en el núcleo. La tarjeta pequeña de al lado del nivel es la instrucción que tiene entre manos.',
        ],
      },
      {
        titulo: 'Cuáles mira cada vez',
        parrafos: [
          '[Con `syscall`](caso:pedir), los dos de en medio. Salta a donde dice [`IA32_LSTAR`](lstar) y apaga lo que dice [`IA32_FMASK`](fmask). [Con un fallo](caso:tropezar) o [con un aviso](caso:interrumpir) lee [`IDTR`](idtr), que le dice dónde está la tabla. El [nivel](cpl) lo mira siempre.',
        ],
      },
      {
        titulo: 'Quién los escribe',
        parrafos: [
          'El núcleo, [antes de que haya ningún programa](caso:preparar). Las instrucciones que los cambian, `wrmsr` y `lidt`, están entre las que el nivel 3 no puede ejecutar.{intel §6.9, pág. 6-24}',
          'Un ordenador con ocho procesadores tiene ocho juegos de estos registros, uno en cada uno,{intel §11.7.1, pág. 11-29} y el núcleo los rellena ocho veces.',
        ],
      },
      {
        titulo: 'Qué haría un programa con ellos',
        parrafos: [
          'Pondría en `IA32_LSTAR` la dirección de una función suya y ejecutaría `syscall`. El procesador subiría al nivel 0 y saltaría a esa función, como dice el registro. Desde ella se puede hacer cualquier cosa con el ordenador.{ostep p. 6}',
          'El primero, el de más a la izquierda, es [el nivel](cpl).',
        ],
      },
    ],
  },

  cpl: {
    apartados: [
      {
        parrafos: [
          'Dos bits, los dos más bajos del registro `cs`.{intel §6.5, pág. 6-7} Con dos bits se puede contar hasta cuatro: 00, 01, 10 y 11. Linux usa el primero para él y el último para los programas.',
          'El procesador los mira antes de cada instrucción prohibida y en cada acceso a la memoria. Según lo que haya, la instrucción se ejecuta o [hay un fallo](caso:tropezar).',
        ],
      },
      {
        titulo: 'Cómo suben y cómo bajan',
        parrafos: [
          'Al [0](cpl-0) se pasa con [`syscall`](caso:pedir) o al cruzar [una puerta](caso:interrumpir), y siempre a la vez que se salta a una dirección que escribió el núcleo. Al [3](cpl-3) se vuelve con [`sysret`](caso:volver) si era una petición y con [`iret`](caso:arreglar) si era un fallo o un aviso.',
          'Si el aviso llega cuando el núcleo ya estaba dentro, [el 0 se queda como estaba](caso:esperar).',
        ],
      },
      {
        titulo: 'Si un programa lo intenta',
        parrafos: [
          'Leerlos puede. Copia `cs`, se queda con los dos últimos bits y le sale 3. Cambiarlos, solo para quedarse con menos permiso. Lo haría `lretq`, que al volver de una función carga un `cs` nuevo, y el procesador no deja que el nuevo tenga más que el de ahora.{intel §6.8.6, pág. 6-20} Desde el 3, que es el que menos tiene, eso es no poder cambiarlos.',
        ],
      },
      {
        titulo: 'El administrador también está en el 3',
        parrafos: [
          'Es fácil pensar que los programas del administrador corren en el nivel 0. Corren en el 3, como todos, y `hlt` tampoco les funciona. La diferencia está en lo que les contesta el núcleo cuando piden algo, porque él sí mira quién lo pide. El procesador no sabe qué es un usuario.',
          'Con esos dos bits se sabe qué se puede hacer. Falta saber adónde se salta, y con `syscall` lo dice [el registro de al lado](lstar).',
        ],
      },
    ],
  },

  lstar: {
    apartados: [
      {
        parrafos: [
          'La dirección de la primera instrucción de la [entrada](entrada), en 64 bits. `syscall` [salta ahí](caso:pedir) sin preguntar nada más.{intel §6.8.8, pág. 6-22}',
        ],
      },
      {
        titulo: 'Una sola para todas las peticiones',
        parrafos: [
          'Leer un archivo y preguntar la hora entran por el mismo sitio. En Linux hay casi cuatrocientas peticiones distintas, y lo que las diferencia es el número que el programa ha dejado en `rax`. El que reparte es el código de la entrada.',
        ],
      },
      {
        titulo: 'Por qué no está en la tabla, como las demás',
        parrafos: [
          'La [tabla](idt) está en la memoria, y habría que ir a leerla en cada petición. Un registro está dentro del procesador, y una sola dirección cabe en él. Se nota en los programas que no paran de pedir, como el de este capítulo que lee cien mil veces seguidas.',
        ],
      },
      {
        titulo: 'Si estuviera mal escrita',
        parrafos: [
          '`syscall` saltaría igual, con todos los permisos. El procesador no comprueba que allí esté el núcleo.',
          'Por eso se escribe [en el arranque](caso:preparar), cuando todavía no hay nadie que pueda usarla. Hasta ese momento `syscall` está apagada, y hay que encenderla con un bit de otro registro.{intel tabla 2-1, pág. 2-9} En Linux 7.0 la línea que pone la dirección es `wrmsrq(MSR_LSTAR, (unsigned long)entry_SYSCALL_64)`, en `arch/x86/kernel/cpu/common.c`.',
          'La misma función escribe también el otro registro, el que dice [en qué estado se llega](fmask).',
        ],
      },
    ],
  },

  fmask: {
    apartados: [
      {
        parrafos: [
          'Las banderas son los bits de `rflags`. Uno dice si la última resta ha dado cero, otro si se admiten interrupciones, otro hacia qué lado van las copias. El programa llega con las suyas, y este registro lleva marcadas las que hay que apagar al entrar.',
        ],
      },
      {
        titulo: 'La cuenta',
        parrafos: [
          'Donde hay una marca queda un 0, y lo demás no se toca. En el dibujo hay ocho banderas, con marcas en la segunda, la cuarta y la séptima. Si el programa entra con todas encendidas, 1111 1111, [el núcleo empieza](caso:pedir) con 1010 1101.{intel §6.8.8, pág. 6-22}',
        ],
      },
      {
        titulo: 'Por qué hay que apagar la de las interrupciones',
        parrafos: [
          'Es la que en el dibujo lleva escrito `IF`. En las primeras instrucciones del núcleo, `rsp` todavía tiene lo que puso el programa, que puede ser cualquier cosa. Si en ese momento entrara un aviso, el procesador apuntaría cinco valores en la dirección que diga `rsp`, y lo haría con el permiso del núcleo. El programa habría conseguido que escribieran por él donde quisiera.',
          'Con `IF` apagada, [el aviso espera](caso:esperar) a que el núcleo tenga su [pila](pila). Solo hay uno que entra de todas formas, y ese trae [una aparte](ist).',
        ],
      },
      {
        titulo: 'Las demás',
        parrafos: [
          'Linux marca catorce, casi todas las que hay. Una es `DF`, que hace que las copias de memoria vayan hacia atrás.{intel1 §3.4.3.2, pág. 3-17} Si un programa la dejara encendida y nadie la apagara, el núcleo copiaría sus datos encima de lo que hubiera justo antes.',
          'Al volver, `sysret` [saca las banderas de `r11`](caso:volver) y el programa encuentra las suyas como las dejó.',
          'Quien entra con un fallo o un aviso no usa este registro ni el anterior. Va a la tabla, y la encuentra con [`IDTR`](idtr).',
        ],
      },
    ],
  },

  idtr: {
    apartados: [
      {
        parrafos: [
          'Dos datos: en qué dirección empieza la [tabla de vectores](idt) y cuánto mide.{intel §7.10, pág. 7-10} Los escribe el [arranque](caso:preparar) y el procesador los lee en cada fallo y en cada aviso.',
        ],
      },
      {
        titulo: 'Cómo se encuentra una puerta',
        parrafos: [
          'Cada una ocupa 16 bytes. Si la tabla empezara en la dirección 4096, la puerta 14 estaría en 4096 + 14 × 16 = 4320. Todo esto lo hace el procesador sin ejecutar ninguna instrucción. En ese momento no hay a quién pedírselo, porque el programa que estaba corriendo acaba de fallar.',
        ],
      },
      {
        titulo: 'Para qué quiere saber cuánto mide',
        parrafos: [
          'Para no leer más allá del final. Una tabla con 256 puertas ocupa 4096 bytes. Si el número que llega cae fuera, hay otro fallo, el de la [puerta 13](puerta-13).{intel §7.10, pág. 7-10}',
          '¿Y si la tabla no mide nada? Entonces la 13 también cae fuera, y la 8, que es la del fallo doble, también. [El procesador se para](caso:sin-tabla) y la placa lo reinicia. Linux lo hace a propósito para reiniciar el ordenador cuando las demás maneras no le han funcionado. Está al final de `native_machine_emergency_restart`, en `arch/x86/kernel/reboot.c`.',
        ],
      },
      {
        titulo: 'Quién la puede cambiar',
        parrafos: [
          '`lidt`, que exige el nivel 0. Si pudiera ejecutarla un programa, pondría una tabla suya y esperaría al siguiente aviso del reloj: el procesador entraría en el nivel 0 por la puerta que él hubiera escrito.',
          'Con esto ya se ha leído la franja entera. Arriba, detrás de la pared, está [lo que hay al otro lado](nivel-0).',
        ],
      },
    ],
  },

  'nivel-0': {
    apartados: [
      {
        parrafos: [
          'Donde corre el núcleo. Aquí funcionan todas las instrucciones y se llega a toda la memoria. El aro de oro que lleva la bola al cruzar es ese permiso.',
        ],
      },
      {
        titulo: 'El núcleo no tiene un procesador para él',
        parrafos: [
          'Nada de lo que hay aquí se mueve solo. El código del núcleo corre cuando alguien cruza la pared, y corre en el mismo procesador que un momento antes estaba con el programa. Mientras tanto el programa espera, y cuando el núcleo acaba [se lo devuelve](caso:volver) y el que se para es él.',
        ],
      },
      {
        titulo: 'Qué hay encima',
        parrafos: [
          'A la izquierda, la [entrada](entrada) de las peticiones y el [arranque](arranque), que lo dejó todo puesto. En medio, las [rutinas](rutinas), una por cada motivo. A su lado hay [una puerta](puerta) de la tabla, abierta para verla por dentro. Y a la derecha, la [pila](pila).',
        ],
      },
      {
        titulo: 'Si el que se equivoca es él',
        parrafos: [
          'En el nivel 3, un fallo lo paga el programa y los demás siguen. Aquí no hay a quién cerrar. Una función del núcleo que se llame a sí misma sin parar [acaba con su pila](caso:sin-sitio) y con ella se para el ordenador.',
          'Por eso hay quien quiere meter en este nivel lo menos posible y sacar fuera hasta los archivos. De lo que no se puede sacar, lo primero que corrió fue el código que [puso las puertas](arranque).',
        ],
      },
    ],
  },

  arranque: {
    apartados: [
      {
        parrafos: [
          'Todo lo de antes da por hecho que los registros están escritos y la tabla llena. Lo hace este código, y puede porque llega el primero: el ordenador se enciende con todos los permisos y sin ningún programa.{ostep p. 4}',
        ],
      },
      {
        titulo: 'En qué orden',
        parrafos: [
          '[Primero rellena la tabla](caso:preparar), después apunta en `IDTR` dónde está y luego escribe la dirección a la que saltará `syscall`. Si un aparato avisara antes de que la tabla estuviera puesta, no habría adónde ir. Por eso el procesador se enciende con las interrupciones apagadas{intel tabla 12-1, pág. 12-2} y es el núcleo quien las enciende cuando está preparado.',
        ],
      },
      {
        titulo: 'Cómo suelta al primer programa',
        parrafos: [
          'Las instrucciones que bajan al nivel 3 están hechas para volver, y este programa no ha estado nunca allí. El núcleo prepara una vuelta falsa. Escribe en su pila los cinco valores que habría si el programa se hubiera interrumpido justo antes de su primera instrucción, y vuelve.{ostep fig. 6.2, p. 5} Todos los programas empiezan así.',
        ],
      },
      {
        titulo: 'Después no se toca',
        parrafos: [
          'Linux marca la tabla como de solo lectura en cuanto la termina, también para él (`arch/x86/kernel/idt.c`). Si más tarde un error del núcleo escribe donde no debe, por lo menos no será aquí.',
          'Este código no vuelve a correr hasta el siguiente encendido, o hasta que alguien [reinicie el ordenador por las bravas](caso:sin-tabla). Lo que queda de él es [la tabla](idt).',
        ],
      },
    ],
  },

  idt: {
    apartados: [
      {
        parrafos: [
          'Una lista en la memoria con 256 puertas, una por motivo. En el dibujo están en ocho filas de 32 para que quepan. En la memoria van seguidas.',
          'El motivo es un número, y el número es el sitio. Un fallo de página es el 14, así que su puerta es la 14, contando desde 0. El procesador no tiene que buscarla.',
        ],
      },
      {
        titulo: 'Quién dice el número',
        parrafos: [
          'Si es un fallo, el procesador, que tiene los suyos numerados del 0 al 31. Si es un aviso, el circuito que recoge los de los [aparatos](aparatos). Y también lo puede decir un programa, con la instrucción `int`. En ese caso [se mira antes si le dejan](caso:llamar-con-int).',
        ],
      },
      {
        titulo: 'Se repite o se sigue',
        parrafos: [
          'Los motivos son de tres clases, según qué dirección se apunta para volver. Con un fallo (*fault*) se apunta la de la propia instrucción, y así [se puede repetir](caso:arreglar) cuando esté arreglado. Con una trampa (*trap*) se apunta la de la siguiente. Es lo que hace `int3`, con la que los depuradores paran un programa. Con los terceros (*abort*) no se garantiza que se pueda volver.{intel §7.5 y §7.6, pág. 7-5}',
        ],
      },
      {
        titulo: 'Puede tener menos',
        parrafos: [
          '256 es el máximo, porque el número ocupa un byte. Las puertas que no se usan se dejan con un bit que dice que ahí no hay nada, y el que llegue a una provoca otro fallo.{intel §7.10, pág. 7-10} Con [ninguna](caso:sin-tabla) no se puede atender ni el primero.',
        ],
      },
      {
        titulo: 'Cuando podía escribir en ella cualquiera',
        parrafos: [
          'Los primeros PC no tenían niveles, y la tabla empezaba en la dirección 0 de la memoria.{intel §12.7.1, pág. 12-8} DOS dejaba que un programa escribiera donde quisiera.{ostep2 p. 15} Podía cambiar la puerta del reloj y poner en ella la dirección de una función suya, y desde entonces la función corría con cada aviso, también cuando ya estaba funcionando otro programa.',
          'Lo mismo podía pasar sin querer, con un puntero mal calculado. Todo seguía bien hasta el primer aviso que pasara por esa puerta, y entonces el procesador saltaba adonde dijeran esos bytes. Ahora la tabla está en la memoria del núcleo, y un programa [no llega](caso:colarse) ni a leerla.',
        ],
      },
      {
        titulo: 'La puerta que falta',
        parrafos: [
          'La de `syscall` no está aquí. Es el arco grande de la izquierda, y detrás tiene [su propio código](entrada).',
        ],
      },
    ],
  },

  entrada: {
    apartados: [
      {
        parrafos: [
          'Las primeras líneas del núcleo que se ejecutan en una petición. `syscall` trae aquí al procesador en el nivel 0, con las interrupciones apagadas y con la pila del programa todavía puesta.',
        ],
      },
      {
        titulo: 'Lo primero es ponerse la pila',
        parrafos: [
          'Guarda el `rsp` del programa, [carga el suyo](caso:pedir) y apunta en su pila lo que habrá que devolver: la dirección que está en `rcx`, las banderas de `r11` y los demás registros. Hasta aquí es ensamblador, porque una función en C necesita una pila desde su primera línea. En Linux está en `arch/x86/entry/entry_64.S`.',
          'Con eso hecho, un aviso ya no hace daño. [Se vuelven a encender las interrupciones](caso:esperar) y los que estaban esperando pasan.',
        ],
      },
      {
        titulo: 'Después mira qué le piden',
        parrafos: [
          'El número está en `rax`. Si no es el de ninguna petición, contesta con un error y no llama a nadie. Prueba con el 9999: Linux devuelve el 38, «función no implementada».',
          'Con las direcciones hace lo mismo. Un programa puede pedir que le copien un archivo en una dirección del núcleo, y entonces la escritura la haría el núcleo, que tiene permiso. Por eso lo mira antes, y contesta con el error 14, «dirección incorrecta».',
        ],
      },
      {
        titulo: 'La vuelta',
        parrafos: [
          '[Repone la pila del programa y ejecuta `sysret`](caso:volver). Si entre medias ha cambiado algo, por ejemplo porque hay una señal que entregar, lo de los registros ya no vale. Entonces Linux vuelve con `iret`, que tarda más y lo saca todo de la pila.',
        ],
      },
      {
        titulo: 'Por qué solo hay una',
        parrafos: [
          'Todas las peticiones pasan por estas líneas, y ninguna puede empezar por la [mitad](caso:colarse). La comprobación se escribe una vez y vale para todas.',
          'Para lo que no es una petición hay que mirar a la derecha, donde están [las rutinas](rutinas).',
        ],
      },
    ],
  },

  rutinas: {
    apartados: [
      {
        parrafos: [
          'Las funciones del núcleo a las que llevan las puertas de la tabla, una por motivo. En el dibujo hay cuatro.',
          'El procesador no le dice a la rutina por qué puerta ha entrado. No hace falta, porque cada puerta lleva a una dirección distinta.{xv6 cap. 3, p. 42}',
        ],
      },
      {
        titulo: 'Cómo acaba cada una',
        parrafos: [
          'La de protección [cierra el programa](caso:tropezar). La de las páginas mira la dirección que ha fallado, y con eso [trae lo que falta](caso:arreglar) o [lo cierra también](caso:colarse). La del reloj [hace sus cuentas](caso:interrumpir) y decide si sigue el mismo programa o le toca a otro.',
          'La del fallo doble [escribe lo que sabe y para la máquina](caso:sin-sitio). Cuando se llega a ella ha fallado hasta la manera de atender los fallos.',
        ],
      },
      {
        titulo: 'Lo que tienen que dejar como estaba',
        parrafos: [
          'El procesador apunta cinco valores en la [pila](pila). Los demás registros siguen teniendo lo que puso el programa, y la rutina los guarda antes de usarlos. Si se olvidara de uno, el programa seguiría con un número cambiado en mitad de una cuenta, y nadie sabría de dónde ha salido.',
        ],
      },
      {
        titulo: 'La salida',
        parrafos: [
          'Las que vuelven lo hacen con `iret`, que saca los cinco valores. Con ellos vuelven la dirección, las banderas y la pila, y también el nivel, porque va dentro de `cs`. Si lo interrumpido era el núcleo, [ese nivel es 0](caso:esperar) y sigue el núcleo.',
          'El código de error no lo saca. La rutina de un fallo que lo traiga tiene que quitarlo antes.{intel §7.13, pág. 7-20}',
          'De dónde los saca se ve a la derecha, en [la pila](pila).',
        ],
      },
    ],
  },

  pila: {
    apartados: [
      {
        parrafos: [
          'Para volver hay que saber adónde. El procesador lo apunta aquí antes de darle paso a la rutina.',
          'Son cinco valores de 8 bytes, y los pone en este orden: `ss`, `rsp`, `rflags`, `cs` y `rip`.{intel §7.14.2 y fig. 7-9, págs. 7-21 y 7-23} En total, 40 bytes. [Con algunos fallos](caso:tropezar) pone encima un código de error, y son 48. [Un aparato](caso:interrumpir) no lo trae.',
        ],
      },
      {
        titulo: 'Por qué no usa la del programa',
        parrafos: [
          'Porque `rsp` es un registro como otro cualquiera y el programa puede poner en él lo que quiera. Escribe uno que ponga un 0 en `rsp` y ejecute `hlt`. El núcleo lo cierra y el ordenador sigue. Si el procesador hubiera querido apuntar los cinco valores en esa pila, habría fallado otra vez, y luego otra, y a la tercera se para el ordenador.',
          'La dirección de la buena está en una estructura que rellena el núcleo, el TSS. El procesador la lee de ahí cuando pasa del nivel 3 al 0.{intel §7.14.4, pág. 7-22}',
        ],
      },
      {
        titulo: 'Cada programa tiene la suya',
        parrafos: [
          'Se ve una porque en el dibujo hay un programa. El núcleo guarda una de estas para cada uno, y está vacía mientras el programa corre.{xv6 cap. 1, p. 21}',
          'Hacen falta porque el núcleo puede entrar con uno y salir con otro. [Avisa el reloj](caso:interrumpir), los cinco valores del que estaba corriendo se apuntan en la suya, y la rutina decide que le toca a otro. Entonces cambia `rsp` para que apunte a la pila del segundo, donde están los cinco que se apuntaron cuando lo pararon a él, y ejecuta `iret`.{ostep fig. 6.3, pp. 10 y 11} Los del primero se quedan donde estaban, y con ellos seguirá por la misma instrucción cuando le vuelva a tocar.',
        ],
      },
      {
        titulo: 'Con el núcleo ya dentro',
        parrafos: [
          'Entonces no se cambia de pila. Los cinco valores [van encima de lo que hubiera](caso:esperar), y al sacarlos el núcleo sigue con lo que tenía a medias.',
        ],
      },
      {
        titulo: 'Cuando se llena',
        parrafos: [
          'La de Linux mide 16 KiB. Si cada función que llama a otra gasta 128 bytes, con 128 llamadas una dentro de otra se acaba, porque 128 × 128 son 16 384.',
          'Lo malo de quedarse sin pila es que [tampoco cabe el fallo que lo avisa](caso:sin-sitio). Para eso hay [otra aparte](ist), que en el dibujo está al lado.',
        ],
      },
      {
        titulo: 'Con una petición',
        parrafos: [
          '`syscall` no escribe aquí. La pila la estrena [la entrada](entrada) cuando se la pone ella, y apunta los mismos cinco valores para que se pueda volver de las dos maneras.',
        ],
      },
    ],
  },

  'cpl-3': {
    apartados: [
      {
        parrafos: [
          'Dos unos. Es lo que hay casi todo el tiempo: el procesador está con un programa.',
          'Mientras esté, [`hlt`](caso:tropezar) y las demás de su lista no se ejecutan, y la memoria del núcleo [no se puede usar](caso:colarse) ni para leer ni para saltar a ella. Con cualquier otro número sí se podría: en lo que toca a la memoria, el procesador separa el 3 de los otros tres y no distingue más.{intel §5.6.1, pág. 5-33} De ahí que el 1 y el 2 se usen tan poco.',
        ],
      },
      {
        titulo: 'Quién lo pone',
        parrafos: [
          'El núcleo, al soltar el procesador. [`sysret`](caso:volver) pone siempre un 3, porque solo sirve para volver a un programa. `iret` pone el que hubiera apuntado en la [pila](pila), que será [un 3](caso:arreglar) o [un 0](caso:esperar) según a quién se interrumpió.',
        ],
      },
      {
        titulo: 'Bajar es fácil',
        parrafos: [
          'Quien está en el 0 puede dejarlo cuando quiera. Para volver a subir hay que pasar por una de las puertas, y todas llevan a código del núcleo.',
        ],
      },
    ],
  },

  'cpl-0': {
    apartados: [
      {
        parrafos: [
          'Dos ceros. Lo que se está ejecutando es del núcleo.',
          'Lo ponen [`syscall`](caso:pedir), [un fallo](caso:tropezar) y [un aviso](caso:interrumpir), y los tres saltan en ese mismo momento a una dirección que escribió el núcleo.{intel §6.8.8 y §7.12.1, págs. 6-22 y 7-13}',
        ],
      },
      {
        titulo: 'Por qué a la vez',
        parrafos: [
          'Imagina que fueran dos instrucciones, una para subir y otra para saltar. Un programa ejecutaría la primera y pondría detrás, en vez del salto, lo que quisiera. Durante esa instrucción el procesador estaría en el nivel 0 obedeciendo al programa.',
        ],
      },
      {
        titulo: 'Si ya estaba',
        parrafos: [
          'El núcleo también recibe avisos, y también falla. Entonces el 0 [no cambia](caso:esperar), y la [pila](pila) tampoco, salvo que la puerta [pida otra](ist).',
          'Hay fallos suyos que no son ningún error. Un programa pide que le copien un archivo en una variable suya, y puede que la memoria de esa variable [todavía no esté puesta](puerta-14). Quien tropieza al escribir es el núcleo. Entra por la 14, igual que habría entrado el programa, la rutina pone lo que falta y la copia sigue por donde iba.',
        ],
      },
      {
        titulo: 'Lo que se prohíbe él mismo',
        parrafos: [
          'El núcleo puede encender dos bits, SMEP y SMAP, y el procesador se negará a ejecutar la memoria de los programas desde el nivel 0, y a leerla si no se le avisa antes.{intel §2.5, pág. 2-19} Parece una manía. Sirve para cuando alguien consigue engañar al núcleo y hacer que salte a una función del programa: el salto falla, en vez de correr con todos los permisos.',
        ],
      },
    ],
  },

  'puerta-13': {
    apartados: [
      {
        parrafos: [
          'La de protección general.{intel tabla 7-1, pág. 7-2} Hay muchas reglas que se pueden romper y solo unas pocas tienen un número para ellas solas. Las otras acaban aquí: [ejecutar `hlt`](caso:tropezar) en el nivel 3, [llamar a una puerta](caso:llamar-con-int) sin permiso, usar una dirección con una forma imposible.',
        ],
      },
      {
        titulo: 'El código de error',
        parrafos: [
          'Casi siempre es 0. Si el problema está en una puerta de la tabla, dice en cuál, con su número por 8 y más 2.{intel §7.13, págs. 7-19 y 7-20} Al llamar a la 14, 14 × 8 + 2 = 114. Con la 40 sale 322.',
        ],
      },
      {
        titulo: 'Lo que le llega al programa',
        parrafos: [
          'Linux manda `SIGSEGV`, la misma señal que por una dirección mala. De ahí que un `hlt` acabe en «violación de segmento», un mensaje que hace buscar un puntero roto donde no lo hay. La señal lleva un hueco para la dirección culpable, y en este caso va vacío.',
        ],
      },
      {
        titulo: 'Si tampoco se puede entrar por ella',
        parrafos: [
          'Un fallo mientras se entrega otro es un fallo doble, y tiene su puerta, [la 8](puerta). Es lo que pasa [cuando la tabla no mide nada](caso:sin-tabla).',
        ],
      },
    ],
  },

  'puerta-14': {
    apartados: [
      {
        parrafos: [
          'La de los fallos de página.{intel tabla 7-1, pág. 7-2} Se abre cuando el procesador no puede usar una dirección. A lo mejor no hay nada en ella, o lo hay y es de otro nivel, o el programa quería escribir donde solo se puede leer.',
        ],
      },
      {
        titulo: 'Qué le cuenta a la rutina',
        parrafos: [
          'La dirección, que el procesador deja en el registro `cr2`. Y un código de error en el que cada bit contesta a una pregunta: 1 si la página estaba, 2 si se iba a escribir, 4 si venía del nivel 3 y 16 si se iba a ejecutar.{intel «Event 14», págs. 7-47 y 7-48}',
          'Leer [una variable que está en el disco](caso:arreglar) da 4. A un programa que [salta al núcleo](caso:colarse), Linux le enseña un 21, que es 16 + 4 + 1.',
        ],
      },
      {
        titulo: 'Los dos finales',
        parrafos: [
          'La rutina busca la dirección en la lista de lo que ese programa tiene pedido. Si está, trae la página y la instrucción se repite. Si no está, manda `SIGSEGV`.',
          'Es casi el único fallo que tienen los programas que están bien. Al arrancar provocan decenas sin saberlo, porque Linux no trae cada página hasta que alguien la toca.',
        ],
      },
      {
        titulo: 'Llamarla sin que haya fallado nada',
        parrafos: [
          'Con `int 14` se puede intentar. [No se abre](caso:llamar-con-int), y el motivo está escrito en [la propia puerta](dpl).',
        ],
      },
    ],
  },

  'puertas-de-aparatos': {
    apartados: [
      {
        parrafos: [
          'Las que van de la 32 a la 255, que son 224. Las 32 anteriores se las reserva Intel para los fallos,{intel §7.2, pág. 7-1} y el núcleo reparte estas como quiere. xv6 pone los avisos de la 32 a la 63 y deja la 64 para las peticiones.{xv6 cap. 3, p. 42}',
        ],
      },
      {
        titulo: 'El número también decide quién pasa antes',
        parrafos: [
          'Si hay dos avisos esperando, entra primero el más alto.{intel §13.8.3, pág. 13-29} Linux le da al reloj el 236, por encima de todos los que reparte entre los discos y las redes. En el dibujo está en un sitio cualquiera, donde se ve bien.',
        ],
      },
      {
        titulo: 'Cuándo se abren',
        parrafos: [
          '[En cuanto llega el aviso](caso:interrumpir), si [la bandera `IF`](fmask) está encendida. Si no, [cuando se encienda](caso:esperar). Al pasar, el procesador la apaga, para que otro aviso no interrumpa al que se está atendiendo. Eso también lo dice la puerta, y las hay que no la apagan.{intel §7.12.1.3, pág. 7-18}',
        ],
      },
      {
        titulo: 'Las que no tienen aparato',
        parrafos: [
          'Linux pone en ellas una rutina que apunta que ha llegado un aviso que nadie esperaba, y sigue. Es mejor que dejarlas vacías, porque entonces el aviso perdido se convertiría en un fallo del núcleo.',
        ],
      },
    ],
  },

  puerta: {
    apartados: [
      {
        parrafos: [
          'Dieciséis bytes de la tabla. En el panel grande se ve una por dentro, con sus cuatro filas de 4 bytes. Es la 14, o la que se esté usando en cada caso.',
          'El que llama a una puerta dice su número. Todo lo demás está escrito en ella, y lo escribió el núcleo.',
        ],
      },
      {
        titulo: 'Qué hay escrito',
        parrafos: [
          'La [dirección](destino) de la rutina, repartida en tres trozos. El selector, que es lo que se pondrá en `cs`: de ahí sale que se pase al nivel 0. [Quién puede llamarla](dpl) con `int`. Y [en qué pila](ist) se empieza.{intel fig. 7-8, pág. 7-21}',
          'Junto a esos dos últimos hay un bit que dice si la puerta está puesta y otro que dice si se apagan las interrupciones al pasar.',
        ],
      },
      {
        titulo: 'La número 8',
        parrafos: [
          'Es para el fallo doble: al querer entregar un fallo ha ocurrido otro. [Cuando se llena la pila del núcleo](caso:sin-sitio) es la que permite enterarse de qué ha pasado.',
          'Y si falla la entrega del fallo doble, no hay otra detrás. [El procesador se para](caso:sin-tabla) y se queda así hasta que lo reinicien.{intel tabla 7-5, pág. 7-36}',
        ],
      },
      {
        titulo: 'Cerrada para algunos',
        parrafos: [
          'Una puerta puede estar puesta y aun así [no abrirse](caso:llamar-con-int) a quien la llama desde un programa.',
        ],
      },
    ],
  },

  destino: {
    apartados: [
      {
        parrafos: [
          'Dónde empieza la [rutina](rutinas). Es lo que quien llama no puede elegir.',
          'Son 64 bits y están en tres trozos. [El procesador los junta](caso:colarse) antes de saltar. Si la rutina empieza en `ffffffff81a00b90`, en el trozo que va del bit 0 al 15 pone `0b90`; en el del 16 al 31, `81a0`; y en el último, `ffffffff`.',
        ],
      },
      {
        titulo: 'Por qué está partida',
        parrafos: [
          'La puerta de los procesadores de 32 bits ya la llevaba en dos mitades, con los permisos en medio.{intel fig. 7-2, pág. 7-12} Al pasar a 64, esos primeros 8 bytes se quedaron casi igual y la mitad que faltaba se puso detrás.{intel §7.14.1, pág. 7-21}',
        ],
      },
      {
        titulo: 'Cambia en cada encendido',
        parrafos: [
          'Linux se coloca cada vez en un sitio distinto de la memoria, así que estas direcciones no pueden venir escritas en el disco. Las calcula el [arranque](arranque) al [rellenar la tabla](caso:preparar).',
        ],
      },
      {
        titulo: 'Si estuviera mal',
        parrafos: [
          'El procesador comprueba que tenga forma de dirección, y con eso le basta. No sabe si ahí hay una rutina.',
        ],
      },
    ],
  },

  dpl: {
    apartados: [
      {
        parrafos: [
          'El nivel que hace falta para llamar a esta puerta con `int`. La 14 tiene un 0, así que solo puede llamarla el núcleo. [Un programa lo intenta](caso:llamar-con-int), el procesador compara el 3 con el 0 y no abre: lo manda a la [puerta 13](puerta-13).',
        ],
      },
      {
        titulo: 'Qué pasaría si se abriera',
        parrafos: [
          'La rutina creería que ha fallado una página. Buscaría la dirección en `cr2` y encontraría la del último fallo de verdad, que podría ser de otro programa.',
          'Y algo peor. Un fallo de página deja un código de error encima de los cinco valores, y `int` no deja ninguno.{intel §7.13, pág. 7-20} La rutina cogería la dirección de vuelta creyendo que es el código, `cs` creyendo que es la dirección, y así hasta el final.',
        ],
      },
      {
        titulo: 'Las que sí se pueden llamar',
        parrafos: [
          'En Linux llevan un 3 la puerta 3, que usan los depuradores para parar un programa, la 4, la de los desbordamientos, y la 128, por la que piden las cosas los programas de 32 bits. Están en `arch/x86/kernel/idt.c`.',
        ],
      },
      {
        titulo: 'Los fallos de verdad no lo miran',
        parrafos: [
          'Un fallo y un aviso pasan siempre, valga lo que valga este número.{intel §7.12.1.2, pág. 7-17} Tiene que ser así, porque los fallos de los programas vienen todos del nivel 3 y con esta regla no pasaría [ninguno](caso:tropezar).',
        ],
      },
    ],
  },

  ist: {
    apartados: [
      {
        parrafos: [
          'En qué pila se apuntan los cinco valores. Con un 0, en la [de siempre](pila). Con un número del 1 al 7, en una de las siete que el núcleo puede tener preparadas aparte.{intel §7.14.5, pág. 7-23}',
        ],
      },
      {
        titulo: 'Para qué hace falta otra',
        parrafos: [
          'Para cuando lo que falla es la pila. [El primer fallo no tiene dónde apuntarse](caso:sin-sitio), y eso ya es otro. Si el segundo fuera a la misma pila, habría un tercero y el procesador se pararía sin que nadie supiera por qué.',
          'La puerta 8 de Linux pide la número 1. Con sitio para trabajar, la rutina puede mirar qué ha pasado y escribirlo en la pantalla antes de parar la máquina.',
        ],
      },
      {
        titulo: 'Por qué no la usan todas',
        parrafos: [
          'Una pila aparte empieza siempre en la misma dirección. Si mientras se atiende un fallo llega otro igual, sus cinco valores caen encima de los del primero y ya no se puede volver. En la de siempre [el segundo va encima, sin pisar nada](caso:esperar).',
          'Linux la reserva para lo que puede llegar en el peor momento, como el fallo doble o una avería de la propia memoria. También se la da al aviso número 2, que está hecho para que no lo pare nadie y no hace caso de [`IF`](fmask).{intel §7.7, pág. 7-6} Puede caer en la primera línea de la [entrada](entrada), cuando la pila que hay puesta es todavía la del programa.',
        ],
      },
    ],
  },
};
