import type { Lamina } from '#dominio/anatomia/lamina.ts';

const intel = (lugar: string) => ({ recurso: 'intel-2026-sdm-vol1', lugar });
const fichas = (lugar: string) => ({ recurso: 'intel-2025-sdm-vol2a', lugar });
const riscv = (lugar: string) => ({ recurso: 'riscv-2026-isa-spec', lugar });

const lamina: Lamina = {
  id: 'lam-banderas-y-saltos',
  titulo: 'De una resta a un salto',
  pregunta: '¿Cómo sabe un salto lo que ha salido de una comparación?',
  omite: [
    'Se comparan números de 8 bits para que se vean todos. En los casos de AArch64 y de RISC-V los registros son de 32 y de 64, y solo están dibujados los ocho últimos bits. Lo que valen enteros va escrito al lado.',
    'Los programas empiezan en la dirección 1000 para que las cuentas se puedan hacer a mano.',
    'Faltan dos de las seis banderas de estado, PF y AF. Ninguno de estos saltos las mira.',
    'El salto se decide aquí en orden. Un procesador actual adivina a dónde irá antes de tener las banderas, y lo comprueba después.',
  ],
  fuentes: [
    intel('§3.4.3 y §3.4.3.1, y tabla B-1'),
    fichas('CMP, pág. 3-161, y Jcc, pág. 3-491 y siguientes'),
    riscv('§2.1.5.2'),
    { recurso: 'cmu-15213-2015-06-machine-control', lugar: 'diapositivas 4 a 6' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1.2, pág. 17, y §3.2' },
    { recurso: 'arm-2026-aapcs64', lugar: '§10.1.1, pág. 49' },
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: 'pág. 3-19' },
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.8, §2.9.3 y §2.10.3' },
    { recurso: 'agner-fog-2025-instruction-tables', lugar: 'Zen 4, pág. 126' },
    { recurso: 'agner-2025-optimizing-asm', lugar: 'ejemplo 12.3, pág. 89' },
    { recurso: 'agner-2026-optimizing-cpp', lugar: 'ejemplo 15.4b, pág. 150' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.5.1, pág. 72, y §7.20.1, pág. 313' },
  ],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      categoria: 'norma',
      queEs:
        'La función que contesta si el primer número es mayor. Al lado de cada instrucción está su dirección.',
      porQue:
        'En ensamblador, comparar y decidir son dos instrucciones, y la segunda no nombra a la primera.',
      sinElla: 'No habría a quién preguntarle nada.',
      cita: fichas('CMP, pág. 3-161'),
    },
    {
      id: 'dil',
      padre: null,
      nombre: 'dil',
      categoria: 'norma',
      queEs: 'Los ocho bits de menos peso de `rdi`. Es el número por el que se pregunta.',
      porQue: '`cmpb %sil, %dil` pregunta cómo es `dil` comparado con `sil`, al revés de como se escribe.',
      sinElla: 'No habría de qué restar.',
    },
    {
      id: 'sil',
      padre: null,
      nombre: 'sil',
      categoria: 'norma',
      queEs: 'Los ocho bits de menos peso de `rsi`. Es lo que se resta.',
      porQue: 'Es el número con el que se compara el otro.',
      sinElla: 'No habría qué restar.',
    },
    {
      id: 'alu',
      padre: null,
      nombre: 'ALU',
      categoria: 'norma',
      termino: 'alu',
      queEs: 'El circuito que resta los dos números, columna a columna.',
      porQue: 'Restar y mirar cómo ha salido es una manera barata de comparar, porque el circuito ya estaba.',
      sinElla: 'No habría resultado ni banderas.',
      cita: intel('§3.4.3.1'),
    },
    {
      id: 'resultado',
      padre: null,
      nombre: 'El resultado',
      categoria: 'norma',
      queEs: 'Los ocho bits de la resta. `cmp` los tira.',
      porQue: 'Hay que calcularlos para saber si son todos cero y cuál es el de más peso.',
      sinElla: 'ZF y SF no tendrían de dónde salir.',
      cita: { recurso: 'cmu-15213-2015-06-machine-control', lugar: 'diapositiva 5' },
    },
    {
      id: 'banderas',
      padre: null,
      nombre: 'Las banderas',
      ingles: 'flags',
      categoria: 'norma',
      termino: 'bandera',
      queEs: 'Cuatro bits de un registro aparte. Están izadas las que valen 1.',
      porQue:
        'La comparación y el salto son dos instrucciones, y la segunda tiene que enterarse de lo que ha visto la primera.',
      sinElla: 'El salto tendría que llevar dentro los dos registros, que es lo que hace RISC-V.',
      cita: intel('§3.4.3.1'),
    },
    {
      id: 'sf',
      padre: 'banderas',
      nombre: 'SF',
      ingles: 'sign flag',
      categoria: 'norma',
      queEs: 'Es una copia del bit de más peso del resultado.',
      porQue: 'Con signo, ese bit dice si el resultado es negativo.',
      sinElla: 'No se sabría cuál de los dos es menor, con signo.',
      cita: intel('§3.4.3.1'),
    },
    {
      id: 'of',
      padre: 'banderas',
      nombre: 'OF',
      ingles: 'overflow flag',
      categoria: 'norma',
      termino: 'desbordamiento-aritmetico',
      queEs: 'Vale 1 si la resta, leída con signo, no cabe.',
      porQue: 'Entonces el resultado da la vuelta y su signo engaña. Con OF se sabe cuándo.',
      sinElla: '−128 parecería mayor que 1, porque al restarlos sale 127.',
      cita: intel('§3.4.3.1'),
    },
    {
      id: 'cf',
      padre: 'banderas',
      nombre: 'CF',
      ingles: 'carry flag',
      categoria: 'norma',
      queEs: 'Vale 1 si la última columna se ha quedado a deber.',
      porQue: 'Sin signo no hay negativos, así que restar un número mayor es salirse de la cuenta.',
      sinElla: 'No se podrían comparar números sin signo.',
      cita: intel('§3.4.3.1'),
    },
    {
      id: 'zf',
      padre: 'banderas',
      nombre: 'ZF',
      ingles: 'zero flag',
      categoria: 'norma',
      queEs: 'Vale 1 si los ocho bits del resultado son 0.',
      porQue: 'Si al restar sale cero, los dos números eran iguales.',
      sinElla: 'No se podría distinguir «mayor» de «mayor o igual».',
      cita: intel('§3.4.3.1'),
    },
    {
      id: 'saltos',
      padre: null,
      nombre: 'Los saltos condicionales',
      ingles: 'conditional jumps',
      categoria: 'norma',
      termino: 'salto-condicional',
      queEs: 'Instrucciones que miran unas banderas y deciden si se salta.',
      porQue:
        'La misma comparación sirve para números con signo y sin él. Lo que cambia es a qué banderas se pregunta.',
      sinElla: 'El programa haría siempre lo mismo, valgan lo que valgan los números.',
      cita: fichas('Jcc, pág. 3-491'),
    },
    {
      id: 'jg',
      padre: 'saltos',
      nombre: 'jg',
      ingles: 'jump if greater',
      categoria: 'norma',
      queEs: 'Salta si es mayor, con signo. Pide un 0 en ZF y que SF y OF sean iguales.',
      porQue: 'Si SF y OF coinciden, el resultado verdadero no es negativo. Con ZF a 0 tampoco es cero.',
      sinElla: 'No se podría preguntar «¿mayor?» con números negativos.',
      cita: fichas('Jcc, pág. 3-491'),
    },
    {
      id: 'ja',
      padre: 'saltos',
      nombre: 'ja',
      ingles: 'jump if above',
      categoria: 'norma',
      queEs: 'Salta si es mayor, sin signo. Pide un 0 en CF y otro en ZF.',
      porQue: 'Si no se ha quedado nada a deber y no ha dado cero, el primero era mayor.',
      sinElla: 'No se podrían comparar direcciones ni tamaños.',
      cita: fichas('Jcc, pág. 3-491'),
    },
    {
      id: 'rip',
      padre: null,
      nombre: 'rip',
      ingles: 'instruction pointer',
      categoria: 'norma',
      termino: 'contador-de-programa',
      queEs: 'El registro que guarda la dirección de la instrucción que toca.',
      porQue: 'Saltar es cambiar este número. Si no se cambia, se sigue por la instrucción de detrás.',
      sinElla: 'El procesador no sabría por dónde seguir.',
      cita: fichas('Jcc, pág. 3-494'),
    },
    {
      id: 'destino',
      padre: null,
      nombre: 'El destino',
      categoria: 'norma',
      queEs: 'La instrucción a la que se salta si la condición se cumple.',
      porQue: 'Uno de los dos caminos no está detrás, y el salto lleva escrito a cuántos bytes.',
      sinElla: 'No habría dos caminos entre los que elegir.',
      cita: fichas('Jcc, pág. 3-494'),
    },
    {
      id: 'blt',
      padre: null,
      nombre: 'blt, en RISC-V',
      ingles: 'branch if less than',
      categoria: 'norma',
      queEs: 'Un salto que compara él mismo los dos registros, con signo.',
      porQue:
        'Sin banderas no hay nada que otra instrucción pueda estropear entre la comparación y el salto.',
      sinElla: 'Harían falta dos instrucciones, una para comparar y otra para saltar.',
      cita: riscv('§2.1.5.2'),
    },
  ],
  relaciones: [
    { tipo: 'alimenta', desde: 'dil', hacia: 'alu', explicacion: 'Es el número del que se resta.' },
    { tipo: 'alimenta', desde: 'sil', hacia: 'alu', explicacion: 'Es el número que se resta.' },
    {
      tipo: 'alimenta',
      desde: 'alu',
      hacia: 'resultado',
      explicacion: 'Los ocho bits de la resta, que `cmp` no guarda en ningún registro.',
    },
    { tipo: 'alimenta', desde: 'resultado', hacia: 'zf', explicacion: 'Vale 1 si los ocho bits son 0.' },
    { tipo: 'alimenta', desde: 'resultado', hacia: 'sf', explicacion: 'El bit de la izquierda, tal cual.' },
    {
      tipo: 'alimenta',
      desde: 'alu',
      hacia: 'cf',
      explicacion: 'Lo que pide la última columna cuando ya no hay a quién pedirle.',
    },
    {
      tipo: 'alimenta',
      desde: 'alu',
      hacia: 'of',
      explicacion: 'Vale 1 si lo que debe la última columna y lo que se queda a deber no son lo mismo.',
    },
    { tipo: 'necesita', desde: 'jg', hacia: 'zf', explicacion: 'Tiene que valer 0.' },
    { tipo: 'necesita', desde: 'jg', hacia: 'sf', explicacion: 'Tiene que valer lo mismo que OF.' },
    { tipo: 'necesita', desde: 'jg', hacia: 'of', explicacion: 'Tiene que valer lo mismo que SF.' },
    { tipo: 'necesita', desde: 'ja', hacia: 'cf', explicacion: 'Tiene que valer 0.' },
    { tipo: 'necesita', desde: 'ja', hacia: 'zf', explicacion: 'Tiene que valer 0.' },
    {
      tipo: 'controla',
      desde: 'saltos',
      hacia: 'rip',
      explicacion: 'Si la condición se cumple, lo cambia. Si no, lo deja en la instrucción de detrás.',
    },
    { tipo: 'apunta', desde: 'rip', hacia: 'programa', explicacion: 'A la instrucción que toca.' },
    { tipo: 'apunta', desde: 'rip', hacia: 'destino', explicacion: 'Cuando se ha saltado.' },
    {
      tipo: 'equivale',
      desde: 'blt',
      hacia: 'jg',
      explicacion: 'Contestan lo mismo. Uno lleva dentro los dos registros y el otro mira las banderas.',
    },
  ],
  recorridos: [
    {
      id: 'con-signo',
      titulo: '¿Es −1 mayor que 1?',
      pasos: [
        {
          pieza: 'dil',
          texto:
            'Se pregunta si lo que hay en `dil` es mayor que lo que hay en `sil`. En `dil` hay un −1, que con ocho bits son ocho unos.',
        },
        {
          pieza: 'resultado',
          texto: '−1 menos 1 da −2, y ninguna columna ha tenido que pedirle nada a la de al lado.',
        },
        {
          pieza: 'sf',
          texto: 'El bit de la izquierda es un 1, porque el resultado es negativo. SF es una copia suya.',
        },
        {
          pieza: 'of',
          texto:
            'En ocho bits cabe un −2, y OF se queda abajo. CF y ZF también, porque no se debe nada y no ha dado cero.',
        },
        {
          pieza: 'jg',
          texto:
            'Con ZF a 0 se cumple la mitad de lo que pide `jg`. La otra mitad, que SF y OF sean iguales, no.',
        },
        {
          pieza: 'rip',
          texto:
            'Como no se salta, toca la instrucción de detrás, la de 1005. La función contesta 0, y hace bien.',
        },
      ],
    },
    {
      id: 'sin-signo',
      titulo: 'Los mismos bits, sin signo',
      pasos: [
        {
          pieza: 'dil',
          texto:
            'Este programa es el de antes con `ja` en vez de `jg`. Leídos sin signo, los ocho unos son 255.',
        },
        {
          pieza: 'resultado',
          texto: 'La resta es la misma, bit por bit. Donde se leía −2 se lee ahora 254.',
        },
        {
          pieza: 'cf',
          texto: 'Nadie se ha quedado a deber, y CF vale 0. ZF también, porque no ha dado cero.',
        },
        { pieza: 'ja', texto: 'Es lo que pide `ja`, que no mira ninguna más. Salta.' },
        {
          pieza: 'destino',
          texto:
            'A los 1005 de la instrucción de detrás se les suman 6, y se sigue por la 1011, que contesta 1.',
        },
      ],
    },
    {
      id: 'desborde',
      titulo: 'Un signo que engaña',
      pasos: [
        { pieza: 'dil', texto: 'Ahora hay un −128, que es el número más bajo que cabe en ocho bits.' },
        {
          pieza: 'alu',
          texto:
            'Restarle 1 daría −129. Siete columnas piden prestado, una detrás de otra, y la octava lo paga con el único 1 que había. Sale 127.',
        },
        {
          pieza: 'sf',
          texto:
            '127 es positivo, y SF se queda abajo. Quien mire solo esa bandera creerá que −128 era el mayor.',
        },
        {
          pieza: 'of',
          texto: 'Las dos últimas casillas de lo que se debe son distintas, y con eso se iza OF.',
        },
        { pieza: 'jg', texto: 'SF y OF no son iguales, y `jg` no salta. −128 es menor que 1.' },
      ],
    },
    {
      id: 'prestado',
      titulo: 'La resta, columna a columna',
      pasos: [
        {
          pieza: 'sil',
          texto: 'A un 3 se le va a quitar un 5. Se hace como en un cuaderno, empezando por la derecha.',
        },
        {
          pieza: 'alu',
          texto: 'En las dos primeras columnas hay para restar, 1 − 1 y 1 − 0. No se debe nada.',
        },
        {
          pieza: 'alu',
          texto:
            'En la tercera hay un 0 y se le quita un 1. Le pide uno a la cuarta, que aquí vale por dos, y 2 − 1 es 1.',
        },
        {
          pieza: 'alu',
          texto:
            'La cuarta tiene un 0 y ya debe uno, así que pide ella a la quinta. Le queda 2 − 0 − 1, y así hasta la octava.',
        },
        {
          pieza: 'cf',
          texto: 'A la izquierda de la octava no hay nadie, y su deuda se queda sin pagar. Eso es CF.',
        },
        { pieza: 'ja', texto: 'Si falta algo por pagar, el 3 era menor que el 5. `ja` no salta.' },
      ],
    },
    {
      id: 'iguales',
      titulo: 'Un 5 contra otro 5',
      pasos: [
        { pieza: 'resultado', texto: 'Al restarlos no queda ningún 1.' },
        {
          pieza: 'zf',
          texto: 'ZF toca los ocho bits y solo se iza si todos son 0. Las otras tres se quedan abajo.',
        },
        {
          pieza: 'jg',
          texto: '`jg` y `ja` piden un 0 en ZF, y ninguno de los dos salta. 5 no es mayor que 5.',
        },
        {
          pieza: 'jg',
          texto:
            '`jge` y `jae` preguntan «mayor o igual», y para eso les basta con no mirar ZF. Con los mismos números, saltan los dos.',
        },
      ],
    },
    {
      id: 'las-dos-arriba',
      titulo: 'Un resultado negativo que no lo es',
      pasos: [
        { pieza: 'dil', texto: 'De −56 a 100 van 156, y con signo eso no cabe en ocho bits.' },
        { pieza: 'resultado', texto: 'Los ocho bits que quedan se leen −100.' },
        {
          pieza: 'of',
          texto: 'SF dice que ha salido negativo y OF, que no hay que hacerle caso. Se han izado las dos.',
        },
        {
          pieza: 'jg',
          texto:
            'Para `jg`, dos avisos que coinciden son un «no es negativo». Salta, y es verdad que 100 es mayor que −56.',
        },
        {
          pieza: 'ja',
          texto:
            '`ja` lee ese −56 como un 200. A 100 no se le pueden quitar 200 sin deber, CF vale 1 y no salta.',
        },
      ],
    },
    {
      id: 'solo-el-signo',
      titulo: '¿No bastaba con mirar el signo?',
      pasos: [
        {
          pieza: 'sf',
          texto: '`js` salta si SF vale 1 y no mira nada más. Con un −1 y un 1 acierta: el primero es menor.',
        },
        { pieza: 'resultado', texto: 'Pero con −128 y 1 el resultado es 127.' },
        {
          pieza: 'saltos',
          texto: 'SF vale 0, `js` no salta, y la función contesta que −128 no es menor que 1.',
        },
        {
          pieza: 'of',
          texto:
            '`jl` mira también OF, y salta cuando las dos son distintas. Con los mismos números, acierta.',
        },
      ],
    },
    {
      id: 'una-en-medio',
      titulo: 'Una instrucción en medio',
      pasos: [
        { pieza: 'programa', texto: 'Se ha comparado un 5 con un 3, y antes del salto hay un `movl`.' },
        { pieza: 'banderas', texto: '`movl` deja un 0 en `eax` y no toca ninguna bandera.' },
        { pieza: 'jg', texto: 'Por eso `jg` encuentra lo que dejó `cmpb`, y salta.' },
        {
          pieza: 'banderas',
          texto:
            'Un `xorl` pone ese mismo 0 con dos bytes en vez de cinco. Pero es una cuenta, y le ha salido cero: ZF pasa a valer 1.',
        },
        {
          pieza: 'jg',
          texto:
            '`jg` no sabe de quién son las banderas. No salta, y la función contesta que 5 no es mayor que 3.',
        },
      ],
    },
    {
      id: 'con-sub',
      titulo: 'Restar y quedarse con el resultado',
      pasos: [
        { pieza: 'resultado', texto: '5 menos 3 son 2.' },
        { pieza: 'dil', texto: 'Con `cmpb`, el 2 se pierde y en `dil` sigue el 5.' },
        { pieza: 'dil', texto: 'Con `subb`, el 2 se guarda en `dil`, encima del 5.' },
        { pieza: 'jg', texto: 'Las banderas son las mismas con las dos, y `jg` salta igual.' },
      ],
    },
    {
      id: 'con-cero',
      titulo: '¿Es mayor que cero?',
      pasos: [
        {
          pieza: 'sil',
          texto:
            '`testb %dil, %dil` nombra dos veces el mismo registro. Con eso basta para preguntar si el 5 es mayor que 0, sin traer ningún 0.',
        },
        {
          pieza: 'resultado',
          texto:
            'No resta. Hace la «y» de cada bit consigo mismo, y sale el mismo 5. La fila «debe» se queda vacía, porque nadie ha pedido nada.',
        },
        {
          pieza: 'jg',
          texto:
            'CF y OF se quedan abajo con cualquier número. SF y ZF también, porque el 5 no es negativo ni es cero, y `jg` salta.',
        },
        { pieza: 'banderas', texto: 'Con un 0 se iza ZF, y no salta.' },
        {
          pieza: 'banderas',
          texto:
            'Con un −5 se iza SF. OF no puede subir con ella, de modo que no son iguales, y tampoco salta.',
        },
      ],
    },
    {
      id: 'cuenta-atras',
      titulo: 'Repetir hasta llegar a cero',
      pasos: [
        {
          pieza: 'dil',
          texto: 'En este bucle no hay ningún `cmp`. Cada vuelta le quita 1 a `dil`, que empieza en 3.',
        },
        { pieza: 'saltos', texto: 'Quedan 2. No ha dado cero, y `jne` vuelve atrás: 1006 − 6 son 1000.' },
        { pieza: 'dil', texto: 'En la segunda vuelta queda 1, y otra vez arriba.' },
        { pieza: 'zf', texto: 'En la tercera queda 0. ZF se iza, `jne` no salta y el bucle se acaba.' },
      ],
    },
    {
      id: 'indice',
      titulo: 'Una pregunta en vez de dos',
      pasos: [
        {
          pieza: 'sil',
          texto:
            'Los índices de una lista de cinco van del 0 al 4. Ese 4 no está en ningún registro, va dentro de la instrucción.',
        },
        { pieza: 'ja', texto: 'Con un 3 no se salta. No se sale de la lista.' },
        { pieza: 'ja', texto: 'Con un 7, sí.' },
        {
          pieza: 'ja',
          texto: 'Con un −1 también, porque sin signo es un 255. `jg` lo habría dado por bueno.',
        },
      ],
    },
    {
      id: 'el-char',
      titulo: 'Una é detrás de la z',
      pasos: [
        {
          pieza: 'dil',
          texto:
            'La función pregunta si una letra va detrás de la z, que es el 122. Le ha llegado `c3`, el primer byte de una «é».',
        },
        {
          pieza: 'of',
          texto: 'Con signo, ese byte es un −61. Restarle 122 daría −183, que no cabe, y OF se iza.',
        },
        {
          pieza: 'jg',
          texto: '`jg` no salta, y acierta con lo que se le pregunta: −61 no es mayor que 122.',
        },
        {
          pieza: 'ja',
          texto:
            'En Arm, el `char` no lleva signo. El mismo byte es un 195, el compilador pone `b.hi`, y salta.',
        },
      ],
    },
    {
      id: 'en-arm',
      titulo: 'La C del revés',
      pasos: [
        {
          pieza: 'banderas',
          texto:
            'En AArch64 se llaman C, V, N y Z. Al restar 3 de 5 no se queda nada a deber, y la C se iza.',
        },
        { pieza: 'ja', texto: '`b.hi` es el `ja` de Arm, y pide la C a 1. Salta.' },
        { pieza: 'banderas', texto: 'Con un 3 y un 5 sí se debe algo, y la C se queda abajo.' },
        {
          pieza: 'ja',
          texto:
            '`b.hi` no salta, igual que `ja`. Entre los dos solo cambia qué número quiere decir «se debe».',
        },
      ],
    },
    {
      id: 'sin-banderas',
      titulo: 'Lo mismo en RISC-V',
      pasos: [
        {
          pieza: 'programa',
          texto: 'El programa de RISC-V empieza por el salto. No hay comparación ni banderas.',
        },
        {
          pieza: 'blt',
          texto:
            '`blt a1, a0` pregunta si el 3 es menor que el 5, que es la misma pregunta dicha al revés. Salta.',
        },
        { pieza: 'blt', texto: 'Con −1 y 1 pregunta si 1 es menor que −1, y no salta.' },
        {
          pieza: 'blt',
          texto:
            '`bltu` los lee sin signo. Un −1 de 64 bits es entonces el número más grande que hay, y salta.',
        },
      ],
    },
  ],
};

export default lamina;
