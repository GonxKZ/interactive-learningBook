import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const the = (pagina: number): Cita => ({
  recurso: '16_pap_1968_dijkstra_the_multiprogramming_system_ewd196',
  lugar: `EWD196-${pagina.toString()}`,
});

const lamina: Lamina = {
  id: 'lam-niveles-de-the',
  titulo: 'Los niveles del sistema THE',
  pregunta: '¿Qué aparato deja de verse en cada nivel, y por qué van en ese orden?',
  omite: [
    'Los procesos se esperan unos a otros con semáforos. No salen, y hacen falta en todos los niveles.',
    'De los procesos que llevan aparatos solo están el de una lectora y el de una perforadora. Había uno por cada aparato.',
    'Los nombres de los procesos (`pr1`, `pr2`, `seg`, `tec`, `lec`, `per`) y de los segmentos son de esta lámina.',
    'La altura de cada nivel no dice nada de cuánto código tenía. El artículo no lo cuenta.',
    'Caben cuatro páginas en la memoria y doce alrededor del tambor, para poder contarlas. El artículo no dice cuánto medía una página.',
    'El artículo tampoco dice cómo se escogía el segmento que había que echar. En la lámina le toca a `b`.',
    'En cada bandeja del nivel 3 caben cuatro letras, para que se vean. No se sabe cuántas se guardaban.',
  ],
  fuentes: [
    the(5),
    the(6),
    the(7),
    the(1),
    the(4),
    { recurso: '16_pap_1979_parnas_designing_software_extension_contraction', lugar: 'p. 268' },
  ],
  piezas: [
    {
      id: 'maquina',
      padre: null,
      nombre: 'El Electrologica X8',
      categoria: 'implementacion',
      queEs:
        'La máquina, con 32K palabras de 27 bits, un tambor de 512K y lectoras, perforadoras, teletipos, un trazador y una impresora.',
      porQue: 'Todo lo que hay encima existe para que nadie tenga que tratar con ella directamente.',
      cita: the(1),
    },
    {
      id: 'maquina/procesador',
      padre: 'maquina',
      nombre: 'El procesador y su reloj',
      categoria: 'implementacion',
      queEs: 'Un solo procesador para todos los programas, y un reloj que lo interrumpe cada cierto tiempo.',
      porQue: 'Mientras un programa espera a un aparato, el procesador puede hacer otra cosa.',
      sinElla:
        'Ningún proceso avanzaría. Y si solo faltara el reloj, uno que no acabase nunca se lo quedaría para siempre.',
      capitulo: 'planificacion',
      cita: the(5),
    },
    {
      id: 'maquina/tambor',
      padre: 'maquina',
      nombre: 'El tambor',
      ingles: 'drum',
      categoria: 'implementacion',
      queEs: 'Un cilindro magnético que da una vuelta cada 40 ms. Es dieciséis veces mayor que la memoria.',
      porQue: 'En 32K palabras no cabían a la vez todos los programas y sus datos.',
      cita: the(1),
    },
    {
      id: 'maquina/consola',
      padre: 'maquina',
      nombre: 'La consola',
      categoria: 'implementacion',
      queEs: 'Un teletipo por el que el operador escribe y la máquina contesta.',
      porQue: 'Alguien tiene que poder decir que se ha atascado el papel, y enterarse de que se ha atascado.',
      detalle: [
        'Para la máquina son dos aparatos. Lo que se teclea no sale en el papel hasta que el programa lo manda imprimir.',
      ],
      sinElla: 'El operador no se enteraría de que falta cinta, ni podría avisar de que ya la ha cambiado.',
      cita: the(6),
    },
    {
      id: 'maquina/perifericos',
      padre: 'maquina',
      nombre: 'Los periféricos',
      categoria: 'implementacion',
      queEs: 'Tres lectoras de cinta de papel, tres perforadoras, la impresora y el trazador.',
      porQue:
        'Por ellos entran los programas y salen los resultados, mucho más despacio de lo que se calcula.',
      cita: the(1),
    },
    {
      id: 'nivel-0',
      padre: null,
      nombre: 'Nivel 0, repartir el procesador',
      ingles: 'processor allocation',
      categoria: 'implementacion',
      queEs: 'Decide a qué proceso le toca el procesador, entre los que pueden seguir.',
      porQue:
        'Por encima de aquí cada proceso va como si tuviera un procesador para él, y da igual cuántos haya.',
      sinElla: 'Cada programa tendría que pensar en qué momento le quitan el procesador.',
      termino: 'planificador',
      cita: the(5),
    },
    {
      id: 'nivel-0/procesos',
      padre: 'nivel-0',
      nombre: 'Los procesos',
      ingles: 'sequential processes',
      categoria: 'implementacion',
      queEs:
        'Programas a medias, con lo que hace falta para seguirlos. Hay uno por cada programa de un usuario y uno por cada aparato.',
      porQue: 'A cada uno se le puede parar en cualquier punto sin que se le estropee la cuenta.',
      detalle: ['Uno tiene el procesador, otros podrían tenerlo y los demás esperan algo.'],
      cita: the(4),
    },
    {
      id: 'nivel-0/reloj',
      padre: 'nivel-0',
      nombre: 'La interrupción del reloj',
      categoria: 'implementacion',
      queEs: 'Se atiende aquí y en ningún otro sitio.',
      porQue: 'Sirve para que ningún proceso se quede con el procesador para siempre.',
      detalle: ['Al probar el nivel 1, uno de los que hacían las pruebas se olvidó de que el reloj existía.'],
      cita: the(8),
    },
    {
      id: 'nivel-1',
      padre: null,
      nombre: 'Nivel 1, los segmentos',
      ingles: 'segment controller',
      categoria: 'implementacion',
      queEs:
        'Un proceso que lleva la información del tambor a la memoria y al revés, y que apunta dónde queda.',
      porQue:
        'Por encima de aquí se pide la información por su nombre de segmento, y en qué página está ya no es asunto de nadie.',
      sinElla: 'Cada programa movería a mano sus datos entre la memoria y el tambor.',
      detalle: [
        'Tiene que ir encima del 0 porque es un proceso, y los procesos existen gracias al nivel 0.',
        'Espera al tambor y a los demás procesos, y atiende la interrupción del tambor.',
      ],
      capitulo: 'fallos-de-pagina',
      cita: the(5),
    },
    {
      id: 'nivel-1/apuntes',
      padre: 'nivel-1',
      nombre: 'Dónde está cada segmento',
      ingles: 'segment variable',
      categoria: 'implementacion',
      queEs:
        'Una casilla por segmento, siempre en la memoria, que dice si está vacío y, si no, en qué página se encuentra.',
      porQue:
        'Con el nombre se llega enseguida a la casilla, y el segmento puede cambiar de sitio sin que lo note quien lo usa.',
      sinElla:
        'Cada segmento tendría que volver siempre a la misma página del tambor, que es la que sabría todo el mundo.',
      cita: the(4),
    },
    {
      id: 'nivel-2',
      padre: null,
      nombre: 'Nivel 2, las conversaciones',
      ingles: 'message interpreter',
      categoria: 'implementacion',
      queEs: 'Un proceso que lee lo que teclea el operador y se lo pasa a quien le toca.',
      porQue:
        'Por encima de aquí es como si cada proceso tuviera su propia consola. Lo único que se nota es que solo se puede hablar de uno en uno.',
      sinElla: 'Cuando el operador empezara a escribir, nadie sabría a qué proceso le habla.',
      cita: the(6),
    },
    {
      id: 'nivel-2/consolas',
      padre: 'nivel-2',
      nombre: 'Una consola para cada proceso',
      categoria: 'ilustracion',
      queEs: 'Lo que ve cada proceso desde arriba. Un teclado y un papel para él solo.',
      porQue: 'Quien escribe un programa no tiene que pensar en los demás.',
      sinElla: 'Cada programa tendría que pedir la consola y acordarse de devolverla.',
      cita: the(6),
    },
    {
      id: 'nivel-2/vocabulario',
      padre: 'nivel-2',
      nombre: 'Las frases que entiende',
      categoria: 'implementacion',
      queEs: 'Las palabras con las que se habla con el operador, guardadas en segmentos.',
      porQue: 'Pueden ser muchas, y en segmentos pueden pasar casi todo el tiempo en el tambor.',
      sinElla:
        'Si el intérprete estuviera en el nivel 1, no habría segmentos y las frases ocuparían siempre un trozo de la memoria.',
      detalle: ['Por esto las conversaciones van encima de los segmentos y no al lado.'],
      cita: the(6),
    },
    {
      id: 'nivel-3',
      padre: null,
      nombre: 'Nivel 3, los aparatos',
      categoria: 'implementacion',
      queEs: 'Los procesos que van juntando lo que entra y repartiendo lo que sale.',
      porQue:
        'Por encima de aquí hay unidades lógicas. Un programa lee de una entrada y no sabe en qué lectora está su cinta.',
      sinElla: 'Un programa que quisiera la impresora esperaría parado a que acabara el que la tuviera.',
      detalle: [
        'Van encima de las conversaciones porque tienen que poder avisar al operador cuando un aparato falla.',
      ],
      cita: the(6),
    },
    {
      id: 'nivel-3/entrada',
      padre: 'nivel-3',
      nombre: 'Lo leído por adelantado',
      categoria: 'implementacion',
      queEs: 'Las letras que la lectora ya ha leído y todavía no ha pedido nadie.',
      porQue: 'El programa las recoge a la velocidad de la memoria y no a la de la cinta.',
      sinElla: 'Cada letra costaría una espera de una milésima de segundo.',
      cita: the(4),
    },
    {
      id: 'nivel-3/salida',
      padre: 'nivel-3',
      nombre: 'Lo que falta por sacar',
      categoria: 'implementacion',
      queEs: 'Lo que los programas han mandado imprimir o perforar y espera su turno.',
      porQue: 'El programa lo deja aquí y sigue con lo suyo.',
      sinElla: 'Los renglones de dos programas saldrían mezclados en el mismo papel.',
      cita: the(4),
    },
    {
      id: 'nivel-4',
      padre: null,
      nombre: 'Nivel 4, los programas de los usuarios',
      categoria: 'implementacion',
      queEs: 'Los programas de verdad, independientes unos de otros.',
      porQue: 'Son la razón de que exista todo lo demás.',
      cita: the(7),
    },
    {
      id: 'nivel-5',
      padre: null,
      nombre: 'Nivel 5, el operador',
      categoria: 'implementacion',
      queEs: 'La persona que pone las cintas y contesta en la consola.',
      porQue: 'También tiene que hacer bien su parte para que el sistema funcione.',
      detalle: ['Dijkstra lo pone en la lista y anota al lado que no lo implementaron ellos.'],
      cita: the(7),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'nivel-0',
      hacia: 'maquina/procesador',
      explicacion: 'Solo él sabe cuántos procesadores hay.',
    },
    {
      tipo: 'controla',
      desde: 'nivel-1',
      hacia: 'maquina/tambor',
      explicacion: 'Solo él sabe que hay un tambor.',
    },
    {
      tipo: 'controla',
      desde: 'nivel-2',
      hacia: 'maquina/consola',
      explicacion: 'Solo él lee las teclas y manda imprimir en la consola.',
    },
    {
      tipo: 'controla',
      desde: 'nivel-3',
      hacia: 'maquina/perifericos',
      explicacion: 'Reparte los aparatos, que son menos que los procesos que los quieren.',
    },
    {
      tipo: 'controla',
      desde: 'nivel-0/reloj',
      hacia: 'maquina/procesador',
      explicacion: 'Cada vez que salta, el nivel 0 puede quitarle el procesador a quien lo tenga.',
    },
    {
      tipo: 'alimenta',
      desde: 'nivel-5',
      hacia: 'maquina/consola',
      explicacion: 'Lo que teclea llega a la máquina letra a letra.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-1',
      hacia: 'nivel-0',
      explicacion: 'Es un proceso, y el nivel 0 es quien hace que haya procesos.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-2/vocabulario',
      hacia: 'nivel-1',
      explicacion: 'Las frases están en segmentos.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-3',
      hacia: 'nivel-2',
      explicacion: 'Cuando un aparato falla, hay que decírselo al operador.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-0/procesos',
      hacia: 'maquina/procesador',
      explicacion: 'Solo avanza el que lo tiene, y hay uno para todos.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-2/vocabulario',
      hacia: 'nivel-1/apuntes',
      explicacion: 'Ahí se mira en qué página están las frases.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-2/consolas',
      hacia: 'maquina/consola',
      explicacion: 'Todas se reparten el único teletipo que hay.',
    },
    {
      tipo: 'alimenta',
      desde: 'maquina/perifericos',
      hacia: 'nivel-3/entrada',
      explicacion: 'La lectora deja aquí cada letra en cuanto la lee.',
    },
    {
      tipo: 'alimenta',
      desde: 'nivel-3/entrada',
      hacia: 'nivel-4',
      explicacion: 'De aquí salen las letras que pide un programa.',
    },
    {
      tipo: 'alimenta',
      desde: 'nivel-4',
      hacia: 'nivel-3/salida',
      explicacion: 'Lo que un programa escribe se queda aquí hasta que le toca.',
    },
    {
      tipo: 'alimenta',
      desde: 'nivel-3/salida',
      hacia: 'maquina/perifericos',
      explicacion: 'De aquí se saca cada letra que se perfora.',
    },
    {
      tipo: 'necesita',
      desde: 'nivel-4',
      hacia: 'nivel-3',
      explicacion: 'Los programas leen y escriben a través de las unidades lógicas.',
    },
  ],
  recorridos: [
    {
      id: 'lo-que-desaparece',
      titulo: 'Subir un nivel y perder de vista un aparato',
      pasos: [
        {
          pieza: 'maquina',
          texto:
            'Con todos los suelos levantados se ven los aparatos: el procesador, el tambor, la consola y, al fondo, las lectoras y la impresora.',
        },
        {
          pieza: 'nivel-0',
          texto:
            'El primer suelo tapa el procesador. Encima hay procesos, y cada uno va como si tuviera uno para él.',
        },
        {
          pieza: 'nivel-1',
          texto: 'El segundo tapa el tambor y las páginas. Encima hay segmentos, que se piden por su nombre.',
        },
        { pieza: 'nivel-2', texto: 'El tercero tapa la consola, y cada proceso pasa a tener la suya.' },
        {
          pieza: 'nivel-3',
          texto:
            'El cuarto tapa las lectoras, las perforadoras y la impresora. Queda algo de donde leer y algo donde escribir.',
        },
        {
          pieza: 'nivel-4',
          texto: 'Aquí un programa lee, calcula y escribe sin nombrar ninguno de esos aparatos.',
        },
      ],
    },
    {
      id: 'el-operador-teclea',
      titulo: 'El operador empieza a escribir',
      pasos: [
        {
          pieza: 'maquina/consola',
          texto:
            'Al pulsar una tecla llegan a la máquina la letra y una interrupción. En el papel todavía no sale nada.',
        },
        {
          pieza: 'nivel-0/procesos',
          texto:
            'La interrupción despierta a `tec`, el intérprete. Manda imprimir la letra y va juntando las que siguen hasta tener la primera frase.',
        },
        {
          pieza: 'nivel-2/vocabulario',
          texto:
            'En esa frase el operador dice a qué proceso le habla. Para entenderla hay que buscar las palabras.',
        },
        {
          pieza: 'nivel-1/apuntes',
          texto:
            'Están en el segmento `d`, y en su casilla pone `t7`, la página 7 del tambor. Lo trae `seg`, y mientras tanto `tec` espera.',
        },
        {
          pieza: 'nivel-0/procesos',
          texto: 'Hasta que llegue, el procesador se lo queda `pr1`, que no espera a nadie.',
        },
        {
          pieza: 'nivel-2/consolas',
          texto:
            'La frase ya se ha entendido, y era para `per`. A partir de aquí la conversación es entre el operador y él.',
        },
      ],
    },
    {
      id: 'salta-el-reloj',
      titulo: 'Salta el reloj',
      pasos: [
        {
          pieza: 'nivel-0/procesos',
          texto:
            'De los seis procesos, `pr1` tiene el procesador, `pr2` podría tenerlo y los otros cuatro esperan algo.',
        },
        {
          pieza: 'nivel-0/procesos',
          texto:
            'Se cumple el plazo y el reloj interrumpe. Lo que `pr1` estaba calculando se queda a medias, con todo apuntado.',
        },
        {
          pieza: 'nivel-0/procesos',
          texto:
            'El nivel 0 deja a `pr1` con los que pueden seguir y le da el procesador a `pr2`. A los que esperan ni los mira.',
        },
        {
          pieza: 'nivel-4',
          texto:
            'Ahora avanza `pr2`. El otro no sabe que se ha parado, y cuando le toque seguirá por la instrucción siguiente.',
        },
      ],
    },
    {
      id: 'un-bucle-sin-fin',
      titulo: 'Un programa que no acaba nunca',
      pasos: [
        {
          pieza: 'nivel-4',
          texto:
            'A `pr1` le ha salido mal una condición y repite la misma cuenta sin parar. Como no pide nada, tampoco espera a nadie.',
        },
        {
          pieza: 'nivel-0/procesos',
          texto:
            'Si nadie lo interrumpiera, tres horas después seguiría él con el procesador y `pr2` no habría empezado.',
        },
        {
          pieza: 'nivel-0/procesos',
          texto:
            'Con el reloj lo pierde aunque no quiera. Cuando le toque volverá a dar vueltas, y entre medias avanzan los demás.',
        },
      ],
    },
    {
      id: 'falta-un-segmento',
      titulo: 'Se pide un segmento que está en el tambor',
      pasos: [
        {
          pieza: 'nivel-4',
          texto: '`pr1` necesita un dato del segmento `c`, y lo único que sabe de él es cómo se llama.',
        },
        {
          pieza: 'nivel-1/apuntes',
          texto:
            'En la casilla de `c` pone `t7`, que es la página 7 del tambor. Hay que traerlo, y `pr1` se queda esperando.',
        },
        {
          pieza: 'maquina/tambor',
          texto:
            'Está a dos páginas de la cabeza, que es la barra de delante. El tambor da una vuelta cada 40 ms, y de media se espera la mitad.',
        },
        {
          pieza: 'nivel-0/procesos',
          texto:
            'Mientras tanto corre `pr2`. En los 20 ms que se esperan de media, la memoria podría contestar 8000 veces.',
        },
        {
          pieza: 'maquina/tambor',
          texto:
            'La página 7 llega a la cabeza y se copia en la memoria. Al acabar, el tambor manda la interrupción que `seg` estaba esperando.',
        },
        {
          pieza: 'nivel-1/apuntes',
          texto:
            'Ha quedado en la página 3 de la memoria, y `seg` lo apunta. Donde ponía `t7` ahora pone `m3`.',
        },
        {
          pieza: 'nivel-4',
          texto: '`pr1` sigue por donde iba. Ha tardado más, y es todo lo que se podría notar.',
        },
      ],
    },
    {
      id: 'no-queda-sitio',
      titulo: 'Se pide un segmento y la memoria está llena',
      pasos: [
        { pieza: 'nivel-4', texto: 'Ahora `pr1` pide el segmento `e`.' },
        {
          pieza: 'nivel-1/apuntes',
          texto:
            'Está en la página 3 del tambor, y en la memoria no queda ninguna libre. Para traerlo hay que echar a otro.',
        },
        {
          pieza: 'nivel-1',
          texto:
            'Le toca a `b`. Antes de darle su página a `e` hay que guardar en el tambor lo que tiene escrito.',
        },
        {
          pieza: 'maquina/tambor',
          texto:
            'Se escribe en la 9, la primera libre que llega a la cabeza. Había venido de la 8, que acaba de pasar y tardaría casi una vuelta en volver.',
        },
        {
          pieza: 'maquina/tambor',
          texto:
            'Después se espera a `e`, que estaba media vuelta más allá, y se copia en el sitio que ha dejado `b`.',
        },
        {
          pieza: 'nivel-1/apuntes',
          texto: 'Han cambiado dos casillas. En la de `b` pone `t9`, y en la de `e`, `m2`.',
        },
        {
          pieza: 'nivel-4',
          texto: 'Le toca a `pr2`, y lo primero que pide es `b`. Hay que volver a empezar y echar a otro.',
        },
      ],
    },
    {
      id: 'una-casilla-sin-corregir',
      titulo: 'Se mueve un segmento y no se apunta',
      pasos: [
        {
          pieza: 'nivel-1/apuntes',
          texto:
            '`b` se ha ido a la página 9 del tambor, y `e` tiene su sitio en la memoria. A `seg` se le ha olvidado cambiar la casilla de `b`, y en ella sigue poniendo `m2`.',
        },
        { pieza: 'nivel-4', texto: 'Cuando le toca a `pr2`, pide `b`.' },
        {
          pieza: 'nivel-1/apuntes',
          texto:
            'Según su casilla está en la memoria, así que nadie va al tambor a buscarlo. Le dan la página 2, y ahí está `e`.',
        },
        {
          pieza: 'nivel-4',
          texto:
            '`pr2` calcula con los datos de otro y escribe un resultado equivocado. No salta ningún error, porque la página 2 se ha leído bien.',
        },
      ],
    },
    {
      id: 'el-interprete-baja',
      titulo: 'Si el intérprete estuviera en el nivel 1',
      pasos: [
        {
          pieza: 'nivel-2/vocabulario',
          texto:
            'Tal como lo hicieron, las frases están en el segmento `d`. Mientras alguien habla con el operador se tienen en la memoria.',
        },
        {
          pieza: 'nivel-1',
          texto:
            'Al acabar la conversación ya no hacen falta. Cuando otro necesita sitio, `d` se va al tambor, y su página es ahora de `e`.',
        },
        {
          pieza: 'nivel-2/vocabulario',
          texto:
            'En el nivel 1 el intérprete no podría usar segmentos, porque es ahí donde se hacen. Las frases dejarían de ser el segmento `d` y tendrían una página para siempre, hablara alguien o no.',
        },
        {
          pieza: 'nivel-2/vocabulario',
          texto:
            'Con más frases, para que la máquina hable con más adorno, serían dos. A los programas les quedaría la mitad de la memoria.',
        },
      ],
    },
    {
      id: 'se-acaba-la-cinta',
      titulo: 'A una perforadora se le acaba la cinta',
      pasos: [
        {
          pieza: 'maquina/perifericos',
          texto: 'Una de las tres perforadoras se ha quedado sin cinta en mitad de un trabajo.',
        },
        {
          pieza: 'nivel-3/salida',
          texto:
            'Lo nota `per`, el proceso que la lleva. Tiene la bandeja llena, y poner otra cinta no está en su mano.',
        },
        {
          pieza: 'nivel-2/consolas',
          texto:
            '`per` abre una conversación, y en la primera frase dice quién es para que el operador sepa con quién habla.',
        },
        { pieza: 'maquina/consola', texto: 'La frase sale en el único papel que hay de verdad.' },
        { pieza: 'nivel-5', texto: 'El operador la lee, se levanta y pone una cinta nueva.' },
        { pieza: 'nivel-3/salida', texto: 'La perforadora sigue por donde iba y la bandeja se va vaciando.' },
      ],
    },
    {
      id: 'la-lectora-se-adelanta',
      titulo: 'La lectora se adelanta',
      pasos: [
        {
          pieza: 'nivel-3/entrada',
          texto:
            '`pr1` está haciendo cuentas y no pide nada. La lectora sigue leyendo, y ya hay tres letras esperando.',
        },
        {
          pieza: 'nivel-3/entrada',
          texto: 'Con la cuarta se llena la bandeja. No cabe otra, así que la lectora se para.',
        },
        {
          pieza: 'nivel-4',
          texto:
            '`pr1` pide tres letras seguidas y se lleva la H, la O y la L. No ha tenido que esperar a la cinta.',
        },
        {
          pieza: 'nivel-3/entrada',
          texto:
            'Pide dos más. La A estaba, pero la siguiente no ha salido todavía de la cinta, y ahora es él quien espera.',
        },
      ],
    },
    {
      id: 'la-cinta-de-otro',
      titulo: 'El operador pone la cinta de otro trabajo',
      pasos: [
        {
          pieza: 'nivel-5',
          texto: 'A `pr1` le toca leer sus datos, y el operador coloca por error la cinta de otro trabajo.',
        },
        {
          pieza: 'nivel-3/entrada',
          texto:
            'Las letras llegan enteras y en orden. Ni la lectora ni `lec` tienen manera de saber que no son las que hacían falta.',
        },
        {
          pieza: 'nivel-4',
          texto:
            '`pr1` calcula con lo que le han dado, y el resultado no sirve. De ahí para abajo todo ha funcionado bien.',
        },
      ],
    },
    {
      id: 'dos-conversaciones',
      titulo: 'Dos procesos quieren hablar a la vez',
      pasos: [
        {
          pieza: 'nivel-2/consolas',
          texto: '`per` abre una conversación para pedir cinta. Tal como lo ve él, la consola es suya.',
        },
        {
          pieza: 'nivel-2/consolas',
          texto:
            '`lec` también tiene algo que decir, porque su lectora ha fallado. Solo puede haber una conversación, y espera.',
        },
        { pieza: 'nivel-2/consolas', texto: 'Cuando `per` acaba, empieza `lec`.' },
        {
          pieza: 'maquina/consola',
          texto: 'En el papel de verdad las dos frases salen enteras, una debajo de otra.',
        },
      ],
    },
    {
      id: 'sin-turno-para-hablar',
      titulo: 'Los dos escriben a la vez',
      pasos: [
        {
          pieza: 'nivel-2/consolas',
          texto: 'Sin turnos, `per` escribe «cinta» al mismo tiempo que `lec` escribe «fallo».',
        },
        {
          pieza: 'maquina/consola',
          texto:
            'El papel es uno, y las letras salen según van llegando, una de cada palabra. No hay quien lo entienda.',
        },
      ],
    },
    {
      id: 'se-estropea-el-tambor',
      titulo: 'Se avería el tambor en mitad de las pruebas',
      pasos: [
        {
          pieza: 'maquina/tambor',
          texto:
            'Estaban probando el nivel 2 o el 3 cuando se averió el canal del tambor, que es lo que lo une a la máquina. Tardaron bastante en arreglarlo.',
        },
        {
          pieza: 'nivel-1',
          texto:
            'Siguieron probando con menos segmentos, los que cabían a la vez en la memoria. Así no había que ir a por ninguno.',
        },
        {
          pieza: 'nivel-3/salida',
          texto:
            'Lo que espera para salir está también en segmentos, y a este nivel no le afectó. Escrito como «guárdalo en el tambor», habrían tenido que parar.',
        },
      ],
    },
    {
      id: 'probar-de-abajo-arriba',
      titulo: 'Cómo lo probaron',
      pasos: [
        {
          pieza: 'nivel-0/procesos',
          texto:
            'Primero, el nivel 0 solo. Los procesos de prueba, que son los de oro, comprueban entre ellos que el procesador se reparte según las reglas.',
        },
        {
          pieza: 'nivel-1',
          texto:
            'Cuando el 0 ya no fallaba pusieron el 1. Los de prueba piden páginas de la memoria en todas las combinaciones que pueden dar problemas.',
        },
        {
          pieza: 'nivel-0/procesos',
          texto:
            'El reloj interrumpe todo el rato y no hay que pensar en él. Uno de los que hacían las pruebas se olvidó de que existía.',
        },
        {
          pieza: 'nivel-2',
          texto:
            'Luego el 2, y así hasta arriba. Las pruebas van siempre encima de lo último que se ha puesto.',
        },
      ],
    },
  ],
};

export default lamina;
