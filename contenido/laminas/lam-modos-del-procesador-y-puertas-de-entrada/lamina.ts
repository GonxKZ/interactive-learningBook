import type { Lamina } from '#dominio/anatomia/lamina.ts';

/** Todo sale del manual de Intel, volumen 3A, y vale para un procesador x86-64 en modo de 64 bits. */
const intel = (lugar: string) => ({ recurso: 'intel-2026-sdm-vol3a', lugar });

const lamina: Lamina = {
  id: 'lam-modos-del-procesador-y-puertas-de-entrada',
  titulo: 'Los dos niveles y las puertas que los unen',
  pregunta:
    '¿Por dónde puede pasar un procesador x86-64 del nivel 3 al nivel 0, y quién ha decidido en qué instrucción empieza?',
  omite: [
    'Hay cuatro niveles, del 0 al 3. Linux usa el 0 para él y el 3 para los programas, y aquí no se dibujan los otros dos.',
    'No dibuja `sysenter` ni las puertas de llamada, que son maneras más antiguas de entrar. Tampoco FRED, la que trae Intel para sustituir a la tabla.',
    'La tabla tiene 256 sitios. Se dibuja una puerta por dentro, porque todas son iguales.',
    'No dibuja las marcas que prohíben al nivel 3 leer la memoria del núcleo. Están en las tablas de páginas.',
  ],
  fuentes: [intel('§6.5, §6.8.8, §6.9, §7.2 y §7.10 a §7.14')],
  piezas: [
    {
      id: 'nivel-3',
      padre: null,
      nombre: 'Nivel 3',
      ingles: 'ring 3',
      categoria: 'implementacion',
      queEs: 'Donde corren los programas. El procesador les niega unas cuantas instrucciones.',
      porQue: 'El núcleo necesita poder ejecutar código del que no se fía.',
      termino: 'modo-privilegiado',
      cita: intel('§6.9, págs. 6-23 y 6-24'),
    },
    {
      id: 'pide',
      padre: 'nivel-3',
      nombre: 'Pide',
      ingles: 'syscall',
      categoria: 'norma',
      queEs: 'La instrucción `syscall`, que entra en el núcleo a propósito. No lleva ninguna dirección.',
      porQue: 'Si la llevara, el programa podría entrar detrás de las comprobaciones.',
      sinElla: 'Habría que pedir las cosas provocando un fallo o con `int`, como se hacía antes.',
      detalle: [
        'Deja en `rcx` la dirección de la instrucción siguiente y en `r11`, las banderas. Lo que hubiera en esos dos registros se pierde.',
      ],
      capitulo: 'llamadas-al-sistema',
      cita: intel('§6.8.8, pág. 6-22'),
    },
    {
      id: 'tropieza',
      padre: 'nivel-3',
      nombre: 'Tropieza',
      categoria: 'norma',
      queEs:
        'Una instrucción que el nivel 3 no puede ejecutar. En el dibujo es `hlt`, la que duerme el procesador hasta la próxima interrupción.',
      porQue: 'El procesador es de todos. Un programa que lo durmiera se lo dormiría también a los demás.',
      sinElla:
        'Un programa podría apagar las interrupciones con `cli`, dormir el procesador con `hlt` y no habría quien lo despertara.',
      termino: 'excepcion-del-procesador',
      cita: intel('§6.9, pág. 6-24'),
    },
    {
      id: 'salta',
      padre: 'nivel-3',
      nombre: 'Se cuela',
      categoria: 'ilustracion',
      queEs: 'Un salto a una dirección del núcleo, escrita por el propio programa.',
      porQue: 'Es lo primero que probaría alguien que quisiera saltarse las comprobaciones.',
      detalle: [
        'Un salto no cambia de nivel. El procesador va a buscar la instrucción todavía en el nivel 3, y esa memoria está prohibida para él.',
      ],
    },
    {
      id: 'aparatos',
      padre: null,
      nombre: 'Los aparatos',
      ingles: 'devices',
      categoria: 'implementacion',
      queEs: 'El reloj, el disco, la red. Avisan cuando les pasa algo, corra quien corra.',
      porQue:
        'Es la única puerta que no depende de lo que haga el programa. Sin el reloj, uno que no pida nada se quedaría el procesador.',
      cifras: [
        {
          nombre: 'Los números que pueden usar',
          valor: 'del 32 al 255',
          categoria: 'norma',
          matiz: 'los anteriores los reserva Intel',
          cita: intel('§7.2, pág. 7-1'),
        },
      ],
      cita: intel('§7.2, pág. 7-1'),
    },
    {
      id: 'registros',
      padre: null,
      nombre: 'Lo que decide el procesador',
      categoria: 'norma',
      queEs: 'Los registros que mira en cada entrada. Un programa no puede escribir en ninguno.',
      porQue: 'Quien pueda cambiar la dirección de una puerta manda en el ordenador.',
      cita: intel('§6.9, pág. 6-24'),
    },
    {
      id: 'cpl',
      padre: 'registros',
      nombre: 'El nivel',
      ingles: 'CPL',
      categoria: 'norma',
      queEs:
        'Dos bits con el nivel en el que se está. Viven en `cs`, el registro que dice de qué código se trata.',
      porQue: 'El procesador lo mira antes de cada instrucción delicada y en cada acceso a la memoria.',
      sinElla: 'Todo el código podría hacerlo todo.',
      detalle: [
        'No hay ninguna instrucción que solo sirva para subirlo. Sube a la vez que se salta a una puerta.',
      ],
      cifras: [{ nombre: 'Tamaño', valor: '2 bits', categoria: 'norma', cita: intel('§6.5, pág. 6-7') }],
      cita: intel('§6.5, pág. 6-7'),
    },
    {
      id: 'lstar',
      padre: 'registros',
      nombre: 'IA32_LSTAR',
      categoria: 'norma',
      queEs: 'La dirección a la que salta `syscall`. Hay una sola para todas las peticiones.',
      porQue:
        'Pedir es lo que más se hace, y leer un registro es más rápido que buscar en una tabla de la memoria.',
      sinElla: '`syscall` no sabría adónde ir.',
      cita: intel('§6.8.8, pág. 6-22'),
    },
    {
      id: 'fmask',
      padre: 'registros',
      nombre: 'IA32_FMASK',
      categoria: 'norma',
      queEs:
        'Las banderas que `syscall` apaga al entrar. Una de ellas puede ser la que admite interrupciones.',
      porQue:
        '`syscall` no cambia de pila. Hasta que el núcleo ponga la suya, una interrupción escribiría en la del programa.',
      sinElla: 'El núcleo empezaría con las banderas que hubiera dejado puestas el programa.',
      cita: intel('§6.8.8, pág. 6-22'),
    },
    {
      id: 'idtr',
      padre: 'registros',
      nombre: 'IDTR',
      categoria: 'norma',
      queEs: 'Dónde está la tabla de vectores y cuánto mide.',
      porQue: 'La tabla está en la memoria, y el procesador tiene que encontrarla sin ayuda de nadie.',
      sinElla: 'Ni los fallos ni las interrupciones tendrían adónde ir.',
      detalle: [
        'Lo escribe `lidt`, que solo funciona en el nivel 0. Si un número se sale de la tabla, hay otro fallo.',
      ],
      cita: intel('§7.10, pág. 7-10'),
    },
    {
      id: 'nivel-0',
      padre: null,
      nombre: 'Nivel 0',
      ingles: 'ring 0',
      categoria: 'implementacion',
      queEs: 'Donde corre el núcleo. Aquí se puede ejecutar todo.',
      porQue:
        'Alguien tiene que poder programar el reloj, cambiar los mapas de memoria y escribir en los registros de arriba.',
      termino: 'nucleo-del-sistema-operativo',
      cita: intel('§6.9, pág. 6-24'),
    },
    {
      id: 'arranque',
      padre: 'nivel-0',
      nombre: 'El arranque',
      categoria: 'implementacion',
      queEs: 'El código del núcleo que rellena la tabla y los registros antes de que haya ningún programa.',
      porQue:
        'El ordenador se enciende en el nivel 0. Quien corre primero pone las puertas, y después ya no se pueden mover desde fuera.',
      sinElla: 'La primera entrada llevaría a cualquier sitio.',
      capitulo: 'nucleo-y-privilegios',
    },
    {
      id: 'idt',
      padre: 'nivel-0',
      nombre: 'La tabla de vectores',
      ingles: 'interrupt descriptor table',
      categoria: 'norma',
      cabida: [{ cuantos: 256, de: 'puertas' }],
      queEs:
        'Una lista en memoria con una puerta por cada motivo. El motivo es un número, y ese número es su sitio.',
      porQue:
        'Un fallo de página y un aviso del disco no se atienden igual, y así cada uno llega ya a su rutina.',
      sinElla:
        'Todos los motivos tendrían que entrar por el mismo sitio, como hace xv6 en RISC-V, y averiguar después cuál ha sido.',
      cifras: [
        { nombre: 'Puertas', valor: '256 como mucho', categoria: 'norma', cita: intel('§7.10, pág. 7-10') },
        {
          nombre: 'Tamaño',
          valor: '4096 bytes',
          categoria: 'norma',
          matiz: 'con las 256 puertas, de 16 bytes cada una',
          cita: intel('§7.14.1, pág. 7-20'),
        },
      ],
      cita: intel('§7.10, pág. 7-10'),
    },
    {
      id: 'puerta',
      padre: 'idt',
      nombre: 'Una puerta',
      ingles: 'gate',
      categoria: 'norma',
      familia: { cuantas: 256, seDistinguenPor: 'su sitio en la tabla, que es el número del motivo' },
      queEs: 'Dieciséis bytes que dicen dónde se entra, quién puede llamar y en qué pila se empieza.',
      porQue: 'El que llama solo aporta el número. Todo lo demás lo ha dejado escrito el núcleo.',
      sinElla: 'El procesador sabría qué ha pasado y no qué hacer.',
      cifras: [
        { nombre: 'Tamaño', valor: '16 bytes', categoria: 'norma', cita: intel('§7.14.1, pág. 7-20') },
        {
          nombre: 'La de una instrucción prohibida',
          valor: '13',
          categoria: 'norma',
          cita: intel('tabla 7-1, pág. 7-2'),
        },
        {
          nombre: 'La de un fallo de página',
          valor: '14',
          categoria: 'norma',
          cita: intel('tabla 7-1, pág. 7-2'),
        },
      ],
      cita: intel('§7.14.1, págs. 7-20 y 7-21'),
    },
    {
      id: 'destino',
      padre: 'puerta',
      nombre: 'La dirección',
      ingles: 'offset',
      categoria: 'norma',
      queEs: 'Por dónde empieza la rutina. Son 64 bits repartidos en tres trozos de la puerta.',
      porQue: 'Es lo que el programa no puede elegir.',
      sinElla: 'No habría a qué saltar.',
      cita: intel('fig. 7-8, pág. 7-21'),
    },
    {
      id: 'dpl',
      padre: 'puerta',
      nombre: 'Quién llama',
      ingles: 'DPL',
      categoria: 'norma',
      queEs: 'El nivel que hace falta para usar esta puerta con la instrucción `int`.',
      porQue: 'Con `int 14`, un programa podría fingir un fallo de página que no ha ocurrido.',
      sinElla: 'Cualquier programa podría llamar a cualquier rutina del núcleo cuando quisiera.',
      detalle: ['Solo se mira con `int`. Un fallo de verdad y un aparato pasan siempre.'],
      cita: intel('§7.12.1.2, pág. 7-17'),
    },
    {
      id: 'ist',
      padre: 'puerta',
      nombre: 'Qué pila',
      ingles: 'IST',
      categoria: 'norma',
      queEs: 'Un número que puede pedir una pila aparte para esta puerta. Con un 0, se usa la normal.',
      porQue: 'Si lo que falla es la pila del núcleo, la rutina necesita otra para poder trabajar.',
      sinElla: 'Un fallo de la pila del núcleo provocaría otro al querer apuntarlo.',
      cita: intel('§7.14.5, pág. 7-23'),
    },
    {
      id: 'entrada',
      padre: 'nivel-0',
      nombre: 'La entrada de peticiones',
      categoria: 'implementacion',
      queEs:
        'El código al que lleva `syscall`. Pone la pila del núcleo, guarda los registros y mira qué se pide.',
      porQue: 'Es el único sitio por el que entra una petición, así que ninguna se salta las comprobaciones.',
      capitulo: 'llamadas-al-sistema',
      termino: 'llamada-al-sistema',
    },
    {
      id: 'rutinas',
      padre: 'nivel-0',
      nombre: 'Las rutinas',
      ingles: 'handlers',
      categoria: 'implementacion',
      queEs: 'Una por motivo. Arreglan el fallo, cierran el programa o atienden al aparato.',
      porQue: 'El procesador sabe qué ha pasado, y solo el núcleo sabe qué hacer.',
      detalle: [
        'Terminan con `iret`, que saca de la pila todo lo que se guardó al entrar y con eso vuelve también al nivel de antes.',
      ],
      cita: intel('§7.12.1, págs. 7-13 y 7-14'),
    },
    {
      id: 'pila',
      padre: 'nivel-0',
      nombre: 'La pila del núcleo',
      ingles: 'kernel stack',
      categoria: 'norma',
      queEs: 'Donde el procesador apunta por dónde iba el programa cuando se entra por la tabla.',
      porQue:
        'La pila del programa puede estar llena, o apuntar a cualquier sitio. El núcleo no se puede fiar de ella.',
      sinElla: 'Un programa con la pila rota haría caer al núcleo en cuanto se equivocara.',
      detalle: [
        'Su dirección está en una estructura llamada TSS. El procesador la lee de ahí al subir de nivel, sin que se lo pida ninguna instrucción.',
        'Guarda cinco valores: la dirección de vuelta, `cs`, las banderas, la pila del programa y `ss`. Con algunos fallos añade un código de error.',
      ],
      cita: intel('§7.12.1 y §7.14.4, págs. 7-14 y 7-22'),
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'pide',
      hacia: 'lstar',
      explicacion: 'Salta a la dirección que haya en él.',
    },
    {
      tipo: 'apunta',
      desde: 'lstar',
      hacia: 'entrada',
      explicacion: 'Lleva la dirección de su primera instrucción.',
    },
    {
      tipo: 'protege',
      desde: 'fmask',
      hacia: 'entrada',
      explicacion: 'Las primeras instrucciones corren sin que nada las interrumpa.',
    },
    {
      tipo: 'controla',
      desde: 'cpl',
      hacia: 'tropieza',
      explicacion: 'Con un 3 en el nivel, `hlt` no se ejecuta.',
    },
    {
      tipo: 'controla',
      desde: 'cpl',
      hacia: 'salta',
      explicacion: 'Con un 3 en el nivel, la memoria del núcleo no se puede leer ni ejecutar.',
    },
    {
      tipo: 'transforma',
      desde: 'tropieza',
      hacia: 'puerta',
      explicacion: 'Acaba siendo el motivo 13, protección general.',
    },
    {
      tipo: 'transforma',
      desde: 'salta',
      hacia: 'puerta',
      explicacion: 'Acaba siendo el motivo 14, fallo de página.',
    },
    {
      tipo: 'alimenta',
      desde: 'aparatos',
      hacia: 'puerta',
      explicacion: 'Cada aparato llega con el número que le dio el núcleo.',
    },
    {
      tipo: 'apunta',
      desde: 'idtr',
      hacia: 'idt',
      explicacion: 'Tiene su dirección y su tamaño.',
    },
    {
      tipo: 'necesita',
      desde: 'idt',
      hacia: 'idtr',
      explicacion: 'Sin su dirección, el procesador no la encuentra.',
    },
    {
      tipo: 'apunta',
      desde: 'destino',
      hacia: 'rutinas',
      explicacion: 'Cada puerta lleva a la suya.',
    },
    {
      tipo: 'necesita',
      desde: 'rutinas',
      hacia: 'destino',
      explicacion: 'Solo se llega a ellas por esa dirección.',
    },
    {
      tipo: 'protege',
      desde: 'dpl',
      hacia: 'rutinas',
      explicacion:
        'Si un programa llama con `int` a una puerta que no es para él, el procesador lo convierte en un motivo 13.',
    },
    {
      tipo: 'controla',
      desde: 'ist',
      hacia: 'pila',
      explicacion: 'Elige una pila distinta de la normal.',
    },
    {
      tipo: 'necesita',
      desde: 'rutinas',
      hacia: 'pila',
      explicacion: 'De ella sale la dirección de vuelta.',
    },
    {
      tipo: 'controla',
      desde: 'arranque',
      hacia: 'lstar',
      explicacion: 'Lo escribe con `wrmsr`, que solo funciona en el nivel 0.',
    },
    {
      tipo: 'controla',
      desde: 'arranque',
      hacia: 'fmask',
      explicacion: 'Elige qué banderas se apagan al entrar.',
    },
    {
      tipo: 'controla',
      desde: 'arranque',
      hacia: 'idtr',
      explicacion: 'Lo escribe con `lidt`, que solo funciona en el nivel 0.',
    },
    {
      tipo: 'controla',
      desde: 'arranque',
      hacia: 'idt',
      explicacion: 'Rellena sus puertas una a una.',
    },
  ],
  recorridos: [
    {
      id: 'preparar',
      titulo: 'El núcleo pone las puertas',
      pasos: [
        {
          pieza: 'arranque',
          texto: 'El ordenador acaba de encenderse. Todo corre en el nivel 0 y no hay ningún programa.',
        },
        { pieza: 'idt', texto: 'El núcleo escribe las puertas, con la dirección de cada rutina.' },
        { pieza: 'idtr', texto: 'Le dice al procesador dónde está la tabla.' },
        { pieza: 'lstar', texto: 'Y adónde tiene que saltar `syscall`.' },
        {
          pieza: 'nivel-3',
          texto:
            'Ahora baja al nivel 3 y suelta al primer programa. Desde aquí, tocar cualquiera de estas cosas es un fallo.',
        },
      ],
    },
    {
      id: 'pedir',
      titulo: 'El programa pide algo',
      pasos: [
        { pieza: 'pide', texto: 'El programa ejecuta `syscall`. No dice adónde quiere ir.' },
        { pieza: 'cpl', texto: 'El nivel pasa de 3 a 0.' },
        { pieza: 'lstar', texto: 'A la vez, el procesador salta a la dirección que hay aquí.' },
        { pieza: 'fmask', texto: 'Apaga las banderas marcadas, y con ellas las interrupciones.' },
        { pieza: 'entrada', texto: 'El núcleo pone su pila y mira qué se pide antes de hacer nada.' },
      ],
    },
    {
      id: 'tropezar',
      titulo: 'El programa ejecuta hlt',
      pasos: [
        { pieza: 'tropieza', texto: 'La instrucción llega al procesador.' },
        { pieza: 'cpl', texto: 'El nivel es 3, y `hlt` es solo para el 0. No la ejecuta.' },
        { pieza: 'puerta', texto: 'Lo convierte en el motivo 13 y va a la puerta 13 de la tabla.' },
        { pieza: 'pila', texto: 'Cambia de pila y apunta en ella por dónde iba el programa.' },
        {
          pieza: 'rutinas',
          texto: 'En Linux, esta rutina le manda al programa una señal que suele cerrarlo.',
        },
      ],
    },
    {
      id: 'colarse',
      titulo: 'El programa intenta elegir la puerta',
      pasos: [
        { pieza: 'salta', texto: 'Salta a una dirección que está detrás de las comprobaciones.' },
        { pieza: 'cpl', texto: 'Un salto no cambia el nivel. Sigue siendo 3.' },
        { pieza: 'puerta', texto: 'Esa memoria no es para el nivel 3. Se convierte en el motivo 14.' },
        {
          pieza: 'destino',
          texto:
            'Ha entrado en el núcleo, sí, pero por la dirección que el núcleo escribió para los fallos de página.',
        },
        {
          pieza: 'rutinas',
          texto: 'La rutina ve que esa dirección no puede ser del programa. En Linux le manda `SIGSEGV`.',
        },
      ],
    },
    {
      id: 'interrumpir',
      titulo: 'Avisa el reloj',
      pasos: [
        { pieza: 'aparatos', texto: 'El programa está en medio de una cuenta y no ha hecho nada especial.' },
        { pieza: 'puerta', texto: 'El reloj llega con su número, y el procesador va a esa puerta.' },
        { pieza: 'pila', texto: 'Apunta por dónde iba la cuenta.' },
        { pieza: 'rutinas', texto: 'El núcleo vuelve a tener el procesador y puede dárselo a otro.' },
      ],
    },
  ],
};

export default lamina;
