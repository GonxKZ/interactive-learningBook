import type { Lamina } from '#dominio/anatomia/lamina.ts';

const arm = (lugar: string) => ({ recurso: 'arm-2010-cortex-m4-dgug', lugar });
const st = (lugar: string) => ({ recurso: 'st-2020-pm0214-stm32-cortex-m4', lugar });
const brown = (lugar: string) => ({ recurso: 'brown-2016-discovering-stm32', lugar });
const execve = (lugar: string) => ({ recurso: '03-especificacion-2025-man-man2_execve', lugar });
const introduccion = (lugar: string) => ({ recurso: '03-libro-2023-ostep-02-intro', lugar });
const turnos = (lugar: string) => ({ recurso: '03-libro-2023-ostep-06-cpu-mechanisms', lugar });
const informe = (lugar: string) => ({ recurso: '07-spec-2006-iso-tr18015', lugar });

const TRAZA = 'en el ejemplo `sin-sistema-operativo/antes-de-main`, con GCC 15 y Linux en x86-64';
const DEL_CHIP = 'como en el STM32F100';

const lamina: Lamina = {
  id: 'lam-con-y-sin-sistema',
  titulo: 'El mismo programa, con Linux debajo y sin nada debajo',
  pregunta: '¿Quién hace en el chip lo que en tu ordenador hace el sistema operativo?',
  omite: [
    'Las hojas están a escala, y es la misma en las dos mesas. Cada una son 4 KiB. Los atriles no miden nada, solo dicen quién trabaja ahí.',
    'En el ordenador hay cientos de programas en marcha. Aquí se dibujan el tuyo y otro.',
    'De las páginas del programa salen tres. Sus instrucciones y la biblioteca también están en la memoria, y ocupan muchas más.',
    'Las direcciones del ordenador están recortadas a cuatro cifras. Las de verdad llegan a doce, y la tabla con la que se cambian tiene varios pisos.',
    'El arranque, las ayudas y `main` están grabados en la flash. Tienen cada uno su atril para que se vea quién trabaja.',
    'El chip es el de los ejemplos del capítulo, un Cortex-M4 con las memorias de un STM32F100, que en realidad lleva un Cortex-M3.',
    'El programa cambia de un caso a otro. Unas veces escribe una línea, otras copia una caja o la dibuja en una pantalla.',
    'No sale lo que hace el propio Linux desde que se enciende el ordenador, que también es largo.',
  ],
  fuentes: [
    arm(
      '§2.1, pp. 2-2 a 2-7; §2.2.3 y tabla 2-11, p. 2-14; §2.3.1, p. 2-22; §2.4, pp. 2-30 y 2-31; §4.5, p. 4-37',
    ),
    st('§4.2, pp. 193-196 y 199'),
    brown('cap. 2, pp. 31 y 36'),
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§9.1.2, p. 238' },
    {
      recurso: 'cpq-2026-bare-metal-guide',
      lugar: '«Memory and registers», «Flash firmware» y «Redirect printf() to UART»',
    },
    { recurso: 'memfault-2019-zero-to-main-1', lugar: 'introducción' },
    execve('«Description»'),
    introduccion('pp. 12-16'),
    { recurso: '03-libro-2023-ostep-04-cpu-intro', lugar: 'pp. 1 y 4' },
    turnos('§6.2 y §6.3, pp. 3-9; p. 13'),
    { recurso: '03-libro-2023-ostep-16-vm-segmentation', lugar: 'p. 9' },
    { recurso: '03-libro-2023-ostep-18-vm-paging', lugar: 'p. 12' },
    { recurso: '03-libro-2023-ostep-19-vm-tlbs', lugar: 'p. 1' },
    { recurso: '03-libro-2023-ostep-23-vm-complete', lugar: 'p. 7' },
    { recurso: '03-libro-2023-ostep-36-file-devices', lugar: '§36.6, p. 8' },
    informe('§7.1.1, pp. 82-84'),
  ],
  piezas: [
    {
      id: 'ordenador',
      padre: null,
      nombre: 'Tu ordenador',
      categoria: 'implementacion',
      queEs: 'Una máquina en la que los programas llegan, corren un rato y se van.',
      porQue: 'Sirve para muchos programas de muchas personas, así que alguien tiene que repartirla.',
    },
    {
      id: 'ordenador/disco',
      padre: 'ordenador',
      nombre: 'Ejecutable en el disco',
      categoria: 'observacion',
      queEs:
        'El archivo que dejó el enlazador, con las instrucciones y los valores con los que empiezan las variables.',
      porQue: 'Ahí espera el programa mientras no está en marcha.',
      sinElla: 'No habría nada que poner en marcha.',
      cifras: [{ nombre: 'Ocupa', valor: '15\u202f960 bytes', categoria: 'observacion', matiz: TRAZA }],
    },
    {
      id: 'ordenador/linux',
      padre: 'ordenador',
      nombre: 'Linux',
      ingles: 'operating system',
      categoria: 'implementacion',
      termino: 'sistema-operativo',
      capitulo: 'nucleo-y-privilegios',
      queEs: 'El sistema operativo. Lee el ejecutable, le da memoria y una pila, y reparte el procesador.',
      porQue: 'Los programas no se conocen entre sí, y alguien tiene que evitar que se estorben.',
      sinElla:
        'El programa tendría que hacer todo eso por su cuenta, que es lo que pasa en la mesa del chip.',
      cita: introduccion('pp. 14-15'),
    },
    {
      id: 'ordenador/memoria',
      padre: 'ordenador',
      nombre: 'La memoria del programa',
      categoria: 'implementacion',
      termino: 'pagina',
      capitulo: 'memoria-virtual',
      queEs: 'Las páginas que le ha dado Linux. Unas son para las variables y otras, para la pila.',
      porQue: 'Con trozos del mismo tamaño, cualquiera que esté libre le sirve a cualquier programa.',
      sinElla: 'El programa no tendría dónde guardar ni una variable.',
      cifras: [
        {
          nombre: 'Cada página',
          valor: '4096 bytes',
          categoria: 'implementacion',
          matiz: 'las corrientes, en x86-64',
        },
      ],
      cita: execve('«Description»'),
    },
    {
      id: 'ordenador/mmu',
      padre: 'ordenador',
      nombre: 'MMU',
      ingles: 'memory management unit',
      categoria: 'implementacion',
      termino: 'mmu',
      capitulo: 'memoria-virtual',
      queEs:
        'El circuito que cambia cada dirección del programa por la de la memoria en la que está de verdad.',
      porQue: 'Con él, cada programa tiene unas direcciones que son solo suyas.',
      sinElla: 'Un puntero perdido podría escribir en la memoria de otro programa.',
      cita: introduccion('pp. 15-16'),
    },
    {
      id: 'ordenador/cargador',
      padre: 'ordenador',
      nombre: 'Cargador',
      ingles: 'dynamic loader',
      categoria: 'implementacion',
      termino: 'cargador',
      capitulo: 'del-archivo-al-proceso',
      queEs:
        'Un programa auxiliar que busca la biblioteca de C y la coloca en la memoria antes de que empiece el tuyo.',
      porQue: 'Así cada ejecutable no tiene que llevar dentro su propia copia de la biblioteca.',
      sinElla: 'La primera llamada a `printf` no llevaría a ninguna parte.',
      cifras: [
        {
          nombre: 'Llamadas al sistema que hace',
          valor: '29',
          categoria: 'observacion',
          matiz: `de las 33 que hay antes de la primera letra, ${TRAZA}`,
        },
      ],
      cita: execve('«Description»'),
    },
    {
      id: 'ordenador/biblioteca',
      padre: 'ordenador',
      nombre: 'Biblioteca de C',
      ingles: 'C library',
      categoria: 'observacion',
      termino: 'biblioteca-estandar',
      queEs: '`printf`, `malloc`, `memcpy` y muchas funciones más que el programa usa sin haberlas escrito.',
      porQue: 'Casi todos los programas las necesitan, y así se escriben una vez.',
      sinElla: 'El programa no enlazaría, aunque no nombre ninguna de sus funciones.',
      cifras: [
        { nombre: 'Ocupa', valor: '2\u202f190\u202f608 bytes', categoria: 'observacion', matiz: TRAZA },
      ],
    },
    {
      id: 'ordenador/programa',
      padre: 'ordenador',
      nombre: 'El programa en marcha',
      ingles: 'process',
      categoria: 'implementacion',
      termino: 'proceso',
      capitulo: 'procesos',
      queEs: '`main` y las funciones que has escrito.',
      porQue: 'Es para lo que se ha montado todo lo demás.',
    },
    {
      id: 'chip',
      padre: null,
      nombre: 'Un chip sin sistema operativo',
      ingles: 'microcontroller',
      categoria: 'implementacion',
      termino: 'microcontrolador',
      queEs: 'Un microcontrolador con un solo programa, que está grabado dentro y no se va nunca.',
      porQue: 'Hace siempre lo mismo, así que no necesita que nadie reparta nada.',
      cita: brown('cap. 2, p. 31'),
    },
    {
      id: 'chip/flash',
      padre: 'chip',
      nombre: 'Flash',
      ingles: 'flash memory',
      categoria: 'implementacion',
      termino: 'memoria-flash',
      queEs: 'La memoria en la que se grabó el programa antes de encender.',
      porQue:
        'Hace de disco. El procesador ejecuta las instrucciones desde aquí, sin copiarlas a otro sitio.',
      sinElla: 'Al encender no habría programa.',
      cifras: [
        {
          nombre: 'Mide',
          valor: '128 KiB',
          categoria: 'implementacion',
          matiz: DEL_CHIP,
          cita: brown('cap. 2, p. 31'),
        },
      ],
      cita: brown('cap. 2, p. 31'),
    },
    {
      id: 'chip/dos-palabras',
      padre: 'chip/flash',
      nombre: 'Las dos primeras palabras',
      categoria: 'implementacion',
      capitulo: 'arranque-sin-sistema',
      queEs: 'Dónde empieza la pila y dónde está la primera instrucción.',
      porQue: 'Es lo único que el procesador lee por su cuenta al encenderse.',
      sinElla: 'El procesador no sabría por dónde empezar.',
      cita: arm('§2.1, p. 2-4'),
    },
    {
      id: 'chip/arranque',
      padre: 'chip',
      nombre: 'Código de arranque',
      ingles: 'startup code',
      categoria: 'implementacion',
      capitulo: 'arranque-sin-sistema',
      queEs: 'Unas líneas que preparan las variables y llaman a `main`.',
      porQue: 'Hacen lo que en el ordenador hacen Linux y el cargador, y las tiene que poner el programa.',
      sinElla: '`main` empezaría con ruido en las variables.',
    },
    {
      id: 'chip/sram',
      padre: 'chip',
      nombre: 'SRAM',
      categoria: 'implementacion',
      queEs: 'La memoria de las variables, que se llenan desde abajo, y de la pila, que baja desde arriba.',
      porQue: 'Es la única memoria del chip que se puede cambiar deprisa.',
      sinElla: 'No habría variables, ni llamadas a funciones que guarden algo en la pila.',
      cifras: [
        {
          nombre: 'Mide',
          valor: '8 KiB',
          categoria: 'implementacion',
          matiz: DEL_CHIP,
          cita: brown('cap. 2, p. 31'),
        },
      ],
      cita: brown('cap. 2, p. 31'),
    },
    {
      id: 'chip/ayudas',
      padre: 'chip',
      nombre: 'Funciones de ayuda',
      categoria: 'abi',
      queEs: '`__aeabi_memcpy4` y las demás que el compilador llama sin decirlo.',
      porQue: 'Aquí no hay biblioteca, y el compilador cuenta con ellas igual.',
      sinElla: 'El programa no enlazaría.',
    },
    {
      id: 'chip/perifericos',
      padre: 'chip',
      nombre: 'Periféricos',
      ingles: 'peripherals',
      categoria: 'implementacion',
      termino: 'periferico',
      capitulo: 'registros-del-hardware',
      queEs: 'Los circuitos que tocan lo de fuera, como las patas, los relojes y los cables de datos.',
      porQue: 'Así el programa los maneja él mismo, leyendo y escribiendo en sus direcciones.',
      sinElla: 'El programa haría cuentas y nadie se enteraría.',
      cita: arm('§2.2, p. 2-12'),
    },
    {
      id: 'chip/mpu',
      padre: 'chip',
      nombre: 'MPU, si la hay',
      ingles: 'memory protection unit',
      categoria: 'implementacion',
      termino: 'mpu',
      queEs: 'Ocho regiones con permisos. Prohíbe accesos y no cambia ninguna dirección.',
      porQue: 'Es lo más parecido a la protección del ordenador que cabe en un chip así.',
      sinElla: 'Un puntero perdido escribe donde caiga, si en esa dirección hay memoria.',
      cita: arm('§4.5, p. 4-37'),
    },
    {
      id: 'chip/main',
      padre: 'chip',
      nombre: '`main` y lo demás',
      categoria: 'implementacion',
      queEs: 'El programa propiamente dicho.',
      porQue: 'Da vueltas en un bucle hasta que se corta la corriente, porque no hay adónde volver.',
    },
  ],
  relaciones: [
    {
      tipo: 'equivale',
      desde: 'ordenador/disco',
      hacia: 'chip/flash',
      explicacion: 'Las dos guardan el programa sin corriente. De la flash se ejecuta directamente.',
    },
    {
      tipo: 'equivale',
      desde: 'ordenador/memoria',
      hacia: 'chip/sram',
      explicacion:
        'Donde están las variables y la pila. A la del programa le van poniendo páginas, y la del chip es la que hay.',
    },
    {
      tipo: 'equivale',
      desde: 'ordenador/cargador',
      hacia: 'chip/arranque',
      explicacion: 'Lo que tiene que estar hecho antes de `main`. En el chip lo escribes tú.',
    },
    {
      tipo: 'equivale',
      desde: 'ordenador/biblioteca',
      hacia: 'chip/ayudas',
      explicacion: 'Lo que el compilador da por hecho. En el chip hay que añadir solo lo que haga falta.',
    },
    {
      tipo: 'equivale',
      desde: 'ordenador/programa',
      hacia: 'chip/main',
      explicacion:
        'Las mismas funciones. Las que solo calculan se pueden probar en el ordenador, aunque en el chip el resultado puede cambiar. Al final del capítulo hay una.',
    },
    {
      tipo: 'alimenta',
      desde: 'ordenador/disco',
      hacia: 'ordenador/linux',
      explicacion: 'Linux lee de aquí los trozos del programa y los coloca en la memoria.',
      cita: execve('«Description»'),
    },
    {
      tipo: 'posee',
      desde: 'ordenador/linux',
      hacia: 'ordenador/memoria',
      explicacion: 'Reparte las páginas, y las recoge cuando el programa acaba.',
    },
    {
      tipo: 'controla',
      desde: 'ordenador/linux',
      hacia: 'ordenador/mmu',
      explicacion: 'Escribe la tabla que la MMU consulta. El programa no la puede tocar.',
    },
    {
      tipo: 'controla',
      desde: 'ordenador/linux',
      hacia: 'ordenador/programa',
      explicacion: 'Le da el procesador, y el reloj se lo quita para que pueda usarlo otro.',
      cita: turnos('§6.3, p. 8'),
    },
    {
      tipo: 'precede',
      desde: 'ordenador/linux',
      hacia: 'ordenador/cargador',
      explicacion: 'La primera instrucción a la que salta Linux es del cargador.',
      cita: execve('«Description»'),
    },
    {
      tipo: 'precede',
      desde: 'ordenador/cargador',
      hacia: 'ordenador/programa',
      explicacion: 'El programa empieza cuando la biblioteca está en su sitio.',
    },
    {
      tipo: 'necesita',
      desde: 'ordenador/programa',
      hacia: 'ordenador/biblioteca',
      explicacion: 'Aunque solo use `printf`.',
    },
    {
      tipo: 'necesita',
      desde: 'ordenador/programa',
      hacia: 'ordenador/memoria',
      explicacion: 'Guarda en ella sus variables, y la pila de cada llamada.',
    },
    {
      tipo: 'traduce',
      desde: 'ordenador/mmu',
      hacia: 'ordenador/programa',
      explicacion: 'Cambia la página de cada dirección que usa, en cada lectura y en cada escritura.',
    },
    {
      tipo: 'protege',
      desde: 'ordenador/mmu',
      hacia: 'ordenador/memoria',
      explicacion: 'Lo que no está en la tabla de un programa no lo puede alcanzar.',
    },
    {
      tipo: 'apunta',
      desde: 'chip/dos-palabras',
      hacia: 'chip/arranque',
      explicacion: 'La segunda palabra es su dirección.',
      cita: arm('§2.1, p. 2-4'),
    },
    {
      tipo: 'apunta',
      desde: 'chip/dos-palabras',
      hacia: 'chip/sram',
      explicacion: 'La primera palabra es el sitio donde empieza la pila.',
      cita: arm('§2.1, p. 2-4'),
    },
    {
      tipo: 'alimenta',
      desde: 'chip/arranque',
      hacia: 'chip/sram',
      explicacion: 'Le lleva los valores con los que empiezan las variables, y pone a cero las demás.',
    },
    {
      tipo: 'copia',
      desde: 'chip/sram',
      hacia: 'chip/flash',
      explicacion: 'Las variables que no empiezan en cero están en las dos, y solo la de la SRAM cambia.',
      cita: informe('§7.1.1, p. 82'),
    },
    {
      tipo: 'precede',
      desde: 'chip/arranque',
      hacia: 'chip/main',
      explicacion: 'Primero las variables y después `main`.',
    },
    {
      tipo: 'necesita',
      desde: 'chip/main',
      hacia: 'chip/ayudas',
      explicacion: 'En cuanto copia una caja entera con un `=`.',
    },
    {
      tipo: 'controla',
      desde: 'chip/main',
      hacia: 'chip/perifericos',
      explicacion: 'Sin pedir permiso a nadie.',
    },
    {
      tipo: 'controla',
      desde: 'chip/main',
      hacia: 'chip/mpu',
      explicacion: 'La enciende y elige sus regiones. Si no lo hace él, no lo hace nadie.',
    },
    {
      tipo: 'protege',
      desde: 'chip/mpu',
      hacia: 'chip/sram',
      explicacion: 'Solo si el programa la ha encendido y le ha dicho qué prohibir.',
      cita: st('§4.2, p. 193'),
    },
  ],
  recorridos: [
    {
      id: 'en-el-ordenador',
      titulo: 'Desde que pulsas Intro hasta `main`',
      pasos: [
        {
          pieza: 'ordenador/disco',
          texto: 'El programa es un archivo de 15\u202f960 bytes, guardado como cualquier otro.',
        },
        {
          pieza: 'ordenador/linux',
          texto: 'Linux lo abre y mira qué trozos tiene y en qué dirección quiere cada uno.',
        },
        {
          pieza: 'ordenador/memoria',
          texto: 'Le da unas páginas para las variables y otras para la pila.',
        },
        {
          pieza: 'ordenador/cargador',
          texto:
            'Las primeras instrucciones que se ejecutan son del cargador, que hace 29 llamadas a Linux para prepararlo todo.',
        },
        {
          pieza: 'ordenador/biblioteca',
          texto: 'Casi todas son para esto, para tener en la memoria la biblioteca de C, con su `printf`.',
        },
        {
          pieza: 'ordenador/programa',
          texto: 'Con todo en su sitio empieza el programa, y enseguida la primera línea de `main`.',
        },
      ],
    },
    {
      id: 'turnos',
      titulo: 'Un procesador para muchos programas',
      pasos: [
        {
          pieza: 'ordenador/programa',
          texto: 'El procesador está ejecutando tu programa. En él, ahora mismo, Linux no hace nada.',
        },
        {
          pieza: 'ordenador/linux',
          texto: 'Salta el reloj. El procesador deja el programa a medias y pasa a ejecutar a Linux.',
        },
        {
          pieza: 'ordenador/linux',
          texto: 'Linux apunta por dónde iba el tuyo y le da el turno a otro. El tuyo espera.',
        },
        {
          pieza: 'ordenador/programa',
          texto: 'Cuando le vuelve a tocar, sigue por la instrucción siguiente, sin saber que ha esperado.',
        },
      ],
    },
    {
      id: 'escribir-una-linea',
      titulo: 'De `printf` a la pantalla',
      pasos: [
        { pieza: 'ordenador/programa', texto: '`main` llama a `printf` con el dibujo de la caja.' },
        {
          pieza: 'ordenador/biblioteca',
          texto: '`printf` junta los once caracteres y se los da a Linux con `write`.',
        },
        {
          pieza: 'ordenador/linux',
          texto: 'Linux los lleva a la pantalla. El programa no la ha tocado en ningún momento.',
        },
      ],
    },
    {
      id: 'leer-una-variable',
      titulo: 'La misma lectura en las dos máquinas',
      pasos: [
        {
          pieza: 'ordenador/programa',
          texto:
            'El programa quiere leer `quietas`, la variable que va detrás de la caja. Para él está en `0x4840`.',
        },
        {
          pieza: 'ordenador/mmu',
          texto:
            'En la tabla pone que su página 4 es la 9 de la memoria. La MMU cambia esa cifra y deja las otras tres.',
        },
        {
          pieza: 'ordenador/memoria',
          texto: 'La lectura llega a `0x9840`, un número que el programa no ve nunca.',
        },
        { pieza: 'chip/main', texto: 'En el chip, `quietas` está en `0x20000800`.' },
        {
          pieza: 'chip/sram',
          texto: 'La lectura llega a `0x20000800`. Por el camino no hay quien cambie el número.',
        },
      ],
    },
    {
      id: 'la-pila-crece',
      titulo: 'La pila pide otra página',
      pasos: [
        {
          pieza: 'ordenador/programa',
          texto:
            '`dibujar` prepara una pantalla de 6144 bytes en la pila y escribe en `0xE7F0`, donde no había llegado nunca.',
        },
        {
          pieza: 'ordenador/mmu',
          texto: 'La página E no está en la tabla. La MMU no sigue y avisa a Linux.',
        },
        {
          pieza: 'ordenador/memoria',
          texto: 'Linux ve que la pila todavía puede crecer, y pone ahí una página llena de ceros.',
        },
        {
          pieza: 'ordenador/programa',
          texto: 'La misma instrucción se repite, y esta vez escribe. El programa no ha notado nada.',
        },
      ],
    },
    {
      id: 'la-pila-se-acaba',
      titulo: 'Una función que no deja de llamarse',
      pasos: [
        {
          pieza: 'ordenador/programa',
          texto: 'Una función se llama a sí misma sin parar, y cada llamada deja 16 bytes en la pila.',
        },
        {
          pieza: 'ordenador/memoria',
          texto: 'Linux va poniendo páginas, hasta que son 2048. Ahí está el límite de los 8 MiB.',
        },
        {
          pieza: 'ordenador/linux',
          texto: 'La siguiente ya no la pone. Acaba con el programa, y los demás continúan.',
        },
      ],
    },
    {
      id: 'un-puntero-perdido',
      titulo: 'Escribir a través de un puntero nulo',
      pasos: [
        {
          pieza: 'ordenador/programa',
          texto: '`p` es nulo, y `p->v = 1` intenta escribir en la dirección 4.',
        },
        {
          pieza: 'ordenador/mmu',
          texto: 'La página 0 tampoco está en la tabla, y la MMU avisa a Linux.',
        },
        {
          pieza: 'ordenador/linux',
          texto: 'Ahí no tenía que haber nada, así que Linux le manda la señal `SIGSEGV`, que lo mata.',
        },
        {
          pieza: 'ordenador/memoria',
          texto: 'Sus páginas quedan libres para otro. Los demás programas no se han enterado.',
        },
      ],
    },
    {
      id: 'un-puntero-que-cae-cerca',
      titulo: 'Un elemento más allá del final',
      pasos: [
        {
          pieza: 'ordenador/programa',
          texto: 'Las partículas van de la 0 a la 255, y el programa escribe un 5 en la 256.',
        },
        {
          pieza: 'ordenador/memoria',
          texto:
            'Ahí está la variable `quietas`. Como la página es del programa, la MMU deja pasar y Linux no lo ve.',
        },
        {
          pieza: 'chip/sram',
          texto: 'En el chip acaba igual. Ninguna de las dos máquinas mira dónde termina un array.',
        },
      ],
    },
    {
      id: 'sin-la-biblioteca',
      titulo: 'El ordenador no tiene la biblioteca',
      pasos: [
        {
          pieza: 'ordenador/cargador',
          texto: 'En el ejecutable pone que hace falta `libc.so.6`, y el cargador la busca.',
        },
        { pieza: 'ordenador/biblioteca', texto: 'No está en ninguno de los sitios en los que mira.' },
        {
          pieza: 'ordenador/cargador',
          texto: 'Lo escribe en la pantalla y sale con un 127. De `main` no se ha ejecutado nada.',
        },
      ],
    },
    {
      id: 'copiar-una-caja',
      titulo: 'Quién copia una caja entera',
      pasos: [
        {
          pieza: 'ordenador/programa',
          texto: '`copia = original` son 256 bytes, y Clang lo cambia por una llamada a `memcpy`.',
        },
        {
          pieza: 'ordenador/biblioteca',
          texto: '`memcpy` está en la biblioteca de C. No ha hecho falta escribirla.',
        },
        {
          pieza: 'chip/main',
          texto: 'Para el chip hace el mismo cambio, y a la función la llama `__aeabi_memcpy4`.',
        },
        {
          pieza: 'chip/ayudas',
          texto: 'Aquí la tiene que poner quien hace el programa. Con lo que necesita son 34 bytes.',
        },
      ],
    },
    {
      id: 'el-programa-acaba',
      titulo: 'Lo que pasa después de `return 0`',
      pasos: [
        {
          pieza: 'ordenador/programa',
          texto: '`main` termina y vuelve a la función que lo llamó, que es de la biblioteca.',
        },
        {
          pieza: 'ordenador/biblioteca',
          texto: 'Esa función llama a `exit`, que escribe lo que quedara pendiente y avisa a Linux.',
        },
        {
          pieza: 'ordenador/linux',
          texto: 'Linux recoge las páginas, guarda el 0 y le da el procesador a otro.',
        },
        { pieza: 'ordenador/disco', texto: 'El archivo está como estaba, listo para otra vez.' },
      ],
    },
    {
      id: 'grabar-el-programa',
      titulo: 'El programa viaja por un cable',
      pasos: [
        {
          pieza: 'ordenador/disco',
          texto: 'El programa del chip se compila en un ordenador y acaba en un archivo. Son 212 bytes.',
        },
        {
          pieza: 'chip/flash',
          texto: 'Otro programa lo manda por un cable y lo graba en la flash, a partir de `0x08000000`.',
        },
        {
          pieza: 'chip/dos-palabras',
          texto: 'Al encender el chip, el procesador lee lo primero que hay grabado.',
        },
      ],
    },
    {
      id: 'en-el-chip',
      titulo: 'Desde que llega la corriente hasta `main`',
      pasos: [
        { pieza: 'chip/flash', texto: 'El programa ya está en su sitio, porque se grabó antes de encender.' },
        {
          pieza: 'chip/dos-palabras',
          texto:
            'El procesador lee dos palabras. La primera dice dónde empieza la pila y la segunda, por qué instrucción empezar.',
        },
        {
          pieza: 'chip/arranque',
          texto:
            'Esa instrucción es del arranque, que lleva a la SRAM los valores de las variables y pone a cero las demás.',
        },
        { pieza: 'chip/sram', texto: 'En el resto de la SRAM sigue el ruido con el que se encendió.' },
        { pieza: 'chip/main', texto: 'Lo último que hace el arranque es llamar a `main`.' },
      ],
    },
    {
      id: 'sin-el-arranque',
      titulo: '`main` empieza sin que nadie prepare nada',
      pasos: [
        {
          pieza: 'chip/dos-palabras',
          texto: 'En este programa, la segunda palabra lleva a una función que solo llama a `main`.',
        },
        {
          pieza: 'chip/sram',
          texto: 'En el sitio de las variables hay lo que salió al encender, que es ruido.',
        },
        {
          pieza: 'chip/main',
          texto:
            '`pasos` tenía que empezar en 0 y vale 2\u202f127\u202f877\u202f499. El bucle, que va hasta 10, no da ni una vuelta.',
        },
      ],
    },
    {
      id: 'una-tabla-en-las-dos',
      titulo: 'Una tabla que ocupa el doble',
      pasos: [
        {
          pieza: 'chip/flash',
          texto: 'Una tabla de 1024 cuadrados ocupa 4096 bytes, grabados con el programa.',
        },
        {
          pieza: 'chip/arranque',
          texto: 'Como es una variable y podría cambiar, el arranque la copia antes de `main`.',
        },
        { pieza: 'chip/sram', texto: 'Son otros 4096, la mitad de la SRAM.' },
        {
          pieza: 'chip/flash',
          texto: 'Con `const` no hay nada que copiar, y `main` lee la tabla directamente de la flash.',
        },
      ],
    },
    {
      id: 'la-pila-no-cabe',
      titulo: 'A la pila le faltan doce bytes',
      pasos: [
        {
          pieza: 'chip/main',
          texto: '`main` llama a `dibujar`, que baja la pila 6152 bytes para preparar la pantalla.',
        },
        {
          pieza: 'chip/sram',
          texto: 'Con los 2052 de las variables son 8204, y hay 8192. Los 12 que faltan se pisan.',
        },
        {
          pieza: 'chip/sram',
          texto: 'Al poner la pantalla a cero se borra la última partícula, la 255.',
        },
        {
          pieza: 'chip/main',
          texto: 'Nadie ha avisado, y `main` cuenta una partícula quieta donde no había ninguna.',
        },
      ],
    },
    {
      id: 'con-la-mpu',
      titulo: 'Una franja prohibida en el camino de la pila',
      pasos: [
        {
          pieza: 'chip/mpu',
          texto: 'Antes de dibujar, `main` prohíbe tocar 32 bytes, a partir de `0x20000820`.',
        },
        { pieza: 'chip/main', texto: 'Llama a `dibujar`, y la pila baja como antes.' },
        {
          pieza: 'chip/mpu',
          texto: 'En cuanto escribe en esa franja, la MPU no lo deja pasar y el procesador da un fallo.',
        },
        {
          pieza: 'chip/sram',
          texto: 'La partícula 255 ya estaba borrada. El fallo dice quién ha sido, pero no la recupera.',
        },
      ],
    },
    {
      id: 'una-direccion-sin-memoria',
      titulo: 'Una dirección que no lleva a ninguna memoria',
      pasos: [
        { pieza: 'chip/main', texto: 'Con un puntero equivocado, `main` escribe en `0x20002000`.' },
        { pieza: 'chip/sram', texto: 'El último byte de la SRAM es el de antes, `0x20001FFF`.' },
        {
          pieza: 'chip/main',
          texto: 'El procesador da un fallo y salta a la función que haya preparada para eso.',
        },
      ],
    },
    {
      id: 'encender-una-luz',
      titulo: 'Encender una luz sin pedírselo a nadie',
      pasos: [
        {
          pieza: 'chip/main',
          texto: '`main` escribe en una dirección de los periféricos y pone a 1 el bit 5.',
        },
        {
          pieza: 'chip/perifericos',
          texto: 'Ese bit es una pata del chip, y la luz conectada a ella se enciende.',
        },
        { pieza: 'chip', texto: 'No ha habido que pedírselo a nadie, y nadie ha mirado si se podía.' },
      ],
    },
    {
      id: 'faltan-las-ayudas',
      titulo: 'Nadie ha escrito la copia',
      pasos: [
        {
          pieza: 'chip/main',
          texto: 'Un `=` de `main` copia 256 bytes, y Clang ha puesto una llamada a `__aeabi_memcpy4`.',
        },
        { pieza: 'chip/ayudas', texto: 'Esa función no está en ningún archivo del programa.' },
        {
          pieza: 'chip/flash',
          texto: 'El enlazador dice cuál falta y no hace el ejecutable, así que no hay nada que grabar.',
        },
      ],
    },
    {
      id: 'se-va-la-corriente',
      titulo: 'Un apagón',
      pasos: [
        { pieza: 'chip/sram', texto: 'Sin corriente se pierde todo lo que había en la SRAM.' },
        { pieza: 'chip/flash', texto: 'En la flash no ha cambiado nada.' },
        {
          pieza: 'chip/sram',
          texto: 'Al volver la corriente, la SRAM tiene ruido, y es otro que la vez anterior.',
        },
        {
          pieza: 'chip/dos-palabras',
          texto:
            'El procesador lee las dos palabras y empieza desde el principio, porque no recuerda por dónde iba.',
        },
      ],
    },
    {
      id: 'main-vuelve',
      titulo: '`main` acaba en el chip',
      pasos: [
        {
          pieza: 'chip/main',
          texto:
            '`main` llega a `return 0`. El arranque había pasado a él con un salto, sin apuntar un sitio al que volver.',
        },
        {
          pieza: 'chip',
          texto:
            'En `lr`, donde va la dirección de vuelta, sigue el `0xFFFFFFFF` que puso el procesador al encenderse. Va allí y da un fallo.',
        },
        {
          pieza: 'chip/main',
          texto: 'Por eso `main` se queda al final dando vueltas en un bucle que no hace nada.',
        },
      ],
    },
  ],
};

export default lamina;
