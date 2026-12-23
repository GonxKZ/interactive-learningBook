import type { Tramo } from '#dominio/anatomia/anatomia.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const axboe = (lugar: string) => ({ recurso: '16_pap_2019_axboe_efficient_io_with_io_uring', lugar });
const manual = (lugar: string) => ({ recurso: 'axboe-2025-io-uring-setup-2-12', lugar });

/** Los sitios son los que da `mapa.c` en Linux 7.0, con ocho entradas de envío. */
const bytes = (desde: number, hasta: number): Tramo => ({
  regla: 'bytes del trozo de los dos anillos',
  desde,
  hasta,
});

const lamina: Lamina = {
  id: 'lam-anillos-de-io-uring',
  titulo: 'Dos anillos entre un programa y el núcleo',
  pregunta:
    'Si el programa y el núcleo escriben a la vez en la misma memoria y no hay ningún cerrojo, ¿por qué no se pisan?',
  omite: [
    'Es una instancia de ocho entradas de envío y dieciséis de terminación, creada en Linux 7.0. Las posiciones de cada campo las elige el núcleo y las dice al crearla. En otra versión pueden ser otras.',
    'No dibuja `dropped` ni `overflow`, dos contadores de lo que ha salido mal, ni las máscaras, que son dos números que no cambian.',
    'No dibuja las operaciones registradas ni los búferes que elige el núcleo. Con ellos cambian algunos campos de la entrada, y los dos anillos funcionan igual.',
    'Con `IORING_SETUP_NO_SQARRAY`, el array de índices no existe.',
  ],
  fuentes: [axboe('§4.0 a §4.2, págs. 3 a 6'), axboe('§6.0, págs. 10 y 11'), manual('IORING_FEAT_NODROP')],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      ingles: 'application',
      categoria: 'implementacion',
      queEs: 'Quien quiere leer y escribir. Mete peticiones en un anillo y saca respuestas del otro.',
      porQue:
        'Cada vez que entra en el núcleo paga el cruce. Con los anillos puede preparar muchas cosas y entrar una vez, o ninguna.',
      sinElla:
        'Nadie movería la cola de envío ni la cabeza de terminación, y los anillos se quedarían quietos.',
      termino: 'proceso',
      cita: axboe('§4.0, pág. 3'),
    },
    {
      id: 'bufer',
      padre: 'programa',
      nombre: 'El búfer',
      ingles: 'buffer',
      categoria: 'implementacion',
      queEs: 'La memoria del programa donde el núcleo dejará los bytes leídos, o de donde los tomará.',
      porQue:
        'La petición lleva su dirección y no los datos. Así una lectura de un megabyte ocupa en el anillo lo mismo que una de un byte.',
      sinElla: 'La operación no tendría dónde dejar los datos y contestaría con un error.',
      detalle: [
        'Está prestado desde que el núcleo recoge la petición hasta que llega la respuesta. Reutilizar la entrada de envío se puede antes. Reutilizar esto, no.',
      ],
      termino: 'aviso-de-terminacion',
      cita: axboe('§4.1, pág. 4'),
    },
    {
      id: 'entrar',
      padre: 'programa',
      nombre: 'La llamada',
      ingles: 'io_uring_enter',
      categoria: 'implementacion',
      queEs:
        'La única llamada al sistema del trabajo diario. Lleva cuántas peticiones nuevas hay y a cuántas respuestas esperar.',
      porQue: 'Escribir en una memoria compartida no despierta a nadie. Hay que decirle al núcleo que mire.',
      sinElla:
        'Las peticiones se quedarían escritas. Solo sobra si hay un hilo del núcleo vigilando la cola.',
      detalle: [
        'Encargar y esperar van en la misma llamada. Con la aio de antes hacían falta dos.',
        'Quien no quiera esperar puede mirar la cola de terminación por su cuenta, sin entrar.',
      ],
      termino: 'llamada-al-sistema',
      cita: axboe('§5.0, págs. 8 y 9'),
    },
    {
      id: 'compartida',
      padre: null,
      nombre: 'Memoria compartida',
      ingles: 'shared memory',
      categoria: 'implementacion',
      queEs:
        'Dos trozos de memoria del núcleo que también están en el mapa del programa. En uno van los dos anillos y en el otro, las entradas de envío.',
      porQue:
        'Con aio, cada operación copiaba 104 bytes entre el programa y el núcleo. Aquí los dos miran los mismos bytes.',
      sinElla: 'Habría que copiar cada petición hacia dentro y cada respuesta hacia fuera.',
      detalle: [
        'La pone el programa en su mapa con `mmap` sobre el descriptor que devuelve `io_uring_setup`.',
      ],
      capitulo: 'archivos-en-memoria',
      cita: axboe('§5.0, págs. 6 a 8'),
    },
    {
      id: 'envio',
      padre: 'compartida',
      nombre: 'Anillo de envío',
      ingles: 'submission queue, SQ',
      categoria: 'implementacion',
      queEs: 'Por donde van las peticiones. Mete el programa y saca el núcleo.',
      porQue:
        'Con un solo lado metiendo y un solo lado sacando, cada contador tiene un único dueño y no hace falta cerrojo.',
      sinElla: 'El programa no tendría por dónde pedir nada sin una llamada por petición.',
      cita: axboe('§4.0, pág. 3'),
    },
    {
      id: 'cabeza-de-envio',
      padre: 'envio',
      nombre: 'Cabeza de envío',
      ingles: 'SQ head',
      categoria: 'implementacion',
      queEs: 'Cuántas peticiones ha recogido el núcleo desde que se creó el anillo. Solo la mueve él.',
      porQue: 'Le dice al programa qué entradas están libres otra vez.',
      sinElla: 'El programa no sabría si hay sitio y pisaría peticiones que nadie ha leído.',
      detalle: ['Es un entero de 32 bits que nunca se pone a cero. Al llegar al máximo pasa a 0 y sigue.'],
      ocupa: bytes(0, 3),
      cita: axboe('§4.2, págs. 5 y 6'),
    },
    {
      id: 'cola-de-envio',
      padre: 'envio',
      nombre: 'Cola de envío',
      ingles: 'SQ tail',
      categoria: 'implementacion',
      queEs: 'Cuántas peticiones ha metido el programa. Solo la mueve él.',
      porQue: 'Subirla es entregar la petición. Hasta ese momento, el núcleo no mira la entrada.',
      sinElla: 'El núcleo no podría distinguir una entrada terminada de una a medio escribir.',
      detalle: [
        'Tiene que verse después de todo lo escrito en la entrada. Por eso se escribe con `memory_order_release`.',
        'Está en la misma línea de caché que los otros tres contadores, así que cada vez que un lado mueve el suyo, el otro tiene que volver a traer la línea.',
      ],
      ocupa: bytes(4, 7),
      cita: axboe('§6.0, págs. 10 y 11'),
    },
    {
      id: 'banderas',
      padre: 'envio',
      nombre: 'Las banderas',
      ingles: 'SQ flags',
      categoria: 'implementacion',
      queEs: 'Avisos del núcleo al programa, un bit cada uno. Los lee el programa antes de decidir si entra.',
      porQue: 'El núcleo no puede llamar al programa. Deja escrito lo que tiene que saber.',
      detalle: [
        '`IORING_SQ_NEED_WAKEUP` dice que el hilo que vigilaba se ha dormido y hay que despertarlo.',
        '`IORING_SQ_CQ_OVERFLOW` dice que hay respuestas que no caben en el anillo de terminación.',
      ],
      cita: axboe('§8.3, pág. 15'),
    },
    {
      id: 'indices',
      padre: 'envio',
      nombre: 'Los índices',
      ingles: 'SQ array',
      categoria: 'implementacion',
      queEs: 'Lo que hay de verdad en el anillo de envío. Cada hueco dice en qué puesto está la petición.',
      porQue:
        'Deja preparar las entradas en cualquier orden y entregarlas juntas. Les servía a los programas que ya tenían sus peticiones dentro de otras estructuras.',
      sinElla:
        'Las entradas se recogen por orden. Desde Linux 6.6 se puede elegir, y el núcleo se ahorra esta lectura.',
      cabida: [
        { cuantos: 8, de: 'índices' },
        { cuantos: 4, de: 'bytes' },
      ],
      ocupa: bytes(320, 351),
      cita: axboe('§4.2, págs. 5 y 6'),
    },
    {
      id: 'entradas',
      padre: 'compartida',
      nombre: 'Entradas de envío',
      ingles: 'submission queue entries, SQE',
      categoria: 'implementacion',
      queEs: 'Las peticiones, una por hueco. Las escribe el programa y las lee el núcleo.',
      porQue: 'Una petición son muchos datos, y tienen que estar en un sitio que vean los dos sin copiarlos.',
      sinElla: 'El núcleo sabría que hay algo que hacer y no qué.',
      detalle: [
        'El hueco vuelve a ser del programa en cuanto el núcleo lo ha recogido, aunque la operación siga en marcha.',
      ],
      cabida: [
        { cuantos: 8, de: 'entradas' },
        { cuantos: 64, de: 'bytes' },
      ],
      cita: axboe('§4.1, págs. 3 y 4'),
    },
    {
      id: 'encargo',
      padre: 'entradas',
      nombre: 'Lo que se pide',
      ingles: 'opcode, fd, off, addr, len',
      categoria: 'implementacion',
      queEs: 'Qué operación, con qué descriptor, desde qué byte, con qué memoria y cuántos bytes.',
      porQue: 'Es lo mismo que recibiría `pread` en sus registros, más un número que dice qué hacer.',
      detalle: ['El hueco conserva lo de la petición anterior. Lo que no se use hay que ponerlo a cero.'],
      cita: axboe('§4.1, pág. 4'),
    },
    {
      id: 'etiqueta',
      padre: 'entradas',
      nombre: 'La etiqueta',
      ingles: 'user_data',
      categoria: 'implementacion',
      queEs: 'Ocho bytes que el núcleo no interpreta. Los copia tal cual en la respuesta.',
      porQue: 'Las respuestas llegan en cualquier orden, y hay que saber de qué petición es cada una.',
      sinElla: 'Con dos lecturas pendientes no se sabría cuál ha terminado.',
      detalle: ['Lo corriente es guardar aquí la dirección de un `struct` con todo lo del cliente.'],
      cita: axboe('§4.1, págs. 3 y 4'),
    },
    {
      id: 'terminacion',
      padre: 'compartida',
      nombre: 'Anillo de terminación',
      ingles: 'completion queue, CQ',
      categoria: 'implementacion',
      queEs: 'Por donde vuelven las respuestas. Mete el núcleo y saca el programa.',
      porQue:
        'Las operaciones acaban cuando quieren, y el resultado tiene que esperar en algún sitio a que lo lean.',
      sinElla: 'El programa tendría que preguntar por cada operación con una llamada.',
      detalle: ['Mide el doble que el de envío si no se pide otra cosa.'],
      cita: axboe('§4.2, págs. 5 y 6'),
    },
    {
      id: 'cabeza-de-terminacion',
      padre: 'terminacion',
      nombre: 'Cabeza de terminación',
      ingles: 'CQ head',
      categoria: 'implementacion',
      queEs: 'Cuántas respuestas ha recogido el programa. Solo la mueve él.',
      porQue: 'Devuelve los huecos. El núcleo no escribe encima de una respuesta que nadie ha leído.',
      sinElla: 'El anillo se llenaría y no volvería a tener sitio.',
      ocupa: bytes(8, 11),
      cita: axboe('§4.2, pág. 5'),
    },
    {
      id: 'cola-de-terminacion',
      padre: 'terminacion',
      nombre: 'Cola de terminación',
      ingles: 'CQ tail',
      categoria: 'implementacion',
      queEs: 'Cuántas respuestas ha metido el núcleo. Solo la mueve él.',
      porQue: 'Con mirarla, el programa sabe si hay algo nuevo sin hacer ninguna llamada.',
      sinElla: 'El programa leería respuestas a medio escribir o de la vuelta anterior.',
      detalle: [
        'El programa la lee con `memory_order_acquire`, para ver también todo lo que se escribió antes.',
      ],
      ocupa: bytes(12, 15),
      cita: axboe('§4.2, pág. 5'),
    },
    {
      id: 'respuestas',
      padre: 'terminacion',
      nombre: 'Las respuestas',
      ingles: 'completion queue events, CQE',
      categoria: 'implementacion',
      queEs: 'La etiqueta de la petición, el resultado y unas banderas.',
      porQue: 'Es lo que habría devuelto la llamada corriente, más el dato que dice de quién es.',
      sinElla: 'No se sabría cuántos bytes se han leído ni si ha habido un error.',
      detalle: ['Un resultado negativo es un número de error, como en cualquier llamada al sistema.'],
      cabida: [
        { cuantos: 16, de: 'respuestas' },
        { cuantos: 16, de: 'bytes' },
      ],
      ocupa: bytes(64, 319),
      cita: axboe('§4.1, págs. 3 y 4'),
    },
    {
      id: 'nucleo',
      padre: null,
      nombre: 'El núcleo',
      ingles: 'kernel',
      categoria: 'implementacion',
      queEs: 'Quien hace las operaciones. Saca peticiones de un anillo y mete respuestas en el otro.',
      porQue: 'Solo él puede tocar los aparatos y los sockets de todos.',
      sinElla: 'Nadie recogería las peticiones.',
      termino: 'nucleo-del-sistema-operativo',
      cita: axboe('§4.0, pág. 3'),
    },
    {
      id: 'operacion',
      padre: 'nucleo',
      nombre: 'La operación',
      ingles: 'request',
      categoria: 'implementacion',
      queEs: 'Una petición ya recogida, con todo lo que hace falta copiado en la memoria del núcleo.',
      porQue: 'Puede tardar mucho, y el programa quiere volver a usar el hueco enseguida.',
      sinElla: 'La entrada de envío no se podría reutilizar hasta que la operación acabara.',
      detalle: [
        'Si los datos ya están en la memoria, se hace en el momento y la respuesta está puesta antes de que vuelva la llamada.',
        'Si hay que esperar, queda pendiente y el programa sigue.',
      ],
      cita: axboe('§4.2, pág. 6, y §9.2, pág. 16'),
    },
    {
      id: 'hilo',
      padre: 'nucleo',
      nombre: 'El hilo que vigila',
      ingles: 'SQPOLL thread',
      categoria: 'implementacion',
      queEs:
        'Un hilo del núcleo que mira la cola de envío sin parar. Solo existe si se pide al crear los anillos.',
      porQue: 'Quita la última llamada al sistema. El programa escribe en su memoria y alguien se da cuenta.',
      detalle: [
        'Ocupa un procesador mientras hay trabajo. Después de un rato sin nada, un segundo si no se dice otra cosa, enciende una bandera y se duerme.',
        'En la lista de hilos del proceso aparece con el nombre `iou-sqp-` y un número.',
      ],
      termino: 'sondeo',
      cita: axboe('§8.3, págs. 14 y 15'),
    },
    {
      id: 'sobrantes',
      padre: 'nucleo',
      nombre: 'Las que no caben',
      ingles: 'CQ overflow',
      categoria: 'implementacion',
      queEs: 'Una lista en la memoria del núcleo con las respuestas que han encontrado el anillo lleno.',
      porQue:
        'Las operaciones ya están hechas. Tirar su respuesta sería dejar al programa esperando para siempre.',
      detalle: [
        'Existe desde Linux 5.5. En 2019, evitar que el anillo se llenara era cosa del programa.',
        'Pasan al anillo cuando el programa hace sitio y vuelve a entrar.',
      ],
      cita: manual('IORING_FEAT_NODROP'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'programa',
      hacia: 'cola-de-envio',
      explicacion: 'La sube después de escribir cada entrada. El núcleo solo la lee.',
    },
    {
      tipo: 'controla',
      desde: 'nucleo',
      hacia: 'cabeza-de-envio',
      explicacion: 'La sube al recoger cada petición. El programa solo la lee.',
    },
    {
      tipo: 'controla',
      desde: 'nucleo',
      hacia: 'cola-de-terminacion',
      explicacion: 'La sube después de escribir cada respuesta. El programa solo la lee.',
    },
    {
      tipo: 'controla',
      desde: 'programa',
      hacia: 'cabeza-de-terminacion',
      explicacion: 'La sube al terminar de leer cada respuesta. El núcleo solo la lee.',
    },
    {
      tipo: 'apunta',
      desde: 'indices',
      hacia: 'entradas',
      explicacion: 'Cada índice dice en qué puesto está la siguiente petición.',
    },
    {
      tipo: 'precede',
      desde: 'encargo',
      hacia: 'cola-de-envio',
      explicacion:
        'Todo lo escrito en la entrada tiene que verse antes que la cola movida. Si no, el núcleo puede leer media petición.',
    },
    {
      tipo: 'precede',
      desde: 'respuestas',
      hacia: 'cola-de-terminacion',
      explicacion: 'Lo mismo del otro lado. El núcleo escribe la respuesta y después mueve la cola.',
    },
    {
      tipo: 'transforma',
      desde: 'encargo',
      hacia: 'operacion',
      explicacion: 'El núcleo copia lo que necesita y la entrada queda libre.',
    },
    {
      tipo: 'copia',
      desde: 'respuestas',
      hacia: 'etiqueta',
      explicacion: 'Los ocho bytes de la petición vuelven tal cual en su respuesta.',
    },
    {
      tipo: 'alimenta',
      desde: 'operacion',
      hacia: 'respuestas',
      explicacion: 'Al acabar deja su resultado en el primer hueco libre.',
    },
    {
      tipo: 'alimenta',
      desde: 'operacion',
      hacia: 'bufer',
      explicacion: 'En una lectura, los bytes van directos al búfer del programa.',
    },
    {
      tipo: 'apunta',
      desde: 'encargo',
      hacia: 'bufer',
      explicacion: 'La petición lleva la dirección del búfer, y no los datos.',
    },
    {
      tipo: 'controla',
      desde: 'entrar',
      hacia: 'nucleo',
      explicacion: 'Le dice que recoja las peticiones nuevas y a cuántas respuestas tiene que esperar.',
    },
    {
      tipo: 'espera',
      desde: 'entrar',
      hacia: 'cola-de-terminacion',
      explicacion: 'Si se le pide esperar, no vuelve hasta que haya tantas respuestas nuevas.',
    },
    {
      tipo: 'equivale',
      desde: 'hilo',
      hacia: 'entrar',
      explicacion:
        'Recoge las peticiones sin que nadie se lo diga. Mientras está despierto, la llamada sobra.',
    },
    {
      tipo: 'controla',
      desde: 'hilo',
      hacia: 'banderas',
      explicacion: 'Enciende una antes de dormirse, para que el programa sepa que tiene que despertarlo.',
    },
    {
      tipo: 'alimenta',
      desde: 'sobrantes',
      hacia: 'terminacion',
      explicacion: 'Pasan al anillo cuando el programa ha hecho sitio y entra otra vez.',
    },
    {
      tipo: 'controla',
      desde: 'sobrantes',
      hacia: 'banderas',
      explicacion: 'Mientras quede alguna, hay una bandera encendida que lo dice.',
    },
    {
      tipo: 'necesita',
      desde: 'operacion',
      hacia: 'bufer',
      explicacion:
        'Lo tiene prestado hasta que contesta. Si el programa lo libera antes, el núcleo escribe donde ya no debe.',
    },
  ],
  recorridos: [
    {
      id: 'una-lectura',
      titulo: 'Una lectura, de la petición a la respuesta',
      pasos: [
        {
          pieza: 'encargo',
          texto: 'El programa escribe en un hueco libre qué quiere leer, de dónde y en qué búfer.',
        },
        { pieza: 'etiqueta', texto: 'Pone un número para reconocer la respuesta, por ejemplo 2019.' },
        { pieza: 'indices', texto: 'Apunta en el anillo el puesto en el que está la entrada.' },
        {
          pieza: 'cola-de-envio',
          texto: 'Sube la cola de 0 a 1. Hasta aquí todo ha sido escribir en su memoria.',
        },
        { pieza: 'entrar', texto: 'Entra en el núcleo y le dice que hay una nueva.' },
        {
          pieza: 'operacion',
          texto: 'El núcleo lee el índice, lee la entrada y se queda con lo que necesita.',
        },
        { pieza: 'cabeza-de-envio', texto: 'Sube la cabeza de 0 a 1. El hueco vuelve a ser del programa.' },
        { pieza: 'bufer', texto: 'Los bytes leídos van al búfer.' },
        {
          pieza: 'respuestas',
          texto: 'El núcleo escribe la respuesta, con el 2019 y cuántos bytes ha leído.',
        },
        {
          pieza: 'cola-de-terminacion',
          texto: 'Y sube la cola de terminación. Ahora el programa puede verla.',
        },
        { pieza: 'cabeza-de-terminacion', texto: 'El programa la lee, sube la cabeza y devuelve el hueco.' },
      ],
    },
    {
      id: 'media-peticion',
      titulo: 'La cola se mueve antes de tiempo',
      pasos: [
        {
          pieza: 'encargo',
          texto:
            'El programa va a escribir la operación y la dirección. En el hueco queda lo de la vez anterior.',
        },
        {
          pieza: 'cola-de-envio',
          texto: 'Sin barrera, el compilador o el procesador adelantan esta escritura.',
        },
        {
          pieza: 'operacion',
          texto:
            'El núcleo ve una petición nueva y la lee. La operación es la de ahora y la dirección, la de antes.',
        },
        { pieza: 'bufer', texto: 'Los bytes van a un búfer que ya era de otra cosa. Nadie da ningún error.' },
      ],
    },
    {
      id: 'mas-respuestas-que-huecos',
      titulo: 'Diecisiete respuestas y dieciséis huecos',
      pasos: [
        {
          pieza: 'cola-de-envio',
          texto:
            'El programa pide más y más sin recoger nada. Los huecos de envío se liberan enseguida, así que puede.',
        },
        { pieza: 'respuestas', texto: 'Las dieciséis primeras respuestas llenan el anillo.' },
        { pieza: 'sobrantes', texto: 'La siguiente no cabe. El núcleo la guarda en su memoria.' },
        { pieza: 'banderas', texto: 'Y enciende la bandera que avisa de que hay respuestas fuera.' },
        { pieza: 'cabeza-de-terminacion', texto: 'El programa recoge las que hay y sube la cabeza.' },
        { pieza: 'entrar', texto: 'Tiene que entrar otra vez para que las guardadas pasen al anillo.' },
      ],
    },
  ],
};

export default lamina;
