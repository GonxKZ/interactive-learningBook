import type { Pieza } from '#dominio/anatomia/anatomia.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';

const primer = (lugar: string) => ({ recurso: 'nagarajan-sorin-hill-wood-2020-primer-2ed', lugar });
const zen4 = (lugar: string) => ({ recurso: 'amd-2023-sog-zen4-57647', lugar });

/** Lo que hay en cada núcleo es lo mismo, y solo cambia el contador que le toca. */
function nucleo(numero: 0 | 1): readonly Pieza[] {
  const este = `nucleo-${numero}`;
  const suyo = numero === 0 ? 'a' : 'b';
  const otro = numero === 0 ? 1 : 0;
  return [
    {
      id: este,
      padre: null,
      nombre: `Núcleo ${numero}`,
      ingles: 'core',
      categoria: 'ilustracion',
      termino: 'nucleo-de-procesador',
      queEs: `Ejecuta un hilo que suma uno, una y otra vez, en el contador \`${suyo}\`.`,
      porQue: `Hacen falta dos para que haya algo que poner de acuerdo. El núcleo ${numero} no lee ni escribe nunca el contador del otro.`,
      sinElla:
        'Con un solo núcleo no hay dos copias, y todas las peticiones se contestan sin quitarle nada a nadie.',
    },
    {
      id: `${este}/cola`,
      padre: este,
      nombre: 'Cola de escrituras',
      ingles: 'store queue',
      categoria: 'implementacion',
      termino: 'bufer-de-almacenamiento',
      queEs: 'Donde esperan las escrituras del núcleo hasta que su caché puede hacerlas.',
      porQue:
        'Una escritura no puede entrar en la caché sin permiso, y pedirlo tarda decenas de nanosegundos. Con la cola, el núcleo sigue trabajando.',
      sinElla: 'Cada suma en una línea que no se tiene detendría el núcleo hasta que llegase.',
      detalle: [
        'El propio núcleo lee de aquí lo último que ha escrito. Los demás no pueden, y el protocolo tampoco sabe lo que hay dentro.',
      ],
      cifras: [
        {
          nombre: 'Sitios',
          valor: '64',
          categoria: 'implementacion',
          matiz: 'en Zen 4',
          cita: zen4('§2.12, p. 39'),
        },
      ],
    },
    {
      id: `${este}/cache`,
      padre: este,
      nombre: 'Caché L1 de datos',
      ingles: 'L1 data cache',
      categoria: 'implementacion',
      termino: 'cache',
      queEs: 'Las 512 líneas que este núcleo tiene más a mano. Se dibuja una.',
      porQue: 'El núcleo no puede ir a la L3 en cada suma: tardaría unas diez veces más.',
      sinElla: 'Todas las sumas irían a la L3, que es de todos, y no habría copias que cuidar.',
      detalle: [
        'Tiene su propio controlador, que atiende a dos partes. Por un lado le llegan las lecturas y las escrituras de su núcleo, y por el otro, las peticiones de los demás.',
      ],
      cifras: [
        {
          nombre: 'Capacidad',
          valor: '32 KiB',
          categoria: 'implementacion',
          matiz: '512 líneas de 64 bytes, en Zen 4',
          cita: zen4('§2.6.2'),
        },
      ],
      cita: primer('§6.1, figura 6.1, p. 92'),
    },
    {
      id: `${este}/linea`,
      padre: `${este}/cache`,
      nombre: `La línea, en el núcleo ${numero}`,
      ingles: 'cache line',
      categoria: 'ilustracion',
      termino: 'linea-de-cache',
      queEs: `La copia que tiene el núcleo ${numero} de los 64 bytes en los que están los dos contadores.`,
      porQue: 'La caché trae y guarda la memoria por líneas enteras, y el permiso también se da por líneas.',
      sinElla: `El núcleo ${numero} tiene que pedirla antes de leer o escribir su contador.`,
      detalle: [
        `Cuando el núcleo ${otro} pide permiso para escribir, esta copia queda inválida aunque nadie haya tocado \`${suyo}\`.`,
      ],
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '64 bytes',
          categoria: 'implementacion',
          cita: zen4('§2.6.2'),
        },
      ],
    },
    {
      id: `${este}/linea/etiqueta`,
      padre: `${este}/linea`,
      nombre: 'Etiqueta',
      ingles: 'tag',
      categoria: 'implementacion',
      queEs: 'Los bits de la dirección que dicen de qué trozo de memoria es esta copia.',
      porQue: 'En el mismo sitio de la caché pueden caer muchas líneas distintas, y hay que saber cuál está.',
      sinElla: 'La caché no sabría si la petición que oye habla de esta línea o de otra.',
      detalle: [
        'Se consulta por dos motivos: cuando el núcleo busca un dato y cuando otro núcleo pregunta por la línea.',
      ],
    },
    {
      id: `${este}/linea/estado`,
      padre: `${este}/linea`,
      nombre: 'Estado',
      ingles: 'coherence state',
      categoria: 'ilustracion',
      termino: 'protocolo-mesi',
      queEs: 'Una de las cuatro letras, M, E, S o I. Dice qué puede hacer el núcleo con esta copia.',
      porQue:
        'La mayoría de las lecturas y escrituras se resuelven mirando esta letra, sin preguntar a nadie.',
      sinElla:
        'Habría que preguntar a todos los demás antes de cada acceso, por si alguno la hubiera cambiado.',
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '2 bits',
          categoria: 'ilustracion',
          matiz: 'para cuatro estados estables; los de paso se guardan aparte',
          cita: primer('§6.4.1, p. 100'),
        },
      ],
    },
    {
      id: `${este}/linea/a`,
      padre: `${este}/linea`,
      nombre: 'Contador `a`',
      categoria: 'ilustracion',
      queEs: 'Los bytes 0 a 7 de la línea. Suma en ellos el núcleo 0.',
      porQue:
        numero === 0
          ? 'Es el trabajo de este hilo.'
          : 'El núcleo 1 no lo usa. Está aquí porque viaja con la línea.',
      cifras: [{ nombre: 'Tamaño', valor: '8 bytes', categoria: 'ilustracion' }],
    },
    {
      id: `${este}/linea/b`,
      padre: `${este}/linea`,
      nombre: 'Contador `b`',
      categoria: 'ilustracion',
      queEs: 'Los bytes 8 a 15 de la línea. Suma en ellos el núcleo 1.',
      porQue:
        numero === 1
          ? 'Es el trabajo de este hilo.'
          : 'El núcleo 0 no lo usa. Está aquí porque viaja con la línea.',
      cifras: [{ nombre: 'Tamaño', valor: '8 bytes', categoria: 'ilustracion' }],
    },
    {
      id: `${este}/linea/resto`,
      padre: `${este}/linea`,
      nombre: 'Los otros 48 bytes',
      categoria: 'ilustracion',
      queEs: 'Lo que haya en la memoria a continuación de los dos contadores.',
      porQue: 'Nadie los ha pedido. Llegan porque la línea se mueve entera.',
      cifras: [{ nombre: 'Tamaño', valor: '48 bytes', categoria: 'ilustracion' }],
    },
  ];
}

