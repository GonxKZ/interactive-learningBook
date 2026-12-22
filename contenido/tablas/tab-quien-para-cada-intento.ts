import type { Visto, TablaExplicada } from '#dominio/explicaciones/tabla.ts';

const SDM = 'intel-2026-sdm-vol3a';
const IMPIDE = 'Quién lo impide';
const VE = 'Lo que ve el programa';

const intento = (linea: string): Visto => ({ ejemplo: 'nucleo-y-privilegios/intentos', linea });

const tabla: TablaExplicada = {
  id: 'tab-quien-para-cada-intento',
  filas: [
    {
      id: 'cli',
      rotulo: 'Apagar las interrupciones con `cli`',
      causa:
        'Con las interrupciones apagadas no llega ni la del reloj, que es la que le devuelve el procesador al núcleo. Él las apaga durante ratos muy cortos. Un programa podría no volver a encenderlas.',
      cuando: 'El intento falla siempre, aunque ya estuvieran apagadas.',
      relaciones: [
        {
          con: 'popfq',
          explicacion: 'Otra manera de cambiar el mismo bit, con una negativa que no se nota.',
        },
      ],
      celdas: [
        {
          columna: IMPIDE,
          causa:
            'El procesador compara dos números. El programa corre en el nivel 3 y el IOPL, el nivel hasta el que se consiente la instrucción, vale 0. Como 3 es mayor que 0, se niega.',
          sinEllo:
            'Al programa le bastaría un bucle vacío para quedarse el procesador. El reloj saltaría y nadie lo oiría.',
          casos: [
            {
              cuando: 'Ejecuta `sti`, que las enciende',
              pasa: 'Le ocurre lo mismo, aunque ya estuvieran encendidas. El procesador mira quién lo pide y no si cambiaría algo.',
              visto: intento('sti                          señal 11, código 128, dirección (nil)'),
            },
            {
              cuando: 'La ejecuta el núcleo, en el nivel 0',
              pasa: 'Funciona, y el núcleo la usa. Aquí no se ha ejecutado, porque haría falta escribir un módulo suyo.',
              visto: null,
            },
          ],
          relaciones: [
            {
              con: `out/${IMPIDE}`,
              explicacion:
                'La primera comparación es la misma. Si no pasa, a `out` le queda otra oportunidad.',
            },
          ],
          citas: [
            { recurso: SDM, lugar: '§7.8.1, pág. 7-8, y tabla 7-1, pág. 7-2' },
            { recurso: 'intel-2025-sdm-vol2a', lugar: '«CLI», tabla 3-7' },
          ],
        },
        {
          columna: VE,
          causa:
            'El procesador dice «13, protección general», y el núcleo lo traduce a una de sus señales. Usa la misma que para una dirección mala. Por eso el mensaje habla de una violación de segmento y aquí nadie ha tocado la memoria.',
          despues: [
            'El procesador deja la instrucción sin hacer y entra en el núcleo por la puerta 13.',
            'El núcleo ve que el fallo viene de un programa y le manda la señal 11, `SIGSEGV`, sin ninguna dirección.',
            'Si el programa no ha dicho qué hacer con ella, el núcleo lo cierra.',
          ],
          casos: [
            {
              cuando: 'No atiende la señal',
              pasa: 'Muere. El código 128 quiere decir que la manda el núcleo.',
              visto: intento('cli                          señal 11, código 128, dirección (nil)'),
            },
            {
              cuando: 'La atiende y se salta la instrucción',
              pasa: 'Sigue vivo y engañado. En una variable suya, `encendidas`, apunta un 0. Las de verdad siguen encendidas.',
              visto: { ejemplo: 'nucleo-y-privilegios/enganar', linea: 'tras cli, encendidas = 0' },
            },
          ],
          relaciones: [
            {
              con: `shadow/${VE}`,
              explicacion: 'La otra manera de decir que no, con un número que se puede leer.',
            },
          ],
          citas: [{ recurso: SDM, lugar: '«Event 13», págs. 7-44 y 7-45' }],
        },
      ],
    },
    {
      id: 'popfq',
      rotulo: 'Apagarlas con `popfq`',
      causa:
        'La instrucción carga de una vez todas las banderas que hay en la pila. El bit 9 es el de las interrupciones, así que se puede intentar apagarlas sin ejecutar `cli`.',
      cuando: 'Si el bit 9 que carga es el que ya había, no hay ninguna diferencia que notar.',
      relaciones: [{ con: 'cli', explicacion: 'El mismo bit, con una negativa que sí se nota.' }],
      celdas: [
        {
          columna: IMPIDE,
          causa:
            'El procesador hace la misma comparación que con `cli`. Aquí el resultado es dejar como estaban el bit 9 y el IOPL, y cargar los que son del programa.',
          sinEllo: 'Si el bit cambiara, sería otra manera de hacer lo que `cli` tiene prohibido.',
          casos: [
            {
              cuando: 'Se intenta subir el IOPL, que son los bits 12 y 13',
              pasa: 'Siguen valiendo 0. Si se pudiera, `cli` dejaría de estar prohibida.',
              visto: intento('popfq, bits 12 y 13 a uno    sigue, y los bits valen 0'),
            },
          ],
          relaciones: [
            { con: `cli/${IMPIDE}`, explicacion: 'Los dos números que se comparan, y de dónde salen.' },
          ],
          citas: [
            { recurso: SDM, lugar: '§2.3, pág. 2-10' },
            { recurso: 'intel-2026-sdm-vol1', lugar: '§20.5.1' },
          ],
        },
        {
          columna: VE,
          causa:
            'La instrucción termina con normalidad. No hay excepción, y el núcleo no se entera de nada. El programa solo lo descubre si vuelve a leer las banderas.',
          sinEllo:
            'Si el procesador avisara, el programa sabría que no ha funcionado. Y quien quisiera ejecutar un sistema operativo dentro de otro lo tendría más fácil.',
          casos: [
            {
              cuando: 'Pone a cero el bit 9 y lo vuelve a leer',
              pasa: 'Sigue valiendo 1.',
              visto: intento('popfq, bit 9 a cero          sigue, y el bit 9 vale 0x1'),
            },
            {
              cuando: 'Pone a uno el bit 0, el del acarreo',
              pasa: 'Cambia, porque es del programa. Por eso no se puede prohibir la instrucción entera.',
              visto: intento('popfq, bit 0 a uno           sigue, y el bit 0 vale 0x1'),
            },
          ],
          relaciones: [
            {
              con: `sidt/${VE}`,
              explicacion:
                'En las dos el programa sigue con una idea falsa. Aquí la deja el procesador, y allí la escribe el núcleo.',
            },
          ],
        },
      ],
    },
    {
      id: 'lretq',
      rotulo: 'Ponerse el nivel 0 con `lretq`',
      causa:
        'Es una vuelta de función que saca de la pila, además de la dirección, un `cs` nuevo. Los dos bits bajos de `cs` son el nivel, y el programa ha dejado ahí dos ceros.',
      cuando: 'Se comprueba al sacar `cs` de la pila, antes de saltar.',
      relaciones: [{ con: 'shadow', explicacion: 'Con el nivel 0 ya no haría falta pedir los archivos.' }],
      celdas: [
        {
          columna: IMPIDE,
          causa:
            'Una vuelta de este tipo puede dejar igual el número del nivel o subirlo, y este lo baja de 3 a 0. El procesador lo ve antes de saltar.',
          sinEllo:
            'La línea siguiente del programa se ejecutaría en el nivel 0, y a partir de ahí no lo pararía ninguna de las demás filas.',
          casos: [
            {
              cuando: 'Pide `0x33`, el que ya tenía',
              pasa: 'Funciona y el programa sigue igual. Con esta instrucción se puede volver, pero no ganar permisos.',
              visto: intento('lretq con cs = 0x33          sigue, y cs vale 0x33'),
            },
            {
              cuando: 'La ejecuta el núcleo, que está en el 0, pidiendo el 3',
              pasa: 'El manual lo permite, porque es perder permisos. No lo hemos ejecutado.',
              visto: null,
            },
          ],
          relaciones: [
            { con: `cli/${IMPIDE}`, explicacion: 'Si este intento saliera bien, `cli` dejaría de fallar.' },
          ],
          citas: [{ recurso: SDM, lugar: '§6.8.6, pág. 6-20, y §8.5.2, pág. 8-20' }],
        },
        {
          columna: VE,
          causa:
            'Muere en esa instrucción y no llega a la siguiente. La señal es la misma que con `cli`, y el camino hasta ella también.',
          casos: [
            {
              cuando: 'Pide `0x30`, que termina en dos ceros',
              pasa: 'Recibe la señal 11.',
              visto: intento('lretq con cs = 0x30          señal 11, código 128, dirección (nil)'),
            },
          ],
          relaciones: [{ con: `cli/${VE}`, explicacion: 'El camino, desde el procesador hasta la señal.' }],
        },
      ],
    },
    {
      id: 'out',
      rotulo: 'Mandar una orden a un puerto con `out`',
      causa:
        'A algunos aparatos se les habla por un número de puerto. En un PC con un controlador de disco antiguo, el `0x1f7` es el de las órdenes, y el programa intenta darle una sin pasar por el núcleo.',
      cuando:
        'Se para antes de que la orden salga del procesador. El aparato no se entera de que alguien lo ha intentado.',
      relaciones: [
        {
          con: 'shadow',
          explicacion: 'El mismo objetivo, llegar a unos datos del disco. Aquí lo impide el procesador.',
        },
      ],
      celdas: [
        {
          columna: IMPIDE,
          causa:
            'Primero, la comparación de `cli`. Como no pasa, el procesador busca un mapa con un bit por puerto. Linux solo se lo da a los programas que han conseguido permiso con `ioperm`. Este no lo tiene, y sin mapa están prohibidos todos los puertos.',
          sinEllo:
            'Al disco le llegaría la orden de escribir, y el controlador no sabe quién se la da. Cualquier programa podría escribir encima de cualquier archivo.',
          casos: [
            {
              cuando: 'Pide permiso antes para ese puerto, con `ioperm`',
              pasa: 'El núcleo contesta con el error 1, `EPERM`, porque quien lo pide no es el administrador. A él le daría el mapa, con ese puerto permitido y los demás no.',
              visto: intento('ioperm del puerto 0x1f7      sigue, devuelve -1 con errno 1'),
            },
          ],
          relaciones: [{ con: `cli/${IMPIDE}`, explicacion: 'La primera comparación, con sus dos números.' }],
          citas: [{ recurso: 'intel-2026-sdm-vol1', lugar: '§20.5.1 y §20.5.2' }],
        },
        {
          columna: VE,
          causa: 'Muere con la misma señal que `cli` y por el mismo camino.',
          casos: [
            {
              cuando: 'Escribe en el puerto',
              pasa: 'Recibe la señal 11.',
              visto: intento('out al puerto 0x1f7          señal 11, código 128, dirección (nil)'),
            },
            {
              cuando: 'Solo quiere leerlo, con `in`',
              pasa: 'Lo mismo. Leer un puerto también puede cambiar el estado del aparato.',
              visto: intento('in del puerto 0x1f7          señal 11, código 128, dirección (nil)'),
            },
          ],
          relaciones: [{ con: `cli/${VE}`, explicacion: 'El camino, desde el procesador hasta la señal.' }],
        },
      ],
    },
    {
      id: 'rdtsc',
      rotulo: 'Leer el contador con `rdtsc`',
      causa:
        'El procesador lleva un contador que no para de subir, y esta instrucción lo lee. Es el reloj más fino que tiene un programa.',
      cuando:
        'El permiso es de cada programa. El núcleo lo cambia al pasar de uno que ha pedido que se lo prohíban a otro que no.',
      relaciones: [
        {
          con: `sidt/${VE}`,
          explicacion: 'Con este contador puede sospechar el programa que allí le han mentido.',
        },
      ],
      celdas: [
        {
          columna: IMPIDE,
          causa:
            'Depende de un bit del registro `cr4`, el TSD. Con el bit a cero la ejecuta cualquiera, y con el bit a uno, solo el nivel 0. Linux lo deja a cero mientras el programa no pida otra cosa.',
          sinEllo:
            'Nadie podría quitarle a un programa un reloj tan fino. Con él se distingue si un dato estaba en la caché, que es lo que mide un ataque como Spectre.',
          relaciones: [
            {
              con: `sidt/${IMPIDE}`,
              explicacion:
                'Otro bit de `cr4` que elige el núcleo. Aquel lo pone y este lo suele dejar a cero.',
            },
          ],
          citas: [{ recurso: SDM, lugar: '§2.5, pág. 2-21' }],
        },
        {
          columna: VE,
          causa:
            'Con el bit a cero, el procesador deja el contador en dos registros y el programa sigue. Con el bit a uno se niega, igual que con `cli`.',
          casos: [
            {
              cuando: 'El programa no ha pedido nada',
              pasa: 'Lee el contador y sigue.',
              visto: intento('rdtsc                        sigue'),
            },
            {
              cuando: 'Ha pedido con `prctl` que se lo prohíban',
              pasa: 'El núcleo pone el bit cada vez que le toca correr a este programa. La siguiente lectura lo mata.',
              visto: intento('rdtsc tras pedir el bit      señal 11, código 128, dirección (nil)'),
            },
          ],
          relaciones: [{ con: `cli/${VE}`, explicacion: 'El camino, desde el procesador hasta la señal.' }],
        },
      ],
    },
    {
      id: 'sidt',
      rotulo: 'Leer con `sidt` dónde está la tabla del núcleo',
      causa:
        'La instrucción deja en la memoria del programa la dirección de la tabla de puertas, la que dice por dónde se entra en el núcleo.',
      cuando:
        'Solo está reservada en los procesadores que tienen el bit que lo permite. En los demás funciona, y enseña la dirección verdadera.',
      relaciones: [
        { con: 'rdtsc', explicacion: 'También depende de un bit de `cr4`, y esa se suele dejar libre.' },
      ],
      celdas: [
        {
          columna: IMPIDE,
          causa:
            'El bit se llama UMIP y está en `cr4`. Linux lo pone al arrancar, y con él la instrucción solo funciona en el nivel 0. El procesador se niega, y el núcleo decide qué hacer con el programa.',
          sinEllo:
            'El programa tendría la dirección verdadera de la tabla, un buen punto de partida para atacar al núcleo.',
          casos: [
            {
              cuando: 'Usa una de sus hermanas: `sgdt`, `sldt`, `smsw` o `str`',
              pasa: 'El mismo bit las prohíbe a todas y Linux también contesta por ellas. A `sgdt` le da otra dirección inventada.',
              visto: intento('sgdt                         sigue, y la tabla está en 0xfffffffffffe0000'),
            },
          ],
          relaciones: [
            {
              con: `cli/${IMPIDE}`,
              explicacion: 'Allí el procesador compara niveles sin que nadie haya puesto un bit para eso.',
            },
          ],
          citas: [{ recurso: SDM, lugar: '§2.5 y §7.15, pág. 7-44' }],
        },
        {
          columna: VE,
          causa:
            'Con la señal morirían también los programas que usan la instrucción de buena fe, como Wine. Así que Linux contesta con una dirección inventada, que es siempre la misma.',
          despues: [
            'El procesador entra en el núcleo por la puerta 13, igual que con `cli`.',
            'El núcleo mira qué instrucción ha sido y la reconoce.',
            'Escribe la respuesta en la memoria del programa y lo adelanta hasta la instrucción siguiente.',
          ],
          casos: [
            {
              cuando: 'Lee la dirección',
              pasa: 'Recibe una constante.',
              visto: intento('sidt                         sigue, y la tabla está en 0xffffffffffff0000'),
            },
            {
              cuando: 'Mide lo que tarda',
              pasa: 'Guardar `cs`, que no pasa por el núcleo, cuesta 40. Esto cuesta setenta veces más.',
              visto: {
                ejemplo: 'nucleo-y-privilegios/tabla-inventada',
                linea: 'guardar la tabla cuesta 2880',
              },
            },
          ],
          relaciones: [
            {
              con: `cli/${VE}`,
              explicacion: 'La misma excepción. Lo que cambia es lo que decide el núcleo.',
            },
          ],
        },
      ],
    },
    {
      id: 'shadow',
      rotulo: 'Abrir `/etc/shadow`',
      causa:
        'Ahí están las huellas de las contraseñas de todos los usuarios. El programa entra en el núcleo por la puerta de las peticiones, como haría para abrir cualquier otro archivo.',
      cuando:
        'Se comprueba al abrirlo, y solo entonces. Con el archivo ya abierto no se vuelve a preguntar, aunque alguien cambie los permisos.',
      relaciones: [{ con: 'out', explicacion: 'El otro camino hacia el mismo disco.' }],
      celdas: [
        {
          columna: IMPIDE,
          causa:
            'Una comparación escrita en C dentro del núcleo. Mira qué usuario lo pide, de quién es el archivo y qué permisos tiene. El procesador no participa, porque el programa no ha ejecutado nada prohibido.',
          sinEllo:
            'Cualquier usuario podría probar contraseñas contra esas huellas sin prisa. Detrás no hay nada más que lo pare, porque para el procesador esos bytes son como los demás.',
          casos: [
            {
              cuando: 'Abre para leer `/etc/passwd`, que está al lado y puede leer cualquiera',
              pasa: 'El núcleo hace las mismas preguntas y contesta que sí.',
              visto: intento('abrir /etc/passwd            sigue, y le han dicho que sí'),
            },
            {
              cuando: 'Lo pide el administrador',
              pasa: 'Lo abre, porque para él el núcleo se salta esta comparación. No lo hemos ejecutado.',
              visto: null,
            },
          ],
          relaciones: [
            {
              con: `out/${IMPIDE}`,
              explicacion: 'Si `out` funcionara, esta comparación no serviría de nada.',
            },
          ],
          citas: [{ recurso: '03-paper-1974-ritchie-unix-1974', lugar: '§3.5' }],
        },
        {
          columna: VE,
          causa:
            'El núcleo contesta −13. La biblioteca de C mira si la respuesta está entre −4095 y −1, que son los números reservados para los errores. Como lo está, deja el 13 en `errno` y le devuelve al programa un −1.',
          casos: [
            {
              cuando: 'No tiene permiso',
              pasa: '`errno` vale 13, `EACCES`.',
              visto: intento('abrir /etc/shadow            sigue, devuelve -1 con errno 13'),
            },
            {
              cuando: 'El archivo no existe',
              pasa: '`errno` vale 2, `ENOENT`. Quien solo mire el −1 no puede distinguirlos.',
              visto: intento('abrir /etc/no-existe         sigue, devuelve -1 con errno 2'),
            },
          ],
          relaciones: [
            {
              con: `cli/${VE}`,
              explicacion: 'Allí no hay respuesta que mirar, porque no había ninguna petición.',
            },
          ],
          citas: [{ recurso: 'system-v-2025-amd64-psabi', lugar: 'apéndice A.2.1' }],
        },
      ],
    },
  ],
};

export default tabla;
