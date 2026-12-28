import type { Lamina } from '#dominio/anatomia/lamina.ts';

const xv6 = (lugar: string) => ({ recurso: '03-libro-2025-xv6-riscv-rev5', lugar });
/** Apuntes de la clase sobre micronúcleos del curso 6.1810 del MIT. */
const mit = (lugar: string) => ({ recurso: '03-guia_curso-2024-mit-61810-l-org', lugar });
const engler = (lugar: string) => ({ recurso: '03-paper-1995-engler-exokernel-1995', lugar });

const lamina: Lamina = {
  id: 'lam-donde-vive-cada-servicio',
  titulo: 'Dónde vive cada servicio en tres núcleos',
  pregunta:
    'Para que un programa lea un archivo hace falta código que entienda de archivos, código que hable con el disco y alguien que pueda negarse. ¿Cuál de los tres tiene todos los permisos en cada diseño?',
  omite: [
    'Cada dibujo es el diseño puro. Linux es monolítico y tiene servicios fuera, como el que dibuja las ventanas. Y hay sistemas con micronúcleo que meten dentro alguno de los suyos para ir más rápido.',
    'Los servicios dibujados son cinco. Un sistema de verdad tiene muchos más, y en Linux casi todos están dentro.',
    'La lectura de un archivo en el exonúcleo es la que propone el artículo de 1995. Aquel prototipo no repartía todavía el disco, y su sistema de archivos se estaba haciendo.',
    'Cada programa tiene aquí tres o cuatro páginas, y el disco, dieciséis bloques. En un ordenador son millones.',
    'El tamaño de cada caja no guarda proporción con las líneas de código.',
  ],
  fuentes: [
    xv6('§2.3, págs. 23 y 24; §6.5, pág. 60, y §10.2, pág. 91'),
    mit('De «Why the interest in microkernels?» a «What’s the current situation?»'),
    engler('§1 a §5, págs. 1 a 8'),
    { recurso: '03-paper-2009-klein-sel4-2009', lugar: 'pág. 1' },
    { recurso: '03-libro-2023-ostep-37-file-disks', lugar: '§37.4, págs. 7 y 8' },
    { recurso: '03-libro-2023-ostep-40-file-implementation', lugar: '§40.7, pág. 15' },
    { recurso: 'linux-2026-dma-api-howto', lugar: '«CPU and DMA addresses»' },
  ],
  piezas: [
    {
      id: 'monolitico',
      padre: null,
      nombre: 'Monolítico',
      ingles: 'monolithic kernel',
      categoria: 'ilustracion',
      queEs: 'El sistema operativo entero es un solo programa con todos los permisos. Así son Linux y xv6.',
      porQue:
        'Leer un archivo pasa por los archivos, la memoria y el controlador del disco. Aquí son tres llamadas a función, con una sola entrada al núcleo.',
      cita: xv6('§2.3, pág. 23'),
    },
    {
      id: 'mono-programa',
      padre: 'monolitico',
      nombre: 'Tu programa',
      categoria: 'ilustracion',
      queEs: 'Lo único de este dibujo que no tiene permisos.',
      porQue: 'Es el código del que nadie se fía.',
      termino: 'modo-privilegiado',
    },
    {
      id: 'mono-nucleo',
      padre: 'monolitico',
      nombre: 'El núcleo',
      ingles: 'kernel',
      categoria: 'ilustracion',
      queEs: 'Un programa grande en el que todo comparte la misma memoria.',
      porQue:
        'Una parte le pasa a otra la dirección de un dato, y con eso basta. No hay que mandar ni copiar nada.',
      sinElla: 'Se para el ordenador.',
      detalle: [
        'Como no hay paredes dentro, un puntero equivocado en cualquier parte puede estropear los datos de otra.',
      ],
      termino: 'nucleo-del-sistema-operativo',
      cita: xv6('§2.3, págs. 23 y 24'),
    },
    {
      id: 'mono-archivos',
      padre: 'mono-nucleo',
      nombre: 'Archivos',
      ingles: 'file system',
      categoria: 'ilustracion',
      queEs: 'El código que sabe qué bloques del disco forman cada archivo.',
      porQue:
        'El disco solo entiende de bloques numerados. Alguien tiene que llevar los nombres y los permisos.',
      sinElla:
        'Los programas tendrían que pedir bloques por su número y ponerse de acuerdo entre ellos en cuáles están libres.',
      cita: mit('«The traditional approach»'),
    },
    {
      id: 'mono-memoria',
      padre: 'mono-nucleo',
      nombre: 'Memoria',
      ingles: 'virtual memory',
      categoria: 'ilustracion',
      queEs: 'El código que decide qué memoria tiene cada programa.',
      porQue: 'La memoria es de todos, y nadie debe ver la de otro.',
      sinElla: 'No se podría arrancar ningún programa, porque nadie le daría dónde estar.',
      cita: mit('«The traditional approach»'),
    },
    {
      id: 'mono-red',
      padre: 'mono-nucleo',
      nombre: 'Red',
      ingles: 'network stack',
      categoria: 'ilustracion',
      queEs: 'El código que parte los datos en paquetes y sabe de quién es cada uno que llega.',
      porQue: 'Hay una tarjeta y muchos programas que quieren usarla.',
      sinElla:
        'Los programas no podrían hablar con otros ordenadores, y lo demás seguiría igual. xv6 viene sin ella: el controlador de la tarjeta es un ejercicio de su libro.',
      cita: xv6('§6.6, pág. 61, ejercicio 2'),
    },
    {
      id: 'mono-disco',
      padre: 'mono-nucleo',
      nombre: 'Controlador',
      ingles: 'driver',
      categoria: 'ilustracion',
      queEs: 'El código que habla con un modelo concreto de disco.',
      porQue: 'Cada aparato se maneja a su manera, y el resto del núcleo no quiere saberlo.',
      sinElla: 'Los archivos seguirían en el disco, y el núcleo no sabría pedírselos.',
      detalle: [
        'Los apuntes del MIT dicen que la mayoría de los errores están en los controladores. Es uno de los motivos para sacarlos del núcleo.',
      ],
      cita: mit('«Why the interest in microkernels?»'),
    },
    {
      id: 'mono-aparato',
      padre: 'monolitico',
      nombre: 'El disco',
      ingles: 'disk',
      categoria: 'ilustracion',
      queEs: 'El aparato. Guarda bloques con un número y no sabe qué es un archivo.',
      porQue: 'Lo que se guarda tiene que seguir ahí cuando se apaga el ordenador.',
      detalle: ['Solo el núcleo puede darle órdenes. Un programa que lo intentara acabaría en un fallo.'],
    },
    {
      id: 'micronucleo',
      padre: null,
      nombre: 'Micronúcleo',
      ingles: 'microkernel',
      categoria: 'ilustracion',
      queEs:
        'El núcleo se queda con lo mínimo y los servicios son programas corrientes. El de este dibujo se parece a L4.',
      porQue: 'Cuanto menos código tenga todos los permisos, menos errores habrá que lo paren todo.',
      cita: xv6('§2.3, pág. 24'),
    },
    {
      id: 'micro-programa',
      padre: 'micronucleo',
      nombre: 'Tu programa',
      categoria: 'ilustracion',
      queEs: 'Un programa entre otros. Para leer un archivo le manda un mensaje al que los lleva.',
      porQue: 'El núcleo no tiene archivos que ofrecerle.',
      detalle: ['Lo normal es que no lo note, porque los mensajes los manda la biblioteca de C.'],
      cita: mit('«how does L4/Linux fork() work?»'),
    },
    {
      id: 'mensaje-1',
      padre: 'micronucleo',
      nombre: 'Primer mensaje',
      categoria: 'ilustracion',
      queEs: 'De tu programa al servidor de archivos. Dice qué archivo quiere leer y por dónde.',
      porQue: 'El programa no puede llamar a una función del servidor, porque está en otra memoria.',
      sinElla: 'El servidor de archivos no sabría que alguien quiere algo.',
      detalle: ['El núcleo lo entrega sin mirar qué pide. Para él, un archivo no es nada.'],
      cita: mit('«L4 basic abstractions»'),
    },
    {
      id: 'micro-archivos',
      padre: 'micronucleo',
      nombre: 'Archivos',
      ingles: 'file server',
      categoria: 'ilustracion',
      queEs: 'Un programa sin permisos especiales que contesta a mensajes sobre archivos.',
      porQue: 'Saber qué bloques forman un archivo no exige mandar en el procesador.',
      sinElla: 'Nadie puede leer archivos hasta que se vuelva a arrancar. Lo demás sigue.',
      cita: xv6('§2.3, pág. 24'),
    },
    {
      id: 'mensaje-2',
      padre: 'micronucleo',
      nombre: 'Segundo mensaje',
      categoria: 'ilustracion',
      queEs: 'Del servidor de archivos al controlador. Lleva el número de un bloque.',
      porQue: 'El servidor sabe qué bloque hace falta y no puede tocar el disco.',
      sinElla: 'La petición se quedaría en el servidor, que sabe qué bloque es y no puede leerlo.',
    },
    {
      id: 'micro-disco',
      padre: 'micronucleo',
      nombre: 'Controlador',
      ingles: 'driver',
      categoria: 'ilustracion',
      queEs: 'Otro programa, al que el núcleo le ha dejado tocar el disco y nada más.',
      porQue: 'Así, un error al manejar el disco se queda en este programa.',
      sinElla: 'El disco deja de contestar hasta que se vuelva a arrancar el controlador. Lo demás sigue.',
      cita: mit('«L4 services»'),
    },
    {
      id: 'aviso',
      padre: 'micronucleo',
      nombre: 'El aviso del disco',
      ingles: 'interrupt',
      categoria: 'ilustracion',
      queEs: 'Del núcleo al controlador. Dice que el disco ha interrumpido.',
      porQue:
        'Las interrupciones llegan siempre al núcleo, y el que sabe qué hacer con esta es el controlador.',
      sinElla: 'El controlador tendría que preguntarle al disco una y otra vez si ha acabado.',
      cita: mit('«L4 services»'),
    },
    {
      id: 'mensaje-3',
      padre: 'micronucleo',
      nombre: 'Tercer mensaje',
      categoria: 'ilustracion',
      queEs: 'Del controlador al servidor de archivos. El bloque ya está leído.',
      porQue: 'El controlador no sabe quién quería el archivo ni qué trozo del bloque le sirve.',
      sinElla: 'El servidor seguiría esperando un bloque que ya está en la memoria.',
    },
    {
      id: 'mensaje-4',
      padre: 'micronucleo',
      nombre: 'Cuarto mensaje',
      categoria: 'ilustracion',
      queEs: 'Del servidor de archivos a tu programa. Es la respuesta a lo que pidió.',
      porQue: 'Tu programa está parado desde que mandó el primero.',
      sinElla: 'La lectura estaría hecha, y tu programa no volvería a correr.',
      cita: mit('«L4/Linux system calls via IPC»'),
    },
    {
      id: 'micro-paginador',
      padre: 'micronucleo',
      nombre: 'Paginador',
      ingles: 'pager',
      categoria: 'ilustracion',
      queEs: 'El programa que decide qué memoria recibe otro cuando toca un trozo que aún no tiene.',
      porQue: 'Repartir la memoria es una decisión, y las decisiones pueden estar fuera.',
      sinElla: 'El primer programa que tocara una página nueva se quedaría esperando.',
      cita: mit('«how do L4 external pagers work?»'),
    },
    {
      id: 'micro-nucleo',
      padre: 'micronucleo',
      nombre: 'El núcleo',
      ingles: 'kernel',
      categoria: 'ilustracion',
      queEs: 'Lo poco que hace falta para que los programas estén separados y puedan hablarse.',
      porQue: 'Son las tres cosas que un programa sin permisos no puede hacer por los demás.',
      sinElla:
        'Se para el ordenador. Pero es un programa pequeño, y con seL4 se demostró que hace lo que debe.',
      cifras: [
        {
          nombre: 'Código de un L4',
          valor: '13 000 líneas',
          categoria: 'implementacion',
          cita: mit('«L4»'),
        },
        {
          nombre: 'Peticiones que admite',
          valor: 'unas decenas',
          categoria: 'implementacion',
          matiz: 'Linux pasa de 300',
          cita: mit('«L4»'),
        },
      ],
      termino: 'nucleo-del-sistema-operativo',
      cita: mit('«L4 basic abstractions»'),
    },
    {
      id: 'micro-mensajes',
      padre: 'micro-nucleo',
      nombre: 'Mensajes',
      ingles: 'IPC',
      categoria: 'ilustracion',
      queEs: 'La única manera que tiene un programa de pedirle algo a otro.',
      porQue: 'Si los servicios están en programas separados, todo se pide con mensajes.',
      sinElla: 'Cada programa se quedaría solo, sin archivos ni red.',
      detalle: [
        'Es también lo que decide si el sistema es rápido. En 1993, Jochen Liedtke hizo los mensajes veinte veces más rápidos.',
      ],
      cita: mit('«L4’s fast IPC»'),
    },
    {
      id: 'micro-hilos',
      padre: 'micro-nucleo',
      nombre: 'Turnos',
      ingles: 'threads',
      categoria: 'ilustracion',
      queEs: 'Repartir el procesador entre los programas.',
      porQue: 'Quitarle el procesador al que no lo suelta exige permisos.',
      sinElla: 'El primer programa que diera vueltas sin parar se lo quedaría.',
      cita: mit('«L4 basic abstractions»'),
    },
    {
      id: 'micro-espacios',
      padre: 'micro-nucleo',
      nombre: 'Separación',
      ingles: 'address spaces',
      categoria: 'ilustracion',
      queEs: 'Que cada programa vea solo su memoria.',
      porQue: 'De nada sirve sacar los archivos a otro programa si cualquiera puede escribir en él.',
      sinElla: 'Un servicio roto volvería a poder estropear a los demás.',
      cita: mit('«L4 basic abstractions»'),
    },
    {
      id: 'micro-aparato',
      padre: 'micronucleo',
      nombre: 'El disco',
      ingles: 'disk',
      categoria: 'ilustracion',
      queEs: 'El mismo aparato. Aquí le da órdenes un programa corriente, el controlador.',
      porQue: 'Darle órdenes al disco no obliga a tener permiso para todo lo demás.',
      detalle: [
        'Cuando acaba interrumpe, y la interrupción llega al núcleo. El controlador se entera porque el núcleo le manda un mensaje.',
      ],
      cita: mit('«L4 services»'),
    },
    {
      id: 'exonucleo',
      padre: null,
      nombre: 'Exonúcleo',
      ingles: 'exokernel',
      categoria: 'ilustracion',
      queEs:
        'El núcleo vigila de quién es cada cosa y no ofrece ningún servicio. Lo demás va en una biblioteca.',
      porQue:
        'Un archivo es una decisión sobre cómo usar el disco. A una base de datos le estorba, porque ella sabe mejor qué va a leer.',
      cita: engler('§1 y §2, págs. 1 y 2'),
    },
    {
      id: 'exo-programa',
      padre: 'exonucleo',
      nombre: 'Tu programa',
      categoria: 'ilustracion',
      queEs: 'Lleva dentro su propio sistema operativo, enlazado como cualquier otra biblioteca.',
      porQue: 'Así cada uno puede elegir el que le convenga, o escribirlo.',
      cita: engler('§1, pág. 1'),
    },
    {
      id: 'exo-biblioteca',
      padre: 'exo-programa',
      nombre: 'Su biblioteca',
      ingles: 'library operating system',
      categoria: 'ilustracion',
      queEs:
        'El código que convierte bloques y páginas en archivos y en memoria. El núcleo no se fía de ella.',
      porQue: 'Si se equivoca, solo perjudica al programa que la lleva.',
      cita: engler('§1, pág. 1'),
    },
    {
      id: 'exo-archivos',
      padre: 'exo-biblioteca',
      nombre: 'Archivos',
      categoria: 'ilustracion',
      queEs: 'La parte que sabe qué bloques forman cada archivo de este programa.',
      porQue: 'Otro programa puede colocarlos de otra manera.',
      sinElla: 'Este programa se queda sin archivos. Los demás tienen su propia copia.',
      detalle: [
        'Si dos programas quieren compartir un archivo, tienen que ponerse de acuerdo en cómo está guardado.',
      ],
      cita: engler('§2, pág. 2'),
    },
    {
      id: 'exo-memoria',
      padre: 'exo-biblioteca',
      nombre: 'Memoria',
      categoria: 'ilustracion',
      queEs: 'La parte que decide qué hacer cuando el programa toca una página que falta.',
      porQue: 'Un recolector de basura o una base de datos saben qué páginas les conviene conservar.',
      sinElla: 'Solo se entera este programa.',
      cita: engler('§2, pág. 2'),
    },
    {
      id: 'exo-nucleo',
      padre: 'exonucleo',
      nombre: 'El núcleo',
      ingles: 'exokernel',
      categoria: 'ilustracion',
      queEs:
        'Reparte bloques de disco, páginas y tiempo, con sus números de verdad, y vigila que nadie use los de otro.',
      porQue: 'Proteger es lo único que no puede hacer un programa por su cuenta.',
      sinElla: 'Se para el ordenador.',
      termino: 'nucleo-del-sistema-operativo',
      cita: engler('§3, pág. 3'),
    },
    {
      id: 'exo-duenos',
      padre: 'exo-nucleo',
      nombre: 'De quién es',
      ingles: 'ownership',
      categoria: 'ilustracion',
      queEs: 'La lista de qué programa tiene cada bloque y cada página.',
      porQue: 'Con saber el dueño basta. No hace falta saber qué hay guardado.',
      sinElla: 'Cualquiera podría leer cualquier bloque del disco.',
      cita: engler('§3, pág. 3'),
    },
    {
      id: 'exo-comprobar',
      padre: 'exo-nucleo',
      nombre: 'Comprobar',
      ingles: 'secure bindings',
      categoria: 'ilustracion',
      queEs: 'Mirar en la lista antes de dejar que un programa use algo.',
      porQue: 'La parte difícil se hace una vez, al repartir. Después la comprobación es rápida.',
      sinElla: 'La lista de dueños no serviría de nada.',
      cita: engler('§3, págs. 3 y 4'),
    },
    {
      id: 'exo-retirar',
      padre: 'exo-nucleo',
      nombre: 'Retirar',
      ingles: 'revocation',
      categoria: 'ilustracion',
      queEs: 'Pedirle a un programa que devuelva algo, y quitárselo si no lo hace.',
      porQue: 'La memoria se acaba, y llegan programas nuevos.',
      sinElla: 'El primero en pedir se quedaría con todo.',
      detalle: [
        'El programa elige qué página devuelve. En el monolítico la elige el núcleo, y el programa ni se entera.',
      ],
      cita: engler('§3, págs. 3 y 6'),
    },
    {
      id: 'exo-aparato',
      padre: 'exonucleo',
      nombre: 'El disco',
      ingles: 'disk',
      categoria: 'ilustracion',
      queEs: 'El mismo aparato. Sus bloques están repartidos entre los programas.',
      porQue:
        'Si dos programas pueden usar el mismo disco sin fiarse el uno del otro, alguien tiene que llevar la cuenta de qué bloque es de quién.',
      cita: engler('§3, pág. 3'),
    },
  ],
  relaciones: [
    {
      tipo: 'necesita',
      desde: 'mono-programa',
      hacia: 'mono-nucleo',
      explicacion: 'Todo lo que pide se lo pide a él.',
    },
    {
      tipo: 'necesita',
      desde: 'mono-nucleo',
      hacia: 'mono-archivos',
      explicacion: 'Lo primero que ejecuta, el programa que arranca a los demás, está en un archivo.',
    },
    {
      tipo: 'necesita',
      desde: 'mono-nucleo',
      hacia: 'mono-memoria',
      explicacion: 'Cada programa que arranca necesita páginas, y las listas del propio núcleo, también.',
    },
    {
      tipo: 'necesita',
      desde: 'mono-nucleo',
      hacia: 'mono-disco',
      explicacion: 'Todo lo que hay en el disco, los programas también, se lee por medio de él.',
    },
    {
      tipo: 'controla',
      desde: 'mono-archivos',
      hacia: 'mono-disco',
      explicacion: 'Le pide un bloque con una llamada a una función, sin salir del núcleo.',
    },
    {
      tipo: 'acuerda',
      desde: 'mono-archivos',
      hacia: 'mono-memoria',
      explicacion: 'Usan la misma caché de bloques, porque nada los separa.',
    },
    {
      tipo: 'necesita',
      desde: 'mono-red',
      hacia: 'mono-memoria',
      explicacion: 'Los paquetes que llegan esperan en páginas suyas hasta que un programa los lee.',
    },
    {
      tipo: 'controla',
      desde: 'mono-disco',
      hacia: 'mono-aparato',
      explicacion: 'Le da las órdenes directamente.',
    },
    {
      tipo: 'necesita',
      desde: 'micro-programa',
      hacia: 'micro-nucleo',
      explicacion: 'Sin él no hay ni turnos ni mensajes.',
    },
    {
      tipo: 'necesita',
      desde: 'micro-archivos',
      hacia: 'micro-nucleo',
      explicacion: 'Es un programa como los demás y corre cuando el núcleo le da un turno.',
    },
    {
      tipo: 'necesita',
      desde: 'micro-disco',
      hacia: 'micro-nucleo',
      explicacion: 'El núcleo le deja tocar el disco y le avisa cuando el disco interrumpe.',
    },
    {
      tipo: 'necesita',
      desde: 'micro-paginador',
      hacia: 'micro-nucleo',
      explicacion: 'El núcleo le cuenta qué programa ha tocado una página que falta.',
    },
    {
      tipo: 'alimenta',
      desde: 'micro-programa',
      hacia: 'mensaje-1',
      explicacion: 'Lo escribe y se queda esperando la respuesta.',
    },
    {
      tipo: 'alimenta',
      desde: 'mensaje-1',
      hacia: 'micro-archivos',
      explicacion: 'Le llega cuando el núcleo le da un turno.',
    },
    {
      tipo: 'alimenta',
      desde: 'micro-archivos',
      hacia: 'mensaje-2',
      explicacion: 'Ha mirado los permisos y sabe qué bloque hace falta.',
    },
    {
      tipo: 'alimenta',
      desde: 'mensaje-2',
      hacia: 'micro-disco',
      explicacion: 'Con el número del bloque ya puede dar la orden.',
    },
    {
      tipo: 'alimenta',
      desde: 'micro-aparato',
      hacia: 'aviso',
      explicacion: 'La interrupción llega al núcleo, que la convierte en un mensaje.',
    },
    {
      tipo: 'alimenta',
      desde: 'aviso',
      hacia: 'micro-disco',
      explicacion: 'Se despierta y mira si la lectura ha ido bien.',
    },
    {
      tipo: 'alimenta',
      desde: 'micro-disco',
      hacia: 'mensaje-3',
      explicacion: 'Contesta al que le pidió el bloque.',
    },
    {
      tipo: 'alimenta',
      desde: 'mensaje-3',
      hacia: 'micro-archivos',
      explicacion: 'Saca del bloque el trozo que se había pedido.',
    },
    {
      tipo: 'alimenta',
      desde: 'micro-archivos',
      hacia: 'mensaje-4',
      explicacion: 'Contesta al que le pidió el archivo.',
    },
    {
      tipo: 'alimenta',
      desde: 'mensaje-4',
      hacia: 'micro-programa',
      explicacion: 'Recibe los datos y sigue.',
    },
    {
      tipo: 'necesita',
      desde: 'mensaje-1',
      hacia: 'micro-mensajes',
      explicacion: 'Lo entrega el núcleo, que mira a quién va y nada más.',
    },
    {
      tipo: 'necesita',
      desde: 'mensaje-2',
      hacia: 'micro-mensajes',
      explicacion: 'Es otra vuelta entera. Se sale de un programa, se pasa por el núcleo y se entra en otro.',
    },
    {
      tipo: 'necesita',
      desde: 'aviso',
      hacia: 'micro-mensajes',
      explicacion: 'Lo escribe el propio núcleo, que es el que ha recibido la interrupción.',
    },
    {
      tipo: 'necesita',
      desde: 'mensaje-3',
      hacia: 'micro-mensajes',
      explicacion: 'El núcleo despierta al que estaba esperando.',
    },
    {
      tipo: 'necesita',
      desde: 'mensaje-4',
      hacia: 'micro-mensajes',
      explicacion: 'Al entregarlo, el núcleo deja correr otra vez a tu programa.',
    },
    {
      tipo: 'controla',
      desde: 'micro-disco',
      hacia: 'micro-aparato',
      explicacion: 'Le da las órdenes, con permiso del núcleo.',
    },
    {
      tipo: 'controla',
      desde: 'micro-hilos',
      hacia: 'micro-programa',
      explicacion: 'Le da el procesador y se lo quita, igual que a los servicios.',
    },
    {
      tipo: 'controla',
      desde: 'micro-paginador',
      hacia: 'micro-espacios',
      explicacion: 'Contesta con la página que presta, y el núcleo la pone en su sitio.',
    },
    {
      tipo: 'necesita',
      desde: 'exo-programa',
      hacia: 'exo-nucleo',
      explicacion: 'De él salen los bloques, las páginas y el tiempo.',
    },
    {
      tipo: 'necesita',
      desde: 'exo-biblioteca',
      hacia: 'exo-nucleo',
      explicacion:
        'Le pide bloques y páginas por su número. Convertirlos en archivos y en memoria es cosa de ella.',
    },
    {
      tipo: 'controla',
      desde: 'exo-archivos',
      hacia: 'exo-comprobar',
      explicacion: 'Le pide un bloque por su número, y no un archivo por su nombre.',
    },
    {
      tipo: 'necesita',
      desde: 'exo-comprobar',
      hacia: 'exo-duenos',
      explicacion: 'Busca el bloque en la lista y mira si es del que lo pide.',
    },
    {
      tipo: 'controla',
      desde: 'exo-retirar',
      hacia: 'exo-memoria',
      explicacion: 'Le pide que devuelva una página, y ella escoge cuál.',
    },
    {
      tipo: 'controla',
      desde: 'exo-nucleo',
      hacia: 'exo-aparato',
      explicacion: 'Lee el bloque si la comprobación ha ido bien.',
    },
    {
      tipo: 'protege',
      desde: 'exo-duenos',
      hacia: 'exo-aparato',
      explicacion: 'Cada bloque tiene su dueño en la lista.',
    },
  ],
  recorridos: [
    {
      id: 'leer-en-el-monolitico',
      titulo: 'Leer en el monolítico',
      pasos: [
        {
          pieza: 'mono-programa',
          texto: 'Quiere 100 bytes de un archivo, a partir del 5000. Se los pide al núcleo.',
        },
        {
          pieza: 'mono-archivos',
          texto:
            'Mira si puede leerlo y hace la cuenta. El byte 5000 cae en el segundo trozo de 4096, que está en el bloque 1.',
        },
        {
          pieza: 'mono-memoria',
          texto: 'Aquí guarda el núcleo los bloques que ha leído hace poco. El 1 no está.',
        },
        {
          pieza: 'mono-disco',
          texto: 'Recibe el número con una llamada a una función, como las de cualquier programa.',
        },
        {
          pieza: 'mono-aparato',
          texto:
            'Lee el bloque y lo deja él mismo en la memoria del núcleo. Mientras tanto, el procesador lo tiene el otro programa.',
        },
        {
          pieza: 'mono-programa',
          texto:
            'Recibe una copia de sus 100 bytes. El bloque entero se queda en el núcleo, por si vuelve a hacer falta.',
        },
      ],
    },
    {
      id: 'leer-otra-vez',
      titulo: 'Leerlo otra vez',
      pasos: [
        {
          pieza: 'mono-programa',
          texto:
            'Pide los mismos 100 bytes un rato después. En los tres ordenadores, el bloque sigue donde lo dejó la lectura de antes.',
        },
        {
          pieza: 'mono-archivos',
          texto: 'Vuelve a mirar el permiso y a hacer la cuenta. Le sale otra vez el bloque 1.',
        },
        { pieza: 'mono-memoria', texto: 'Ahora sí está, y no hay que ir al disco.' },
        {
          pieza: 'mono-programa',
          texto: 'Ya los tiene. Ha bastado con entrar una vez en el núcleo.',
        },
        {
          pieza: 'micro-archivos',
          texto:
            'En el micronúcleo lo tiene guardado el servidor. Esta vez no le hace falta escribir al controlador.',
        },
        { pieza: 'mensaje-4', texto: 'Contesta enseguida. Han sido dos mensajes, el primero y el cuarto.' },
        {
          pieza: 'exo-archivos',
          texto:
            'En el exonúcleo está en la memoria de este mismo programa. Saca los 100 bytes, y en el núcleo no se ha entrado.',
        },
      ],
    },
    {
      id: 'tocar-el-disco',
      titulo: 'Un programa sin permiso',
      pasos: [
        { pieza: 'mono-programa', texto: 'Pide un archivo que es de otra persona.' },
        {
          pieza: 'mono-archivos',
          texto: 'Mira el permiso antes que nada y contesta que no. Al disco ni se le pregunta.',
        },
        {
          pieza: 'mono-programa',
          texto: 'Lo intenta por su cuenta, y escribe en la dirección con la que se dan órdenes al disco.',
        },
        {
          pieza: 'mono-nucleo',
          texto:
            'Esa dirección no está entre las del programa. El procesador deja la instrucción a medias y entra en el núcleo.',
        },
        {
          pieza: 'mono-programa',
          texto:
            'El núcleo lo cierra y se queda con sus páginas. El otro programa no se ha enterado de nada.',
        },
      ],
    },
    {
      id: 'repartir-la-memoria',
      titulo: 'Se acaba la memoria',
      pasos: [
        {
          pieza: 'mono-programa',
          texto: 'Toca una página que todavía no tiene. El procesador para esa instrucción.',
        },
        {
          pieza: 'mono-memoria',
          texto: 'Coge la única que queda libre y la llena de ceros, por si antes ha sido de otro.',
        },
        {
          pieza: 'mono-programa',
          texto: 'Se repite la instrucción, y ahora la página está. El programa no ha notado nada.',
        },
        {
          pieza: 'mono-memoria',
          texto:
            'Ahora es el otro programa el que toca una que no tiene. No queda ninguna libre, y el núcleo elige una de las tuyas.',
        },
        { pieza: 'mono-aparato', texto: 'Lo que tenía se guarda antes en el disco.' },
        {
          pieza: 'mono-memoria',
          texto: 'Pasa al otro, llena de ceros. A ti no te avisa nadie. Lo sabrás cuando la toques.',
        },
      ],
    },
    {
      id: 'llega-un-paquete',
      titulo: 'Llega un paquete',
      pasos: [
        {
          pieza: 'mono-red',
          texto:
            'Sus bytes 36 y 37 forman un 80, el número al que escucha tu programa. Al que estuviera corriendo se le interrumpe.',
        },
        {
          pieza: 'mono-memoria',
          texto: 'Espera en una página del núcleo, porque tu programa todavía no lo ha pedido.',
        },
        { pieza: 'mono-programa', texto: 'Lo pide, y el núcleo le copia lo que trae.' },
      ],
    },
    {
      id: 'leer-en-el-micronucleo',
      titulo: 'Leer en el micronúcleo',
      pasos: [
        {
          pieza: 'micro-programa',
          texto: 'Quiere los mismos 100 bytes, y el núcleo no tiene archivos que ofrecerle.',
        },
        {
          pieza: 'mensaje-1',
          texto:
            'Se los pide al servidor de archivos con un mensaje. El núcleo lo entrega sin mirar qué dice.',
        },
        {
          pieza: 'micro-archivos',
          texto: 'Hace la misma cuenta y le sale el bloque 1. Leerlo no puede, porque es un programa más.',
        },
        { pieza: 'mensaje-2', texto: 'Le manda el número al controlador, que es otro programa.' },
        { pieza: 'micro-disco', texto: 'Le da la orden al disco y se queda esperando.' },
        {
          pieza: 'micro-aparato',
          texto:
            'Lee el bloque. Ahora mismo no hay ningún programa que tenga algo que hacer, y las cuatro banderas están abajo.',
        },
        {
          pieza: 'aviso',
          texto:
            'El disco acaba e interrumpe. La interrupción le llega al núcleo, que se la cuenta al controlador con otro mensaje.',
        },
        {
          pieza: 'mensaje-3',
          texto: 'El controlador le dice al servidor de archivos que el bloque ya está.',
        },
        { pieza: 'mensaje-4', texto: 'El servidor contesta a tu programa.' },
        {
          pieza: 'micro-nucleo',
          texto: 'Quedan cinco sellos, los de cuatro mensajes y un aviso. Todos han pasado por aquí.',
        },
      ],
    },
    {
      id: 'pagina-en-el-micronucleo',
      titulo: 'Pedir memoria por mensaje',
      pasos: [
        { pieza: 'micro-programa', texto: 'Toca una página que todavía no tiene.' },
        {
          pieza: 'micro-nucleo',
          texto:
            'El procesador entra aquí con el fallo. El núcleo para el programa y no sabe qué página darle.',
        },
        {
          pieza: 'micro-mensajes',
          texto: 'Le escribe al paginador qué programa ha fallado y en qué dirección.',
        },
        { pieza: 'micro-paginador', texto: 'Escoge una de sus páginas y contesta con ella.' },
        {
          pieza: 'micro-espacios',
          texto:
            'El núcleo ve pasar la respuesta y apunta la página en el mapa del programa. Ahora está en los dos.',
        },
        {
          pieza: 'micro-programa',
          texto: 'Se repite la instrucción y sigue. De los dos mensajes no se ha enterado.',
        },
      ],
    },
    {
      id: 'un-mensaje',
      titulo: 'Un mensaje, despacio y deprisa',
      pasos: [
        {
          pieza: 'micro-mensajes',
          texto:
            'Primero, despacio. Tu programa entra, el núcleo copia la pregunta en una cola suya y sale. Van dos cruces y una copia.',
        },
        {
          pieza: 'micro-mensajes',
          texto: 'El servidor entra a ver si hay algo. El núcleo le copia la pregunta y sale con él.',
        },
        {
          pieza: 'micro-mensajes',
          texto: 'La respuesta hace el mismo camino. El servidor entra, la deja en la cola y sale.',
        },
        {
          pieza: 'micro-mensajes',
          texto: 'Tu programa entra a recogerla. Ocho cruces y cuatro copias para una pregunta.',
        },
        {
          pieza: 'micro-mensajes',
          texto:
            'Ahora, como lo hace L4. El servidor había entrado antes y espera dentro del núcleo. No hay ninguna cola.',
        },
        {
          pieza: 'micro-mensajes',
          texto:
            'Entra tu programa, que en una sola petición pregunta y se queda esperando la respuesta. Sale el servidor, con la pregunta en los registros.',
        },
        {
          pieza: 'micro-mensajes',
          texto:
            'El servidor contesta y espera a la siguiente, también en una sola petición. Entra él y sale tu programa. Cuatro cruces y ninguna copia.',
        },
      ],
    },
    {
      id: 'turnos',
      titulo: 'Uno no suelta el procesador',
      pasos: [
        {
          pieza: 'micro-programa',
          texto:
            'Da vueltas a las mismas líneas y no le pide nada a nadie. Por su voluntad no va a entrar nunca en el núcleo.',
        },
        {
          pieza: 'micro-hilos',
          texto:
            'Suena el reloj, y el procesador entra aquí quiera el programa o no. Se le ha acabado el turno.',
        },
        {
          pieza: 'micro-archivos',
          texto: 'Le toca al servidor de archivos, que en la rueda es uno más.',
        },
        {
          pieza: 'micro-programa',
          texto: 'Cuando le vuelve a tocar, sigue por la vuelta en la que iba.',
        },
      ],
    },
    {
      id: 'tocar-la-memoria-del-otro',
      titulo: 'Escribir en la memoria de otro',
      pasos: [
        {
          pieza: 'micro-programa',
          texto: 'Quiere cambiar la lista de permisos, que está en la memoria del servidor de archivos.',
        },
        {
          pieza: 'micro-espacios',
          texto:
            'En su mapa hay tres páginas, y ninguna es del servidor. No hay dirección que pueda escribir para llegar allí.',
        },
        {
          pieza: 'micro-paginador',
          texto: 'Le llega el fallo, como cuando falta una página. Aquí no falta ninguna que él pueda dar.',
        },
        {
          pieza: 'micro-archivos',
          texto: 'El programa acaba cerrado. El servidor sigue con lo suyo y no se ha enterado de nada.',
        },
      ],
    },
    {
      id: 'falla-el-controlador',
      titulo: 'Se estrella el controlador',
      pasos: [
        {
          pieza: 'micro-disco',
          texto: 'Le ha llegado el número del bloque. Antes de dar la orden usa un puntero equivocado.',
        },
        {
          pieza: 'micro-nucleo',
          texto:
            'Para el núcleo es un programa que ha tocado lo que no era suyo. Lo cierra, y todo lo demás sigue.',
        },
        { pieza: 'micro-disco', texto: 'Se arranca otro, que no sabe nada de lo que estaba a medias.' },
        {
          pieza: 'mensaje-2',
          texto:
            'El servidor de archivos le manda otra vez el mismo número. Leer dos veces un bloque no estropea nada.',
        },
        {
          pieza: 'micro-aparato',
          texto: 'El disco lee el bloque. A tu programa le parecerá que esta vez ha tardado más.',
        },
      ],
    },
    {
      id: 'el-disco-escribe-solo',
      titulo: 'El disco escribe donde le dicen',
      pasos: [
        {
          pieza: 'micro-disco',
          texto:
            'En la orden va también dónde quiere el bloque. Por un error, da una dirección que no es suya.',
        },
        {
          pieza: 'micro-aparato',
          texto:
            'El disco lo lleva él a la memoria, sin pasar por el procesador, que es el que vigila las paredes.',
        },
        {
          pieza: 'micro-programa',
          texto: 'Le cae encima de una de sus páginas. No salta ningún fallo, y lo que había ya no está.',
        },
        {
          pieza: 'micro-espacios',
          texto:
            'Hace falta otra pared, delante del disco, con la lista de la memoria que puede tocar. Esa pared es la IOMMU.',
        },
      ],
    },
    {
      id: 'leer-en-el-exonucleo',
      titulo: 'Leer en el exonúcleo',
      pasos: [
        {
          pieza: 'exo-programa',
          texto: 'Quiere los mismos 100 bytes, y llama a una función de su propia biblioteca.',
        },
        {
          pieza: 'exo-archivos',
          texto: 'La cuenta se hace aquí, dentro del programa. Todavía no se ha entrado en el núcleo.',
        },
        {
          pieza: 'exo-comprobar',
          texto: 'Ahora sí. El núcleo recibe un 1, el número del bloque, y no sabe para qué lo quieren.',
        },
        { pieza: 'exo-duenos', texto: 'El 1 es de este programa, y la barrera se levanta.' },
        {
          pieza: 'exo-aparato',
          texto: 'Lee el bloque. Mientras tanto, el procesador lo tiene el otro programa.',
        },
        {
          pieza: 'exo-archivos',
          texto: 'El bloque llega entero a la biblioteca, que saca de él los 100 bytes.',
        },
      ],
    },
    {
      id: 'pagina-en-el-exonucleo',
      titulo: 'La biblioteca pone una página',
      pasos: [
        { pieza: 'exo-programa', texto: 'Toca una página que todavía no tiene.' },
        {
          pieza: 'exo-nucleo',
          texto:
            'Recibe el fallo y se lo devuelve al mismo programa. Qué hacer con él es cosa de su biblioteca.',
        },
        {
          pieza: 'exo-memoria',
          texto:
            'Mira cuáles hay libres y pide la 5. La pide por su número, que es el que tiene en la memoria.',
        },
        {
          pieza: 'exo-duenos',
          texto: 'La 5 no era de nadie. El núcleo la apunta a nombre de este programa.',
        },
        {
          pieza: 'exo-programa',
          texto: 'La biblioteca la pone en su sitio, se repite la instrucción y sigue.',
        },
      ],
    },
    {
      id: 'pedir-un-bloque-ajeno',
      titulo: 'Pedir un bloque de otro',
      pasos: [
        { pieza: 'exo-archivos', texto: 'Pide el bloque 3.' },
        { pieza: 'exo-duenos', texto: 'El 3 es del otro programa.' },
        {
          pieza: 'exo-comprobar',
          texto:
            'La barrera no se mueve. El núcleo no te dice qué hay en ese bloque, porque tampoco lo sabe.',
        },
        {
          pieza: 'exo-duenos',
          texto: 'El otro programa dice que también lo puedes leer, y queda apuntado al lado de su nombre.',
        },
        { pieza: 'exo-comprobar', texto: 'Vuelves a pedir el 3, y ahora se levanta.' },
        {
          pieza: 'exo-aparato',
          texto:
            'Ya lo lees. Falta saber cómo guarda las cosas la biblioteca del otro, y eso el núcleo no te lo puede decir.',
        },
      ],
    },
    {
      id: 'elegir-el-bloque',
      titulo: 'Elegir dónde se guarda',
      pasos: [
        {
          pieza: 'exo-archivos',
          texto: 'Su archivo ocupa los bloques 4, 1 y 6, en ese orden. Ha crecido, y no cabe en los tres.',
        },
        {
          pieza: 'exo-duenos',
          texto: 'La lista la puede leer cualquiera. El 7 no es de nadie, y está al lado del 6.',
        },
        { pieza: 'exo-comprobar', texto: 'Pide el 7 y ningún otro. Como no tiene dueño, se lo queda.' },
        {
          pieza: 'exo-aparato',
          texto:
            'Escribe en él. Al leer el archivo seguido, del 6 al 7 el disco no tendrá que ir a otra parte.',
        },
      ],
    },
    {
      id: 'retirar-una-pagina',
      titulo: 'El núcleo pide una página',
      pasos: [
        {
          pieza: 'exo-retirar',
          texto:
            'El otro programa necesita una página y no queda ninguna. El núcleo te pide que devuelvas una.',
        },
        {
          pieza: 'exo-memoria',
          texto: 'La biblioteca elige la 2, que es la que menos falta le va a hacer.',
        },
        {
          pieza: 'exo-aparato',
          texto: 'Lo que tenía lo guarda antes en un bloque suyo, el 14.',
        },
        { pieza: 'exo-retirar', texto: 'La suelta, y el núcleo la recoge.' },
        { pieza: 'exo-duenos', texto: 'En la lista cambia de dueño. Ya es del otro programa.' },
      ],
    },
    {
      id: 'retirar-a-la-fuerza',
      titulo: 'La biblioteca no contesta',
      pasos: [
        {
          pieza: 'exo-retirar',
          texto: 'Nadie ha devuelto nada. El núcleo repite la petición, ahora con un plazo de 50 µs.',
        },
        {
          pieza: 'exo-nucleo',
          texto:
            'El plazo se ha cumplido. El núcleo coge la 2 y guarda lo que tenía en el bloque 14, que la biblioteca había dejado dicho para esto.',
        },
        {
          pieza: 'exo-memoria',
          texto: 'Deja escrito cuál se ha llevado. La biblioteca lo leerá cuando vuelva a correr.',
        },
        {
          pieza: 'exo-programa',
          texto: 'La página ya es del otro. Este programa sigue con tres, y sabe cuál le falta.',
        },
      ],
    },
    {
      id: 'se-estrella-el-de-los-archivos',
      titulo: 'Un error en los archivos',
      pasos: [
        {
          pieza: 'mono-archivos',
          texto: 'En el monolítico escribe donde no debe. Esa memoria es de todo el núcleo.',
        },
        {
          pieza: 'mono-nucleo',
          texto:
            'xv6 se para del todo. Linux prueba a cerrar solo el programa que estaba dentro, y no siempre puede.',
        },
        { pieza: 'micro-archivos', texto: 'En el micronúcleo, el mismo error se queda en este programa.' },
        { pieza: 'micro-nucleo', texto: 'El núcleo lo cierra. Se puede volver a arrancar sin apagar nada.' },
        { pieza: 'exo-archivos', texto: 'En el exonúcleo, el error está en la copia de un solo programa.' },
        { pieza: 'exo-programa', texto: 'Se estropea él. El otro tiene su propia biblioteca, y sigue.' },
      ],
    },
  ],
};

export default lamina;
