import type { Lamina } from '#dominio/anatomia/lamina.ts';

const esx = (lugar: string) => ({ recurso: '03-paper-2002-waldspurger-esx-2002', lugar });

const lamina: Lamina = {
  id: 'lam-globo-de-memoria',
  titulo: 'Un globo que se hincha dentro del invitado',
  pregunta: '¿Cómo recupera memoria el hipervisor si no sabe qué páginas le sobran al invitado?',
  omite: [
    'Dibuja las páginas del invitado juntas según su uso. En la memoria están mezcladas, y el globo se queda con las que le toquen.',
    'Un invitado tiene más clases de memoria que estas tres. Su núcleo también ocupa, y esa parte no se la puede dar a nadie.',
    'Enseña el globo parado en cada tamaño. En ESX se hincha poco a poco, a la velocidad a la que el invitado encuentra páginas.',
    'Las cantidades son de un invitado inventado de 8 GiB con 1 libre, 2 de caché de páginas y 5 de programas.',
    'Cada losa, cada bulto del globo y cada chip son un gigabyte, con un número de marco inventado. El pmap de verdad tiene una entrada por página.',
    'Los marcos recuperados se adelantan para que se vean. En la máquina se quedan donde están y solo cambian de dueño.',
  ],
  fuentes: [esx('§3.2'), esx('§3.2, fig. 1')],
  piezas: [
    {
      id: 'invitado',
      padre: null,
      nombre: 'La memoria que cree tener el invitado',
      ingles: 'guest "physical" memory',
      categoria: 'implementacion',
      queEs: 'Las páginas «físicas» que el invitado encontró al arrancar. Su número no cambia nunca.',
      porQue:
        'Un sistema operativo corriente mira cuánta memoria hay una vez, al empezar, y cuenta con ella para siempre. El globo sirve para quitarle una parte sin decírselo.',
      cifras: [{ nombre: 'Tamaño', valor: '8 GiB', categoria: 'ilustracion', matiz: 'en este dibujo' }],
      termino: 'maquina-virtual-de-sistema',
      capitulo: 'virtualizacion',
      cita: esx('§3'),
    },
    {
      id: 'invitado/libres',
      padre: 'invitado',
      nombre: 'Páginas libres',
      ingles: 'free pages',
      categoria: 'implementacion',
      queEs: 'Las que el núcleo invitado tiene apuntadas en una lista para dárselas a quien pida.',
      porQue:
        'Son las que menos duele perder, y desde fuera son iguales que las demás. Están llenas de lo último que se escribió en ellas.',
      sinElla: 'El núcleo tendría que echar algo cada vez que alguien le pidiera una página.',
      detalle: [
        'Liberar una página solo cambia esa lista. Al hipervisor no le llega ninguna noticia, y el marco de debajo sigue ocupado.',
      ],
      cifras: [{ nombre: 'Al empezar', valor: '1 GiB', categoria: 'ilustracion' }],
      termino: 'pagina',
    },
    {
      id: 'invitado/cache',
      padre: 'invitado',
      nombre: 'Caché de páginas',
      ingles: 'page cache',
      categoria: 'implementacion',
      queEs: 'Copias de trozos de archivos que se han leído hace poco.',
      porQue:
        'Llena la memoria que no usa nadie. Lo que haya igual en el disco se puede tirar sin escribir nada, así que es lo segundo que se pierde.',
      sinElla: 'Las lecturas de archivos vuelven a ir al disco. El invitado va más lento y no falla.',
      cifras: [{ nombre: 'Al empezar', valor: '2 GiB', categoria: 'ilustracion' }],
      termino: 'cache-de-paginas',
      capitulo: 'archivos-en-memoria',
    },
    {
      id: 'invitado/programas',
      padre: 'invitado',
      nombre: 'Memoria de los programas',
      ingles: 'anonymous memory',
      categoria: 'implementacion',
      queEs: 'Las pilas y los datos de los procesos del invitado. Solo están aquí.',
      porQue:
        'Para quitársela a alguien hay que guardarla antes en el disco del invitado. Qué páginas van primero lo decide su núcleo, que es quien sabe cómo se usan.',
      sinElla: 'Los programas tienen que esperar a que sus páginas vuelvan del disco.',
      cifras: [{ nombre: 'Al empezar', valor: '5 GiB', categoria: 'ilustracion' }],
      termino: 'memoria-dinamica',
      capitulo: 'reemplazo-de-paginas',
    },
    {
      id: 'invitado/nucleo',
      padre: 'invitado',
      nombre: 'El reparto de memoria del núcleo invitado',
      ingles: 'guest memory manager',
      categoria: 'implementacion',
      queEs: 'El código que da páginas a quien las pide y decide qué se echa cuando no quedan.',
      porQue:
        'Es el único que sabe qué vale cada página. El globo existe para que sea él quien elija, sin enterarse de para qué.',
      sinElla: 'Tendría que elegir el hipervisor, que ve páginas y no sabe de quién son.',
      termino: 'nucleo-del-sistema-operativo',
      capitulo: 'reemplazo-de-paginas',
      cita: esx('§3.1'),
    },
    {
      id: 'invitado/globo',
      padre: 'invitado',
      nombre: 'El globo',
      ingles: 'balloon',
      categoria: 'implementacion',
      queEs:
        'Un controlador de dispositivo que pide memoria al núcleo invitado, no la usa y le cuenta al hipervisor qué páginas le han tocado.',
      porQue:
        'Un sistema operativo sabe hacer sitio cuando un controlador le pide memoria. No hace falta cambiarle ni una línea.',
      sinElla:
        'Al hipervisor le queda mandar páginas al disco sin preguntar. ESX lo hace cuando el globo no está o va demasiado despacio.',
      detalle: [
        'Pide las páginas con la condición de que no se las quiten. Si el núcleo invitado pudiera mandarlas a su disco, leería una memoria que ya no está.',
        'En ESX pregunta una vez por segundo de qué tamaño tiene que ser.',
        'Para devolver memoria se deshincha. Suelta páginas, y antes de que nadie las use el hipervisor vuelve a poner marcos debajo.',
      ],
      cifras: [
        {
          nombre: 'Cada cuánto pregunta',
          valor: '1 s',
          categoria: 'implementacion',
          matiz: 'en ESX, en 2002',
          cita: esx('§3.2'),
        },
      ],
      capitulo: 'virtualizacion',
      cita: esx('§3.2'),
    },
    {
      id: 'anfitrion',
      padre: null,
      nombre: 'La memoria de la máquina',
      ingles: 'machine memory',
      categoria: 'implementacion',
      queEs: 'Los marcos que hay de verdad, los de los chips.',
      porQue:
        'Las páginas «físicas» de todos los invitados juntos pueden ser más que ellos. Mientras no se usen todas a la vez, llega.',
      termino: 'marco-de-pagina',
    },
    {
      id: 'anfitrion/del-invitado',
      padre: 'anfitrion',
      nombre: 'Marcos de este invitado',
      ingles: 'machine pages',
      categoria: 'implementacion',
      queEs: 'Los que tiene debajo ahora mismo. Son tantos como páginas suyas quedan fuera del globo.',
      porQue: 'Una página del globo no la usa nadie, así que no necesita marco.',
      sinElla: 'Al tocar una página sin marco, el invitado se para hasta que el hipervisor le pone uno.',
      termino: 'marco-de-pagina',
    },
    {
      id: 'anfitrion/recuperados',
      padre: 'anfitrion',
      nombre: 'Marcos recuperados',
      ingles: 'reclaimed pages',
      categoria: 'implementacion',
      queEs: 'Los que estaban debajo de las páginas del globo. Ya se le pueden dar a otro invitado.',
      porQue: 'Es para lo que se hincha el globo.',
      detalle: [
        'Antes de dárselos a otro hay que llenarlos de ceros. Si no, el nuevo dueño podría leer lo que dejó el anterior.',
      ],
      cita: esx('§3.2, nota 2'),
    },
    {
      id: 'hipervisor',
      padre: null,
      nombre: 'El hipervisor',
      ingles: 'hypervisor',
      categoria: 'implementacion',
      queEs: 'Decide cuánta memoria le quita a cada invitado y le dice al globo de qué tamaño tiene que ser.',
      porQue: 'Sabe cuánta memoria falta en toda la máquina, que es lo que ningún invitado puede saber.',
      sinElla: 'Nadie le diría al globo que se hinchara.',
      termino: 'hipervisor',
      capitulo: 'virtualizacion',
    },
    {
      id: 'hipervisor/pmap',
      padre: 'hipervisor',
      nombre: 'El pmap',
      ingles: 'pmap',
      categoria: 'implementacion',
      queEs: 'Dice qué marco hay debajo de cada página «física» del invitado, o que no hay ninguno.',
      porQue: 'Con esta tabla se puede quitar un marco sin que el invitado vea cambiar ninguna dirección.',
      sinElla: 'Las direcciones «físicas» tendrían que ser las de verdad, y la memoria no se podría mover.',
      cita: esx('§2'),
    },
  ],
  relaciones: [
    {
      tipo: 'controla',
      desde: 'hipervisor',
      hacia: 'invitado/globo',
      explicacion: 'Le da el tamaño. No le dice qué páginas tiene que coger.',
      cita: esx('§3.2'),
    },
    {
      tipo: 'necesita',
      desde: 'invitado/globo',
      hacia: 'invitado/nucleo',
      explicacion: 'Le pide las páginas como cualquier otro controlador.',
    },
    {
      tipo: 'controla',
      desde: 'invitado/nucleo',
      hacia: 'invitado/libres',
      explicacion: 'De aquí salen las primeras páginas del globo.',
    },
    {
      tipo: 'precede',
      desde: 'invitado/libres',
      hacia: 'invitado/cache',
      explicacion: 'Cuando se acaban las libres, el núcleo tira páginas de la caché.',
    },
    {
      tipo: 'precede',
      desde: 'invitado/cache',
      hacia: 'invitado/programas',
      explicacion:
        'Cuando la caché ya no da más, le toca a la memoria de los programas, que hay que escribir en el disco.',
    },
    {
      tipo: 'alimenta',
      desde: 'invitado/globo',
      hacia: 'hipervisor',
      explicacion: 'Le dice el número de cada página «física» que ha conseguido.',
    },
    {
      tipo: 'traduce',
      desde: 'hipervisor/pmap',
      hacia: 'invitado',
      explicacion: 'Lleva cada página «física» al marco en el que está.',
    },
    {
      tipo: 'apunta',
      desde: 'hipervisor/pmap',
      hacia: 'anfitrion/del-invitado',
      explicacion: 'Las páginas del globo se quedan sin nada a lo que apuntar.',
    },
    {
      tipo: 'transforma',
      desde: 'anfitrion/del-invitado',
      hacia: 'anfitrion/recuperados',
      explicacion: 'Cada página que entra en el globo libera el marco que tenía debajo.',
    },
  ],
  recorridos: [
    {
      id: 'hinchar',
      titulo: 'El hipervisor necesita 3 GiB',
      pasos: [
        {
          pieza: 'hipervisor',
          texto: 'Otro invitado pide memoria y no queda. Decide quitarle 3 GiB a este.',
        },
        {
          pieza: 'invitado/globo',
          texto: 'El controlador pregunta y le contestan que tiene que medir 3 GiB.',
        },
        { pieza: 'invitado/nucleo', texto: 'Le pide al núcleo invitado 3 GiB, como los pediría cualquiera.' },
        {
          pieza: 'invitado/libres',
          texto: 'El primer gigabyte sale de las páginas libres. Nadie nota nada.',
        },
        {
          pieza: 'invitado/cache',
          texto: 'Los otros dos, de la caché de páginas. A partir de ahora habrá más lecturas del disco.',
        },
        {
          pieza: 'hipervisor/pmap',
          texto: 'El globo dice qué páginas tiene, y el hipervisor les quita el marco.',
        },
        { pieza: 'anfitrion/recuperados', texto: 'Hay 3 GiB para el que los pedía.' },
      ],
    },
    {
      id: 'deshinchar',
      titulo: 'Vuelve a haber sitio',
      pasos: [
        { pieza: 'hipervisor', texto: 'El otro invitado se ha apagado. El globo ya no hace falta.' },
        { pieza: 'hipervisor/pmap', texto: 'Pone marcos debajo de las páginas que el globo va a soltar.' },
        { pieza: 'invitado/globo', texto: 'El controlador se las devuelve al núcleo invitado.' },
        {
          pieza: 'invitado/libres',
          texto:
            'Vuelven a la lista, y el invitado las llena de lo que necesite. Lo que se tiró de la caché no vuelve solo.',
        },
      ],
    },
  ],
};

export default lamina;
