import type { Visto, TablaExplicada } from '#dominio/explicaciones/tabla.ts';

const SDM = 'intel-2026-sdm-vol3a';

const intento = (linea: string): Visto => ({ ejemplo: 'nucleo-y-privilegios/intentos', linea });

/** Lo que sigue a cualquier negativa del procesador, hasta que el programa deja de existir. */
const LO_CIERRAN = [
  'El procesador deja la instrucción sin hacer, apunta dónde estaba, sube al nivel 0 y entra en el núcleo por la puerta 13, la de protección general.',
  'El núcleo ve que el fallo viene de un programa y le manda la señal 11, `SIGSEGV`. Lleva el código 128, que quiere decir que la envía el núcleo, y ninguna dirección, porque el fallo no es de memoria.',
  'El programa no ha dicho qué hacer con esa señal, así que el núcleo lo cierra. El intérprete de órdenes escribe «violación de segmento».',
] as const;

const tabla: TablaExplicada = {
  id: 'tab-quien-para-cada-intento',
  capitulo: 'contenido/v2/nucleo-y-privilegios.mdx',
  titulo: 'Quién para cada intento, en Linux sobre x86-64',
  filas: [
    {
      id: 'cli',
      rotulo: 'Apagar las interrupciones con `cli`',
      provoca:
        'El procesador compara dos números. El programa corre en el nivel 3 y el IOPL, el nivel hasta el que se consiente la instrucción, vale 0. Como 3 es mayor que 0, se niega.',
      despues: LO_CIERRAN,
      sinEllo:
        'Las interrupciones quedarían apagadas en ese procesador. Al programa le bastaría un bucle vacío para quedárselo, porque el reloj saltaría y nadie lo oiría.',
      casos: [
        {
          cuando: 'Un programa corriente ejecuta `cli`',
          pasa: 'Recibe la señal 11 y muere.',
          visto: intento('cli                          señal 11, código 128, dirección (nil)'),
        },
        {
          cuando: 'Ejecuta `sti`, que las enciende',
          pasa: 'Le ocurre lo mismo, aunque ya estuvieran encendidas. El procesador mira quién lo pide, no si cambiaría algo.',
          visto: intento('sti                          señal 11, código 128, dirección (nil)'),
        },
        {
          cuando: 'El programa ha pedido atender él la señal',
          pasa: 'No muere. Puede saltarse la instrucción y seguir, creyendo o no que ha funcionado. Las interrupciones siguen encendidas.',
          visto: { ejemplo: 'nucleo-y-privilegios/enganar', linea: 'tras cli, encendidas = 0' },
        },
        {
          cuando: 'La ejecuta el núcleo, en el nivel 0',
          pasa: 'Funciona, y el núcleo la usa. Aquí no se ha ejecutado, porque haría falta escribir un módulo del núcleo.',
          visto: null,
        },
      ],
      relaciones: [
        {
          hacia: 'popfq',
          explicacion:
            'Intenta cambiar el mismo bit y depende de la misma comparación. Una protesta y la otra calla.',
        },
        { hacia: 'out', explicacion: 'También se decide con el IOPL.' },
      ],
      citas: [
        { recurso: SDM, lugar: '§7.8.1, pág. 7-8, y tabla 7-1, pág. 7-2' },
        { recurso: 'intel-2025-sdm-vol2a', lugar: '«CLI», tabla 3-7' },
      ],
    },
    {
      id: 'popfq',
      rotulo: 'Apagarlas con `popfq`',
      provoca:
        'La instrucción carga todas las banderas de golpe, y casi todas son del programa. El procesador hace la misma comparación que con `cli`, pero aquí el resultado es dejar el bit 9 como estaba y cargar los demás.',
      despues: [
        'La instrucción termina con normalidad. No hay excepción y el núcleo no se entera de nada.',
        'El programa sigue en la línea siguiente. Solo descubre que no ha funcionado si vuelve a leer las banderas.',
      ],
      sinEllo:
        'Si el bit cambiara, sería otra manera de hacer lo que `cli` tiene prohibido. Si el procesador avisara, en cambio, el programa sabría que no ha funcionado, y quien quisiera ejecutar un sistema operativo dentro de otro lo tendría más fácil.',
      casos: [
        {
          cuando: 'Se pone a cero el bit 9',
          pasa: 'Sigue valiendo 1.',
          visto: intento('popfq, bit 9 a cero          sigue, y el bit 9 vale 0x1'),
        },
        {
          cuando: 'Se pone a uno el bit 0, el del acarreo',
          pasa: 'Cambia, porque es del programa. Por eso la instrucción no puede estar prohibida entera.',
          visto: intento('popfq, bit 0 a uno           sigue, y el bit 0 vale 0x1'),
        },
        {
          cuando: 'Se intenta subir el IOPL, que son los bits 12 y 13',
          pasa: 'Siguen valiendo 0 y tampoco avisa nadie. Si se pudiera, `cli` dejaría de estar prohibida.',
          visto: intento('popfq, bits 12 y 13 a uno    sigue, y los bits valen 0'),
        },
      ],
      relaciones: [
        { hacia: 'cli', explicacion: 'El mismo bit, con una negativa que sí se nota.' },
        {
          hacia: 'sidt',
          explicacion:
            'En las dos el programa sigue con una idea falsa. Aquí la deja el procesador, y allí la escribe el núcleo.',
        },
      ],
      citas: [
        { recurso: SDM, lugar: '§2.3, pág. 2-10' },
        { recurso: 'intel-2026-sdm-vol1', lugar: '§20.5.1' },
      ],
    },
    {
      id: 'lretq',
      rotulo: 'Ponerse el nivel 0 con `lretq`',
      provoca:
        'El `cs` que saca de la pila pide el nivel 0 en sus dos bits bajos y el programa está en el 3. Una vuelta de este tipo puede dejar el número igual o subirlo, y este lo baja.',
      despues: LO_CIERRAN,
      sinEllo:
        'La línea siguiente del programa se ejecutaría en el nivel 0. A partir de ahí no lo pararía ninguna de las demás filas, porque podría apagar las interrupciones, dar órdenes al disco y leer cualquier archivo sin preguntar.',
      casos: [
        {
          cuando: 'Pide `0x30`, que termina en dos ceros',
          pasa: 'Recibe la señal 11 y muere.',
          visto: intento('lretq con cs = 0x30          señal 11, código 128, dirección (nil)'),
        },
        {
          cuando: 'Pide `0x33`, el que ya tenía',
          pasa: 'Funciona y el programa sigue igual. La instrucción no está prohibida, lo que no se puede es ganar permisos con ella.',
          visto: intento('lretq con cs = 0x33          sigue, y cs vale 0x33'),
        },
        {
          cuando: 'La ejecuta el núcleo, que está en el 0, pidiendo el 3',
          pasa: 'El manual lo permite, porque es perder permisos. No lo hemos ejecutado.',
          visto: null,
        },
      ],
      relaciones: [
        { hacia: 'cli', explicacion: 'Si este intento saliera bien, `cli` dejaría de fallar.' },
        { hacia: 'shadow', explicacion: 'Y con el nivel 0 ya no haría falta pedir los archivos.' },
      ],
      citas: [{ recurso: SDM, lugar: '§6.8.6, pág. 6-20, y §8.5.2, pág. 8-20' }],
    },
    {
      id: 'out',
      rotulo: 'Mandar una orden a un puerto con `out`',
      provoca:
        'Primero la comparación de siempre, el nivel 3 contra un IOPL de 0. Como no pasa, el procesador mira un mapa que ha dejado el núcleo, con un bit por puerto. El de `0x1f7` dice que no.',
      despues: LO_CIERRAN,
      sinEllo:
        'En un PC con un controlador de disco en ese puerto, le llegaría la orden de escribir, y el controlador no sabe quién se la da. Un programa cualquiera podría escribir encima de cualquier archivo sin que nadie mirase sus permisos.',
      casos: [
        {
          cuando: 'Escribe en el puerto',
          pasa: 'Recibe la señal 11 y muere. La orden no sale del procesador.',
          visto: intento('out al puerto 0x1f7          señal 11, código 128, dirección (nil)'),
        },
        {
          cuando: 'Solo quiere leerlo, con `in`',
          pasa: 'Lo mismo. Leer un puerto también puede cambiar el estado del aparato.',
          visto: intento('in del puerto 0x1f7          señal 11, código 128, dirección (nil)'),
        },
        {
          cuando: 'Pide permiso antes para ese puerto, con `ioperm`',
          pasa: 'El núcleo contesta con el error 1, `EPERM`, porque quien lo pide no es el administrador. A él se lo daría, y entonces `out` funcionaría en ese puerto y en ningún otro.',
          visto: intento('ioperm del puerto 0x1f7      sigue, devuelve -1 con errno 1'),
        },
      ],
      relaciones: [
        {
          hacia: 'cli',
          explicacion: 'La primera comparación es la misma. Esta tiene además un mapa, puerto por puerto.',
        },
        {
          hacia: 'shadow',
          explicacion: 'Es el mismo objetivo, llegar a unos datos del disco, y aquí lo impide el procesador.',
        },
      ],
      citas: [{ recurso: 'intel-2026-sdm-vol1', lugar: '§20.5.1 y §20.5.2' }],
    },
    {
      id: 'rdtsc',
      rotulo: 'Leer el contador con `rdtsc`',
      provoca:
        'Depende de un bit del registro `cr4`, el TSD. Con el bit a cero la puede ejecutar cualquiera, y con el bit a uno, solo el nivel 0. Linux lo deja a cero mientras el programa no pida otra cosa.',
      despues: [
        'Con el bit a cero, el procesador deja el contador en dos registros y el programa sigue.',
        'Con el bit a uno entra en el núcleo por la puerta 13, y el programa recibe la señal 11.',
      ],
      sinEllo:
        'Si no existiera ese bit, nadie podría quitarle a un programa un reloj tan fino. Con un reloj así se distingue si un dato estaba en la caché, que es lo que mide un ataque como Spectre.',
      casos: [
        {
          cuando: 'El programa no ha pedido nada',
          pasa: 'Lee el contador y sigue.',
          visto: intento('rdtsc                        sigue\\n'),
        },
        {
          cuando: 'Ha pedido con `prctl` que se lo prohíban',
          pasa: 'El núcleo pone el bit cada vez que le toca correr a este programa. La siguiente lectura lo mata.',
          visto: intento('rdtsc tras pedir el bit      señal 11, código 128, dirección (nil)'),
        },
      ],
      relaciones: [
        {
          hacia: 'sidt',
          explicacion:
            'A las dos las prohíbe un bit de `cr4` que elige el núcleo. A una se la suele dejar libre y a la otra no.',
        },
      ],
      citas: [{ recurso: SDM, lugar: '§2.5, pág. 2-21' }],
    },
    {
      id: 'sidt',
      rotulo: 'Leer con `sidt` dónde está la tabla del núcleo',
      provoca:
        'Otro bit de `cr4`, el UMIP. Linux lo pone al arrancar, y con él puesto la instrucción solo funciona en el nivel 0.',
      despues: [
        'El procesador se niega y entra en el núcleo por la puerta 13, igual que con `cli`.',
        'El núcleo mira qué instrucción ha sido. La reconoce y, en lugar de mandar la señal, escribe en la memoria del programa una dirección inventada.',
        'Adelanta al programa hasta la instrucción siguiente y se lo devuelve al procesador. El programa no puede saber que ha pasado nada, salvo que mida cuánto ha tardado.',
      ],
      sinEllo:
        'Sin el bit, el programa tendría la dirección verdadera de la tabla de puertas, un buen punto de partida para atacar al núcleo. Sin la respuesta inventada moriría, y con él los programas que usan la instrucción de buena fe, como Wine.',
      casos: [
        {
          cuando: 'Un programa la ejecuta',
          pasa: 'Sigue, y la dirección que recibe es una constante.',
          visto: intento('sidt                         sigue, y la tabla está en 0xffffffffffff0000'),
        },
        {
          cuando: 'Mide lo que tarda',
          pasa: 'Le cuesta decenas de veces más que guardar `cs`, porque por medio ha pasado el núcleo.',
          visto: { ejemplo: 'nucleo-y-privilegios/tabla-inventada', linea: 'guardar la tabla cuesta' },
        },
        {
          cuando: 'Usa una de sus hermanas: `sgdt`, `sldt`, `smsw` o `str`',
          pasa: 'El mismo bit las prohíbe a todas y Linux también contesta por ellas. A `sgdt` le da otra dirección inventada.',
          visto: intento('sgdt                         sigue, y la tabla está en 0xfffffffffffe0000'),
        },
      ],
      relaciones: [
        {
          hacia: 'cli',
          explicacion:
            'El procesador se niega de la misma manera y entra por la misma puerta. Lo que cambia es lo que decide el núcleo.',
        },
        {
          hacia: 'rdtsc',
          explicacion: 'El contador es lo que le permite al programa sospechar que le han mentido.',
        },
      ],
      citas: [{ recurso: SDM, lugar: '§2.5 y §7.15, pág. 7-44' }],
    },
    {
      id: 'shadow',
      rotulo: 'Abrir `/etc/shadow`',
      provoca:
        'Una comparación escrita en C dentro del núcleo. Mira qué usuario lo pide, de quién es el archivo y qué permisos tiene. El procesador no participa, porque el programa no ha ejecutado nada prohibido.',
      despues: [
        'El programa entra en el núcleo por la puerta de las peticiones, como haría para abrir cualquier otro archivo.',
        'El núcleo encuentra el archivo, mira sus permisos y contesta −13, `EACCES`.',
        'La biblioteca de C lo convierte en un −1 y deja el 13 en `errno`. El programa sigue vivo y puede hacer otra cosa.',
      ],
      sinEllo:
        'Cualquier usuario leería las huellas de las contraseñas de todos y podría probar combinaciones contra ellas sin prisa. No hay nada detrás que lo pare, porque para el procesador esos bytes son como los demás.',
      casos: [
        {
          cuando: 'Un usuario corriente abre `/etc/shadow`',
          pasa: 'Recibe el error 13.',
          visto: intento('abrir /etc/shadow            sigue, devuelve -1 con errno 13'),
        },
        {
          cuando: 'Abre para leer `/etc/passwd`, que está al lado y puede leer cualquiera',
          pasa: 'El núcleo hace las mismas preguntas y contesta que sí.',
          visto: intento('abrir /etc/passwd            sigue, y le han dicho que sí'),
        },
        {
          cuando: 'El archivo no existe',
          pasa: 'Recibe otro error, el 2, `ENOENT`. El número dice por qué no.',
          visto: intento('abrir /etc/no-existe         sigue, devuelve -1 con errno 2'),
        },
        {
          cuando: 'Lo pide el administrador',
          pasa: 'Lo abre, porque para él el núcleo se salta esta comparación. No lo hemos ejecutado.',
          visto: null,
        },
      ],
      relaciones: [
        {
          hacia: 'out',
          explicacion:
            'El otro camino hacia el mismo disco. Si `out` funcionara, esta comparación no serviría de nada.',
        },
        {
          hacia: 'cli',
          explicacion:
            'Allí el programa muere y aquí recibe una respuesta. La diferencia es quién ha dicho que no.',
        },
      ],
      citas: [{ recurso: '03-paper-1974-ritchie-unix-1974', lugar: '§3.5' }],
    },
  ],
};

export default tabla;