const deCadaNucleo = (numero: 0 | 1): readonly Relacion[] => {
  const este = `nucleo-${numero}`;
  const otro = `nucleo-${numero === 0 ? 1 : 0}`;
  return [
    {
      tipo: 'alimenta',
      desde: `${este}/cola`,
      hacia: `${este}/linea`,
      explicacion: 'Las escrituras pendientes, por orden, cuando la línea está en M o en E.',
    },
    {
      tipo: 'espera',
      desde: `${este}/cola`,
      hacia: `${este}/linea/estado`,
      explicacion: 'Mientras el estado sea S o I, ninguna escritura puede salir de la cola hacia la línea.',
    },
    {
      tipo: 'describe',
      desde: `${este}/linea/estado`,
      hacia: `${este}/linea`,
      explicacion: 'Una sola letra para los 64 bytes. No hay un estado para `a` y otro para `b`.',
    },
    {
      tipo: 'controla',
      desde: 'red/peticion',
      hacia: `${este}/linea/estado`,
      explicacion: 'Oír la petición de otro cambia la letra: con GetS baja a S, y con GetM pasa a I.',
      cita: primer('§7.3.3, figura 7.4, p. 125'),
    },
    {
      tipo: 'invalida',
      desde: `${este}/linea`,
      hacia: `${otro}/linea`,
      explicacion: 'Para ponerse en M, esta copia tiene que ser la única, así que la otra deja de valer.',
    },
    {
      tipo: 'alimenta',
      desde: 'red/linea-en-camino',
      hacia: `${este}/linea`,
      explicacion: 'Los 64 bytes que llegan, vengan de la L3 o de la caché del otro núcleo.',
    },
    {
      tipo: 'copia',
      desde: `${este}/linea`,
      hacia: 'l3/linea',
      explicacion: 'Son los mismos 64 bytes mientras ningún núcleo la tenga en M.',
    },
    {
      tipo: 'describe',
      desde: 'l3/etiquetas-repetidas',
      hacia: `${este}/cache`,
      explicacion: `Repiten las etiquetas de la L2 del núcleo ${numero}, que contiene todo lo que hay en su L1.`,
      cita: zen4('§2.6.3 y §2.6.4, p. 19'),
    },
    {
      tipo: 'necesita',
      desde: `${este}/linea`,
      hacia: `${este}/linea/estado`,
      explicacion: 'Sin saber qué permiso tiene, el núcleo no puede usar la copia sin preguntar.',
    },
    {
      tipo: 'describe',
      desde: `${este}/linea/etiqueta`,
      hacia: `${este}/linea`,
      explicacion:
        'Dice de qué 64 bytes de la memoria es la copia, para saber si una petición habla de ella.',
    },
    {
      tipo: 'alimenta',
      desde: `${este}/cola`,
      hacia: numero === 0 ? `${este}/linea/a` : `${este}/linea/b`,
      explicacion: 'Las sumas de este hilo caen todas en estos 8 bytes.',
    },
    {
      tipo: 'copia',
      desde: `${este}/linea/a`,
      hacia: `${otro}/linea/a`,
      explicacion:
        'El mismo contador en dos cachés. Si una copia está en M, la otra guarda un número viejo, en I.',
    },
    {
      tipo: 'copia',
      desde: `${este}/linea/b`,
      hacia: `${otro}/linea/b`,
      explicacion:
        'El mismo contador en dos cachés. Si una copia está en M, la otra guarda un número viejo, en I.',
    },
    {
      tipo: 'copia',
      desde: `${este}/linea/resto`,
      hacia: `${otro}/linea/resto`,
      explicacion: 'Nadie los cambia, y viajan igual cada vez que la línea va de un núcleo al otro.',
    },
  ];
};

