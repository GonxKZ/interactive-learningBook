import type { Lamina } from '#dominio/anatomia/lamina.ts';

const intel = (lugar: string) => ({ recurso: 'intel-2026-sdm-vol3a', lugar });
const xv6 = (lugar: string) => ({ recurso: '03-libro-2025-xv6-riscv-rev5', lugar });
const DUARTE = { recurso: '03-guia_curso-2009-duarte-kernel-mm', lugar: 'tercer a sexto párrafos' };

const lamina: Lamina = {
  id: 'lam-viaje-de-un-fallo-de-pagina',
  titulo: 'El viaje de un fallo de página',
  pregunta: '¿Qué ocurre entre que una escritura no encuentra su marco y la misma escritura sale bien?',
  omite: [
    'No están la TLB ni las cachés, y la tabla se ve de una pieza. En la memoria es un árbol de cuatro niveles.',
    'Hay un solo proceso a la vista. En el recorrido de `fork`, el otro está fuera del dibujo.',
    'Los números de marco son inventados. Linux no enseña los de verdad a un programa corriente.',
    'La instrucción, la tabla y las notas del núcleo son de papel porque son información. Lo que se puede tocar, el procesador, la RAM y el disco, va en su material, y nada está a escala.',
  ],
  fuentes: [intel('§5.7'), xv6('§5.1 y §5.3 a §5.5'), DUARTE],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa',
      ingles: 'user program',
      categoria: 'implementacion',
      queEs:
        'Lo que se estaba ejecutando cuando hubo que parar. No se entera de nada de lo que viene después.',
      porQue:
        'El fallo tiene que ser invisible para él. Si cada programa tuviera que contar con que una escritura se quede a medias, no se podría escribir ninguno.',
      termino: 'proceso',
    },
    {
      id: 'programa/instruccion',
      padre: 'programa',
      nombre: 'La instrucción que falla',
      categoria: 'abi',
      queEs: '`movb $1, (%rdi)`: escribe un 1 en la dirección que hay en `rdi`.',
      porQue:
        'Es una escritura como cualquier otra. El compilador no sabe si la página está puesta, y el programa tampoco.',
      sinElla: 'No habría fallo. Los marcos se dan porque alguien toca la página.',
      detalle: [
        'Con una lectura pasa lo mismo. En el recorrido del disco es `movzbl (%rdi), %eax`, que trae un byte a un registro.',
        'Se ejecuta dos veces. La primera no cambia nada, ni en la memoria ni en los registros, y por eso se puede repetir.',
      ],
      cita: intel('§5.7'),
    },
    {
      id: 'procesador',
      padre: null,
      nombre: 'El procesador',
      ingles: 'processor',
      categoria: 'implementacion',
      queEs: 'Se da cuenta de que algo va mal y avisa. No sabe arreglarlo.',
      porQue:
        'Es el único que ve todos los accesos. Lo que hay que hacer con uno que falla depende de lo que se prometió al programa, y eso no lo sabe un circuito.',
    },
    {
      id: 'procesador/mmu',
      padre: 'procesador',
      nombre: 'La MMU',
      ingles: 'memory management unit',
      categoria: 'implementacion',
      queEs: 'Traduce la dirección y comprueba el permiso antes de dejar salir nada hacia la memoria.',
      porQue: 'Si la comprobación viniera después de escribir, el daño ya estaría hecho.',
      sinElla: 'La dirección llegaría tal cual a la RAM y nadie echaría en falta la página.',
      termino: 'mmu',
      capitulo: 'traducir-direcciones',
    },
    {
      id: 'procesador/cr2',
      padre: 'procesador',
      nombre: 'Registro CR2',
      ingles: 'page-fault linear address',
      categoria: 'norma',
      queEs: 'La dirección que ha fallado, con sus doce bits de abajo incluidos.',
      porQue:
        'Una instrucción puede tocar varias direcciones. Con saber cuál falla, el sistema no tiene que descifrarla.',
      sinElla: 'Habría que leer la instrucción, los registros y calcular la dirección otra vez.',
      detalle: ['En RISC-V hace lo mismo un registro que se llama `stval`, y en AArch64, `FAR_EL1`.'],
      cita: intel('§5.7'),
    },
    {
      id: 'procesador/codigo',
      padre: 'procesador',
      nombre: 'Código de error',
      ingles: 'page-fault error code',
      categoria: 'norma',
      queEs:
        'Un número en el que cada bit contesta a una pregunta: si había página, si se quería escribir, si venía del programa.',
      porQue:
        'Leer y escribir se resuelven de maneras distintas, y la dirección sola no dice cuál de las dos era.',
      detalle: [
        'Un 6 es una escritura desde el programa en una página que no está. Un 7, la misma escritura en una que está y no lo permite.',
      ],
      cita: intel('§5.7, fig. 5-12'),
      capitulo: 'traducir-direcciones',
    },
    {
      id: 'procesador/vuelta',
      padre: 'procesador',
      nombre: 'La dirección de vuelta',
      ingles: 'saved instruction pointer',
      categoria: 'norma',
      queEs:
        'Dónde seguir al acabar. Es la dirección de la instrucción que ha fallado, y no la de la siguiente.',
      porQue:
        'Lo que faltaba por hacer era esa instrucción. En una llamada al sistema es al revés, porque lo que pedía ya está hecho.',
      sinElla: 'El programa seguiría como si hubiera escrito, y el 1 no estaría en ninguna parte.',
      cita: intel('§7.15, interrupción 14'),
    },
    {
      id: 'nucleo',
      padre: null,
      nombre: 'El núcleo del sistema operativo',
      ingles: 'kernel',
      categoria: 'implementacion',
      queEs: 'Decide qué hacer con el fallo, y lo hace.',
      porQue: 'Fue él quien prometió esa memoria. Sabe qué falta por entregar.',
      termino: 'nucleo-del-sistema-operativo',
    },
    {
      id: 'nucleo/manejador',
      padre: 'nucleo',
      nombre: 'El manejador de fallos',
      ingles: 'page fault handler',
      categoria: 'implementacion',
      queEs: 'La función a la que salta el procesador. Mira la dirección, la región y la entrada, y elige.',
      porQue:
        'Todos los fallos de página entran por la misma puerta, los que son un error y los que no. Alguien tiene que separarlos.',
      sinElla: 'El procesador no tendría adónde saltar, y la máquina se reiniciaría.',
      termino: 'excepcion-del-procesador',
      cita: intel('§7.15, interrupción 14'),
    },
    {
      id: 'nucleo/regiones',
      padre: 'nucleo',
      nombre: 'Las regiones del proceso',
      ingles: 'virtual memory areas',
      categoria: 'implementacion',
      queEs:
        'La lista de lo que se le ha concedido: desde qué dirección hasta cuál, con qué permisos y de qué archivo.',
      porQue:
        'En la tabla, una página sin estrenar y una que no es de nadie son el mismo cero. Hace falta apuntarlo en otro sitio.',
      sinElla: 'No se podría distinguir un error del programa de una página que toca entregar.',
      detalle: ['Se ve en `/proc/self/maps`, una región en cada línea.'],
      cita: DUARTE,
    },
    {
      id: 'nucleo/regiones/pedida',
      padre: 'nucleo/regiones',
      nombre: 'La que se pidió con mmap',
      categoria: 'implementacion',
      queEs:
        'Una región sin archivo, que se puede leer y escribir. Lo que hay en ella son ceros hasta que alguien escribe.',
      porQue:
        'Es todo lo que hizo `mmap`: añadir esta línea y volver. Por eso tardó lo mismo que si fuera mil veces mayor.',
      cita: xv6('§5.1'),
    },
    {
      id: 'nucleo/regiones/de-archivo',
      padre: 'nucleo/regiones',
      nombre: 'Una que viene de un archivo',
      categoria: 'implementacion',
      queEs:
        'Dice de qué archivo es y a partir de qué byte. El código del programa y las bibliotecas están en regiones así.',
      porQue: 'Con eso basta para saber qué hay que traer cuando se toque una página suya.',
      cita: xv6('§5.5'),
      capitulo: 'archivos-en-memoria',
    },
    {
      id: 'nucleo/senal',
      padre: 'nucleo',
      nombre: 'SIGSEGV',
      ingles: 'segmentation violation signal',
      categoria: 'implementacion',
      queEs: 'Lo que recibe el programa cuando el fallo no tiene arreglo.',
      porQue:
        'Si la dirección no es suya no hay nada que entregar, y repetir la instrucción volvería a fallar igual.',
      termino: 'senal',
    },
    {
      id: 'tabla',
      padre: null,
      nombre: 'La tabla de páginas',
      ingles: 'page table',
      categoria: 'implementacion',
      queEs: 'Lo que ya se ha entregado. La lee la MMU y la escribe el núcleo del sistema operativo.',
      porQue:
        'Es el único sitio en el que coinciden los dos. Cambiar una entrada es la manera que tiene uno de hablar con el otro.',
      termino: 'tabla-de-paginas',
      capitulo: 'traducir-direcciones',
    },
    {
      id: 'tabla/entrada',
      padre: 'tabla',
      nombre: 'La entrada de esta página',
      ingles: 'page table entry',
      categoria: 'implementacion',
      queEs: 'Ocho bytes para una página. Es lo único que cambia entre el primer intento y el segundo.',
      porQue: 'Al arreglar la entrada y no la instrucción, el programa no tiene que hacer nada distinto.',
      sinElla: 'La MMU no tendría dónde mirar.',
      termino: 'entrada-de-tabla-de-paginas',
    },
    {
      id: 'tabla/entrada/presente',
      padre: 'tabla/entrada',
      nombre: 'Bit de presente',
      ingles: 'present bit',
      categoria: 'norma',
      queEs: 'Si vale 0, la MMU no mira nada más de la entrada y provoca el fallo.',
      porQue:
        'Deja los otros 63 bits libres para el sistema operativo. Cuando la página está guardada en el disco, apunta ahí en qué sitio.',
      cita: intel('§5.5.4, tabla 5-20'),
    },
    {
      id: 'tabla/entrada/permiso',
      padre: 'tabla/entrada',
      nombre: 'Permiso de escribir',
      ingles: 'read/write bit',
      categoria: 'norma',
      queEs: 'Si vale 0 y se quiere escribir, hay fallo aunque la página esté.',
      porQue:
        'No siempre dice lo que la región permite. Quitándolo a propósito, el sistema consigue que le avisen la primera vez que alguien escribe.',
      sinElla: 'La copia en escritura no se podría hacer, porque nadie sabría cuándo toca copiar.',
      termino: 'copia-en-escritura',
      cita: intel('§5.6'),
    },
    {
      id: 'tabla/entrada/marco',
      padre: 'tabla/entrada',
      nombre: 'Número de marco',
      ingles: 'page frame number',
      categoria: 'implementacion',
      queEs: 'En qué marco está la página. Lo escribe el núcleo cuando ya tiene el marco preparado.',
      porQue: 'Si lo escribiera antes, otro hilo podría leer lo que había dejado allí otro proceso.',
      termino: 'marco-de-pagina',
    },
    {
      id: 'memoria',
      padre: null,
      nombre: 'La RAM',
      ingles: 'main memory',
      categoria: 'implementacion',
      queEs: 'Los marcos de toda la máquina, los libres y los que ya son de alguien.',
      porQue: 'Es lo que se reparte. Hay mucho menos de lo que se ha prometido.',
    },
    {
      id: 'memoria/libres',
      padre: 'memoria',
      nombre: 'Marcos libres',
      ingles: 'free frames',
      categoria: 'implementacion',
      queEs: 'Los que no usa nadie. Dentro está todavía lo que dejó el último.',
      porQue:
        'Tener una reserva permite resolver el fallo en un par de microsegundos, sin quitarle nada a nadie.',
      sinElla: 'Antes de dar un marco habría que echar una página de otro.',
      capitulo: 'reemplazo-de-paginas',
    },
    {
      id: 'memoria/marco',
      padre: 'memoria',
      nombre: 'El marco que se entrega',
      ingles: 'page frame',
      categoria: 'implementacion',
      queEs: '4096 bytes que pasan a ser de esta página.',
      porQue:
        'Llega lleno de ceros, con una copia o con un trozo de archivo, según lo que diga la región. Así como estaba no se puede dar nunca, porque los datos de dentro son de otro.',
      cifras: [
        {
          nombre: 'Tiempo en estrenarlo',
          valor: 'unos 2 µs',
          categoria: 'observacion',
          matiz: 'medido en este capítulo, con el fallo incluido',
        },
      ],
      termino: 'marco-de-pagina',
    },
    {
      id: 'memoria/compartido',
      padre: 'memoria',
      nombre: 'Un marco con dos dueños',
      categoria: 'implementacion',
      queEs:
        'El de una página que el padre había escrito antes de `fork`. Lleva a él una entrada de cada tabla.',
      porQue:
        'Mientras los dos solo lean, con un ejemplar basta. El núcleo cuenta cuántos lo usan para saber si al escribir hay que copiar.',
      cita: xv6('§5.3'),
      termino: 'copia-en-escritura',
    },
    {
      id: 'memoria/cache-de-paginas',
      padre: 'memoria',
      nombre: 'Trozos de archivos',
      ingles: 'page cache',
      categoria: 'implementacion',
      queEs: 'Lo que se ha leído del disco y todavía cabe en la memoria.',
      porQue:
        'Si la página ya está aquí, basta con apuntar su marco y el fallo es menor. Si no está, hay que pedirla al disco, y es mayor.',
      termino: 'cache-de-paginas',
      capitulo: 'archivos-en-memoria',
    },
    {
      id: 'disco',
      padre: null,
      nombre: 'El disco',
      ingles: 'storage',
      categoria: 'implementacion',
      queEs: 'Donde están los archivos, y también las páginas que se echaron de la RAM.',
      porQue: 'Cabe todo, y por eso se busca aquí lo que no está en la memoria. A cambio hay que esperar.',
      cifras: [
        {
          nombre: 'Espera por página',
          valor: 'unos 23 µs',
          categoria: 'observacion',
          matiz: 'con el SSD de la máquina del libro',
        },
      ],
      capitulo: 'sistemas-de-archivos',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'programa/instruccion',
      hacia: 'procesador/mmu',
      explicacion: 'Le da una dirección virtual y dice que quiere escribir.',
    },
    {
      tipo: 'necesita',
      desde: 'procesador/mmu',
      hacia: 'tabla/entrada',
      explicacion: 'De aquí sale si se puede, y dónde.',
    },
    {
      tipo: 'controla',
      desde: 'tabla/entrada/presente',
      hacia: 'procesador/mmu',
      explicacion: 'Con un 0, la MMU deja la traducción y provoca el fallo.',
    },
    {
      tipo: 'protege',
      desde: 'tabla/entrada/permiso',
      hacia: 'memoria/compartido',
      explicacion: 'Mientras lo usen dos, nadie puede cambiar lo que lee el otro.',
    },
    {
      tipo: 'alimenta',
      desde: 'procesador/cr2',
      hacia: 'nucleo/manejador',
      explicacion: 'Le dice qué dirección tiene que buscar en las regiones.',
    },
    {
      tipo: 'alimenta',
      desde: 'procesador/codigo',
      hacia: 'nucleo/manejador',
      explicacion: 'Le dice si se quería leer o escribir, y si la página estaba.',
    },
    {
      tipo: 'necesita',
      desde: 'nucleo/manejador',
      hacia: 'nucleo/regiones',
      explicacion: 'Sin ellas no puede saber si el acceso era legal.',
    },
    {
      tipo: 'controla',
      desde: 'nucleo/manejador',
      hacia: 'tabla/entrada',
      explicacion: 'La arregla antes de volver.',
    },
    {
      tipo: 'controla',
      desde: 'nucleo/manejador',
      hacia: 'nucleo/senal',
      explicacion: 'La envía cuando ninguna región permite lo que se quería hacer.',
    },
    {
      tipo: 'describe',
      desde: 'nucleo/regiones/pedida',
      hacia: 'tabla/entrada',
      explicacion:
        'En esta línea caben las direcciones de un gigabyte entero. La entrada es la de una de sus 262 144 páginas.',
    },
    {
      tipo: 'apunta',
      desde: 'nucleo/regiones/de-archivo',
      hacia: 'disco',
      explicacion: 'Lleva a la parte del archivo en la que empieza la región.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/libres',
      hacia: 'memoria/marco',
      explicacion: 'De aquí sale el marco, y antes de darlo se borra o se escribe encima.',
    },
    {
      tipo: 'apunta',
      desde: 'tabla/entrada/marco',
      hacia: 'memoria/marco',
      explicacion: 'Desde que se escribe este número, la página está en la RAM.',
    },
    {
      tipo: 'alimenta',
      desde: 'memoria/compartido',
      hacia: 'memoria/marco',
      explicacion: 'Si el fallo es de copia en escritura, sus 4096 bytes se copian aquí.',
    },
    {
      tipo: 'alimenta',
      desde: 'disco',
      hacia: 'memoria/marco',
      explicacion: 'En un fallo mayor, el disco deja los datos en el marco sin pasar por el procesador.',
    },
    {
      tipo: 'posee',
      desde: 'memoria/cache-de-paginas',
      hacia: 'memoria/marco',
      explicacion:
        'Si los datos han venido de un archivo, el marco se queda apuntado aquí. Al siguiente que lea esa parte no le hará falta el disco.',
    },
    {
      tipo: 'apunta',
      desde: 'procesador/vuelta',
      hacia: 'programa/instruccion',
      explicacion: 'Al volver se ejecuta otra vez la misma.',
    },
  ],
  recorridos: [
    {
      id: 'primera-escritura',
      titulo: 'Se escribe por primera vez en una página pedida con mmap',
      pasos: [
        {
          pieza: 'programa/instruccion',
          texto: 'Quiere dejar un 1 en una página que nadie ha tocado todavía.',
        },
        {
          pieza: 'procesador/mmu',
          texto: 'Busca la traducción. No está en la TLB, así que baja por las tablas.',
        },
        { pieza: 'tabla/entrada/presente', texto: 'Hay un 0. La escritura se queda sin hacer.' },
        { pieza: 'procesador/cr2', texto: 'Queda apuntado en qué dirección ha sido.' },
        {
          pieza: 'procesador/codigo',
          texto: 'Un 6: se quería escribir, lo pedía el programa y no había página.',
        },
        { pieza: 'nucleo/manejador', texto: 'El procesador pasa a modo privilegiado y salta aquí.' },
        {
          pieza: 'nucleo/regiones/pedida',
          texto:
            'La dirección cae dentro de esta región, que deja escribir. Es una entrega pendiente y no un error.',
        },
        { pieza: 'memoria/marco', texto: 'Coge uno de los marcos libres y lo llena de ceros.' },
        {
          pieza: 'tabla/entrada/marco',
          texto: 'Escribe su número, da el permiso y pone a 1 el bit de presente.',
        },
        { pieza: 'procesador/vuelta', texto: 'Vuelve al mismo sitio del que salió.' },
        {
          pieza: 'programa/instruccion',
          texto: 'La instrucción se repite. Esta vez el 1 llega a la memoria.',
        },
      ],
    },
    {
      id: 'despues-de-fork',
      titulo: 'Un hijo escribe en una página que comparte con su padre',
      pasos: [
        {
          pieza: 'programa/instruccion',
          texto: 'El hijo cambia una variable que ya existía antes de `fork`.',
        },
        { pieza: 'tabla/entrada/permiso', texto: 'La página está, pero la entrada no deja escribir.' },
        {
          pieza: 'nucleo/regiones/pedida',
          texto: 'La región sí deja. El permiso lo había quitado el propio núcleo al hacer `fork`.',
        },
        { pieza: 'memoria/compartido', texto: 'La cuenta de este marco dice que lo usan dos.' },
        { pieza: 'memoria/marco', texto: 'Se copian sus 4096 bytes en un marco libre.' },
        {
          pieza: 'tabla/entrada/marco',
          texto: 'La entrada del hijo lleva ahora a la copia, y deja escribir. La del padre no se toca.',
        },
        { pieza: 'programa/instruccion', texto: 'El hijo escribe. El padre sigue leyendo lo que había.' },
      ],
    },
    {
      id: 'desde-el-disco',
      titulo: 'Se lee una parte de un archivo que no está en la RAM',
      pasos: [
        { pieza: 'programa/instruccion', texto: 'Ahora es una lectura, y la página es de un archivo.' },
        { pieza: 'nucleo/regiones/de-archivo', texto: 'La región dice qué archivo es y por qué parte va.' },
        { pieza: 'memoria/cache-de-paginas', texto: 'Se mira si esa parte está ya en la memoria. No está.' },
        {
          pieza: 'disco',
          texto: 'Se pide al disco, y mientras tanto el procesador se lo queda otro proceso.',
        },
        {
          pieza: 'memoria/marco',
          texto:
            'El disco avisa cuando ha dejado los datos en este marco, que pasa a ser uno de los trozos de archivo de la RAM.',
        },
        { pieza: 'tabla/entrada/marco', texto: 'Se apunta su número, y el proceso vuelve a la cola.' },
        {
          pieza: 'programa/instruccion',
          texto: 'Cuando le toca, repite la lectura. Ha sido un fallo mayor.',
        },
      ],
    },
    {
      id: 'nadie-responde',
      titulo: 'Se usa una dirección que no es de nadie',
      pasos: [
        { pieza: 'programa/instruccion', texto: 'El puntero tiene un valor cualquiera.' },
        { pieza: 'tabla/entrada/presente', texto: 'Un 0, igual que en una página sin estrenar.' },
        { pieza: 'nucleo/regiones', texto: 'Ninguna de las líneas contiene esa dirección.' },
        {
          pieza: 'nucleo/senal',
          texto: 'No hay nada que entregar. El programa recibe la señal, y casi siempre muere.',
        },
      ],
    },
  ],
};

export default lamina;
