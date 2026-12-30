import type { Lamina } from '#dominio/anatomia/lamina.ts';

const lamina: Lamina = {
  id: 'lam-idiomas-en-memoria',
  titulo: 'Nueve objetos por dentro, byte a byte',
  pregunta: '¿Qué hay en la memoria de verdad cuando se usa cada uno?',
  omite: [
    'En el dibujo, los bloques del montón están al lado de quien los señala. En un programa están donde el asignador los haya puesto.',
    'Las tablas de funciones virtuales se guardan una vez por clase, con el código, y aquí se dibujan pegadas al objeto. Tampoco se dibujan las dos casillas que llevan delante de las funciones.',
    'Los tamaños son los de GCC 15 y rustc 1.98 en una máquina de 64 bits. Las direcciones son las tres últimas cifras de las que salieron en una ejecución, y en otra pueden ser distintas.',
    'Los ladrillos guardan la proporción, a un tetón por byte. Los números de los vectores y las casillas de las tablas van en cajas lisas, que no están a escala, y falta el `Vec` de 24 bytes que lleva a cada fila de números.',
    'De cerca, a los bloques de las fuerzas les faltan los 8 bytes de `malloc` y el hueco del final, que en la mesa con los nueve sí están.',
    'De la escena se dibujan las chispas y la caja, con el suelo cortado antes del 50, y del registro, los 8 bits de abajo.',
  ],
  fuentes: [
    { recurso: '07-guide-2011-sutter-gotw100', lugar: '«1. What is the Pimpl Idiom, and why is it useful?»' },
    { recurso: '04-especificacion-2000-dlmalloc-lea', lugar: '«Algorithms»' },
    {
      recurso: '04-especificacion-2026-gnu-glibc-memory-manual',
      lugar: '«Allocating Aligned Memory Blocks»',
    },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.5.2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.2, párr. 8 y 9' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.7, párr. 4' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.9.2, párr. 11' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§14.6.2, párr. 2' },
    { recurso: '07-paper-2017-sean-parent-runtime-polymorphism', lugar: 'p. 270' },
    { recurso: '08-paper-1995-veldhuizen-expression-templates', lugar: '«Optimizing Vector Expressions»' },
    { recurso: '07-paper-2000-alexandrescu-marginean-scopeguard', lugar: '«Solution 1: Brute Force»' },
    { recurso: '07-paper-2019-sommerlad-p0052r10-scope-guard', lugar: '§7.5.2' },
    { recurso: '10-2026-rustonomicon-print', lugar: '«Zero Sized Types (ZSTs)»' },
    { recurso: 'rust-2026-embedded-book', lugar: '«Zero Cost Abstractions»' },
    { recurso: '10-2026-rust-design-patterns-print', lugar: '«Newtype»' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«The transparent representation»' },
    { recurso: '10-2026-rust-std-cell', lugar: '«RefCell<T>»' },
    { recurso: '10-2026-rust-std-mem-forget', lugar: '«Safety»' },
  ],
  piezas: [
    {
      id: 'chispa',
      padre: null,
      nombre: 'Una chispa con PImpl',
      categoria: 'implementacion',
      queEs: 'Un puntero de 8 bytes y, en otra parte, un bloque de 32.',
      porQue: 'La cabecera solo enseña el puntero, y lo demás se puede cambiar sin avisar a nadie.',
      sinElla: 'Los 20 bytes estarían a la vista, y cambiarlos obligaría a compilar a todos los que la usan.',
      cifras: [
        { nombre: 'Con los datos a la vista', valor: '20 bytes', categoria: 'implementacion' },
        { nombre: 'Así', valor: '40 bytes', categoria: 'implementacion' },
      ],
      termino: 'pimpl',
    },
    {
      id: 'chispa/puntero',
      padre: 'chispa',
      nombre: 'El puntero',
      categoria: 'implementacion',
      queEs: 'Lo único que ve quien usa la clase.',
      porQue: 'Mide siempre 8 bytes, señale a lo que señale.',
      sinElla: 'No se podría llegar a los datos.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'chispa/cabecera',
      padre: 'chispa',
      nombre: 'Lo que apunta `malloc`',
      categoria: 'implementacion',
      queEs: 'El tamaño del bloque, justo antes de los datos.',
      porQue: 'Con él, `free` sabe cuánto se le devuelve.',
      sinElla: 'Habría que decirle el tamaño al liberar.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'chispa/dentro',
      padre: 'chispa',
      nombre: 'Los datos',
      categoria: 'implementacion',
      queEs: 'Dónde está, a qué velocidad va y cuánto le queda. Cinco `float`.',
      porQue: 'Son los mismos que estaban a la vista.',
      sinElla: 'No habría chispa.',
      cabida: [{ cuantos: 20, de: 'bytes' }],
    },
    {
      id: 'chispa/relleno',
      padre: 'chispa',
      nombre: 'Lo que sobra',
      categoria: 'implementacion',
      queEs: 'Sitio reservado que no usa nadie.',
      porQue: 'Los bloques miden un múltiplo de 16.',
      sinElla: 'El bloque siguiente quedaría torcido.',
      cabida: [{ cuantos: 4, de: 'bytes' }],
    },
    {
      id: 'virtual',
      padre: null,
      nombre: 'Una curva con funciones virtuales',
      categoria: 'abi',
      queEs: '16 bytes para guardar un `float`.',
      porQue: 'Así se puede tener un vector con curvas de clases distintas.',
      sinElla: 'La clase tendría que saberse al compilar.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'virtual/direccion',
      padre: 'virtual',
      nombre: 'La dirección de la tabla',
      categoria: 'abi',
      queEs: 'Ocho bytes en cada curva, siempre iguales para las de la misma clase.',
      porQue: 'Por ella se llega a `en` sin saber de qué clase es la curva.',
      sinElla: 'La base no sabría a qué función llamar.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'virtual/dato',
      padre: 'virtual',
      nombre: 'El dato y su relleno',
      categoria: 'abi',
      queEs: 'Un `float` y otros 4 bytes que no se usan.',
      porQue: 'La dirección obliga a que el tamaño sea múltiplo de 8.',
      sinElla: 'La curva no sabría cuánto vale al final.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'recurrente',
      padre: null,
      nombre: 'La misma curva con CRTP',
      categoria: 'implementacion',
      queEs: 'El `float` y nada más.',
      porQue: 'De qué clase es está en su tipo, y se resuelve al compilar.',
      detalle: ['Con el parámetro de objeto explícito de C++23 ocupa lo mismo.'],
      sinElla: 'Solo quedaría la de 16 bytes.',
      cabida: [{ cuantos: 4, de: 'bytes' }],
      termino: 'crtp',
    },
    {
      id: 'fuerza',
      padre: null,
      nombre: 'Una fuerza con el tipo borrado',
      categoria: 'implementacion',
      queEs: 'Un puntero, y en el montón, un modelo de 16 bytes.',
      porQue: 'Todas las fuerzas miden 8 bytes por fuera, y caben en el mismo vector.',
      sinElla: 'Haría falta una jerarquía a la vista de todos.',
      cifras: [{ nombre: 'Peticiones de memoria', valor: '1', categoria: 'implementacion' }],
      termino: 'borrado-de-tipos',
    },
    {
      id: 'fuerza/puntero',
      padre: 'fuerza',
      nombre: 'Lo que se ve',
      categoria: 'implementacion',
      queEs: 'Un `unique_ptr` a un `Concepto`.',
      porQue: 'Copiar la fuerza le pide al modelo que se copie. Moverla solo cambia este puntero de sitio.',
      sinElla: 'No se sabría dónde está el modelo.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'fuerza/direccion',
      padre: 'fuerza',
      nombre: 'La dirección de la tabla del modelo',
      categoria: 'abi',
      queEs: 'La herencia sigue aquí, escondida dentro de una sola clase.',
      porQue: 'Es la que sabe copiar un peso y preguntarle su fuerza.',
      sinElla: 'Con el tipo ya olvidado, nadie sabría qué hay detrás.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'fuerza/peso',
      padre: 'fuerza',
      nombre: 'Lo que hay dentro',
      categoria: 'implementacion',
      queEs: 'Un `Peso` de 4 bytes, que no hereda de nada, y 4 de relleno.',
      porQue: 'Es el mismo objeto que se podría tener suelto en la pila.',
      sinElla: 'El modelo no tendría a quién preguntar.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'cuenta',
      padre: null,
      nombre: 'Una cuenta sin hacer',
      categoria: 'implementacion',
      queEs: 'El objeto que devuelve `a + b`. Dos direcciones, 16 bytes.',
      porQue: 'Qué operación es no ocupa nada, porque está en el tipo.',
      sinElla: 'Habría que pedir un vector entero para el resultado.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
      termino: 'plantilla-de-expresiones',
    },
    {
      id: 'cuenta/lados',
      padre: 'cuenta',
      nombre: 'Las dos direcciones',
      categoria: 'implementacion',
      queEs: 'Dónde está cada lado, que puede ser un vector u otra cuenta.',
      porQue: 'Los lados no se copian, y tienen que seguir vivos cuando se haga la cuenta.',
      sinElla: 'No se sabría qué sumar.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
    },
    {
      id: 'guarda',
      padre: null,
      nombre: 'Una guarda de ámbito',
      categoria: 'implementacion',
      queEs: 'Una acción que espera, en la pila.',
      porQue: 'El compilador la destruye al salir del bloque, y ahí es cuando actúa.',
      sinElla: 'Habría que escribir la limpieza en cada salida.',
      cabida: [{ cuantos: 16, de: 'bytes' }],
      termino: 'guarda-de-ambito',
    },
    {
      id: 'guarda/accion',
      padre: 'guarda',
      nombre: 'La acción',
      categoria: 'implementacion',
      queEs: 'Una lambda que captura una variable por referencia.',
      porQue: 'Ocupa lo que capture. Con tres cosas son 24 bytes.',
      sinElla: 'No habría nada que hacer al salir.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'guarda/activa',
      padre: 'guarda',
      nombre: 'Si tiene que actuar',
      categoria: 'implementacion',
      queEs:
        'Un `bool` y 7 bytes de relleno. La `scope_fail` de GCC lleva en su sitio cuántas excepciones había.',
      porQue: '`release` lo cambia cuando todo ha ido bien.',
      sinElla: 'Actuaría siempre.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'pin',
      padre: null,
      nombre: 'Un pin de Rust, con su estado',
      categoria: 'implementacion',
      queEs: 'Lo que mide la dirección de su registro.',
      porQue: 'Si es de entrada o de salida se sabe al compilar.',
      sinElla: 'Habría que guardar el estado y mirarlo cada vez.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'pin/direccion',
      padre: 'pin',
      nombre: 'La dirección del registro',
      categoria: 'implementacion',
      queEs: 'Un puntero corriente.',
      porQue: 'Es el sitio en el que hay que escribir para que la placa haga algo.',
      sinElla: 'El pin no sabría cuál es.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
    },
    {
      id: 'pin/estado',
      padre: 'pin',
      nombre: 'El estado',
      categoria: 'implementacion',
      queEs: 'Una estructura sin campos. No está en ninguna parte.',
      porQue: 'En Rust un tipo puede ocupar cero bytes. En C++ sería uno, con su relleno.',
      sinElla: 'Se podría leer un pin de salida.',
      cifras: [
        { nombre: 'En Rust', valor: '0 bytes', categoria: 'implementacion' },
        { nombre: 'En C++, como miembro corriente', valor: '8 bytes', categoria: 'abi' },
      ],
      termino: 'estado-de-tipo',
    },
    {
      id: 'distancia',
      padre: null,
      nombre: 'Un tipo nuevo',
      categoria: 'implementacion',
      queEs: 'Unos `Kilometros`. Por dentro son un `f64`.',
      porQue: 'Solo existe para que no se puedan sumar con unas `Millas`.',
      sinElla: 'Serían dos números iguales y se podrían mezclar.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
      termino: 'tipo-nuevo',
    },
    {
      id: 'edicion',
      padre: null,
      nombre: 'Un guardián de Rust',
      categoria: 'implementacion',
      queEs: 'La dirección de la escena que se está editando.',
      porQue: 'Al morir va a esa escena y rehace su caja.',
      sinElla: 'La caja se quedaría como estaba.',
      cabida: [{ cuantos: 8, de: 'bytes' }],
      termino: 'guardia-raii',
    },
  ],
  relaciones: [
    {
      tipo: 'posee',
      desde: 'chispa/puntero',
      hacia: 'chispa/dentro',
      explicacion: 'Es su único dueño, y al morir lo borra.',
    },
    {
      tipo: 'describe',
      desde: 'chispa/cabecera',
      hacia: 'chispa/dentro',
      explicacion: 'Dice cuánto mide el bloque entero.',
    },
    {
      tipo: 'precede',
      desde: 'chispa/dentro',
      hacia: 'chispa/relleno',
      explicacion: 'Los datos acaban en el byte 28, y el bloque, en el 32.',
    },
    {
      tipo: 'controla',
      desde: 'virtual/direccion',
      hacia: 'virtual/dato',
      explicacion: 'La función a la que lleva sabe leer ese `float`.',
    },
    {
      tipo: 'equivale',
      desde: 'virtual',
      hacia: 'recurrente',
      explicacion: 'Dan los mismos valores, y una decide en marcha lo que la otra trae decidido.',
    },
    {
      tipo: 'posee',
      desde: 'fuerza/puntero',
      hacia: 'fuerza/peso',
      explicacion: 'A través del modelo, que lleva el peso dentro.',
    },
    {
      tipo: 'controla',
      desde: 'fuerza/direccion',
      hacia: 'fuerza/peso',
      explicacion: 'Lleva a la función que pregunta a un `Peso`, y no a la de un `Viento`.',
    },
    {
      tipo: 'describe',
      desde: 'cuenta/lados',
      hacia: 'cuenta',
      explicacion: 'Con las dos direcciones y el tipo ya se sabe toda la cuenta.',
    },
    {
      tipo: 'controla',
      desde: 'guarda/activa',
      hacia: 'guarda/accion',
      explicacion: 'Si dice que no, la acción no se ejecuta.',
    },
    {
      tipo: 'describe',
      desde: 'pin/estado',
      hacia: 'pin/direccion',
      explicacion: 'Dice qué se puede hacer con ese registro, y lo dice solo al compilador.',
    },
    {
      tipo: 'equivale',
      desde: 'distancia',
      hacia: 'edicion',
      explicacion: 'Los dos son 8 bytes. Lo que cambia es que el segundo hace algo al morir.',
    },
  ],
  recorridos: [
    {
      id: 'una-chispa-por-dentro',
      titulo: 'De los que más dejan a los que no dejan nada',
      pasos: [
        {
          pieza: 'chispa',
          texto:
            'Esconder los 20 bytes de una chispa cuesta otros 20. Son los 8 del puntero, los 8 que pone `malloc` y 4 que sobran.',
        },
        {
          pieza: 'chispa/cabecera',
          texto:
            'Estos 8 no los has pedido. `malloc` los pone delante de cada bloque para saber cuánto medía cuando se lo devuelvan.',
        },
        {
          pieza: 'fuerza',
          texto:
            'Esta fuerza puede ser un peso o un viento, y por fuera mide 8 bytes en los dos casos. Lo suyo está en otro bloque de `malloc`.',
        },
        {
          pieza: 'guarda',
          texto:
            'La guarda no sale de la pila. Gasta 8 bytes en saber qué tiene que hacer y otros 8 en saber si lo hace.',
        },
        {
          pieza: 'recurrente',
          texto:
            'La curva de al lado gasta 12 de sus 16 bytes en poder averiguar de qué clase es con el programa en marcha. De esta ya se sabía al compilar, y queda el `float`.',
        },
        { pieza: 'distancia', texto: 'Unos kilómetros ocupan lo mismo que el `f64` que llevan dentro.' },
        {
          pieza: 'pin/estado',
          texto:
            'El estado de un pin lo sabe el compilador mientras compila, y en el programa ya no queda ni un byte de él.',
        },
      ],
    },
    {
      id: 'preguntar-la-altura',
      titulo: 'Preguntar a qué altura está',
      pasos: [
        {
          pieza: 'chispa',
          texto:
            'Alguien llama a `altura()`. En la chispa solo hay una dirección, la …020, que es donde empiezan los datos.',
        },
        {
          pieza: 'chispa',
          texto: 'La altura es el segundo `float`. Como la `x` ocupa 4 bytes, está 4 más allá, en la …024.',
        },
        {
          pieza: 'chispa',
          texto:
            'Lee los 4 bytes que hay allí y contesta que 7. Ha ido a la memoria dos veces, y con los datos a la vista habría ido una.',
        },
      ],
    },
    {
      id: 'otra-variable',
      titulo: 'Dos variables más sin tocar la cabecera',
      pasos: [
        {
          pieza: 'chispa',
          texto:
            'Se le añade el brillo. En el bloque sobraban 4 bytes, justo los que hacen falta, y la chispa no gasta más que antes.',
        },
        {
          pieza: 'chispa',
          texto:
            'Con el giro ya no cabe. `malloc` reparte de 16 en 16, así que da un bloque de 48 y se quedan 12 sin usar.',
        },
        {
          pieza: 'chispa',
          texto:
            'Al construir el juego solo se compila `chispa.cpp`. El puntero sigue midiendo 8, y es lo único que ven los niveles.',
        },
      ],
    },
    {
      id: 'dos-duenos',
      titulo: 'Copiar la chispa con un puntero corriente',
      pasos: [
        {
          pieza: 'chispa',
          texto:
            'Si `d` fuera un puntero corriente, copiar la chispa sería copiar sus 8 bytes. Hay dos chispas y los datos de una.',
        },
        {
          pieza: 'chispa',
          texto:
            'La copia muere y borra los datos. En el bloque libre, `malloc` escribe cuál es el siguiente bloque libre y una clave.',
        },
        {
          pieza: 'chispa',
          texto:
            'La primera sigue teniendo la …020. Pregunta su altura, lee un trozo de lo que ha escrito `malloc` y le sale un número que es casi 0.',
        },
        {
          pieza: 'chispa',
          texto:
            'Al morir borra el mismo bloque otra vez. `malloc` encuentra allí su clave, ve que ya estaba libre y para el programa.',
        },
      ],
    },
    {
      id: 'quien-escribe-el-destructor',
      titulo: 'Quién escribe el destructor',
      pasos: [
        {
          pieza: 'chispa',
          texto:
            'Si no lo escribe nadie, lo pone el compilador allí donde muere una chispa. En `nivel.cpp` no sabe qué lleva un `Dentro`, y no puede borrarlo.',
        },
        {
          pieza: 'chispa',
          texto:
            'Con `~Chispa();` en la cabecera, al nivel le basta con llamar a una función que estará en otro archivo, y ya compila.',
        },
        {
          pieza: 'chispa',
          texto:
            'La función se escribe en `chispa.cpp`, donde están los cinco números. Es un `= default`, y ahí el compilador sí sabe lo que borra.',
        },
      ],
    },
    {
      id: 'la-misma-llamada',
      titulo: 'La misma línea con dos curvas distintas',
      pasos: [
        {
          pieza: 'virtual',
          texto:
            'Quien llama tiene una curva y no sabe de qué clase es. Lee sus 8 primeros bytes, que llevan a una tabla.',
        },
        {
          pieza: 'virtual',
          texto:
            'La tercera casilla de esa tabla es la de `en`. Allí está la dirección de `Recta::en`, y salta a ella.',
        },
        {
          pieza: 'virtual',
          texto:
            'La función sí sabe que la curva es una recta. Lee `hasta`, que vale 0, y al cuarto de su vida el brillo va por 0,75.',
        },
        {
          pieza: 'virtual',
          texto:
            'Con otra curva, la misma línea lee otra dirección, llega a otra tabla y acaba en `Escalon::en`, que contesta 1.',
        },
      ],
    },
    {
      id: 'mas-numeros',
      titulo: 'Una curva que guarda más números',
      pasos: [
        {
          pieza: 'virtual',
          texto:
            'Con un número, la recta de la tabla mide 16 bytes, y 4 no los usa nadie. La de CRTP mide 4.',
        },
        {
          pieza: 'virtual',
          texto:
            'Se guarda también desde dónde empieza. En la de la tabla cabe donde sobraba y sigue en 16. La otra pasa a 8.',
        },
        {
          pieza: 'virtual',
          texto:
            'Con el tercero, la de la tabla llega a 24, porque crece de 8 en 8, y vuelven a sobrarle 4. La de CRTP mide 12.',
        },
      ],
    },
    {
      id: 'la-media-de-las-dos-maneras',
      titulo: 'Preguntar 64 veces seguidas',
      pasos: [
        {
          pieza: 'virtual',
          texto:
            'Para la media se pregunta 64 veces cuánto vale la curva. Cada una pasa por la tabla y sale a 21 instrucciones.',
        },
        {
          pieza: 'recurrente',
          texto:
            'Con CRTP el compilador sabe de qué clase es y mete la cuenta dentro del bucle. Quedan 5,6 por valor.',
        },
        {
          pieza: 'recurrente',
          texto:
            'A cambio ha escrito una `media` para cada clase. Las tres suman 539 bytes de código, y antes bastaba una de 219.',
        },
      ],
    },
    {
      id: 'la-base-equivocada',
      titulo: 'Un parpadeo que hereda de la curva de otra',
      pasos: [
        {
          pieza: 'recurrente',
          texto:
            'Alguien copia la recta para hacer un `Parpadeo` y deja escrito `Curva<Recta>`. Su número son las veces que parpadea.',
        },
        {
          pieza: 'recurrente',
          texto:
            'La base lo toma por una `Recta` y lee esos 4 bytes como si fueran `hasta`. Con un 8 ahí, la media sale 4,5, y el brillo nunca pasa de 1.',
        },
        {
          pieza: 'recurrente',
          texto:
            'Con el constructor privado y `friend Concreta`, un `Parpadeo` no puede construir una `Curva<Recta>`, y no compila.',
        },
      ],
    },
    {
      id: 'la-que-olvida-en',
      titulo: 'Una curva a la que le falta `en`',
      pasos: [
        {
          pieza: 'recurrente',
          texto:
            '`Rebote` hereda de `Curva<Rebote>` y se le ha olvidado `en`. Compila, porque quien llama a `en` es `media`, y `media` no se escribe hasta que alguien la pide.',
        },
        {
          pieza: 'recurrente',
          texto:
            'Al pedirla, el compilador la escribe, busca `Rebote::en` y no está. El error sale dentro de `curvas.hpp`, en una línea que está bien.',
        },
      ],
    },
    {
      id: 'preguntar-a-la-fuerza',
      titulo: 'Preguntarle a una fuerza que no se sabe cuál es',
      pasos: [
        {
          pieza: 'fuerza',
          texto:
            '`f.en(p)` empieza por leer la dirección que hay en `f`. Lleva al montón, a un modelo que puede ser de cualquier cosa.',
        },
        {
          pieza: 'fuerza',
          texto:
            'Los 8 primeros bytes del modelo llevan a su tabla. La casilla de `en` es la cuarta, detrás de la de `copia`.',
        },
        {
          pieza: 'fuerza',
          texto:
            'Allí está la función que el compilador escribió para `Modelo<Peso>`, que ya sabe que dentro hay un `Peso`.',
        },
        {
          pieza: 'fuerza',
          texto:
            'Le pasa la pregunta, y el `Peso` lee su `g` y contesta que empuja 9,8 hacia abajo. Han sido tres lecturas hasta él.',
        },
      ],
    },
    {
      id: 'un-viento-en-su-sitio',
      titulo: 'Un viento donde había un peso',
      pasos: [
        {
          pieza: 'fuerza',
          texto:
            '`f = Viento{}` pide primero un bloque para el viento. El peso sigue donde estaba, y por un momento están los dos.',
        },
        {
          pieza: 'fuerza',
          texto:
            'Después cambian los 8 bytes de `f`. Mide lo mismo que antes, aunque el viento sea más grande que el peso.',
        },
        {
          pieza: 'fuerza',
          texto:
            'El peso se borra al final. Si no hubiera quedado memoria para el viento, `f` seguiría teniendo el peso.',
        },
      ],
    },
    {
      id: 'copiar-la-fuerza',
      titulo: 'Copiar una fuerza sin saber cuál es',
      pasos: [
        {
          pieza: 'fuerza',
          texto:
            '`Fuerza g = f;` no sabe cuántos bytes tiene que copiar. Se lo pide al modelo con `copia()`, que está en su tabla.',
        },
        {
          pieza: 'fuerza',
          texto:
            'El modelo hace otro igual en un bloque nuevo. La tabla no se copia, y los dos llevan la misma dirección.',
        },
        {
          pieza: 'fuerza',
          texto:
            'Aunque se borre `f`, `g` sigue contestando lo mismo. No comparten nada que uno de los dos pueda cambiar.',
        },
      ],
    },
    {
      id: 'mover-la-fuerza',
      titulo: 'Llevarse la fuerza sin copiarla',
      pasos: [
        {
          pieza: 'fuerza',
          texto:
            'La fuerza de `f` se va a pasar a `g` con `std::move`. El modelo está en la …040 y no se va a mover de ahí.',
        },
        {
          pieza: 'fuerza',
          texto:
            'La dirección pasa a `g` y en `f` queda un 0. No se ha pedido memoria ni se ha copiado el peso.',
        },
        {
          pieza: 'fuerza',
          texto:
            'Si después alguien le pregunta a `f`, la llamada empieza leyendo la dirección 0 y el sistema para el programa.',
        },
      ],
    },
    {
      id: 'pedirle-otra-cosa',
      titulo: 'Preguntarle al imán dónde tiene el centro',
      pasos: [
        {
          pieza: 'fuerza',
          texto:
            'Dentro hay un imán con el centro en el (3, 4). Para dibujarlo se pide `f.centro`, y no compila, porque una `Fuerza` solo sabe contestar a `en`.',
        },
        {
          pieza: 'fuerza',
          texto:
            'Tampoco se puede preguntar si es un imán. `dynamic_cast` necesita que lo que le dan tenga tabla, y aquí la tiene el modelo, que no se ve.',
        },
      ],
    },
    {
      id: 'hacer-la-cuenta',
      titulo: 'Sumar cuando ya se sabe dónde va',
      pasos: [
        {
          pieza: 'cuenta',
          texto:
            '`a + b` no ha sumado nada. Ha devuelto 16 bytes con la dirección de cada vector, y en `y` siguen los ceros.',
        },
        {
          pieza: 'cuenta',
          texto:
            'La asignación pide el elemento 0. La cuenta va a por el 1 y el 10, y el 11 se escribe directamente en `y`.',
        },
        {
          pieza: 'cuenta',
          texto:
            'Con los otros tres, lo mismo. Ha sido un solo bucle, y no ha hecho falta un vector para guardar la suma por el camino.',
        },
      ],
    },
    {
      id: 'cambiar-un-lado',
      titulo: 'Cambiar un vector con la suma sin hacer',
      pasos: [
        {
          pieza: 'cuenta',
          texto: '`auto suma = a + b;` guarda la cuenta para luego. Son dos direcciones, y sigue sin sumar.',
        },
        {
          pieza: 'cuenta',
          texto:
            'Ahora `a[0]` pasa a ser 5. En la suma no cambia nada, porque no tenía ninguna copia de los números.',
        },
        {
          pieza: 'cuenta',
          texto: '`y = suma;` la hace en este momento, así que se encuentra con el 5, y el primero sale 15.',
        },
      ],
    },
    {
      id: 'uno-mas-corto',
      titulo: 'Sumar un vector de cuatro y uno de dos',
      pasos: [
        {
          pieza: 'cuenta',
          texto:
            'Aquí `b` solo tiene dos números. `a + b` compila igual, porque la cuenta apunta dónde está cada vector y no mira cuántos lleva.',
        },
        {
          pieza: 'cuenta',
          texto:
            'El bucle es el de `y`, que tiene cuatro. Pide los dos primeros, que están en los dos vectores, y salen 11 y 22.',
        },
        {
          pieza: 'cuenta',
          texto:
            'Los otros dos los pide igual. Detrás de `b` hay un hueco a 0 y un 49 de `malloc`, que leído como `double` es casi 0, y salen 3 y 4.',
        },
      ],
    },
    {
      id: 'guardada-para-luego',
      titulo: 'Una división guardada en una variable',
      pasos: [
        {
          pieza: 'cuenta',
          texto:
            'En `(a + b) / (c - d)` hay tres cuentas sin hacer. La división guarda las direcciones de la suma y de la resta.',
        },
        {
          pieza: 'cuenta',
          texto:
            'La suma y la resta se crearon para esta línea, y mueren en el punto y coma. La división sigue señalando donde estaban.',
        },
        {
          pieza: 'cuenta',
          texto:
            '`y = cuenta;` va a leer allí. Sin optimizar aún está lo de antes y sale bien, y con `-O1` el sistema para el programa.',
        },
      ],
    },
    {
      id: 'falla-al-escribir',
      titulo: 'Falla la escritura',
      pasos: [
        {
          pieza: 'guarda',
          texto:
            'Se abre un archivo más, y van 4. La guarda nace con la dirección de esa cuenta y un 1, que es que tiene que actuar.',
        },
        {
          pieza: 'guarda',
          texto:
            '`escribe` lanza una excepción. La función se queda aquí, y la línea del `release` no se va a ejecutar.',
        },
        {
          pieza: 'guarda',
          texto:
            'Al salir se destruye lo que había en la pila. La guarda mira su 1, resta, y la cuenta vuelve a 3.',
        },
      ],
    },
    {
      id: 'todo-ha-ido-bien',
      titulo: 'Se llega al final y no hay nada que deshacer',
      pasos: [
        {
          pieza: 'guarda',
          texto:
            '`escribe` ha terminado. Hay 4 archivos abiertos, que es lo que tiene que haber, y la guarda sigue con su 1.',
        },
        { pieza: 'guarda', texto: 'La última línea le pone un 0. `release` no hace nada más.' },
        {
          pieza: 'guarda',
          texto: 'La guarda se destruye igual que si hubiera fallado, pero mira el 0 y no resta.',
        },
      ],
    },
    {
      id: 'nadie-la-suelta',
      titulo: 'Se olvidó el `release`',
      pasos: [
        {
          pieza: 'guarda',
          texto:
            'Falta la última línea, y el programa compila sin avisos. `escribe` termina bien, con el 1 todavía puesto.',
        },
        {
          pieza: 'guarda',
          texto:
            'La función acaba y la guarda resta, porque nadie le ha dicho que no. La cuenta dice 3, y hay 4 archivos abiertos.',
        },
      ],
    },
    {
      id: 'lo-que-lleva-la-accion',
      titulo: 'Lo que tiene que recordar la acción',
      pasos: [
        {
          pieza: 'guarda',
          texto:
            'Esta acción quita el último elemento de `v`. Recuerda dónde está `v`, que son 8 bytes, y la guarda mide 16.',
        },
        {
          pieza: 'guarda',
          texto:
            'Esta necesita dos vectores y cuántos elementos había. Son dos direcciones y un número, 24 bytes, y la guarda mide 32.',
        },
        {
          pieza: 'guarda',
          texto:
            'Y esta solo toca una variable global, que está siempre en el mismo sitio. No recuerda nada, y queda el `bool`.',
        },
      ],
    },
    {
      id: 'pasar-a-salida',
      titulo: 'De entrada a salida',
      pasos: [
        {
          pieza: 'pin',
          texto:
            'El pin nace de entrada. `esta_alto` va al registro, mira el bit en el que la placa apunta lo que lee y contesta que no.',
        },
        {
          pieza: 'pin',
          texto:
            '`a_salida` pone a 1 el bit de salida, se queda con el pin y devuelve otro. La dirección es la misma, y el tipo no.',
        },
        {
          pieza: 'pin',
          texto:
            'Los de salida tienen una función `sube`, que pone a 1 el bit de la tensión. El registro queda en 0b00010010.',
        },
        {
          pieza: 'pin',
          texto:
            'La que no tienen es `esta_alto`. Si alguien la llama, el compilador dice que no existe, y el programa no llega a la placa.',
        },
      ],
    },
    {
      id: 'el-mismo-en-cpp',
      titulo: 'El mismo pin en C++',
      pasos: [
        {
          pieza: 'pin',
          texto:
            'En C++ dos objetos no pueden estar en la misma dirección, así que el estado ocupa 1 byte. Con el relleno, el pin mide 16.',
        },
        {
          pieza: 'pin',
          texto:
            'Con `[[no_unique_address]]` se le dice al compilador que en este da igual, y el pin vuelve a medir 8.',
        },
      ],
    },
    {
      id: 'dos-pines-un-registro',
      titulo: 'Dos pines con el mismo registro',
      pasos: [
        {
          pieza: 'pin',
          texto:
            'Quien llama a `nuevo` promete que no hay otro pin con ese registro. Aquí se ha prometido dos veces, y es mentira una.',
        },
        {
          pieza: 'pin',
          texto:
            'Uno pasa a salida y sube la tensión. El otro sigue siendo de entrada, porque su tipo no mira el registro.',
        },
        {
          pieza: 'pin',
          texto:
            'A ese se le puede preguntar `esta_alto`, que es lo que el tipo tenía que impedir. Compila y contesta que no.',
        },
      ],
    },
    {
      id: 'sumar-millas',
      titulo: 'Tres kilómetros y medio y diez millas',
      pasos: [
        {
          pieza: 'distancia',
          texto:
            'Con dos `f64` la suma da 13,5, que no son kilómetros ni son millas, y el compilador no dice nada.',
        },
        {
          pieza: 'distancia',
          texto:
            'Con un tipo para cada cosa esa línea no compila. Nadie ha escrito cómo se suman unos kilómetros y unas millas.',
        },
        {
          pieza: 'distancia',
          texto:
            '`into()` pasa las 10 millas a 16,09 kilómetros y la suma da 19,59. Cada número sigue ocupando 8 bytes.',
        },
      ],
    },
    {
      id: 'editar-y-soltar',
      titulo: 'Dos chispas nuevas y la caja al final',
      pasos: [
        {
          pieza: 'edicion',
          texto:
            '`edita()` devuelve un guardián, que lleva la dirección de la escena. Aún no hay chispas, y la caja va de 0 a 0.',
        },
        {
          pieza: 'edicion',
          texto:
            'A través de él se añaden dos chispas, en el 3 y en el −1. La caja sigue como estaba, y ahora mismo no vale.',
        },
        {
          pieza: 'edicion',
          texto:
            'Al acabar el bloque el guardián muere, y su `drop` recorre las chispas y rehace la caja. Va de −1 a 3.',
        },
      ],
    },
    {
      id: 'olvidar-al-guardian',
      titulo: 'Un guardián que no llega a morir',
      pasos: [
        {
          pieza: 'edicion',
          texto:
            'En otra edición se añade una chispa muy lejos, en el 50. La caja se rehará cuando muera el guardián.',
        },
        {
          pieza: 'edicion',
          texto:
            '`std::mem::forget` se queda con él y no lo destruye. Nadie rehace la caja, que deja fuera la chispa del 50.',
        },
      ],
    },
    {
      id: 'mirar-a-medias',
      titulo: 'Preguntar por la caja a media edición',
      pasos: [
        {
          pieza: 'edicion',
          texto:
            'Se añade una chispa en el 9, y la caja, hasta que muera el guardián, sigue acabando en el 3.',
        },
        {
          pieza: 'edicion',
          texto:
            'Alguien la pregunta en la línea siguiente. La escena está prestada al guardián, y el compilador no deja mirarla.',
        },
      ],
    },
  ],
};

export default lamina;