const lamina: Lamina = {
  id: 'lam-protocolo-mesi',
  titulo: 'Una línea, dos núcleos y cuatro letras',
  pregunta: '¿Qué tiene que pasar para que un núcleo pueda escribir en una línea que tiene otro?',
  omite: [
    'Dibuja dos núcleos y una línea. El procesador que se ha medido tiene ocho núcleos, y cada L1, 512 líneas.',
    'Salta la L2 de cada núcleo, que está entre la L1 y la L3 y guarda también una copia de la línea.',
    'Solo enseña los cuatro estados estables. Entre pedir la línea y tenerla hay estados de paso que cada fabricante resuelve a su manera.',
    'AMD publica que la L3 de Zen 4 sabe qué líneas tiene cada núcleo, pero no qué estados usa ni qué mensajes manda. Los de la lámina son los del libro de Nagarajan, Sorin, Hill y Wood.',
    'Dibuja siempre una copia en la L3, como en ese libro. La de Zen 4 suelta la línea cuando se la lleva un solo núcleo, y entonces la otra copia está en la memoria principal.',
  ],
  fuentes: [
    primer('§6.4.1 y §6.4.2, pp. 97-103'),
    primer('§7.3, figuras 7.4 y 7.5, pp. 123-126'),
    zen4('§2.6 y §2.12'),
  ],
  piezas: [
    ...nucleo(0),
    ...nucleo(1),
    {
      id: 'red',
      padre: null,
      nombre: 'La red que los une',
      ingles: 'interconnect',
      categoria: 'ilustracion',
      queEs: 'Los cables por los que van las peticiones y las líneas entre los núcleos y la L3.',
      porQue: 'Cada núcleo solo ve su propia caché. Lo que sabe de las otras le llega por aquí.',
      sinElla: 'Cada núcleo se quedaría con su copia para siempre, y las sumas de uno taparían las del otro.',
      detalle: [
        'En un protocolo de espionaje es un bus, y lo que pide uno lo oyen todos. Con un directorio, la petición va a un solo sitio, que avisa a los demás.',
      ],
      cita: primer('§6.4.3, pp. 103-104'),
    },
    {
      id: 'red/peticion',
      padre: 'red',
      nombre: 'Petición',
      ingles: 'coherence request',
      categoria: 'ilustracion',
      queEs:
        'Un mensaje corto que dice qué línea se quiere y para qué. GetS la pide para leer y GetM para escribir.',
      porQue: 'Quien tiene la línea no puede adivinar que otro la necesita.',
      sinElla: 'Nadie soltaría nunca una línea que tiene en M.',
      cita: primer('§6.4.2, tabla 6.4, p. 102'),
    },
    {
      id: 'red/linea-en-camino',
      padre: 'red',
      nombre: 'La línea en camino',
      ingles: 'data response',
      categoria: 'ilustracion',
      queEs: 'Los 64 bytes que contestan a una petición. Los manda quien tiene la copia buena.',
      porQue: 'Dar permiso no basta. Quien va a escribir tiene que empezar por el último valor.',
      sinElla: 'El nuevo dueño escribiría sobre una copia vieja y borraría las sumas del otro.',
      cifras: [
        {
          nombre: 'De un núcleo a otro',
          valor: '24 ns',
          categoria: 'observacion',
          matiz: 'desde que uno escribe hasta que el otro contesta, en un Ryzen 9 8945HS',
        },
      ],
    },
    {
      id: 'l3',
      padre: null,
      nombre: 'La caché L3',
      ingles: 'L3 cache',
      categoria: 'implementacion',
      termino: 'jerarquia-de-memoria',
      queEs: 'La caché que comparten todos los núcleos, entre ellos y la memoria principal.',
      porQue:
        'Es el sitio común: ahí se busca una línea antes de ir a la memoria, y ahí se sabe quién la tiene.',
      sinElla: 'Cada línea que no estuviera en otro núcleo habría que traerla de la memoria principal.',
      cifras: [
        {
          nombre: 'Tamaño',
          valor: '16 MiB',
          categoria: 'observacion',
          matiz: 'en el Ryzen 9 8945HS, según el propio sistema',
        },
        {
          nombre: 'Lo que tarda en contestar',
          valor: '50 ciclos',
          categoria: 'implementacion',
          matiz: 'de media, en Zen 4',
          cita: zen4('§2.6.4, p. 19'),
        },
      ],
    },
    {
      id: 'l3/linea',
      padre: 'l3',
      nombre: 'La línea, en la L3',
      categoria: 'ilustracion',
      termino: 'linea-de-cache',
      queEs: 'La copia común de los 64 bytes. Hace de memoria para los dos núcleos.',
      porQue: 'De aquí sale la línea la primera vez que alguien la pide.',
      sinElla: 'La primera petición tendría que llegar hasta la memoria principal.',
      detalle: [
        'Si un núcleo tiene la línea en M, esta copia está atrasada y no se puede entregar. Contesta el núcleo.',
        'En Zen 4, la L3 se llena con lo que echan las L2. Si se lleva la línea un solo núcleo, aquí deja de estar.',
      ],
    },
    {
      id: 'l3/etiquetas-repetidas',
      padre: 'l3',
      nombre: 'Etiquetas repetidas',
      ingles: 'shadow tags',
      categoria: 'implementacion',
      termino: 'directorio-de-coherencia',
      queEs: 'Una copia de las etiquetas de la L2 de cada núcleo. Dice quién tiene cada línea.',
      porQue:
        'Así, cuando una línea no está en la L3, se sabe a qué núcleo pedírsela sin preguntar a los ocho.',
      sinElla: 'Habría que preguntar a todos los núcleos en cada fallo.',
      cifras: [
        {
          nombre: 'Etiquetas',
          valor: '131 072',
          categoria: 'implementacion',
          matiz: 'ocho L2 de 1 MiB, con 16 384 líneas cada una',
          cita: zen4('§2.6.3 y §2.6.4, p. 19'),
        },
      ],
      cita: zen4('§2.6.4, p. 19'),
    },
    {
      id: 'estados',
      padre: null,
      nombre: 'Las cuatro letras',
      ingles: 'MESI states',
      categoria: 'ilustracion',
      termino: 'protocolo-mesi',
      queEs: 'Los cuatro permisos que puede tener una copia.',
      porQue:
        'Entre no poder nada y poderlo todo hacen falta grados, porque leer no estorba a nadie y escribir sí.',
      cita: primer('§6.4.1, figura 6.4, pp. 97-99'),
    },
    {
      id: 'estados/m',
      padre: 'estados',
      nombre: 'M, modificada',
      ingles: 'modified',
      categoria: 'ilustracion',
      queEs: 'La única copia buena. Se puede leer y escribir, y la de la L3 puede estar atrasada.',
      porQue: 'Mientras se está en M, escribir no cuesta ningún mensaje.',
      sinElla: 'Cada escritura tendría que salir a la red.',
      detalle: [
        'Quien está en M tiene que contestar si otro pide la línea, y escribirla en la L3 si la echa.',
      ],
    },
    {
      id: 'estados/e',
      padre: 'estados',
      nombre: 'E, exclusiva',
      ingles: 'exclusive',
      categoria: 'ilustracion',
      queEs: 'La única copia que hay en un núcleo, igual que la de detrás.',
      porQue: 'Quien la tiene puede pasar a M sin avisar, porque no hay otra copia que quitar.',
      sinElla:
        'Leer un dato y escribirlo después costaría dos peticiones en lugar de una. Es lo que le pasa a MSI.',
      cita: primer('§7.3.1, p. 123'),
    },
    {
      id: 'estados/s',
      padre: 'estados',
      nombre: 'S, compartida',
      ingles: 'shared',
      categoria: 'ilustracion',
      queEs: 'Una copia que se puede leer y que quizá tengan otros.',
      porQue: 'Mientras nadie escriba, puede haber tantas copias como núcleos.',
      sinElla: 'Dos núcleos que solo leen se quitarían la línea el uno al otro.',
      detalle: ['Se puede echar de la caché sin decir nada. Por eso «quizá»: los demás no se enteran.'],
    },
    {
      id: 'estados/i',
      padre: 'estados',
      nombre: 'I, inválida',
      ingles: 'invalid',
      categoria: 'ilustracion',
      queEs: 'No hay copia, o la que hay ya no vale.',
      porQue: 'Es más barato cambiar una letra que borrar 64 bytes.',
      sinElla: 'Un núcleo leería un valor que otro ya ha cambiado, sin saberlo.',
    },
  ],
  relaciones: [
    ...deCadaNucleo(0),
    ...deCadaNucleo(1),
    {
      tipo: 'compite',
      desde: 'nucleo-0/linea',
      hacia: 'nucleo-1/linea',
      explicacion: 'Las dos quieren estar en M para sumar, y solo puede estarlo una.',
    },
    {
      tipo: 'describe',
      desde: 'estados',
      hacia: 'nucleo-0/linea/estado',
      explicacion: 'Las letras que puede tener la copia del núcleo 0.',
    },
    {
      tipo: 'describe',
      desde: 'estados',
      hacia: 'nucleo-1/linea/estado',
      explicacion: 'Las letras que puede tener la copia del núcleo 1.',
    },
    {
      tipo: 'alimenta',
      desde: 'l3/linea',
      hacia: 'red/linea-en-camino',
      explicacion: 'La línea, cuando ningún núcleo la tiene en M ni en E.',
    },
    {
      tipo: 'alimenta',
      desde: 'red/peticion',
      hacia: 'l3',
      explicacion: 'Las peticiones de los dos núcleos, por orden.',
    },
    {
      tipo: 'transforma',
      desde: 'estados/e',
      hacia: 'estados/m',
      explicacion: 'Al escribir. Es el único paso hacia M que no saca ningún mensaje.',
      cita: primer('§7.3.3, figura 7.4, p. 125'),
    },
    {
      tipo: 'transforma',
      desde: 'estados/s',
      hacia: 'estados/m',
      explicacion: 'Al escribir, después de pedir GetM y de que los demás tiren su copia.',
    },
    {
      tipo: 'transforma',
      desde: 'estados/i',
      hacia: 'estados/e',
      explicacion: 'Al leer una línea que nadie más tiene.',
    },
    {
      tipo: 'transforma',
      desde: 'estados/i',
      hacia: 'estados/s',
      explicacion: 'Al leer una línea que tiene otro.',
    },
    {
      tipo: 'transforma',
      desde: 'estados/i',
      hacia: 'estados/m',
      explicacion: 'Al escribir en una línea que no se tenía.',
    },
    {
      tipo: 'transforma',
      desde: 'estados/m',
      hacia: 'estados/s',
      explicacion: 'Cuando otro la pide para leer. La línea se escribe entonces en la L3.',
    },
    {
      tipo: 'transforma',
      desde: 'estados/e',
      hacia: 'estados/s',
      explicacion: 'Cuando otro la pide para leer. No hay nada que escribir en la L3.',
    },
    {
      tipo: 'transforma',
      desde: 'estados/m',
      hacia: 'estados/i',
      explicacion: 'Cuando otro la pide para escribir. La línea se va con él.',
    },
    {
      tipo: 'transforma',
      desde: 'estados/s',
      hacia: 'estados/i',
      explicacion: 'Cuando otro quiere escribir. Basta con cambiar la letra.',
    },
  ],
  recorridos: [
    {
      id: 'dos-contadores',
      titulo: 'Los dos contadores de la misma línea',
      pasos: [
        {
          pieza: 'nucleo-0/linea',
          texto: 'El núcleo 0 tiene la línea en M. Suma en `a` sin contárselo a nadie.',
        },
        {
          pieza: 'nucleo-1/cola',
          texto:
            'El núcleo 1 quiere sumar en `b` y su copia está en I. La escritura se queda en la cola, y las siguientes se ponen detrás.',
        },
        {
          pieza: 'red/peticion',
          texto: 'Sale un GetM. Pide la línea entera, porque no hay manera de pedir solo `b`.',
        },
        {
          pieza: 'nucleo-0/linea/estado',
          texto: 'El núcleo 0 lo oye y pierde el permiso: de M pasa a I. Su cola empieza a llenarse.',
        },
        {
          pieza: 'red/linea-en-camino',
          texto: 'Los 64 bytes cruzan de una caché a la otra, con el último valor de `a` dentro.',
        },
        {
          pieza: 'nucleo-1/linea',
          texto: 'El núcleo 1 pone la línea en M y mete de una vez todas las sumas que tenía en la cola.',
        },
        {
          pieza: 'red/peticion',
          texto: 'Y ahora es el núcleo 0 el que pide. Ninguno ha tocado el contador del otro.',
        },
      ],
    },
    {
      id: 'leer-y-escribir-a-solas',
      titulo: 'Leer y escribir una línea que nadie más quiere',
      pasos: [
        { pieza: 'nucleo-0/linea/estado', texto: 'La línea está en I. El núcleo 0 quiere leer `a`.' },
        { pieza: 'red/peticion', texto: 'Sale un GetS, la única petición de este recorrido.' },
        {
          pieza: 'l3/etiquetas-repetidas',
          texto: 'La L3 mira si la tiene algún otro núcleo. No la tiene nadie.',
        },
        { pieza: 'red/linea-en-camino', texto: 'Contesta la L3, que tiene la copia buena.' },
        {
          pieza: 'estados/e',
          texto: 'Como no la tiene nadie más, la línea se queda en E y no en S.',
        },
        {
          pieza: 'estados/m',
          texto: 'Al escribir pasa a M sin mandar nada. Con tres estados habría hecho falta un GetM.',
        },
      ],
    },
    {
      id: 'leer-los-dos',
      titulo: 'Dos núcleos leen y uno acaba escribiendo',
      pasos: [
        { pieza: 'nucleo-0/linea/estado', texto: 'El núcleo 0 ha leído la línea y la tiene en E.' },
        { pieza: 'red/peticion', texto: 'El núcleo 1 la pide para leer, con un GetS.' },
        {
          pieza: 'estados/s',
          texto: 'Las dos copias quedan en S. Pueden leer los dos cuanto quieran, sin un solo mensaje.',
        },
        { pieza: 'nucleo-0/cola', texto: 'El núcleo 0 quiere escribir. En S no puede, así que espera.' },
        { pieza: 'red/peticion', texto: 'Pide permiso con un GetM. Los datos ya los tiene.' },
        {
          pieza: 'nucleo-1/linea/estado',
          texto: 'El núcleo 1 tira su copia, que pasa a I. Sus 64 bytes siguen ahí, pero ya no valen.',
        },
        { pieza: 'nucleo-0/linea/estado', texto: 'Con la única copia, el núcleo 0 pasa a M y escribe.' },
      ],
    },
  ],
};

export default lamina;
