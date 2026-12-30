import type { Lamina } from '#dominio/anatomia/lamina.ts';

const N4134 = { recurso: '09-2014-wg21-n4134-nishanov-resumable-functions-v2', lugar: 'p. 3' };
const P1364 = {
  recurso: '09-2018-wg21-p1364r0-nishanov-fibers-under-magnifying-glass',
  lugar: 'pp. 1 y 3',
};
const CPYTHON = { recurso: '09-2026-cpython-generators', lugar: '«Generators»' };
const JEP = {
  recurso: '09-2023-jep-444-virtual-threads',
  lugar: '«Memory use and interaction with garbage collection»',
};
const PRESSLER = { recurso: '09-2020-pressler-state-of-loom-part1', lugar: '«Pinning»' };
const ABI = { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.1' };
const C23 = { recurso: '07-spec-2024-wg14-c23-n3220', lugar: '§7.13.2.1, p. 284' };

const lamina: Lamina = {
  id: 'lam-que-guarda-cada-corutina',
  titulo: 'Lo que queda en la memoria cuando una corutina se para',
  pregunta: '¿Qué hace falta para poder seguir, y dónde lo pone cada lenguaje?',
  omite: [
    'Son cuatro programas, uno para cada manera, y aquí comparten el dibujo de la pila del hilo.',
    'En C y en Java hay a medias otras funciones, las que arrancan la corutina, la paran y la hacen seguir. Sus marcos no se dibujan, pero sus bytes están contados.',
    'El programa de la pila propia está compilado sin optimizar, y el de Java, sin compilar. Con el de C optimizado cambia lo que hay en los marcos, y hay un recorrido para verlo.',
    'Las fichas miden lo que pide su letra. Los bytes se comparan solo en la página de delante.',
    'Las corutinas de C++20 tienen su propia lámina, con la promesa y los dos punteros del marco.',
  ],
  fuentes: [N4134, P1364, CPYTHON, JEP, PRESSLER, ABI, C23],
  piezas: [
    {
      id: 'programa',
      padre: null,
      nombre: 'El programa de las cuatro',
      categoria: 'ilustracion',
      queEs:
        'Dos funciones, y la que se para es la de dentro. `tabla` da dos vueltas y en cada una llama a `cuenta`, que da tres.',
      porQue: 'Para seguir hay que acordarse de por dónde iban las dos.',
    },
    {
      id: 'hilo',
      padre: null,
      nombre: 'La pila del hilo',
      categoria: 'ilustracion',
      queEs:
        'Donde dejan sus variables las funciones que están corriendo, cada una debajo de quien la ha llamado.',
      porQue: 'Cuando una acaba, su sitio queda libre para la siguiente a la que se llame.',
      termino: 'pila',
      cita: C23,
    },
    {
      id: 'puntero',
      padre: null,
      nombre: 'El puntero de pila',
      ingles: 'stack pointer',
      categoria: 'abi',
      queEs: 'El registro `%rsp`, que dice dónde acaba la pila que se está usando.',
      porQue: 'Con escribir otra dirección en él, el procesador ya está en otra pila.',
      termino: 'puntero-de-pila',
      cita: ABI,
    },
    {
      id: 'pila-propia',
      padre: null,
      nombre: 'Una pila para ella sola',
      ingles: 'stackful',
      categoria: 'ilustracion',
      queEs: 'La memoria que una corutina de Lua, o la nuestra de C, usa en lugar de la pila del hilo.',
      porQue: 'Al parar no hay que mover nada. Se deja donde está y se cambia de pila.',
      termino: 'corutina-con-pila',
      cita: N4134,
    },
    {
      id: 'marcos',
      padre: 'pila-propia',
      nombre: 'Los marcos de todas las llamadas',
      categoria: 'ilustracion',
      queEs: 'Uno por cada función que estaba a medias cuando la de más adentro decidió parar.',
      porQue: 'Por eso puede parar desde dentro de otras sin que ellas lo sepan.',
      sinElla: 'Solo podría parar la primera función.',
      termino: 'marco-de-llamada',
    },
    {
      id: 'registros',
      padre: 'pila-propia',
      nombre: 'Seis registros y una dirección',
      categoria: 'abi',
      queEs: 'Lo último que se mete en una pila antes de pasar a la otra.',
      porQue:
        'Son los registros que una función tiene que devolver como estaban, y la dirección por la que seguir.',
      termino: 'registro-preservado',
      cita: ABI,
    },
    {
      id: 'sin-usar',
      padre: 'pila-propia',
      nombre: 'Lo que se ha reservado de más',
      categoria: 'ilustracion',
      queEs: 'Dieciséis páginas, y solo se ha tocado una. Detrás de las otras quince todavía no hay memoria.',
      porQue: 'Nadie sabe de antemano cuánta pila van a pedir las funciones de dentro.',
      termino: 'pagina',
      cita: P1364,
    },
    {
      id: 'trozo',
      padre: null,
      nombre: 'Un trozo de pila en el montón de Java',
      ingles: 'stack chunk',
      categoria: 'implementacion',
      queEs: 'Un objeto con los marcos que había en la pila del hilo al parar.',
      porQue: 'Se pide del tamaño que hace falta, así que no hay que reservar de más.',
      cita: JEP,
    },
    {
      id: 'generador',
      padre: null,
      nombre: 'Un generador de Python',
      categoria: 'implementacion',
      queEs: 'Un objeto que lleva dentro el marco de una sola función.',
      porQue: 'Ese marco no está en ninguna pila, y al parar se queda en el objeto.',
      termino: 'generador',
      cita: CPYTHON,
    },
    {
      id: 'delegado',
      padre: null,
      nombre: 'El generador de dentro',
      ingles: 'subgenerator',
      categoria: 'implementacion',
      queEs: 'Otro objeto, con el marco de `cuenta`. `tabla` lo tiene cogido con un `yield from`.',
      porQue: 'En un generador cabe una función, y aquí hay dos a medias.',
      cita: { recurso: '09-2026-cpython-generators', lugar: '«Chained Generators»' },
    },
    {
      id: 'maquina',
      padre: null,
      nombre: 'Una máquina de estados',
      ingles: 'state machine',
      categoria: 'ilustracion',
      queEs: 'Un `struct` con lo justo para seguir, y dentro, el de la función a la que llama.',
      porQue:
        'Es también lo que hacen los compiladores de C++ y de Rust, que saben en qué sitios se puede parar.',
      termino: 'corutina-sin-pila',
      cita: P1364,
    },
    {
      id: 'numero',
      padre: 'maquina',
      nombre: 'El número de la parada',
      categoria: 'ilustracion',
      queEs: 'Dice en cuál de sus paradas está cada función. Con un 0 no ha empezado, y con un 2 ha acabado.',
      porQue: 'Hace el papel de la dirección que se guarda en una pila.',
      termino: 'maquina-de-estados',
    },
    {
      id: 'vivas',
      padre: 'maquina',
      nombre: 'Las variables que harán falta',
      categoria: 'ilustracion',
      queEs: 'Las que se van a leer después de la parada, que aquí son `fila` e `i`.',
      porQue: 'Las demás se pueden perder.',
      termino: 'variable-viva',
      cita: P1364,
    },
    {
      id: 'escala',
      padre: null,
      nombre: 'Una página de memoria',
      categoria: 'ilustracion',
      queEs: 'Los 4096 bytes que ocupa como poco la de C, y dentro, lo que ocupan las otras.',
      porQue: 'Con una sola función parada da lo mismo, y con un millón decide si caben.',
    },
  ],
  relaciones: [
    {
      tipo: 'alimenta',
      desde: 'programa',
      hacia: 'vivas',
      explicacion: 'De él salen los dos números que hay que recordar.',
    },
    {
      tipo: 'apunta',
      desde: 'puntero',
      hacia: 'hilo',
      explicacion: 'Está aquí mientras no corra la corutina de C.',
    },
    { tipo: 'apunta', desde: 'puntero', hacia: 'pila-propia', explicacion: 'Y aquí cuando corre.' },
    {
      tipo: 'alimenta',
      desde: 'registros',
      hacia: 'marcos',
      explicacion: 'Con ellos sigue la función de más adentro.',
    },
    { tipo: 'compite', desde: 'sin-usar', hacia: 'marcos', explicacion: 'Se reservó para que cupieran más.' },
    {
      tipo: 'copia',
      desde: 'trozo',
      hacia: 'hilo',
      explicacion: 'Se lleva los marcos que había debajo del de `main`.',
    },
    {
      tipo: 'alimenta',
      desde: 'delegado',
      hacia: 'generador',
      explicacion: 'Le da cada número, y él se lo pasa a `main`.',
    },
    {
      tipo: 'equivale',
      desde: 'generador',
      hacia: 'maquina',
      explicacion: 'Las dos guardan función a función, sin una pila.',
    },
    {
      tipo: 'necesita',
      desde: 'maquina',
      hacia: 'hilo',
      explicacion: 'Mientras corre usa su pila, como cualquier función.',
    },
    { tipo: 'describe', desde: 'numero', hacia: 'vivas', explicacion: 'Según el sitio, valen unas u otras.' },
    {
      tipo: 'equivale',
      desde: 'pila-propia',
      hacia: 'trozo',
      explicacion: 'Las dos dejan parar desde dentro de otra función.',
    },
    {
      tipo: 'describe',
      desde: 'escala',
      hacia: 'sin-usar',
      explicacion: 'Es una de las dieciséis, vista de cerca.',
    },
  ],
  recorridos: [
    {
      id: 'cuatro-paradas',
      titulo: 'Las cuatro primeras paradas',
      pasos: [
        {
          pieza: 'programa',
          texto: 'La primera. En los cuatro sitios se ha apuntado un 0 para `fila` y otro para `i`.',
        },
        { pieza: 'programa', texto: 'La segunda. `i` ha pasado a 1 en todos, y no ha cambiado nada más.' },
        { pieza: 'programa', texto: 'La tercera, que es la del dibujo. A `cuenta` ya no le quedan vueltas.' },
        {
          pieza: 'programa',
          texto: 'La cuarta. `tabla` ha pasado a la fila 1, y `cuenta` ha empezado otra vez por el 0.',
        },
      ],
    },
    {
      id: 'sin-guardar',
      titulo: 'Volver a `main` sin guardar nada',
      pasos: [
        {
          pieza: 'hilo',
          texto:
            '`cuenta` quiere parar con un 2. Su marco y el de `tabla` están en la pila del hilo, debajo del de `main`.',
        },
        {
          pieza: 'hilo',
          texto:
            'Se vuelve a `main` sin hacer nada más. `%rsp` ha subido, y los dos marcos siguen escritos en un sitio que ya está libre.',
        },
        {
          pieza: 'hilo',
          texto: '`main` llama a otra función, que cae ahí mismo y lo llena todo de sietes.',
        },
        {
          pieza: 'hilo',
          texto:
            'Se intenta seguir con `cuenta`, y donde estaba el 2 hay un 7. La dirección de vuelta también está hecha de sietes, y el programa muere.',
        },
      ],
    },
    {
      id: 'con-suerte',
      titulo: 'El mismo fallo cuando no se nota',
      pasos: [
        {
          pieza: 'hilo',
          texto:
            'Otra vez se vuelve a `main` sin guardar nada, y ahora `main` no llama a nadie. Los marcos están en sitio libre, pero nadie escribe en él.',
        },
        {
          pieza: 'hilo',
          texto:
            'Se sigue con `cuenta`, que encuentra su 2. El programa acaba bien, y dejará de hacerlo cuando alguien añada una llamada en medio.',
        },
      ],
    },
    {
      id: 'parar-en-c',
      titulo: 'Parar con una pila propia',
      pasos: [
        {
          pieza: 'marcos',
          texto:
            '`cuenta` corre en la pila de la corutina, debajo de `tabla`. `main` espera en la del hilo, con sus registros guardados.',
        },
        {
          pieza: 'registros',
          texto:
            'Al parar queda apuntada la línea por la que seguirá, y en la misma pila se meten seis registros.',
        },
        {
          pieza: 'puntero',
          texto: '`%rsp` pasa a señalar la pila del hilo. Con eso ya se ha cambiado de una a otra.',
        },
        {
          pieza: 'pila-propia',
          texto: 'Salen los registros de `main`, que sigue. De la corutina no se ha movido nada.',
        },
      ],
    },
    {
      id: 'seguir-en-c',
      titulo: 'Hacer seguir a la de C',
      pasos: [
        {
          pieza: 'registros',
          texto:
            '`main` guarda sus registros en la pila del hilo, igual que la corutina había guardado los suyos.',
        },
        { pieza: 'puntero', texto: '`%rsp` vuelve a la otra pila.' },
        {
          pieza: 'marcos',
          texto:
            'De ella salen los seis que había, y el `ret` salta a la dirección que quedaba debajo. `cuenta` sigue.',
        },
        {
          pieza: 'marcos',
          texto:
            'Se acaba la fila, `tabla` llama otra vez a `cuenta`, y para con un 1 y un 0. Lo demás está como antes.',
        },
      ],
    },
    {
      id: 'primera-vez',
      titulo: 'La primera vez',
      pasos: [
        {
          pieza: 'pila-propia',
          texto: '`crea` pide al sistema 64 KiB de direcciones. Todavía no hay memoria detrás de ninguna.',
        },
        {
          pieza: 'registros',
          texto:
            'Para que parezca que ya se había parado, escribe seis ceros y la dirección de la función `arranca`.',
        },
        {
          pieza: 'marcos',
          texto: 'Al hacerla seguir salen los seis ceros y el `ret` cae en `arranca`, que llama a `tabla`.',
        },
      ],
    },
    {
      id: 'dentro-de-qsort',
      titulo: 'Parar en mitad de `qsort`',
      pasos: [
        {
          pieza: 'marcos',
          texto: '`qsort` ordena, y para comparar dos números llama a una función nuestra.',
        },
        {
          pieza: 'marcos',
          texto:
            'La nuestra para. `qsort` se queda a medias en la pila, como cualquier otra, y no se entera.',
        },
      ],
    },
    {
      id: 'optimizada',
      titulo: 'Compilada para que corra más',
      pasos: [
        {
          pieza: 'marcos',
          texto:
            'Con `-O2`, ni `fila` ni `i` están en los marcos. De las dos vueltas de `tabla`, GCC ha hecho dos llamadas seguidas.',
        },
        {
          pieza: 'registros',
          texto:
            '`i` va en el registro `%rbx`, y al parar su única copia es esta. Vale 3 porque ya se le ha sumado el uno.',
        },
      ],
    },
    {
      id: 'se-queda-corta',
      titulo: 'Una pila que se queda corta',
      pasos: [
        {
          pieza: 'sin-usar',
          texto:
            'Una función baja 64 niveles y gasta algo más de mil bytes en cada uno. Las dieciséis páginas se llenan.',
        },
        {
          pieza: 'sin-usar',
          texto:
            'Lo que no ha cabido se ha escrito en la pila de al lado, que es de otra corutina. Nadie avisa.',
        },
      ],
    },
    {
      id: 'pagina-prohibida',
      titulo: 'Con una página prohibida al final',
      pasos: [
        { pieza: 'sin-usar', texto: 'Detrás de la última se pone una en la que no se puede escribir.' },
        {
          pieza: 'sin-usar',
          texto:
            'La misma función llega hasta ella, y el programa muere allí mismo sin haber tocado la pila de nadie.',
        },
      ],
    },
    {
      id: 'parar-en-java',
      titulo: 'Parar en Java',
      pasos: [
        {
          pieza: 'trozo',
          texto: 'Mientras corre, los dos marcos están en la pila del hilo, debajo del de `main`.',
        },
        {
          pieza: 'trozo',
          texto: 'Al parar por primera vez, se pide un objeto de 816 bytes y se copian en él.',
        },
        {
          pieza: 'hilo',
          texto:
            'La pila del hilo ha quedado libre debajo de `main`, que puede llamar a otra función sin estropear nada.',
        },
      ],
    },
    {
      id: 'seguir-en-java',
      titulo: 'Seguir en Java, y volver a parar',
      pasos: [
        { pieza: 'trozo', texto: 'Al seguir, los marcos vuelven a la pila del hilo.' },
        {
          pieza: 'trozo',
          texto:
            'Paran en la fila 1 y se copian otra vez. El objeto es el mismo, y no ha hecho falta pedir más memoria.',
        },
      ],
    },
    {
      id: 'anclada',
      titulo: 'Un marco que Java no sabe mover',
      pasos: [
        {
          pieza: 'trozo',
          texto:
            'Esta vez a `cuenta` la ha llamado la propia máquina, que está escrita en C++, y entre las dos hay un marco suyo.',
        },
        {
          pieza: 'trozo',
          texto: 'Ese no sabe moverlo, así que no hay parada. Los tres se quedan donde están.',
        },
      ],
    },
    {
      id: 'soltar-en-java',
      titulo: 'Una de Java con la que no se va a seguir',
      pasos: [
        {
          pieza: 'trozo',
          texto: '`main` se ha olvidado de ella, y no hay nadie más que sepa dónde está el objeto.',
        },
        {
          pieza: 'hilo',
          texto:
            'El recolector se lo lleva con los dos marcos dentro. Si `cuenta` tenía un `finally`, no se ejecuta.',
        },
      ],
    },
    {
      id: 'parar-en-python',
      titulo: 'Parar en Python',
      pasos: [
        {
          pieza: 'generador',
          texto:
            'Mientras corren, cada marco sabe a cuál tiene que volver, el de `cuenta` al de `tabla`, y el de `tabla` al de `main`.',
        },
        {
          pieza: 'delegado',
          texto:
            '`cuenta` para. Apunta la línea en su marco, le da el 2 a `tabla` y deja de estar enlazada con ella.',
        },
        {
          pieza: 'generador',
          texto:
            '`tabla` hace lo mismo con `main`. Los dos marcos siguen en su objeto, y nadie los ha movido.',
        },
      ],
    },
    {
      id: 'seguir-en-python',
      titulo: 'Seguir en Python',
      pasos: [
        {
          pieza: 'generador',
          texto:
            '`next(t)` pone a correr a `tabla`, que estaba en un `yield from` y pone a correr a `cuenta`.',
        },
        {
          pieza: 'generador',
          texto: '`cuenta` ha acabado sus vueltas. Su generador ya no hace falta y se libera.',
        },
        {
          pieza: 'delegado',
          texto:
            '`tabla` pasa a la fila 1 y llama otra vez a `cuenta()`. El que para ahora con un 0 es otro generador.',
        },
      ],
    },
    {
      id: 'sin-yield-from',
      titulo: 'Olvidarse del `yield from`',
      pasos: [
        {
          pieza: 'hilo',
          texto:
            'Sin ningún `yield`, `tabla` es una función corriente, y está en la pila del hilo como cualquier otra.',
        },
        {
          pieza: 'delegado',
          texto:
            'Llama a `cuenta()`, y sale un generador que nadie pone a correr. Está parado antes de su primera línea.',
        },
        {
          pieza: 'delegado',
          texto:
            'En la fila 1, otra vez. El de antes se ha perdido sin dar ni un número, y este va a hacer lo mismo.',
        },
        { pieza: 'hilo', texto: '`tabla` acaba sin haber parado nunca, y lo que recibe `main` es `None`.' },
      ],
    },
    {
      id: 'soltar-en-python',
      titulo: 'Soltar un generador a medias',
      pasos: [
        {
          pieza: 'delegado',
          texto:
            '`main` ya no quiere el generador. CPython hace saltar `GeneratorExit` en el `yield` de `cuenta`, y se ejecuta su `finally`.',
        },
        { pieza: 'generador', texto: 'Después salta en `tabla`, que también tiene el suyo.' },
        { pieza: 'hilo', texto: 'No queda nada de ninguna de las dos.' },
      ],
    },
    {
      id: 'parar-a-mano',
      titulo: 'Parar a mano',
      pasos: [
        {
          pieza: 'maquina',
          texto:
            '`main` las llama por primera vez. Corren en la pila del hilo, y lo que quieren conservar está en el `struct`.',
        },
        {
          pieza: 'numero',
          texto:
            '`sigue_cuenta` pone un 1 en su estado, que quiere decir «estoy en medio del bucle», y acaba con un `return`.',
        },
        {
          pieza: 'numero',
          texto:
            '`sigue_tabla` hace lo mismo. En la pila del hilo no queda nada suyo, y en el `struct` están los cuatro números.',
        },
      ],
    },
    {
      id: 'seguir-a-mano',
      titulo: 'Volver a entrar por la primera línea',
      pasos: [
        {
          pieza: 'maquina',
          texto: 'Para seguir se las llama otra vez, y empiezan por el principio, como cualquier función.',
        },
        {
          pieza: 'vivas',
          texto:
            'Un `switch` mira el estado y salta a la mitad del bucle. Acaban la fila, empiezan la otra y vuelven.',
        },
      ],
    },
    {
      id: 'sin-apuntar',
      titulo: 'Volver sin haber apuntado el estado',
      pasos: [
        {
          pieza: 'numero',
          texto:
            'A `sigue_tabla` se le ha olvidado poner el 1 antes de volver a `main`. Su estado es un 0, que quiere decir que no ha empezado.',
        },
        {
          pieza: 'maquina',
          texto:
            '`main` la llama otra vez, y ella entra por el principio. Vuelve a la fila 0 y pone `cuenta` a cero.',
        },
        {
          pieza: 'vivas',
          texto:
            'Para con un 0 y un 0, igual que la vez anterior. Se la llame las veces que se la llame, no acaba.',
        },
      ],
    },
    {
      id: 'acabada',
      titulo: 'Cuando ya no queda nada que hacer',
      pasos: [
        { pieza: 'vivas', texto: 'Es la última parada, en la fila 1 y con un 2.' },
        {
          pieza: 'numero',
          texto:
            'La llamada siguiente sale de los dos bucles y deja un 2 en los dos estados. A partir de ahí, llamarla no hace nada.',
        },
      ],
    },
    {
      id: 'mil-bytes',
      titulo: 'Mil bytes que solo hacían falta antes',
      pasos: [
        {
          pieza: 'marcos',
          texto:
            'Esta `cuenta` ha usado mil bytes de borrador antes de parar. En su pila siguen, aunque ya no los necesite.',
        },
        { pieza: 'vivas', texto: 'Escrita a mano, el borrador está en la pila del hilo mientras corre.' },
        {
          pieza: 'vivas',
          texto: 'Y desaparece al volver. En el `struct` solo hay lo que hará falta después.',
        },
      ],
    },
    {
      id: 'soltar-en-c',
      titulo: 'Tirar una pila a medias',
      pasos: [
        {
          pieza: 'marcos',
          texto: '`cuenta` ha pedido mil bytes al montón y ha parado antes de devolverlos.',
        },
        {
          pieza: 'marcos',
          texto:
            '`tira` devuelve la pila, y con ella se va la única dirección que llevaba a los mil bytes. Ya no los puede devolver nadie.',
        },
      ],
    },
    {
      id: 'cuantas-caben',
      titulo: 'Cuántas caben en una página',
      pasos: [
        {
          pieza: 'escala',
          texto:
            'De las que tienen su propia pila, una. Usa 184 bytes, y el sistema no puede darle menos de 4096.',
        },
        { pieza: 'escala', texto: 'De las de Java, cinco.' },
        { pieza: 'escala', texto: 'De las de Python, diez, cada una con sus dos generadores.' },
        { pieza: 'escala', texto: 'Escritas a mano, doscientas cincuenta y seis.' },
      ],
    },
  ],
};

export default lamina;
